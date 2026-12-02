"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Calendar, Eye, Plus, Search } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { AdminTable } from "@/components/common/AdminTable";
import { MoreActionsMenu } from "@/components/common/MoreActionsMenu";
import {
  BatchFormModal,
  BatchFormValues,
  FacultyOption,
  generateBatchCode,
  SubjectOption,
  SubjectTeacherAssignment,
} from "@/components/BatchFormModal";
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
  category: { id?: string; name: string };
  course: { title: string };
  _count: { enrollments: number; schedules: number };
}

export default function BatchesPage() {
  const router = useRouter();
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [faculty, setFaculty] = useState<FacultyOption[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [search, setSearch] = useState("");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const load = async () => {
    const [b, cat, subs, facs] = await Promise.all([
      apiFetch<BatchItem[]>("/api/management/batches"),
      apiFetch<{ id: string; name: string }[]>("/api/management/categories"),
      apiFetch<SubjectOption[]>("/api/management/subjects"),
      apiFetch<FacultyOption[]>("/api/management/faculty"),
    ]);
    setBatches(b);
    setCategories(cat);
    setSubjects(subs);
    setFaculty(facs);
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const catId = new URLSearchParams(window.location.search).get("categoryId");
      if (catId) setSelectedCategory(catId);
    }
    load();
  }, []);

  const activeCategory = useMemo(() => {
    if (!selectedCategory) return null;
    return categories.find((c) => c.id === selectedCategory) || null;
  }, [selectedCategory, categories]);

  const filteredBatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return batches.filter((b) => {
      if (activeCategory) {
        const matchesCat =
          b.categoryId === activeCategory.id ||
          b.category.id === activeCategory.id ||
          b.category.name === activeCategory.name;
        if (!matchesCat) return false;
      }
      if (!q) return true;
      return b.name.toLowerCase().includes(q) || b.code.toLowerCase().includes(q);
    });
  }, [batches, search, activeCategory]);

  const handleCreateBatch = async (values: BatchFormValues) => {
    const targetCategoryId = activeCategory?.id || values.categoryId || selectedCategory || categories[0]?.id || "";
    await apiFetch("/api/management/batches", {
      method: "POST",
      body: JSON.stringify({
        ...values,
        categoryId: targetCategoryId,
        fee: Number(values.fee),
        discount: Number(values.discount),
      }),
    });
    setShowCreateModal(false);
    await load();
  };

  return (
    <AdminShell
      title={activeCategory ? `${activeCategory.name} — Batches` : "Batches"}
      subtitle={activeCategory ? `Batches inside ${activeCategory.name}` : "Manage batches"}
    >
      <div className="space-y-4 pb-28" onClick={() => openMenuId && setOpenMenuId(null)}>
        <div>
          <Link
            href="/management/batch-categories"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Categories
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#2a2d37]">
          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search batches..."
              className="w-full rounded-md bg-[#18191e] border border-[#2a2d37] pl-9 pr-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#5b5bd6] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              load();
              setShowCreateModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] px-3 py-1.5 text-xs font-medium text-white transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New Batch
          </button>
        </div>

        <div>
          <AdminTable>
            <thead className="border-b border-[#2a2d37] text-[11px] uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="py-2.5 pr-4">Batch</th>
                <th className="py-2.5 px-4">Code</th>
                <th className="py-2.5 px-4">Price</th>
                <th className="py-2.5 px-4">Visibility</th>
                <th className="py-2.5 px-4">Students</th>
                <th className="py-2.5 px-4">Schedules</th>
                <th className="py-2.5 pl-4 text-right w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2a2d37]">
              {filteredBatches.map((b) => {
                const price = Number(b.fee) || 0;
                const disc = Number(b.discount) || 0;
                const finalPrice = Math.round(price - (price * disc) / 100);
                return (
                  <tr key={b.id} className="hover:bg-[#1f2128] transition-colors">
                    <td className="py-3 pr-4 font-medium text-zinc-100">{b.name}</td>
                    <td className="py-3 px-4 font-mono text-xs text-zinc-400">{b.code}</td>
                    <td className="py-3 px-4 text-xs">
                      <span className="font-semibold text-zinc-100">₹{finalPrice}</span>
                      {disc > 0 && <span className="ml-1.5 text-zinc-500 line-through">₹{price}</span>}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <span className={b.visibility === "DRAFT" ? "text-zinc-500" : "text-emerald-400 font-medium"}>
                        {b.visibility || "PUBLIC"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-zinc-300">{b._count.enrollments}</td>
                    <td className="py-3 px-4 text-xs text-zinc-400">{b._count.schedules} classes</td>
                    <td className="py-3 pl-4 text-right">
                      <MoreActionsMenu
                        isOpen={openMenuId === b.id}
                        onToggle={() => setOpenMenuId(openMenuId === b.id ? null : b.id)}
                        onClose={() => setOpenMenuId(null)}
                        ariaLabel={`Actions for ${b.name}`}
                        widthClass="w-40"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            router.push(`/management/batches/${b.id}?tab=overview`);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs font-medium text-zinc-200 hover:bg-[#1f2128] cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5 text-zinc-400" />
                          Overview
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            router.push(`/management/batches/${b.id}?tab=schedules`);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs font-medium text-zinc-200 hover:bg-[#1f2128] cursor-pointer"
                        >
                          <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                          Schedules
                        </button>
                      </MoreActionsMenu>
                    </td>
                  </tr>
                );
              })}
              {filteredBatches.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-zinc-500">
                    No batches in this category yet. Click &ldquo;New Batch&rdquo; to create one.
                  </td>
                </tr>
              )}
            </tbody>
          </AdminTable>
        </div>
      </div>

      {showCreateModal && (
        <BatchFormModal
          mode="create"
          showCategorySelect={!activeCategory}
          categories={categories}
          subjects={subjects}
          faculty={faculty}
          initialValues={{
            categoryId: activeCategory?.id || selectedCategory || categories[0]?.id || "",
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
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreateBatch}
        />
      )}
    </AdminShell>
  );
}
