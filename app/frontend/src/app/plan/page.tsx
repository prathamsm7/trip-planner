"use client";

import { ChatPanel } from "@/components/chat/ChatPanel";
import { ResultsPanel } from "@/components/results/ResultsPanel";
import { Sidebar } from "@/components/Sidebar";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useSafarTrip } from "@/hooks/useSafarTrip";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export default function PlannerPage() {
  const trip = useSafarTrip();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobilePane, setMobilePane] = useState<"chat" | "results">("chat");
  const [chatPercent, setChatPercent] = useState(44);
  const workspaceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(max-width: 959px)").matches) setSidebarOpen(false);
  }, []);

  function startResize(event: React.PointerEvent<HTMLDivElement>) {
    event.preventDefault();
    const workspace = workspaceRef.current;
    if (!workspace) return;
    const move = (ev: PointerEvent) => {
      const rect = workspace.getBoundingClientRect();
      const sidebar = sidebarOpen && window.innerWidth >= 960 ? 248 : 0;
      const total = rect.width - sidebar - 8;
      const x = ev.clientX - rect.left - sidebar;
      setChatPercent(Math.min(68, Math.max(28, (x / total) * 100)));
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
  }

  const route = trip.structured?.sourceLocation && trip.structured?.destinationLocation
    ? `${trip.structured.sourceLocation} → ${trip.structured.destinationLocation}`
    : "New trip";

  return (
    <div className="planner-shell flex h-dvh flex-col overflow-hidden bg-editorial-cream text-editorial-ink dark:bg-surface-950 dark:text-[#F1F5F9]">
      <header className="z-40 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white px-4 dark:border-surface-700 dark:bg-surface-900">
        <Link href="/" className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap font-display text-base font-extrabold tracking-tight">
          <span className="grid h-[30px] w-[30px] place-items-center rounded-[9px] bg-terracotta-500 text-sm font-extrabold text-white">S</span>
          Safar AI
        </Link>
        <ThemeToggle labeled />
      </header>

      <div ref={workspaceRef} className="relative flex min-h-0 flex-1 overflow-hidden">
        <Sidebar
          isOpen={sidebarOpen}
          onToggle={() => setSidebarOpen(false)}
          savedTrips={trip.savedTrips || []}
          activeThreadId={trip.threadId}
          onSelectTrip={(id) => {
            void trip.switchTrip(id);
            setMobilePane("chat");
          }}
          onDeleteTrip={trip.removeTrip}
          onNewTrip={() => {
            void trip.newTrip();
            setMobilePane("chat");
          }}
        />
        <div className="flex h-full min-h-0 min-w-0 flex-1">
        <div
          className={`${mobilePane === "chat" ? "flex" : "hidden"} h-full min-h-0 w-full min-w-0 flex-col min-[960px]:flex min-[960px]:w-[var(--chat-size)] min-[960px]:shrink-0`}
          style={{ ["--chat-size" as string]: `${chatPercent}%` }}
        >
          <ChatPanel
            messages={trip.messages}
            steps={trip.steps}
            isStreaming={trip.isStreaming}
            isLoading={trip.isLoadingThread}
            onSend={trip.sendMessage}
            onToggleTrips={() => setSidebarOpen((open) => !open)}
            onShowResults={() => setMobilePane("results")}
            structured={trip.structured}
            awaitingPlanUpdate={trip.awaitingPlanUpdate}
            onConfirmPlanUpdate={trip.confirmPlanUpdate}
            onKeepPlan={trip.keepPlan}
          />
        </div>
        <div
          role="separator"
          aria-orientation="vertical"
          title="Drag to resize chat and results"
          onPointerDown={startResize}
          className="relative hidden w-2 shrink-0 cursor-col-resize bg-[#E2E8F0] hover:bg-terracotta-500/40 min-[960px]:block dark:bg-surface-700"
        >
          <span className="absolute left-1/2 top-1/2 h-8 w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-stone-400/70" />
        </div>
        <div className={`${mobilePane === "results" ? "flex" : "hidden"} h-full min-h-0 min-w-0 flex-1 flex-col min-[960px]:flex`}>
          <button
            type="button"
            onClick={() => setMobilePane("chat")}
            className="shrink-0 border-b border-[#E2E8F0] bg-white px-4 py-2 text-left text-xs font-semibold min-[960px]:hidden dark:border-surface-700 dark:bg-surface-900"
          >
            ← Chat
          </button>
          <ResultsPanel
            activeTab={trip.activeTab}
            setActiveTab={trip.setActiveTab}
            itinerarySubTab={trip.itinerarySubTab}
            setItinerarySubTab={trip.setItinerarySubTab}
            structured={trip.structured}
            itinerary={trip.itinerary}
            weather={trip.weather}
            destinationAbout={trip.destinationAbout}
            flights={trip.flights}
            trains={trip.trains}
            hotels={trip.hotels}
            selections={trip.selections}
            onSelections={trip.updateSelections}
            routeLabel={route}
            research={trip.research}
            onRebuild={trip.confirmPlanUpdate}
          />
        </div>
        </div>
      </div>
    </div>
  );
}
