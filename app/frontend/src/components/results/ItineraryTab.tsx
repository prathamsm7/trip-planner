"use client";

import { useEffect, useState } from "react";
import { Pencil, Plus, X } from "lucide-react";
import type { DestinationResearch, Itinerary, ResearchPlace, WeatherOutlook } from "@/lib/types";

interface Props {
  subTab: "overview" | "daily";
  setSubTab: (t: "overview" | "daily") => void;
  itinerary?: Itinerary;
  weather?: WeatherOutlook;
  destinationAbout: string;
  research?: DestinationResearch | null;
  structured?: Record<string, unknown>;
  onRebuild?: () => void;
}

interface Revision {
  activities: string[];
}

function placeLine(items?: ResearchPlace[]) {
  if (!items?.length) return "";
  return items
    .map((item) => [item.name, item.code, item.area || item.location, item.notes].filter(Boolean).join(" · "))
    .join("; ");
}

function asWeather(weather?: WeatherOutlook | { data?: WeatherOutlook } | null): WeatherOutlook | undefined {
  if (!weather) return undefined;
  if ("data" in weather && weather.data && (weather.data.summary || weather.data.days?.length || weather.data.destination)) {
    return weather.data;
  }
  return weather as WeatherOutlook;
}

function researchCards(research: DestinationResearch | null | undefined, overview: string) {
  const cards: [string, string][] = [
    ["Overview", research?.overview || overview],
    ["Areas", (research?.areas ?? []).join(", ")],
    ["Attractions", placeLine(research?.attractions)],
    ["Local Transport", research?.local_transport ?? ""],
    ["Airports", placeLine(research?.airports)],
    ["Stations", placeLine(research?.stations)],
    ["Food", research?.food ?? ""],
    ["Tips", (research?.tips ?? []).join(" ")],
  ];
  return cards.filter(([, value]) => value.trim());
}

