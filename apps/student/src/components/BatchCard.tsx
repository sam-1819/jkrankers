"use client";

import React from "react";
import { BookOpen, Calendar, CheckCircle2, ChevronRight } from "lucide-react";

export interface DemoVideoItem {
  id: string;
  title: string;
  subject: string;
  faculty: string;
  duration: string;
  videoUrl: string;
}

export interface BatchFacultyProfile {
  id: string;
  name: string;
  subject: string;
  experience: string;
  photoUrl?: string;
}

export interface BatchCardData {
  id: string;
  categoryId?: string;
  categoryName: string;
  name: string;
  code: string;
  tagline: string;
  description?: string;
  subjects?: string[];
  language?: string;
  thumbnailUrl?: string;
  fee: number;
  discount: number;
  startDate: string;
  endDate?: string;
  faculty: string;
  facultyProfiles?: BatchFacultyProfile[];
  highlights: string[];
  demoVideos?: DemoVideoItem[];
}

interface BatchCardProps {
  batch: BatchCardData;
  isEnrolled?: boolean;
  enrolling?: boolean;
  onEnroll?: () => void;
  onExplore?: () => void;
  onStudy?: () => void;
}

export function formatBatchDate(dateStr?: string) {
  if (!dateStr) return "Flexible";
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  const day = parsed.getDate();
  const month = parsed.toLocaleDateString("en-IN", { month: "short" });
  const year = String(parsed.getFullYear()).slice(-2);
  return `${day} ${month}'${year}`;
}

export function BatchCard({
  batch,
  isEnrolled = false,
  enrolling = false,
  onEnroll,
  onExplore,
  onStudy,
}: BatchCardProps) {
  const finalFee = Math.round(batch.fee - (batch.fee * batch.discount) / 100);

  return (
    <div className="rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200/90 dark:border-white/10 overflow-hidden flex flex-col justify-between shadow-[0_2px_10px_-4px_rgba(21,18,28,0.06)] dark:shadow-[0_12px_30px_rgba(0,0,0,0.18)] hover:shadow-[0_14px_30px_-12px_rgba(135,59,250,0.16)] transition-all duration-200 group">
      {/* Clean 16:9 Thumbnail */}
      <div
        onClick={onExplore}
        className={`relative aspect-video w-full overflow-hidden bg-[#15121C] ${onExplore ? "cursor-pointer" : ""}`}
      >
        {batch.thumbnailUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={batch.thumbnailUrl}
            alt={batch.name}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
          />
        ) : (
          <div className="relative w-full h-full bg-gradient-to-br from-[#F3F0FF] via-[#EDE9FE] to-[#DDD6FE] dark:from-[#191229] dark:via-[#27164A] dark:to-[#15121C] p-5 flex flex-col justify-between">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-30 dark:opacity-20"
              style={{
                backgroundImage: "radial-gradient(rgba(135,59,250,0.22) 1px, transparent 1px)",
                backgroundSize: "18px 18px",
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-8 -bottom-8 h-32 w-32 rounded-full bg-[#873BFA]/20 dark:bg-[#873BFA]/35 blur-2xl"
            />
            <div className="relative space-y-1.5 my-auto max-w-[85%]">
              <div className="text-lg sm:text-xl font-extrabold tracking-tight text-[#873BFA] dark:text-[#B5EB00] uppercase leading-tight line-clamp-1">
                {batch.name.split(" ")[0]}
              </div>
              <div className="text-sm sm:text-base font-bold text-[#15121C] dark:text-white leading-snug line-clamp-2">
                {batch.name}
              </div>
              <span className="inline-block px-2.5 py-0.5 rounded-full border border-[#873BFA]/30 dark:border-white/20 bg-white/75 dark:bg-white/10 text-[10px] font-semibold text-[#15121C] dark:text-white">
                {batch.categoryName}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Exact Card Body Layout Below Thumbnail */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="flex flex-col gap-2">
          {/* Class + Language Tag */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#873BFA] dark:text-[#B5EB00]">
              {batch.categoryName}
            </span>
            <span className="px-2 py-0.5 rounded border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-white/[0.04] text-[10px] font-semibold uppercase tracking-wide text-zinc-600 dark:text-white/75">
              {batch.language || "HINGLISH"}
            </span>
          </div>

          {/* Batch Title */}
          <h3
            onClick={onExplore}
            className={`text-[15px] sm:text-base font-bold tracking-tight text-[#15121C] dark:text-white leading-snug line-clamp-1 ${
              onExplore ? "cursor-pointer hover:text-[#873BFA] dark:hover:text-[#B5EB00] transition-colors" : ""
            }`}
          >
            {batch.name}
          </h3>

          {/* Board / Tagline + Start/End Dates */}
          <div className="flex flex-col gap-1.5 pt-0.5 text-xs text-zinc-600 dark:text-white/65">
            <div className="flex items-center gap-2">
              <BookOpen className="h-3.5 w-3.5 text-zinc-400 dark:text-white/45 shrink-0" />
              <span className="line-clamp-1">{batch.tagline}</span>
            </div>
            <div className="flex items-center gap-2 tabular-nums">
              <Calendar className="h-3.5 w-3.5 text-zinc-400 dark:text-white/45 shrink-0" />
              <span>
                Starts {formatBatchDate(batch.startDate)}
                {batch.endDate ? ` – Ends ${formatBatchDate(batch.endDate)}` : ""}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Price, Discount & CTA Row */}
        <div className="pt-3 border-t border-zinc-100 dark:border-white/10 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-[#15121C] dark:text-white tabular-nums">
                ₹{finalFee.toLocaleString()}
              </span>
              {batch.discount > 0 && (
                <span className="text-xs text-zinc-400 dark:text-white/40 line-through tabular-nums">
                  ₹{batch.fee.toLocaleString()}
                </span>
              )}
            </div>
            {batch.discount > 0 && (
              <div className="text-xs font-bold text-emerald-600 dark:text-[#B5EB00] mt-0.5">
                {batch.discount}% OFF
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isEnrolled ? (
              onStudy ? (
                <button
                  type="button"
                  onClick={onStudy}
                  className="h-10 px-4 sm:px-5 rounded-xl bg-[#873BFA] hover:bg-[#762AE8] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Study
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
                  <CheckCircle2 className="h-4 w-4" />
                  Enrolled
                </span>
              )
            ) : (
              onEnroll && (
                <button
                  type="button"
                  disabled={enrolling}
                  onClick={onEnroll}
                  className="h-10 px-4 sm:px-5 rounded-xl bg-[#15121C] hover:bg-[#2A223B] dark:bg-[#873BFA] dark:hover:bg-[#762AE8] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {enrolling ? "Loading..." : "Enroll"}
                </button>
              )
            )}

            {onExplore && (
              <button
                type="button"
                onClick={onExplore}
                aria-label={`View details for ${batch.name}`}
                className="size-10 rounded-xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-white/[0.04] hover:bg-zinc-50 dark:hover:bg-white/[0.08] text-[#15121C] dark:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="size-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
