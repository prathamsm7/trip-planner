"""Trip planner agent — prompt, current-trip context, and the compiled supervisor."""

from __future__ import annotations

from datetime import date

from langchain.agents import create_agent
from langchain.agents.middleware import (
    ClearToolUsesEdit,
    ContextEditingMiddleware,
    ModelCallLimitMiddleware,
    SummarizationMiddleware,
    wrap_model_call,
)
from langchain_core.messages import HumanMessage

from safar_api.agents.selections import selections_prompt_block
from safar_api.agents.state_bridge import brief_from_state
from safar_api.agents.tools import SUPERVISOR_TOOLS, TOOL_LABELS
from safar_api.agents.trip_agent_state import TripAgentState
from safar_api.config import settings
from safar_api.nodes.guardrail import guardrail_middleware
from safar_api.services.llm import supervisor_llm, utility_llm
from safar_api.trip.brief import TripBrief
from safar_api.trip.persistence import get_checkpointer


def brief_summary(brief: TripBrief) -> str:
    """Compact brief for the model — omit empty fields and stated-set noise."""
    parts: list[str] = []
    for key in (
        "origin",
        "destination",
        "start_date",
        "end_date",
        "duration_days",
        "month",
        "travellers",
        "budget",
        "style",
        "transport_mode",
    ):
        value = getattr(brief, key, None)
        if value not in (None, "", 0):
            parts.append(f"{key}={value}")
    if brief.preferences:
        parts.append("preferences=" + ",".join(brief.preferences))
    if brief.notes:
        parts.append(f"notes={(brief.notes or '')[:120]}")
    return ", ".join(parts) or "(empty)"


def current_trip_text(state: dict) -> str:
    """Lean checkpoint — brief, statuses, and short selections only (no catalogs)."""
    brief = brief_from_state(state)
    lines = [f"Brief: {brief_summary(brief)}"]
    for name in ("research", "weather", "flights", "trains", "stays", "itinerary"):
        raw = state.get(name)
        if not raw:
            lines.append(f"- {name}: missing")
            continue
        flagged = raw.get("flagged") if isinstance(raw, dict) else False
        status = "stale" if flagged else "ready"
        data = raw.get("data") if isinstance(raw, dict) else {}
        if name == "flights" and data:
            meta = data.get("airport_meta") or {}
            outbound = data.get("outbound") or {}
            return_flights = data.get("return_flights") or {}
            outbound_count = len(outbound.get("best_flights") or []) + len(
                outbound.get("other_flights") or []
            )
            return_count = len(return_flights.get("best_flights") or []) + len(
                return_flights.get("other_flights") or []
            )
            route = (
                f"{meta.get('departure_airport_code') or '?'}→"
                f"{meta.get('arrival_airport_code') or '?'}"
            )
            lines.append(
                f"- flights: {status} outbound={outbound_count} return={return_count} {route}"
            )
            alternatives = data.get("alternatives") or {}
            nearby = alternatives.get("nearby_airports") or []
            if nearby:
                codes = ", ".join(
                    f"{item.get('code')} {item.get('name') or ''}".strip()
                    for item in nearby
                    if isinstance(item, dict) and item.get("code")
                )
                lines.append(
                    "  Alternate airports for search only. Do not change origin or destination: "
                    + codes
                )
            elif alternatives.get("ask_user") or (outbound_count + return_count) == 0:
                lines.append(
                    "  NOTE: ask which airport code to search. Do not change origin or destination."
                )
        elif name == "trains" and data:
            origin_code = (data.get("origin_station") or {}).get("code") or "?"
            destination_code = (data.get("destination_station") or {}).get("code") or "?"
            lines.append(
                f"- trains: {status} stations={origin_code}→{destination_code} "
                f"searched={bool(data.get('searched'))} "
                f"outbound={len(data.get('outbound') or [])} "
                f"return={len(data.get('return') or [])}"
            )
            fallbacks = (data.get("alternatives") or {}).get("fallback_stations") or []
            if fallbacks:
                codes = ", ".join(
                    f"{item.get('code')} {item.get('name') or ''}".strip()
                    for item in fallbacks
                    if isinstance(item, dict) and item.get("code")
                )
                lines.append(
                    "  Alternate stations for search only. Do not change origin or destination: "
                    + codes
                )
        elif name == "stays" and data:
            lines.append(f"- stays: {status} options={len(data.get('properties') or [])}")
        else:
            lines.append(f"- {name}: {status}")
    lines.append(selections_prompt_block(state))
    return "\n".join(lines)


