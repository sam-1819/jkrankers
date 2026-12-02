"use client";

import React, { useMemo, useState } from "react";
import { ImagePlus, Plus, RefreshCw, Trash2, X } from "lucide-react";

export interface SubjectOption {
  id: string;
  name: string;
}

export interface FacultyOption {
  id: string;
  subjects?: { id?: string; name: string }[];
  batchSubjects?: { subject: { id?: string; name: string } }[];
  user: { name: string };
}

export interface SubjectTeacherAssignment {
  subjectId: string;
  subjectName: string;
  facultyId: string;
  facultyName: string;
}

export interface BatchFacultyProfile {
  id: string;
  name: string;
  subject: string;
  experience: string;
  photoUrl: string;
}

export interface BatchFormValues {
  categoryId: string;
  name: string;
  code: string;
  fee: string;
  discount: string;
  visibility: string;
  thumbnailUrl: string;
  startDate: string;
  endDate: string;
  description: string;
  subjectTeachers: SubjectTeacherAssignment[];
  facultyProfiles?: BatchFacultyProfile[];
  highlights?: string[];
}

function compressImageFile(file: File, maxDim: number, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image"));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function generateBatchCode(title: string): string {
  const prefix = title.replace(/[^a-zA-Z0-9]/g, "").slice(0, 3).toUpperCase() || "BAT";
  const num = Math.floor(100 + Math.random() * 900);
  return `JKR-${prefix}-${num}`;
}

interface BatchFormModalProps {
  mode: "create" | "edit";
  initialValues: BatchFormValues;
  categories?: { id: string; name: string }[];
  showCategorySelect?: boolean;
  subjects: SubjectOption[];
  faculty: FacultyOption[];
  onClose: () => void;
  onSubmit: (values: BatchFormValues) => Promise<void>;
}

