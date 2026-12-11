"""Day-plan tool."""

from __future__ import annotations

from langchain.tools import ToolRuntime, tool
from langgraph.types import Command

from safar_api.agents.itinerary import run_itinerary
from safar_api.agents.state_bridge import agent_state_from_runtime
from safar_api.agents.tools.support import command_from_tool_result, emit_tool_start


@tool
def build_itinerary(
    mode: str = "build",
    instructions: str = "",
    runtime: ToolRuntime = None,  # type: ignore[assignment]
) -> Command:
    """Build or revise the day plan. Needs a destination and a trip length already saved.

    If Current trip already has them, call this. Do not ask the user to repeat the dates or length.
    mode: "build" or "revise".
    instructions: required for revise, the change to make.
    Do not call to answer a question about the saved plan.
    Returns one status sentence. The plan goes to the plan panel.
    """
    emit_tool_start(runtime, "build_itinerary")
    state = runtime.state if runtime else {}
    result = run_itinerary(
        {"args": {"mode": mode, "instructions": instructions}},
        agent_state_from_runtime(state),
    )
    return command_from_tool_result(
        result, tool="build_itinerary", detail="Building itinerary", runtime=runtime
    )
