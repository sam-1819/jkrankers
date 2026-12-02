"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Clock, Radio } from "lucide-react";

export interface LiveClassCardItem {
  id: string;
  topic: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  subject: { name: string };
  faculty: {
    user: {
      name: string;
      avatarUrl?: string;
    };
  };
  classSession: {
    id: string;
    liveStatus: string;
  } | null;
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function formatTimePart(value?: string) {
  if (!value) return null;
  // Support both "HH:MM" strings from Admin ScheduleFormModal and ISO timestamps
  if (/^\d{1,2}:\d{2}$/.test(value.trim())) {
    const [hStr, mStr] = value.trim().split(":");
    const h = Number(hStr);
    const m = Number(mStr);
    if (!Number.isNaN(h) && !Number.isNaN(m)) {
      const period = h >= 12 ? "PM" : "AM";
      const hour12 = h % 12 || 12;
      return `${hour12}:${String(m).padStart(2, "0")} ${period}`;
    }
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function formatDatePart(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

export function LiveClassCard({
  item,
  batchName,
}: {
  item: LiveClassCardItem;
  batchName?: string;
}) {
  const status = item.classSession?.liveStatus || "UPCOMING";
  const isLive = status === "LIVE";
  const startLabel = formatTimePart(item.startTime);
  const endLabel = formatTimePart(item.endTime);
  const dateLabel = formatDatePart(item.date || item.startTime);

  const timeText = [
    dateLabel,
    startLabel && endLabel ? `${startLabel} – ${endLabel}` : startLabel,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className="flex flex-col gap-2.5 rounded-xl border border-zinc-200/90 bg-white p-3.5 shadow-xs transition-colors hover:border-[#873BFA]/45 dark:border-white/10 dark:bg-[#121218] dark:shadow-none">
      <div className="flex items-start gap-3">
        {item.faculty.user.avatarUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={item.faculty.user.avatarUrl}
            alt={item.faculty.user.name}
            className="size-10 shrink-0 rounded-full border border-zinc-200 object-cover dark:border-white/15"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#873BFA]/12 text-xs font-bold text-[#873BFA] dark:bg-[#873BFA]/25 dark:text-[#C4A9FF]"
          >
            {getInitials(item.faculty.user.name) || "JK"}
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-semibold text-[#873BFA] dark:text-[#B5EB00]">
              {item.subject.name}
              {batchName ? ` · ${batchName}` : ""}
            </span>
            <span
              className={
                isLive
                  ? "inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-400"
                  : "inline-flex shrink-0 items-center rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold text-zinc-600 dark:bg-white/10 dark:text-white/70"
              }
            >
              {isLive && <Radio className="size-2.5" />}
              {status}
            </span>
          </div>

          <h3 className="truncate text-sm font-bold text-[#15121C] dark:text-white" title={item.topic}>
            {item.topic}
          </h3>

          <p className="truncate text-[11px] text-zinc-500 dark:text-white/55">
            {item.faculty.user.name}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-zinc-100 pt-2.5 dark:border-white/[0.07]">
        <div className="flex min-w-0 items-center gap-1.5 text-[11px] font-medium text-zinc-600 dark:text-white/65">
          <Clock className="size-3.5 shrink-0 text-[#873BFA] dark:text-[#B5EB00]" />
          <span className="truncate">{timeText || "Schedule announced soon"}</span>
        </div>

        {item.classSession && (
          <Link
            href={`/class/${item.classSession.id}`}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#873BFA] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#762AE8]"
          >
            Join
            <ArrowRight className="size-3" />
          </Link>
        )}
      </div>
    </article>
  );
}
