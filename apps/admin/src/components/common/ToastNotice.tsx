"use client";

import React, { useEffect } from "react";
import { CheckCircle2, X } from "lucide-react";

interface ToastNoticeProps {
  message: string;
  onDismiss: () => void;
  durationMs?: number;
}

/**
 * Unified dark-theme bottom-right toast with automatic dismissal.
 */
export function ToastNotice({ message, onDismiss, durationMs = 3000 }: ToastNoticeProps) {
  useEffect(() => {
    if (!message || durationMs <= 0) return;
    const timer = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(timer);
  }, [message, durationMs, onDismiss]);

  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 right-6 z-50 max-w-sm flex items-center gap-2.5 rounded-lg bg-[#181a22] border border-[#5b5bd6]/40 px-4 py-3 shadow-2xl"
    >
      <CheckCircle2 className="h-4 w-4 text-[#8484f2] shrink-0" />
      <span className="text-xs font-medium text-zinc-100 truncate">{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="text-zinc-500 hover:text-zinc-300 cursor-pointer shrink-0 ml-1"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
