"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  LogOut,
  Sparkles,
  Trophy,
} from "lucide-react";
import type { PublicBatch, PublicCategory } from "@/components/LandingPage";
import { ThemeToggle } from "@/components/ThemeToggle";

interface SelectGoalViewProps {
  studentName: string;
  categories: PublicCategory[];
  batches: PublicBatch[];
  initialGoalId?: string;
  onConfirmGoal: (category: PublicCategory) => void;
  onLogout: () => void;
  onGoHome: () => void;
}

type CategoryGroup = "SCHOOL" | "COMPETITIVE";

function resolveCategoryGroup(cat: PublicCategory): CategoryGroup {
  if (cat.group === "SCHOOL" || cat.group === "COMPETITIVE") return cat.group;
  const hay = `${cat.name} ${cat.slug}`.toLowerCase();
  if (/(neet|jee|iit|cuet|nda|olympiad|competitive|entrance)/.test(hay)) {
    return "COMPETITIVE";
  }
  return "SCHOOL";
}

const TRACK_META: Record<
  CategoryGroup,
  { title: string; subtitle: string; badge: string; icon: typeof BookOpen }
> = {
  SCHOOL: {
    title: "School & Boards",
    subtitle: "Class 9th, 10th, Science 11th & 12th board preparation",
    badge: "Classes 9 – 12",
    icon: BookOpen,
  },
  COMPETITIVE: {
    title: "Competitive Exams",
    subtitle: "NEET UG, IIT-JEE Main & Advanced target programs",
    badge: "NEET • IITJEE",
    icon: Trophy,
  },
};

