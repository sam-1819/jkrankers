"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { apiFetch } from "@/lib/api";

interface DashboardMetrics {
  metrics: {
    totalUsers: number;
    totalStudents: number;
    totalFaculty: number;
    activeBatches: number;
    liveClasses: number;
    totalChannels: number;
    totalVideos: number;
  };
}

interface BatchItem {
  id: string;
  name: string;
  fee: string;
  category: { name: string };
  _count: { enrollments: number; schedules: number };
}

interface PaymentItem {
  id: string;
  amount: string;
  currency: string;
  status: string;
  createdAt?: string;
  student?: { user: { name: string; mobile: string } };
  batch: { name: string };
}

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics["metrics"] | null>(null);
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const loadDashboard = () => {
    setLoading(true);
    setLoadError("");
    Promise.all([
      apiFetch<DashboardMetrics>("/api/admin/dashboard"),
      apiFetch<BatchItem[]>("/api/management/batches"),
      apiFetch<PaymentItem[]>("/api/admin/payments"),
    ])
      .then(([dash, bts, pay]) => {
        setMetrics(dash.metrics);
        setBatches(bts);
        setPayments(pay);
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : "Failed to load dashboard data");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const totalRevenue = payments
    .filter((p) => p.status === "PAID")
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  const totalEnrollments = batches.reduce((sum, b) => sum + b._count.enrollments, 0);
  const maxEnrollments = Math.max(1, ...batches.map((b) => b._count.enrollments));

  const categoryMap = new Map<string, { batches: number; students: number }>();
  for (const b of batches) {
    const prev = categoryMap.get(b.category.name) || { batches: 0, students: 0 };
    categoryMap.set(b.category.name, {
      batches: prev.batches + 1,
      students: prev.students + b._count.enrollments,
    });
  }
  const categoryStats = Array.from(categoryMap.entries());

  return (
    <AdminShell title="Dashboard" subtitle="Business, enrollment & platform analytics">
      <div className="space-y-8">
        {/* Quick Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#18191e] border border-[#2a2d37] p-3.5">
          <div className="text-xs font-medium text-zinc-400">
            Quick Actions
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/management/batches"
              className="px-3 py-1.5 rounded-lg bg-[#5b5bd6] hover:bg-[#6e6ee0] text-xs font-semibold text-white transition-colors"
            >
              + Create / Manage Batches
            </Link>
            <Link
              href="/users"
              className="px-3 py-1.5 rounded-lg bg-[#111216] hover:bg-[#1f2128] border border-[#2a2d37] text-xs font-medium text-zinc-200 transition-colors"
            >
              + Add User
            </Link>
            <Link
              href="/banners"
              className="px-3 py-1.5 rounded-lg bg-[#111216] hover:bg-[#1f2128] border border-[#2a2d37] text-xs font-medium text-zinc-200 transition-colors"
            >
              Banners &amp; Carousel
            </Link>
            <Link
              href="/management/faculty"
              className="px-3 py-1.5 rounded-lg bg-[#111216] hover:bg-[#1f2128] border border-[#2a2d37] text-xs font-medium text-zinc-200 transition-colors"
            >
              Faculty
            </Link>
          </div>
        </div>

        {loadError && (
          <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 flex items-center justify-between gap-3 text-xs text-red-300">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={loadDashboard}
              className="px-3 py-1 rounded-md bg-red-500/20 hover:bg-red-500/30 font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {loading && !metrics ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6 pb-6 border-b border-[#242731] animate-pulse">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="h-3 w-20 rounded bg-[#242731]" />
                <div className="h-7 w-16 rounded bg-[#242731]" />
                <div className="h-3 w-24 rounded bg-[#242731]" />
              </div>
            ))}
          </div>
        ) : (
        /* Top KPI Analytics */
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6 pb-6 border-b border-[#242731]">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">Total Revenue</div>
            <div className="text-2xl font-semibold text-zinc-100 mt-1.5 tabular-nums">
              ₹{totalRevenue.toLocaleString()}
            </div>
            <div className="text-[11px] text-emerald-400 mt-0.5 tabular-nums">
              {payments.filter((p) => p.status === "PAID").length} paid orders
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">Students</div>
            <div className="text-2xl font-semibold text-zinc-100 mt-1.5 tabular-nums">
              {metrics ? metrics.totalStudents.toLocaleString() : "—"}
            </div>
            <div className="text-[11px] text-zinc-500 mt-0.5 tabular-nums">
              {totalEnrollments.toLocaleString()} enrollments
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">Active Batches</div>
            <div className="text-2xl font-semibold text-zinc-100 mt-1.5 tabular-nums">
              {metrics ? metrics.activeBatches : "—"}
            </div>
            <Link href="/management/batches" className="text-[11px] text-[#8484f2] hover:underline mt-0.5 inline-block">
              View batches →
            </Link>
          </div>
          <div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">Faculty</div>
            <div className="text-2xl font-semibold text-zinc-100 mt-1.5 tabular-nums">
              {metrics ? metrics.totalFaculty : "—"}
            </div>
            <Link href="/management/faculty" className="text-[11px] text-[#8484f2] hover:underline mt-0.5 inline-block">
              Manage teachers →
            </Link>
          </div>
          <div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">Live Now</div>
            <div className="text-2xl font-semibold text-emerald-400 mt-1.5 tabular-nums">
              {metrics ? metrics.liveClasses : "—"}
            </div>
            <Link href="/secure-live" className="text-[11px] text-zinc-400 hover:text-zinc-200 mt-0.5 inline-block">
              AWS channels ({metrics?.totalChannels ?? 0})
            </Link>
          </div>
          <div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">Secure Videos</div>
            <div className="text-2xl font-semibold text-zinc-100 mt-1.5 tabular-nums">
              {metrics ? metrics.totalVideos : "—"}
            </div>
            <Link href="/secure-videos" className="text-[11px] text-zinc-400 hover:text-zinc-200 mt-0.5 inline-block">
              VOD library →
            </Link>
          </div>
        </div>
        )}

        {/* Analytics Breakdowns */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Enrollments by Batch */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between pb-2.5 border-b border-[#242731]">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Enrollments by Batch
              </h2>
              <span className="text-xs text-zinc-400 tabular-nums">
                {totalEnrollments.toLocaleString()} total
              </span>
            </div>

            <div className="space-y-4">
              {batches.map((b) => {
                const pct = Math.round((b._count.enrollments / maxEnrollments) * 100);
                const share =
                  totalEnrollments > 0 ? Math.round((b._count.enrollments / totalEnrollments) * 100) : 0;
                return (
                  <div key={b.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <Link
                          href={`/management/batches/${b.id}`}
                          className="font-medium text-zinc-100 hover:underline"
                        >
                          {b.name}
                        </Link>
                        <span className="text-zinc-500 ml-2">{b.category.name}</span>
                      </div>
                      <div className="tabular-nums text-zinc-300">
                        <span className="font-semibold text-zinc-100">{b._count.enrollments}</span>{" "}
                        <span className="text-zinc-500">({share}%)</span>
                      </div>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#1b1d24] overflow-hidden">
                      <div className="h-full rounded-full bg-[#5b5bd6]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Category Share & Recent Payments */}
          <div className="lg:col-span-5 space-y-8">
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#242731]">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Category Breakdown
                </h2>
                <Link href="/management/batch-categories" className="text-xs text-[#8484f2] hover:underline">
                  Manage
                </Link>
              </div>

              <div className="divide-y divide-[#242731]">
                {categoryStats.map(([catName, stat]) => (
                  <div key={catName} className="py-3 flex items-center justify-between text-sm">
                    <div>
                      <div className="font-medium text-zinc-100">{catName}</div>
                      <div className="text-xs text-zinc-500">{stat.batches} batches</div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="font-semibold text-zinc-100">{stat.students.toLocaleString()}</div>
                      <div className="text-[11px] text-zinc-500">students</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#242731]">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Recent Transactions
                </h2>
                <Link href="/payments" className="text-xs text-[#8484f2] hover:underline">
                  All payments
                </Link>
              </div>
              <div className="divide-y divide-[#242731]">
                {payments.slice(0, 4).map((p) => (
                  <div key={p.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div className="min-w-0">
                      <div className="font-medium text-zinc-100 truncate">
                        {p.student?.user?.name || "Student"}
                      </div>
                      <div className="text-zinc-500 truncate">{p.batch.name}</div>
                    </div>
                    <div className="text-right tabular-nums shrink-0">
                      <div className="font-semibold text-zinc-100">₹{Number(p.amount).toLocaleString()}</div>
                      <div className="text-[10px] text-emerald-400">{p.status}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
