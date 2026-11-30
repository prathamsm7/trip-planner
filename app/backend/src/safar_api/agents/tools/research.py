"""Destination research tool."""

from __future__ import annotations

from langchain.tools import ToolRuntime, tool
from langgraph.types import Command

from safar_api.agents.research import run_research
from safar_api.agents.state_bridge import agent_state_from_runtime
from safar_api.agents.tools.support import command_from_tool_result, emit_tool_start


@tool
def research_destination(
    focus: str = "both",
    refresh: bool = False,
    runtime: ToolRuntime = None,  # type: ignore[assignment]
) -> Command:
    """Fetch a destination overview. Needs a destination already saved.

    focus: "both" or "transport". refresh: true only to fetch again.
    Do not call when research is already ready.
    Returns one status sentence. The overview goes to the research panel.
    """
    emit_tool_start(runtime, "research_destination")
    state = runtime.state if runtime else {}
    result = run_research(
        {"args": {"focus": focus, "refresh": refresh}},
        agent_state_from_runtime(state),
    )
    return command_from_tool_result(
        result, tool="research_destination", detail="Researching destination", runtime=runtime
    )
