"use client";

import type { DestinationResearch, FlightsData, HotelProperty, Itinerary, Selections, TabId, TrainsData, WeatherOutlook } from "@/lib/types";
import { FlightsTab } from "./FlightsTab";
import { HotelsTab } from "./HotelsTab";
import { ItineraryTab } from "./ItineraryTab";
import { PackageTab } from "./PackageTab";
import { TrainsTab } from "./TrainsTab";

interface Props {
  activeTab: TabId;
  setActiveTab: (t: TabId) => void;
  itinerarySubTab: "overview" | "daily";
  setItinerarySubTab: (t: "overview" | "daily") => void;
  structured?: Record<string, unknown>;
  itinerary?: Itinerary;
  weather?: WeatherOutlook;
  destinationAbout: string;
  research?: DestinationResearch | null;
  flights?: FlightsData;
  trains?: TrainsData | null;
  hotels: HotelProperty[] | null;
  selections: Selections;
  onSelections: (s: Selections) => void;
  routeLabel?: string;
  onRebuild?: () => void;
}

export function ResultsPanel({
  activeTab,
  setActiveTab,
  itinerarySubTab,
  setItinerarySubTab,
  structured,
  itinerary,
  weather,
  destinationAbout,
  research,
  flights,
  trains,
  hotels,
  selections,
  onSelections,
  routeLabel,
  onRebuild,
}: Props) {
  const dest = (structured?.destinationLocation as string) ?? "Destination";
  const source = (structured?.sourceLocation as string) ?? "";
  const tabs: { id: TabId; label: string }[] = [
    { id: "itinerary", label: "Itinerary" },
    { id: "flights", label: "Flights" },
    { id: "trains", label: "Trains" },
    { id: "hotels", label: "Hotels" },
    { id: "package", label: "Summary" },
  ];

  const hasFlightOptions =
    (flights?.outbound?.best_flights?.length ?? 0) > 0 ||
    (flights?.outbound?.other_flights?.length ?? 0) > 0 ||
    (flights?.return_flights?.best_flights?.length ?? 0) > 0 ||
    (flights?.return_flights?.other_flights?.length ?? 0) > 0;
  const hasTrains = (trains?.outbound?.length ?? 0) > 0 || (trains?.return?.length ?? 0) > 0 || Boolean(trains?.origin_station);
  const hasContent = Boolean(dest && dest !== "Destination") || itinerary || hasFlightOptions || hasTrains || (hotels && hotels.length);

  const packageCount = [
    selections.outboundFlightIndex,
    selections.returnFlightIndex,
    selections.outboundTrainIndex,
    selections.returnTrainIndex,
  ].filter((value) => value != null).length + (selections.hotelIndices?.length ?? 0);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-editorial-sand dark:bg-surface-850">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E2E8F0] bg-white px-4 py-2.5 dark:border-surface-700 dark:bg-surface-900">
        <div className="flex gap-1 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-[10px] border px-3 py-1.5 text-[0.78rem] font-bold ${
                activeTab === t.id
                  ? "border-terracotta-500/40 bg-terracotta-500/10 text-terracotta-600 dark:text-terracotta-400"
                  : "border-transparent text-stone-500 hover:bg-editorial-sand hover:text-editorial-ink dark:hover:bg-surface-850 dark:hover:text-white"
              }`}
            >
              {t.label}
              {t.id === "package" && (
                <span className="rounded-full bg-amber-500/15 px-1.5 font-mono text-[0.68rem] text-amber-700 dark:text-amber-300">
                  {packageCount}
                </span>
              )}
            </button>
          ))}
        </div>
        <span className="hidden shrink-0 font-mono text-[0.7rem] text-stone-500 sm:inline">{routeLabel}</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5">
        {!hasContent ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-stone-500 dark:border-surface-700 dark:bg-surface-900">
            Start chatting to generate destination weather, research, and a day plan.
          </div>
        ) : (
          <>
            {activeTab === "itinerary" && (
              <ItineraryTab
                subTab={itinerarySubTab}
                setSubTab={setItinerarySubTab}
                itinerary={itinerary}
                weather={weather}
                destinationAbout={destinationAbout}
                research={research}
                structured={structured}
                onRebuild={onRebuild}
              />
            )}
            {activeTab === "flights" && (
              <FlightsTab flights={flights} source={source} dest={dest} selections={selections} onSelections={onSelections} />
            )}
            {activeTab === "trains" && (
              <TrainsTab trains={trains} source={source} dest={dest} selections={selections} onSelections={onSelections} />
            )}
            {activeTab === "hotels" && (
              <HotelsTab hotels={hotels} selections={selections} onSelections={onSelections} />
            )}
            {activeTab === "package" && (
              <PackageTab
                flights={flights}
                trains={trains}
                hotels={hotels}
                selections={selections}
                structured={structured}
                onEdit={setActiveTab}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
