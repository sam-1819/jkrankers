"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  Facebook,
  FileText,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  MessageCircleQuestion,
  Phone,
  PlayCircle,
  Send,
  Smartphone,
  Sparkles,
  Video,
  X,
  Youtube,
} from "lucide-react";
import { BannerCarousel } from "@/components/BannerCarousel";
import { BatchCard, BatchCardData, formatBatchDate } from "@/components/BatchCard";
import { StudentAuthModal } from "@/components/StudentAuthModal";
import { ThemeToggle } from "@/components/ThemeToggle";
import { studentFetch } from "@/lib/api";

export interface PublicBanner {
  id: string;
  title: string;
  imageUrl?: string;
  badge?: string;
  subtitle?: string;
  ctaText?: string;
  accent?: "purple" | "lime" | "indigo";
  targetUrl?: string;
  platform?: "ALL" | "WEB" | "APP";
  isActive?: boolean;
}

export interface PublicCategory {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  group?: "SCHOOL" | "COMPETITIVE";
  sortOrder?: number;
  isActive?: boolean;
}

export type PublicBatch = BatchCardData;

export interface PublicSiteSettings {
  brandName: string;
  tagline: string;
  supportEmail: string;
  supportPhone: string;
  whatsappNumber: string;
  address: string;
  supportHours: string;
  playStoreUrl?: string;
  appStoreUrl?: string;
  socialLinks: {
    youtube?: string;
    instagram?: string;
    telegram?: string;
    facebook?: string;
    linkedin?: string;
    x?: string;
  };
  legal?: {
    termsUrl?: string;
    privacyUrl?: string;
    refundUrl?: string;
  };
}

interface PublicCatalogPayload {
  banners: PublicBanner[];
  categories: PublicCategory[];
  batches: PublicBatch[];
  siteSettings?: PublicSiteSettings;
}

const DEFAULT_SITE_SETTINGS: PublicSiteSettings = {
  brandName: "JK Rankers",
  tagline: "Focused coaching for JEE, NEET & Board aspirants with top mentors across Jammu & Kashmir.",
  supportEmail: "support@jkrankers.com",
  supportPhone: "+91 98765 43210",
  whatsappNumber: "+91 98765 43210",
  address: "Residency Road, Srinagar & Jammu, J&K",
  supportHours: "Mon - Sat • 9:00 AM - 7:00 PM",
  playStoreUrl: "https://play.google.com/store",
  appStoreUrl: "",
  socialLinks: {
    youtube: "https://youtube.com/@jkrankers",
    instagram: "https://instagram.com/jkrankers",
    telegram: "https://t.me/jkrankers",
    facebook: "https://facebook.com/jkrankers",
    linkedin: "https://linkedin.com/company/jkrankers",
    x: "",
  },
  legal: {
    termsUrl: "#terms",
    privacyUrl: "#privacy",
    refundUrl: "#refund",
  },
};

const GOAL_META: Record<string, { subtitle: string; badge: string }> = {
  "Class 9th": {
    subtitle: "Science, Maths Boards & Junior Olympiad foundation",
    badge: "Foundation",
  },
  "10th": {
    subtitle: "Class 10 Board Exam mastery & NTSE preparation",
    badge: "Boards",
  },
  "Science 11th": {
    subtitle: "Class 11 PCB & PCM strong core concepts",
    badge: "Senior Sec",
  },
  "Science 12th": {
    subtitle: "Class 12 Boards full syllabus, practicals & PYQs",
    badge: "Senior Sec",
  },
  NEET: {
    subtitle: "Complete NCERT line-by-line NEET UG medical prep",
    badge: "Medical",
  },
  IITJEE: {
    subtitle: "JEE Main & Advanced live lectures, DPPs & AITS",
    badge: "Engineering",
  },
};

