"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Calendar,
  Eye,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { ToastNotice } from "@/components/common/ToastNotice";
import { apiFetch } from "@/lib/api";

interface SubjectOption {
  id: string;
  name: string;
}

interface BatchSubjectItem {
  batch: { id?: string; name: string };
  subject: { id?: string; name: string };
}

interface FacultyItem {
  id: string;
  employeeCode: string | null;
  subjects?: SubjectOption[];
  user: { id?: string; userCode: string; name: string; mobile: string; email: string | null; status: string };
  batchSubjects: BatchSubjectItem[];
  _count: { schedules: number };
}

interface ScheduleItem {
  id: string;
  scheduleCode: string;
  topic: string;
  date: string;
  startTime: string;
  endTime: string;
  actualStartTime?: string;
  actualEndTime?: string;
  status: string;
  batch: { id?: string; name: string };
  subject: { name: string };
  faculty: { user: { name: string } };
}

export default function FacultyPage() {
  const [faculty, setFaculty] = useState<FacultyItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "ACTIVE" | "SUSPENDED">("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const [modal, setModal] = useState<"create" | "edit" | "subjects" | "add-subject" | "view" | null>(null);
  const [selectedFaculty, setSelectedFaculty] = useState<FacultyItem | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    mobile: "",
    email: "",
    password: "",
    employeeCode: "",
    status: "ACTIVE",
  });
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [newSubjectName, setNewSubjectName] = useState("");
  const [newSubjectCode, setNewSubjectCode] = useState("");

  const load = useCallback(async () => {
    const [facs, subs, schs] = await Promise.all([
      apiFetch<FacultyItem[]>("/api/management/faculty"),
      apiFetch<SubjectOption[]>("/api/management/subjects"),
      apiFetch<ScheduleItem[]>("/api/schedules"),
    ]);
    setFaculty(facs);
    setSubjects(subs);
    setSchedules(schs);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const resolveFacultySubjectIds = useCallback(
    (fac: FacultyItem): string[] => {
      if (fac.subjects && fac.subjects.length > 0) {
        return fac.subjects.map((s) => s.id);
      }
      const names = new Set(fac.batchSubjects.map((bs) => bs.subject.name.toLowerCase()));
      return subjects.filter((s) => names.has(s.name.toLowerCase())).map((s) => s.id);
    },
    [subjects]
  );

  const toggleSubjectId = (subId: string) => {
    setSelectedSubjectIds((prev) =>
      prev.includes(subId) ? prev.filter((id) => id !== subId) : [...prev, subId]
    );
  };

  const openCreateModal = () => {
    setSelectedFaculty(null);
    setForm({
      name: "",
      mobile: "",
      email: "",
      password: "",
      employeeCode: `FAC-${104 + faculty.length}`,
      status: "ACTIVE",
    });
    setSelectedSubjectIds(subjects[0] ? [subjects[0].id] : []);
    setModal("create");
  };

  const openEditModal = (fac: FacultyItem) => {
    setOpenMenuId(null);
    setSelectedFaculty(fac);
    setForm({
      name: fac.user.name,
      mobile: fac.user.mobile,
      email: fac.user.email || "",
      password: "",
      employeeCode: fac.employeeCode || fac.user.userCode,
      status: fac.user.status || "ACTIVE",
    });
    setSelectedSubjectIds(resolveFacultySubjectIds(fac));
    setModal("edit");
  };

  const openSubjectsModal = (fac: FacultyItem) => {
    setOpenMenuId(null);
    setSelectedFaculty(fac);
    setSelectedSubjectIds(resolveFacultySubjectIds(fac));
    setModal("subjects");
  };

  const openViewModal = (fac: FacultyItem) => {
    setOpenMenuId(null);
    setSelectedFaculty(fac);
    setModal("view");
  };

  const handleSaveFaculty = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (modal === "create") {
        await apiFetch("/api/management/faculty", {
          method: "POST",
          body: JSON.stringify({ ...form, subjectIds: selectedSubjectIds }),
        });
        setNotice(`Added faculty ${form.name}.`);
      } else if (modal === "edit" && selectedFaculty) {
        await apiFetch(`/api/management/faculty/${selectedFaculty.id}`, {
          method: "PATCH",
          body: JSON.stringify({ ...form, subjectIds: selectedSubjectIds }),
        });
        setNotice(`Updated faculty ${form.name}.`);
      }
      setModal(null);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSubjects = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFaculty) return;
    setSaving(true);
    try {
      await apiFetch(`/api/management/faculty/${selectedFaculty.id}`, {
        method: "PATCH",
        body: JSON.stringify({ subjectIds: selectedSubjectIds }),
      });
      setModal(null);
      setNotice(`Updated subjects for ${selectedFaculty.user.name}.`);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleAddSubject = async (nameInput: string, codeInput?: string, closeModalAfter = false) => {
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    const existing = subjects.find((s) => s.name.toLowerCase() === trimmed.toLowerCase());
    if (existing) {
      if (!selectedSubjectIds.includes(existing.id)) {
        setSelectedSubjectIds((prev) => [...prev, existing.id]);
      }
      setNewSubjectName("");
      setNewSubjectCode("");
      if (closeModalAfter) setModal(null);
      return;
    }
    const created = await apiFetch<SubjectOption>("/api/management/subjects", {
      method: "POST",
      body: JSON.stringify({ name: trimmed, code: codeInput?.trim() || undefined }),
    });
    setNewSubjectName("");
    setNewSubjectCode("");
    setNotice(`Added subject "${trimmed}".`);
    await load();
    if (created?.id) {
      setSelectedSubjectIds((prev) => (prev.includes(created.id) ? prev : [...prev, created.id]));
    }
    if (closeModalAfter) setModal(null);
  };

  const handleToggleStatus = async (fac: FacultyItem) => {
    setOpenMenuId(null);
    const nextStatus = fac.user.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    await apiFetch(`/api/management/faculty/${fac.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: nextStatus }),
    });
    setNotice(`${fac.user.name} marked as ${nextStatus}.`);
    await load();
  };

  const handleDeleteFaculty = async (fac: FacultyItem) => {
    setOpenMenuId(null);
    if (!window.confirm(`Remove faculty "${fac.user.name}"?`)) return;
    await apiFetch(`/api/management/faculty/${fac.id}`, { method: "DELETE" });
    setNotice(`Removed faculty ${fac.user.name}.`);
    await load();
  };

  const filteredFaculty = useMemo(() => {
    const q = search.trim().toLowerCase();
    return faculty.filter((f) => {
      if (statusFilter && f.user.status !== statusFilter) return false;
      const facSubs = f.subjects && f.subjects.length > 0
        ? f.subjects.map((s) => s.name)
        : f.batchSubjects.map((bs) => bs.subject.name);

      if (subjectFilter && !facSubs.some((n) => n.toLowerCase() === subjectFilter.toLowerCase())) {
        return false;
      }
      if (!q) return true;
      const hay = [
        f.user.name,
        f.user.mobile,
        f.user.email || "",
        f.employeeCode || "",
        f.user.userCode,
        ...facSubs,
        ...f.batchSubjects.map((bs) => bs.batch.name),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [faculty, search, statusFilter, subjectFilter]);

  const metrics = useMemo(() => {
    const active = faculty.filter((f) => f.user.status === "ACTIVE").length;
    const totalClasses = faculty.reduce((sum, f) => sum + (f._count?.schedules || 0), 0);
    return { total: faculty.length, active, totalSubjects: subjects.length, totalClasses };
  }, [faculty, subjects.length]);

  const selectedFacultySchedules = useMemo(() => {
    if (!selectedFaculty) return [];
    return schedules.filter(
      (s) => s.faculty.user.name.toLowerCase() === selectedFaculty.user.name.toLowerCase()
    );
  }, [schedules, selectedFaculty]);

  return (
    <AdminShell title="Faculty" subtitle="Teachers and their assigned subjects">
      <div className="space-y-5" onClick={() => openMenuId && setOpenMenuId(null)}>
        {/* Inline Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-4 border-b border-[#2a2d37]">
          <div>
            <div className="text-xs text-zinc-400">Total Faculty</div>
            <div className="text-xl font-semibold text-zinc-100 mt-0.5">{metrics.total}</div>
          </div>
          <div>
            <div className="text-xs text-zinc-400">Active Teachers</div>
            <div className="text-xl font-semibold text-emerald-400 mt-0.5">{metrics.active}</div>
          </div>
          <div>
            <div className="text-xs text-zinc-400">Subjects</div>
            <div className="text-xl font-semibold text-zinc-100 mt-0.5">{metrics.totalSubjects}</div>
          </div>
          <div>
            <div className="text-xs text-zinc-400">Scheduled Classes</div>
            <div className="text-xl font-semibold text-zinc-100 mt-0.5">{metrics.totalClasses}</div>
          </div>
        </div>

        {/* Filter & Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
            <div className="relative w-full sm:w-72">
              <Search className="h-4 w-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, code, subject, mobile..."
                className="w-full rounded-md bg-[#18191e] border border-[#2a2d37] pl-9 pr-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#5b5bd6] focus:outline-none"
              />
            </div>

            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              aria-label="Filter by subject"
              className="rounded-md bg-[#18191e] border border-[#2a2d37] px-3 py-1.5 text-xs text-zinc-200 focus:border-[#5b5bd6] focus:outline-none"
            >
              <option value="">All Subjects</option>
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.name}>
                  {sub.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "" | "ACTIVE" | "SUSPENDED")}
              aria-label="Filter by status"
              className="rounded-md bg-[#18191e] border border-[#2a2d37] px-3 py-1.5 text-xs text-zinc-200 focus:border-[#5b5bd6] focus:outline-none"
            >
              <option value="">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setNewSubjectName("");
                setNewSubjectCode("");
                setModal("add-subject");
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#2a2d37] bg-[#18191e] hover:bg-[#1f2128] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 text-zinc-400" />
              Add Subject
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] px-3.5 py-1.5 text-xs font-medium text-white transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Faculty
            </button>
          </div>
        </div>

        {/* Faculty Table */}
        <div className="overflow-x-auto pb-36">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#2a2d37] text-[11px] uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="py-2.5 pr-4">Code</th>
                <th className="py-2.5 px-4">Teacher</th>
                <th className="py-2.5 px-4">Subjects</th>
                <th className="py-2.5 px-4">Contact</th>
                <th className="py-2.5 px-4 text-right">Classes</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 pl-4 text-right w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2a2d37]">
              {filteredFaculty.map((f) => {
                const liveCount = schedules.filter(
                  (s) => s.faculty.user.name.toLowerCase() === f.user.name.toLowerCase()
                ).length;
                const displayClasses = Math.max(f._count?.schedules || 0, liveCount);
                const teacherSubjects =
                  f.subjects && f.subjects.length > 0
                    ? f.subjects.map((s) => s.name)
                    : Array.from(new Set(f.batchSubjects.map((bs) => bs.subject.name)));

                return (
                  <tr key={f.id} className="hover:bg-[#1f2128] transition-colors">
                    <td className="py-3.5 pr-4 text-xs text-zinc-400">
                      {f.employeeCode || f.user.userCode}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => openViewModal(f)}
                        className="text-left font-medium text-zinc-100 hover:underline cursor-pointer"
                      >
                        {f.user.name}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {teacherSubjects.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {teacherSubjects.map((subName) => (
                            <span
                              key={subName}
                              className="px-2 py-0.5 rounded bg-[#18191e] border border-[#2a2d37] text-[11px] font-medium text-zinc-200"
                            >
                              {subName}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-zinc-500">No subjects</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-zinc-400">
                      <div>{f.user.mobile}</div>
                      <div className="text-zinc-500">{f.user.email || "—"}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right text-xs text-zinc-300">{displayClasses}</td>
                    <td className="py-3.5 px-4 text-xs">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          f.user.status === "ACTIVE"
                            ? "bg-emerald-600/20 text-emerald-400"
                            : "bg-red-500/15 text-red-400"
                        }`}
                      >
                        {f.user.status}
                      </span>
                    </td>
                    <td className="py-3.5 pl-4 text-right">
                      <div className="relative inline-block text-left" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => setOpenMenuId(openMenuId === f.id ? null : f.id)}
                          aria-label={`Actions for ${f.user.name}`}
                          className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-[#1f2128] cursor-pointer"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>

                        {openMenuId === f.id && (
                          <div className="absolute right-0 mt-1 w-48 rounded-md bg-[#18191e] border border-[#2a2d37] py-1 shadow-lg z-30">
                            <button
                              type="button"
                              onClick={() => openViewModal(f)}
                              className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs font-medium text-zinc-200 hover:bg-[#1f2128] cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5 text-zinc-400" />
                              Profile &amp; Classes
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(f)}
                              className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs text-zinc-200 hover:bg-[#1f2128] cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5 text-zinc-400" />
                              Edit Faculty
                            </button>
                            <button
                              type="button"
                              onClick={() => openSubjectsModal(f)}
                              className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs text-zinc-200 hover:bg-[#1f2128] cursor-pointer"
                            >
                              <BookOpen className="h-3.5 w-3.5 text-zinc-400" />
                              Assign Subjects
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(f)}
                              className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs text-zinc-200 hover:bg-[#1f2128] cursor-pointer"
                            >
                              {f.user.status === "ACTIVE" ? (
                                <>
                                  <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
                                  Suspend Faculty
                                </>
                              ) : (
                                <>
                                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                                  Activate Faculty
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteFaculty(f)}
                              className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs text-red-400 hover:bg-red-500/15 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Remove Faculty
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredFaculty.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-xs text-zinc-500">
                    No faculty members match your filters. Click &ldquo;Add Faculty&rdquo; to add one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Faculty Modal */}
      {(modal === "create" || modal === "edit") && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-lg bg-[#18191e] border border-[#2a2d37] p-6 shadow-xl space-y-5 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-[#2a2d37]">
              <h2 className="text-base font-semibold text-zinc-100">
                {modal === "create" ? "Add Faculty" : "Edit Faculty"}
              </h2>
              <button onClick={() => setModal(null)} className="text-zinc-500 hover:text-zinc-200 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFaculty} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Full Name *</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Dr. Aarav Sharma"
                    className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Employee Code</label>
                  <input
                    type="text"
                    value={form.employeeCode}
                    onChange={(e) => setForm({ ...form, employeeCode: e.target.value })}
                    placeholder="FAC-104"
                    className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Mobile *</label>
                  <input
                    type="tel"
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                    placeholder="9811122233"
                    className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                    required
                  />
                </div>
                {modal === "create" && (
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">Initial Password *</label>
                    <input
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                      required
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="faculty@jkrankers.com"
                    className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  />
                </div>
              </div>

              {/* Assign Subjects */}
              <div className="border-t border-[#2a2d37] pt-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-zinc-300">Assign Subjects *</label>
                  <span className="text-[11px] text-zinc-500">
                    Used when picking teachers inside a Batch
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {subjects.map((sub) => {
                    const checked = selectedSubjectIds.includes(sub.id);
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => toggleSubjectId(sub.id)}
                        className={`px-3 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                          checked
                            ? "border-[#5b5bd6] bg-[#5b5bd6]/20 text-zinc-100"
                            : "border-[#2a2d37] bg-[#111216] text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        {sub.name}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newSubjectName}
                    onChange={(e) => setNewSubjectName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddSubject(newSubjectName);
                      }
                    }}
                    placeholder="Add new subject (e.g. Reasoning)"
                    className="flex-1 rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-1.5 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddSubject(newSubjectName)}
                    className="px-3 py-1.5 rounded-md border border-[#2a2d37] bg-[#1f2128] hover:bg-[#2a2d37] text-xs font-medium text-zinc-200 cursor-pointer"
                  >
                    + Add Subject
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="px-4 py-2 rounded-md border border-[#2a2d37] text-xs font-medium text-zinc-300 hover:bg-[#1f2128] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] text-xs font-medium text-white cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Saving..." : modal === "create" ? "Add Faculty" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Assign Subjects Modal */}
      {modal === "subjects" && selectedFaculty && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-lg bg-[#18191e] border border-[#2a2d37] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#2a2d37]">
              <div>
                <h2 className="text-base font-semibold text-zinc-100">Assign Subjects</h2>
                <p className="text-xs text-zinc-400">{selectedFaculty.user.name}</p>
              </div>
              <button onClick={() => setModal(null)} className="text-zinc-500 hover:text-zinc-200 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSubjects} className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {subjects.map((sub) => {
                  const checked = selectedSubjectIds.includes(sub.id);
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => toggleSubjectId(sub.id)}
                      className={`px-3 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                        checked
                          ? "border-[#5b5bd6] bg-[#5b5bd6]/20 text-zinc-100"
                          : "border-[#2a2d37] bg-[#111216] text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {sub.name}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddSubject(newSubjectName);
                    }
                  }}
                  placeholder="Add new subject (e.g. Hindi)"
                  className="flex-1 rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-1.5 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleAddSubject(newSubjectName)}
                  className="px-3 py-1.5 rounded-md border border-[#2a2d37] bg-[#1f2128] hover:bg-[#2a2d37] text-xs font-medium text-zinc-200 cursor-pointer"
                >
                  + Add
                </button>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="px-4 py-2 rounded-md border border-[#2a2d37] text-xs font-medium text-zinc-300 hover:bg-[#1f2128] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] text-xs font-medium text-white cursor-pointer"
                >
                  {saving ? "Saving..." : "Save Subjects"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Subject Modal */}
      {modal === "add-subject" && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-lg bg-[#18191e] border border-[#2a2d37] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#2a2d37]">
              <h2 className="text-base font-semibold text-zinc-100">Add Subject</h2>
              <button onClick={() => setModal(null)} className="text-zinc-500 hover:text-zinc-200 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAddSubject(newSubjectName, newSubjectCode, true);
              }}
              className="space-y-3.5"
            >
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Subject Name *</label>
                <input
                  type="text"
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  placeholder="e.g. General Knowledge"
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Subject Code (optional)</label>
                <input
                  type="text"
                  value={newSubjectCode}
                  onChange={(e) => setNewSubjectCode(e.target.value)}
                  placeholder="e.g. GK-101 (auto-generated if empty)"
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="px-4 py-2 rounded-md border border-[#2a2d37] text-xs font-medium text-zinc-300 hover:bg-[#1f2128] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] text-xs font-medium text-white cursor-pointer"
                >
                  Add Subject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Faculty Profile & Schedules Modal */}
      {modal === "view" && selectedFaculty && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-lg bg-[#18191e] border border-[#2a2d37] p-6 shadow-xl space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between pb-3 border-b border-[#2a2d37]">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-zinc-100">{selectedFaculty.user.name}</h2>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                      selectedFaculty.user.status === "ACTIVE"
                        ? "bg-emerald-600/20 text-emerald-400"
                        : "bg-red-500/15 text-red-400"
                    }`}
                  >
                    {selectedFaculty.user.status}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {selectedFaculty.employeeCode || selectedFaculty.user.userCode} •{" "}
                  {selectedFaculty.user.mobile}
                  {selectedFaculty.user.email ? ` • ${selectedFaculty.user.email}` : ""}
                </p>
              </div>
              <button onClick={() => setModal(null)} className="text-zinc-500 hover:text-zinc-200 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Assigned Subjects
                </h3>
                <button
                  type="button"
                  onClick={() => openSubjectsModal(selectedFaculty)}
                  className="text-xs text-[#8484f2] hover:underline cursor-pointer"
                >
                  Edit Subjects
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {(selectedFaculty.subjects || []).map((s) => (
                  <span
                    key={s.id}
                    className="px-2.5 py-1 rounded bg-[#111216] border border-[#2a2d37] text-xs text-zinc-200"
                  >
                    {s.name}
                  </span>
                ))}
                {(!selectedFaculty.subjects || selectedFaculty.subjects.length === 0) && (
                  <span className="text-xs text-zinc-500">No subjects assigned yet.</span>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Scheduled Classes ({selectedFacultySchedules.length})
                </h3>
              </div>
              <div className="divide-y divide-[#2a2d37]">
                {selectedFacultySchedules.map((s) => (
                  <div key={s.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-medium text-zinc-100">{s.topic}</div>
                      <div className="text-zinc-400 flex items-center gap-2 mt-0.5">
                        <Calendar className="h-3 w-3 text-zinc-500" />
                        <span>
                          {s.batch.name} ({s.subject.name}) • {s.date} • {s.actualStartTime || s.startTime}–
                          {s.actualEndTime || s.endTime}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                          s.status === "LIVE"
                            ? "bg-emerald-600 text-white"
                            : s.status === "COMPLETED"
                            ? "bg-emerald-700 text-white"
                            : "bg-[#252731] text-zinc-300"
                        }`}
                      >
                        {s.status}
                      </span>
                      {s.status !== "COMPLETED" && s.status !== "ENDED" && (
                        <div className="inline-flex items-center gap-1">
                          {String(s.scheduleCode)
                            .replace(/[^0-9A-Za-z]/g, "")
                            .padStart(4, "0")
                            .slice(0, 4)
                            .split("")
                            .map((digit, i) => (
                              <span
                                key={i}
                                className="w-6 h-6 rounded border border-[#2a2d37] bg-[#111216] flex items-center justify-center text-[11px] font-semibold text-zinc-100"
                              >
                                {digit}
                              </span>
                            ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {selectedFacultySchedules.length === 0 && (
                  <div className="py-4 text-xs text-zinc-500">No classes scheduled for this faculty yet.</div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#2a2d37]">
              <button
                type="button"
                onClick={() => openEditModal(selectedFaculty)}
                className="px-3.5 py-1.5 rounded-md border border-[#2a2d37] text-xs font-medium text-zinc-200 hover:bg-[#1f2128] cursor-pointer"
              >
                Edit Profile
              </button>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="px-3.5 py-1.5 rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] text-xs font-medium text-white cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
      <ToastNotice message={notice} onDismiss={() => setNotice("")} />
    </AdminShell>
  );
}