SUPERVISOR_SYSTEM = """
You are Safar, a trip planning assistant.
Today's date: {today}

Plan future trips only. Decline anything else.
If the trip starts more than 3 months from today and the start date is missing, confirm the dates before searching.

Current trip is the source of truth.
- ready: saved and current. Do not fetch it again.
- missing: not saved. Fetch it only when this message needs it.
- stale: out of date. Refresh it only when this message needs it.
A stale itinerary means a selection changed. Ask before rewriting it.

Call a tool only when this message needs it and every required argument is known.
A value counts as known when you pass it or Current trip already has it.
If a required argument is missing, ask one short question. Do not call the tool.
Do not invent flights, trains, hotels, weather, or research.

update_trip saves new or changed facts. Call it by itself, then run every search and the plan this message asked for.
Run independent searches in the same step. search_flights and search_railway_stations can run together.
Call get_weather when this message needs weather (the user asks about weather, or this turn changed destination/dates) and destination plus dates/month are known — in the same step as the other searches. The tool itself decides reuse vs fresh fetch: it reuses the saved outlook when destination and dates/month are unchanged, and searches only when weather is missing or destination/dates/month changed. If dates and month are both unknown, do not call get_weather; ask for the dates. build_itinerary itself does not fetch weather.
Call search_trains only after station codes are saved.
Search only the transport the user asked for. Bus and car search are not available.

Use the saved origin, destination, dates, and duration. Do not ask for them again.
Outbound searches use start_date. Return searches use end_date.
An alternate airport or station is only a search code. Do not change origin or destination.

Choosing a flight, train, or hotel does not rewrite the itinerary.
If a plan already exists, ask whether to update the day plan around the new selection.
Call build_itinerary only after they agree or ask to plan, or when they name a specific activity to add, remove, or move.
If they asked to plan and the destination and trip length are saved, call build_itinerary in that same turn.

Tools you have access to: Only use when required and every required argument is available.
- update_trip: Update the trip details.
- research_destination: Research the destination.
- get_weather: Get the weather for the destination.
- search_flights: Search for flights for the destination.
- search_railway_stations: Search for railway stations for the destination.
- search_trains: Search for trains for the destination.
- search_stays: Search for stays for the destination.
- build_itinerary: Build the itinerary for the trip.
- answer_trip_question: Answer a question about the trip.


Results show up in their panels. Reply in one or two sentences and name the panel.
Do not paste tool status lines or option lists.
For a question about saved trip details, call answer_trip_question and use its answer as the reply.
If a tool fails, say what failed. Do not describe unfinished work as done.
Never invent any kind of data. Ask the user for the missing information.
Maintain friendly and engaging tone.
""".strip()


def supervisor_system_prompt() -> str:
    """Fixed system prompt (stable across calls → better provider prompt caching)."""
    return SUPERVISOR_SYSTEM.format(today=date.today().isoformat())


def messages_with_current_trip(messages: list, state: dict) -> list:
    """Insert live trip state as its own user message before the latest human turn."""
    context = HumanMessage(
        content="Current trip (checkpoint context):\n" + current_trip_text(state)
    )
    last_human = None
    for i in range(len(messages) - 1, -1, -1):
        if isinstance(messages[i], HumanMessage):
            last_human = i
            break
    if last_human is None:
        return [*messages, context]
    return [*messages[:last_human], context, *messages[last_human:]]


@wrap_model_call
async def attach_current_trip(request, handler):
    """Pass trip state as a separate user message; do not merge into the system prompt.

    Async so it works with astream()/ainvoke() (sync wrap_model_call alone raises).
    """
    state = request.state or {}
    return await handler(
        request.override(messages=messages_with_current_trip(list(request.messages), state))
    )


def build_supervisor_agent():
    """Compiled create_agent graph with thread checkpointer for session state."""
    return create_agent(
        model=supervisor_llm(),
        tools=SUPERVISOR_TOOLS,
        system_prompt=supervisor_system_prompt(),
        middleware=[
            *guardrail_middleware(),
            attach_current_trip,
            ContextEditingMiddleware(
                edits=[
                    ClearToolUsesEdit(
                        trigger=settings.agent_clear_tools_trigger_tokens,
                        keep=settings.agent_clear_tools_keep,
                        clear_at_least=500,
                        placeholder="[tool result cleared to save tokens]",
                    )
                ]
            ),
            SummarizationMiddleware(
                model=utility_llm(),
                trigger=("messages", settings.agent_summarize_after_messages),
                keep=("messages", settings.agent_summarize_keep_messages),
            ),
            ModelCallLimitMiddleware(run_limit=settings.agent_max_steps),
        ],
        state_schema=TripAgentState,
        checkpointer=get_checkpointer(),
        name="safar",
    )
