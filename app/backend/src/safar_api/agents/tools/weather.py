"""Weather tool."""

from __future__ import annotations

from langchain.tools import ToolRuntime, tool
from langgraph.types import Command

from safar_api.agents.state_bridge import agent_state_from_runtime
from safar_api.agents.tools.support import command_from_tool_result, emit_tool_start
from safar_api.agents.weather import run_weather


@tool
def get_weather(
    refresh: bool = False,
    runtime: ToolRuntime = None,  # type: ignore[assignment]
) -> Command:
    """Fetch weather for the saved destination. Needs a destination.

    Uses the saved dates or month when they exist. refresh: true only when the user asks again.
    Do not call when weather is already ready.
    Returns one status sentence. The outlook goes to the weather panel.
    """
    emit_tool_start(runtime, "get_weather")
    state = runtime.state if runtime else {}
    result = run_weather({"args": {"refresh": refresh}}, agent_state_from_runtime(state))
    return command_from_tool_result(
        result, tool="get_weather", detail="Checking weather", runtime=runtime
    )
