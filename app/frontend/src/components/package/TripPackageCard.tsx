"use client";

interface Props {
  destination: string;
  source?: string;
  dateStart?: string;
  dateEnd?: string;
  onSelect: (tab: "itinerary" | "flights" | "trains" | "hotels" | "package") => void;
}

const jumps = [
  { key: "itinerary" as const, label: "Itinerary" },
  { key: "flights" as const, label: "Flights" },
  { key: "trains" as const, label: "Trains" },
  { key: "hotels" as const, label: "Hotels" },
];

export function TripPackageCard({ destination, onSelect }: Props) {
  return (
    <div className="mb-2 rounded-xl border border-[#E2E8F0] bg-editorial-sand px-3 py-2.5 dark:border-surface-700 dark:bg-surface-850">
      <div className="mb-2 flex items-center justify-between gap-2 text-[0.8rem] font-bold">
        <span>{destination} Package</span>
        <button type="button" onClick={() => onSelect("package")} className="text-terracotta-500">
          Open summary
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {jumps.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => onSelect(item.key)}
            className="rounded-[9px] border border-[#E2E8F0] bg-white px-2 py-1 text-[0.74rem] font-semibold dark:border-surface-700 dark:bg-surface-900"
          >
            {item.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onSelect("package")}
          className="rounded-[9px] bg-amber-500 px-2 py-1 text-[0.74rem] font-semibold text-[#0F172A] dark:bg-amber-400 dark:text-[#08111E]"
        >
          Package
        </button>
      </div>
    </div>
  );
}
