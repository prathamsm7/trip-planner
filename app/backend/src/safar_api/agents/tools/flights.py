"""Flight search tool."""

from __future__ import annotations

from langchain.tools import ToolRuntime, tool
from langgraph.types import Command

from safar_api.agents.booking import find_flights
from safar_api.agents.state_bridge import agent_state_from_runtime
from safar_api.agents.tools.support import command_from_tool_result, emit_tool_start


@tool
def search_flights(
    departure_airport: str | None = None,
    arrival_airport: str | None = None,
    start_date: str | None = None,
    end_date: str | None = None,
    refresh: bool = False,
    runtime: ToolRuntime = None,
) -> Command:
    """Search flights. Needs origin, destination, and a date already saved or passed here.

    start_date: outbound, YYYY-MM-DD. Omit it to use the saved trip start.
    Never pass the return date as start_date.
    end_date: return flight only. Omit end_date for one way.

    departure_airport, arrival_airport: IATA codes when the user picks an airport,
    or when they say to use any available airport. Pick the first listed alternate.
    An alternate airport does not change the trip origin or destination.
    refresh: true only to search again.
    Do not call to pick a flight already listed.
    Returns one status sentence. Options go to the flights panel.
    """
    emit_tool_start(runtime, "search_flights")
    result = find_flights(
        {
            "args": {
                "departure_airport": departure_airport,
                "arrival_airport": arrival_airport,
                "start_date": start_date,
                "end_date": end_date,
                "refresh": refresh,
            }
        },
        agent_state_from_runtime(runtime.state if runtime else {}),
    )
    return command_from_tool_result(
        result, tool="search_flights", detail="Searching flights", runtime=runtime
    )