export function ItineraryTab({
  itinerary,
  weather,
  destinationAbout,
  research,
  onRebuild,
}: Props) {
  const outlook = asWeather(weather);
  const [revisions, setRevisions] = useState<Record<string, Revision>>({});
  const [editing, setEditing] = useState<{ key: string; label: string; activities: string[] } | null>(null);
  const cards = researchCards(research, destinationAbout);
  const hasPlan = Boolean(itinerary?.days?.length);
  const today = outlook?.days?.[0];

  useEffect(() => {
    setRevisions({});
  }, [itinerary]);

  if (!outlook && !cards.length && !hasPlan) {
    return (
      <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-8 text-center text-sm text-stone-500 shadow-card dark:border-surface-700 dark:bg-surface-900">
        Start chatting to generate destination weather, research, and a day plan.
      </div>
    );
  }

  return (
    <div>
      {outlook && (outlook.summary || outlook.days?.length || outlook.destination) && (
        <div className="mb-4 rounded-2xl border border-amber-400/40 bg-amber-500/10 px-4 py-3.5">
          <div className="text-[0.7rem] font-bold uppercase text-amber-700 dark:text-amber-300">Weather</div>
          <div className="font-display text-base font-extrabold">
            {outlook.destination || "Outlook"}
            {today?.condition ? ` · ${today.condition}` : ""}
            {today?.temp_range ? ` · ${today.temp_range}` : ""}
          </div>
          {outlook.summary && <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">{outlook.summary}</p>}
          {!!outlook.days?.length && (
            <details className="mt-3">
              <summary className="cursor-pointer text-sm font-semibold text-amber-800 dark:text-amber-300">
                Day-by-day forecast
              </summary>
              <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {outlook.days.map((day, index) => (
                  <div key={`${day.date || day.day_label}-${index}`} className="rounded-xl bg-white/80 px-3 py-2 dark:bg-surface-900/70">
                    <div className="text-sm font-bold">{day.day_label || day.date || "Day"}</div>
                    <p className="text-sm font-normal">
                      {[day.condition, day.temp_range].filter(Boolean).join(" · ") || "Outlook"}
                    </p>
                    <p className="text-xs font-normal text-stone-500">
                      {[day.humidity && `Humidity ${day.humidity}`, day.wind && `Wind ${day.wind}`].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
      )}

      {cards.length > 0 && (
        <section className="mb-4 rounded-[18px] border border-[#E2E8F0] bg-white p-4 shadow-card dark:border-surface-700 dark:bg-surface-900">
          <h2 className="font-display text-base font-extrabold">Destination Research</h2>
          <p className="text-[0.78rem] text-stone-500">
            Overview, areas, attractions, local transport, airports, stations, food, and tips.
          </p>
          <div className="mt-3 grid gap-2.5 min-[680px]:grid-cols-2">
            {cards.map(([label, value]) => (
              <div key={label} className="rounded-xl border border-[#E2E8F0] bg-editorial-sand px-3 py-2.5 dark:border-surface-700 dark:bg-surface-850">
                <div className="font-mono text-[0.68rem] font-bold uppercase text-amber-700 dark:text-amber-300">{label}</div>
                <p className="mt-1 text-[0.8rem] text-stone-500">{value}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {hasPlan && (
        <>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-[1.1rem] font-extrabold">Day Plan</h2>
            {onRebuild && (
              <button
                type="button"
                onClick={onRebuild}
                className="rounded-[9px] bg-amber-500 px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-amber-400 dark:bg-amber-400 dark:text-[#08111E]"
              >
                Rebuild Around Selections
              </button>
            )}
          </div>
          {itinerary?.summary && <p className="mb-3 text-[0.8rem] text-stone-500">{itinerary.summary}</p>}
          {itinerary?.days.map((day) => (
            <section
              key={day.day}
              className="mb-4 rounded-[18px] border border-[#E2E8F0] bg-white p-4 shadow-card dark:border-surface-700 dark:bg-surface-900"
            >
              <div className="font-display text-[0.98rem] font-extrabold">
                Day {day.day}
                {day.location ? ` · ${day.location}` : ""}
              </div>
              {day.plan.map((slot, slotIndex) => (
                <div key={slotIndex} className="mt-3 grid gap-2.5 min-[720px]:grid-cols-3">
                  {(["morning", "afternoon", "evening"] as const).map((period) => {
                    const items = slot[period] ?? [];
                    if (!items.length) return null;
                    const key = `${day.day}-${slotIndex}-${period}`;
                    const revision = revisions[key];
                    const lines = revision?.activities?.length ? revision.activities : items;
                    return (
                      <div
                        key={period}
                        className={`flex flex-col justify-between gap-2 rounded-[13px] border p-3 ${
                          revision
                            ? "border-amber-400 bg-amber-500/10"
                            : "border-[#E2E8F0] bg-editorial-sand dark:border-surface-700 dark:bg-surface-850"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold capitalize">{period}</span>
                            <button
                              type="button"
                              aria-label={`Edit Day ${day.day} ${period}`}
                              onClick={() =>
                                setEditing({
                                  key,
                                  label: `Day ${day.day} · ${period}`,
                                  activities: [...lines],
                                })
                              }
                              className="rounded-[9px] border border-[#E2E8F0] bg-white p-1.5 text-stone-500 dark:border-surface-700 dark:bg-surface-900"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <ul className="mt-2 list-disc space-y-1 pl-4">
                            {lines.map((line, lineIndex) => (
                              <li key={`${key}-${lineIndex}`} className="text-sm font-normal leading-snug">
                                {line}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </section>
          ))}
        </>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setEditing(null)}>
          <form
            className="w-full max-w-[480px] rounded-[20px] border border-[#E2E8F0] bg-white p-5 shadow-card dark:border-surface-700 dark:bg-surface-900"
            onClick={(event) => event.stopPropagation()}
            onSubmit={(event) => {
              event.preventDefault();
              const activities = editing.activities.map((line) => line.trim()).filter(Boolean);
              setRevisions((current) => ({
                ...current,
                [editing.key]: { activities: activities.length ? activities : editing.activities },
              }));
              setEditing(null);
            }}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-[1.05rem] font-extrabold">Edit {editing.label}</h3>
              <button type="button" onClick={() => setEditing(null)} aria-label="Close" className="rounded-[9px] border border-[#E2E8F0] p-1.5 dark:border-surface-700">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mb-3 text-sm text-stone-500">Each line is one activity. Edit them separately.</p>
            <div className="flex max-h-[50vh] flex-col gap-2 overflow-y-auto">
              {editing.activities.map((activity, index) => (
                <div key={`${editing.key}-${index}`} className="flex items-center gap-2">
                  <span className="w-4 text-sm text-stone-400">{index + 1}</span>
                  <input
                    value={activity}
                    onChange={(event) =>
                      setEditing((current) =>
                        current
                          ? {
                              ...current,
                              activities: current.activities.map((line, lineIndex) =>
                                lineIndex === index ? event.target.value : line
                              ),
                            }
                          : current
                      )
                    }
                    className="w-full rounded-[9px] border border-[#E2E8F0] bg-editorial-sand px-2.5 py-2 text-sm font-normal text-editorial-ink dark:border-surface-700 dark:bg-surface-850 dark:text-stone-100"
                  />
                  <button
                    type="button"
                    aria-label={`Remove activity ${index + 1}`}
                    onClick={() =>
                      setEditing((current) =>
                        current
                          ? { ...current, activities: current.activities.filter((_, lineIndex) => lineIndex !== index) }
                          : current
                      )
                    }
                    className="rounded-[9px] border border-[#E2E8F0] p-1.5 text-stone-500 dark:border-surface-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setEditing((current) => (current ? { ...current, activities: [...current.activities, ""] } : current))}
              className="mt-3 inline-flex items-center gap-1 rounded-[9px] border border-[#E2E8F0] px-2.5 py-1.5 text-xs font-semibold dark:border-surface-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Add activity
            </button>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded-[9px] border border-[#E2E8F0] px-2.5 py-1.5 text-xs font-semibold dark:border-surface-700">
                Cancel
              </button>
              <button type="submit" className="rounded-[9px] bg-terracotta-500 px-2.5 py-1.5 text-xs font-semibold text-white">
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
