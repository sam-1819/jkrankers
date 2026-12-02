"use client";

import React, { useEffect, useMemo, useState } from "react";
import { BookOpen, Plus, Search, Trash2, X } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { AdminTable } from "@/components/common/AdminTable";
import { ToastNotice } from "@/components/common/ToastNotice";
import { apiFetch } from "@/lib/api";

interface SubjectRow {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  course?: { id: string; title: string } | null;
}

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", code: "", description: "" });

  const loadSubjects = async () => {
    const data = await apiFetch<SubjectRow[]>("/api/management/subjects");
    setSubjects(data);
  };

  useEffect(() => {
    loadSubjects();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return subjects;
    return subjects.filter(
      (s) => s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)
    );
  }, [subjects, search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const created = await apiFetch<SubjectRow>("/api/management/subjects", {
        method: "POST",
        body: JSON.stringify({
          name: form.name.trim(),
          code: form.code.trim() || undefined,
          description: form.description.trim() || undefined,
        }),
      });
      setShowCreate(false);
      setForm({ name: "", code: "", description: "" });
      setNotice(`Subject "${created.name}" created.`);
      await loadSubjects();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to create subject");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (sub: SubjectRow) => {
    try {
      await apiFetch(`/api/management/subjects/${sub.id}`, { method: "DELETE" });
      setNotice(`Removed subject "${sub.name}".`);
      await loadSubjects();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Failed to delete subject");
    }
  };

  return (
    <AdminShell title="Subjects" subtitle="Create and manage teaching subjects for batches & faculty">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="h-4 w-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search subjects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-md bg-[#111216] border border-[#2a2d37] pl-9 pr-3 py-2 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setFormError("");
              setForm({ name: "", code: "", description: "" });
              setShowCreate(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] px-3.5 py-2 text-xs font-medium text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New Subject
          </button>
        </div>

        <AdminTable>
          <thead>
            <tr className="border-b border-[#242731] text-left text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              <th className="py-3 pr-4">Subject Name</th>
              <th className="py-3 px-4">Code</th>
              <th className="py-3 px-4">Description</th>
              <th className="py-3 pl-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#242731]">
            {filtered.map((s) => (
              <tr key={s.id} className="hover:bg-[#181a20] transition-colors">
                <td className="py-3 pr-4">
                  <div className="flex items-center gap-2 font-medium text-zinc-100">
                    <BookOpen className="h-3.5 w-3.5 text-[#8484f2]" />
                    <span>{s.name}</span>
                  </div>
                </td>
                <td className="py-3 px-4 font-mono text-xs text-zinc-400">{s.code}</td>
                <td className="py-3 px-4 text-xs text-zinc-400">{s.description || "—"}</td>
                <td className="py-3 pl-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleDelete(s)}
                    title={`Delete ${s.name}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#2a2d37] text-xs text-zinc-400 hover:text-red-400 hover:border-red-500/40 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={4} className="py-10 text-center text-xs text-zinc-500">
                  No subjects found. Click &ldquo;New Subject&rdquo; to create one.
                </td>
              </tr>
            )}
          </tbody>
        </AdminTable>
      </div>

      <ToastNotice message={notice} onDismiss={() => setNotice("")} />

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-lg bg-[#18191e] border border-[#2a2d37] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#2a2d37]">
              <h2 className="text-base font-semibold text-zinc-100">Create Subject</h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="text-zinc-500 hover:text-zinc-300 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3">
              {formError && (
                <div className="rounded-md bg-red-500/15 border border-red-500/30 px-3 py-2 text-xs text-red-300">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Subject Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Physics, Biology, English"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">
                  Subject Code (optional — auto-generated if blank)
                </label>
                <input
                  type="text"
                  placeholder="e.g. PHY-101"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Description (optional)</label>
                <textarea
                  rows={2}
                  placeholder="Short description..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 rounded-md border border-[#2a2d37] text-xs font-medium text-zinc-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] text-xs font-medium text-white cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Creating..." : "Create Subject"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
