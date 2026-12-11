"use client";

import { useMemo, useState } from "react";
import { cappedHotelIndices, HOTEL_SELECTION_CAP } from "@/lib/selectionCaps";
import type { HotelProperty, Selections } from "@/lib/types";

interface Props {
  hotels: HotelProperty[] | null;
  selections: Selections;
  onSelections: (s: Selections) => void;
}

function nightly(hotel: HotelProperty) {
  const rate = hotel.rate_per_night?.extracted_lowest;
  return typeof rate === "number" && Number.isFinite(rate) ? rate : null;
}

function budgetBand(hotel: HotelProperty) {
  const rate = nightly(hotel);
  if (rate == null) return "Mid-Range";
  if (rate < 4000) return "Budget";
  if (rate < 12000) return "Mid-Range";
  return "Luxury";
}

function stayType(hotel: HotelProperty) {
  return hotel.type?.trim() || "Stay";
}

function HotelPhoto({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-editorial-sand text-[0.65rem] text-stone-400 dark:bg-surface-850">
        No photo
      </div>
    );
  }
  return <img src={src} alt="" onError={() => setFailed(true)} className="h-16 w-16 shrink-0 rounded-xl object-cover" />;
}

function thumbnail(hotel: HotelProperty) {
  const extra = hotel as HotelProperty & { thumbnail?: string; image?: string };
  const first = hotel.images?.[0] as { thumbnail?: string; original_image?: string } | string | undefined;
  if (typeof first === "string") return first;
  return first?.thumbnail || first?.original_image || extra.thumbnail || extra.image || "";
}

export function HotelsTab({ hotels, selections, onSelections }: Props) {
  const [stayFilter, setStayFilter] = useState("All");
  const [budgetFilter, setBudgetFilter] = useState("All");

  const stayTypes = useMemo(() => ["All", ...new Set((hotels ?? []).map(stayType))], [hotels]);
  const budgets = ["All", "Budget", "Mid-Range", "Luxury"];

  if (hotels === null) {
    return <Empty>No stays loaded for this trip yet.</Empty>;
  }
  if (!hotels.length) {
    return <Empty>No accommodation found for these dates. Ask in chat to try another stay type or nearby town.</Empty>;
  }

  const filtered = hotels
    .map((hotel, index) => ({ hotel, index }))
    .filter(({ hotel }) => (stayFilter === "All" || stayType(hotel) === stayFilter) && (budgetFilter === "All" || budgetBand(hotel) === budgetFilter));

  function toggleSelect(index: number) {
    const indices = cappedHotelIndices(selections.hotelIndices);
    if (indices.includes(index)) {
      onSelections({ ...selections, hotelIndices: indices.filter((item) => item !== index) });
      return;
    }
    if (indices.length >= HOTEL_SELECTION_CAP) return;
    onSelections({ ...selections, hotelIndices: [...indices, index] });
  }

  return (
    <div>
      <div className="mb-3">
        <h2 className="font-display text-[1.1rem] font-extrabold">Hotels</h2>
        <p className="text-[0.78rem] text-stone-500">Pick up to {HOTEL_SELECTION_CAP} stays for the summary.</p>
      </div>

      <div className="mb-4 grid gap-2.5 rounded-[15px] border border-[#E2E8F0] bg-white p-3 sm:grid-cols-2 dark:border-surface-700 dark:bg-surface-900">
        <Filter label="STAY TYPE" value={stayFilter} options={stayTypes} onChange={setStayFilter} />
        <Filter label="BUDGET" value={budgetFilter} options={budgets} onChange={setBudgetFilter} />
      </div>

      <div className="grid gap-3 min-[740px]:grid-cols-2">
        {filtered.map(({ hotel, index }) => {
          const selected = cappedHotelIndices(selections.hotelIndices).includes(index);
          const atCap = cappedHotelIndices(selections.hotelIndices).length >= HOTEL_SELECTION_CAP;
          const rate = nightly(hotel);
          const priceLabel = rate != null ? `₹${rate.toLocaleString("en-IN")}` : hotel.rate_per_night?.lowest || "—";
          const image = thumbnail(hotel);
          return (
            <article
              key={index}
              className={`flex flex-col justify-between gap-3 rounded-2xl border bg-white p-4 shadow-card dark:bg-surface-900 ${
                selected ? "border-terracotta-500 shadow-[0_0_0_1px_#0284C7] dark:shadow-[0_0_0_1px_#38BDF8]" : "border-[#E2E8F0] dark:border-surface-700"
              }`}
            >
              <div className="flex gap-3">
                <HotelPhoto src={image} />
                <div className="min-w-0">
                  <div className="font-display text-[0.98rem] font-extrabold">{hotel.name || "Stay"}</div>
                  <p className="mt-1 text-sm font-normal text-stone-500">{hotel.description || `${hotel.reviews ?? 0} reviews`}</p>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-3 dark:border-surface-700">
                <div>
                  <span className="font-mono text-[0.9rem] font-extrabold">{priceLabel}</span>
                  <span className="text-[0.72rem] text-stone-500">/night</span>
                </div>
                <button
                  type="button"
                  disabled={!selected && atCap}
                  onClick={() => toggleSelect(index)}
                  className={`rounded-[9px] px-2.5 py-1.5 text-xs font-semibold disabled:opacity-40 ${
                    selected ? "bg-terracotta-500 text-white" : "border border-[#E2E8F0] bg-editorial-sand dark:border-surface-700 dark:bg-surface-850"
                  }`}
                >
                  {selected ? "Selected" : atCap ? "Limit reached" : "Select"}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function Empty({ children }: { children: string }) {
  return (
    <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-4 text-sm text-stone-500 dark:border-surface-700 dark:bg-surface-900">
      {children}
    </div>
  );
}

function Filter({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="block font-mono text-[0.68rem] text-stone-500">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-[9px] border border-[#E2E8F0] bg-editorial-sand px-2 py-1.5 font-sans text-[0.8rem] text-editorial-ink dark:border-surface-700 dark:bg-surface-850 dark:text-stone-100"
      >
        {options.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}
