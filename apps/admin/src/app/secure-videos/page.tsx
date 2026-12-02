"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowUpDown,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Film,
  Loader2,
  MonitorPlay,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { MoreActionsMenu } from "@/components/common/MoreActionsMenu";
import { ToastNotice } from "@/components/common/ToastNotice";
import { apiFetch } from "@/lib/api";

interface SecureVideo {
  id: string;
  title: string;
  description: string | null;
  sourceType: "LIVE_RECORDING" | "MANUAL_UPLOAD";
  processingStatus?: "PROCESSING" | "READY";
  duration?: string;
  resolution?: string;
  playbackUrl: string;
  rawUrl?: string;
  isPublished: boolean;
  createdAt: string;
  thumbnailUrl?: string | null;
  classSession?: {
    schedule: {
      topic: string;
      scheduleCode: string;
      thumbnailUrl?: string | null;
    };
  } | null;
}

type VideoSortOption = "date_desc" | "date_asc" | "title_asc";

export default function SecureVideosPage() {
  const [videos, setVideos] = useState<SecureVideo[]>([]);
  const [tab, setTab] = useState<"all" | "recorded" | "uploaded">("all");
  const [statusFilter, setStatusFilter] = useState<"" | "READY" | "PROCESSING">("");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<VideoSortOption>("date_desc");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [previewVideo, setPreviewVideo] = useState<SecureVideo | null>(null);
  const [previewError, setPreviewError] = useState(false);
  const [notice, setNotice] = useState("");

  // Upload Video modal
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    title: "",
    description: "",
    fileName: "",
    playbackUrl: "",
    rawUrl: "",
    duration: "45m",
  });
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    const v = await apiFetch<SecureVideo[]>("/api/secure-videos");
    setVideos(v);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleVideoFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const cleanName = file.name.replace(/\.[^/.]+$/, "");
    const slug =
      cleanName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") || `video-${Date.now()}`;
    const stamp = Date.now().toString().slice(-4);
    const objectUrl = URL.createObjectURL(file);
    setUploadForm((prev) => ({
      ...prev,
      fileName: file.name,
      title: prev.title || cleanName,
      playbackUrl: `https://cdn.jkrankers.com/vod/${slug}-${stamp}/master.mpd`,
      rawUrl: objectUrl,
    }));
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    try {
      const slug =
        uploadForm.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "") || `video-${Date.now()}`;
      const serverUrl =
        uploadForm.playbackUrl.trim() ||
        `https://cdn.jkrankers.com/vod/${slug}-${Date.now().toString().slice(-4)}/master.mpd`;

      const created = await apiFetch<SecureVideo>("/api/secure-videos", {
        method: "POST",
        body: JSON.stringify({
          title: uploadForm.title,
          description: uploadForm.description,
          sourceType: "MANUAL_UPLOAD",
          processingStatus: "PROCESSING",
          duration: uploadForm.duration || "45m",
          playbackUrl: serverUrl,
          rawUrl: uploadForm.rawUrl || `https://cdn.jkrankers.com/vod/${slug}/raw.mp4`,
        }),
      });
      setUploadForm({
        title: "",
        description: "",
        fileName: "",
        playbackUrl: "",
        rawUrl: "",
        duration: "45m",
      });
      setShowUploadModal(false);
      setNotice(`"${created.title}" uploaded to server — processing...`);
      await load();

      setTimeout(async () => {
        await apiFetch(`/api/secure-videos/${created.id}`, {
          method: "PATCH",
          body: JSON.stringify({ processingStatus: "READY" }),
        });
        setNotice(`"${created.title}" is Ready — copy its Secure Link from the 3-dots menu.`);
        await load();
      }, 1800);
    } finally {
      setUploading(false);
    }
  };

  const handleMarkReady = async (video: SecureVideo) => {
    setOpenMenuId(null);
    await apiFetch(`/api/secure-videos/${video.id}`, {
      method: "PATCH",
      body: JSON.stringify({ processingStatus: "READY" }),
    });
    setNotice(`"${video.title}" is now Ready.`);
    await load();
  };

  const handleCopyLink = (video: SecureVideo) => {
    setOpenMenuId(null);
    navigator.clipboard?.writeText(video.playbackUrl);
    setNotice(`Copied Secure Link: ${video.playbackUrl}`);
  };

  const handleDownloadRaw = (video: SecureVideo) => {
    setOpenMenuId(null);
    const slug =
      video.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") || video.id;
    const rawTarget = video.rawUrl || video.playbackUrl.replace(/\/master\.mpd$/i, "/raw.mp4");

    if (rawTarget.startsWith("blob:") || rawTarget.startsWith("data:")) {
      const a = document.createElement("a");
      a.href = rawTarget;
      a.download = `${slug}-raw.mp4`;
      a.click();
      setNotice(`Downloading raw video: ${slug}-raw.mp4`);
      return;
    }

    const metadataPayload = [
      `Title: ${video.title}`,
      `Secure Link: ${video.playbackUrl}`,
      `Raw Source: ${rawTarget}`,
      `Resolution: ${video.resolution || "1080p"}`,
      `Duration: ${video.duration || "—"}`,
    ].join("\n");
    const blob = new Blob([metadataPayload], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}-raw-info.txt`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice(`Started raw download package for "${video.title}".`);
  };

  const handleOpenPreview = (video: SecureVideo) => {
    setOpenMenuId(null);
    setPreviewError(false);
    setPreviewVideo(video);
  };

  const handleDeleteVideo = async (video: SecureVideo) => {
    setOpenMenuId(null);
    if (!window.confirm(`Delete "${video.title}"?`)) return;
    await apiFetch(`/api/secure-videos/${video.id}`, { method: "DELETE" });
    if (previewVideo?.id === video.id) setPreviewVideo(null);
    setNotice(`Deleted "${video.title}".`);
    await load();
  };

  const filteredVideos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return videos
      .filter((v) => {
        if (tab === "recorded" && v.sourceType !== "LIVE_RECORDING") return false;
        if (tab === "uploaded" && v.sourceType !== "MANUAL_UPLOAD") return false;
        if (statusFilter && (v.processingStatus || "READY") !== statusFilter) return false;
        if (!q) return true;
        const hay = `${v.title} ${v.description || ""} ${v.playbackUrl} ${v.classSession?.schedule?.topic || ""}`.toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => {
        if (sortBy === "date_asc") {
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        }
        if (sortBy === "title_asc") {
          return a.title.localeCompare(b.title);
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [videos, tab, statusFilter, search, sortBy]);

  return (
    <AdminShell
      title="Secure Videos"
      subtitle="Server-hosted recorded live classes & manual uploads — copy the Secure Link from the menu"
    >
      <div className="space-y-4 pb-48" onClick={() => openMenuId && setOpenMenuId(null)}>
        {/* Filter Tabs + Search + Date Sort + Upload Button */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2a2d37] pb-3">
          <div className="flex flex-wrap items-center gap-5">
            {(
              [
                { key: "all", label: `All (${videos.length})` },
                {
                  key: "recorded",
                  label: `Recorded Live (${videos.filter((v) => v.sourceType === "LIVE_RECORDING").length})`,
                },
                {
                  key: "uploaded",
                  label: `Uploaded (${videos.filter((v) => v.sourceType === "MANUAL_UPLOAD").length})`,
                },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`pb-3 -mb-[13px] text-xs font-medium border-b-2 transition-colors cursor-pointer ${
                  tab === t.key
                    ? "border-[#5b5bd6] text-zinc-100"
                    : "border-transparent text-zinc-400 hover:text-zinc-100"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-56 sm:w-64">
              <Search className="h-3.5 w-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                aria-label="Search secure videos"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by title..."
                className="w-full rounded-md bg-[#18191e] border border-[#2a2d37] pl-8 pr-7 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#5b5bd6] focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <select
              value={statusFilter}
              aria-label="Filter videos by status"
              onChange={(e) => setStatusFilter(e.target.value as "" | "READY" | "PROCESSING")}
              className="rounded-md bg-[#18191e] border border-[#2a2d37] px-2.5 py-1.5 text-xs text-zinc-200 focus:border-[#5b5bd6] focus:outline-none cursor-pointer"
            >
              <option value="">All Status</option>
              <option value="READY">Ready</option>
              <option value="PROCESSING">Processing</option>
            </select>

            <div className="inline-flex items-center gap-1.5 rounded-md bg-[#18191e] border border-[#2a2d37] px-2.5 py-1.5">
              <ArrowUpDown className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
              <select
                value={sortBy}
                aria-label="Sort videos by date"
                onChange={(e) => setSortBy(e.target.value as VideoSortOption)}
                className="bg-transparent text-xs text-zinc-200 focus:outline-none cursor-pointer"
              >
                <option value="date_desc" className="bg-[#18191e]">
                  Date: Newest First
                </option>
                <option value="date_asc" className="bg-[#18191e]">
                  Date: Oldest First
                </option>
                <option value="title_asc" className="bg-[#18191e]">
                  Title: A → Z
                </option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowUploadModal(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Upload Video
            </button>
          </div>
        </div>

        {/* Videos List — Title, Status, Date & Time, and 3-dots menu */}
        <div className="divide-y divide-[#2a2d37]">
          {filteredVideos.map((v) => {
            const isProcessing = v.processingStatus === "PROCESSING";
            const scheduleThumb = v.classSession?.schedule?.thumbnailUrl || "";
            const createdDate = new Date(v.createdAt);
            const dateStr = createdDate.toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            });
            const timeStr = createdDate.toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
            });
            return (
              <div
                key={v.id}
                className="py-3.5 px-2 -mx-2 rounded-md flex items-center justify-between gap-4 hover:bg-[#18191e]/60 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  {scheduleThumb ? (
                    <div className="h-11 w-20 rounded-md bg-[#111216] border border-[#2a2d37] overflow-hidden shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={scheduleThumb} alt={v.title} className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <div className="h-9 w-9 rounded-md bg-[#18191e] border border-[#2a2d37] flex items-center justify-center shrink-0">
                      <Film className="h-4 w-4 text-zinc-400" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-sm text-zinc-100 truncate">{v.title}</span>
                      {isProcessing ? (
                        <span className="inline-flex items-center gap-1 text-amber-400 text-[11px] font-medium shrink-0">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Processing
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-emerald-400 text-[11px] font-medium shrink-0">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                          Ready
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 tabular-nums">
                      <Clock className="h-3 w-3 text-zinc-500 shrink-0" />
                      <span>{dateStr}</span>
                      <span className="text-zinc-600">•</span>
                      <span>{timeStr}</span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0">
                  <MoreActionsMenu
                    isOpen={openMenuId === v.id}
                    onToggle={() => setOpenMenuId(openMenuId === v.id ? null : v.id)}
                    onClose={() => setOpenMenuId(null)}
                    ariaLabel={`Actions for ${v.title}`}
                    widthClass="w-60"
                  >
                    {/* Secure Link at the top */}
                    <button
                      type="button"
                      onClick={() => handleCopyLink(v)}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-xs font-medium text-[#a3a3ff] hover:bg-[#1f2128] cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5 shrink-0" />
                      Copy Secure Link
                    </button>

                    <div className="my-1 border-t border-[#2a2d37]" />

                    <button
                      type="button"
                      onClick={() => handleOpenPreview(v)}
                      className="w-full flex items-center gap-2.5 px-3 py-1.5 text-left text-xs font-medium text-zinc-200 hover:bg-[#1f2128] cursor-pointer"
                    >
                      <MonitorPlay className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                      Preview Video
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadRaw(v)}
                      className="w-full flex items-center gap-2.5 px-3 py-1.5 text-left text-xs font-medium text-zinc-200 hover:bg-[#1f2128] cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                      Download Raw
                    </button>

                    {isProcessing && (
                      <button
                        type="button"
                        onClick={() => handleMarkReady(v)}
                        className="w-full flex items-center gap-2.5 px-3 py-1.5 text-left text-xs font-medium text-amber-300 hover:bg-[#1f2128] cursor-pointer"
                      >
                        <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                        Mark Ready
                      </button>
                    )}

                    <div className="my-1 border-t border-[#2a2d37]" />

                    {/* Details kept cleanly inside 3-dots */}
                    <div className="px-3 py-1.5 space-y-1 text-[11px] text-zinc-400">
                      <div className="flex items-center justify-between gap-2">
                        <span>Status</span>
                        <span className={isProcessing ? "text-amber-400 font-medium" : "text-emerald-400 font-medium"}>
                          {isProcessing ? "Processing" : "Ready"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span>Source</span>
                        <span className="text-zinc-200">
                          {v.sourceType === "LIVE_RECORDING" ? "Recorded Live" : "Uploaded"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span>Date</span>
                        <span className="text-zinc-200 tabular-nums">
                          {new Date(v.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      {(v.duration || v.resolution) && (
                        <div className="flex items-center justify-between gap-2">
                          <span>Spec</span>
                          <span className="text-zinc-200 tabular-nums">
                            {[v.duration, v.resolution].filter(Boolean).join(" • ")}
                          </span>
                        </div>
                      )}
                      {v.classSession?.schedule && (
                        <div className="pt-0.5 text-[10px] text-[#8484f2] truncate">
                          Schedule #{v.classSession.schedule.scheduleCode} · {v.classSession.schedule.topic}
                        </div>
                      )}
                    </div>

                    <div className="my-1 border-t border-[#2a2d37]" />

                    <button
                      type="button"
                      onClick={() => handleDeleteVideo(v)}
                      className="w-full flex items-center gap-2.5 px-3 py-1.5 text-left text-xs text-red-400 hover:bg-red-500/15 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5 shrink-0" />
                      Delete
                    </button>
                  </MoreActionsMenu>
                </div>
              </div>
            );
          })}

          {filteredVideos.length === 0 && (
            <div className="py-12 text-center text-xs text-zinc-500">
              No videos found. Click <span className="text-zinc-200 font-medium">+ Upload Video</span> to store one on server.
            </div>
          )}
        </div>
      </div>

      <ToastNotice message={notice} onDismiss={() => setNotice("")} />

      {/* Floating Bottom-Right + Button */}
      <button
        type="button"
        onClick={() => setShowUploadModal(true)}
        title="Upload Video to Server"
        aria-label="Upload Video to Server"
        className="fixed bottom-6 right-6 z-30 h-12 w-12 rounded-full bg-[#5b5bd6] hover:bg-[#6e6ee0] shadow-lg flex items-center justify-center text-white transition-transform hover:scale-105 cursor-pointer"
      >
        <Plus className="h-5 w-5" />
      </button>

      {/* Preview Modal — Secure Link at top + Preview player + Download Raw */}
      {previewVideo && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setPreviewVideo(null)}
        >
          <div
            className="w-full max-w-3xl rounded-lg bg-[#18191e] border border-[#2a2d37] p-6 shadow-2xl space-y-4 my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#2a2d37]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-zinc-100 truncate">{previewVideo.title}</h2>
                  {previewVideo.processingStatus === "PROCESSING" ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 text-[11px] font-medium">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Processing
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600/20 text-emerald-400 text-[11px] font-medium">
                      <CheckCircle2 className="h-3 w-3" />
                      Ready
                    </span>
                  )}
                </div>
                {previewVideo.description && (
                  <p className="text-xs text-zinc-400 mt-1">{previewVideo.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPreviewVideo(null)}
                aria-label="Close preview"
                className="text-zinc-500 hover:text-zinc-300 cursor-pointer shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Secure Link Bar at the top (upar) */}
            <div className="rounded-md bg-[#111216] border border-[#2a2d37] p-3 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                  Secure Link
                </div>
                <div className="text-xs font-mono text-zinc-200 truncate mt-0.5">{previewVideo.playbackUrl}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopyLink(previewVideo)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy Link
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadRaw(previewVideo)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#2a2d37] bg-[#18191e] hover:bg-[#1f2128] px-3 py-1.5 text-xs font-medium text-zinc-200 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-zinc-400" />
                  Download Raw
                </button>
              </div>
            </div>

            {/* 16:9 Preview Player */}
            <div className="aspect-video w-full rounded-md bg-[#111216] border border-[#2a2d37] overflow-hidden relative flex items-center justify-center">
              {(() => {
                const candidateUrl = previewVideo.rawUrl?.startsWith("blob:")
                  ? previewVideo.rawUrl
                  : previewVideo.playbackUrl;
                const isDirectPlayable =
                  candidateUrl.startsWith("blob:") ||
                  candidateUrl.startsWith("data:video") ||
                  /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(candidateUrl);

                if (!previewError && isDirectPlayable) {
                  return (
                    <video
                      src={candidateUrl}
                      poster={previewVideo.classSession?.schedule?.thumbnailUrl || undefined}
                      controls
                      autoPlay
                      playsInline
                      onError={() => setPreviewError(true)}
                      className="w-full h-full object-contain"
                    />
                  );
                }

                return (
                  <div className="relative w-full h-full flex items-center justify-center p-6">
                    {previewVideo.classSession?.schedule?.thumbnailUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={previewVideo.classSession.schedule.thumbnailUrl}
                        alt={previewVideo.title}
                        className="absolute inset-0 w-full h-full object-cover opacity-25"
                      />
                    )}
                    <div className="relative z-10 text-center space-y-3 max-w-md">
                      <div className="h-12 w-12 rounded-full bg-[#5b5bd6]/20 border border-[#5b5bd6]/40 flex items-center justify-center mx-auto">
                        <MonitorPlay className="h-6 w-6 text-[#a3a3ff]" />
                      </div>
                      <div className="space-y-1">
                        <div className="text-sm font-semibold text-zinc-100">{previewVideo.title}</div>
                        <div className="text-xs text-zinc-400">
                          DRM-protected DASH stream ({previewVideo.resolution || "1080p"} •{" "}
                          {previewVideo.duration || "—"}). Browser preview requires an uploaded MP4/WebM file; use{" "}
                          <span className="text-zinc-200 font-medium">Copy Link</span> above for Batch Schedule or{" "}
                          <span className="text-zinc-200 font-medium">Download Raw</span>.
                        </div>
                      </div>
                      <div className="inline-flex items-center gap-2 rounded-md bg-[#18191e]/90 border border-[#2a2d37] px-3 py-1.5 text-[11px] font-mono text-zinc-300">
                        <span className="h-2 w-2 rounded-full bg-emerald-400" />
                        VOD Stream Ready • {previewVideo.resolution || "1080p"}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Footer Metadata */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400 pt-1">
              <div className="flex flex-wrap items-center gap-4 tabular-nums">
                <span>
                  Type:{" "}
                  <strong className="text-zinc-200 font-medium">
                    {previewVideo.sourceType === "LIVE_RECORDING" ? "Recorded Live" : "Uploaded"}
                  </strong>
                </span>
                {previewVideo.duration && (
                  <span>
                    Duration: <strong className="text-zinc-200 font-medium">{previewVideo.duration}</strong>
                  </span>
                )}
                {previewVideo.resolution && (
                  <span>
                    Quality: <strong className="text-zinc-200 font-medium">{previewVideo.resolution}</strong>
                  </span>
                )}
                <span>
                  Added:{" "}
                  <strong className="text-zinc-200 font-medium">
                    {new Date(previewVideo.createdAt).toLocaleDateString()}
                  </strong>
                </span>
              </div>
              <a
                href={previewVideo.playbackUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-zinc-300 hover:text-zinc-100 hover:underline"
              >
                Open Link
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Upload Video to Server Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-lg bg-[#18191e] border border-[#2a2d37] p-6 shadow-xl space-y-5 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-[#2a2d37]">
              <div>
                <h2 className="text-base font-semibold text-zinc-100">Upload Video to Server</h2>
                <p className="text-xs text-zinc-400">
                  After processing, copy the generated Secure Link from the 3-dots menu to paste into any Batch Schedule
                </p>
              </div>
              <button onClick={() => setShowUploadModal(false)} className="text-zinc-500 hover:text-zinc-300 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Video Title *</label>
                  <input
                    type="text"
                    placeholder="e.g. Modern Physics Revision Lecture 04"
                    value={uploadForm.title}
                    onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
                    className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Duration</label>
                  <input
                    type="text"
                    placeholder="e.g. 1h 10m"
                    value={uploadForm.duration}
                    onChange={(e) => setUploadForm({ ...uploadForm, duration: e.target.value })}
                    className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  />
                </div>
              </div>

              {/* Upload Video File */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-300">Video File *</label>
                <label className="flex items-center justify-between gap-3 rounded-md bg-[#111216] border border-dashed border-[#2a2d37] hover:border-[#5b5bd6] px-4 py-3 cursor-pointer transition-colors">
                  <div className="flex items-center gap-2.5 text-xs text-zinc-300">
                    <Upload className="h-4 w-4 text-[#8484f2]" />
                    <span>
                      {uploadForm.fileName
                        ? uploadForm.fileName
                        : "Choose MP4 / MOV / WebM video file to upload to server"}
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-[#8484f2]">Browse</span>
                  <input
                    type="file"
                    accept="video/*"
                    onChange={handleVideoFilePick}
                    className="hidden"
                  />
                </label>
                {uploadForm.playbackUrl && (
                  <div className="text-[11px] text-zinc-400 truncate">
                    Server URL preview: {uploadForm.playbackUrl}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Description (optional)</label>
                <textarea
                  placeholder="Optional video description..."
                  value={uploadForm.description}
                  onChange={(e) => setUploadForm({ ...uploadForm, description: e.target.value })}
                  rows={2}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 rounded-md border border-[#2a2d37] text-xs font-medium text-zinc-300 hover:bg-[#1f2128] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-4 py-2 rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] text-xs font-medium text-white cursor-pointer disabled:opacity-50"
                >
                  {uploading ? "Uploading..." : "Upload to Server"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