export function BatchFormModal({
  mode,
  initialValues,
  categories = [],
  showCategorySelect = false,
  subjects,
  faculty,
  onClose,
  onSubmit,
}: BatchFormModalProps) {
  const [form, setForm] = useState<BatchFormValues>({
    ...initialValues,
    facultyProfiles: initialValues.facultyProfiles || [],
    highlights:
      initialValues.highlights && initialValues.highlights.length > 0
        ? initialValues.highlights
        : ["Daily Live Interactive Classes", "Handwritten Notes & DPPs", "Regular Mock Tests"],
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const addFacultyProfileRow = () => {
    setForm((prev) => ({
      ...prev,
      facultyProfiles: [
        ...(prev.facultyProfiles || []),
        {
          id: `fac-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: "",
          subject: "",
          experience: "",
          photoUrl: "",
        },
      ],
    }));
  };

  const updateFacultyProfileRow = (id: string, patch: Partial<BatchFacultyProfile>) => {
    setForm((prev) => ({
      ...prev,
      facultyProfiles: (prev.facultyProfiles || []).map((row) =>
        row.id === id ? { ...row, ...patch } : row
      ),
    }));
  };

  const removeFacultyProfileRow = (id: string) => {
    setForm((prev) => ({
      ...prev,
      facultyProfiles: (prev.facultyProfiles || []).filter((row) => row.id !== id),
    }));
  };

  const handleFacultyPhotoUpload = async (id: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageFile(file, 480);
    updateFacultyProfileRow(id, { photoUrl: compressed });
  };

  const addHighlightRow = () => {
    setForm((prev) => ({
      ...prev,
      highlights: [...(prev.highlights || []), ""],
    }));
  };

  const updateHighlightRow = (idx: number, val: string) => {
    setForm((prev) => ({
      ...prev,
      highlights: (prev.highlights || []).map((item, i) => (i === idx ? val : item)),
    }));
  };

  const removeHighlightRow = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      highlights: (prev.highlights || []).filter((_, i) => i !== idx),
    }));
  };

  const finalPrice = useMemo(() => {
    const p = Math.max(0, Number(form.fee) || 0);
    const d = Math.min(100, Math.max(0, Number(form.discount) || 0));
    return Math.round(p - (p * d) / 100);
  }, [form.fee, form.discount]);

  const handleTitleChange = (val: string) => {
    setForm((prev) => {
      const next = { ...prev, name: val };
      if (mode === "create") {
        const suffix = prev.code.split("-")[2] || String(Math.floor(100 + Math.random() * 900));
        const prefix = val.replace(/[^a-zA-Z0-9]/g, "").slice(0, 3).toUpperCase() || "BAT";
        next.code = `JKR-${prefix}-${suffix}`;
      }
      return next;
    });
  };

  const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageFile(file, 1280);
    setForm((prev) => ({ ...prev, thumbnailUrl: compressed }));
  };

  const getFacultySubjects = (fac: FacultyOption): SubjectOption[] => {
    const rawSubs =
      fac.subjects && fac.subjects.length > 0
        ? fac.subjects
        : fac.batchSubjects?.map((bs) => bs.subject) || [];
    const unique = new Map<string, SubjectOption>();
    for (const fs of rawSubs) {
      if (!fs?.name && !fs?.id) continue;
      const matched = subjects.find(
        (s) => (fs.id && s.id === fs.id) || (fs.name && s.name.toLowerCase() === fs.name.toLowerCase())
      );
      const item = matched || { id: fs.id || fs.name, name: fs.name };
      if (!unique.has(item.id)) unique.set(item.id, item);
    }
    return Array.from(unique.values());
  };

  const isFacultySelected = (facultyId: string) =>
    form.subjectTeachers.some((st) => st.facultyId === facultyId);

  const toggleFaculty = (fac: FacultyOption) => {
    setForm((prev) => {
      const selected = prev.subjectTeachers.some((st) => st.facultyId === fac.id);
      if (selected) {
        return {
          ...prev,
          subjectTeachers: prev.subjectTeachers.filter((st) => st.facultyId !== fac.id),
        };
      }
      const facSubs = getFacultySubjects(fac);
      const subsToAssign = facSubs.length > 0 ? facSubs : subjects[0] ? [subjects[0]] : [];
      const nextEntries = subsToAssign.map((s) => ({
        subjectId: s.id,
        subjectName: s.name,
        facultyId: fac.id,
        facultyName: fac.user.name,
      }));
      return {
        ...prev,
        subjectTeachers: [...prev.subjectTeachers, ...nextEntries],
      };
    });
  };

  const toggleFacultySubject = (fac: FacultyOption, sub: SubjectOption) => {
    setForm((prev) => {
      const exists = prev.subjectTeachers.some(
        (st) => st.facultyId === fac.id && st.subjectId === sub.id
      );
      if (exists) {
        return {
          ...prev,
          subjectTeachers: prev.subjectTeachers.filter(
            (st) => !(st.facultyId === fac.id && st.subjectId === sub.id)
          ),
        };
      }
      return {
        ...prev,
        subjectTeachers: [
          ...prev.subjectTeachers,
          {
            subjectId: sub.id,
            subjectName: sub.name,
            facultyId: fac.id,
            facultyName: fac.user.name,
          },
        ],
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await onSubmit({
        ...form,
        facultyProfiles: (form.facultyProfiles || []).filter((f) => f.name.trim() !== ""),
        highlights: (form.highlights || []).map((h) => h.trim()).filter(Boolean),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save batch");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-5xl rounded-lg bg-[#18191e] border border-[#2a2d37] p-6 sm:p-7 shadow-xl space-y-5 my-8 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-[#2a2d37]">
          <div>
            <h2 className="text-base font-semibold text-zinc-100">
              {mode === "create" ? "Create Batch" : "Edit Batch"}
            </h2>
            <p className="text-xs text-zinc-400">Batch code is generated automatically from the title</p>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-zinc-300 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && <p className="text-xs text-red-400">{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">
          {showCategorySelect && (
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Category</label>
              <select
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                required
              >
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-300 mb-1">Title</label>
              <input
                type="text"
                placeholder="e.g. Lakshya JEE 2027"
                value={form.name}
                onChange={(e) => handleTitleChange(e.target.value)}
                className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Batch Code (Auto)</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={form.code}
                  readOnly
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-xs font-mono text-zinc-300 focus:outline-none"
                />
                {mode === "create" && (
                  <button
                    type="button"
                    title="Regenerate code"
                    onClick={() => setForm((p) => ({ ...p, code: generateBatchCode(p.name) }))}
                    className="p-2 rounded-md border border-[#2a2d37] text-zinc-400 hover:text-zinc-100 hover:bg-[#1f2128] cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-zinc-300">Thumbnail (16:9)</label>
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8484f2] hover:underline cursor-pointer">
                <ImagePlus className="h-3.5 w-3.5" />
                Upload Image
                <input type="file" accept="image/*" onChange={handleThumbnailUpload} className="hidden" />
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <div className="aspect-video w-full rounded-md bg-[#111216] border border-[#2a2d37] overflow-hidden flex items-center justify-center">
                {form.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={form.thumbnailUrl} alt="Batch thumbnail preview" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-[11px] text-zinc-500">16:9 Preview</span>
                )}
              </div>
              <input
                type="url"
                placeholder="Or paste 16:9 image URL..."
                value={form.thumbnailUrl.startsWith("data:") ? "" : form.thumbnailUrl}
                onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
                className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Start Date</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">End Date</label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Price (₹)</label>
              <input
                type="number"
                min="0"
                value={form.fee}
                onChange={(e) => setForm({ ...form, fee: e.target.value })}
                className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">
                Discount (%) • <span className="text-emerald-400 font-semibold">Final ₹{finalPrice}</span>
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={form.discount}
                onChange={(e) => setForm({ ...form, discount: e.target.value })}
                className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Visibility</label>
              <select
                value={form.visibility}
                onChange={(e) => setForm({ ...form, visibility: e.target.value })}
                className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
              >
                <option value="PUBLIC">Public (Live)</option>
                <option value="UNLISTED">Unlisted</option>
                <option value="DRAFT">Draft (Hidden)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium text-zinc-300">
                Assign Faculty (Subjects auto-select)
              </label>
              <span className="text-[11px] text-zinc-500">
                {form.subjectTeachers.length} subject{form.subjectTeachers.length === 1 ? "" : "s"} selected
              </span>
            </div>
            <div className="divide-y divide-[#2a2d37] border border-[#2a2d37] rounded-md px-3">
              {faculty.map((fac) => {
                const selected = isFacultySelected(fac.id);
                const facSubs = getFacultySubjects(fac);
                const chipSubjects = facSubs.length > 0 ? facSubs : subjects;
                return (
                  <div key={fac.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2.5">
                    <label className="flex items-center gap-2 text-xs font-medium text-zinc-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleFaculty(fac)}
                        className="accent-[#5b5bd6] h-4 w-4"
                      />
                      <span>{fac.user.name}</span>
                    </label>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {selected ? (
                        chipSubjects.map((sub) => {
                          const active = form.subjectTeachers.some(
                            (st) => st.facultyId === fac.id && st.subjectId === sub.id
                          );
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => toggleFacultySubject(fac, sub)}
                              className={`px-2 py-0.5 rounded border text-[11px] font-medium transition-colors cursor-pointer ${
                                active
                                  ? "border-[#5b5bd6] bg-[#5b5bd6]/20 text-zinc-100"
                                  : "border-[#2a2d37] bg-[#111216] text-zinc-500 hover:text-zinc-300"
                              }`}
                            >
                              {active ? `✓ ${sub.name}` : sub.name}
                            </button>
                          );
                        })
                      ) : (
                        <span className="text-[11px] text-zinc-500">
                          {facSubs.length > 0
                            ? facSubs.map((s) => s.name).join(", ")
                            : "Click to assign subject"}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
              {faculty.length === 0 && (
                <div className="py-3 text-xs text-zinc-500">No faculty available yet.</div>
              )}
            </div>
            {form.subjectTeachers.length > 0 && (
              <div className="text-[11px] text-emerald-400">
                Selected:{" "}
                {form.subjectTeachers.map((st) => `${st.subjectName} (${st.facultyName})`).join(", ")}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">Description</label>
            <textarea
              placeholder="Write batch overview, syllabus highlights, and test details..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
            />
          </div>

          {/* Row-wise Faculty Showcase (1:1 Photo + Subject + Experience) */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <div>
                <label className="block text-xs font-medium text-zinc-300">
                  Batch Faculty Showcase (1:1 Photo, Subject &amp; Experience)
                </label>
                <p className="text-[11px] text-zinc-500">
                  Shown on Student Portal Batch Description page
                </p>
              </div>
              <button
                type="button"
                onClick={addFacultyProfileRow}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#5b5bd6]/15 border border-[#5b5bd6]/40 text-xs font-medium text-zinc-100 hover:bg-[#5b5bd6]/25 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Faculty
              </button>
            </div>

            <div className="space-y-2">
              {(form.facultyProfiles || []).map((row) => (
                <div
                  key={row.id}
                  className="grid grid-cols-1 md:grid-cols-[64px_1fr_1fr_140px_36px] gap-2.5 items-center rounded-md bg-[#111216] border border-[#2a2d37] p-2.5"
                >
                  <label className="relative h-14 w-14 rounded-lg border border-dashed border-[#2a2d37] bg-[#18191e] overflow-hidden flex items-center justify-center cursor-pointer hover:border-[#5b5bd6] shrink-0 mx-auto md:mx-0">
                    {row.photoUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={row.photoUrl} alt={row.name || "Faculty"} className="h-full w-full object-cover aspect-square" />
                    ) : (
                      <div className="flex flex-col items-center text-[9px] text-zinc-500">
                        <ImagePlus className="h-3.5 w-3.5 mb-0.5" />
                        <span>1:1</span>
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleFacultyPhotoUpload(row.id, e)}
                    />
                  </label>

                  <input
                    placeholder="Faculty Name (e.g. Er. Aarav Sharma)"
                    value={row.name}
                    onChange={(e) => updateFacultyProfileRow(row.id, { name: e.target.value })}
                    className="w-full rounded-md bg-[#18191e] border border-[#2a2d37] px-2.5 py-2 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  />

                  <input
                    placeholder="Subject (e.g. Physics)"
                    value={row.subject}
                    onChange={(e) => updateFacultyProfileRow(row.id, { subject: e.target.value })}
                    className="w-full rounded-md bg-[#18191e] border border-[#2a2d37] px-2.5 py-2 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  />

                  <input
                    placeholder="Exp (e.g. 8+ Years)"
                    value={row.experience}
                    onChange={(e) => updateFacultyProfileRow(row.id, { experience: e.target.value })}
                    className="w-full rounded-md bg-[#18191e] border border-[#2a2d37] px-2.5 py-2 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  />

                  <button
                    type="button"
                    onClick={() => removeFacultyProfileRow(row.id)}
                    title="Remove Faculty Row"
                    className="h-8 w-8 rounded-md border border-[#2a2d37] flex items-center justify-center text-zinc-400 hover:text-red-400 hover:border-red-500/40 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {(form.facultyProfiles || []).length === 0 && (
                <div className="rounded-md border border-dashed border-[#2a2d37] py-3 px-3 text-xs text-zinc-500 text-center">
                  No faculty showcase added yet. Click &ldquo;+ Add Faculty&rdquo; to add with 1:1 photo, subject &amp; experience.
                </div>
              )}
            </div>
          </div>

          {/* Row-wise Including Batch / What's Included */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <div>
                <label className="block text-xs font-medium text-zinc-300">
                  Including Batch (Row-wise Features)
                </label>
                <p className="text-[11px] text-zinc-500">
                  Each row appears in &ldquo;What&apos;s Included&rdquo; on Batch Description page
                </p>
              </div>
              <button
                type="button"
                onClick={addHighlightRow}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#5b5bd6]/15 border border-[#5b5bd6]/40 text-xs font-medium text-zinc-100 hover:bg-[#5b5bd6]/25 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Row
              </button>
            </div>

            <div className="space-y-2">
              {(form.highlights || []).map((item, idx) => (
                <div
                  key={`hl-${idx}`}
                  className="flex items-center gap-2 rounded-md bg-[#111216] border border-[#2a2d37] p-2"
                >
                  <span className="text-[11px] font-semibold text-zinc-500 w-6 text-center">
                    {idx + 1}.
                  </span>
                  <input
                    placeholder="e.g. Daily Live Interactive Classes + PDF Notes"
                    value={item}
                    onChange={(e) => updateHighlightRow(idx, e.target.value)}
                    className="flex-1 rounded-md bg-[#18191e] border border-[#2a2d37] px-2.5 py-1.5 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => removeHighlightRow(idx)}
                    title="Remove Row"
                    className="h-8 w-8 rounded-md border border-[#2a2d37] flex items-center justify-center text-zinc-400 hover:text-red-400 hover:border-red-500/40 cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md border border-[#2a2d37] text-xs font-medium text-zinc-300 hover:bg-[#1f2128] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] text-xs font-medium text-white cursor-pointer disabled:opacity-50"
            >
              {saving ? "Saving..." : mode === "create" ? "Create Batch" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
