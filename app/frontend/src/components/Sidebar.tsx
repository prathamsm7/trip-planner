"use client";

import { SavedTripMetadata } from "@/lib/api";
import { Trash2 } from "lucide-react";

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  savedTrips: SavedTripMetadata[];
  activeThreadId: string | null;
  onSelectTrip: (threadId: string) => void;
  onDeleteTrip: (threadId: string) => void;
  onNewTrip: () => void;
}

export function Sidebar({
  isOpen,
  onToggle,
  savedTrips,
  activeThreadId,
  onSelectTrip,
  onDeleteTrip,
  onNewTrip,
}: SidebarProps) {
  const formatDateRange = (start: string, end: string) => {
    if (!start) return "";
    try {
      const s = new Date(start);
      const e = end ? new Date(end) : null;
      if (!e || start === end) {
        return s.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
      }
      const sStr = s.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      const eStr = e.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
      return `${sStr} – ${eStr}`;
    } catch {
      return `${start} – ${end}`;
    }
  };

  const getTripLabel = (trip: SavedTripMetadata) => {
    const origin = trip.origin?.trim();
    const destination = trip.destination?.trim();
    if (origin && destination) return `${origin} → ${destination}`;
    if (destination) return `Trip to ${destination}`;
    return "New trip";
  };

  return (
    <aside
      className={`z-30 flex h-full min-h-0 shrink-0 flex-col overflow-hidden border-[#E2E8F0] bg-white transition-all duration-200 dark:border-surface-700 dark:bg-surface-900 max-[959px]:fixed max-[959px]:bottom-0 max-[959px]:left-0 max-[959px]:top-14 max-[959px]:h-auto max-[959px]:shadow-card ${
        isOpen
          ? "w-[248px] min-w-[248px] border-r"
          : "w-0 min-w-0 border-r-0 max-[959px]:w-[248px] max-[959px]:min-w-[248px] max-[959px]:-translate-x-full"
      }`}
    >
      <div className="flex min-h-0 min-w-[248px] flex-1 flex-col gap-3 overflow-y-auto p-3.5">
        <button
          type="button"
          onClick={onNewTrip}
          className="w-full rounded-[11px] bg-terracotta-500 py-2.5 text-sm font-semibold text-white hover:bg-terracotta-600"
        >
          + New Trip
        </button>
        <div className="flex justify-between px-1 font-mono text-[0.68rem] text-stone-500">
          <span>SAVED TRIPS</span>
          <span>{savedTrips.length}</span>
        </div>
        {savedTrips.length === 0 ? (
          <p className="px-1 text-sm text-stone-500">No trips planned yet.</p>
        ) : (
          savedTrips.map((trip) => {
            const isActive = trip.thread_id === activeThreadId;
            const dates = formatDateRange(trip.start_date, trip.end_date);
            return (
              <div
                key={trip.thread_id}
                className={`flex items-center justify-between gap-2 rounded-xl border px-2 py-2 ${
                  isActive
                    ? "border-terracotta-500/40 bg-terracotta-500/10"
                    : "border-transparent hover:bg-editorial-sand dark:hover:bg-surface-850"
                }`}
              >
                <button type="button" onClick={() => onSelectTrip(trip.thread_id)} className="min-w-0 flex-1 px-1 text-left">
                  <p className="truncate text-sm font-semibold">{getTripLabel(trip)}</p>
                  {dates && <p className="truncate text-[11px] text-stone-500">{dates}</p>}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteTrip(trip.thread_id)}
                  className="rounded-md p-1.5 text-stone-400 hover:bg-rose-500/10 hover:text-rose-600"
                  aria-label={`Delete trip to ${trip.destination || "destination"}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })
        )}
        <button type="button" onClick={onToggle} className="mt-auto text-left text-xs font-semibold text-stone-500 min-[960px]:hidden">
          Close
        </button>
      </div>
      <div className="min-w-[248px] shrink-0 border-t border-[#E2E8F0] px-3.5 py-2.5 font-mono text-[0.68rem] text-stone-500 dark:border-surface-700">
        Trip threads & selections saved
      </div>
    </aside>
  );
}
