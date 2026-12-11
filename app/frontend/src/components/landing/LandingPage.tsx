"use client";

import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { listTrips, type SavedTripMetadata } from "@/lib/api";
import { stashPlannerPrompt } from "@/lib/plannerHandoff";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type TripKey = "goa" | "jaipur" | "manali";
type Pace = "unhurried" | "balanced" | "explorer";
type QuickTab = "weather" | "highlights" | "dayplan";

type TripIdea = {
  title: string;
  origin: string;
  destination: string;
  seasonBadge: string;
  stamp: string;
  estimatedTotal: number;
  prompt: string;
  details: [string, string][];
  dayNote: string;
  quick: Record<QuickTab, string>;
};

const TRIPS: Record<TripKey, TripIdea> = {
  goa: {
    title: "Mumbai → Goa",
    origin: "Mumbai",
    destination: "Goa",
    seasonBadge: "Peak Sunshine · January",
    stamp: "Coastal Stamp",
    estimatedTotal: 14600,
    prompt: "4 days in Goa from Mumbai in January, coastal and relaxed, budget ₹25,000",
    details: [
      ["Origin", "Mumbai"],
      ["Destination", "Goa"],
      ["Duration", "4 Days"],
      ["Travellers", "2 Adults"],
      ["Budget", "₹25,000"],
      ["Style", "Coastal & Relaxed"],
      ["Stay Type", "Boutique Resort"],
      ["Best For", "Beaches & Seafood"],
    ],
    dayNote: "Morning: Arrive & settle into North Goa. Afternoon: Fort Aguada & Panjim lanes. Evening: Sunset seafood dinner by the shore.",
    quick: {
      weather: "January in Goa: sunny and pleasant, 22°C–31°C, gentle sea breezes, and clear skies.",
      highlights: "Candolim and Baga beaches, Fontainhas in Panjim, Fort Aguada, and quiet South Goa coves.",
      dayplan: "Morning coastal arrival and check-in. Afternoon fort and cafe walk. Evening beachside seafood dinner.",
    },
  },
  jaipur: {
    title: "Delhi → Jaipur",
    origin: "Delhi",
    destination: "Jaipur",
    seasonBadge: "Crisp Winter · December",
    stamp: "Heritage Stamp",
    estimatedTotal: 12180,
    prompt: "Weekend train from Delhi to Jaipur, heritage haveli, forts and bazaars",
    details: [
      ["Origin", "Delhi"],
      ["Destination", "Jaipur"],
      ["Duration", "Weekend (3D)"],
      ["Travellers", "1 Solo"],
      ["Budget", "₹18,000"],
      ["Style", "Heritage & Culture"],
      ["Stay Type", "Heritage Haveli"],
      ["Best For", "Forts & Bazaars"],
    ],
    dayNote: "Morning: Express train arrival and haveli check-in. Afternoon: City Palace and Hawa Mahal. Evening: Nahargarh sunset and bazaars.",
    quick: {
      weather: "December in Jaipur: crisp mornings around 10°C and sunny afternoons around 23°C.",
      highlights: "Amber Fort, Hawa Mahal, City Palace, Jantar Mantar, and the walled-city bazaars.",
      dayplan: "Morning train and haveli stay. Afternoon royal courtyards. Evening fort sunset and local sweets.",
    },
  },
  manali: {
    title: "Chandigarh → Manali",
    origin: "Chandigarh",
    destination: "Manali",
    seasonBadge: "Mountain Crisp · February",
    stamp: "Alpine Stamp",
    estimatedTotal: 18900,
    prompt: "5 days in Manali from Chandigarh in February, mountain cottage and pine trails",
    details: [
      ["Origin", "Chandigarh"],
      ["Destination", "Manali"],
      ["Duration", "5 Days"],
      ["Travellers", "2 Travellers"],
      ["Budget", "₹30,000"],
      ["Style", "Scenic & Cosy"],
      ["Stay Type", "Mountain Cottage"],
      ["Best For", "Pine Trails & Views"],
    ],
    dayNote: "Morning: Scenic valley drive and cottage check-in. Afternoon: Old Manali cafes and a cedar walk. Evening: Warm dinner and stargazing.",
    quick: {
      weather: "February in Manali: chilly mornings around 4°C and bright afternoons around 16°C. Pack warm layers.",
      highlights: "Old Manali lanes, Solang valley views, the Hadimba cedar grove, and quiet riverside trails.",
      dayplan: "Morning scenic drive. Afternoon cafe and stroll. Evening warm local meal and rest.",
    },
  },
};

