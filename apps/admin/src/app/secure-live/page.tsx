"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  MonitorPlay,
  Play,
  Plus,
  Radio,
  Search,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { AdminTable } from "@/components/common/AdminTable";
import { MoreActionsMenu } from "@/components/common/MoreActionsMenu";
import { ToastNotice } from "@/components/common/ToastNotice";
import { apiFetch } from "@/lib/api";

interface Channel {
  id: string;
  name: string;
  awsRegion: string;
  ingestUrl: string;
  streamKey: string;
  playbackUrl: string;
  channelType: string;
  isActive: boolean;
  updatedAt?: string;
}

const REGIONS = ["ap-south-1", "ap-southeast-1", "us-east-1", "eu-west-1"];

export default function SecureLivePage() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "LIVE" | "STOPPED">("ALL");
  const [search, setSearch] = useState("");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState<"create" | "edit" | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [previewChannel, setPreviewChannel] = useState<Channel | null>(null);
  const [previewError, setPreviewError] = useState(false);
  const [form, setForm] = useState({
    name: "",
    awsRegion: "ap-south-1",
    channelType: "AWS_MEDIALIVE",
    ingestUrl: "",
    streamKey: "",
    playbackUrl: "",
  });

  const load = useCallback(async () => {
    const ch = await apiFetch<Channel[]>("/api/secure-live/channels");
    setChannels(ch);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      name: "",
      awsRegion: "ap-south-1",
      channelType: "AWS_MEDIALIVE",
      ingestUrl: "",
      streamKey: "",
      playbackUrl: "",
    });
    setModal("create");
  };

  const openEditModal = (ch: Channel) => {
    setOpenMenuId(null);
    setEditingId(ch.id);
    setForm({
      name: ch.name,
      awsRegion: ch.awsRegion,
      channelType: ch.channelType,
      ingestUrl: ch.ingestUrl,
      streamKey: ch.streamKey,
      playbackUrl: ch.playbackUrl,
    });
    setModal("edit");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (modal === "edit" && editingId) {
      await apiFetch(`/api/secure-live/channels/${editingId}`, {
        method: "PATCH",
        body: JSON.stringify(form),
      });
      setNotice(`Updated channel "${form.name}".`);
    } else {
      await apiFetch("/api/secure-live/channels", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setNotice(`Added channel "${form.name}".`);
    }
    setModal(null);
    setEditingId(null);
    await load();
  };

  const handleToggleChannel = async (ch: Channel) => {
    setOpenMenuId(null);
    const nextActive = !ch.isActive;
    await apiFetch(`/api/secure-live/channels/${ch.id}`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: nextActive }),
    });
    setNotice(nextActive ? `Started channel ${ch.name}.` : `Stopped channel ${ch.name}.`);
    await load();
  };

  const handleDelete = async (ch: Channel) => {
    setOpenMenuId(null);
    if (!window.confirm(`Delete channel "${ch.name}"?`)) return;
    await apiFetch(`/api/secure-live/channels/${ch.id}`, { method: "DELETE" });
    setNotice(`Deleted channel "${ch.name}".`);
    await load();
  };

  const copyLink = (label: string, value: string) => {
    setOpenMenuId(null);
    navigator.clipboard?.writeText(value);
    setNotice(`Copied ${label}: ${value}`);
  };

  const filteredChannels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return channels.filter((ch) => {
      if (statusFilter === "LIVE" && !ch.isActive) return false;
      if (statusFilter === "STOPPED" && ch.isActive) return false;
      if (!q) return true;
      return `${ch.name} ${ch.awsRegion} ${ch.channelType}`.toLowerCase().includes(q);
    });
  }, [channels, statusFilter, search]);

  const liveCount = useMemo(() => channels.filter((c) => c.isActive).length, [channels]);
  const stoppedCount = channels.length - liveCount;

  return (
    <AdminShell title="Secure Live" subtitle="AWS live channels & stream endpoints">
      <div className="space-y-4 pb-44" onClick={() => openMenuId && setOpenMenuId(null)}>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#2a2d37]">
          <div className="flex flex-wrap items-center gap-5">
            {(
              [
                { key: "ALL", label: `All (${channels.length})` },
                { key: "LIVE", label: `Live (${liveCount})` },
                { key: "STOPPED", label: `Stopped (${stoppedCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`pb-3 -mb-[13px] text-xs font-medium border-b-2 transition-colors cursor-pointer ${
                  statusFilter === tab.key
                    ? "border-[#5b5bd6] text-zinc-100"
                    : "border-transparent text-zinc-400 hover:text-zinc-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-56">
              <Search className="h-3.5 w-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search channel or region..."
                aria-label="Search AWS channels"
                className="w-full rounded-md bg-[#18191e] border border-[#2a2d37] pl-8 pr-7 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#5b5bd6] focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear channel search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Channel
            </button>
          </div>
        </div>

        <div>
          <AdminTable>
            <thead className="border-b border-[#2a2d37] text-[11px] uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="py-2.5 pr-4">Channel</th>
                <th className="py-2.5 px-4">Region</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Last Updated</th>
                <th className="py-2.5 pl-4 text-right w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2a2d37]">
              {filteredChannels.map((ch) => {
                const updatedDate = ch.updatedAt ? new Date(ch.updatedAt) : null;
                return (
                  <tr key={ch.id} className="hover:bg-[#1f2128] transition-colors">
                    <td className="py-3.5 pr-4 font-medium text-zinc-100">{ch.name}</td>
                    <td className="py-3.5 px-4 text-xs text-zinc-400">{ch.awsRegion}</td>
                    <td className="py-3.5 px-4 text-xs">
                      <span
                        className={`inline-flex items-center gap-1.5 font-medium ${
                          ch.isActive ? "text-emerald-400" : "text-zinc-500"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            ch.isActive ? "bg-emerald-400 animate-pulse" : "bg-zinc-600"
                          }`}
                        />
                        {ch.isActive ? "Live" : "Stopped"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-zinc-400 tabular-nums">
                      {updatedDate ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
                          <span>
                            {updatedDate.toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}{" "}
                            •{" "}
                            {updatedDate.toLocaleTimeString("en-US", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-3.5 pl-4 text-right">
                      <MoreActionsMenu
                        isOpen={openMenuId === ch.id}
                        onToggle={() => setOpenMenuId(openMenuId === ch.id ? null : ch.id)}
                        onClose={() => setOpenMenuId(null)}
                        ariaLabel={`Actions for ${ch.name}`}
                        widthClass="w-48"
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleChannel(ch)}
                          className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs font-medium text-zinc-200 hover:bg-[#1f2128] cursor-pointer"
                        >
                          {ch.isActive ? (
                            <>
                              <Square className="h-3.5 w-3.5 text-red-400" />
                              Stop Channel
                            </>
                          ) : (
                            <>
                              <Play className="h-3.5 w-3.5 text-emerald-400" />
                              Start Channel
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            setPreviewError(false);
                            setPreviewChannel(ch);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs font-medium text-zinc-200 hover:bg-[#1f2128] cursor-pointer"
                        >
                          <MonitorPlay className="h-3.5 w-3.5 text-zinc-400" />
                          Live Preview
                        </button>

                        <div className="my-1 border-t border-[#2a2d37]" />

                        <button
                          type="button"
                          onClick={() => copyLink("Ingest URL", ch.ingestUrl)}
                          className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs text-zinc-300 hover:bg-[#1f2128] cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5 text-zinc-400" />
                          Copy Ingest URL
                        </button>
                        <button
                          type="button"
                          onClick={() => copyLink("Stream Key", ch.streamKey)}
                          className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs text-zinc-300 hover:bg-[#1f2128] cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5 text-zinc-400" />
                          Copy Stream Key
                        </button>
                        <button
                          type="button"
                          onClick={() => copyLink("Output URL", ch.playbackUrl)}
                          className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs text-zinc-300 hover:bg-[#1f2128] cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5 text-zinc-400" />
                          Copy Output URL
                        </button>

                        <div className="my-1 border-t border-[#2a2d37]" />

                        <button
                          type="button"
                          onClick={() => openEditModal(ch)}
                          className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs text-zinc-300 hover:bg-[#1f2128] cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5 text-zinc-400" />
                          Edit Channel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(ch)}
                          className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs text-red-400 hover:bg-red-500/15 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </MoreActionsMenu>
                    </td>
                  </tr>
                );
              })}

              {filteredChannels.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-xs text-zinc-500">
                    {channels.length === 0
                      ? 'No channels added yet. Click "Add Channel" to create one.'
                      : "No channels match your selected status or search."}
                  </td>
                </tr>
              )}
            </tbody>
          </AdminTable>
        </div>
      </div>

      {previewChannel && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="w-full max-w-3xl rounded-lg bg-[#18191e] border border-[#2a2d37] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#2a2d37]">
              <div className="flex items-center gap-2.5">
                <h2 className="text-base font-semibold text-zinc-100">{previewChannel.name}</h2>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                    (channels.find((c) => c.id === previewChannel.id)?.isActive ?? previewChannel.isActive)
                      ? "bg-emerald-600 text-white"
                      : "bg-[#252731] text-zinc-400"
                  }`}
                >
                  {(channels.find((c) => c.id === previewChannel.id)?.isActive ?? previewChannel.isActive)
                    ? "Live"
                    : "Stopped"}
                </span>
                <span className="text-xs text-zinc-400">{previewChannel.awsRegion}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const current = channels.find((c) => c.id === previewChannel.id) || previewChannel;
                    handleToggleChannel(current);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    (channels.find((c) => c.id === previewChannel.id)?.isActive ?? previewChannel.isActive)
                      ? "border border-red-500/30 bg-red-500/15 text-red-300 hover:bg-red-500/25"
                      : "bg-[#5b5bd6] hover:bg-[#6e6ee0] text-white"
                  }`}
                >
                  {(channels.find((c) => c.id === previewChannel.id)?.isActive ?? previewChannel.isActive) ? (
                    <>
                      <Square className="h-3 w-3 fill-current" />
                      Stop Channel
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3 fill-current" />
                      Start Channel
                    </>
                  )}
                </button>
                <button
                  onClick={() => setPreviewChannel(null)}
                  className="text-zinc-500 hover:text-zinc-300 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="aspect-video w-full rounded-md bg-[#111216] border border-[#2a2d37] overflow-hidden relative flex items-center justify-center">
              {(channels.find((c) => c.id === previewChannel.id)?.isActive ?? previewChannel.isActive) ? (
                (() => {
                  const isDirectPlayable = /\.(mp4|webm|ogg)(\?.*)?$/i.test(previewChannel.playbackUrl);
                  if (!previewError && isDirectPlayable) {
                    return (
                      <>
                        <video
                          src={previewChannel.playbackUrl}
                          controls
                          autoPlay
                          muted
                          playsInline
                          onError={() => setPreviewError(true)}
                          className="w-full h-full object-contain"
                        />
                        <div className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-black/70 text-[11px] font-medium text-emerald-400">
                          <Radio className="h-3.5 w-3.5" />
                          Live Stream Active
                        </div>
                      </>
                    );
                  }
                  return (
                    <div className="text-center px-6 space-y-3 max-w-lg">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-xs font-medium text-emerald-400">
                        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                        Live Stream Active • {previewChannel.awsRegion}
                      </div>
                      <div className="text-sm font-semibold text-zinc-100">
                        {previewChannel.name} ({previewChannel.channelType})
                      </div>
                      <div className="text-xs text-zinc-400">
                        HLS output stream ready for OBS / Studio ingest. Native browser preview requires an HLS player or MP4 test stream.
                      </div>
                      <div className="rounded-md bg-[#18191e] border border-[#2a2d37] p-3 text-left text-[11px] font-mono text-zinc-300 space-y-1">
                        <div className="truncate">
                          <span className="text-zinc-500">Ingest: </span>
                          {previewChannel.ingestUrl}
                        </div>
                        <div className="truncate">
                          <span className="text-zinc-500">Output: </span>
                          {previewChannel.playbackUrl}
                        </div>
                      </div>
                    </div>
                  );
                })()
              ) : (
                <div className="text-center px-6 space-y-2">
                  <MonitorPlay className="h-7 w-7 text-zinc-500 mx-auto" />
                  <div className="text-sm font-medium text-zinc-200">Channel is Stopped</div>
                  <div className="text-xs text-zinc-400">
                    Click <span className="text-zinc-200 font-medium">Start Channel</span> above to start the live output stream.
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
              <span className="text-zinc-400 truncate max-w-lg">Output: {previewChannel.playbackUrl}</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => copyLink("Output URL", previewChannel.playbackUrl)}
                  className="inline-flex items-center gap-1 text-[#8484f2] hover:underline cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy Output URL
                </button>
                <a
                  href={previewChannel.playbackUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-zinc-300 hover:underline"
                >
                  Open
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="w-full max-w-xl rounded-lg bg-[#18191e] border border-[#2a2d37] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#2a2d37]">
              <h2 className="text-base font-semibold text-zinc-100">
                {modal === "edit" ? "Edit AWS Channel" : "Add AWS Channel"}
              </h2>
              <button onClick={() => setModal(null)} className="text-zinc-500 hover:text-zinc-300 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Channel Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Srinagar101"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">AWS Region</label>
                  <select
                    value={form.awsRegion}
                    onChange={(e) => setForm({ ...form, awsRegion: e.target.value })}
                    className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  >
                    {REGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Ingest URL *</label>
                <input
                  type="text"
                  placeholder="rtmps://live-srinagar.jkrankers.com/app"
                  value={form.ingestUrl}
                  onChange={(e) => setForm({ ...form, ingestUrl: e.target.value })}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Stream Key *</label>
                <input
                  type="text"
                  placeholder="sk_live_srinagar101"
                  value={form.streamKey}
                  onChange={(e) => setForm({ ...form, streamKey: e.target.value })}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Output URL *</label>
                <input
                  type="url"
                  placeholder="https://cdn.jkrankers.com/live/srinagar101.m3u8"
                  value={form.playbackUrl}
                  onChange={(e) => setForm({ ...form, playbackUrl: e.target.value })}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  required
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
                  {modal === "edit" ? "Save Changes" : "Add Channel"}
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
