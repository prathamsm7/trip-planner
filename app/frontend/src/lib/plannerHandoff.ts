const PROMPT_KEY = "safar_pending_prompt";

export function stashPlannerPrompt(prompt: string) {
  const text = prompt.trim();
  if (!text) return;
  sessionStorage.setItem(PROMPT_KEY, text);
}

export function peekPlannerPrompt() {
  if (typeof window === "undefined") return "";
  return sessionStorage.getItem(PROMPT_KEY)?.trim() ?? "";
}

export function clearPlannerPrompt() {
  sessionStorage.removeItem(PROMPT_KEY);
}

/** True when the landing page asked the planner to start a new trip. Clears the flag from the URL. */
export function takeFreshHandoff(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get("fresh") !== "1") return false;
  params.delete("fresh");
  params.delete("t");
  const query = params.toString();
  window.history.replaceState(null, "", query ? `/plan?${query}` : "/plan");
  return true;
}
