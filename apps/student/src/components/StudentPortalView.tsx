"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  Bell,
  Check,
  CreditCard,
  FileText,
  Layers,
  MessageCircleQuestion,
  Pencil,
  Play,
  Radio,
  Search,
  User,
  Video,
  X,
} from "lucide-react";
import { BatchCard } from "@/components/BatchCard";
import { BannerCarousel } from "@/components/BannerCarousel";
import { LandingPage, PublicBanner, PublicBatch, PublicCategory } from "@/components/LandingPage";
import { LiveClassCard } from "@/components/LiveClassCard";
import { SelectGoalView } from "@/components/SelectGoalView";
import { StudyHub } from "@/components/StudyHub";
import { StudentNavSection, StudentShell } from "@/components/StudentShell";
import { clearStudentToken, getStudentToken, studentFetch } from "@/lib/api";

const GOAL_STORAGE_KEY = "jkr_student_selected_goal";
const GOAL_CONFIRMED_KEY = "jkr_student_goal_confirmed";
const VALID_STUDENT_TABS: StudentNavSection[] = [
  "batches",
  "study",
  "live",
  "videos",
  "materials",
  "tests",
  "doubts",
  "notifications",
  "payments",
  "profile",
];

interface DashboardBatch {
  id: string;
  categoryId?: string;
  category?: { id?: string; name: string };
  name: string;
  course: { title: string };
  schedules: {
    id: string;
    scheduleCode: string;
    date?: string;
    startTime?: string;
    endTime?: string;
    topic: string;
    subject: { name: string };
    faculty: { user: { name: string; avatarUrl?: string } };
    classSession: { id: string; liveStatus: string } | null;
  }[];
  secureVideos: { id: string; title: string; playbackUrl: string }[];
  studyMaterials: { id: string; title: string; fileUrl: string }[];
}

interface DashboardPayload {
  student: {
    rollNumber: string | null;
    user: { name: string; mobile: string; userCode: string };
    enrollments: { batch: DashboardBatch }[];
  };
  notifications: { id: string; title: string; body: string }[];
}

interface PublicCatalogData {
  banners?: PublicBanner[];
  categories: PublicCategory[];
  batches: PublicBatch[];
}

interface QuickDoubt {
  id: string;
  subject: string;
  question: string;
  status: "OPEN" | "RESOLVED";
  createdAt: string;
}