const HOTELS = [
  { name: "Acron Waterfront", area: "Baga", price: "₹6,200/nt", vibe: "Riverside pool and easy beach access" },
  { name: "Alila Diwa", area: "Majorda", price: "₹11,500/nt", vibe: "Lush South Goa resort and infinity pool" },
  { name: "Fontainhas Inn", area: "Panjim", price: "₹3,400/nt", vibe: "Heritage street and local cafes" },
  { name: "Palolem Cottages", area: "Palolem", price: "₹5,400/nt", vibe: "Calm bay and a laid-back beach stay" },
];

const REPLIES: Record<TripKey, string> = {
  goa: "I've updated your trip to Mumbai → Goa for 4 days in January with a ₹25,000 budget. Expect sunny 22°C–31°C weather, coastal stays, and a balanced morning, afternoon, and evening rhythm.",
  jaipur: "Loaded a weekend trip from Delhi to Jaipur in December. I've set up an express train and heritage haveli snapshot with forts, bazaars, and crisp winter days.",
  manali: "Loaded a 5-day getaway from Chandigarh to Manali in February with a cosy mountain cottage, pine trails, and relaxed evenings.",
};

const FEATURES = [
  ["01", "Remembers Your Trip Details", "Saves your starting city, destination, dates or month, duration, travellers, budget, trip style, travel preference, stay type, and notes.", "bg-terracotta-500/10 text-terracotta-500"],
  ["02", "Destination Highlights & Weather", "Brings together neighbourhoods, sights, local getting-around tips, food ideas, and seasonal or forecast weather for your travel window.", "bg-sky-500/10 text-sky-700 dark:text-sky-300"],
  ["03", "Flights, Trains & Stays", "Explore one-way or return journeys, nearby airports or alternate stations, cabin classes, and stays you can filter and compare side by side.", "bg-amber-500/10 text-amber-700 dark:text-amber-300"],
  ["04", "Morning, Afternoon & Evening Plans", "Breaks each day into balanced parts that you can tweak anytime or refresh when your transport or stay selection changes.", "bg-sky-500/10 text-sky-700 dark:text-sky-300"],
  ["05", "Package Total at a Glance", "Combines your chosen flight or train, hotel stay, and day plan into a clear package summary with an estimated total.", "bg-terracotta-500/10 text-terracotta-500"],
  ["06", "Reopen & Continue Trips", "Switch between saved trips whenever inspiration strikes, start a fresh getaway, or remove trips you no longer need.", "bg-amber-500/10 text-amber-700 dark:text-amber-300"],
];

function inr(value: number) {
  return `₹${value.toLocaleString("en-IN")}`;
}

