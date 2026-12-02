"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  MoreVertical,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { ToastNotice } from "@/components/common/ToastNotice";
import { apiFetch } from "@/lib/api";

interface BannerItem {
  id: string;
  title: string;
  imageUrl: string;
  targetUrl: string;
  platform: "ALL" | "WEB" | "APP";
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
}

export default function BannersPage() {
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [previewIdx, setPreviewIdx] = useState(0);
  const [showPreview, setShowPreview] = useState(true);

  const [modal, setModal] = useState<"create" | "edit" | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "",
    imageUrl: "",
    targetUrl: "",
    platform: "ALL" as "ALL" | "WEB" | "APP",
    isActive: true,
  });

  const load = useCallback(async () => {
    const data = await apiFetch<BannerItem[]>("/api/banners");
    setBanners(data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const activeBanners = useMemo(() => banners.filter((b) => b.isActive && b.imageUrl), [banners]);

  useEffect(() => {
    if (activeBanners.length <= 1) return;
    const timer = setInterval(() => {
      setPreviewIdx((prev) => (prev + 1) % activeBanners.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [activeBanners.length]);

  const safeIdx = activeBanners.length > 0 ? previewIdx % activeBanners.length : 0;

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 1440 / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        const dataUrl = ctx
          ? (ctx.drawImage(img, 0, 0, canvas.width, canvas.height), canvas.toDataURL("image/jpeg", 0.82))
          : String(reader.result);
        setForm((prev) => ({
          ...prev,
          imageUrl: dataUrl,
          title: prev.title || file.name.replace(/\.[^/.]+$/, ""),
        }));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      title: "",
      imageUrl: "",
      targetUrl: "",
      platform: "ALL",
      isActive: true,
    });
    setModal("create");
  };

  const openEditModal = (b: BannerItem) => {
    setOpenMenuId(null);
    setEditingId(b.id);
    setForm({
      title: b.title,
      imageUrl: b.imageUrl,
      targetUrl: b.targetUrl,
      platform: b.platform,
      isActive: b.isActive,
    });
    setModal("edit");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.imageUrl) {
      setNotice("Please upload a banner image or paste an image URL.");
      return;
    }
    if (modal === "edit" && editingId) {
      await apiFetch(`/api/banners/${editingId}`, {
        method: "PATCH",
        body: JSON.stringify(form),
      });
      setNotice(`Updated banner "${form.title}".`);
    } else {
      await apiFetch("/api/banners", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setNotice(`Added banner "${form.title}".`);
    }
    setModal(null);
    setEditingId(null);
    await load();
  };

  const handleToggleActive = async (b: BannerItem) => {
    setOpenMenuId(null);
    await apiFetch(`/api/banners/${b.id}`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: !b.isActive }),
    });
    setNotice(b.isActive ? `Hidden "${b.title}" from carousel.` : `Published "${b.title}" to carousel.`);
    await load();
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    setOpenMenuId(null);
    const swapIdx = index + direction;
    if (swapIdx < 0 || swapIdx >= banners.length) return;
    const current = banners[index];
    const target = banners[swapIdx];
    await Promise.all([
      apiFetch(`/api/banners/${current.id}`, {
        method: "PATCH",
        body: JSON.stringify({ sortOrder: target.sortOrder }),
      }),
      apiFetch(`/api/banners/${target.id}`, {
        method: "PATCH",
        body: JSON.stringify({ sortOrder: current.sortOrder }),
      }),
    ]);
    await load();
  };

  const handleDelete = async (b: BannerItem) => {
    setOpenMenuId(null);
    if (!window.confirm(`Delete banner "${b.title}"?`)) return;
    await apiFetch(`/api/banners/${b.id}`, { method: "DELETE" });
    setNotice(`Deleted banner "${b.title}".`);
    await load();
  };

  return (
    <AdminShell
      title="Banners & Carousel"
      subtitle="Upload slider images shown after navbar on Student App & Web"
    >
      <div className="space-y-5 pb-32" onClick={() => openMenuId && setOpenMenuId(null)}>
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#2a2d37]">
          <div className="flex items-center gap-3">
            <span className="text-xs text-zinc-400">
              <span className="font-semibold text-zinc-100">{activeBanners.length}</span> active slides
            </span>
            <button
              type="button"
              onClick={() => setShowPreview((p) => !p)}
              className="text-xs text-[#8484f2] hover:underline cursor-pointer"
            >
              {showPreview ? "Hide Carousel Preview" : "Show Carousel Preview"}
            </button>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Banner
          </button>
        </div>

        {/* Live Carousel Preview (as seen after Navbar on Student Web & App) */}
        {showPreview && activeBanners.length > 0 && (
          <div className="relative rounded-lg overflow-hidden border border-[#2a2d37] bg-[#18191e]">
            <div className="h-32 sm:h-40 md:h-44 w-full overflow-hidden">
              <img
                src={activeBanners[safeIdx].imageUrl}
                alt={activeBanners[safeIdx].title}
                className="w-full h-full object-cover"
              />
            </div>

            {activeBanners.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setPreviewIdx((safeIdx - 1 + activeBanners.length) % activeBanners.length)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                  aria-label="Previous slide"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewIdx((safeIdx + 1) % activeBanners.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                  aria-label="Next slide"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
                  {activeBanners.map((b, i) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setPreviewIdx(i)}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        i === safeIdx ? "w-5 bg-white" : "w-1.5 bg-white/45"
                      }`}
                      aria-label={`Slide ${i + 1}`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Banners Table */}
        <div>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#2a2d37] text-[11px] uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="py-2.5 pr-4">Banner</th>
                <th className="py-2.5 px-4">Target Link</th>
                <th className="py-2.5 px-4">Platform</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 pl-4 text-right w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2a2d37]">
              {banners.map((b, idx) => (
                <tr key={b.id} className="hover:bg-[#1f2128] transition-colors">
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={b.imageUrl}
                        alt={b.title}
                        className="w-28 aspect-[16/6] rounded border border-[#2a2d37] object-cover bg-[#111216] shrink-0"
                      />
                      <span className="font-medium text-zinc-100 text-sm">{b.title}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs text-zinc-400">{b.targetUrl || "—"}</td>
                  <td className="py-3 px-4 text-xs text-zinc-300">
                    {b.platform === "ALL" ? "App & Web" : b.platform === "APP" ? "App" : "Web"}
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <span className={b.isActive ? "text-emerald-400 font-medium" : "text-zinc-500"}>
                      {b.isActive ? "Active" : "Hidden"}
                    </span>
                  </td>
                  <td className="py-3 pl-4 text-right">
                    <div className="relative inline-block text-left" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => setOpenMenuId(openMenuId === b.id ? null : b.id)}
                        aria-label={`Actions for ${b.title}`}
                        className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-[#1f2128] cursor-pointer"
                      >
                        <MoreVertical className="h-4 w-4" />
                      </button>

                      {openMenuId === b.id && (
                        <div className="absolute right-0 mt-1 w-44 rounded-md bg-[#18191e] border border-[#2a2d37] py-1 shadow-lg z-30">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(b)}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs text-zinc-200 hover:bg-[#1f2128] cursor-pointer"
                          >
                            {b.isActive ? (
                              <>
                                <EyeOff className="h-3.5 w-3.5 text-zinc-400" />
                                Hide Banner
                              </>
                            ) : (
                              <>
                                <Eye className="h-3.5 w-3.5 text-emerald-400" />
                                Show Banner
                              </>
                            )}
                          </button>
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() => handleMove(idx, -1)}
                              className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs text-zinc-300 hover:bg-[#1f2128] cursor-pointer"
                            >
                              <ArrowUp className="h-3.5 w-3.5 text-zinc-400" />
                              Move Up
                            </button>
                          )}
                          {idx < banners.length - 1 && (
                            <button
                              type="button"
                              onClick={() => handleMove(idx, 1)}
                              className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs text-zinc-300 hover:bg-[#1f2128] cursor-pointer"
                            >
                              <ArrowDown className="h-3.5 w-3.5 text-zinc-400" />
                              Move Down
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditModal(b)}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs text-zinc-300 hover:bg-[#1f2128] cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5 text-zinc-400" />
                            Edit Banner
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(b)}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs text-red-400 hover:bg-red-500/15 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {banners.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-xs text-zinc-500">
                    No banners uploaded yet. Click &ldquo;Add Banner&rdquo; to upload carousel images.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Banner Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-lg bg-[#18191e] border border-[#2a2d37] p-6 shadow-xl space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-[#2a2d37]">
              <h2 className="text-base font-semibold text-zinc-100">
                {modal === "edit" ? "Edit Carousel Banner" : "Add Carousel Banner"}
              </h2>
              <button onClick={() => setModal(null)} className="text-zinc-500 hover:text-zinc-300 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {/* Image Upload + Wide Preview */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-zinc-300">Banner Image (App &amp; Web Slider) *</label>
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8484f2] hover:underline cursor-pointer">
                    <ImagePlus className="h-3.5 w-3.5" />
                    Upload Image
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                  </label>
                </div>
                <div className="h-28 sm:h-32 w-full rounded-md bg-[#111216] border border-[#2a2d37] overflow-hidden flex items-center justify-center text-xs text-zinc-500">
                  {form.imageUrl ? (
                    <img src={form.imageUrl} alt="Banner preview" className="w-full h-full object-cover" />
                  ) : (
                    <span>Upload wide carousel image (recommended 1200×400 or 16:9)</span>
                  )}
                </div>
                <input
                  type="url"
                  placeholder="Or paste banner image URL (https://...)"
                  value={form.imageUrl.startsWith("data:") ? "" : form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Banner Title *</label>
                  <input
                    type="text"
                    placeholder="e.g. Lakshya JEE 2027 Launch"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Platform</label>
                  <select
                    value={form.platform}
                    onChange={(e) => setForm({ ...form, platform: e.target.value as "ALL" | "WEB" | "APP" })}
                    className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  >
                    <option value="ALL">App &amp; Web (Both)</option>
                    <option value="APP">Mobile App Only</option>
                    <option value="WEB">Web Only</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-end">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Redirect Link (optional)</label>
                  <input
                    type="text"
                    placeholder="/batches/bat-1 or https://..."
                    value={form.targetUrl}
                    onChange={(e) => setForm({ ...form, targetUrl: e.target.value })}
                    className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs font-medium text-zinc-200 pb-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="accent-[#5b5bd6] h-4 w-4"
                  />
                  Show in Carousel (Active)
                </label>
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
                  {modal === "edit" ? "Save Changes" : "Upload Banner"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ToastNotice message={notice} onDismiss={() => setNotice("")} />
    </AdminShell>
  );
}
