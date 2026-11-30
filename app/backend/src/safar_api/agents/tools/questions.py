"""Answer a question from the trip that is already saved."""

from __future__ import annotations

from langchain.tools import ToolRuntime, tool

from safar_api.agents.answer_trip import run_trip_qa
from safar_api.agents.progress import emit_progress
from safar_api.agents.tools.support import TOOL_LABELS, emit_tool_start


@tool
def answer_trip_question(
    question: str,
    runtime: ToolRuntime = None,  # type: ignore[assignment]
) -> str:
    """Answer from the saved trip. question is the user's question, unchanged. Required.

    Use for day plans, selections, weather, and research already saved. Does not search or change the trip.
    Returns the answer to show the user.
    """
    emit_tool_start(runtime, "answer_trip_question")
    state = runtime.state if runtime else {}
    answer = run_trip_qa(question, state)
    emit_progress(
        runtime,
        tool="answer_trip_question",
        status="complete",
        detail=answer[:200],
        label=TOOL_LABELS["answer_trip_question"],
    )
    return answer
