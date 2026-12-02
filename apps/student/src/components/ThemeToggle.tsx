"use client";

import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const THEME_STORAGE_KEY = "jkr_student_theme";
const THEME_EVENT = "jkr-theme-change";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const sync = () => {
      setIsDark(document.documentElement.classList.contains("dark"));
    };
    sync();
    window.addEventListener(THEME_EVENT, sync);
    return () => window.removeEventListener(THEME_EVENT, sync);
  }, []);

  const toggleTheme = () => {
    const nextDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextDark ? "dark" : "light");
    } catch {
      // ignore storage failures
    }
    setIsDark(nextDark);
    window.dispatchEvent(new Event(THEME_EVENT));
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={`inline-flex items-center justify-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-[#15121C] dark:border-white/15 dark:bg-white/[0.05] dark:hover:bg-white/[0.1] dark:text-white transition-colors cursor-pointer ${className}`}
    >
      {isDark ? (
        <>
          <Sun className="h-4 w-4 text-[#B5EB00]" />
          <span className="hidden lg:inline text-xs font-medium">Light</span>
        </>
      ) : (
        <>
          <Moon className="h-4 w-4 text-[#873BFA]" />
          <span className="hidden lg:inline text-xs font-medium">Dark</span>
        </>
      )}
    </button>
  );
}
