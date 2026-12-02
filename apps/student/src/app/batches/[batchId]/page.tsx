"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Play,
  PlayCircle,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { BatchCardData, DemoVideoItem, formatBatchDate } from "@/components/BatchCard";
import { StudentAuthModal } from "@/components/StudentAuthModal";
import { StudentNavSection, StudentShell } from "@/components/StudentShell";
import { ThemeToggle } from "@/components/ThemeToggle";
import { clearStudentToken, getStudentToken, studentFetch } from "@/lib/api";

const GOAL_STORAGE_KEY = "jkr_student_selected_goal";
const GOAL_CONFIRMED_KEY = "jkr_student_goal_confirmed";

interface PublicBatchPayload {
  batches: BatchCardData[];
}

interface EnrolledBatchDetail {
  id: string;
  name: string;
}

interface DashboardEnrollmentsPayload {
  student: {
    rollNumber: string | null;
    user: { name: string; userCode: string };
    enrollments: { batch: EnrolledBatchDetail }[];
  };
  notifications: { id: string }[];
}

export default function BatchDescriptionPage() {
  const params = useParams<{ batchId: string }>();
  const router = useRouter();
  const batchId = params.batchId;

  const [batch, setBatch] = useState<BatchCardData | null>(null);
  const [enrolledBatch, setEnrolledBatch] = useState<EnrolledBatchDetail | null>(null);
  const [studentMeta, setStudentMeta] = useState<{
    name: string;
    code: string;
    notificationCount: number;
  } | null>(null);
  const [confirmedGoal, setConfirmedGoal] = useState<{ id: string; name: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState(false);
  const [justBought, setJustBought] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [activeDemo, setActiveDemo] = useState<DemoVideoItem | null>(null);
  const facultyStripRef = useRef<HTMLDivElement | null>(null);

  const scrollFacultyStrip = (direction: "left" | "right") => {
    const el = facultyStripRef.current;
    if (!el) return;
    el.scrollBy({ left: direction === "left" ? -280 : 280, behavior: "smooth" });
  };

  const loadData = useCallback(async () => {
    try {
      const hasToken = Boolean(getStudentToken());
      const [pub, dash] = await Promise.all([
        studentFetch<PublicBatchPayload>("/api/student/public"),
        hasToken
          ? studentFetch<DashboardEnrollmentsPayload>("/api/student/dashboard")
          : Promise.resolve(null),
      ]);

      const found = (pub.batches || []).find((b) => b.id === batchId) || null;
      setBatch(found);

      if (dash) {
        const matched = dash.student.enrollments.find((e) => e.batch.id === batchId)?.batch || null;
        setEnrolledBatch(matched);
        setStudentMeta({
          name: dash.student.user.name,
          code: dash.student.rollNumber || dash.student.user.userCode,
          notificationCount: dash.notifications?.length || 0,
        });

        try {
          const rawGoal = localStorage.getItem(GOAL_STORAGE_KEY);
          const isConfirmed = localStorage.getItem(GOAL_CONFIRMED_KEY) === "1";
          if (rawGoal && isConfirmed) {
            setConfirmedGoal(JSON.parse(rawGoal) as { id: string; name: string });
          } else {
            setConfirmedGoal(null);
          }
        } catch {
          setConfirmedGoal(null);
        }
      } else {
        setEnrolledBatch(null);
        setStudentMeta(null);
        setConfirmedGoal(null);
      }
    } finally {
      setLoading(false);
    }
  }, [batchId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const executeBuy = async () => {
    if (!batch) return;
    setBuying(true);
    try {
      const updated = await studentFetch<DashboardEnrollmentsPayload>("/api/student/enroll", {
        method: "POST",
        body: JSON.stringify({ batchId: batch.id }),
      });
      const matched = updated.student.enrollments.find((e) => e.batch.id === batch.id)?.batch || null;
      setEnrolledBatch(matched);
      setStudentMeta({
        name: updated.student.user.name,
        code: updated.student.rollNumber || updated.student.user.userCode,
        notificationCount: updated.notifications?.length || 0,
      });
      setJustBought(true);
    } finally {
      setBuying(false);
    }
  };

  const handleBuyClick = () => {
    if (!getStudentToken()) {
      setLoginModalOpen(true);
      return;
    }
    executeBuy();
  };

  const goToStudyTab = () => {
    if (!batch) return;
    router.push(`/study?batchId=${batch.id}`);
  };

  const handleSidebarTabSelect = (nextTab: StudentNavSection) => {
    router.push(`/${nextTab}`);
  };

  const handleChangeGoal = () => {
    try {
      localStorage.removeItem(GOAL_CONFIRMED_KEY);
    } catch {}
    router.push("/");
  };

  const handleLogout = () => {
    clearStudentToken();
    try {
      localStorage.removeItem(GOAL_CONFIRMED_KEY);
    } catch {}
    router.push("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F7FC] dark:bg-[#09090E] p-4 sm:p-6 animate-pulse">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="h-8 w-32 rounded-xl bg-zinc-200 dark:bg-white/10" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-6">
              <div className="rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200/80 dark:border-white/10 p-5 sm:p-7 space-y-4">
                <div className="h-7 w-2/3 rounded bg-zinc-200 dark:bg-white/10" />
                <div className="h-4 w-1/2 rounded bg-zinc-200 dark:bg-white/10" />
                <div className="h-14 w-full rounded bg-zinc-200/70 dark:bg-white/[0.06]" />
                <div className="grid grid-cols-2 gap-4 pt-3 border-t border-zinc-200/80 dark:border-white/10">
                  <div className="h-10 rounded bg-zinc-200/70 dark:bg-white/[0.06]" />
                  <div className="h-10 rounded bg-zinc-200/70 dark:bg-white/[0.06]" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-10 rounded-xl bg-zinc-200/70 dark:bg-white/[0.06]" />
                  ))}
                </div>
              </div>
              <div className="rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200/80 dark:border-white/10 p-5 sm:p-7 space-y-4">
                <div className="h-5 w-40 rounded bg-zinc-200 dark:bg-white/10" />
                <div className="flex gap-4 overflow-hidden">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="w-[180px] sm:w-[200px] shrink-0 rounded-xl border border-zinc-200/80 dark:border-white/10 overflow-hidden">
                      <div className="aspect-square w-full bg-zinc-200 dark:bg-white/[0.08]" />
                      <div className="p-3.5 space-y-2">
                        <div className="h-4 w-3/4 mx-auto rounded bg-zinc-200 dark:bg-white/10" />
                        <div className="h-4 w-1/2 mx-auto rounded bg-zinc-200 dark:bg-white/10" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200/80 dark:border-white/10 overflow-hidden">
              <div className="aspect-video w-full bg-zinc-200 dark:bg-white/[0.08]" />
              <div className="p-5 sm:p-6 space-y-4">
                <div className="h-8 w-32 rounded bg-zinc-200 dark:bg-white/10" />
                <div className="h-12 w-full rounded-xl bg-zinc-200 dark:bg-white/10" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!batch) {
    return (
      <div className="min-h-screen bg-[#F8F7FC] dark:bg-[#09090E] text-[#15121C] dark:text-white flex flex-col items-center justify-center p-6 gap-4 text-center">
        <h1 className="text-xl font-bold">Batch not found</h1>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-[#873BFA] px-5 py-2.5 text-xs font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Batches
        </Link>
      </div>
    );
  }

  const isEnrolled = Boolean(enrolledBatch);
  const finalFee = Math.round(batch.fee - (batch.fee * batch.discount) / 100);
  const demoVideos = batch.demoVideos || [];

  const mainContent = (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/batches"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 -ml-2 rounded-xl text-xs font-semibold text-zinc-600 hover:text-[#15121C] hover:bg-zinc-100 dark:text-white/75 dark:hover:text-white dark:hover:bg-white/10 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Batches
        </Link>
      </div>

      {justBought && (
        <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 flex items-center justify-between gap-3 text-xs text-emerald-700 dark:text-emerald-300">
          <span className="inline-flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Batch unlocked! Head over to Study to access live classes, lectures, and notes.
          </span>
          <button
            type="button"
            onClick={goToStudyTab}
            className="font-bold underline shrink-0 cursor-pointer"
          >
            Go to Study Tab
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
          {/* Left Column — Batch Description, Schedule Info & Demo Videos */}
          <div className="lg:col-span-8 space-y-6">
            {/* Overview Card */}
            <div className="rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200/85 dark:border-white/10 p-5 sm:p-7 space-y-5 shadow-xs dark:shadow-none">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-[#873BFA]/10 dark:bg-[#B5EB00]/10 text-xs font-semibold text-[#873BFA] dark:text-[#B5EB00]">
                  {batch.categoryName}
                </span>
                <span className="px-2 py-0.5 rounded border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-white/[0.04] text-[10px] font-semibold uppercase tracking-wide text-zinc-600 dark:text-white/75">
                  {batch.language || "HINGLISH"}
                </span>
                <span className="text-[11px] font-mono text-zinc-400 dark:text-white/45">{batch.code}</span>
              </div>

              <div className="space-y-2">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#15121C] dark:text-white">
                  {batch.name}
                </h1>
                <p className="text-sm font-medium text-[#873BFA] dark:text-[#B5EB00]">{batch.tagline}</p>
                <p className="text-xs sm:text-sm text-zinc-600 dark:text-white/70 leading-relaxed pt-1">
                  {batch.description ||
                    "Structured batch with daily live interactive smartboard lectures, downloadable board notes, daily practice problems (DPPs), and exam-level mock tests."}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-zinc-200/80 dark:border-white/10 text-xs">
                <div className="flex items-start gap-2.5">
                  <Calendar className="h-4 w-4 text-[#873BFA] dark:text-[#B5EB00] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-zinc-500 dark:text-white/45">Duration</div>
                    <div className="font-semibold text-[#15121C] dark:text-white mt-0.5">
                      {formatBatchDate(batch.startDate)} – {formatBatchDate(batch.endDate)}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <BookOpen className="h-4 w-4 text-[#873BFA] dark:text-[#B5EB00] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-zinc-500 dark:text-white/45">Subjects</div>
                    <div className="font-semibold text-[#15121C] dark:text-white mt-0.5">
                      {(batch.subjects || ["Physics", "Chemistry", "Maths"]).join(", ")}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-white/55">
                  What&apos;s Included
                </h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {batch.highlights.map((item, idx) => (
                    <li
                      key={`${item}-${idx}`}
                      className="flex items-center gap-2.5 rounded-xl border border-zinc-200/80 dark:border-white/10 bg-[#FAFAFC] dark:bg-[#09090E] px-3 py-2.5 text-xs font-medium text-zinc-700 dark:text-white/85"
                    >
                      <CheckCircle2 className="h-4 w-4 text-[#873BFA] dark:text-[#B5EB00] shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Know Your Faculty Section — Horizontal Scrollable Strip (1:1 Photo, Subject & Experience) */}
            {batch.facultyProfiles && batch.facultyProfiles.length > 0 && (
              <div className="rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200/85 dark:border-white/10 p-5 sm:p-7 space-y-4 shadow-xs dark:shadow-none">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#873BFA] dark:text-[#B5EB00]">
                      <Users className="h-3.5 w-3.5" />
                      Faculty Team
                    </div>
                    <h2 className="text-lg font-bold text-[#15121C] dark:text-white mt-0.5">
                      Know Your Faculty
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-white/10 text-[10px] font-bold text-zinc-600 dark:text-white/75">
                      {batch.facultyProfiles.length} Mentor{batch.facultyProfiles.length === 1 ? "" : "s"}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => scrollFacultyStrip("left")}
                        aria-label="Scroll faculty left"
                        className="h-8 w-8 rounded-lg border border-zinc-200 dark:border-white/15 bg-[#FAFAFC] dark:bg-[#09090E] hover:border-[#873BFA] flex items-center justify-center text-zinc-600 dark:text-white/75 cursor-pointer transition-colors"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollFacultyStrip("right")}
                        aria-label="Scroll faculty right"
                        className="h-8 w-8 rounded-lg border border-zinc-200 dark:border-white/15 bg-[#FAFAFC] dark:bg-[#09090E] hover:border-[#873BFA] flex items-center justify-center text-zinc-600 dark:text-white/75 cursor-pointer transition-colors"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>

                <div
                  ref={facultyStripRef}
                  className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory scroll-smooth"
                >
                  {batch.facultyProfiles.map((fac) => (
                    <div
                      key={fac.id}
                      className="w-[180px] sm:w-[200px] shrink-0 snap-start rounded-xl border border-zinc-200/90 dark:border-white/10 bg-[#FAFAFC] dark:bg-[#09090E] overflow-hidden flex flex-col hover:border-[#873BFA]/60 transition-colors"
                    >
                      <div className="aspect-square w-full overflow-hidden border-b border-zinc-200/80 dark:border-white/10 bg-gradient-to-br from-[#873BFA]/15 to-[#B5EB00]/15 flex items-center justify-center">
                        {fac.photoUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={fac.photoUrl}
                            alt={fac.name}
                            className="h-full w-full object-cover aspect-square"
                          />
                        ) : (
                          <span className="text-2xl font-bold text-[#873BFA] dark:text-[#B5EB00]">
                            {fac.name.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="p-3.5 space-y-1 text-center">
                        <div className="text-sm font-bold text-[#15121C] dark:text-white truncate">
                          {fac.name}
                        </div>
                        <div className="inline-block px-2 py-0.5 rounded-full bg-[#873BFA]/10 dark:bg-[#B5EB00]/15 text-[11px] font-semibold text-[#873BFA] dark:text-[#B5EB00] truncate max-w-full">
                          {fac.subject || "Subject Faculty"}
                        </div>
                        <div className="text-[11px] font-medium text-zinc-500 dark:text-white/60 truncate pt-0.5">
                          {fac.experience ? `${fac.experience} Experience` : "Experienced Educator"}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Free Demo Videos Section */}
            <div className="rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200/85 dark:border-white/10 p-5 sm:p-7 space-y-5 shadow-xs dark:shadow-none">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#873BFA] dark:text-[#B5EB00]">
                    <PlayCircle className="h-3.5 w-3.5" />
                    Free Preview Lectures
                  </div>
                  <h2 className="text-lg font-bold text-[#15121C] dark:text-white mt-0.5">
                    Demo Videos — Watch Before You Join
                  </h2>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#B5EB00] text-[#15121C] text-[10px] font-bold">
                  {demoVideos.length} FREE VIDEOS
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {demoVideos.map((vid) => (
                  <button
                    key={vid.id}
                    type="button"
                    onClick={() => setActiveDemo(vid)}
                    className="group text-left rounded-xl border border-zinc-200/90 dark:border-white/10 overflow-hidden bg-[#FAFAFC] dark:bg-[#09090E] hover:border-[#873BFA] transition-all cursor-pointer flex flex-col justify-between"
                  >
                    <div className="relative aspect-video w-full bg-gradient-to-br from-[#191229] via-[#27164A] to-[#15121C] flex items-center justify-center p-3">
                      <div className="h-11 w-11 rounded-full bg-white/15 group-hover:bg-[#873BFA] backdrop-blur-md border border-white/25 flex items-center justify-center text-white transition-all group-hover:scale-105">
                        <Play className="h-4 w-4 ml-0.5 fill-current" />
                      </div>
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#B5EB00] text-[#15121C] text-[9px] font-extrabold uppercase">
                        Free Demo
                      </span>
                      <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/65 text-[10px] text-white font-medium">
                        <Clock className="h-2.5 w-2.5" />
                        {vid.duration}
                      </span>
                    </div>

                    <div className="p-3 space-y-1">
                      <div className="text-[10px] font-semibold text-[#873BFA] dark:text-[#B5EB00] uppercase">
                        {vid.subject}
                      </div>
                      <div className="text-xs font-bold text-[#15121C] dark:text-white line-clamp-2 leading-snug">
                        {vid.title}
                      </div>
                      <div className="text-[11px] text-zinc-500 dark:text-white/50 truncate">{vid.faculty}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column — Sticky Buy / Study Card */}
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <div className="rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200/90 dark:border-white/15 overflow-hidden shadow-lg shadow-black/5 dark:shadow-none">
              <div className="aspect-video w-full bg-gradient-to-br from-[#191229] via-[#27164A] to-[#15121C] relative p-5 flex flex-col justify-between">
                {batch.thumbnailUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={batch.thumbnailUrl} alt={batch.name} className="w-full h-full object-cover absolute inset-0" />
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1 self-start px-2.5 py-0.5 rounded-full bg-white/10 text-[10px] font-semibold text-white">
                      <Sparkles className="h-3 w-3 text-[#B5EB00]" />
                      {batch.categoryName}
                    </span>
                    <div className="text-lg font-bold text-white leading-snug">{batch.name}</div>
                  </>
                )}
              </div>

              <div className="p-5 sm:p-6 space-y-5">
                {isEnrolled ? (
                  <>
                    <div className="space-y-1.5">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
                        <CheckCircle2 className="h-4 w-4" />
                        Batch Purchased • Full Access
                      </div>
                      <div className="text-xs text-zinc-500 dark:text-white/60">
                        Valid until {formatBatchDate(batch.endDate)}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={goToStudyTab}
                      className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#873BFA] hover:bg-[#762AE8] text-white text-sm font-bold shadow-lg shadow-[#873BFA]/25 transition-all cursor-pointer"
                    >
                      Study
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <div>
                      <div className="text-[11px] font-medium text-zinc-500 dark:text-white/55">Batch Fee</div>
                      <div className="flex items-baseline gap-2 mt-0.5">
                        <span className="text-3xl font-bold text-[#15121C] dark:text-white tabular-nums">
                          ₹{finalFee.toLocaleString()}
                        </span>
                        {batch.discount > 0 && (
                          <span className="text-sm text-zinc-400 dark:text-white/40 line-through tabular-nums">
                            ₹{batch.fee.toLocaleString()}
                          </span>
                        )}
                      </div>
                      {batch.discount > 0 && (
                        <div className="text-xs font-bold text-emerald-600 dark:text-[#B5EB00] mt-1">
                          {batch.discount}% OFF • Save ₹{(batch.fee - finalFee).toLocaleString()}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={buying}
                      onClick={handleBuyClick}
                      className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#15121C] hover:bg-[#2A223B] dark:bg-[#B5EB00] dark:hover:bg-[#c6ff1a] text-white dark:text-[#15121C] text-sm font-bold shadow-md transition-all cursor-pointer disabled:opacity-50"
                    >
                      {buying ? "Processing..." : `Buy Now — ₹${finalFee.toLocaleString()}`}
                      <ArrowRight className="h-4 w-4" />
                    </button>

                    <div className="text-[11px] text-zinc-500 dark:text-white/50 text-center">
                      Includes Live Classes, Recorded Library &amp; PDF Notes
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
  );

  return (
    <>
      {confirmedGoal && studentMeta ? (
        <StudentShell
          activeTab="batches"
          onSelectTab={handleSidebarTabSelect}
          studentName={studentMeta.name}
          studentCode={studentMeta.code}
          goalName={confirmedGoal.name}
          onChangeGoal={handleChangeGoal}
          onGoHome={() => router.push("/")}
          onLogout={handleLogout}
          notificationCount={studentMeta.notificationCount}
        >
          {mainContent}
        </StudentShell>
      ) : (
        <div className="min-h-screen bg-[#F8F7FC] text-[#15121C] dark:bg-[#09090E] dark:text-white transition-colors duration-200 pb-16">
          {/* Top Navbar */}
          <header className="sticky top-0 z-30 h-16 bg-white/90 dark:bg-[#08080D]/85 backdrop-blur-xl border-b border-zinc-200 dark:border-white/10 px-4 sm:px-6 flex items-center">
            <div className="max-w-6xl w-full flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Link href="/" className="flex items-center gap-2 shrink-0">
                  <div className="h-7 w-7 rounded-lg bg-[#873BFA] flex items-center justify-center font-extrabold text-[11px] text-white">
                    JK
                  </div>
                  <span className="text-xs font-bold tracking-tight text-[#15121C] dark:text-white">JK RANKERS</span>
                </Link>
              </div>
              <ThemeToggle />
            </div>
          </header>

          <main className="max-w-6xl px-4 sm:px-6 py-6 sm:py-8">{mainContent}</main>
        </div>
      )}

      {/* Demo Video Player Modal */}
      {activeDemo && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActiveDemo(null)}
        >
          <div
            className="w-full max-w-3xl rounded-2xl bg-[#15121C] text-white border border-white/15 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#B5EB00]">
                  Free Demo Lecture • {activeDemo.subject}
                </div>
                <div className="text-sm font-bold text-white truncate">{activeDemo.title}</div>
              </div>
              <button
                type="button"
                onClick={() => setActiveDemo(null)}
                aria-label="Close video player"
                className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="aspect-video w-full bg-black">
              <video controls autoPlay playsInline className="w-full h-full" src={activeDemo.videoUrl} />
            </div>
          </div>
        </div>
      )}

      {/* Login Modal if unauthenticated student clicks Buy Now */}
      <StudentAuthModal
        open={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        onSuccess={async () => {
          setLoginModalOpen(false);
          await executeBuy();
        }}
      />
    </>
  );
}
