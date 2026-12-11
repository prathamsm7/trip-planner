"use client";

import { useEffect, useRef, useState } from "react";
import type { FlightsData, FlightOption, FlightLegBundle, Selections } from "@/lib/types";

interface Props {
  flights?: FlightsData;
  source: string;
  dest: string;
  selections: Selections;
  onSelections: (s: Selections) => void;
}

function legList(leg?: FlightLegBundle | null) {
  return [...(leg?.best_flights ?? []), ...(leg?.other_flights ?? [])];
}

export function FlightsTab({ flights, source, dest, selections, onSelections }: Props) {
  const [mode, setMode] = useState<"oneway" | "return">("oneway");
  const depCode = flights?.airport_meta?.departure_airport_code ?? source.slice(0, 3).toUpperCase();
  const arrCode = flights?.airport_meta?.arrival_airport_code ?? dest.slice(0, 3).toUpperCase();

  const outboundList = legList(flights?.outbound);
  const returnList = legList(flights?.return_flights);
  const previousReturnCount = useRef(returnList.length);
  useEffect(() => {
    if (previousReturnCount.current === 0 && returnList.length > 0) {
      setMode("return");
    }
    previousReturnCount.current = returnList.length;
  }, [returnList.length]);
  const showingReturn = mode === "return";
  const list = showingReturn ? returnList : outboundList;
  const selectedIndex = showingReturn ? selections.returnFlightIndex ?? null : selections.outboundFlightIndex ?? null;

  const hasSearched =
    flights != null && ("outbound" in flights || "return_flights" in flights);

  if (!outboundList.length && !returnList.length) {
    if (!hasSearched) {
      return <EmptyCard>No flight options loaded for this trip yet.</EmptyCard>;
    }

    const alternatives = (flights as Record<string, unknown> | undefined)?.alternatives as
      | {
          nearby_airports?: { name: string; code: string; location: string }[];
          railway_stations?: { name: string; code: string; location: string }[];
          suggestions?: string[];
        }
      | undefined;

    if (alternatives?.suggestions?.length) {
      return (
        <div className="space-y-4">
          <p className="text-sm font-medium text-gray-700">
            No direct flights found to {dest}
          </p>
          <p className="text-sm text-gray-500">Here are some alternatives:</p>
          <ul className="space-y-2">
            {alternatives.suggestions.map((s, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                <span className="text-terracotta-500 mt-0.5">•</span>
                <span>{s}</span>
              </li>
            ))}
          </ul>
          {alternatives.nearby_airports && alternatives.nearby_airports.length > 0 && (
            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <p className="text-xs font-medium text-blue-700 mb-2">Nearby airports</p>
              <div className="flex flex-wrap gap-2">
                {alternatives.nearby_airports.map((ap) => (
                  <span
                    key={ap.code}
                    className="text-xs bg-white px-2 py-1 rounded border border-blue-200"
                  >
                    {ap.name} ({ap.code})
                  </span>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-gray-400 mt-2">
            Ask me to search flights to a nearby airport instead.
          </p>
        </div>
      );
    }

    return <EmptyCard>No flights found for this route. Check the suggestions in chat.</EmptyCard>;
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-[1.1rem] font-extrabold">Flights</h2>
          <p className="text-[0.78rem] text-stone-500">
            {depCode} → {arrCode}
            {source && dest ? ` · ${source} to ${dest}` : ""}
          </p>
        </div>
        <div className="flex gap-1.5">
          <ModeButton active={!showingReturn} onClick={() => setMode("oneway")}>One-Way</ModeButton>
          <ModeButton active={showingReturn} onClick={() => setMode("return")}>Return</ModeButton>
        </div>
      </div>
      {!list.length ? (
        <EmptyCard>{showingReturn ? "No return flights found for these dates." : "No outbound flights found for these dates."}</EmptyCard>
      ) : (
        list.map((flight, index) => (
          <FlightCard
            key={`${mode}-${index}`}
            flight={flight}
            selected={selectedIndex === index}
            fareLabel={showingReturn ? "Return" : "One-Way"}
            onSelect={() =>
              onSelections({
                ...selections,
                ...(showingReturn ? { returnFlightIndex: index } : { outboundFlightIndex: index }),
              })
            }
          />
        ))
      )}
    </div>
  );
}

function splitStamp(time?: string): { date: string; clock: string } {
  if (!time) return { date: "", clock: "—" };
  const match = time.match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  if (!match) return { date: "", clock: time.slice(0, 5) || "—" };
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const day = String(Number(match[3]));
  const month = months[Number(match[2]) - 1] ?? match[2];
  return { date: `${day} ${month}`, clock: `${match[4]}:${match[5]}` };
}

function EmptyCard({ children }: { children: string }) {
  return (
    <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-4 text-sm text-stone-500 shadow-card dark:border-surface-700 dark:bg-surface-900">
      {children}
    </div>
  );
}

function ModeButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-[9px] px-2.5 py-1.5 text-xs font-semibold ${
        active
          ? "bg-terracotta-500 text-white"
          : "border border-[#E2E8F0] bg-editorial-sand dark:border-surface-700 dark:bg-surface-850"
      }`}
    >
      {children}
    </button>
  );
}

function FlightCard({
  flight,
  selected,
  fareLabel,
  onSelect,
}: {
  flight: FlightOption;
  selected: boolean;
  fareLabel: string;
  onSelect: () => void;
}) {
  const leg = flight.flights?.[0];
  const dep = leg?.departure_airport;
  const last = flight.flights?.[flight.flights.length - 1];
  const finalArr = last?.arrival_airport ?? leg?.arrival_airport;
  const departs = splitStamp(dep?.time);
  const arrives = splitStamp(finalArr?.time);
  const stops = (flight.flights?.length ?? 0) > 1 ? `${(flight.flights?.length ?? 1) - 1} stop` : "Non-stop";
  const route = [dep?.id, finalArr?.id].filter(Boolean).join(" → ");

  return (
    <article
      className={`mb-3 rounded-2xl border bg-white p-4 shadow-card dark:bg-surface-900 ${
        selected ? "border-terracotta-500 shadow-[0_0_0_1px_#0284C7] dark:shadow-[0_0_0_1px_#38BDF8]" : "border-[#E2E8F0] dark:border-surface-700"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[0.92rem] font-bold">
            {leg?.airline || "Flight"}{" "}
            <span className="font-mono text-[0.76rem] font-normal text-amber-700 dark:text-amber-300">
              {leg?.flight_number} · {route || stops}
            </span>
          </div>
          <div className="mt-1 font-mono text-[0.76rem] text-stone-500">
            {departs.clock}
            {departs.date ? ` ${departs.date}` : ""} → {arrives.clock}
            {arrives.date ? ` ${arrives.date}` : ""} · {stops}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="font-mono text-[0.95rem] font-extrabold">
              {flight.price != null ? `₹${flight.price.toLocaleString("en-IN")}` : "—"}
            </div>
            <div className="text-[0.68rem] text-stone-500">{fareLabel}</div>
          </div>
          <button
            type="button"
            onClick={onSelect}
            className={`rounded-[9px] px-2.5 py-1.5 text-xs font-semibold ${
              selected ? "bg-terracotta-500 text-white" : "border border-[#E2E8F0] bg-editorial-sand dark:border-surface-700 dark:bg-surface-850"
            }`}
          >
            {selected ? "Selected" : "Select"}
          </button>
        </div>
      </div>
    </article>
  );
}
