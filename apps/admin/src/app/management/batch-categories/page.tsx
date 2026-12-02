"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Edit3, Eye, EyeOff, FolderOpen, Plus, Trash2, X } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { MoreActionsMenu } from "@/components/common/MoreActionsMenu";
import {
  BatchFormModal,
  BatchFormValues,
  FacultyOption,
  generateBatchCode,
  SubjectOption,
} from "@/components/BatchFormModal";
import { apiFetch } from "@/lib/api";

interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  group?: "SCHOOL" | "COMPETITIVE";
  sortOrder: number;
  isActive: boolean;
  _count: { courses: number; batches: number };
}

function inferCategoryGroup(cat: { name: string; slug: string; group?: "SCHOOL" | "COMPETITIVE" }): "SCHOOL" | "COMPETITIVE" {
  if (cat.group === "SCHOOL" || cat.group === "COMPETITIVE") return cat.group;
  return /(neet|jee|iit|cuet|nda|olympiad|competitive|entrance)/i.test(`${cat.name} ${cat.slug}`)
    ? "COMPETITIVE"
    : "SCHOOL";
}

export default function BatchCategoriesPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [faculty, setFaculty] = useState<FacultyOption[]>([]);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [modal, setModal] = useState<"create-cat" | "edit-cat" | "batch" | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [targetCategoryId, setTargetCategoryId] = useState<string>("");

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState("1");
  const [group, setGroup] = useState<"SCHOOL" | "COMPETITIVE">("SCHOOL");
  const [isActive, setIsActive] = useState(true);

  const load = async () => {
    const [cats, subs, facs] = await Promise.all([
      apiFetch<Category[]>("/api/management/categories"),
      apiFetch<SubjectOption[]>("/api/management/subjects"),
      apiFetch<FacultyOption[]>("/api/management/faculty"),
    ]);
    setCategories(cats);
    setSubjects(subs);
    setFaculty(facs);
  };

  useEffect(() => {
    load();
  }, []);

  const openCreateCategory = () => {
    setEditingId(null);
    setName("");
    setSlug("");
    setDescription("");
    setSortOrder(String(categories.length + 1));
    setGroup("SCHOOL");
    setIsActive(true);
    setModal("create-cat");
  };

  const openEditCategory = (cat: Category) => {
    setOpenMenuId(null);
    setEditingId(cat.id);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description || "");
    setSortOrder(String(cat.sortOrder ?? 1));
    setGroup(inferCategoryGroup(cat));
    setIsActive(cat.isActive);
    setModal("edit-cat");
  };

  const openAddBatchForCategory = (categoryId: string) => {
    setOpenMenuId(null);
    setTargetCategoryId(categoryId);
    load();
    setModal("batch");
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const orderNum = Math.max(1, Number(sortOrder) || 1);
    if (modal === "edit-cat" && editingId) {
      await apiFetch(`/api/management/categories/${editingId}`, {
        method: "PATCH",
        body: JSON.stringify({ name, slug, description, group, sortOrder: orderNum, isActive }),
      });
    } else {
      await apiFetch("/api/management/categories", {
        method: "POST",
        body: JSON.stringify({ name, slug, description, group, sortOrder: orderNum, isActive }),
      });
    }
    setModal(null);
    load();
  };

  const handleToggleGoalVisibility = async (cat: Category) => {
    setOpenMenuId(null);
    await apiFetch(`/api/management/categories/${cat.id}`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: !cat.isActive }),
    });
    load();
  };

  const handleDeleteCategory = async (cat: Category) => {
    setOpenMenuId(null);
    await apiFetch(`/api/management/categories/${cat.id}`, { method: "DELETE" });
    load();
  };

  const handleCreateBatch = async (values: BatchFormValues) => {
    await apiFetch("/api/management/batches", {
      method: "POST",
      body: JSON.stringify({
        ...values,
        fee: Number(values.fee),
        discount: Number(values.discount),
      }),
    });
    setModal(null);
    router.push(`/management/batches?categoryId=${values.categoryId}`);
  };

  return (
    <AdminShell
      title="Batch Categories & Goals"
      subtitle="Control the Goals / Categories shown on the Student 'Select Your Goal' screen"
    >
      <div className="space-y-4 pb-28" onClick={() => openMenuId && setOpenMenuId(null)}>
        <div className="flex items-center justify-between pb-3 border-b border-[#2a2d37]">
          <div className="text-xs text-zinc-400">
            <span className="font-semibold text-zinc-100">{categories.length}</span> goals/categories
          </div>
          <button
            onClick={openCreateCategory}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Goal / Category
          </button>
        </div>

        <div className="divide-y divide-[#2a2d37]">
          {categories.map((cat) => (
            <div key={cat.id} className="py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0 flex items-start gap-3">
                <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded bg-[#1f2128] border border-[#2a2d37] text-[11px] font-mono text-zinc-300">
                  {cat.sortOrder}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-zinc-100">{cat.name}</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#5b5bd6]/15 text-[#a5a5ff] text-[10px] font-semibold">
                      {inferCategoryGroup(cat) === "COMPETITIVE" ? "Competitive Exams" : "School & Boards"}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        cat.isActive
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-zinc-700/60 text-zinc-400"
                      }`}
                    >
                      {cat.isActive ? "Visible in Student Goal" : "Hidden"}
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      {cat._count?.batches ?? 0} {(cat._count?.batches ?? 0) === 1 ? "Batch" : "Batches"}
                    </span>
                  </div>
                  {cat.description && (
                    <p className="text-xs text-zinc-400 mt-0.5 truncate">{cat.description}</p>
                  )}
                </div>
              </div>

              <MoreActionsMenu
                isOpen={openMenuId === cat.id}
                onToggle={() => setOpenMenuId(openMenuId === cat.id ? null : cat.id)}
                onClose={() => setOpenMenuId(null)}
                ariaLabel={`Actions for ${cat.name}`}
                widthClass="w-48"
              >
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenuId(null);
                    router.push(`/management/batches?categoryId=${cat.id}`);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs font-medium text-zinc-200 hover:bg-[#1f2128] cursor-pointer"
                >
                  <FolderOpen className="h-3.5 w-3.5 text-zinc-400" />
                  Open Batches List
                </button>
                <button
                  type="button"
                  onClick={() => openAddBatchForCategory(cat.id)}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs text-zinc-300 hover:bg-[#1f2128] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 text-zinc-400" />
                  Add Batch Here
                </button>
                <button
                  type="button"
                  onClick={() => openEditCategory(cat)}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs text-zinc-300 hover:bg-[#1f2128] cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5 text-zinc-400" />
                  Edit Goal / Category
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleGoalVisibility(cat)}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs text-zinc-300 hover:bg-[#1f2128] cursor-pointer"
                >
                  {cat.isActive ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5 text-zinc-400" />
                      Hide from Student Goal
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5 text-emerald-400" />
                      Show in Student Goal
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(cat)}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs text-red-400 hover:bg-red-500/15 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </MoreActionsMenu>
            </div>
          ))}
        </div>
      </div>

      {(modal === "create-cat" || modal === "edit-cat") && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-lg bg-[#18191e] border border-[#2a2d37] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#2a2d37]">
              <h2 className="text-base font-semibold text-zinc-100">
                {modal === "edit-cat" ? "Edit Goal / Category" : "Add Goal / Category"}
              </h2>
              <button onClick={() => setModal(null)} className="text-zinc-500 hover:text-zinc-300">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveCategory} className="space-y-3">
              <input
                type="text"
                placeholder="Goal / Category Name (e.g. Class 10th, NEET, IITJEE)"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (modal === "create-cat") {
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""));
                  }
                }}
                className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                required
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Slug (e.g. neet)"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="col-span-2 w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-xs font-mono text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  required
                />
                <input
                  type="number"
                  min={1}
                  placeholder="Order"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  title="Display Order on Student Select Your Goal screen"
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-xs font-mono text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  required
                />
              </div>
              <select
                value={group}
                onChange={(e) => setGroup(e.target.value as "SCHOOL" | "COMPETITIVE")}
                className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
              >
                <option value="SCHOOL">School &amp; Boards (Class 9th – 12th)</option>
                <option value="COMPETITIVE">Competitive Exams (NEET, IITJEE, etc.)</option>
              </select>
              <textarea
                placeholder="Short description shown on Student Goal card (optional)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                rows={3}
              />
              <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-[#2a2d37] bg-[#111216] accent-[#5b5bd6]"
                />
                Show on Student &quot;Select Your Goal&quot; screen
              </label>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="px-4 py-2 rounded-md border border-[#2a2d37] text-xs font-medium text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] text-xs font-medium text-white cursor-pointer"
                >
                  {modal === "edit-cat" ? "Save Changes" : "Create Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal === "batch" && (
        <BatchFormModal
          mode="create"
          showCategorySelect
          categories={categories}
          subjects={subjects}
          faculty={faculty}
          initialValues={{
            categoryId: targetCategoryId,
            name: "",
            code: generateBatchCode(""),
            fee: "4999",
            discount: "0",
            visibility: "PUBLIC",
            thumbnailUrl: "",
            startDate: new Date().toISOString().slice(0, 10),
            endDate: "",
            description: "",
            subjectTeachers: [],
          }}
          onClose={() => setModal(null)}
          onSubmit={handleCreateBatch}
        />
      )}
    </AdminShell>
  );
}
