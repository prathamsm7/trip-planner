"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

export function ThemeToggle({
  className = "",
  labeled = false,
  labelStyle = "short",
}: {
  className?: string;
  labeled?: boolean;
  labelStyle?: "short" | "mode";
}) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle() {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("safar-theme", next ? "dark" : "light");
    setDark(next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle light and dark theme"
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[11px] border border-stone-300/80 bg-white text-sm font-semibold text-editorial-ink transition-all hover:bg-editorial-sand active:scale-[0.97] dark:border-surface-700 dark:bg-surface-900 dark:text-stone-100 dark:hover:bg-surface-850 ${labeled ? "px-3 py-2" : "p-2"} ${className}`}
    >
      {labeled ? (
        <>
          <span className="sm:hidden">{dark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}</span>
          <span className="hidden sm:inline">
            {dark
              ? labelStyle === "mode"
                ? "Light Mode"
                : "Light"
              : labelStyle === "mode"
                ? "Dark Mode"
                : "Dark"}
          </span>
        </>
      ) : dark ? (
        <Sun className="h-4 w-4 text-amber-400" />
      ) : (
        <Moon className="h-4 w-4" />
      )}
    </button>
  );
}
