"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { apiFetch } from "@/lib/api";

interface PaymentItem {
  id: string;
  amount: string;
  currency: string;
  status: string;
  transactionId: string | null;
  createdAt: string;
  student: { user: { name: string; mobile: string } };
  batch: { name: string };
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    apiFetch<PaymentItem[]>("/api/admin/payments").then(setPayments);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (statusFilter && p.status !== statusFilter) return false;
      if (!q) return true;
      const hay = `${p.student.user.name} ${p.student.user.mobile} ${p.batch.name} ${p.transactionId || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [payments, search, statusFilter]);

  const totalCollected = filtered
    .filter((p) => p.status === "PAID")
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  const handleExportCsv = () => {
    const rows = [
      ["Student", "Mobile", "Batch", "Currency", "Amount", "Status", "Transaction ID", "Date"],
      ...filtered.map((p) => [
        p.student.user.name,
        p.student.user.mobile,
        p.batch.name,
        p.currency,
        p.amount,
        p.status,
        p.transactionId || "",
        new Date(p.createdAt).toISOString(),
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `jkr-payments-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell title="Payments" subtitle="Batch fee transactions & settlements">
      <div className="space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 pb-4 border-b border-[#242731]">
          <div>
            <div className="text-xs text-zinc-400">Collected Revenue</div>
            <div className="text-xl font-semibold text-zinc-100 mt-0.5 tabular-nums">
              ₹{totalCollected.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-zinc-400">Transactions</div>
            <div className="text-xl font-semibold text-zinc-100 mt-0.5 tabular-nums">{filtered.length}</div>
          </div>
          <div>
            <div className="text-xs text-zinc-400">Success Rate</div>
            <div className="text-xl font-semibold text-emerald-400 mt-0.5 tabular-nums">
              {filtered.length > 0
                ? `${Math.round((filtered.filter((p) => p.status === "PAID").length / filtered.length) * 100)}%`
                : "—"}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative w-full sm:w-72">
              <Search className="h-3.5 w-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student, batch, or TXN ID..."
                className="w-full rounded-md bg-[#18191e] border border-[#262934] pl-8 pr-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#5b5bd6] focus:outline-none"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter payment status"
              className="rounded-md bg-[#18191e] border border-[#262934] px-3 py-1.5 text-xs text-zinc-200 focus:border-[#5b5bd6] focus:outline-none"
            >
              <option value="">All Status</option>
              <option value="PAID">Paid</option>
              <option value="PENDING">Pending</option>
              <option value="FAILED">Failed</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#262934] bg-[#18191e] hover:bg-[#1f2128] px-3 py-1.5 text-xs font-medium text-zinc-200 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-zinc-400" />
            Export CSV
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#242731] text-[11px] uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="py-2.5 pr-4">Student</th>
                <th className="py-2.5 px-4">Batch</th>
                <th className="py-2.5 px-4">Amount</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Transaction ID</th>
                <th className="py-2.5 pl-4 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#242731]">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-[#1a1c22] transition-colors">
                  <td className="py-3.5 pr-4">
                    <div className="font-medium text-zinc-100">{p.student.user.name}</div>
                    <div className="text-xs text-zinc-500 tabular-nums">{p.student.user.mobile}</div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-zinc-300">{p.batch.name}</td>
                  <td className="py-3.5 px-4 font-semibold text-zinc-100 tabular-nums">
                    ₹{Number(p.amount).toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        p.status === "PAID"
                          ? "bg-emerald-600/20 text-emerald-400"
                          : p.status === "FAILED"
                          ? "bg-red-500/15 text-red-400"
                          : "bg-amber-500/15 text-amber-400"
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-zinc-400 tabular-nums">
                    {p.transactionId || "—"}
                  </td>
                  <td className="py-3.5 pl-4 text-right text-xs text-zinc-400 tabular-nums">
                    {new Date(p.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-zinc-500">
                    No matching transactions found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
