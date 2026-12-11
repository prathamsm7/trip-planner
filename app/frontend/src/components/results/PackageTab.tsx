"use client";

import { cappedHotelIndices } from "@/lib/selectionCaps";
import type { FlightOption, FlightsData, HotelProperty, Selections, TabId, TrainAvailability, TrainOption, TrainsData } from "@/lib/types";

interface Props {
  flights?: FlightsData;
  trains?: TrainsData | null;
  hotels: HotelProperty[] | null;
  selections: Selections;
  structured?: Record<string, unknown>;
  onEdit?: (tab: TabId) => void;
}

function nightsBetween(start?: string, end?: string) {
  if (!start || !end) return 0;
  const from = Date.parse(`${start.slice(0, 10)}T00:00:00`);
  const to = Date.parse(`${end.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(from) || Number.isNaN(to) || to <= from) return 0;
  return Math.round((to - from) / 86_400_000);
}

function stayNights(
  dates: { start?: string; end?: string } | undefined,
  structured?: Record<string, unknown>,
) {
  const spanned = nightsBetween(dates?.start, dates?.end);
  if (spanned > 0) return spanned;
  const duration = structured?.duration as { min_days?: number } | undefined;
  const days = Number(duration?.min_days);
  if (Number.isFinite(days) && days > 1) return days - 1;
  return 1;
}

function rupees(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function money(amount: number) {
  return amount > 0 ? rupees(amount) : "—";
}

function flightList(bundle?: { best_flights?: FlightOption[]; other_flights?: FlightOption[] }) {
  return [...(bundle?.best_flights ?? []), ...(bundle?.other_flights ?? [])];
}

function clock(value?: string) {
  if (!value) return "";
  const match = value.match(/(\d{1,2}:\d{2})/);
  return match?.[1] || value;
}

function flightLine(flight: FlightOption | null | undefined) {
  if (!flight) return null;
  const legs = flight.flights ?? [];
  const first = legs[0];
  const last = legs[legs.length - 1] || first;
  const stops = Math.max(0, legs.length - 1);
  const route = [
    [first?.departure_airport?.id, clock(first?.departure_airport?.time)].filter(Boolean).join(" "),
    [last?.arrival_airport?.id, clock(last?.arrival_airport?.time)].filter(Boolean).join(" "),
  ]
    .filter(Boolean)
    .join(" → ");
  return {
    title: [first?.airline, first?.flight_number].filter(Boolean).join(" ") || "Flight",
    detail: [route, stops ? `${stops} stop${stops === 1 ? "" : "s"}` : "Nonstop"].filter(Boolean).join(" · "),
    fare: typeof flight.price === "number" && Number.isFinite(flight.price) ? flight.price : 0,
  };
}

function chosenClass(train: TrainOption, classCode?: string | null): TrainAvailability | undefined {
  const rows = train.availability ?? [];
  if (classCode) {
    const match = rows.find((row) => row.class_code === classCode || row.class_label === classCode);
    if (match) return match;
  }
  return rows.find((row) => typeof row.fare === "number") ?? rows[0];
}

function trainLine(train: TrainOption | null | undefined, classCode?: string | null) {
  if (!train) return null;
  const row = chosenClass(train, classCode);
  const fare = typeof row?.fare === "number" && Number.isFinite(row.fare) ? row.fare : 0;
  const route = [
    [train.from_station_code || train.from_station_name, train.departure_time].filter(Boolean).join(" "),
    [train.to_station_code || train.to_station_name, train.arrival_time].filter(Boolean).join(" "),
  ]
    .filter(Boolean)
    .join(" → ");
  const klass = [row?.class_label || row?.class_code, row?.text || row?.status].filter(Boolean).join(" · ");
  return {
    title: [train.train_name, train.train_number ? `(${train.train_number})` : ""].filter(Boolean).join(" ") || "Train",
    detail: [route, klass].filter(Boolean).join(" · "),
    fare,
  };
}

function nightlyRate(hotel: HotelProperty) {
  const rate = hotel.rate_per_night?.extracted_lowest;
  return typeof rate === "number" && Number.isFinite(rate) ? rate : null;
}

export function PackageTab({ flights, trains, hotels, selections, structured, onEdit }: Props) {
  const outFlight = flightLine(
    selections.outboundFlightIndex != null ? flightList(flights?.outbound)[selections.outboundFlightIndex] : null
  );
  const retFlight = flightLine(
    selections.returnFlightIndex != null ? flightList(flights?.return_flights)[selections.returnFlightIndex] : null
  );
  const outTrain = trainLine(
    selections.outboundTrainIndex != null ? trains?.outbound?.[selections.outboundTrainIndex] : null,
    selections.outboundTrainClass
  );
  const retTrain = trainLine(
    selections.returnTrainIndex != null ? trains?.return?.[selections.returnTrainIndex] : null,
    selections.returnTrainClass
  );
  const dates = structured?.date_range as { start?: string; end?: string } | undefined;
  const nights = stayNights(dates, structured);
  const people = Number(structured?.number_of_people);
  const travellers = Number.isFinite(people) && people > 0 ? people : null;
  const origin = String(structured?.sourceLocation || "").trim();
  const destination = String(structured?.destinationLocation || "").trim();
  const budget = String(structured?.budget || "").trim();
  const hotelList = cappedHotelIndices(selections.hotelIndices)
    .map((index) => (hotels ?? [])[index])
    .filter(Boolean)
    .map((hotel) => {
      const rate = nightlyRate(hotel);
      const total = rate != null ? rate * nights : 0;
      return { hotel, rate, total };
    });

  const flightTotal = (outFlight?.fare ?? 0) + (retFlight?.fare ?? 0);
  const trainTotal = (outTrain?.fare ?? 0) + (retTrain?.fare ?? 0);
  const hotelTotal = hotelList.reduce((sum, stay) => sum + stay.total, 0);
  const total = flightTotal + trainTotal + hotelTotal;
  const dateLabel = dates?.start && dates?.end ? `${dates.start} – ${dates.end}` : "Dates not set";

  return (
    <section className="rounded-[18px] border border-[#E2E8F0] bg-white p-4 shadow-card dark:border-surface-700 dark:bg-surface-900">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3 dark:border-surface-700">
        <div>
          <h2 className="font-display text-[1.1rem] font-extrabold">Trip summary</h2>
          <p className="text-sm text-stone-500">Selections, dates, travellers, and the total from the fares you picked.</p>
        </div>
        <div className="text-right">
          <div className="font-mono text-[0.68rem] text-stone-500">TOTAL</div>
          <div className="font-mono text-[1.3rem] font-extrabold text-terracotta-500">{rupees(total)}</div>
        </div>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Fact label="Route" value={[origin || "Origin not set", destination || "Destination not set"].join(" → ")} />
        <Fact label="Dates" value={dateLabel} />
        <Fact label="Travellers" value={travellers ? String(travellers) : "Not set"} />
        <Fact label="Budget" value={budget || "Not set"} />
      </div>

      <div className="mt-3 flex flex-col gap-2.5">
        <ChoiceRow
          label="Outbound flight"
          title={outFlight?.title || "Not selected"}
          detail={outFlight?.detail}
          amount={money(outFlight?.fare ?? 0)}
          onEdit={() => onEdit?.("flights")}
        />
        <ChoiceRow
          label="Return flight"
          title={retFlight?.title || "Not selected"}
          detail={retFlight?.detail}
          amount={money(retFlight?.fare ?? 0)}
          onEdit={() => onEdit?.("flights")}
        />
        <ChoiceRow
          label="Outbound train"
          title={outTrain?.title || "Not selected"}
          detail={outTrain?.detail}
          amount={money(outTrain?.fare ?? 0)}
          onEdit={() => onEdit?.("trains")}
        />
        <ChoiceRow
          label="Return train"
          title={retTrain?.title || "Not selected"}
          detail={retTrain?.detail}
          amount={money(retTrain?.fare ?? 0)}
          onEdit={() => onEdit?.("trains")}
        />
        {hotelList.length ? (
          hotelList.map(({ hotel, rate, total: stayTotal }) => (
            <ChoiceRow
              key={hotel.name}
              label="Hotel"
              title={hotel.name || "Stay"}
                detail={
                  rate != null
                    ? `${rupees(rate)} / night × ${nights} night${nights === 1 ? "" : "s"}`
                    : "Nightly rate unavailable"
                }
              amount={money(stayTotal)}
              onEdit={() => onEdit?.("hotels")}
            />
          ))
        ) : (
          <ChoiceRow label="Hotel" title="Not selected" amount="—" onEdit={() => onEdit?.("hotels")} />
        )}
      </div>
    </section>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-editorial-sand px-3 py-2.5 dark:bg-surface-850">
      <div className="text-[0.72rem] font-bold text-stone-500">{label}</div>
      <div className="text-sm font-normal">{value}</div>
    </div>
  );
}

function ChoiceRow({
  label,
  title,
  detail,
  amount,
  onEdit,
}: {
  label: string;
  title: string;
  detail?: string;
  amount: string;
  onEdit: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-editorial-sand px-3 py-2.5 dark:bg-surface-850">
      <div>
        <div className="text-[0.72rem] font-bold text-stone-500">{label}</div>
        <div className="text-sm font-normal">{title}</div>
        {detail && <p className="text-sm font-normal text-stone-500">{detail}</p>}
      </div>
      <div className="flex items-center gap-2">
        <span className="font-mono font-bold">{amount}</span>
        <button type="button" onClick={onEdit} className="rounded-[9px] border border-[#E2E8F0] bg-white px-2 py-1 text-xs font-semibold dark:border-surface-700 dark:bg-surface-900">
          Edit
        </button>
      </div>
    </div>
  );
}