export function LandingPage({
  isLoggedIn = false,
  onOpenClassroom,
  onLoginSuccess,
}: {
  isLoggedIn?: boolean;
  onOpenClassroom?: () => void;
  onLoginSuccess?: () => void;
}) {
  const router = useRouter();
  const [catalog, setCatalog] = useState<PublicCatalogPayload | null>(null);
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [detailBatch, setDetailBatch] = useState<PublicBatch | null>(null);
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  useEffect(() => {
    const loadPublic = () => {
      studentFetch<PublicCatalogPayload>("/api/student/public")
        .then(setCatalog)
        .catch(() => {});
    };
    loadPublic();
    window.addEventListener("focus", loadPublic);
    return () => window.removeEventListener("focus", loadPublic);
  }, []);

  const activeBanners = (catalog?.banners || []).filter(
    (b) =>
      b.isActive !== false &&
      (Boolean(b.imageUrl) || Boolean(b.title)) &&
      (b.platform === undefined || b.platform === "ALL" || b.platform === "WEB")
  );

  const categories = catalog?.categories || [];
  const batches = catalog?.batches || [];
  const filteredBatches =
    selectedCategory === "ALL" ? batches : batches.filter((b) => b.categoryName === selectedCategory);

  const site: PublicSiteSettings = catalog?.siteSettings || DEFAULT_SITE_SETTINGS;
  const activeSocials = [
    { key: "youtube", label: "YouTube", url: site.socialLinks?.youtube, icon: <Youtube className="h-4 w-4" /> },
    { key: "instagram", label: "Instagram", url: site.socialLinks?.instagram, icon: <Instagram className="h-4 w-4" /> },
    { key: "telegram", label: "Telegram", url: site.socialLinks?.telegram, icon: <Send className="h-4 w-4" /> },
    { key: "facebook", label: "Facebook", url: site.socialLinks?.facebook, icon: <Facebook className="h-4 w-4" /> },
    { key: "linkedin", label: "LinkedIn", url: site.socialLinks?.linkedin, icon: <Linkedin className="h-4 w-4" /> },
    {
      key: "x",
      label: "X",
      url: site.socialLinks?.x,
      icon: <span className="text-xs font-extrabold leading-none">𝕏</span>,
    },
  ].filter((item) => Boolean(item.url && item.url.trim()));

  const jumpToCategory = (categoryName: string) => {
    setSelectedCategory(categoryName);
    const el = document.getElementById("batches");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-white text-[#15121C] dark:bg-[#09090E] dark:text-white transition-colors duration-200">
      {/* Sticky Brand Navbar */}
      <header className="sticky top-0 z-40 bg-white/85 dark:bg-[#09090E]/85 backdrop-blur-xl border-b border-zinc-200/80 dark:border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#873BFA] to-[#5B21B6] flex items-center justify-center font-extrabold text-sm tracking-tight text-white shadow-md shadow-[#873BFA]/20">
              JK
            </div>
            <div className="leading-tight">
              <div className="text-sm sm:text-base font-bold tracking-tight text-[#15121C] dark:text-white">
                JK RANKERS
              </div>
              <div className="text-[10px] font-semibold text-[#873BFA] dark:text-[#B5EB00] tracking-wider">
                JEE • NEET • BOARDS
              </div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-zinc-600 dark:text-white/75">
            <a href="#goals" className="hover:text-[#15121C] dark:hover:text-white transition-colors">
              Exam Goals
            </a>
            <a href="#batches" className="hover:text-[#15121C] dark:hover:text-white transition-colors">
              Batches
            </a>
            <a href="#why-us" className="hover:text-[#15121C] dark:hover:text-white transition-colors">
              Why JK Rankers
            </a>
            <a href="#test-series" className="hover:text-[#15121C] dark:hover:text-white transition-colors">
              Test Series
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />

            <div className="hidden md:flex items-center gap-2">
              {isLoggedIn && onOpenClassroom ? (
                <button
                  type="button"
                  onClick={onOpenClassroom}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#B5EB00] hover:bg-[#c6ff1a] text-[#15121C] px-4 py-2 text-xs font-bold transition-colors cursor-pointer"
                >
                  Open Classroom
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setLoginModalOpen(true)}
                    className="px-4 py-2 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-semibold text-[#15121C] dark:border-white/15 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] dark:text-white transition-colors cursor-pointer"
                  >
                    Student Login
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoginModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#15121C] hover:bg-[#2A223B] dark:bg-[#B5EB00] dark:hover:bg-[#c6ff1a] text-white dark:text-[#15121C] px-4 py-2 text-xs font-bold transition-colors shadow-sm cursor-pointer"
                  >
                    Join Free
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden h-9 w-9 inline-flex items-center justify-center rounded-xl border border-zinc-200 dark:border-white/15 text-zinc-700 dark:text-white/80 hover:text-[#15121C] dark:hover:text-white cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-zinc-200 dark:border-white/10 bg-white dark:bg-[#121218] px-4 py-4 space-y-3">
            <div className="flex flex-col space-y-2.5 text-sm font-medium text-zinc-700 dark:text-white/80">
              <a href="#goals" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-[#873BFA]">
                Exam Goals
              </a>
              <a href="#batches" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-[#873BFA]">
                Batches
              </a>
              <a href="#why-us" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-[#873BFA]">
                Why JK Rankers
              </a>
              <a href="#test-series" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-[#873BFA]">
                Test Series
              </a>
            </div>
            <div className="pt-2 flex gap-2.5">
              {isLoggedIn && onOpenClassroom ? (
                <button
                  type="button"
                  onClick={onOpenClassroom}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#B5EB00] text-[#15121C] py-2.5 text-xs font-bold cursor-pointer"
                >
                  Open Classroom
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setLoginModalOpen(true);
                    }}
                    className="flex-1 min-h-[44px] inline-flex items-center justify-center rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-white/[0.04] py-2.5 text-xs font-semibold text-[#15121C] dark:text-white cursor-pointer"
                  >
                    Student Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setLoginModalOpen(true);
                    }}
                    className="flex-1 min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#15121C] dark:bg-[#B5EB00] text-white dark:text-[#15121C] py-2.5 text-xs font-bold cursor-pointer"
                  >
                    Join Free
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Full-Width Smooth Sliding Editorial Carousel */}
      {catalog === null ? (
        <div
          aria-hidden="true"
          className="w-full h-[180px] sm:h-[210px] md:h-[236px] bg-[#15121C] border-b border-white/10 animate-pulse"
        />
      ) : (
        <BannerCarousel banners={activeBanners} bgClassName="bg-[#15121C]" />
      )}

      {/* Editorial Atmospheric Hero */}
      <section className="relative overflow-hidden bg-[radial-gradient(65%_55%_at_50%_0%,rgba(135,59,250,0.07),transparent)] dark:bg-[radial-gradient(65%_55%_at_50%_0%,rgba(135,59,250,0.16),transparent)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-9 pb-10 sm:pt-14 sm:pb-14">
          <div className="max-w-3xl mx-auto text-center space-y-4 sm:space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-[#873BFA]/20 bg-[#873BFA]/[0.06] dark:border-[#B5EB00]/25 dark:bg-[#B5EB00]/10 text-[11px] sm:text-xs font-semibold text-[#6D28D9] dark:text-[#B5EB00]">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              Trusted Across Jammu &amp; Kashmir • JEE, NEET &amp; Boards
            </div>

            <h1 className="text-[28px] leading-[1.16] sm:text-5xl sm:leading-[1.1] font-bold tracking-[-0.025em] text-[#15121C] dark:text-white">
              Structured Prep. Top Mentors.{" "}
              <span className="bg-gradient-to-r from-[#873BFA] to-[#6D28D9] dark:from-[#B5EB00] dark:to-[#D9FF5B] bg-clip-text text-transparent">
                Real Exam Confidence.
              </span>
            </h1>

            <p className="text-xs sm:text-base text-zinc-600 dark:text-white/70 leading-relaxed max-w-2xl mx-auto">
              Learn from experienced subject mentors with daily live interactive classes, clear handwritten
              board notes, solved DPPs, and exam-pattern mock tests.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-1">
              <a
                href="#batches"
                className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#873BFA] hover:bg-[#762AE8] px-7 py-3 text-sm font-semibold text-white shadow-lg shadow-[#873BFA]/20 transition-all"
              >
                Explore Batches
                <ArrowRight className="h-4 w-4" />
              </a>

              {isLoggedIn && onOpenClassroom ? (
                <button
                  type="button"
                  onClick={onOpenClassroom}
                  className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#873BFA]/30 bg-[#873BFA]/10 dark:border-[#B5EB00]/40 dark:bg-[#B5EB00]/10 px-7 py-3 text-sm font-semibold text-[#6D28D9] dark:text-[#B5EB00] transition-all cursor-pointer"
                >
                  <PlayCircle className="h-4 w-4" />
                  Go to My Classroom
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setLoginModalOpen(true)}
                  className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50 dark:border-white/15 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] px-7 py-3 text-sm font-semibold text-[#15121C] dark:text-white shadow-xs dark:shadow-none transition-all cursor-pointer"
                >
                  <PlayCircle className="h-4 w-4 text-[#873BFA] dark:text-[#B5EB00]" />
                  Student Login
                </button>
              )}
            </div>
          </div>

          {/* Typographic Trust Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 max-w-4xl mx-auto mt-10 sm:mt-14 pt-8 border-t border-zinc-200/80 dark:border-white/10 text-center">
            <div>
              <div className="text-2xl sm:text-3xl font-bold tracking-tight text-[#15121C] dark:text-white tabular-nums">
                12,000+
              </div>
              <div className="text-[11px] sm:text-xs text-zinc-500 dark:text-white/55 mt-1">Active Students</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold tracking-tight text-[#873BFA] dark:text-[#B5EB00] tabular-nums">
                500+
              </div>
              <div className="text-[11px] sm:text-xs text-zinc-500 dark:text-white/55 mt-1">Top Exam Selections</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold tracking-tight text-[#15121C] dark:text-white">
                Live + VOD
              </div>
              <div className="text-[11px] sm:text-xs text-zinc-500 dark:text-white/55 mt-1">Flexible Revision</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold tracking-tight text-[#873BFA]">Daily DPPs</div>
              <div className="text-[11px] sm:text-xs text-zinc-500 dark:text-white/55 mt-1">With Solved PDFs</div>
            </div>
          </div>
        </div>
      </section>

      {/* Choose Your Exam Goal */}
      {categories.length > 0 && (
        <section id="goals" className="max-w-6xl mx-auto px-4 sm:px-6 pb-12 sm:pb-14">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((cat) => {
              const meta = GOAL_META[cat.name] || {
                subtitle: "Structured live classes, notes & test series",
                badge: "Target Class",
              };
              const isSelected = selectedCategory === cat.name;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => jumpToCategory(cat.name)}
                  className={`group text-left rounded-2xl p-5 border transition-all duration-200 cursor-pointer flex items-start justify-between gap-4 hover:-translate-y-0.5 ${
                    isSelected
                      ? "bg-[#873BFA]/[0.05] border-[#873BFA] shadow-md shadow-[#873BFA]/10 dark:bg-[#121218]"
                      : "bg-white border-zinc-200/80 shadow-[0_2px_10px_-4px_rgba(21,18,28,0.06)] hover:shadow-[0_12px_28px_-10px_rgba(135,59,250,0.16)] hover:border-[#873BFA]/50 dark:bg-[#121218]/70 dark:border-white/10 dark:shadow-none"
                  }`}
                >
                  <div className="space-y-1.5">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#873BFA] dark:text-[#B5EB00]">
                      {meta.badge}
                    </span>
                    <div className="text-base font-bold text-[#15121C] dark:text-white">{cat.name}</div>
                    <p className="text-xs text-zinc-500 dark:text-white/60 leading-relaxed">
                      {cat.description || meta.subtitle}
                    </p>
                  </div>
                  <div className="h-8 w-8 rounded-full bg-zinc-100 group-hover:bg-[#873BFA] text-zinc-600 group-hover:text-white dark:bg-white/5 dark:text-white/70 flex items-center justify-center shrink-0 transition-colors">
                    <ArrowUpRight className="h-4 w-4" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Featured Batches Section (Subtle Surface Band for Elevation) */}
      <section
        id="batches"
        className="bg-[#FAFAFC] dark:bg-[#191523] border-y border-zinc-200/80 dark:border-white/10 py-12 sm:py-16"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-7 sm:space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#873BFA] dark:text-[#B5EB00]">
                Structured Programs
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#15121C] dark:text-white">
                Explore Courses &amp; Batches
              </h2>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-white/60">
                Select your target exam to view batch syllabus, schedule, mentors, and fees.
              </p>
            </div>

            <div className="flex items-center gap-5 overflow-x-auto whitespace-nowrap -mx-4 px-4 sm:mx-0 sm:px-0 border-b border-zinc-200/80 dark:border-white/10">
              <button
                type="button"
                onClick={() => setSelectedCategory("ALL")}
                className={`pb-2.5 min-h-[40px] -mb-px text-xs font-semibold border-b-2 transition-colors cursor-pointer shrink-0 ${
                  selectedCategory === "ALL"
                    ? "border-[#873BFA] dark:border-[#B5EB00] text-[#15121C] dark:text-white"
                    : "border-transparent text-zinc-500 hover:text-[#15121C] dark:text-white/55 dark:hover:text-white"
                }`}
              >
                All Batches
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`pb-2.5 min-h-[40px] -mb-px text-xs font-semibold border-b-2 transition-colors cursor-pointer shrink-0 ${
                    selectedCategory === cat.name
                      ? "border-[#873BFA] dark:border-[#B5EB00] text-[#15121C] dark:text-white"
                      : "border-transparent text-zinc-500 hover:text-[#15121C] dark:text-white/55 dark:hover:text-white"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredBatches.map((batch) => (
              <BatchCard
                key={batch.id}
                batch={batch}
                onExplore={() => router.push(`/batches/${batch.id}`)}
                onEnroll={() => router.push(`/batches/${batch.id}`)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Why Students & Parents Prefer JK Rankers (Architectural Numbered Grid) */}
      <section id="why-us" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
        <div className="max-w-2xl space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#873BFA]">
            The JK Rankers Standard
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#15121C] dark:text-white">
            Designed for Daily Consistency, Not Clutter
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:gap-8">
          {[
            {
              num: "01",
              icon: <Video className="h-4 w-4 text-[#873BFA] dark:text-[#B5EB00]" />,
              title: "Daily Live & Recorded",
              desc: "Attend scheduled classes live from anywhere and revise missed topics anytime with recorded lectures.",
            },
            {
              num: "02",
              icon: <FileText className="h-4 w-4 text-[#873BFA] dark:text-[#B5EB00]" />,
              title: "Clear Notes & DPPs",
              desc: "Download crisp board PDFs and daily practice sheets immediately after every lecture concludes.",
            },
            {
              num: "03",
              icon: <MessageCircleQuestion className="h-4 w-4 text-[#873BFA] dark:text-[#B5EB00]" />,
              title: "In-Class Doubt Solving",
              desc: "Ask topic questions live during lectures so weak concepts never accumulate before exam day.",
            },
            {
              num: "04",
              icon: <BarChart3 className="h-4 w-4 text-[#873BFA] dark:text-[#B5EB00]" />,
              title: "NTA-Pattern Mock Tests",
              desc: "Practice full-length and chapter tests with rank percentile reports and video solutions.",
            },
          ].map((feat) => (
            <div key={feat.title} className="py-5 sm:py-0 space-y-3">
              <div className="flex items-center justify-between">
                <div className="h-9 w-9 rounded-xl bg-[#873BFA]/10 dark:bg-white/[0.06] flex items-center justify-center">
                  {feat.icon}
                </div>
                <span className="text-xs font-mono font-semibold text-zinc-400 dark:text-white/30">{feat.num}</span>
              </div>
              <h3 className="text-base font-bold text-[#15121C] dark:text-white">{feat.title}</h3>
              <p className="text-xs sm:text-[13px] text-zinc-600 dark:text-white/65 leading-relaxed">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* High-Contrast Dark AITS Spotlight Banner */}
      <section id="test-series" className="max-w-6xl mx-auto px-4 sm:px-6 pb-14 sm:pb-16">
        <div className="relative overflow-hidden rounded-3xl bg-[#15121C] text-white border border-white/10 p-7 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl shadow-black/10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-16 h-64 w-64 rounded-full bg-[#873BFA]/25 blur-3xl"
          />
          <div className="relative space-y-2.5 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#B5EB00] text-[#15121C] text-[11px] font-bold">
              <Award className="h-3.5 w-3.5" />
              ALL INDIA TEST SERIES (AITS 2027)
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              Benchmark Your Preparation with Real Exam-Level Mock Tests
            </h2>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              Sign in with your mobile number to inspect free demo resources, batch schedules, and your personal classroom portal.
            </p>
          </div>
          <div className="relative flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => (isLoggedIn && onOpenClassroom ? onOpenClassroom() : setLoginModalOpen(true))}
              className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#B5EB00] hover:bg-[#c6ff1a] text-[#15121C] px-6 py-3 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              Enter Student Portal
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Batch Detail Modal */}
      {detailBatch && (
        <div
          className="fixed inset-0 z-50 bg-black/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDetailBatch(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/15 p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-[11px] font-semibold text-[#873BFA] dark:text-[#B5EB00]">
                  {detailBatch.categoryName}
                </div>
                <h3 className="text-xl font-bold text-[#15121C] dark:text-white mt-0.5">{detailBatch.name}</h3>
                <p className="text-xs text-zinc-600 dark:text-white/65 mt-0.5">{detailBatch.tagline}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailBatch(null)}
                aria-label="Close batch details"
                className="p-1.5 rounded-lg text-zinc-500 hover:text-[#15121C] hover:bg-zinc-100 dark:text-white/60 dark:hover:text-white dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs border-y border-zinc-200 dark:border-white/10 py-3.5">
              <div>
                <div className="text-zinc-500 dark:text-white/45">Start Date</div>
                <div className="font-semibold text-[#15121C] dark:text-white mt-0.5">
                  {formatBatchDate(detailBatch.startDate)}
                </div>
              </div>
              <div>
                <div className="text-zinc-500 dark:text-white/45">End Date</div>
                <div className="font-semibold text-[#15121C] dark:text-white mt-0.5">
                  {formatBatchDate(detailBatch.endDate)}
                </div>
              </div>
              <div>
                <div className="text-zinc-500 dark:text-white/45">Class / Goal</div>
                <div className="font-semibold text-[#873BFA] dark:text-[#B5EB00] mt-0.5">{detailBatch.categoryName}</div>
              </div>
              <div>
                <div className="text-zinc-500 dark:text-white/45">Batch Code</div>
                <div className="font-mono font-semibold text-[#15121C] dark:text-white mt-0.5">{detailBatch.code}</div>
              </div>
              <div className="col-span-2">
                <div className="text-zinc-500 dark:text-white/45">Lead Faculty</div>
                <div className="font-semibold text-[#15121C] dark:text-white mt-0.5">{detailBatch.faculty}</div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-zinc-800 dark:text-white/80">What You Get Inside This Batch</div>
              <ul className="space-y-1.5">
                {detailBatch.highlights.map((item) => (
                  <li key={item} className="flex items-center gap-2 text-xs text-zinc-700 dark:text-white/80">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#873BFA] dark:text-[#B5EB00] shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex items-center justify-between gap-4 pt-2">
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-bold text-[#15121C] dark:text-white tabular-nums">
                    ₹{Math.round(detailBatch.fee - (detailBatch.fee * detailBatch.discount) / 100).toLocaleString()}
                  </span>
                  {detailBatch.discount > 0 && (
                    <span className="text-xs text-zinc-400 dark:text-white/40 line-through tabular-nums">
                      ₹{detailBatch.fee.toLocaleString()}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-[#873BFA] dark:text-[#B5EB00] font-medium">
                  Includes Live Classes + Recorded Library + Notes
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDetailBatch(null);
                  if (isLoggedIn && onOpenClassroom) onOpenClassroom();
                  else setLoginModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#873BFA] hover:bg-[#762AE8] px-5 py-2.5 text-xs font-bold text-white transition-colors cursor-pointer"
              >
                Proceed to Enroll
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rich Mobile-First EdTech Footer */}
      <footer className="border-t border-zinc-200/80 dark:border-white/10 bg-[#FAFAFC] dark:bg-[#08080D]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-11 sm:py-14">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-9 border-b border-zinc-200/80 dark:border-white/10">
            {/* Brand & Support Info */}
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#873BFA] to-[#5B21B6] flex items-center justify-center font-extrabold text-sm text-white shadow-md shadow-[#873BFA]/20">
                  JK
                </div>
                <div className="leading-tight">
                  <div className="text-sm font-bold text-[#15121C] dark:text-white">{site.brandName}</div>
                  <div className="text-[10px] font-semibold text-[#873BFA] dark:text-[#B5EB00]">JEE • NEET • BOARDS</div>
                </div>
              </div>

              <p className="text-xs text-zinc-600 dark:text-white/60 leading-relaxed">{site.tagline}</p>

              <div className="space-y-2 text-xs text-zinc-700 dark:text-white/70">
                {site.supportPhone && (
                  <a
                    href={`tel:${site.supportPhone.replace(/\s+/g, "")}`}
                    className="flex items-center gap-2 hover:text-[#873BFA] dark:hover:text-white transition-colors"
                  >
                    <Phone className="h-3.5 w-3.5 text-[#873BFA] dark:text-[#B5EB00] shrink-0" />
                    <span>{site.supportPhone}</span>
                  </a>
                )}
                {site.whatsappNumber && (
                  <a
                    href={`https://wa.me/${site.whatsappNumber.replace(/[^\d]/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 hover:text-[#873BFA] dark:hover:text-white transition-colors"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-[#873BFA] shrink-0" />
                    <span>WhatsApp: {site.whatsappNumber}</span>
                  </a>
                )}
                {site.supportEmail && (
                  <a
                    href={`mailto:${site.supportEmail}`}
                    className="flex items-center gap-2 hover:text-[#873BFA] dark:hover:text-white transition-colors"
                  >
                    <Mail className="h-3.5 w-3.5 text-[#873BFA] dark:text-[#B5EB00] shrink-0" />
                    <span>{site.supportEmail}</span>
                  </a>
                )}
                {site.address && (
                  <div className="flex items-start gap-2 text-zinc-500 dark:text-white/55">
                    <MapPin className="h-3.5 w-3.5 text-[#873BFA] shrink-0 mt-0.5" />
                    <span>{site.address}</span>
                  </div>
                )}
                {site.supportHours && (
                  <div className="flex items-center gap-2 text-zinc-500 dark:text-white/55">
                    <Clock className="h-3.5 w-3.5 text-zinc-400 dark:text-white/45 shrink-0" />
                    <span>{site.supportHours}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Links */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#15121C] dark:text-white">Explore</h3>
              <ul className="space-y-2.5 text-xs text-zinc-600 dark:text-white/65">
                <li>
                  <a href="#goals" className="hover:text-[#873BFA] dark:hover:text-white transition-colors">
                    Exam Goals
                  </a>
                </li>
                <li>
                  <a href="#batches" className="hover:text-[#873BFA] dark:hover:text-white transition-colors">
                    Target Batches
                  </a>
                </li>
                <li>
                  <a href="#why-us" className="hover:text-[#873BFA] dark:hover:text-white transition-colors">
                    Why JK Rankers
                  </a>
                </li>
                <li>
                  <a href="#test-series" className="hover:text-[#873BFA] dark:hover:text-white transition-colors">
                    All-India Test Series
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => (isLoggedIn && onOpenClassroom ? onOpenClassroom() : setLoginModalOpen(true))}
                    className="font-semibold text-[#873BFA] dark:text-[#B5EB00] hover:underline transition-colors cursor-pointer"
                  >
                    Student Portal Login
                  </button>
                </li>
              </ul>
            </div>

            {/* Target Courses */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#15121C] dark:text-white">
                Popular Exams
              </h3>
              <ul className="space-y-2.5 text-xs text-zinc-600 dark:text-white/65">
                {(categories.length > 0
                  ? categories.map((c) => c.name)
                  : ["Class 9th", "10th", "Science 11th", "Science 12th", "NEET", "IITJEE"]
                ).map((catName) => (
                  <li key={catName}>
                    <button
                      type="button"
                      onClick={() => jumpToCategory(catName)}
                      className="text-left hover:text-[#873BFA] dark:hover:text-white transition-colors cursor-pointer"
                    >
                      {catName}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Social Media & App */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#15121C] dark:text-white">
                Connect With Us
              </h3>
              {activeSocials.length > 0 && (
                <div className="flex flex-wrap items-center gap-2.5">
                  {activeSocials.map((soc) => (
                    <a
                      key={soc.key}
                      href={soc.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={soc.label}
                      title={soc.label}
                      className="h-10 w-10 rounded-xl bg-white hover:bg-[#873BFA] border border-zinc-200 hover:border-[#873BFA] text-zinc-700 hover:text-white dark:bg-white/[0.04] dark:hover:bg-[#873BFA] dark:border-white/10 dark:text-white/75 flex items-center justify-center transition-all hover:-translate-y-0.5 shadow-xs dark:shadow-none"
                    >
                      {soc.icon}
                    </a>
                  ))}
                </div>
              )}

              {(site.playStoreUrl || site.appStoreUrl) && (
                <div className="space-y-2 pt-1">
                  <div className="text-[11px] font-medium text-zinc-500 dark:text-white/55">Study Anywhere</div>
                  <div className="flex flex-col sm:flex-row lg:flex-col gap-2">
                    {site.playStoreUrl && (
                      <a
                        href={site.playStoreUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center sm:justify-start gap-2 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200 text-[#15121C] dark:bg-white/[0.04] dark:hover:bg-white/[0.08] dark:border-white/10 dark:text-white px-3.5 py-2.5 text-xs font-medium transition-colors"
                      >
                        <Smartphone className="h-4 w-4 text-[#873BFA] dark:text-[#B5EB00]" />
                        <span>Get Android App</span>
                      </a>
                    )}
                    {site.appStoreUrl && (
                      <a
                        href={site.appStoreUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center sm:justify-start gap-2 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200 text-[#15121C] dark:bg-white/[0.04] dark:hover:bg-white/[0.08] dark:border-white/10 dark:text-white px-3.5 py-2.5 text-xs font-medium transition-colors"
                      >
                        <Smartphone className="h-4 w-4 text-[#873BFA]" />
                        <span>Download iOS App</span>
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-zinc-500 dark:text-white/45">
            <div>
              © {new Date().getFullYear()} {site.brandName}. All rights reserved.
            </div>
            <div className="flex flex-wrap items-center gap-5">
              <a href={site.legal?.termsUrl || "#terms"} className="hover:text-[#15121C] dark:hover:text-white transition-colors">
                Terms &amp; Conditions
              </a>
              <a href={site.legal?.privacyUrl || "#privacy"} className="hover:text-[#15121C] dark:hover:text-white transition-colors">
                Privacy Policy
              </a>
              <a href={site.legal?.refundUrl || "#refund"} className="hover:text-[#15121C] dark:hover:text-white transition-colors">
                Refund Policy
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Enhanced Split-Screen Student Login Popup */}
      <StudentAuthModal
        open={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        onSuccess={() => {
          setLoginModalOpen(false);
          if (onLoginSuccess) onLoginSuccess();
          else window.location.reload();
        }}
      />
    </div>
  );
}
