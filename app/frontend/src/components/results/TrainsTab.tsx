"use client";

import { useState } from "react";
import type { Selections, TrainOption, TrainsData } from "@/lib/types";

interface Props {
  trains?: TrainsData | null;
  source: string;
  dest: string;
  selections: Selections;
  onSelections: (s: Selections) => void;
}

function durationLabel(minutes?: number | null) {
  if (minutes == null || Number.isNaN(minutes)) return "";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest}m`;
  if (!rest) return `${hours}h`;
  return `${hours}h ${rest}m`;
}

function TrainCard({
  train,
  selected,
  returnLeg,
  classCode,
  onPickClass,
  onSelect,
}: {
  train: TrainOption;
  selected: boolean;
  returnLeg: boolean;
  classCode?: string;
  onPickClass: (code: string) => void;
  onSelect: () => void;
}) {
  const rows = train.availability ?? [];
  const active = rows.find((row) => row.class_code === classCode) ?? rows[0];
  const route = `${train.from_station_code || train.from_station_name || ""} → ${train.to_station_code || train.to_station_name || ""}`;
  return (
    <article
      className={`mb-3 rounded-2xl border bg-white p-4 shadow-card dark:bg-surface-900 ${
        selected ? "border-terracotta-500 shadow-[0_0_0_1px_#0284C7] dark:shadow-[0_0_0_1px_#38BDF8]" : "border-[#E2E8F0] dark:border-surface-700"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[0.92rem] font-bold">
            <span className="font-mono text-amber-700 dark:text-amber-300">{train.train_number}</span>
            {" · "}
            {train.train_name || "Train"}
          </div>
          <div className="mt-1 font-mono text-[0.76rem] text-stone-500">
            {route} · {train.departure_time || "—"} → {train.arrival_time || "—"}
            {durationLabel(train.duration_minutes) ? ` · ${durationLabel(train.duration_minutes)}` : ""}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="font-mono text-[0.95rem] font-extrabold">
              {active?.fare != null ? `₹${Number(active.fare).toLocaleString("en-IN")}` : "—"}
            </div>
            <div className="font-mono text-[0.68rem] text-stone-500">
              {active?.class_code || "Class"} · {active?.text || active?.status || (returnLeg ? "Return" : "One-Way")}
            </div>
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
      {rows.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#E2E8F0] pt-3 dark:border-surface-700">
          {rows.map((row) => {
            const on = (active?.class_code || "") === row.class_code && (active?.text || "") === (row.text || "");
            return (
              <button
                key={`${row.class_code}-${row.text}`}
                type="button"
                onClick={() => onPickClass(row.class_code)}
                className={`rounded-[9px] border px-2 py-1 text-left font-mono text-[0.72rem] ${
                  on
                    ? "border-amber-400 bg-amber-500/15 font-bold text-amber-700 dark:text-amber-300"
                    : "border-[#E2E8F0] bg-editorial-sand dark:border-surface-700 dark:bg-surface-850"
                }`}
              >
                <div>
                  <strong>{row.class_label || row.class_code}</strong>
                  {row.fare != null ? ` · ₹${Number(row.fare).toLocaleString("en-IN")}` : ""}
                </div>
                <div className="text-[0.66rem] text-stone-500">{row.text || row.status || "Availability unavailable"}</div>
              </button>
            );
          })}
        </div>
      )}
    </article>
  );
}

