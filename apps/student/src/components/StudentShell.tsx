"use client";

import React, { useState } from "react";
import {
  Award,
  Bell,
  ChevronDown,
  CreditCard,
  Home,
  Layers,
  LogOut,
  Menu,
  MessageCircleQuestion,
  Sparkles,
  UserCircle,
  WifiOff,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { isStudentDemoMode } from "@/lib/api";

export type StudentNavSection =
  | "study"
  | "batches"
  | "live"
  | "videos"
  | "materials"
  | "tests"
  | "doubts"
  | "notifications"
  | "payments"
  | "profile";

const TAB_TITLES: Record<StudentNavSection, string> = {
  batches: "Batches",
  study: "Study",
  live: "Live Classes",
  videos: "Recorded Lectures",
  materials: "Notes & DPPs",
  tests: "Test Series",
  doubts: "My Doubts",
  notifications: "Notifications",
  payments: "Payments",
  profile: "Profile",
};

interface NavItem {
  key: StudentNavSection;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

interface NavGroup {
  heading: string;
  items: NavItem[];
}

interface StudentShellProps {
  activeTab: StudentNavSection;
  onSelectTab: (tab: StudentNavSection) => void;
  studentName: string;
  studentCode: string;
  goalName: string;
  onChangeGoal: () => void;
  onGoHome: () => void;
  onLogout: () => void;
  notificationCount?: number;
  children: React.ReactNode;
}

export function StudentShell({
  activeTab,
  onSelectTab,
  studentName,
  studentCode,
  goalName,
  onChangeGoal,
  onGoHome,
  onLogout,
  notificationCount = 0,
  children,
}: StudentShellProps) {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const navGroups: NavGroup[] = [
    {
      heading: "Learning",
      items: [
        { key: "batches", label: "Batches", icon: <Layers className="h-4 w-4" /> },
        { key: "study", label: "Study", icon: <Sparkles className="h-4 w-4" /> },
      ],
    },
    {
      heading: "Practice & Support",
      items: [
        { key: "tests", label: "Test Series", icon: <Award className="h-4 w-4" /> },
        { key: "doubts", label: "My Doubts", icon: <MessageCircleQuestion className="h-4 w-4" /> },
      ],
    },
    {
      heading: "Account",
      items: [
        {
          key: "notifications",
          label: "Notifications",
          icon: <Bell className="h-4 w-4" />,
          badge: notificationCount > 0 ? notificationCount : undefined,
        },
        { key: "payments", label: "Payments", icon: <CreditCard className="h-4 w-4" /> },
        { key: "profile", label: "Profile", icon: <UserCircle className="h-4 w-4" /> },
      ],
    },
  ];

  const handleNavClick = (key: StudentNavSection) => {
    onSelectTab(key);
    setMobileDrawerOpen(false);
  };

  const SidebarInner = (
    <div className="flex flex-col h-full bg-white dark:bg-[#08080D]">
      {/* Brand Header */}
      <div className="px-4 h-16 border-b border-zinc-200 dark:border-white/10 flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#873BFA] to-[#5B21B6] flex items-center justify-center font-extrabold text-xs text-white shadow-md shadow-[#873BFA]/20">
            JK
          </div>
          <div className="leading-tight">
            <div className="text-sm font-bold tracking-tight text-[#15121C] dark:text-white">
              JK RANKERS
            </div>
            <div className="text-[10px] font-semibold text-[#873BFA] dark:text-[#B5EB00] tracking-wider">
              STUDENT PORTAL
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMobileDrawerOpen(false)}
          aria-label="Close menu"
          className="lg:hidden h-8 w-8 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:text-white/60 dark:hover:bg-white/10 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Selected Goal Pill inside Sidebar */}
      <div className="px-3.5 pt-3.5 pb-2">
        <button
          type="button"
          onClick={() => {
            setMobileDrawerOpen(false);
            onChangeGoal();
          }}
          className="w-full flex items-center justify-between gap-2 rounded-xl bg-[#873BFA]/[0.07] hover:bg-[#873BFA]/[0.12] dark:bg-white/[0.05] dark:hover:bg-white/[0.09] border border-[#873BFA]/20 dark:border-white/10 px-3 py-2 text-left transition-colors cursor-pointer"
        >
          <div className="min-w-0">
            <div className="text-[10px] font-medium text-zinc-500 dark:text-white/50">Selected Class / Goal</div>
            <div className="text-xs font-bold text-[#6D28D9] dark:text-[#B5EB00] truncate">{goalName}</div>
          </div>
          <ChevronDown className="h-3.5 w-3.5 text-[#873BFA] dark:text-[#B5EB00] shrink-0" />
        </button>
      </div>

      {/* Grouped Navigation Items */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 flex flex-col gap-5">
        {navGroups.map((group) => (
          <div key={group.heading} className="flex flex-col gap-1">
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-white/40">
              {group.heading}
            </div>
            {group.items.map((item) => {
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNavClick(item.key)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? "bg-[#873BFA] text-white shadow-sm shadow-[#873BFA]/25 dark:bg-[#873BFA]"
                      : "text-zinc-600 hover:text-[#15121C] hover:bg-zinc-100/80 dark:text-white/70 dark:hover:text-white dark:hover:bg-white/[0.06]"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className={isActive ? "text-white" : "text-zinc-400 dark:text-white/50"}>
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                        isActive
                          ? "bg-[#B5EB00] text-[#15121C]"
                          : "bg-[#873BFA]/15 text-[#6D28D9] dark:bg-[#B5EB00]/15 dark:text-[#B5EB00]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bottom Student Footer */}
      <div className="p-3 border-t border-zinc-200 dark:border-white/10 flex flex-col gap-2 shrink-0">
        <button
          type="button"
          onClick={() => handleNavClick("profile")}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-white/[0.05] text-left cursor-pointer transition-colors"
        >
          <div className="size-8 rounded-full bg-[#873BFA]/15 dark:bg-[#873BFA]/30 text-[#6D28D9] dark:text-[#B5EB00] flex items-center justify-center text-xs font-bold shrink-0">
            {studentName.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-[#15121C] dark:text-white truncate">{studentName}</div>
            <div className="text-[10px] font-mono text-zinc-500 dark:text-white/45 truncate">{studentCode}</div>
          </div>
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-zinc-600 hover:text-red-600 hover:bg-red-50 dark:text-white/65 dark:hover:text-red-200 dark:hover:bg-red-500/15 transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8F7FC] text-[#15121C] dark:bg-[#08080D] dark:text-white flex transition-colors duration-200">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-56 shrink-0 sticky top-0 h-screen border-r border-zinc-200 dark:border-white/10">
        {SidebarInner}
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {mobileDrawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="w-72 max-w-[85vw] h-full shadow-2xl border-r border-zinc-200 dark:border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            {SidebarInner}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/90 dark:bg-[#08080D]/95 backdrop-blur-xl border-b border-zinc-200 dark:border-white/10 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open menu"
              className="lg:hidden h-9 w-9 shrink-0 rounded-xl border border-zinc-200 dark:border-white/15 flex items-center justify-center text-zinc-700 dark:text-white cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onGoHome}
              className="lg:hidden flex items-center gap-2 shrink-0 cursor-pointer"
            >
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-[#873BFA] to-[#5B21B6] flex items-center justify-center font-extrabold text-xs text-white">
                JK
              </div>
              <span className="text-sm font-bold tracking-tight text-[#15121C] dark:text-white hidden xs:inline">
                JK RANKERS
              </span>
            </button>

            <div className="hidden lg:block text-sm font-bold text-[#15121C] dark:text-white">
              {TAB_TITLES[activeTab] || "Batches"}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onChangeGoal}
              className="lg:hidden inline-flex items-center gap-1 rounded-full bg-[#873BFA]/10 dark:bg-white/[0.06] border border-[#873BFA]/20 dark:border-white/10 px-2.5 py-1 text-[11px] font-semibold text-[#6D28D9] dark:text-[#B5EB00] max-w-[130px] truncate cursor-pointer"
            >
              <span className="truncate">{goalName}</span>
              <ChevronDown className="h-3 w-3 shrink-0" />
            </button>

            <ThemeToggle />

            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 text-[#15121C] dark:bg-white/[0.05] dark:hover:bg-white/[0.1] dark:border-white/10 dark:text-white/80 px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer"
            >
              <Home className="h-3.5 w-3.5 text-[#873BFA] dark:text-[#B5EB00]" />
              <span className="hidden sm:inline">Landing</span>
            </button>
          </div>
        </header>

        {/* Offline / Demo Mode Notice */}
        {isStudentDemoMode() && (
          <div className="bg-amber-500/10 border-b border-amber-500/25 px-4 sm:px-6 py-2 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-200">
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            <span>
              Viewing offline demo data — live backend is not connected yet.
            </span>
          </div>
        )}

        {/* Page Content */}
        <main className="flex-1 w-full max-w-7xl px-4 sm:px-6 py-5 pb-24 lg:pb-10">
          {children}
        </main>

        {/* Mobile Bottom Tab Bar */}
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#08080D]/95 backdrop-blur-xl border-t border-zinc-200 dark:border-white/10 px-2 py-1.5 grid grid-cols-4 gap-1"
        >
          {(
            [
              { key: "batches", label: "Batches", icon: <Layers className="h-4 w-4" /> },
              { key: "study", label: "Study", icon: <Sparkles className="h-4 w-4" /> },
              { key: "tests", label: "Tests", icon: <Award className="h-4 w-4" /> },
              { key: "profile", label: "Profile", icon: <UserCircle className="h-4 w-4" /> },
            ] as { key: StudentNavSection; label: string; icon: React.ReactNode }[]
          ).map((item) => {
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavClick(item.key)}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? "text-[#873BFA] dark:text-[#B5EB00] bg-[#873BFA]/10 dark:bg-white/[0.08]"
                    : "text-zinc-500 dark:text-white/60"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
