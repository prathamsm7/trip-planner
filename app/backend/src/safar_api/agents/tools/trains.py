"""Train tools: find station codes, then search trains for those codes."""

from __future__ import annotations

from langchain.tools import ToolRuntime, tool
from langgraph.types import Command

from safar_api.agents.state_bridge import agent_state_from_runtime
from safar_api.agents.tools.support import command_from_tool_result, emit_tool_start
from safar_api.agents.trains import search_railway_stations as find_stations
from safar_api.agents.trains import search_trains as find_trains


@tool
def search_railway_stations(
    origin: str | None = None,
    destination: str | None = None,
    start_date: str | None = None,
    end_date: str | None = None,
    runtime: ToolRuntime = None,  # type: ignore[assignment]
) -> Command:
    """Find up to 3 railway station codes for the saved trip cities. Does not search trains.

    Uses the saved origin and destination. Do not pass an alternate station's city.
    Dates are optional, YYYY-MM-DD.
    Returns the station names and codes. If none are found, stop. Do not call search_trains.
    """
    emit_tool_start(runtime, "search_railway_stations")
    result = find_stations(
        {
            "args": {
                "origin": origin,
                "destination": destination,
                "start_date": start_date,
                "end_date": end_date,
            }
        },
        agent_state_from_runtime(runtime.state if runtime else {}),
    )
    return command_from_tool_result(
        result, tool="search_railway_stations", detail="Finding railway stations", runtime=runtime
    )


@tool
def search_trains(
    origin: str | None = None,
    destination: str | None = None,
    start_date: str | None = None,
    end_date: str | None = None,
    origin_station: str | None = None,
    destination_station: str | None = None,
    runtime: ToolRuntime = None,  # type: ignore[assignment]
) -> Command:
    """Search trains using station codes already saved. Does not look up stations.

    start_date: outbound, YYYY-MM-DD. end_date: return only. Omit end_date for one way.
    origin_station and destination_station: a saved station name or code when the user picks one.
    An alternate station does not change the trip origin or destination.
    Returns one status sentence. Options go to the trains panel.
    """
    emit_tool_start(runtime, "search_trains")
    result = find_trains(
        {
            "args": {
                "origin": origin,
                "destination": destination,
                "start_date": start_date,
                "end_date": end_date,
                "origin_station": origin_station,
                "destination_station": destination_station,
            }
        },
        agent_state_from_runtime(runtime.state if runtime else {}),
    )
    return command_from_tool_result(
        result, tool="search_trains", detail="Searching trains", runtime=runtime
    )
