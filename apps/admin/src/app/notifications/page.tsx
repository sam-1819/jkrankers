"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { apiFetch } from "@/lib/api";

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  targetRole: string | null;
  createdAt: string;
}

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [audienceFilter, setAudienceFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [targetRole, setTargetRole] = useState("STUDENT");

  const load = () => apiFetch<NotificationItem[]>("/api/admin/notifications").then(setItems);
  useEffect(() => {
    load();
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/api/admin/notifications", {
      method: "POST",
      body: JSON.stringify({ title, body, ...(targetRole ? { targetRole } : {}) }),
    });
    setTitle("");
    setBody("");
    setShowModal(false);
    load();
  };

  const filtered = useMemo(() => {
    if (!audienceFilter) return items;
    return items.filter((n) => (n.targetRole || "ALL") === audienceFilter);
  }, [items, audienceFilter]);

  return (
    <AdminShell title="Notifications" subtitle="Announcements pushed to students, faculty & staff">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#242731]">
          <div className="flex items-center gap-3">
            <span className="text-xs text-zinc-400 tabular-nums">
              <span className="font-semibold text-zinc-100">{filtered.length}</span> announcements
            </span>
            <select
              value={audienceFilter}
              onChange={(e) => setAudienceFilter(e.target.value)}
              aria-label="Filter by audience"
              className="rounded-md bg-[#18191e] border border-[#262934] px-2.5 py-1 text-xs text-zinc-200 focus:border-[#5b5bd6] focus:outline-none"
            >
              <option value="">All Audiences</option>
              <option value="STUDENT">Students</option>
              <option value="FACULTY">Faculty</option>
            </select>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New Announcement
          </button>
        </div>

        <div className="divide-y divide-[#242731]">
          {filtered.map((n) => (
            <div key={n.id} className="py-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <h3 className="font-medium text-sm text-zinc-100">{n.title}</h3>
                  {n.targetRole && (
                    <span className="px-2 py-0.5 rounded bg-[#18191e] border border-[#262934] text-[10px] font-medium text-zinc-300">
                      {n.targetRole}
                    </span>
                  )}
                </div>
                <span className="text-xs text-zinc-500 tabular-nums">
                  {new Date(n.createdAt).toLocaleDateString()}
                </span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">{n.body}</p>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="py-10 text-center text-xs text-zinc-500">No announcements found.</div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-lg bg-[#18191e] border border-[#2a2d37] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#2a2d37]">
              <h2 className="text-base font-semibold text-zinc-100">Send Announcement</h2>
              <button onClick={() => setShowModal(false)} className="text-zinc-500 hover:text-zinc-300 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSend} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Live Doubt Marathon Tonight"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Audience</label>
                <select
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                >
                  <option value="STUDENT">Students</option>
                  <option value="FACULTY">Faculty</option>
                  <option value="">All Users</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Message *</label>
                <textarea
                  placeholder="Write your announcement message..."
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  rows={4}
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-md border border-[#2a2d37] text-xs font-medium text-zinc-300 hover:bg-[#1f2128] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] text-xs font-medium text-white cursor-pointer"
                >
                  Send Announcement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