export function LandingPage() {
  const router = useRouter();
  const [tripKey, setTripKey] = useState<TripKey>("goa");
  const [pace, setPace] = useState<Pace>("balanced");
  const [prompt, setPrompt] = useState("");
  const [reply, setReply] = useState("Loading your trip details...");
  const [status, setStatus] = useState("Ready");
  const [farDate, setFarDate] = useState(false);
  const [activeChip, setActiveChip] = useState<string>("goa");
  const [compared, setCompared] = useState<string[]>(["Acron Waterfront", "Alila Diwa"]);
  const [arrival, setArrival] = useState("Morning Flight (08:30 AM)");
  const [arrivalNote, setArrivalNote] = useState(
    "Day 1 starts with an easy coastal check-in and beach lunch. Would you like to update the day plan around this arrival or keep your current plan?",
  );
  const [quick, setQuick] = useState<QuickTab>("weather");
  const [toast, setToast] = useState("");
  const [progress, setProgress] = useState(0);
  const [saved, setSaved] = useState<SavedTripMetadata[]>([]);
  const streamRef = useRef<number | null>(null);
  const composerRef = useRef<HTMLInputElement>(null);
  const trip = TRIPS[tripKey];

  useEffect(() => {
    void listTrips().then((res) => setSaved(res.trips || [])).catch(() => setSaved([]));
    stream(
      "I've saved your Goa getaway from Mumbai (4 days in January for 2 adults, ₹25,000 budget). January brings sunny 22°C–31°C weather, great coastal stays, and a balanced morning, afternoon, and evening rhythm.",
    );
    const onScroll = () => {
      const top = window.scrollY;
      const height = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(height > 0 ? Math.min(100, (top / height) * 100) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
    // Opening line is the preview greeting.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function stream(text: string) {
    if (streamRef.current) window.clearInterval(streamRef.current);
    setReply("");
    setStatus("Crafting...");
    const words = text.split(" ");
    let index = 0;
    streamRef.current = window.setInterval(() => {
      index += 1;
      setReply(words.slice(0, index).join(" "));
      if (index >= words.length) {
        if (streamRef.current) window.clearInterval(streamRef.current);
        streamRef.current = null;
        setStatus("Updated");
      }
    }, 22);
  }

  function showToast(message: string) {
    setToast(message);
  }

  function loadTrip(key: TripKey, message?: string) {
    setTripKey(key);
    setFarDate(false);
    setQuick("weather");
    setActiveChip(key);
    stream(message || `Loaded ${TRIPS[key].title} (${TRIPS[key].seasonBadge}). Check the snapshot, then open the planner when you want the full trip.`);
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast(`Loaded ${TRIPS[key].title}`);
  }

  function openPlanner(text: string, fresh: boolean) {
    const promptText = text.trim();
    if (fresh && promptText) stashPlannerPrompt(promptText);
    router.push(fresh ? `/plan?fresh=1&t=${Date.now()}` : "/plan");
  }

  function openSaved(threadId: string) {
    localStorage.setItem("safar_thread_id", threadId);
    router.push("/plan");
  }

  function submitPrompt(event: React.FormEvent) {
    event.preventDefault();
    const value = prompt.trim();
    if (!value) {
      showToast("Type a destination or trip idea first");
      return;
    }
    const lower = value.toLowerCase();
    setPrompt("");
    if (lower.includes("2027") || lower.includes("2028") || lower.includes("august")) {
      setFarDate(true);
      setActiveChip("far");
      stream("I noted dates more than 3 months away. Confirm them below before I pull seasonal weather, stays, and route ideas.");
      return;
    }
    if (lower.includes("jaipur")) return loadTrip("jaipur", REPLIES.jaipur);
    if (lower.includes("manali")) return loadTrip("manali", REPLIES.manali);
    if (lower.includes("goa")) return loadTrip("goa", REPLIES.goa);
    setFarDate(false);
    stream(`Got it — "${value}". I've kept your trip note in the snapshot so you can shape each part of the journey.`);
    showToast("Trip note added");
  }

  const paceLabel = pace.charAt(0).toUpperCase() + pace.slice(1);
  const paceSuffix =
    pace === "unhurried"
      ? " Kept at a relaxed, unhurried pace with plenty of downtime."
      : pace === "explorer"
        ? " Packed with extra neighbourhood stops and viewpoints."
        : "";

  return (
    <div className="min-h-dvh bg-editorial-cream text-editorial-ink dark:bg-surface-950 dark:text-[#F1F5F9]">
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px]">
        <div className="h-full bg-gradient-to-r from-terracotta-500 via-amber-500 to-amber-400" style={{ width: `${progress}%` }} />
      </div>
      {toast && (
        <div className="pointer-events-none fixed bottom-4 right-4 z-[70]">
          <div className="rounded-xl bg-editorial-ink px-3.5 py-2.5 text-sm font-semibold text-editorial-cream shadow-card dark:bg-stone-100 dark:text-editorial-ink">
            {toast}
          </div>
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-editorial-cream/85 backdrop-blur-md dark:border-surface-700 dark:bg-surface-950/85">
        <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-4 px-5">
          <a href="#top" className="inline-flex items-center gap-2.5 text-[1.05rem] font-extrabold tracking-tight">
            <span className="grid h-[34px] w-[34px] place-items-center rounded-[10px] bg-terracotta-500 text-white shadow-[0_6px_16px_-4px_#0284C7]">
              <CompassIcon />
            </span>
            Safar AI
          </a>
          <nav className="hidden items-center gap-6 text-sm font-medium text-stone-600 dark:text-stone-400 md:flex">
            <a href="#how-it-works" className="hover:text-editorial-ink dark:hover:text-white">How It Works</a>
            <a href="#destinations" className="hover:text-editorial-ink dark:hover:text-white">Destinations</a>
            <a href="#try-planning" className="hover:text-editorial-ink dark:hover:text-white">Try It Live</a>
            <a href="#saved-trips" className="hover:text-editorial-ink dark:hover:text-white">Saved Trips</a>
          </nav>
          <div className="flex items-center gap-2.5">
            <ThemeToggle labeled labelStyle="mode" className="btn-sm !px-3 !py-1.5 !text-[0.78rem]" />
            <button
              type="button"
              onClick={() => openPlanner(trip.prompt, true)}
              className="rounded-[10px] bg-terracotta-500 px-3 py-1.5 text-[0.78rem] font-semibold text-white hover:bg-terracotta-600"
            >
              Start Planning
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        <section className="relative py-11">
          <div className="pointer-events-none absolute inset-x-0 -top-10 h-[360px] bg-[radial-gradient(circle_at_20%_25%,rgba(2,132,199,0.14),transparent_55%),radial-gradient(circle_at_80%_35%,rgba(245,158,11,0.16),transparent_55%)] dark:bg-[radial-gradient(circle_at_20%_25%,rgba(56,189,248,0.18),transparent_55%),radial-gradient(circle_at_80%_35%,rgba(251,191,36,0.16),transparent_55%)]" />
          <div className="relative mx-auto max-w-[1180px] px-5">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-terracotta-500/10 px-3 py-1 text-xs font-bold text-terracotta-500">
              <span>✦</span> Conversation-Based Trip Planning
            </div>
            <h1 className="max-w-3xl text-[clamp(2rem,4.4vw,3.25rem)] font-extrabold leading-[1.12] tracking-tight">
              Plan your whole trip in <span className="text-terracotta-500">one natural chat.</span>
            </h1>
            <p className="mt-4 max-w-2xl text-[0.98rem] text-stone-600 dark:text-stone-400">
              Describe where you want to go, who is travelling, and what kind of getaway you love. Safar keeps track of your trip details, checks weather and local highlights, compares flights, trains, and stays, and shapes each day around your choices.
            </p>

            <div className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-4 dark:border-surface-700 dark:bg-surface-900">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-terracotta-500">What Trip Planning Means</span>
                <span className="text-xs text-stone-500">Turning scattered ideas, dates, stays, journeys, weather and daily moments into one effortless plan</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  ["Sparks & Dates", "bg-terracotta-500"],
                  ["Journeys & Stays", "bg-sky-500"],
                  ["Weather & Places", "bg-amber-600"],
                  ["Daily Rhythm", "bg-amber-500"],
                ].map(([label, dot]) => (
                  <div key={label} className="flex items-center gap-2 rounded-xl bg-editorial-sand px-3 py-2 text-sm font-semibold dark:bg-surface-850">
                    <span className={`h-2 w-2 rounded-full ${dot}`} />
                    {label}
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 grid items-start gap-5 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-card dark:border-surface-700 dark:bg-surface-900 sm:p-5">
                <div className="mb-3 flex flex-wrap gap-2">
                  {[
                    ["goa", "4 days in Goa from Mumbai in Jan"],
                    ["jaipur", "Weekend train Delhi to Jaipur"],
                    ["manali", "5 days in Manali with mountain stay"],
                    ["far", "Trip in August 2027"],
                  ].map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        if (key === "far") {
                          setActiveChip("far");
                          setFarDate(true);
                          stream("I noted a trip in August 2027. Since those dates are more than 3 months away, please confirm below before I pull seasonal weather, stays, and route ideas.");
                          return;
                        }
                        loadTrip(key as TripKey, REPLIES[key as TripKey]);
                      }}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                        activeChip === key
                          ? "border-terracotta-500 bg-terracotta-500 text-white"
                          : "border-[#E2E8F0] bg-editorial-sand dark:border-surface-700 dark:bg-surface-850"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <form onSubmit={submitPrompt} className="flex flex-col gap-2 sm:flex-row">
                  <input
                    ref={composerRef}
                    value={prompt}
                    onChange={(event) => setPrompt(event.target.value)}
                    placeholder="Tell Safar where you want to go, when, for how many days, or your budget..."
                    className="min-w-0 flex-1 rounded-xl border border-[#E2E8F0] bg-editorial-sand px-3.5 py-2.5 text-sm outline-none focus:border-terracotta-500 dark:border-surface-700 dark:bg-surface-850"
                  />
                  <button type="submit" className="rounded-xl bg-terracotta-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-terracotta-600">
                    Plan Trip
                  </button>
                </form>
                <div className="mt-3 min-h-[92px] rounded-xl border border-[#E2E8F0] bg-editorial-sand p-3 dark:border-surface-700 dark:bg-surface-850">
                  <div className="mb-1 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-stone-500">
                    <span>Safar Assistant</span>
                    <span>{status}</span>
                  </div>
                  <p className="text-sm leading-relaxed">{reply}</p>
                </div>
                {farDate && (
                  <div className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                    <strong>These travel dates are more than 3 months away.</strong>
                    <p className="mt-1 text-stone-600 dark:text-stone-300">Would you like to confirm these future dates before checking seasonal weather, stays, and routes?</p>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setFarDate(false);
                          stream("Dates confirmed for August 2027. When you're ready, share your starting city, how many days you have, and whether you prefer flights, trains, or a mix.");
                          showToast("Future dates confirmed");
                        }}
                        className="rounded-[10px] bg-terracotta-500 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Confirm Dates
                      </button>
                      <button
                        type="button"
                        onClick={() => loadTrip("goa", REPLIES.goa)}
                        className="rounded-[10px] border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold dark:border-surface-700 dark:bg-surface-900"
                      >
                        Pick Earlier Month
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-card dark:border-surface-700 dark:bg-surface-900 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">Your Trip Snapshot</div>
                    <div className="font-display text-xl font-extrabold">{trip.title}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-full border border-dashed border-terracotta-500/50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-terracotta-500">
                      {trip.stamp}
                    </span>
                    <div className="text-right">
                      <div className="text-[0.68rem] font-bold uppercase text-stone-500">Estimated Total</div>
                      <div className="text-lg font-extrabold text-terracotta-500">{inr(trip.estimatedTotal)}</div>
                    </div>
                  </div>
                </div>
                <div className="mt-4">
                  <div className="mb-1 flex items-center justify-between text-sm font-semibold">
                    <span>{trip.origin}</span>
                    <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-800 dark:text-amber-200">{trip.seasonBadge}</span>
                    <span className="text-terracotta-500">{trip.destination}</span>
                  </div>
                  <svg viewBox="0 0 400 34" className="h-[34px] w-full" aria-hidden="true">
                    <line x1="18" y1="24" x2="382" y2="24" stroke="currentColor" strokeOpacity="0.18" strokeWidth="2" strokeDasharray="4 4" />
                    <path d="M 18 24 Q 200 2 382 24" fill="none" stroke="#0284C7" strokeWidth="2.5" />
                    <circle cx="18" cy="24" r="5" fill="#0284C7" />
                    <circle cx="382" cy="24" r="5" fill="#F59E0B" />
                  </svg>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold text-stone-500">Trip Rhythm:</span>
                  {(["unhurried", "balanced", "explorer"] as const).map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => {
                        setPace(item);
                        showToast(`Trip rhythm set to ${item.charAt(0).toUpperCase()}${item.slice(1)}`);
                      }}
                      className={`rounded-full border px-3 py-1 text-xs font-bold capitalize ${
                        pace === item
                          ? "border-terracotta-500 bg-terracotta-500 text-white"
                          : "border-[#E2E8F0] bg-editorial-sand dark:border-surface-700 dark:bg-surface-850"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {trip.details.map(([label, value]) => (
                    <div key={label} className="rounded-[10px] border border-[#E2E8F0] bg-editorial-sand px-2.5 py-2 dark:border-surface-700 dark:bg-surface-850">
                      <div className="text-[10px] font-bold uppercase text-stone-500">{label}</div>
                      <div className="truncate text-xs font-semibold">{label === "Style" ? `${paceLabel} · ${value}` : value}</div>
                    </div>
                  ))}
                </div>
                <p className="mt-3 rounded-xl bg-editorial-sand p-3 text-xs leading-relaxed text-stone-600 dark:bg-surface-850 dark:text-stone-300">
                  <strong className="text-editorial-ink dark:text-white">Sample Day 1:</strong> {trip.dayNote}
                  {paceSuffix}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a href="#try-planning" className="rounded-[10px] border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold dark:border-surface-700 dark:bg-surface-850">
                    Compare Stays & Plan
                  </a>
                  <button
                    type="button"
                    onClick={() => openPlanner(trip.prompt, true)}
                    className="rounded-[10px] bg-amber-500 px-3 py-1.5 text-xs font-semibold text-[#0F172A]"
                  >
                    Open in Planner
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="bg-white/70 py-14 dark:bg-surface-900/40">
          <div className="mx-auto max-w-[1180px] px-5">
            <SectionHead kicker="How Safar Helps You Plan" title="Everything a thoughtful trip plan brings together" body="Keep all your trip details, places to visit, weather notes, travel options, stays, and daily plans in one calm view." />
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(([num, title, body, tint]) => (
                <article key={num} className="rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-surface-700 dark:bg-surface-900">
                  <div className={`mb-3 grid h-9 w-9 place-items-center rounded-xl text-xs font-extrabold ${tint}`}>{num}</div>
                  <h3 className="font-display text-base font-extrabold">{title}</h3>
                  <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400">{body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="destinations" className="py-14">
          <div className="mx-auto max-w-[1180px] px-5">
            <SectionHead kicker="Popular Getaway Ideas" title="Start with a trip that fits your mood" body="Click any idea to load its trip details, seasonal weather, and estimated package total into the planner above." />
            <div className="grid gap-4 md:grid-cols-3">
              <DestCard kicker="Coastal · January" temp="22°C – 31°C" title="Mumbai → Goa (4 Days)" body="Sunny beaches, Latin quarter walks in Panjim, coastal shacks, and relaxed resort mornings." price="₹14,600 est." action="Load Goa Trip" onClick={() => loadTrip("goa", REPLIES.goa)} />
              <DestCard kicker="Heritage · December" temp="10°C – 23°C" title="Delhi → Jaipur (Weekend)" body="Morning express train, courtyard heritage haveli, hilltop forts, and walled-city bazaars." price="₹12,180 est." action="Load Jaipur Trip" onClick={() => loadTrip("jaipur", REPLIES.jaipur)} />
              <DestCard kicker="Mountains · February" temp="4°C – 16°C" title="Chandigarh → Manali (5 Days)" body="Crisp mountain air, cedar trails in Old Manali, cosy wooden stays, and slow valley evenings." price="₹18,900 est." action="Load Manali Trip" onClick={() => loadTrip("manali", REPLIES.manali)} />
            </div>
          </div>
        </section>

        <section id="try-planning" className="bg-white/70 py-14 dark:bg-surface-900/40">
          <div className="mx-auto max-w-[1180px] px-5">
            <SectionHead kicker="Try It Right Here" title="Hands-on moments from a real trip" body="Compare up to three stays side by side, choose whether to update or keep your day plan after changing a selection, and check weather, local highlights, or daily plans." />
            <div className="grid items-start gap-4 lg:grid-cols-3">
              <article className="rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-surface-700 dark:bg-surface-900">
                <h3 className="font-display font-extrabold">Compare Up to 3 Stays</h3>
                <p className="mb-3 mt-1 text-sm text-stone-600 dark:text-stone-400">Select up to three properties to see area, nightly price, and standout comfort side by side.</p>
                {HOTELS.map((hotel) => {
                  const checked = compared.includes(hotel.name);
                  return (
                    <label key={hotel.name} className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-editorial-sand px-3 py-2 text-sm dark:border-surface-700 dark:bg-surface-850">
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(event) => {
                            setCompared((current) => {
                              if (event.target.checked) {
                                const next = current.includes(hotel.name) ? current : [...current, hotel.name];
                                if (next.length > 3) {
                                  showToast("Showing up to 3 stays at a time");
                                  return [...next.slice(1)];
                                }
                                return next;
                              }
                              return current.filter((name) => name !== hotel.name);
                            });
                          }}
                        />
                        <span><strong>{hotel.name}</strong> <span className="text-stone-500">· {hotel.area}</span></span>
                      </span>
                      <strong>{hotel.price}</strong>
                    </label>
                  );
                })}
                <div className="mt-3 rounded-xl border border-amber-400/40 bg-amber-500/10 p-3 text-xs">
                  {compared.length === 0
                    ? "Pick at least one stay above to compare."
                    : compared.map((name) => {
                        const hotel = HOTELS.find((item) => item.name === name)!;
                        return (
                          <p key={name} className="mb-1"><strong>{hotel.name}</strong> ({hotel.area} · {hotel.price}) — <span className="text-stone-600 dark:text-stone-300">{hotel.vibe}</span></p>
                        );
                      })}
                </div>
              </article>

              <article className="rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-surface-700 dark:bg-surface-900">
                <h3 className="font-display font-extrabold">Update or Keep Day Plan</h3>
                <p className="mb-3 mt-1 text-sm text-stone-600 dark:text-stone-400">Switch your arrival option to see how Safar asks whether to refresh your day plan or keep it as is.</p>
                <div className="mb-3 flex gap-2">
                  {["Morning Flight (08:30 AM)", "Afternoon Train (02:15 PM)"].map((label) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => {
                        setArrival(label);
                        setArrivalNote(`You changed your arrival to ${label}. Update the day plan to match this timing, or keep your current day plan?`);
                      }}
                      className="flex-1 rounded-[10px] border border-[#E2E8F0] bg-editorial-sand px-2 py-2 text-xs font-semibold dark:border-surface-700 dark:bg-surface-850"
                    >
                      {label.startsWith("Morning") ? "Morning Flight" : "Afternoon Train"}
                    </button>
                  ))}
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-editorial-sand p-3 text-sm dark:border-surface-700 dark:bg-surface-850">
                  <div className="font-bold">Selected: {arrival}</div>
                  <p className="mt-1 text-xs text-stone-600 dark:text-stone-300">{arrivalNote}</p>
                  <div className="mt-3 flex gap-2">
                    <button type="button" onClick={() => { setArrivalNote("Day plan updated around your new arrival timing, keeping your afternoon and evening moments balanced."); showToast("Day plan updated"); }} className="rounded-[10px] bg-terracotta-500 px-3 py-1.5 text-xs font-semibold text-white">Update Day Plan</button>
                    <button type="button" onClick={() => { setArrivalNote("Kept your current day plan unchanged."); showToast("Kept current day plan"); }} className="rounded-[10px] border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold dark:border-surface-700 dark:bg-surface-900">Keep Current Plan</button>
                  </div>
                </div>
              </article>

              <article className="rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-surface-700 dark:bg-surface-900">
                <h3 className="font-display font-extrabold">Weather, Highlights & Day Plan</h3>
                <p className="mb-3 mt-1 text-sm text-stone-600 dark:text-stone-400">Tap between seasonal weather, local place highlights, and a sample day plan.</p>
                <div className="mb-3 grid grid-cols-3 gap-1.5">
                  {(["weather", "highlights", "dayplan"] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setQuick(tab)}
                      className={`rounded-[10px] border px-2 py-2 text-xs font-bold capitalize ${
                        quick === tab
                          ? "border-terracotta-500 bg-terracotta-500 text-white"
                          : "border-[#E2E8F0] bg-editorial-sand dark:border-surface-700 dark:bg-surface-850"
                      }`}
                    >
                      {tab === "dayplan" ? "Day Plan" : tab}
                    </button>
                  ))}
                </div>
                <div className="min-h-[132px] rounded-xl border border-[#E2E8F0] bg-editorial-sand p-3 text-sm dark:border-surface-700 dark:bg-surface-850">
                  {trip.quick[quick]}
                </div>
              </article>
            </div>
          </div>
        </section>

        <section id="saved-trips" className="py-14">
          <div className="mx-auto max-w-[1180px] px-5">
            <SectionHead kicker="Saved Trips" title="Pick up right where you left off" body="Open any saved trip to bring its details, weather, stays, and daily rhythm back into view." />
            <div className="grid gap-4 md:grid-cols-2">
              {saved.length > 0
                ? saved.slice(0, 4).map((item) => (
                    <button key={item.thread_id} type="button" onClick={() => openSaved(item.thread_id)} className="flex items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-4 text-left dark:border-surface-700 dark:bg-surface-900">
                      <div>
                        <div className="font-display font-extrabold">{item.origin && item.destination ? `${item.origin} → ${item.destination}` : item.destination || "Saved trip"}</div>
                        <div className="text-sm text-stone-500">{[item.start_date, item.end_date].filter(Boolean).join(" – ") || "Open to continue planning"}</div>
                      </div>
                      <span className="rounded-[10px] border border-[#E2E8F0] px-3 py-1.5 text-xs font-semibold dark:border-surface-700">Open Trip</span>
                    </button>
                  ))
                : (
                  <>
                    <SampleTrip title="Mumbai → Goa" detail="4 days · January · 2 travellers · Boutique coastal stay" onClick={() => loadTrip("goa", REPLIES.goa)} />
                    <SampleTrip title="Delhi → Jaipur" detail="Weekend · December · Solo · Heritage haveli and express train" onClick={() => loadTrip("jaipur", REPLIES.jaipur)} />
                  </>
                )}
            </div>
            <div className="mt-8 flex flex-col justify-between gap-5 rounded-3xl bg-gradient-to-br from-terracotta-500 to-[#0369A1] p-7 text-white shadow-card md:flex-row md:items-center md:p-8">
              <div>
                <h2 className="font-display text-2xl font-extrabold text-white">Ready to shape your next getaway?</h2>
                <p className="mt-1 max-w-xl text-sm text-white/90">Start with a single message, compare your options, and build a day-by-day plan that feels effortless.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  composerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                  window.setTimeout(() => composerRef.current?.focus(), 350);
                }}
                className="shrink-0 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-editorial-ink"
              >
                Try a Trip Idea Above
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

function SectionHead({ kicker, title, body }: { kicker: string; title: string; body: string }) {
  return (
    <div className="mb-6 max-w-2xl">
      <div className="text-xs font-bold uppercase tracking-wider text-terracotta-500">{kicker}</div>
      <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h2>
      <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">{body}</p>
    </div>
  );
}

function DestCard({ kicker, temp, title, body, price, action, onClick }: { kicker: string; temp: string; title: string; body: string; price: string; action: string; onClick: () => void }) {
  return (
    <article className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-surface-700 dark:bg-surface-900">
      <div>
        <div className="flex justify-between text-xs font-semibold text-stone-500">
          <span>{kicker}</span>
          <span>{temp}</span>
        </div>
        <h3 className="mt-2 font-display font-extrabold">{title}</h3>
        <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">{body}</p>
      </div>
      <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-3 dark:border-surface-700">
        <span className="font-extrabold text-terracotta-500">{price}</span>
        <button type="button" onClick={onClick} className="rounded-[10px] border border-[#E2E8F0] px-3 py-1.5 text-xs font-semibold dark:border-surface-700">{action}</button>
      </div>
    </article>
  );
}

function SampleTrip({ title, detail, onClick }: { title: string; detail: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-4 text-left dark:border-surface-700 dark:bg-surface-900">
      <div>
        <div className="font-display font-extrabold">{title}</div>
        <div className="text-sm text-stone-500">{detail}</div>
      </div>
      <span className="rounded-[10px] border border-[#E2E8F0] px-3 py-1.5 text-xs font-semibold dark:border-surface-700">Open Trip</span>
    </button>
  );
}

function CompassIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
    </svg>
  );
}