export function TrainsTab({ trains, source, dest, selections, onSelections }: Props) {
  const [mode, setMode] = useState<"oneway" | "return">("oneway");
  const [pickedClass, setPickedClass] = useState<Record<string, string>>({});
  const outbound = trains?.outbound ?? [];
  const returning = trains?.return ?? [];
  const from = trains?.origin_station;
  const to = trains?.destination_station;
  const showingReturn = mode === "return";
  const list = showingReturn ? returning : outbound;
  const selectedIndex = showingReturn ? selections.returnTrainIndex ?? null : selections.outboundTrainIndex ?? null;
  const codes = [from?.code, to?.code].filter(Boolean).join(" → ");
  const fallbacks = [
    ...(trains?.station_meta?.origin_fallbacks ?? []),
    ...(trains?.station_meta?.destination_fallbacks ?? []),
  ];
  const alternateNote = fallbacks.length
    ? `Other stations: ${fallbacks.map((station) => `${station.name} (${station.code})`).join(", ")}.`
    : "Ask in chat if you want a different station pair.";

  if (!outbound.length && !returning.length && !from && !to) {
    return <p className="rounded-[18px] border border-[#E2E8F0] bg-white p-4 text-sm text-stone-500 dark:border-surface-700 dark:bg-surface-900">No train options loaded for this trip yet.</p>;
  }
  if (!trains?.searched || (!outbound.length && !returning.length)) {
    return (
      <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-4 text-sm dark:border-surface-700 dark:bg-surface-900">
        <p>
          {from?.name || source} ({from?.code || "—"}) → {to?.name || dest} ({to?.code || "—"})
        </p>
        <p className="mt-2 text-stone-500">{trains?.searched ? "No trains for this station pair." : "Stations found. Ask me to search this route."}</p>
        {!!fallbacks.length && <p className="mt-2 text-[0.78rem] text-stone-500">{alternateNote}</p>}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-[1.1rem] font-extrabold">
            Trains{codes ? <span className="font-mono text-amber-700 dark:text-amber-300"> · {codes}</span> : null}
          </h2>
          <p className="text-[0.78rem] text-stone-500">{alternateNote}</p>
        </div>
        <div className="flex gap-1.5">
          <button type="button" onClick={() => setMode("oneway")} className={`rounded-[9px] px-2.5 py-1.5 text-xs font-semibold ${!showingReturn ? "bg-terracotta-500 text-white" : "border border-[#E2E8F0] bg-editorial-sand dark:border-surface-700 dark:bg-surface-850"}`}>One-Way</button>
          <button type="button" onClick={() => setMode("return")} className={`rounded-[9px] px-2.5 py-1.5 text-xs font-semibold ${showingReturn ? "bg-terracotta-500 text-white" : "border border-[#E2E8F0] bg-editorial-sand dark:border-surface-700 dark:bg-surface-850"}`}>Return</button>
        </div>
      </div>
      {!list.length ? (
        <p className="rounded-[18px] border border-[#E2E8F0] bg-white p-4 text-sm text-stone-500 dark:border-surface-700 dark:bg-surface-900">
          {showingReturn ? "No return trains for these dates." : "No outbound trains for these dates."}
        </p>
      ) : (
        list.map((train, index) => {
          const key = `${showingReturn ? "r" : "o"}-${train.train_number}-${index}`;
          return (
            <TrainCard
              key={key}
              train={train}
              returnLeg={showingReturn}
              selected={selectedIndex === index}
              classCode={
                pickedClass[key] ||
                (selectedIndex === index ? (showingReturn ? selections.returnTrainClass : selections.outboundTrainClass) || undefined : undefined)
              }
              onPickClass={(code) => {
                setPickedClass((current) => ({ ...current, [key]: code }));
                if (selectedIndex !== index) return;
                onSelections({
                  ...selections,
                  ...(showingReturn ? { returnTrainClass: code } : { outboundTrainClass: code }),
                });
              }}
              onSelect={() => {
                const chosen =
                  pickedClass[key] ||
                  (showingReturn ? selections.returnTrainClass : selections.outboundTrainClass) ||
                  train.availability?.find((row) => row.class_code)?.class_code ||
                  null;
                onSelections({
                  ...selections,
                  ...(showingReturn
                    ? { returnTrainIndex: index, returnTrainClass: chosen }
                    : { outboundTrainIndex: index, outboundTrainClass: chosen }),
                });
              }}
            />
          );
        })
      )}
    </div>
  );
}
