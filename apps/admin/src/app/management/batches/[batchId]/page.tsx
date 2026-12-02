"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  Copy,
  Edit3,
  MessageCircle,
  MessageSquare,
  MonitorPlay,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { ToastNotice } from "@/components/common/ToastNotice";
import {
  BatchFacultyProfile,
  BatchFormModal,
  BatchFormValues,
  SubjectOption,
  SubjectTeacherAssignment,
} from "@/components/BatchFormModal";
import { ScheduleControlModals } from "@/components/ScheduleControlModals";
import { ScheduleFormModal, ScheduleFormValues } from "@/components/ScheduleFormModal";
import { apiFetch } from "@/lib/api";

interface BatchItem {
  id: string;
  categoryId?: string;
  name: string;
  code: string;
  fee: string;
  discount?: string;
  visibility?: string;
  thumbnailUrl?: string;
  startDate?: string;
  endDate?: string;
  description?: string;
  subjectTeachers?: SubjectTeacherAssignment[];
  facultyProfiles?: BatchFacultyProfile[];
  highlights?: string[];
  category: { name: string };
  course: { title: string };
  _count: { enrollments: number; schedules: number };
}

interface ScheduleItem {
  id: string;
  batchId?: string;
  scheduleCode: string;
  topic: string;
  date: string;
  startTime: string;
  endTime: string;
  actualStartTime?: string;
  actualEndTime?: string;
  status: string;
  livePlatform?: string;
  liveUrl?: string;
  thumbnailUrl?: string;
  boardType?: "Note 3" | "JK Whiteboard";
  enableChat?: boolean;
  enableDoubt?: boolean;
  dppTitle?: string;
  dppUrl?: string;
  notesTitle?: string;
  notesUrl?: string;
  testTitle?: string;
  testUrl?: string;
  batch: { id?: string; name: string };
  subject: { name: string };
  faculty: { user: { name: string } };
  studio: { name: string };
  classSession: { id: string; liveStatus: string } | null;
}

interface FacultyItem {
  id: string;
  subjects?: { id?: string; name: string }[];
  user: { name: string; mobile: string };
  batchSubjects: { batch: { name: string }; subject: { name: string } }[];
}

interface StudentItem {
  id: string;
  rollNumber: string | null;
  user: { userCode: string; name: string; mobile: string };
  enrollments: { batch: { name: string; code: string } }[];
}

interface MaterialItem {
  id: string;
  title: string;
  fileType: string;
  fileUrl: string;
  batch: { name: string };
}

