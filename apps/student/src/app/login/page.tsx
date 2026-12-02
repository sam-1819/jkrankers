"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { StudentAuthPanel } from "@/components/StudentAuthModal";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function StudentLoginPage() {
  const router = useRouter();

  return (
    <div className="min-h-dvh bg-[#F8F7FC] text-[#15121C] dark:bg-[#09090E] dark:text-white flex flex-col justify-between p-4 sm:p-6 transition-colors duration-200">
      {/* Top Minimal Mobile-First Nav */}
      <header className="max-w-3xl w-full mx-auto flex items-center justify-between py-1">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 min-h-[40px] px-2 -ml-2 rounded-lg text-xs font-medium text-zinc-600 hover:text-[#15121C] dark:text-white/65 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
        <div className="flex items-center gap-2.5">
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 dark:text-white/50">
            <ShieldCheck className="h-3.5 w-3.5 text-[#873BFA] dark:text-[#B5EB00]" />
            OTP Verified Access
          </span>
          <ThemeToggle />
        </div>
      </header>

      {/* Main Centered Login Card */}
      <main className="w-full max-w-3xl mx-auto my-auto py-6 flex justify-center">
        <StudentAuthPanel
          onSuccess={() => {
            try {
              localStorage.removeItem("jkr_student_goal_confirmed");
            } catch {}
            router.replace("/batches");
          }}
        />
      </main>

      {/* Bottom Help Link */}
      <footer className="max-w-3xl w-full mx-auto text-center text-[11px] text-zinc-500 dark:text-white/45 py-2">
        Need login support?{" "}
        <a
          href="mailto:support@jkrankers.com"
          className="text-zinc-700 hover:text-[#873BFA] dark:text-white/75 dark:hover:text-white underline underline-offset-2"
        >
          support@jkrankers.com
        </a>
      </footer>
    </div>
  );
}