export function SelectGoalView({
  studentName,
  categories,
  batches,
  initialGoalId,
  onConfirmGoal,
  onLogout,
  onGoHome,
}: SelectGoalViewProps) {
  const activeCategories = useMemo(
    () =>
      [...categories]
        .filter((c) => c.isActive !== false)
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [categories]
  );

  const initialCategory = activeCategories.find((c) => c.id === initialGoalId) || null;
  const [selectedGroup, setSelectedGroup] = useState<CategoryGroup | null>(
    initialCategory ? resolveCategoryGroup(initialCategory) : null
  );
  const [step, setStep] = useState<"category" | "goal">("category");
  const [selectedId, setSelectedId] = useState<string>(initialGoalId || "");

  const goalsInGroup = useMemo(() => {
    if (!selectedGroup) return activeCategories;
    return activeCategories.filter((c) => resolveCategoryGroup(c) === selectedGroup);
  }, [activeCategories, selectedGroup]);

  const effectiveSelectedId =
    goalsInGroup.some((c) => c.id === selectedId) ? selectedId : goalsInGroup[0]?.id || "";
  const chosenCategory =
    goalsInGroup.find((c) => c.id === effectiveSelectedId) || goalsInGroup[0] || null;

  const handleSelectTrack = (group: CategoryGroup) => {
    setSelectedGroup(group);
    const matching = activeCategories.filter((c) => resolveCategoryGroup(c) === group);
    if (matching[0] && !matching.some((c) => c.id === selectedId)) {
      setSelectedId(matching[0].id);
    }
    setStep("goal");
  };

  return (
    <div className="min-h-screen bg-[#FAFAFC] text-[#15121C] dark:bg-[#09090E] dark:text-white flex flex-col justify-between transition-colors duration-200">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 bg-white/90 dark:bg-[#08080D]/85 backdrop-blur-xl border-b border-zinc-200 dark:border-white/10 px-4 sm:px-6 h-16 flex items-center">
        <div className="max-w-5xl w-full mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer text-left"
          >
            <div className="size-9 rounded-xl bg-gradient-to-br from-[#873BFA] to-[#5B21B6] flex items-center justify-center font-extrabold text-xs text-white shadow-md shadow-[#873BFA]/20">
              JK
            </div>
            <div className="leading-tight">
              <div className="text-sm sm:text-base font-bold tracking-tight text-[#15121C] dark:text-white">
                JK RANKERS
              </div>
              <div className="text-[10px] font-semibold text-[#873BFA] dark:text-[#B5EB00] tracking-wider">
                STUDENT PORTAL
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            {activeCategories[0] && (
              <button
                type="button"
                onClick={() => onConfirmGoal(activeCategories[0])}
                className="px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-white/[0.04] hover:border-[#873BFA] text-xs font-semibold text-[#15121C] dark:text-white cursor-pointer transition-colors"
              >
                Skip to Batches
              </button>
            )}
            <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full bg-zinc-100 dark:bg-white/[0.06] text-xs font-medium text-zinc-700 dark:text-white/80">
              Hi, {studentName}
            </span>
            <ThemeToggle />
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-100 hover:bg-red-50 border border-zinc-200 text-zinc-700 hover:text-red-600 dark:bg-white/[0.05] dark:hover:bg-red-500/15 dark:border-white/10 dark:text-white/75 dark:hover:text-red-200 px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer"
            >
              <LogOut className="size-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main 2-Step Category -> Class/Exam Selection */}
      <main className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 my-auto flex flex-col gap-8">
        <div className="text-center flex flex-col items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#873BFA]/10 dark:bg-[#B5EB00]/10 text-[11px] font-semibold text-[#6D28D9] dark:text-[#B5EB00]">
            <Sparkles className="size-3.5" />
            {step === "category" ? "Step 1 of 2 • Select Category" : "Step 2 of 2 • Select Class / Exam"}
          </div>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#15121C] dark:text-white">
            {step === "category"
              ? "What are you preparing for?"
              : `Select your ${selectedGroup === "COMPETITIVE" ? "Competitive Exam" : "Class"}`}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-white/65 max-w-lg">
            {step === "category"
              ? "Choose your learning category first, then pick your specific class or exam."
              : "Pick your class or target exam to view matching batches, live classes, and notes."}
          </p>
        </div>

        {activeCategories.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/10 p-8 text-center text-sm text-zinc-500 dark:text-white/60">
            No goals available yet. Please check back later.
          </div>
        ) : step === "category" ? (
          /* STEP 1: SELECT CATEGORY (SCHOOL & BOARDS vs COMPETITIVE EXAMS) */
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl w-full mx-auto">
            {(["SCHOOL", "COMPETITIVE"] as CategoryGroup[]).map((groupKey) => {
              const meta = TRACK_META[groupKey];
              const Icon = meta.icon;
              const groupGoals = activeCategories.filter((c) => resolveCategoryGroup(c) === groupKey);
              const groupBatchCount = batches.filter((b) =>
                groupGoals.some((g) => g.id === b.categoryId || g.name === b.categoryName)
              ).length;
              const isSelected = selectedGroup === groupKey;

              return (
                <button
                  key={groupKey}
                  type="button"
                  disabled={groupGoals.length === 0}
                  onClick={() => handleSelectTrack(groupKey)}
                  className={`text-left rounded-2xl p-6 border-2 transition-all duration-150 cursor-pointer flex flex-col justify-between gap-4 disabled:opacity-45 disabled:cursor-not-allowed ${
                    isSelected
                      ? "bg-[#873BFA]/[0.05] border-[#873BFA] shadow-md shadow-[#873BFA]/10 dark:bg-[#121218] dark:border-[#B5EB00]"
                      : "bg-white border-zinc-200/80 hover:border-[#873BFA]/60 dark:bg-[#121218]/80 dark:border-white/10 dark:hover:border-white/30"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="size-11 rounded-xl bg-[#873BFA]/10 dark:bg-[#873BFA]/20 text-[#873BFA] dark:text-[#B5EB00] flex items-center justify-center">
                      <Icon className="size-5" />
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-white/10 text-[10px] font-semibold text-zinc-600 dark:text-white/75">
                      {meta.badge}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className="text-lg font-bold text-[#15121C] dark:text-white">{meta.title}</div>
                    <p className="text-xs text-zinc-500 dark:text-white/60 leading-relaxed">{meta.subtitle}</p>
                  </div>

                  <div className="pt-3 border-t border-zinc-100 dark:border-white/10 flex items-center justify-between text-xs font-semibold text-[#873BFA] dark:text-[#B5EB00]">
                    <span>
                      {groupGoals.length} {groupGoals.length === 1 ? "Option" : "Options"} · {groupBatchCount}{" "}
                      {groupBatchCount === 1 ? "Batch" : "Batches"}
                    </span>
                    <ArrowRight className="size-4" />
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          /* STEP 2: SELECT CLASS / EXAM INSIDE CHOSEN CATEGORY */
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep("category")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#121218] px-3.5 py-2 text-xs font-semibold text-zinc-700 dark:text-white/80 hover:border-[#873BFA]/50 transition-colors cursor-pointer"
              >
                <ArrowLeft className="size-3.5" />
                Back to Categories
              </button>

              {selectedGroup && (
                <span className="text-xs font-semibold text-[#873BFA] dark:text-[#B5EB00]">
                  {TRACK_META[selectedGroup].title}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {goalsInGroup.map((cat) => {
                const isSelected = chosenCategory?.id === cat.id;
                const batchCount = batches.filter(
                  (b) => b.categoryId === cat.id || b.categoryName === cat.name
                ).length;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedId(cat.id)}
                    className={`text-left rounded-2xl p-5 border-2 transition-all duration-150 cursor-pointer flex items-start justify-between gap-4 ${
                      isSelected
                        ? "bg-[#873BFA]/[0.05] border-[#873BFA] shadow-md shadow-[#873BFA]/10 dark:bg-[#121218] dark:border-[#B5EB00]"
                        : "bg-white border-zinc-200/80 hover:border-[#873BFA]/45 dark:bg-[#121218]/70 dark:border-white/10 dark:hover:border-white/25"
                    }`}
                  >
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center gap-2">
                        <GraduationCap
                          className={`size-4 ${
                            isSelected ? "text-[#873BFA] dark:text-[#B5EB00]" : "text-zinc-400 dark:text-white/45"
                          }`}
                        />
                        <span className="text-[11px] font-semibold text-zinc-500 dark:text-white/50">
                          {batchCount} {batchCount === 1 ? "Batch" : "Batches"}
                        </span>
                      </div>
                      <div className="text-base sm:text-lg font-bold text-[#15121C] dark:text-white">
                        {cat.name}
                      </div>
                      {cat.description && (
                        <p className="text-xs text-zinc-500 dark:text-white/60 leading-relaxed">
                          {cat.description}
                        </p>
                      )}
                    </div>

                    <div
                      className={`size-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        isSelected
                          ? "bg-[#873BFA] dark:bg-[#B5EB00] text-white dark:text-[#15121C]"
                          : "border-2 border-zinc-300 dark:border-white/20"
                      }`}
                    >
                      {isSelected && <CheckCircle2 className="size-4" />}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={!chosenCategory}
                onClick={() => chosenCategory && onConfirmGoal(chosenCategory)}
                className="w-full sm:w-auto min-w-[260px] min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#873BFA] hover:bg-[#762AE8] dark:bg-[#B5EB00] dark:hover:bg-[#c6ff1a] text-white dark:text-[#15121C] px-7 py-3 text-sm font-bold shadow-lg shadow-[#873BFA]/20 transition-all cursor-pointer disabled:opacity-50"
              >
                <span>Continue with {chosenCategory?.name || "Selected Class"}</span>
                <ArrowRight className="size-4" />
              </button>
            </div>
          </div>
        )}
      </main>

      <footer className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-4 text-center text-[11px] text-zinc-500 dark:text-white/45">
        You can switch your category or class anytime from the classroom sidebar.{" "}
        <Link href="/" onClick={(e) => { e.preventDefault(); onGoHome(); }} className="underline hover:text-[#873BFA]">
          Back to Home
        </Link>
      </footer>
    </div>
  );
}
