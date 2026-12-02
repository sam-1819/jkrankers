"use client";

import React, { useEffect, useState } from "react";
import { Download } from "lucide-react";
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

export default function ReportsPage() {
  const [data, setData] = useState<DashboardMetrics | null>(null);

  useEffect(() => {
    apiFetch<DashboardMetrics>("/api/admin/dashboard").then(setData);
  }, []);

  const items = data
    ? [
        { metric: "Total Registered Users", category: "Users", value: data.metrics.totalUsers.toLocaleString() },
        { metric: "Total Students", category: "Learners", value: data.metrics.totalStudents.toLocaleString() },
        { metric: "Faculty Members", category: "Teaching", value: data.metrics.totalFaculty.toLocaleString() },
        { metric: "Active Batches", category: "Curriculum", value: data.metrics.activeBatches.toLocaleString() },
        { metric: "Live Classes in Progress", category: "Streaming", value: data.metrics.liveClasses.toLocaleString() },
        { metric: "AWS Live Channels", category: "Infrastructure", value: data.metrics.totalChannels.toLocaleString() },
        { metric: "Secure Video Assets", category: "VOD Storage", value: data.metrics.totalVideos.toLocaleString() },
      ]
    : [];

  const exportCsv = () => {
    const csv = [
      ["Metric", "Category", "Value"].join(","),
      ...items.map((r) => `"${r.metric}","${r.category}","${r.value}"`),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `jkr-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell title="Reports & Analytics" subtitle="Institution-wide operational metrics">
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#242731]">
          <span className="text-xs text-zinc-400">System operational snapshot</span>
          <button
            type="button"
            onClick={exportCsv}
            disabled={items.length === 0}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#262934] bg-[#18191e] hover:bg-[#1f2128] px-3 py-1.5 text-xs font-medium text-zinc-200 cursor-pointer disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-zinc-400" />
            Export CSV
          </button>
        </div>

        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#242731] text-[11px] uppercase tracking-wider text-zinc-400">
            <tr>
              <th className="py-2.5 pr-4">Metric</th>
              <th className="py-2.5 px-4">Domain</th>
              <th className="py-2.5 pl-4 text-right">Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#242731]">
            {items.map((item) => (
              <tr key={item.metric} className="hover:bg-[#1a1c22]">
                <td className="py-3.5 pr-4 font-medium text-zinc-100">{item.metric}</td>
                <td className="py-3.5 px-4 text-xs text-zinc-400">{item.category}</td>
                <td className="py-3.5 pl-4 text-right font-semibold tabular-nums text-zinc-100">
                  {item.value}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
