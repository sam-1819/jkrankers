"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronDown, Search, X } from "lucide-react";
import { setStudentToken, studentFetch } from "@/lib/api";
import { ALL_COUNTRIES, CountryDialCode } from "@/lib/countries";

interface StudentAuthPanelProps {
  onSuccess?: () => void;
  onClose?: () => void;
}

export function StudentAuthPanel({ onSuccess, onClose }: StudentAuthPanelProps) {
  const [selectedCountry, setSelectedCountry] = useState<CountryDialCode>(ALL_COUNTRIES[0]);
  const [countryDropdownOpen, setCountryDropdownOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");
  const [mobile, setMobile] = useState("7777777777");
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", ""]);
  const [otpSent, setOtpSent] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState("");
  const [resendTimer, setResendTimer] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (!countryDropdownOpen) return;
    setTimeout(() => searchInputRef.current?.focus(), 20);
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setCountryDropdownOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCountryDropdownOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [countryDropdownOpen]);

  useEffect(() => {
    if (!otpSent || resendTimer <= 0) return;
    const timer = setInterval(() => {
      setResendTimer((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpSent, resendTimer]);

  useEffect(() => {
    if (otpSent) {
      setTimeout(() => otpRefs.current[0]?.focus(), 40);
    }
  }, [otpSent]);

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return ALL_COUNTRIES;
    return ALL_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.dial.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q)
    );
  }, [countrySearch]);

  const cleanNationalMobile = mobile.replace(/\D/g, "").slice(0, 14);
  const fullDisplayMobile = `${selectedCountry.dial} ${cleanNationalMobile}`;
  const fullPayloadMobile =
    selectedCountry.code === "IN" && cleanNationalMobile.length === 10
      ? cleanNationalMobile
      : `${selectedCountry.dial.replace(/\D/g, "")}${cleanNationalMobile}`.slice(0, 15);

  const sendOtpRequest = async () => {
    const minDigits = selectedCountry.code === "IN" ? 10 : 6;
    if (cleanNationalMobile.length < minDigits) {
      setError(`Enter a valid ${selectedCountry.code === "IN" ? "10-digit " : ""}mobile number.`);
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await studentFetch<{ devOtp?: string }>("/api/auth/otp/request", {
        method: "POST",
        body: JSON.stringify({ mobile: fullPayloadMobile }),
      });
      setOtpSent(true);
      setResendTimer(30);
      if (res.devOtp) {
        const fourDigit = res.devOtp.slice(0, 4);
        setDevOtpHint(fourDigit);
        setOtpDigits(fourDigit.split("").concat(["", "", "", ""]).slice(0, 4));
      } else {
        setOtpDigits(["", "", "", ""]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendOtpRequest();
  };

  const otpCode = otpDigits.join("");

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpCode.length !== 4) {
      setError("Enter the complete 4-digit OTP.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await studentFetch<{ token: string }>("/api/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ mobile: fullPayloadMobile, otp: otpCode }),
      });
      setStudentToken(res.token);
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid OTP. Please check and retry.");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index: number, rawValue: string) => {
    const digits = rawValue.replace(/\D/g, "");
    if (digits.length > 1) {
      const next = [...otpDigits];
      for (let i = 0; i < 4; i++) {
        if (digits[i] !== undefined) next[i] = digits[i];
      }
      setOtpDigits(next);
      otpRefs.current[Math.min(digits.length - 1, 3)]?.focus();
      return;
    }
    const next = [...otpDigits];
    next[index] = digits;
    setOtpDigits(next);
    if (digits && index < 3) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (otpDigits[index]) {
        const next = [...otpDigits];
        next[index] = "";
        setOtpDigits(next);
      } else if (index > 0) {
        const next = [...otpDigits];
        next[index - 1] = "";
        setOtpDigits(next);
        otpRefs.current[index - 1]?.focus();
      }
      e.preventDefault();
    } else if (e.key === "ArrowLeft" && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 3) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 4);
    if (!pasted) return;
    const next = ["", "", "", ""];
    for (let i = 0; i < pasted.length; i++) next[i] = pasted[i];
    setOtpDigits(next);
    otpRefs.current[Math.min(pasted.length - 1, 3)]?.focus();
  };

  return (
    <div className="w-full max-w-[420px] rounded-2xl bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/10 shadow-[0_24px_60px_-15px_rgba(21,18,28,0.22)] p-6 sm:p-7 flex flex-col gap-5">
      {/* Top Brand & Close Row */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="size-9 rounded-xl bg-gradient-to-br from-[#873BFA] to-[#5B21B6] flex items-center justify-center font-extrabold text-xs text-white shadow-sm shadow-[#873BFA]/25">
            JK
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold tracking-tight text-[#15121C] dark:text-white leading-tight">
              JK RANKERS
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#873BFA] dark:text-[#B5EB00]">
              Student Login
            </span>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login modal"
            className="size-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-[#15121C] hover:bg-zinc-100 dark:text-white/50 dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      {/* Heading */}
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold tracking-tight text-[#15121C] dark:text-white">
          {otpSent ? "Verify verification code" : "Sign in with mobile"}
        </h1>
        <p className="text-xs text-zinc-500 dark:text-white/60 leading-relaxed">
          {otpSent
            ? `Enter the 4-digit OTP sent to ${fullDisplayMobile}`
            : "We will send a one-time password to verify your account."}
        </p>
      </div>

      {/* Error Alert */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 text-red-700 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-200 px-3.5 py-2.5 text-xs font-medium"
        >
          {error}
        </div>
      )}

      {/* Demo OTP Helper */}
      {otpSent && devOtpHint && (
        <div className="rounded-xl border border-[#873BFA]/20 bg-[#873BFA]/[0.06] text-[#6D28D9] dark:border-[#B5EB00]/30 dark:bg-[#B5EB00]/10 dark:text-[#B5EB00] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <CheckCircle2 className="size-3.5 shrink-0" />
            Demo OTP: <span className="font-mono font-bold">{devOtpHint}</span>
          </span>
          <button
            type="button"
            onClick={() => setOtpDigits(devOtpHint.split("").slice(0, 4))}
            className="text-[11px] font-semibold underline underline-offset-2 cursor-pointer"
          >
            Auto-fill
          </button>
        </div>
      )}

      {!otpSent ? (
        <form onSubmit={handleRequestOtp} className="flex flex-col gap-4">
          <div ref={dropdownRef} className="relative flex flex-col gap-1.5">
            <label
              htmlFor="auth-mobile-input"
              className="text-xs font-semibold text-zinc-700 dark:text-white/80"
            >
              Phone Number
            </label>

            <div className="flex items-stretch rounded-xl bg-zinc-50/80 dark:bg-[#09090E] border border-zinc-200 dark:border-white/15 focus-within:border-[#873BFA] focus-within:ring-4 focus-within:ring-[#873BFA]/10 transition-all">
              <button
                type="button"
                onClick={() => setCountryDropdownOpen((v) => !v)}
                aria-label="Select country dial code"
                aria-expanded={countryDropdownOpen}
                className="flex items-center gap-1.5 px-3 py-3 border-r border-zinc-200 dark:border-white/10 text-xs font-semibold text-[#15121C] dark:text-white hover:bg-zinc-100/80 dark:hover:bg-white/5 rounded-l-xl shrink-0 cursor-pointer transition-colors"
              >
                <span className="text-base leading-none">{selectedCountry.flag}</span>
                <span className="tabular-nums">{selectedCountry.dial}</span>
                <ChevronDown className="size-3.5 text-zinc-400 dark:text-white/50" />
              </button>

              <input
                id="auth-mobile-input"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={14}
                placeholder={selectedCountry.code === "IN" ? "10-digit mobile number" : "Phone number"}
                value={cleanNationalMobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 14))}
                className="w-full min-w-0 bg-transparent px-3.5 py-3 text-sm font-medium text-[#15121C] dark:text-white placeholder:text-zinc-400 dark:placeholder:text-white/35 focus:outline-none tabular-nums"
                required
              />
            </div>

            {countryDropdownOpen && (
              <div className="absolute left-0 right-0 top-full mt-2 z-50 rounded-2xl bg-white dark:bg-[#191522] border border-zinc-200 dark:border-white/15 shadow-2xl overflow-hidden">
                <div className="p-2.5 border-b border-zinc-200 dark:border-white/10 flex items-center gap-2">
                  <Search className="size-3.5 text-zinc-400 shrink-0 ml-1" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={countrySearch}
                    onChange={(e) => setCountrySearch(e.target.value)}
                    placeholder="Search country or dial code..."
                    className="w-full bg-transparent py-1 text-xs text-[#15121C] dark:text-white placeholder:text-zinc-400 focus:outline-none"
                  />
                </div>
                <div className="max-h-52 overflow-y-auto divide-y divide-zinc-100 dark:divide-white/5">
                  {filteredCountries.length === 0 ? (
                    <div className="px-3 py-4 text-xs text-center text-zinc-500 dark:text-white/50">
                      No country matches &quot;{countrySearch}&quot;
                    </div>
                  ) : (
                    filteredCountries.map((country) => {
                      const isSelected = country.code === selectedCountry.code;
                      return (
                        <button
                          key={country.code}
                          type="button"
                          onClick={() => {
                            setSelectedCountry(country);
                            setCountryDropdownOpen(false);
                            setCountrySearch("");
                          }}
                          className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left text-xs cursor-pointer transition-colors ${
                            isSelected
                              ? "bg-[#873BFA]/10 text-[#873BFA] dark:bg-[#873BFA]/25 dark:text-white font-semibold"
                              : "text-zinc-700 dark:text-white/80 hover:bg-zinc-50 dark:hover:bg-white/5"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span className="text-base leading-none shrink-0">{country.flag}</span>
                            <span className="truncate">{country.name}</span>
                          </span>
                          <span className="font-mono text-zinc-500 dark:text-white/55 shrink-0">{country.dial}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#873BFA] hover:bg-[#762AE8] py-2.5 text-sm font-semibold text-white shadow-md shadow-[#873BFA]/20 transition-all cursor-pointer disabled:opacity-50"
          >
            <span>{loading ? "Sending OTP..." : "Continue"}</span>
            <ArrowRight className="size-4" />
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-4 gap-3">
              {[0, 1, 2, 3].map((idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    otpRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={idx === 0 ? "one-time-code" : "off"}
                  maxLength={idx === 0 ? 4 : 1}
                  aria-label={`OTP digit ${idx + 1}`}
                  value={otpDigits[idx]}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                  onPaste={handleOtpPaste}
                  className="h-13 w-full text-center text-lg font-bold font-mono rounded-xl bg-zinc-50/80 dark:bg-[#09090E] border border-zinc-200 dark:border-white/15 text-[#15121C] dark:text-white focus:border-[#873BFA] focus:ring-4 focus:ring-[#873BFA]/15 dark:focus:border-[#B5EB00] dark:focus:ring-[#B5EB00]/15 focus:outline-none transition-all"
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || otpCode.length !== 4}
            className="w-full min-h-[44px] rounded-xl bg-[#15121C] hover:bg-[#2A223B] dark:bg-[#B5EB00] dark:hover:bg-[#c6ff1a] text-white dark:text-[#15121C] py-2.5 text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
          >
            {loading ? "Verifying..." : "Verify & Continue"}
          </button>

          <div className="flex items-center justify-between gap-3 text-xs pt-1">
            <button
              type="button"
              onClick={() => {
                setOtpSent(false);
                setError("");
              }}
              className="inline-flex items-center gap-1 text-zinc-500 hover:text-[#15121C] dark:text-white/55 dark:hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="size-3.5" />
              Edit number
            </button>

            <button
              type="button"
              disabled={resendTimer > 0 || loading}
              onClick={sendOtpRequest}
              className="font-semibold text-[#873BFA] dark:text-[#B5EB00] disabled:text-zinc-400 dark:disabled:text-white/35 cursor-pointer disabled:cursor-not-allowed"
            >
              {resendTimer > 0 ? `Resend in ${resendTimer}s` : "Resend OTP"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export function StudentAuthModal({
  open,
  onClose,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 dark:bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div className="w-full max-w-[420px] my-auto" onClick={(e) => e.stopPropagation()}>
        <StudentAuthPanel onClose={onClose} onSuccess={onSuccess} />
      </div>
    </div>
  );
}
