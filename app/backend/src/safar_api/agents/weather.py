"""Weather agent — Tavily search, then extract a structured outlook."""

from __future__ import annotations

import logging
from typing import Any

from safar_api.agents.base import AgentResult
from safar_api.services.weather_client import get_weather_outlook
from safar_api.trip.results import WeatherOutlook, make_artifact, missing_fields
from safar_api.trip.state import AgentState

logger = logging.getLogger(__name__)


def _weather_is_current(state: AgentState) -> bool:
    """Saved outlook is usable as-is for the current brief.

    Explicit check (not the model's judgment): the artifact exists, has
    usable data, is not flagged stale, and its fingerprint — destination,
    start_date, end_date, month — still equals the brief's. Same location
    and dates therefore reuse the saved outlook; any destination/date/month
    change (which update_trip flags) fails this and forces a fresh fetch.
    """
    artifact = state.weather
    if artifact is None:
        return False
    data = artifact.data if isinstance(artifact.data, dict) else {}
    if not (data.get("summary") or data.get("days")):
        return False
    return artifact.matches(state.brief)


def run_weather(call: dict[str, Any], state: AgentState) -> AgentResult:
    brief = state.brief
    args = call.get("args") or {}
    refresh = bool(args.get("refresh"))

    # Same destination + dates/month as the saved outlook: use it as-is,
    # no search. (refresh=true is an explicit user re-ask and bypasses this.)
    if _weather_is_current(state) and not refresh:
        return AgentResult(
            status="skipped",
            summary="Weather outlook already available.",
            detail="Weather ready",
        )

    # Not usable as-is. A search still needs a destination plus dates or a
    # month; without them, fail deterministically instead of searching.
    missing = missing_fields("weather", brief)
    if missing:
        summary = (
            "Missing destination."
            if "destination" in missing
            else "Need travel dates or month for weather."
        )
        return AgentResult(status="failed", summary=summary, error="missing_fields")

    # Weather missing/empty, or saved outlook stale from a destination/date
    # change: fetch a fresh one below.
    reason = "missing" if state.weather is None else "stale_or_changed"
    logger.info("weather fetch | reason=%s destination=%r", reason, brief.destination)

    raw = get_weather_outlook(
        brief.destination,
        start_date=brief.start_date,
        end_date=brief.end_date,
        month=brief.month,
    )
    logger.info(
        "weather outlook | requested=%r resolved=%r source=%s days=%s",
        brief.destination,
        raw.get("destination"),
        raw.get("source"),
        len(raw.get("days") or []),
    )

    outlook = WeatherOutlook.model_validate(raw)
    if not outlook.days and outlook.source == "unknown":
        return AgentResult(
            status="failed",
            summary=outlook.summary or "Weather lookup failed.",
            detail=f"Weather for {brief.destination}",
            error="provider_error",
        )

    artifact = make_artifact("weather", brief, outlook)
    return AgentResult(
        status="ok",
        summary=outlook.summary,
        detail=f"Weather for {brief.destination}",
        updates={"weather": artifact},
    )
