"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage, StepEvent } from "@/lib/types";
import { MarkdownMessage } from "@/components/chat/MarkdownMessage";
import { peekPlannerPrompt, clearPlannerPrompt } from "@/lib/plannerHandoff";

interface Props {
  messages: ChatMessage[];
  steps: StepEvent[];
  isStreaming: boolean;
  isLoading: boolean;
  onSend: (text: string) => void;
  onToggleTrips: () => void;
  onShowResults: () => void;
  structured?: Record<string, unknown>;
  awaitingPlanUpdate?: boolean;
  onConfirmPlanUpdate?: () => void;
  onKeepPlan?: () => void;
}

function dateLabel(start?: string, end?: string) {
  if (!start && !end) return "";
  const format = (value?: string) => {
    if (!value) return "";
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return value;
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${Number(match[3])} ${months[Number(match[2]) - 1] ?? match[2]}`;
  };
  const from = format(start);
  const to = format(end);
  if (from && to) return `${from} – ${to}`;
  return from || to;
}

export function ChatPanel({
  messages,
  steps,
  isStreaming,
  isLoading,
  onSend,
  onToggleTrips,
  onShowResults,
  structured,
  awaitingPlanUpdate,
  onConfirmPlanUpdate,
  onKeepPlan,
}: Props) {
  const dr = structured?.date_range as { start?: string; end?: string } | undefined;
  const scrollRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState("");
  const facts = [
    structured?.sourceLocation,
    structured?.destinationLocation,
    dateLabel(dr?.start, dr?.end),
  ].map((value) => (value == null ? "" : String(value).trim())).filter(Boolean);

  useEffect(() => {
    const pending = peekPlannerPrompt();
    if (pending) setDraft(pending);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, steps, isStreaming]);

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-editorial-cream dark:bg-surface-950">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E2E8F0] bg-white px-3.5 py-2.5 dark:border-surface-700 dark:bg-surface-900">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleTrips}
            className="shrink-0 rounded-[11px] border border-[#E2E8F0] bg-editorial-sand px-2.5 py-1.5 text-xs font-semibold dark:border-surface-700 dark:bg-surface-850"
            title="Toggle saved trips"
          >
            ☰ Trips
          </button>
          <button
            type="button"
            onClick={onShowResults}
            className="shrink-0 rounded-[11px] border border-[#E2E8F0] bg-editorial-sand px-2.5 py-1.5 text-xs font-semibold min-[960px]:hidden dark:border-surface-700 dark:bg-surface-850"
          >
            Results
          </button>
        </div>
        <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto">
          {facts.map((value, index) => (
            <span key={`${index}-${value}`} className="shrink-0 rounded-lg border border-[#E2E8F0] bg-editorial-sand px-2 py-0.5 text-xs font-semibold dark:border-surface-700 dark:bg-surface-850">
              {value}
            </span>
          ))}
        </div>
      </div>

      <div ref={scrollRef} className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-3.5 py-4">
        {isLoading ? (
          <div className="flex h-full min-h-[12rem] items-center justify-center" role="status" aria-live="polite">
            <div className="flex items-center gap-3 text-sm text-stone-500">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-stone-300 border-t-terracotta-500" />
              Loading conversation…
            </div>
          </div>
        ) : (
          messages.map((m) =>
            m.content.trim() ? (
              <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={
                    m.role === "user"
                      ? "max-w-[85%] rounded-[16px_16px_4px_16px] bg-terracotta-500 px-3.5 py-2.5 text-sm text-white shadow-[0_4px_14px_-6px_#0284C7]"
                      : "max-w-[92%] rounded-[16px_16px_16px_4px] border border-[#E2E8F0] bg-white px-3.5 py-3 text-sm shadow-card dark:border-surface-700 dark:bg-surface-900"
                  }
                >
                  {m.role === "assistant" ? <MarkdownMessage content={m.content} /> : m.content}
                </div>
              </div>
            ) : null,
          )
        )}

        {isStreaming && (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3 shadow-card dark:border-surface-700 dark:bg-surface-900">
            <p className="mb-2 text-xs font-semibold text-stone-500">Working on your trip</p>
            {steps.length === 0 ? (
              <p className="flex items-center gap-2 text-sm">
                <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
                Thinking…
              </p>
            ) : (
              <ul className="space-y-1.5">
                {steps.map((step, index) => {
                  const live = step.status !== "done";
                  const text = live && step.description && step.description !== step.label ? step.description : step.label;
                  return (
                    <li key={step.step_id || `${step.node}-${index}`} className="flex items-start gap-2 text-sm">
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          live ? "animate-pulse bg-amber-400" : "bg-sky-500"
                        }`}
                      />
                      <span className={live ? "font-medium" : "text-stone-500"}>{text}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      {awaitingPlanUpdate && (
        <div className="mx-3.5 mb-2 flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-amber-500/40 bg-amber-500/15 px-3 py-2.5 text-sm">
          <div>
            <strong className="block">Selection changed</strong>
            <span className="text-xs text-stone-600 dark:text-stone-300">Update the day plan around your new choice or keep the current plan?</span>
          </div>
          <div className="flex gap-1.5">
            <button type="button" onClick={onConfirmPlanUpdate} className="rounded-[9px] bg-terracotta-500 px-2.5 py-1.5 text-xs font-semibold text-white">
              Update Day Plan
            </button>
            <button type="button" onClick={onKeepPlan} className="rounded-[9px] border border-[#E2E8F0] bg-editorial-sand px-2.5 py-1.5 text-xs font-semibold dark:border-surface-700 dark:bg-surface-850">
              Keep Current Plan
            </button>
          </div>
        </div>
      )}

      <div className="shrink-0 border-t border-[#E2E8F0] bg-white px-3.5 py-2.5 dark:border-surface-700 dark:bg-surface-900">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const text = draft.trim();
            if (!text || isStreaming || isLoading) return;
            clearPlannerPrompt();
            onSend(text);
            setDraft("");
          }}
        >
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            disabled={isStreaming || isLoading}
            placeholder={isLoading ? "Loading conversation…" : "Describe a trip, pick a flight or train, or ask about weather..."}
            className="min-w-0 flex-1 rounded-xl border border-[#E2E8F0] bg-editorial-sand px-3.5 py-2.5 text-sm outline-none focus:border-terracotta-500 disabled:opacity-60 dark:border-surface-700 dark:bg-surface-850"
          />
          <button
            type="submit"
            disabled={isStreaming || isLoading || !draft.trim()}
            className="rounded-xl bg-terracotta-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-terracotta-600 disabled:opacity-50"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