function getSurroundingFourMonths() {
  const base = new Date();
  base.setDate(1);
  return [-1, 0, 1, 2].map((offset) => {
    const d = new Date(base.getFullYear(), base.getMonth() + offset, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    return { key, label, year: d.getFullYear(), monthIndex: d.getMonth() };
  });
}

function getDaysInMonth(year: number, monthIndex: number) {
  const total = new Date(year, monthIndex + 1, 0).getDate();
  const days: { dateStr: string; dayNum: string; weekday: string }[] = [];
  for (let day = 1; day <= total; day++) {
    const d = new Date(year, monthIndex, day);
    const dateStr = `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    days.push({
      dateStr,
      dayNum: String(day).padStart(2, "0"),
      weekday: d.toLocaleDateString("en-US", { weekday: "short" }),
    });
  }
  return days;
}

export default function BatchDetailPage() {
  const params = useParams<{ batchId: string }>();
  const batchId = params.batchId;

  const monthOptions = useMemo(() => getSurroundingFourMonths(), []);
  const currentMonthKey = monthOptions[1].key;

  const [tab, setTab] = useState<"overview" | "schedules">("overview");
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthKey);
  const [selectedDate, setSelectedDate] = useState<string>("");

  const [batch, setBatch] = useState<BatchItem | null>(null);
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [faculty, setFaculty] = useState<FacultyItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [studios, setStudios] = useState<{ id: string; name: string }[]>([]);
  const [notice, setNotice] = useState("");

  const [modal, setModal] = useState<"schedule" | "edit-schedule" | "edit" | "enroll" | null>(null);
  const [editingSchedule, setEditingSchedule] = useState<ScheduleItem | null>(null);
  const [scheduleControl, setScheduleControl] = useState<{
    mode: "chat" | "comments" | "preview";
    schedule: ScheduleItem;
  } | null>(null);
  const [enrollStudentId, setEnrollStudentId] = useState("");

  const load = useCallback(async () => {
    const [batches, allSchedules, subs, facs, studs, mats, stds] = await Promise.all([
      apiFetch<BatchItem[]>("/api/management/batches"),
      apiFetch<ScheduleItem[]>("/api/schedules"),
      apiFetch<SubjectOption[]>("/api/management/subjects"),
      apiFetch<FacultyItem[]>("/api/management/faculty"),
      apiFetch<StudentItem[]>("/api/management/students"),
      apiFetch<MaterialItem[]>("/api/management/study-materials"),
      apiFetch<{ id: string; name: string }[]>("/api/schedules/studios"),
    ]);

    const found = batches.find((b) => b.id === batchId) || null;
    setBatch(found);
    setSchedules(
      allSchedules.filter(
        (s) => s.batchId === batchId || s.batch.id === batchId || (found && s.batch.name === found.name)
      )
    );
    setSubjects(subs);
    setFaculty(facs);
    setStudents(studs);
    setMaterials(found ? mats.filter((m) => m.batch.name === found.name) : []);
    setStudios(stds);
  }, [batchId]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const qTab = new URLSearchParams(window.location.search).get("tab");
      if (qTab === "schedules") setTab("schedules");
    }
    load();
  }, [load]);

  const activeMonthObj = useMemo(
    () => monthOptions.find((m) => m.key === selectedMonth) || monthOptions[1],
    [monthOptions, selectedMonth]
  );

  const monthDays = useMemo(
    () => getDaysInMonth(activeMonthObj.year, activeMonthObj.monthIndex),
    [activeMonthObj]
  );

  const scheduledDateSet = useMemo(() => new Set(schedules.map((s) => s.date)), [schedules]);

  const visibleSchedules = useMemo(() => {
    return schedules.filter((s) => {
      if (selectedDate) return s.date === selectedDate;
      return s.date.startsWith(selectedMonth);
    });
  }, [schedules, selectedMonth, selectedDate]);

  const handleEditBatch = async (values: BatchFormValues) => {
    await apiFetch(`/api/management/batches/${batchId}`, {
      method: "PATCH",
      body: JSON.stringify({
        ...values,
        fee: Number(values.fee),
        discount: Number(values.discount),
      }),
    });
    setModal(null);
    setNotice("Batch updated.");
    await load();
  };

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/api/management/enrollments", {
      method: "POST",
      body: JSON.stringify({ studentId: enrollStudentId, batchId }),
    });
    setEnrollStudentId("");
    setModal(null);
    setNotice("Student enrolled.");
    load();
  };

  const handleCreateSchedule = async (values: ScheduleFormValues) => {
    await apiFetch("/api/schedules", {
      method: "POST",
      body: JSON.stringify({ ...values, batchId }),
    });
    setModal(null);
    setNotice("Class scheduled.");
    if (values.date) {
      setSelectedMonth(values.date.slice(0, 7));
      setSelectedDate(values.date);
    }
    await load();
  };

  const handleUpdateSchedule = async (values: ScheduleFormValues) => {
    if (!editingSchedule) return;
    await apiFetch(`/api/schedules/${editingSchedule.id}`, {
      method: "PATCH",
      body: JSON.stringify(values),
    });
    setEditingSchedule(null);
    setModal(null);
    setNotice("Schedule updated.");
    await load();
  };

  const handleDeleteSchedule = async (schedule: ScheduleItem) => {
    if (!window.confirm(`Delete schedule "${schedule.topic}"?`)) return;
    await apiFetch(`/api/schedules/${schedule.id}`, { method: "DELETE" });
    setNotice(`Deleted schedule "${schedule.topic}".`);
    await load();
  };

  const enrolledStudents = batch
    ? students.filter((st) => st.enrollments.some((en) => en.batch.name === batch.name || en.batch.code === batch.code))
    : [];

  const price = Number(batch?.fee || 0);
  const discount = Number(batch?.discount || 0);
  const finalPrice = Math.round(price - (price * discount) / 100);

  return (
    <AdminShell
      title={batch ? batch.name : "Batch Details"}
      subtitle={batch ? `${batch.category.name} • ${batch.code}` : "Loading batch..."}
    >
      <div className="space-y-6 pb-20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={batch?.categoryId ? `/management/batches?categoryId=${batch.categoryId}` : "/management/batches"}
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Batches
          </Link>

          {batch && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  load();
                  setModal("edit");
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#2a2d37] bg-[#18191e] hover:bg-[#1f2128] px-3 py-1.5 text-xs font-medium text-zinc-300 cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit Batch
              </button>
              <button
                onClick={() => setModal("enroll")}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Enroll Student
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-b border-[#2a2d37]">
          <div className="flex gap-6">
            <button
              onClick={() => setTab("overview")}
              className={`pb-2.5 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                tab === "overview" ? "border-[#5b5bd6] text-zinc-100" : "border-transparent text-zinc-400 hover:text-zinc-100"
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setTab("schedules")}
              className={`pb-2.5 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                tab === "schedules"
                  ? "border-[#5b5bd6] text-zinc-100"
                  : "border-transparent text-zinc-400 hover:text-zinc-100"
              }`}
            >
              Schedules ({schedules.length})
            </button>
          </div>
        </div>

        <ToastNotice message={notice} onDismiss={() => setNotice("")} />

        {!batch ? (
          <div className="text-sm text-zinc-400">Batch not found or still loading...</div>
        ) : tab === "overview" ? (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-6 border-b border-[#2a2d37] items-start">
              <div className="lg:col-span-4 aspect-video w-full rounded-md bg-[#111216] border border-[#2a2d37] overflow-hidden flex items-center justify-center">
                {batch.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={batch.thumbnailUrl} alt={batch.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center px-4">
                    <div className="text-xs font-mono text-zinc-300">{batch.code}</div>
                    <div className="text-[11px] text-zinc-500 mt-1">16:9 Thumbnail</div>
                  </div>
                )}
              </div>

              <div className="lg:col-span-8 space-y-5">
                <div className="flex flex-wrap items-center gap-8 text-sm">
                  <div>
                    <div className="text-xs text-zinc-400">Batch Code</div>
                    <div className="font-mono font-semibold text-zinc-100 mt-0.5">{batch.code}</div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-400">Visibility</div>
                    <div className="font-medium text-zinc-100 mt-0.5">{batch.visibility || "PUBLIC"}</div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-400">Price</div>
                    <div className="font-semibold text-zinc-100 mt-0.5">
                      ₹{finalPrice}
                      {discount > 0 && <span className="ml-2 text-xs text-zinc-500 line-through">₹{price}</span>}
                      {discount > 0 && <span className="ml-1.5 text-xs text-emerald-400">({discount}% off)</span>}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-400">Duration</div>
                    <div className="font-medium text-zinc-100 mt-0.5">
                      {batch.startDate || "—"} {batch.endDate ? `→ ${batch.endDate}` : ""}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-400">Students</div>
                    <div className="font-semibold text-zinc-100 mt-0.5">{batch._count.enrollments}</div>
                  </div>
                </div>

                <div>
                  <div className="text-xs text-zinc-400 mb-1">Description</div>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    {batch.description || "No batch description added yet."}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Subjects & Teachers ({batch.subjectTeachers?.length || 0})
                  </h2>
                  <button
                    onClick={() => setModal("edit")}
                    className="text-xs text-[#8484f2] hover:underline cursor-pointer"
                  >
                    Manage
                  </button>
                </div>
                <div className="divide-y divide-[#2a2d37]">
                  {(batch.subjectTeachers || []).map((st) => (
                    <div key={`${st.subjectId}-${st.facultyId}`} className="py-2.5 flex items-center justify-between text-sm">
                      <span className="font-medium text-zinc-100">{st.subjectName}</span>
                      <span className="text-xs text-zinc-400">{st.facultyName}</span>
                    </div>
                  ))}
                  {(!batch.subjectTeachers || batch.subjectTeachers.length === 0) && (
                    <div className="py-4 text-xs text-zinc-500">No subjects assigned yet.</div>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Enrolled Students ({enrolledStudents.length})
                  </h2>
                  <button
                    onClick={() => setModal("enroll")}
                    className="text-xs text-[#8484f2] hover:underline cursor-pointer"
                  >
                    + Enroll
                  </button>
                </div>
                <div className="divide-y divide-[#2a2d37]">
                  {enrolledStudents.map((st) => (
                    <div key={st.id} className="py-2.5 flex items-center justify-between text-sm">
                      <div>
                        <div className="font-medium text-zinc-100">{st.user.name}</div>
                        <div className="text-xs text-zinc-400">{st.user.mobile}</div>
                      </div>
                      <span className="font-mono text-xs text-zinc-400">{st.rollNumber || st.user.userCode}</span>
                    </div>
                  ))}
                  {enrolledStudents.length === 0 && (
                    <div className="py-4 text-xs text-zinc-500">No students enrolled yet.</div>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Study Materials ({materials.length})
              </h2>
              <div className="divide-y divide-[#2a2d37]">
                {materials.map((m) => (
                  <div key={m.id} className="py-2.5 flex items-center justify-between text-sm">
                    <span className="text-zinc-100">{m.title}</span>
                    <a
                      href={m.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-[#8484f2] hover:underline"
                    >
                      Open {m.fileType} ↗
                    </a>
                  </div>
                ))}
                {materials.length === 0 && (
                  <div className="py-4 text-xs text-zinc-500">No study materials uploaded yet.</div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Month Dropdown (4 months around current) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <select
                  value={selectedMonth}
                  onChange={(e) => {
                    setSelectedMonth(e.target.value);
                    setSelectedDate("");
                  }}
                  aria-label="Select month"
                  className="rounded-md bg-[#18191e] border border-[#2a2d37] px-3 py-1.5 text-xs font-medium text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                >
                  {monthOptions.map((m) => (
                    <option key={m.key} value={m.key}>
                      {m.label}
                    </option>
                  ))}
                </select>
                {selectedDate && (
                  <button
                    type="button"
                    onClick={() => setSelectedDate("")}
                    className="text-xs text-[#8484f2] hover:underline cursor-pointer"
                  >
                    Show full month
                  </button>
                )}
              </div>
              <span className="text-xs text-zinc-400">{visibleSchedules.length} classes</span>
            </div>

            {/* Horizontal Scrollable Monthly Dates */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-3 border-b border-[#2a2d37]">
              <button
                type="button"
                onClick={() => setSelectedDate("")}
                className={`shrink-0 px-3 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  selectedDate === ""
                    ? "bg-[#5b5bd6] text-white"
                    : "text-zinc-400 hover:bg-[#1f2128]"
                }`}
              >
                All
              </button>
              {monthDays.map((d) => {
                const isSelected = selectedDate === d.dateStr;
                const hasClass = scheduledDateSet.has(d.dateStr);
                return (
                  <button
                    key={d.dateStr}
                    type="button"
                    onClick={() => setSelectedDate(isSelected ? "" : d.dateStr)}
                    className={`shrink-0 w-11 py-1.5 rounded-md flex flex-col items-center justify-center transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-[#5b5bd6] text-white font-semibold"
                        : "text-zinc-300 hover:bg-[#1f2128]"
                    }`}
                  >
                    <span className={`text-[10px] ${isSelected ? "text-zinc-400" : "text-zinc-500"}`}>
                      {d.weekday}
                    </span>
                    <span className="text-xs mt-0.5">{d.dayNum}</span>
                    <span
                      className={`h-1 w-1 rounded-full mt-1 ${
                        hasClass ? (isSelected ? "bg-white" : "bg-[#5b5bd6]") : "bg-transparent"
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Schedules List: Icons on LEFT, Time + Code Box on RIGHT END */}
            <div className="divide-y divide-[#2a2d37]">
              {visibleSchedules.map((s) => {
                const effStart = s.actualStartTime || s.startTime;
                const effEnd = s.actualEndTime || s.endTime;
                const hasDiff =
                  (s.actualStartTime && s.actualStartTime !== s.startTime) ||
                  (s.actualEndTime && s.actualEndTime !== s.endTime);

                return (
                  <div key={s.id} className="py-4 space-y-2.5">
                    {/* Row 1: Action Icons on LEFT */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          title="Copy Schedule ID"
                          onClick={() => {
                            navigator.clipboard?.writeText(s.id);
                            setNotice(`Copied Schedule ID: ${s.id}`);
                          }}
                          className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-[#1f2128] cursor-pointer"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          title="Edit schedule"
                          onClick={() => {
                            setEditingSchedule(s);
                            setModal("edit-schedule");
                          }}
                          className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-[#1f2128] cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          title="Preview live stream"
                          onClick={() => setScheduleControl({ mode: "preview", schedule: s })}
                          className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-[#1f2128] cursor-pointer"
                        >
                          <MonitorPlay className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          title="Chat control & moderation"
                          onClick={() => setScheduleControl({ mode: "chat", schedule: s })}
                          className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-[#1f2128] cursor-pointer"
                        >
                          <MessageSquare className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          title="Lecture comments"
                          onClick={() => setScheduleControl({ mode: "comments", schedule: s })}
                          className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-[#1f2128] cursor-pointer"
                        >
                          <MessageCircle className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          title="Delete schedule"
                          onClick={() => handleDeleteSchedule(s)}
                          className="p-1.5 rounded text-zinc-400 hover:text-red-400 hover:bg-red-500/15 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Row 2: Subject - Date  Topic : ... on LEFT + Clock & Time on RIGHT */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="text-sm text-zinc-200">
                        <span className="font-medium text-zinc-100">{s.subject.name}</span>
                        <span className="text-zinc-500 mx-1.5">-</span>
                        <span className="text-zinc-400">
                          {new Date(s.date + "T00:00:00").toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                        <span className="text-zinc-400 ml-2">Topic :</span>{" "}
                        <span className="font-semibold text-zinc-100">{s.topic}</span>
                        <span className="text-xs text-zinc-400 ml-2">
                          ({s.faculty.user.name} • {s.livePlatform || "AWS"})
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 font-mono text-xs shrink-0">
                        <Clock className="h-3.5 w-3.5 text-zinc-500" />
                        <div className="text-right">
                          <span className={hasDiff ? "text-emerald-400 font-semibold" : "text-zinc-300 font-medium"}>
                            {effStart} - {effEnd}
                          </span>
                          {hasDiff && (
                            <div className="text-[10px] text-zinc-500">
                              Scheduled: {s.startTime} - {s.endTime}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Row 3: Status & Board Type on LEFT + 4-Digit Code Boxes on RIGHT END */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium">
                        <span
                          className={`px-2.5 py-0.5 rounded-full ${
                            s.status === "LIVE"
                              ? "bg-emerald-600 text-white"
                              : s.status === "COMPLETED"
                              ? "bg-emerald-700 text-white"
                              : "bg-[#252731] text-zinc-300"
                          }`}
                        >
                          {s.status}
                        </span>
                        <span
                          title={
                            s.boardType === "JK Whiteboard"
                              ? "JK Whiteboard"
                              : "Note 3 — Note Automation enabled (auto-generated lecture notes)"
                          }
                          className="px-2.5 py-0.5 rounded-full bg-blue-600 text-white"
                        >
                          {s.boardType || "Note 3"}
                        </span>
                      </div>

                      {s.status !== "COMPLETED" && s.status !== "ENDED" && (
                        <button
                          type="button"
                          title="Click to copy 4-digit TeacherX WebSocket code"
                          onClick={() => {
                            navigator.clipboard?.writeText(s.scheduleCode);
                            setNotice(`Copied TeacherX code ${s.scheduleCode}`);
                          }}
                          className="inline-flex items-center gap-1 cursor-pointer"
                        >
                          {String(s.scheduleCode)
                            .replace(/[^0-9A-Za-z]/g, "")
                            .padStart(4, "0")
                            .slice(0, 4)
                            .split("")
                            .map((digit, i) => (
                              <span
                                key={i}
                                className="w-7 h-7 rounded border border-[#2a2d37] bg-[#111216] flex items-center justify-center font-mono text-xs font-semibold text-zinc-100"
                              >
                                {digit}
                              </span>
                            ))}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {visibleSchedules.length === 0 && (
                <div className="py-12 text-center text-xs text-zinc-500">
                  No schedules found for this selection. Use the + button at bottom-right to add one.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Floating Bottom-Right + Button on Schedules Tab */}
      {tab === "schedules" && batch && (
        <button
          type="button"
          onClick={() => setModal("schedule")}
          title="Add Schedule"
          aria-label="Add Schedule"
          className="fixed bottom-6 right-6 z-40 h-12 w-12 rounded-full bg-[#5b5bd6] hover:bg-[#6e6ee0] shadow-lg flex items-center justify-center text-white transition-transform hover:scale-105 cursor-pointer"
        >
          <Plus className="h-5 w-5" />
        </button>
      )}

      {modal === "edit" && batch && (
        <BatchFormModal
          mode="edit"
          subjects={subjects}
          faculty={faculty}
          initialValues={{
            categoryId: batch.categoryId || "",
            name: batch.name,
            code: batch.code,
            fee: batch.fee,
            discount: batch.discount || "0",
            visibility: batch.visibility || "PUBLIC",
            thumbnailUrl: batch.thumbnailUrl || "",
            startDate: batch.startDate || "",
            endDate: batch.endDate || "",
            description: batch.description || "",
            subjectTeachers: batch.subjectTeachers || [],
            facultyProfiles: batch.facultyProfiles || [],
            highlights: batch.highlights || [],
          }}
          onClose={() => setModal(null)}
          onSubmit={handleEditBatch}
        />
      )}

      {modal === "enroll" && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-lg bg-[#18191e] border border-[#2a2d37] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#2a2d37]">
              <h2 className="text-base font-semibold text-zinc-100">Enroll Student in {batch?.name}</h2>
              <button onClick={() => setModal(null)} className="text-zinc-500 hover:text-zinc-300">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleEnroll} className="space-y-3">
              <select
                value={enrollStudentId}
                onChange={(e) => setEnrollStudentId(e.target.value)}
                className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                required
              >
                <option value="">Select Student</option>
                {students.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.user.name} ({st.user.mobile})
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="w-full rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] text-white py-2 text-sm font-medium cursor-pointer"
              >
                Enroll Student
              </button>
            </form>
          </div>
        </div>
      )}

      {modal === "schedule" && batch && (
        <ScheduleFormModal
          mode="create"
          batchName={batch.name}
          initialDate={selectedDate || `${selectedMonth}-01`}
          subjectTeachers={batch.subjectTeachers}
          subjects={subjects}
          faculty={faculty}
          studios={studios}
          onClose={() => setModal(null)}
          onSubmit={handleCreateSchedule}
        />
      )}

      {modal === "edit-schedule" && batch && editingSchedule && (
        <ScheduleFormModal
          mode="edit"
          batchName={batch.name}
          initialDate={editingSchedule.date}
          initialValues={{
            topic: editingSchedule.topic,
            subjectId: subjects.find((sub) => sub.name === editingSchedule.subject.name)?.id,
            facultyId: faculty.find((f) => f.user.name === editingSchedule.faculty.user.name)?.id,
            studioId: studios.find((st) => st.name === editingSchedule.studio.name)?.id,
            date: editingSchedule.date,
            startTime: editingSchedule.startTime,
            endTime: editingSchedule.endTime,
            actualStartTime: editingSchedule.actualStartTime || "",
            actualEndTime: editingSchedule.actualEndTime || "",
            livePlatform: (editingSchedule.livePlatform as ScheduleFormValues["livePlatform"]) || "Secure Video",
            liveUrl: editingSchedule.liveUrl || "",
            thumbnailUrl: editingSchedule.thumbnailUrl || "",
            boardType: editingSchedule.boardType || "Note 3",
            enableChat: editingSchedule.enableChat !== false,
            enableDoubt: editingSchedule.enableDoubt !== false,
            dppTitle: editingSchedule.dppTitle || "",
            dppUrl: editingSchedule.dppUrl || "",
            notesTitle: editingSchedule.notesTitle || "",
            notesUrl: editingSchedule.notesUrl || "",
            testTitle: editingSchedule.testTitle || "",
            testUrl: editingSchedule.testUrl || "",
          }}
          subjectTeachers={batch.subjectTeachers}
          subjects={subjects}
          faculty={faculty}
          studios={studios}
          onClose={() => {
            setEditingSchedule(null);
            setModal(null);
          }}
          onSubmit={handleUpdateSchedule}
        />
      )}

      {scheduleControl && (
        <ScheduleControlModals
          mode={scheduleControl.mode}
          schedule={scheduleControl.schedule}
          onClose={() => setScheduleControl(null)}
          onScheduleUpdated={load}
        />
      )}
    </AdminShell>
  );
}
