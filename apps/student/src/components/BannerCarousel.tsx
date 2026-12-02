"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";

export interface CarouselBannerItem {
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

interface BannerCarouselProps {
  banners: CarouselBannerItem[];
  onBannerClick?: (banner: CarouselBannerItem, event: React.MouseEvent<HTMLAnchorElement>) => void;
  bgClassName?: string;
}

const ACCENT_STYLES: Record<"purple" | "lime" | "indigo", { bg: string; glow: string; pill: string; cta: string }> = {
  purple: {
    bg: "from-[#15121C] via-[#241342] to-[#15121C]",
    glow: "bg-[#873BFA]/30",
    pill: "bg-[#873BFA]/20 text-[#E9D5FF] border-[#873BFA]/40",
    cta: "bg-[#873BFA] hover:bg-[#9552FC] text-white",
  },
  lime: {
    bg: "from-[#15121C] via-[#1B1926] to-[#172314]",
    glow: "bg-[#B5EB00]/20",
    pill: "bg-[#B5EB00]/15 text-[#B5EB00] border-[#B5EB00]/30",
    cta: "bg-[#B5EB00] hover:bg-[#c6ff1a] text-[#15121C]",
  },
  indigo: {
    bg: "from-[#13111C] via-[#1D1A33] to-[#15121C]",
    glow: "bg-[#6366F1]/25",
    pill: "bg-white/10 text-white border-white/20",
    cta: "bg-white hover:bg-zinc-100 text-[#15121C]",
  },
};

export function BannerCarousel({
  banners,
  onBannerClick,
  bgClassName = "bg-[#15121C]",
}: BannerCarouselProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (paused || banners.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [paused, banners.length]);

  if (banners.length === 0) return null;

  const safeSlide = slideIdx % banners.length;
  const goPrev = () => setSlideIdx((safeSlide - 1 + banners.length) % banners.length);
  const goNext = () => setSlideIdx((safeSlide + 1) % banners.length);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured announcements"
      className={`w-full border-b border-zinc-200/80 dark:border-white/10 ${bgClassName}`}
    >
      <div
        className="relative w-full h-[180px] sm:h-[210px] md:h-[236px] overflow-hidden group"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null || banners.length <= 1) return;
          const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
          const delta = endX - touchStartX.current;
          if (delta > 40) goPrev();
          else if (delta < -40) goNext();
          touchStartX.current = null;
        }}
      >
        <div
          className="flex h-full w-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
          style={{ transform: `translate3d(-${safeSlide * 100}%, 0, 0)` }}
        >
          {banners.map((banner) => {
            const hasPhoto = Boolean(
              banner.imageUrl && !banner.imageUrl.startsWith("data:image/svg+xml")
            );
            const photoOnly = Boolean(hasPhoto && !banner.subtitle && !banner.badge);
            const theme = ACCENT_STYLES[banner.accent || "purple"];

            return (
              <a
                key={banner.id}
                href={banner.targetUrl || "#batches"}
                onClick={(e) => onBannerClick?.(banner, e)}
                className="relative block w-full h-full shrink-0 overflow-hidden"
              >
                {photoOnly && banner.imageUrl ? (
                  /* Uploaded custom photo/graphic from Admin Panel */
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={banner.imageUrl}
                    alt={banner.title}
                    draggable={false}
                    className="w-full h-full object-cover object-center select-none"
                  />
                ) : (
                  /* Crisp Editorial Atmospheric Slide (with optional background photo) */
                  <div
                    className={`relative w-full h-full bg-gradient-to-r ${theme.bg} flex items-center`}
                  >
                    {hasPhoto && banner.imageUrl && (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={banner.imageUrl}
                          alt={banner.title}
                          draggable={false}
                          className="pointer-events-none absolute inset-0 w-full h-full object-cover object-right sm:object-center select-none"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#15121C]/95 via-[#15121C]/80 to-[#15121C]/35"
                        />
                      </>
                    )}
                    {/* Subtle micro-dot atmospheric grid */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 opacity-20"
                      style={{
                        backgroundImage: "radial-gradient(rgba(255,255,255,0.22) 1px, transparent 1px)",
                        backgroundSize: "22px 22px",
                      }}
                    />
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute -right-12 -top-16 h-72 w-72 rounded-full blur-3xl ${theme.glow}`}
                    />

                    <div className="relative w-full max-w-6xl mx-auto px-5 sm:px-8 flex items-center justify-between gap-6">
                      <div className="max-w-2xl space-y-2 sm:space-y-3">
                        {banner.badge && (
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] sm:text-[11px] font-semibold tracking-wide uppercase ${theme.pill}`}
                          >
                            <Sparkles className="h-3 w-3" />
                            {banner.badge}
                          </span>
                        )}
                        <h2 className="text-lg sm:text-2xl md:text-3xl font-bold tracking-tight text-white leading-tight line-clamp-2">
                          {banner.title}
                        </h2>
                        {banner.subtitle && (
                          <p className="text-xs sm:text-sm text-zinc-300 line-clamp-1 sm:line-clamp-2 max-w-xl">
                            {banner.subtitle}
                          </p>
                        )}
                      </div>

                      {banner.ctaText && (
                        <span
                          className={`hidden sm:inline-flex items-center gap-2 shrink-0 px-5 py-2.5 rounded-xl text-xs font-bold shadow-lg transition-all ${theme.cta}`}
                        >
                          {banner.ctaText}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </a>
            );
          })}
        </div>

        {banners.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous banner"
              className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-black/45 hover:bg-black/75 backdrop-blur-md border border-white/15 text-white items-center justify-center cursor-pointer transition-all duration-200 opacity-0 group-hover:opacity-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next banner"
              className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-black/45 hover:bg-black/75 backdrop-blur-md border border-white/15 text-white items-center justify-center cursor-pointer transition-all duration-200 opacity-0 group-hover:opacity-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/35 backdrop-blur-md">
              {banners.map((b, idx) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                    idx === safeSlide ? "w-5 bg-[#B5EB00]" : "w-1.5 bg-white/40 hover:bg-white/75"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
