"use client";

import React, { useState } from "react";
import { FileUp, ImagePlus, Info, X } from "lucide-react";
import { SubjectTeacherAssignment } from "./BatchFormModal";

export type VideoType =
  | "Youtube"
  | "Vimeo"
  | "Secure Video"
  | "Zoom"
  | "Web RTC"
  | "AWS Video"
  | "Tencent Video"
  | "Zoom Webinar";

export interface ScheduleFormValues {
  topic: string;
  subjectId: string;
  facultyId: string;
  studioId: string;
  date: string;
  startTime: string;
  endTime: string;
  actualStartTime: string;
  actualEndTime: string;
  livePlatform: VideoType;
  liveUrl: string;
  thumbnailUrl: string;
  boardType: "Note 3" | "JK Whiteboard";
  enableChat: boolean;
  enableDoubt: boolean;
  dppTitle: string;
  dppUrl: string;
  notesTitle: string;
  notesUrl: string;
  testTitle: string;
  testUrl: string;
}

interface ScheduleFormModalProps {
  mode?: "create" | "edit";
  batchName: string;
  initialDate: string;
  initialValues?: Partial<ScheduleFormValues>;
  subjectTeachers?: SubjectTeacherAssignment[];
  subjects: { id: string; name: string }[];
  faculty: {
    id: string;
    user: { name: string };
    subjects?: { id?: string; name: string }[];
    batchSubjects?: { subject: { name: string } }[];
  }[];
  studios?: { id: string; name: string }[];
  onClose: () => void;
  onSubmit: (values: ScheduleFormValues) => Promise<void>;
}

const VIDEO_TYPES: VideoType[] = [
  "Youtube",
  "Vimeo",
  "Secure Video",
  "Zoom",
  "Web RTC",
  "AWS Video",
  "Tencent Video",
  "Zoom Webinar",
];

const BOARD_TYPES: ("Note 3" | "JK Whiteboard")[] = ["Note 3", "JK Whiteboard"];