export function StudentPortalView({
  initialTab = "batches",
  allowLanding = false,
}: {
  initialTab?: StudentNavSection;
  allowLanding?: boolean;
}) {
  const router = useRouter();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [catalog, setCatalog] = useState<PublicCatalogData>({ banners: [], categories: [], batches: [] });
  const [hasToken, setHasToken] = useState(false);
  const [showLanding, setShowLanding] = useState(allowLanding);
  const [goalConfirmed, setGoalConfirmed] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<PublicCategory | null>(null);
  const [showAllClassBatches, setShowAllClassBatches] = useState(false);
  const [batchSearch, setBatchSearch] = useState("");
  const [tab, setTab] = useState<StudentNavSection>(initialTab);
  const [studyBatchId, setStudyBatchId] = useState<string>("");

  const [doubts, setDoubts] = useState<QuickDoubt[]>([]);
  const [doubtSubject, setDoubtSubject] = useState("Physics");
  const [doubtText, setDoubtText] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [savingName, setSavingName] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab") as StudentNavSection | null;
    const batchParam = params.get("batchId");
    if (tabParam && VALID_STUDENT_TABS.includes(tabParam)) {
      setTab(tabParam);
    }
    if (batchParam) {
      setStudyBatchId(batchParam);
    }
  }, []);

  const lastRefreshRef = useRef<number>(0);

  const loadAuthenticatedWorkspace = useCallback((requireGoalStep: boolean, keepLanding = false) => {
    setHasToken(true);
    if (!keepLanding) {
      setShowLanding(false);
    }
    lastRefreshRef.current = Date.now();

    let storedGoal: PublicCategory | null = null;
    let isConfirmed = false;
    try {
      const rawGoal = localStorage.getItem(GOAL_STORAGE_KEY);
      if (rawGoal) storedGoal = JSON.parse(rawGoal) as PublicCategory;
      isConfirmed = localStorage.getItem(GOAL_CONFIRMED_KEY) === "1";
    } catch {
      // ignore storage errors
    }

    if (requireGoalStep) {
      try {
        localStorage.removeItem(GOAL_CONFIRMED_KEY);
      } catch {}
      isConfirmed = false;
    }

    setSelectedGoal(storedGoal);
    setGoalConfirmed(Boolean(!requireGoalStep && isConfirmed && storedGoal));

    Promise.all([
      studentFetch<DashboardPayload>("/api/student/dashboard"),
      studentFetch<PublicCatalogData>("/api/student/public"),
    ])
      .then(([dash, pub]) => {
        setData(dash);
        setCatalog({
          banners: pub.banners || [],
          categories: pub.categories || [],
          batches: pub.batches || [],
        });
      })
      .catch(() => {
        clearStudentToken();
        setHasToken(false);
        setShowLanding(true);
      });
  }, []);

  const refreshLiveData = useCallback((force = false) => {
    if (!getStudentToken()) return;
    const now = Date.now();
    if (!force && now - lastRefreshRef.current < 15_000) return;
    lastRefreshRef.current = now;
    Promise.all([
      studentFetch<DashboardPayload>("/api/student/dashboard"),
      studentFetch<PublicCatalogData>("/api/student/public"),
    ])
      .then(([dash, pub]) => {
        setData(dash);
        setCatalog({
          banners: pub.banners || [],
          categories: pub.categories || [],
          batches: pub.batches || [],
        });
      })
      .catch(() => {
        // ignore transient refresh failures
      });
  }, []);

  useEffect(() => {
    const token = getStudentToken();
    if (!token) {
      setHasToken(false);
      if (allowLanding) {
        setShowLanding(true);
      } else {
        router.replace("/login");
      }
      return;
    }
    const hasExplicitTab =
      typeof window !== "undefined" && Boolean(new URLSearchParams(window.location.search).get("tab"));
    loadAuthenticatedWorkspace(false, allowLanding && !hasExplicitTab);
  }, [allowLanding, loadAuthenticatedWorkspace, router]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onFocus = () => refreshLiveData(false);
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refreshLiveData]);

  useEffect(() => {
    if (!goalConfirmed && hasToken && data) {
      refreshLiveData(false);
    }
  }, [goalConfirmed, hasToken, data, refreshLiveData]);

  const navigateToTab = (nextTab: StudentNavSection, batchId?: string) => {
    setTab(nextTab);
    if (batchId) setStudyBatchId(batchId);
    router.push(batchId ? `/${nextTab}?batchId=${batchId}` : `/${nextTab}`);
  };

  const handleLogout = () => {
    clearStudentToken();
    try {
      localStorage.removeItem(GOAL_CONFIRMED_KEY);
    } catch {}
    setHasToken(false);
    setData(null);
    setGoalConfirmed(false);
    setShowLanding(true);
    router.push("/");
  };

  const handleConfirmGoal = (category: PublicCategory) => {
    setSelectedGoal(category);
    setGoalConfirmed(true);
    setShowAllClassBatches(false);
    const targetTab = tab === "study" && studyBatchId ? "study" : initialTab || "batches";
    setTab(targetTab);
    try {
      localStorage.setItem(GOAL_STORAGE_KEY, JSON.stringify(category));
      localStorage.setItem(GOAL_CONFIRMED_KEY, "1");
    } catch {
      // ignore storage errors
    }
    if (allowLanding) {
      router.push(studyBatchId && targetTab === "study" ? `/study?batchId=${studyBatchId}` : `/${targetTab}`);
    }
  };

  if (showLanding) {
    return (
      <LandingPage
        isLoggedIn={hasToken && Boolean(data)}
        onOpenClassroom={() => router.push("/batches")}
        onLoginSuccess={() => loadAuthenticatedWorkspace(false)}
      />
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#F8F7FC] dark:bg-[#08080D] flex animate-pulse">
        {/* Desktop Sidebar Skeleton */}
        <aside className="hidden lg:flex w-56 shrink-0 flex-col gap-5 border-r border-zinc-200 dark:border-white/10 bg-white dark:bg-[#08080D] p-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-zinc-200 dark:border-white/10">
            <div className="h-9 w-9 rounded-xl bg-zinc-200 dark:bg-white/10" />
            <div className="space-y-1.5 flex-1">
              <div className="h-3.5 w-24 rounded bg-zinc-200 dark:bg-white/10" />
              <div className="h-2.5 w-16 rounded bg-zinc-200 dark:bg-white/10" />
            </div>
          </div>
          <div className="h-12 rounded-xl bg-zinc-200/80 dark:bg-white/[0.06]" />
          <div className="space-y-2.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-9 rounded-xl bg-zinc-200/70 dark:bg-white/[0.05]" />
            ))}
          </div>
        </aside>

        {/* Main Content Skeleton */}
        <div className="flex-1 flex flex-col">
          <div className="h-16 bg-white dark:bg-[#08080D] border-b border-zinc-200 dark:border-white/10 px-4 sm:px-6 flex items-center justify-between">
            <div className="h-4 w-28 rounded bg-zinc-200 dark:bg-white/10" />
            <div className="flex items-center gap-2">
              <div className="h-8 w-20 rounded-xl bg-zinc-200 dark:bg-white/10" />
              <div className="h-8 w-8 rounded-xl bg-zinc-200 dark:bg-white/10" />
            </div>
          </div>
          <div className="max-w-7xl w-full p-4 sm:p-6 space-y-6">
            <div className="h-10 w-full max-w-md rounded-xl bg-zinc-200/80 dark:bg-white/[0.06]" />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200/80 dark:border-white/10 overflow-hidden"
                >
                  <div className="aspect-video w-full bg-zinc-200 dark:bg-white/[0.08]" />
                  <div className="p-4 sm:p-5 space-y-3">
                    <div className="h-3 w-24 rounded bg-zinc-200 dark:bg-white/10" />
                    <div className="h-4 w-3/4 rounded bg-zinc-200 dark:bg-white/10" />
                    <div className="h-3 w-1/2 rounded bg-zinc-200 dark:bg-white/10" />
                    <div className="pt-3 border-t border-zinc-100 dark:border-white/10 flex items-center justify-between">
                      <div className="h-6 w-20 rounded bg-zinc-200 dark:bg-white/10" />
                      <div className="h-9 w-24 rounded-xl bg-zinc-200 dark:bg-white/10" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!goalConfirmed || !selectedGoal) {
    return (
      <SelectGoalView
        studentName={data.student.user.name}
        categories={catalog.categories}
        batches={catalog.batches}
        initialGoalId={selectedGoal?.id}
        onConfirmGoal={handleConfirmGoal}
        onLogout={handleLogout}
        onGoHome={() => setShowLanding(true)}
      />
    );
  }

  const handleSaveProfileName = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameDraft.trim();
    if (trimmed.length < 2) return;
    setSavingName(true);
    try {
      const res = await studentFetch<{ name: string }>("/api/student/profile", {
        method: "PATCH",
        body: JSON.stringify({ name: trimmed }),
      });
      setData((prev) =>
        prev
          ? {
              ...prev,
              student: {
                ...prev.student,
                user: { ...prev.student.user, name: res.name || trimmed },
              },
            }
          : prev
      );
      setEditingName(false);
    } finally {
      setSavingName(false);
    }
  };

  const handleAskDoubt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!doubtText.trim()) return;
    setDoubts((prev) => [
      {
        id: `dbt-${Date.now()}`,
        subject: doubtSubject,
        question: doubtText.trim(),
        status: "OPEN",
        createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
      ...prev,
    ]);
    setDoubtText("");
  };

  const allEnrolledBatches = data.student.enrollments.map((e) => e.batch);
  const matchesSelectedGoal = (batch: {
    categoryId?: string;
    category?: { id?: string; name: string };
    categoryName?: string;
  }) =>
    batch.categoryId === selectedGoal.id ||
    batch.category?.id === selectedGoal.id ||
    batch.category?.name === selectedGoal.name ||
    batch.categoryName === selectedGoal.name;

  const enrolledForGoal = showAllClassBatches
    ? allEnrolledBatches
    : allEnrolledBatches.filter((b) => matchesSelectedGoal(b));

  const catalogBatchesForGoal = showAllClassBatches
    ? catalog.batches
    : catalog.batches.filter((b) => matchesSelectedGoal(b));

  const activeBatches = enrolledForGoal;
  const selectedStudyBatch =
    allEnrolledBatches.find((b) => b.id === studyBatchId) || allEnrolledBatches[0] || null;

  return (
    <StudentShell
      activeTab={tab}
      onSelectTab={(nextTab) => navigateToTab(nextTab)}
      studentName={data.student.user.name}
      studentCode={data.student.rollNumber || data.student.user.userCode}
      goalName={selectedGoal.name}
      onChangeGoal={() => setGoalConfirmed(false)}
      onGoHome={() => router.push("/")}
      onLogout={handleLogout}
      notificationCount={data.notifications.length}
    >
      {/* 1. STUDY HUB */}
      {tab === "study" && (
        <StudyHub
          studentName={data.student.user.name}
          batch={selectedStudyBatch}
          batches={allEnrolledBatches}
          onBatchChange={(id) => {
            setStudyBatchId(id);
            router.replace(`/study?batchId=${id}`);
          }}
          onNavigate={(nextTab) => navigateToTab(nextTab)}
        />
      )}
      {/* 2. BATCHES */}
      {tab === "batches" && (() => {
        const query = batchSearch.trim().toLowerCase();
        const filteredBatches = query
          ? catalogBatchesForGoal.filter(
              (b) =>
                b.name.toLowerCase().includes(query) ||
                b.tagline.toLowerCase().includes(query) ||
                b.categoryName.toLowerCase().includes(query)
            )
          : catalogBatchesForGoal;

        const activeBanners = (catalog.banners || []).filter(
          (b) =>
            b.isActive !== false &&
            (Boolean(b.imageUrl) || Boolean(b.title)) &&
            (b.platform === undefined || b.platform === "ALL" || b.platform === "WEB")
        );

        return (
          <div className="flex flex-col gap-5">
            {activeBanners.length > 0 && (
              <div className="rounded-2xl overflow-hidden border border-zinc-200/80 dark:border-white/10">
                <BannerCarousel banners={activeBanners} bgClassName="bg-[#15121C]" />
              </div>
            )}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <h2 className="text-base font-bold text-[#15121C] dark:text-white">
                  {showAllClassBatches ? "All Batches" : `${selectedGoal.name} Batches`}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-white/55">
                  {filteredBatches.length} {filteredBatches.length === 1 ? "batch" : "batches"} available
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 sm:flex-initial">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-zinc-400 dark:text-white/40" />
                  <input
                    type="search"
                    value={batchSearch}
                    onChange={(e) => setBatchSearch(e.target.value)}
                    placeholder="Search batches..."
                    className="w-full sm:w-56 rounded-xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#121218] pl-8 pr-3 py-2 text-xs text-[#15121C] dark:text-white placeholder:text-zinc-400 dark:placeholder:text-white/40 focus:border-[#873BFA] outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setShowAllClassBatches((v) => !v)}
                  className="rounded-xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#121218] px-3 py-2 text-xs font-semibold text-[#873BFA] dark:text-[#B5EB00] hover:border-[#873BFA]/50 transition-colors cursor-pointer"
                >
                  {showAllClassBatches ? `Only ${selectedGoal.name}` : "All Classes"}
                </button>

                <button
                  type="button"
                  onClick={() => setGoalConfirmed(false)}
                  className="rounded-xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#121218] px-3 py-2 text-xs font-semibold text-zinc-600 dark:text-white/75 hover:text-[#15121C] dark:hover:text-white transition-colors cursor-pointer"
                >
                  Change Goal
                </button>
              </div>
            </div>

            {filteredBatches.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/10 p-8 text-center flex flex-col items-center gap-2">
                <Layers className="size-6 text-zinc-400 dark:text-white/40" />
                <div className="text-sm font-semibold text-[#15121C] dark:text-white">No matching batches</div>
                <p className="text-xs text-zinc-500 dark:text-white/60">
                  {query ? "Try clearing your search or switching to All Classes." : `No batches published yet for ${selectedGoal.name}.`}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredBatches.map((batch) => (
                  <BatchCard
                    key={batch.id}
                    batch={batch}
                    isEnrolled={allEnrolledBatches.some((eb) => eb.id === batch.id)}
                    onExplore={() => router.push(`/batches/${batch.id}`)}
                    onStudy={() => navigateToTab("study", batch.id)}
                    onEnroll={() => router.push(`/batches/${batch.id}`)}
                  />
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* 3. LIVE CLASSES */}
      {tab === "live" && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-base font-bold text-[#15121C] dark:text-white">Live &amp; Upcoming Classes</h2>
            <p className="text-xs text-zinc-500 dark:text-white/55">
              Scheduled classrooms for your {selectedGoal.name} batches
            </p>
          </div>
          {activeBatches.flatMap((b) => b.schedules).length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/10 p-8 text-center flex flex-col items-center gap-3">
              <Radio className="size-6 text-[#873BFA] dark:text-[#B5EB00]" />
              <div className="text-sm font-semibold text-[#15121C] dark:text-white">No live or scheduled classes yet</div>
              <p className="text-xs text-zinc-500 dark:text-white/60">
                Enroll in a batch under {selectedGoal.name} to access live classrooms and schedules.
              </p>
              <button
                type="button"
                onClick={() => setTab("batches")}
                className="inline-flex items-center px-4 py-2 rounded-xl bg-[#873BFA] hover:bg-[#762AE8] text-xs font-semibold text-white cursor-pointer"
              >
                Browse {selectedGoal.name} Batches
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {activeBatches.flatMap((b) =>
                b.schedules.map((s) => (
                  <LiveClassCard key={s.id} item={s} batchName={b.name} />
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* 4. RECORDED LECTURES */}
      {tab === "videos" && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-base font-bold text-[#15121C] dark:text-white">Recorded Lectures</h2>
            <p className="text-xs text-zinc-500 dark:text-white/55">
              Watch full-length lecture recordings anytime
            </p>
          </div>
          {activeBatches.flatMap((b) => b.secureVideos).length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/10 p-8 text-center flex flex-col items-center gap-3">
              <Video className="size-6 text-[#873BFA] dark:text-[#B5EB00]" />
              <div className="text-sm font-semibold text-[#15121C] dark:text-white">No recorded lectures available yet</div>
              <p className="text-xs text-zinc-500 dark:text-white/60">
                Enroll in a batch under {selectedGoal.name} to watch recorded lectures.
              </p>
              <button
                type="button"
                onClick={() => setTab("batches")}
                className="inline-flex items-center px-4 py-2 rounded-xl bg-[#873BFA] hover:bg-[#762AE8] text-xs font-semibold text-white cursor-pointer"
              >
                Browse {selectedGoal.name} Batches
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {activeBatches.flatMap((b) =>
                b.secureVideos.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/10 p-4 flex justify-between items-center gap-4 shadow-xs dark:shadow-none"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-[#873BFA] dark:text-[#B5EB00] truncate">{b.name}</div>
                      <div className="font-semibold text-sm text-[#15121C] dark:text-white mt-0.5 truncate">{v.title}</div>
                    </div>
                    <a
                      href={v.playbackUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#873BFA] hover:bg-[#762AE8] text-xs font-semibold text-white transition-colors"
                    >
                      <Play className="size-3.5" />
                      Play
                    </a>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* 5. NOTES & DPPS */}
      {tab === "materials" && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-base font-bold text-[#15121C] dark:text-white">Notes &amp; DPPs</h2>
            <p className="text-xs text-zinc-500 dark:text-white/55">
              Downloadable board notes and daily practice problems
            </p>
          </div>
          {activeBatches.flatMap((b) => b.studyMaterials).length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/10 p-8 text-center flex flex-col items-center gap-3">
              <FileText className="size-6 text-[#873BFA] dark:text-[#B5EB00]" />
              <div className="text-sm font-semibold text-[#15121C] dark:text-white">No study materials unlocked yet</div>
              <p className="text-xs text-zinc-500 dark:text-white/60">
                Enroll in a batch under {selectedGoal.name} to access PDF notes and DPPs.
              </p>
              <button
                type="button"
                onClick={() => setTab("batches")}
                className="inline-flex items-center px-4 py-2 rounded-xl bg-[#873BFA] hover:bg-[#762AE8] text-xs font-semibold text-white cursor-pointer"
              >
                Browse {selectedGoal.name} Batches
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {activeBatches.flatMap((b) =>
                b.studyMaterials.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/10 p-4 flex justify-between items-center gap-4 shadow-xs dark:shadow-none"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] text-zinc-500 dark:text-white/55 truncate">{b.name}</div>
                      <div className="font-semibold text-sm text-[#15121C] dark:text-white mt-0.5 truncate">{m.title}</div>
                    </div>
                    <a
                      href={m.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 min-h-[38px] inline-flex items-center px-4 py-2 rounded-xl bg-[#B5EB00] hover:bg-[#c6ff1a] text-[#15121C] text-xs font-bold transition-colors"
                    >
                      Open PDF
                    </a>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* 6. TEST SERIES & RESULTS */}
      {tab === "tests" && (
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#873BFA] dark:text-[#B5EB00]">
                <Award className="size-4" />
                {selectedGoal.name} Test Series
              </div>
              <h2 className="text-base font-bold text-[#15121C] dark:text-white">
                Practice Tests &amp; Rank Analysis
              </h2>
              <p className="text-xs text-zinc-500 dark:text-white/60">
                Attempt scheduled full-syllabus and chapter tests with instant scorecards.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTab("batches")}
              className="shrink-0 px-4 py-2 rounded-xl bg-[#873BFA] hover:bg-[#762AE8] text-xs font-semibold text-white cursor-pointer"
            >
              View Test Batches
            </button>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/10 p-6 text-center text-xs text-zinc-500 dark:text-white/60">
            {allEnrolledBatches.length === 0
              ? "Enroll in a batch or test series to unlock upcoming mock tests and detailed score reports."
              : "Your next scheduled Sunday Mock Test opens automatically at 10:00 AM."}
          </div>
        </div>
      )}

      {/* 7. MY DOUBTS */}
      {tab === "doubts" && (
        <div className="flex flex-col gap-4">
          <form
            onSubmit={handleAskDoubt}
            className="rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/10 p-5 flex flex-col gap-3"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-[#15121C] dark:text-white">
              <MessageCircleQuestion className="size-4 text-[#873BFA] dark:text-[#B5EB00]" />
              Ask a Question ({selectedGoal.name})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={doubtSubject}
                onChange={(e) => setDoubtSubject(e.target.value)}
                className="rounded-xl bg-zinc-50 dark:bg-[#09090E] border border-zinc-200 dark:border-white/15 px-3 py-2.5 text-xs text-[#15121C] dark:text-white focus:outline-none focus:border-[#873BFA]"
              >
                <option value="Physics">Physics</option>
                <option value="Chemistry">Chemistry</option>
                <option value="Mathematics">Mathematics</option>
                <option value="Biology">Biology</option>
                <option value="Science">Science</option>
              </select>
              <input
                type="text"
                placeholder="Type your topic or concept question..."
                value={doubtText}
                onChange={(e) => setDoubtText(e.target.value)}
                className="sm:col-span-2 rounded-xl bg-zinc-50 dark:bg-[#09090E] border border-zinc-200 dark:border-white/15 px-3.5 py-2.5 text-xs text-[#15121C] dark:text-white focus:outline-none focus:border-[#873BFA]"
                required
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#873BFA] hover:bg-[#762AE8] text-xs font-semibold text-white cursor-pointer"
              >
                Submit Doubt
              </button>
            </div>
          </form>

          {doubts.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/10 p-6 text-center text-xs text-zinc-500 dark:text-white/60">
              No doubts submitted yet. You can also ask slide-linked doubts directly inside a live lecture.
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {doubts.map((d) => (
                <div
                  key={d.id}
                  className="rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/10 p-4 flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="text-[11px] font-semibold text-[#873BFA] dark:text-[#B5EB00]">
                      {d.subject} · {d.createdAt}
                    </div>
                    <div className="text-xs text-[#15121C] dark:text-white mt-1">{d.question}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[10px] font-bold shrink-0">
                    {d.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 8. NOTIFICATIONS */}
      {tab === "notifications" && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-base font-bold text-[#15121C] dark:text-white">Notifications</h2>
            <p className="text-xs text-zinc-500 dark:text-white/55">Latest updates and announcements</p>
          </div>
          {data.notifications.map((n) => (
            <div
              key={n.id}
              className="rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/10 p-4 flex items-start gap-3 shadow-xs dark:shadow-none"
            >
              <Bell className="size-4 text-[#873BFA] dark:text-[#B5EB00] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-sm text-[#15121C] dark:text-white">{n.title}</div>
                <p className="text-xs text-zinc-600 dark:text-white/65 mt-1">{n.body}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 9. PAYMENTS */}
      {tab === "payments" && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-base font-bold text-[#15121C] dark:text-white">Payments &amp; Receipts</h2>
            <p className="text-xs text-zinc-500 dark:text-white/55">Purchased batches and enrollment status</p>
          </div>
          {allEnrolledBatches.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/10 p-8 text-center flex flex-col items-center gap-2">
              <CreditCard className="size-6 text-zinc-400" />
              <div className="text-sm font-semibold text-[#15121C] dark:text-white">No payments yet</div>
              <p className="text-xs text-zinc-500 dark:text-white/60">
                Your batch purchase receipts and payment history will appear here.
              </p>
            </div>
          ) : (
            allEnrolledBatches.map((b) => (
              <div
                key={b.id}
                className="rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/10 p-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#15121C] dark:text-white truncate">{b.name}</div>
                  <div className="text-xs text-zinc-500 dark:text-white/55 truncate">{b.course.title}</div>
                </div>
                <span className="shrink-0 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold">
                  PAID
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {/* 10. PROFILE */}
      {tab === "profile" && (
        <div className="max-w-xl rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/10 p-6 flex flex-col gap-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <div className="size-12 shrink-0 rounded-2xl bg-[#873BFA]/15 dark:bg-[#873BFA]/30 text-[#6D28D9] dark:text-[#B5EB00] flex items-center justify-center">
                <User className="size-6" />
              </div>
              {editingName ? (
                <form onSubmit={handleSaveProfileName} className="flex flex-wrap items-center gap-2 flex-1">
                  <input
                    type="text"
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    minLength={2}
                    placeholder="Enter your full name"
                    className="min-w-44 flex-1 rounded-xl border border-[#873BFA] bg-zinc-50 dark:bg-[#09090E] px-3 py-1.5 text-sm font-semibold text-[#15121C] dark:text-white outline-none"
                    required
                    autoFocus
                  />
                  <button
                    type="submit"
                    disabled={savingName}
                    aria-label="Save name"
                    className="inline-flex items-center gap-1 rounded-xl bg-[#873BFA] hover:bg-[#762AE8] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                  >
                    <Check className="size-3.5" />
                    {savingName ? "Saving..." : "Save"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingName(false)}
                    aria-label="Cancel editing name"
                    className="inline-flex items-center justify-center rounded-xl border border-zinc-200 dark:border-white/15 p-1.5 text-zinc-500 hover:text-[#15121C] dark:text-white/60 dark:hover:text-white cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                </form>
              ) : (
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-[#15121C] dark:text-white truncate">
                      {data.student.user.name}
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setNameDraft(data.student.user.name);
                        setEditingName(true);
                      }}
                      aria-label="Edit name"
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-white/15 px-2 py-1 text-[11px] font-semibold text-zinc-600 dark:text-white/75 hover:border-[#873BFA] hover:text-[#873BFA] dark:hover:text-[#B5EB00] transition-colors cursor-pointer"
                    >
                      <Pencil className="size-3" />
                      Edit
                    </button>
                  </div>
                  <div className="text-xs font-mono text-zinc-500 dark:text-white/55">
                    {data.student.rollNumber || data.student.user.userCode}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs border-y border-zinc-200 dark:border-white/10 py-4">
            <div>
              <div className="text-zinc-500 dark:text-white/45">Registered Mobile</div>
              <div className="font-semibold text-[#15121C] dark:text-white mt-0.5">
                {data.student.user.mobile}
              </div>
            </div>
            <div>
              <div className="text-zinc-500 dark:text-white/45">Selected Class / Goal</div>
              <div className="font-semibold text-[#873BFA] dark:text-[#B5EB00] mt-0.5">{selectedGoal.name}</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setGoalConfirmed(false)}
              className="px-4 py-2 rounded-xl bg-[#873BFA] hover:bg-[#762AE8] text-xs font-semibold text-white cursor-pointer"
            >
              Change Class / Goal
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2 rounded-xl border border-zinc-200 dark:border-white/15 text-xs font-semibold text-red-600 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-500/15 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      )}
    </StudentShell>
  );
}
