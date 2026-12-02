"use client";

import React from "react";
import { ArrowRight, BookOpen, ChevronDown, FileText, Play, Radio, Video } from "lucide-react";
import { LiveClassCard, LiveClassCardItem } from "@/components/LiveClassCard";
import type { StudentNavSection } from "@/components/StudentShell";

interface StudyBatch {
  id: string;
  name: string;
  category?: { name: string };
  course: { title: string };
  schedules: LiveClassCardItem[];
  secureVideos: { id: string; title: string; playbackUrl: string }[];
  studyMaterials: { id: string; title: string; fileUrl: string }[];
}

interface StudyHubProps {
  studentName: string;
  batch: StudyBatch | null;
  batches: StudyBatch[];
  onBatchChange: (batchId: string) => void;
  onNavigate: (tab: StudentNavSection) => void;
}

export function StudyHub({
  studentName,
  batch,
  batches,
  onBatchChange,
  onNavigate,
}: StudyHubProps) {
  if (!batch) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-8 text-center dark:border-white/10 dark:bg-[#121218]">
        <div className="flex size-11 items-center justify-center rounded-xl bg-[#873BFA]/10 text-[#873BFA] dark:text-[#C4A9FF]">
          <BookOpen className="size-5" />
        </div>
        <h1 className="text-lg font-bold text-[#15121C] dark:text-white">No enrolled batches yet</h1>
        <p className="max-w-md text-xs text-zinc-500 dark:text-white/60">
          Enroll in a batch to unlock your live classes, recorded lectures, and PDF notes here.
        </p>
        <button
          type="button"
          onClick={() => onNavigate("batches")}
          className="mt-1 inline-flex items-center gap-2 rounded-xl bg-[#873BFA] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#762AE8] cursor-pointer"
        >
          Browse batches
          <ArrowRight className="size-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Header + Enrolled Batches Dropdown */}
      <header className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 dark:border-white/10 dark:bg-[#121218]">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-[11px] font-semibold text-[#873BFA] dark:text-[#B5EB00]">
            Welcome back, {studentName.split(" ")[0]} · {batch.category?.name || batch.course.title}
          </span>
          <h1 className="truncate text-lg font-bold tracking-tight text-[#15121C] dark:text-white sm:text-xl">
            {batch.name}
          </h1>
        </div>

        <div className="flex w-full flex-col gap-1 sm:w-72 shrink-0">
          <label
            htmlFor="enrolled-batches-dropdown"
            className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-white/55"
          >
            Enrolled Batches ({batches.length})
          </label>
          <div className="relative">
            <select
              id="enrolled-batches-dropdown"
              value={batch.id}
              onChange={(event) => onBatchChange(event.target.value)}
              className="w-full appearance-none rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 pr-9 text-xs font-semibold text-[#15121C] outline-none focus:border-[#873BFA] dark:border-white/15 dark:bg-[#09090E] dark:text-white cursor-pointer"
            >
              {batches.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500 dark:text-white/55" />
          </div>
        </div>
      </header>

      {/* Live & Upcoming Classes */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#873BFA] dark:text-[#B5EB00]">
            <Radio className="size-3.5" />
            Live &amp; Upcoming Classes
          </h2>
          {batch.schedules.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate("live")}
              className="text-xs font-semibold text-[#873BFA] hover:underline dark:text-[#B5EB00] cursor-pointer"
            >
              View all
            </button>
          )}
        </div>

        {batch.schedules.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {batch.schedules.map((item) => (
              <LiveClassCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-5 text-xs text-zinc-500 dark:border-white/15 dark:bg-[#121218] dark:text-white/55">
            No live or upcoming classes scheduled for this batch yet.
          </div>
        )}
      </section>

      {/* Recorded Lectures & Notes */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5 dark:border-white/10 dark:bg-[#121218]">
          <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-white/55">
            <Video className="size-3.5 text-[#873BFA]" />
            Recorded Lectures
          </h2>
          {batch.secureVideos.length === 0 ? (
            <p className="text-xs text-zinc-500 dark:text-white/55">No recorded lectures uploaded yet.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {batch.secureVideos.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3 dark:border-white/10 dark:bg-[#09090E]"
                >
                  <span className="truncate text-xs font-semibold text-[#15121C] dark:text-white">
                    {v.title}
                  </span>
                  <a
                    href={v.playbackUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#873BFA] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#762AE8]"
                  >
                    <Play className="size-3" />
                    Watch
                  </a>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5 dark:border-white/10 dark:bg-[#121218]">
          <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-white/55">
            <FileText className="size-3.5 text-[#873BFA]" />
            Notes &amp; DPPs
          </h2>
          {batch.studyMaterials.length === 0 ? (
            <p className="text-xs text-zinc-500 dark:text-white/55">No PDF notes uploaded yet.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {batch.studyMaterials.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3 dark:border-white/10 dark:bg-[#09090E]"
                >
                  <span className="truncate text-xs font-semibold text-[#15121C] dark:text-white">
                    {m.title}
                  </span>
                  <a
                    href={m.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 rounded-lg bg-[#B5EB00] px-3 py-1.5 text-[11px] font-bold text-[#15121C]"
                  >
                    PDF
                  </a>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