export function ScheduleFormModal({
  mode = "create",
  batchName,
  initialDate,
  initialValues,
  subjectTeachers = [],
  subjects,
  faculty,
  studios = [],
  onClose,
  onSubmit,
}: ScheduleFormModalProps) {
  const resolveSubjectForFaculty = (facId: string) => {
    const fromBatch = subjectTeachers.find((st) => st.facultyId === facId);
    if (fromBatch?.subjectId) return fromBatch.subjectId;
    const fac = faculty.find((f) => f.id === facId);
    if (fac) {
      const firstFacSub = fac.subjects?.[0];
      if (firstFacSub) {
        const matched = subjects.find(
          (s) =>
            (firstFacSub.id && s.id === firstFacSub.id) ||
            s.name.toLowerCase() === firstFacSub.name.toLowerCase()
        );
        if (matched) return matched.id;
      }
      const firstBatchSub = fac.batchSubjects?.[0]?.subject;
      if (firstBatchSub) {
        const matched = subjects.find(
          (s) => s.name.toLowerCase() === firstBatchSub.name.toLowerCase()
        );
        if (matched) return matched.id;
      }
    }
    return "";
  };

  const initialFacultyId =
    initialValues?.facultyId || subjectTeachers[0]?.facultyId || faculty[0]?.id || "";
  const initialSubjectId =
    initialValues?.subjectId ||
    resolveSubjectForFaculty(initialFacultyId) ||
    subjects[0]?.id ||
    "";
  const [form, setForm] = useState<ScheduleFormValues>({
    topic: initialValues?.topic || "",
    subjectId: initialSubjectId,
    facultyId: initialFacultyId,
    studioId: initialValues?.studioId || studios[0]?.id || "",
    date: initialValues?.date || initialDate,
    startTime: initialValues?.startTime || "18:00",
    endTime: initialValues?.endTime || "19:30",
    actualStartTime: initialValues?.actualStartTime || "",
    actualEndTime: initialValues?.actualEndTime || "",
    livePlatform: (initialValues?.livePlatform as VideoType) || "Secure Video",
    liveUrl: initialValues?.liveUrl || "",
    thumbnailUrl: initialValues?.thumbnailUrl || "",
    boardType: initialValues?.boardType || "Note 3",
    enableChat: initialValues?.enableChat !== undefined ? initialValues.enableChat : true,
    enableDoubt: initialValues?.enableDoubt !== undefined ? initialValues.enableDoubt : true,
    dppTitle: initialValues?.dppTitle || "",
    dppUrl: initialValues?.dppUrl || "",
    notesTitle: initialValues?.notesTitle || "",
    notesUrl: initialValues?.notesUrl || "",
    testTitle: initialValues?.testTitle || "",
    testUrl: initialValues?.testUrl || "",
  });
  const [saving, setSaving] = useState(false);

  const handleFacultyChange = (facId: string) => {
    const autoSubjectId = resolveSubjectForFaculty(facId);
    setForm((prev) => ({
      ...prev,
      facultyId: facId,
      subjectId: autoSubjectId || prev.subjectId,
    }));
  };

  const handleFileAttach = (field: "dpp" | "notes" | "test", e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === "string" ? reader.result : "";
      if (field === "dpp") {
        setForm((p) => ({ ...p, dppTitle: p.dppTitle || file.name, dppUrl: url }));
      } else if (field === "notes") {
        setForm((p) => ({ ...p, notesTitle: p.notesTitle || file.name, notesUrl: url }));
      } else {
        setForm((p) => ({ ...p, testTitle: p.testTitle || file.name, testUrl: url }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleThumbnailUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setForm((p) => ({ ...p, thumbnailUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit(form);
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
              {mode === "edit" ? "Edit Batch Schedule" : "Add Batch Schedule"}
            </h2>
            <p className="text-xs text-zinc-400">{batchName}</p>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-zinc-300 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Subject * and Date * */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="inline-flex items-center gap-1 text-xs font-medium text-zinc-300 mb-1">
                Subject *
                <span className="text-[11px] text-zinc-500 font-normal">(Auto)</span>
              </label>
              <select
                value={form.subjectId}
                onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
                className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                required
              >
                <option value="">Select Subject</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Date *</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                required
              />
            </div>
          </div>

          {/* Lecture Section (Matches PenPencil layout) */}
          <div className="border-t border-[#2a2d37] pt-4 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">Lecture</h3>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Provide Title *</label>
              <input
                type="text"
                placeholder="e.g. Gauss Law & Electric Flux Applications"
                value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
                className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-2">Video Type</label>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                {VIDEO_TYPES.map((vt) => (
                  <label key={vt} className="inline-flex items-center gap-2 text-xs text-zinc-200 cursor-pointer">
                    <input
                      type="radio"
                      name="videoType"
                      value={vt}
                      checked={form.livePlatform === vt}
                      onChange={() => setForm({ ...form, livePlatform: vt })}
                      className="accent-[#5b5bd6] h-4 w-4"
                    />
                    {vt}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="inline-flex items-center gap-1 text-xs font-medium text-zinc-300 mb-1">
                Provide URL
                <Info className="h-3.5 w-3.5 text-zinc-500" />
              </label>
              <input
                type="url"
                placeholder={
                  form.livePlatform === "Secure Video"
                    ? "Paste Secure Video link copied from Secure Videos (https://.../master.mpd)"
                    : "https://d1d34p8vz63oiq.cloudfront.net/.../master.mpd"
                }
                value={form.liveUrl}
                onChange={(e) => setForm({ ...form, liveUrl: e.target.value })}
                className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-xs font-mono text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
              />
            </div>

            {/* 16:9 Lecture Thumbnail */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-zinc-300">Lecture Thumbnail (16:9)</label>
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8484f2] hover:underline cursor-pointer">
                  <ImagePlus className="h-3.5 w-3.5" />
                  Upload Thumbnail
                  <input type="file" accept="image/*" onChange={handleThumbnailUpload} className="hidden" />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                <div className="aspect-video w-full rounded-md bg-[#111216] border border-[#2a2d37] overflow-hidden flex items-center justify-center text-[11px] text-zinc-500">
                  {form.thumbnailUrl ? (
                    <img src={form.thumbnailUrl} alt="Lecture thumbnail" className="w-full h-full object-cover" />
                  ) : (
                    <span>16:9 Preview</span>
                  )}
                </div>
                <input
                  type="url"
                  placeholder="Or paste thumbnail image URL (https://...)"
                  value={form.thumbnailUrl.startsWith("data:") ? "" : form.thumbnailUrl}
                  onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
                  className="sm:col-span-2 w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="inline-flex items-center gap-1 text-xs font-medium text-zinc-300 mb-1">
                  Assign Teachers *
                </label>
                <select
                  value={form.facultyId}
                  onChange={(e) => handleFacultyChange(e.target.value)}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100"
                  required
                >
                  <option value="">Assign Teachers</option>
                  {faculty.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.user.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Start Time *</label>
                <input
                  type="time"
                  value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">End Time *</label>
                <input
                  type="time"
                  value={form.endTime}
                  onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100"
                  required
                />
              </div>
            </div>

            {mode === "edit" && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Actual Start Time (if different)</label>
                  <input
                    type="time"
                    value={form.actualStartTime}
                    onChange={(e) => setForm({ ...form, actualStartTime: e.target.value })}
                    className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-xs text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Actual End Time (if different)</label>
                  <input
                    type="time"
                    value={form.actualEndTime}
                    onChange={(e) => setForm({ ...form, actualEndTime: e.target.value })}
                    className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-xs text-zinc-100"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Board Type + Chat & Doubt */}
          <div className="border-t border-[#2a2d37] pt-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-2">Board Type</label>
              <div className="flex items-center gap-5">
                {BOARD_TYPES.map((bt) => (
                  <label key={bt} className="inline-flex items-center gap-2 text-xs text-zinc-200 cursor-pointer">
                    <input
                      type="radio"
                      name="boardType"
                      value={bt}
                      checked={form.boardType === bt}
                      onChange={() => setForm({ ...form, boardType: bt })}
                      className="accent-[#5b5bd6] h-4 w-4"
                    />
                    <span>{bt}</span>
                    {bt === "Note 3" && (
                      <span className="text-[11px] text-zinc-400">(Note Automation)</span>
                    )}
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 text-xs font-medium text-zinc-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.enableChat}
                  onChange={(e) => setForm({ ...form, enableChat: e.target.checked })}
                  className="h-4 w-4 accent-[#5b5bd6]"
                />
                Enable Chat
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-zinc-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.enableDoubt}
                  onChange={(e) => setForm({ ...form, enableDoubt: e.target.checked })}
                  className="h-4 w-4 accent-[#5b5bd6]"
                />
                Enable Doubt
              </label>
            </div>
          </div>

          {/* Study Material — DPP, Notes, Test */}
          <div className="border-t border-[#2a2d37] pt-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">Study Material</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">

              {/* DPP */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-zinc-300">
                    DPP {form.dppUrl && <span className="text-[11px] text-emerald-400 font-normal">(Attached)</span>}
                  </label>
                  <label className="inline-flex items-center gap-1 text-[11px] text-[#8484f2] hover:underline cursor-pointer">
                    <FileUp className="h-3 w-3" />
                    Upload PDF
                    <input type="file" accept=".pdf,application/pdf" onChange={(e) => handleFileAttach("dpp", e)} className="hidden" />
                  </label>
                </div>
                <input
                  type="text"
                  placeholder="DPP Title (e.g. DPP-01)"
                  value={form.dppTitle}
                  onChange={(e) => setForm({ ...form, dppTitle: e.target.value })}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-1.5 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                />
                <input
                  type="url"
                  placeholder="DPP PDF URL"
                  value={form.dppUrl.startsWith("data:") ? "" : form.dppUrl}
                  onChange={(e) => setForm({ ...form, dppUrl: e.target.value })}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-1.5 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                />
              </div>

              {/* Notes */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-zinc-300">
                    Notes {form.notesUrl && <span className="text-[11px] text-emerald-400 font-normal">(Attached)</span>}
                  </label>
                  <div className="flex items-center gap-2">
                    {form.boardType === "Note 3" && (
                      <span className="text-[11px] font-medium text-blue-400">Auto</span>
                    )}
                    <label className="inline-flex items-center gap-1 text-[11px] text-[#8484f2] hover:underline cursor-pointer">
                      <FileUp className="h-3 w-3" />
                      Upload PDF
                      <input type="file" accept=".pdf,application/pdf" onChange={(e) => handleFileAttach("notes", e)} className="hidden" />
                    </label>
                  </div>
                </div>
                {form.boardType === "Note 3" && (
                  <div className="rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-1.5 text-[11px] text-zinc-400">
                    Note 3 auto-generates lecture notes.
                  </div>
                )}
                <input
                  type="text"
                  placeholder="Notes Title (optional)"
                  value={form.notesTitle}
                  onChange={(e) => setForm({ ...form, notesTitle: e.target.value })}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-1.5 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                />
                <input
                  type="url"
                  placeholder="Notes PDF URL (optional)"
                  value={form.notesUrl.startsWith("data:") ? "" : form.notesUrl}
                  onChange={(e) => setForm({ ...form, notesUrl: e.target.value })}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-1.5 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                />
              </div>

              {/* Test */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-zinc-300">
                    Test / Quiz {form.testUrl && <span className="text-[11px] text-emerald-400 font-normal">(Attached)</span>}
                  </label>
                  <label className="inline-flex items-center gap-1 text-[11px] text-[#8484f2] hover:underline cursor-pointer">
                    <FileUp className="h-3 w-3" />
                    Upload PDF
                    <input type="file" accept=".pdf,application/pdf" onChange={(e) => handleFileAttach("test", e)} className="hidden" />
                  </label>
                </div>
                <input
                  type="text"
                  placeholder="Test Title (e.g. Weekly Test-01)"
                  value={form.testTitle}
                  onChange={(e) => setForm({ ...form, testTitle: e.target.value })}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-1.5 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                />
                <input
                  type="url"
                  placeholder="Test / Quiz URL or PDF URL"
                  value={form.testUrl.startsWith("data:") ? "" : form.testUrl}
                  onChange={(e) => setForm({ ...form, testUrl: e.target.value })}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-1.5 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                />
              </div>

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
              {saving ? "Saving..." : mode === "edit" ? "Save Schedule" : "Add Schedule"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
