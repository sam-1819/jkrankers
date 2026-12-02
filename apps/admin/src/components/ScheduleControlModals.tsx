"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Ban, CheckCircle2, ExternalLink, MessageCircle, MessageSquare, Radio, Send, ShieldCheck, Trash2, X } from "lucide-react";
import { apiFetch } from "@/lib/api";

export interface ScheduleControlTarget {
  id: string;
  topic: string;
  scheduleCode: string;
  status: string;
  livePlatform?: string;
  liveUrl?: string;
  thumbnailUrl?: string;
  enableChat?: boolean;
}

interface ControlPayload {
  blockedUsers: { name: string; mobile: string }[];
  chatMessages: { id: string; senderName: string; mobile: string; message: string; time: string }[];
  comments: { id: string; author: string; text: string; reply?: string; resolved: boolean; time: string }[];
}

function getEmbedUrl(platform?: string, rawUrl?: string): string | null {
  if (!rawUrl) return null;
  const p = (platform || "").toUpperCase();
  if (p === "YOUTUBE" || rawUrl.includes("youtube.com") || rawUrl.includes("youtu.be")) {
    const m = rawUrl.match(/(?:v=|youtu\.be\/|live\/)([a-zA-Z0-9_-]{6,})/);
    if (m) return `https://www.youtube.com/embed/${m[1]}`;
  }
  if (p === "VIMEO" || rawUrl.includes("vimeo.com")) {
    const m = rawUrl.match(/vimeo\.com\/(?:event\/)?(\d+)/);
    if (m) return `https://player.vimeo.com/video/${m[1]}`;
  }
  return null;
}

export function ScheduleControlModals({
  mode,
  schedule,
  onClose,
  onScheduleUpdated,
}: {
  mode: "chat" | "comments" | "preview";
  schedule: ScheduleControlTarget;
  onClose: () => void;
  onScheduleUpdated: () => void;
}) {
  const [data, setData] = useState<ControlPayload | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [chatEnabled, setChatEnabled] = useState(schedule.enableChat !== false);
  const [previewError, setPreviewError] = useState(false);

  const loadControls = useCallback(async () => {
    const res = await apiFetch<ControlPayload>(`/api/schedules/${schedule.id}/controls`);
    setData(res);
  }, [schedule.id]);

  useEffect(() => {
    if (mode === "chat" || mode === "comments") {
      loadControls();
    }
  }, [mode, loadControls]);

  const toggleChatEnabled = async () => {
    const next = !chatEnabled;
    setChatEnabled(next);
    await apiFetch(`/api/schedules/${schedule.id}`, {
      method: "PATCH",
      body: JSON.stringify({ enableChat: next }),
    });
    onScheduleUpdated();
  };

  const toggleBlockUser = async (name: string, mobile: string) => {
    const res = await apiFetch<ControlPayload>(`/api/schedules/${schedule.id}/chat/block`, {
      method: "POST",
      body: JSON.stringify({ name, mobile }),
    });
    setData(res);
  };

  const deleteMessage = async (msgId: string) => {
    const res = await apiFetch<ControlPayload>(`/api/schedules/${schedule.id}/chat/${msgId}`, {
      method: "DELETE",
    });
    setData(res);
  };

  const replyComment = async (commentId: string) => {
    const reply = (replyDrafts[commentId] || "").trim();
    if (!reply) return;
    const res = await apiFetch<ControlPayload>(`/api/schedules/${schedule.id}/comments`, {
      method: "POST",
      body: JSON.stringify({ commentId, reply, resolved: true }),
    });
    setReplyDrafts((p) => ({ ...p, [commentId]: "" }));
    setData(res);
  };

  const toggleResolveComment = async (commentId: string, resolved: boolean) => {
    const res = await apiFetch<ControlPayload>(`/api/schedules/${schedule.id}/comments`, {
      method: "POST",
      body: JSON.stringify({ commentId, resolved }),
    });
    setData(res);
  };

  const deleteComment = async (commentId: string) => {
    const res = await apiFetch<ControlPayload>(`/api/schedules/${schedule.id}/comments/${commentId}`, {
      method: "DELETE",
    });
    setData(res);
  };

  const embedUrl = getEmbedUrl(schedule.livePlatform, schedule.liveUrl);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-lg bg-[#18191e] border border-[#2a2d37] p-6 shadow-xl space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#2a2d37]">
          <div className="flex items-center gap-2.5 min-w-0">
            {mode === "chat" && <MessageSquare className="h-4 w-4 text-zinc-300 shrink-0" />}
            {mode === "comments" && <MessageCircle className="h-4 w-4 text-zinc-300 shrink-0" />}
            {mode === "preview" && <Radio className="h-4 w-4 text-zinc-300 shrink-0" />}
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-zinc-100 truncate">
                {mode === "chat" ? "Chat Control & Moderation" : mode === "comments" ? "Lecture Comments" : "Live Stream Preview"}
              </h2>
              <p className="text-xs text-zinc-400 truncate">
                #{schedule.scheduleCode} • {schedule.topic}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-zinc-300 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        {mode === "chat" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#2a2d37]">
              <div className="text-xs text-zinc-400">
                Live Chat:{" "}
                <span className={chatEnabled ? "text-emerald-400 font-semibold" : "text-red-400 font-semibold"}>
                  {chatEnabled ? "Enabled" : "Disabled"}
                </span>
              </div>
              <button
                type="button"
                onClick={toggleChatEnabled}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  chatEnabled
                    ? "border border-red-500/30 bg-red-500/15 text-red-400 hover:bg-red-500/25"
                    : "bg-[#5b5bd6] text-white hover:bg-[#6e6ee0]"
                }`}
              >
                {chatEnabled ? "Disable Chat" : "Enable Chat"}
              </button>
            </div>

            {data && data.blockedUsers.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs font-medium text-red-400">Blocked Students ({data.blockedUsers.length})</div>
                <div className="flex flex-wrap gap-2">
                  {data.blockedUsers.map((u) => (
                    <button
                      key={u.mobile}
                      onClick={() => toggleBlockUser(u.name, u.mobile)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-red-500/15 border border-red-500/30 px-2.5 py-1 text-xs text-red-400 hover:bg-red-500/25 cursor-pointer"
                    >
                      <ShieldCheck className="h-3 w-3" />
                      {u.name} (Unblock)
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="divide-y divide-[#2a2d37]">
              {(data?.chatMessages || []).map((m) => {
                const isBlocked = data?.blockedUsers.some((b) => b.mobile === m.mobile);
                return (
                  <div key={m.id} className="py-3 flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-medium text-zinc-100">{m.senderName}</span>
                        <span className="font-mono text-zinc-500">{m.mobile}</span>
                        <span className="text-zinc-500">{m.time}</span>
                      </div>
                      <p className="text-sm text-zinc-300 mt-0.5">{m.message}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleBlockUser(m.senderName, m.mobile)}
                        title={isBlocked ? "Unblock student" : "Block student from chat"}
                        className={`p-1.5 rounded-md text-xs cursor-pointer ${
                          isBlocked ? "text-red-400 bg-red-500/15" : "text-zinc-500 hover:text-red-400 hover:bg-red-500/15"
                        }`}
                      >
                        <Ban className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteMessage(m.id)}
                        title="Delete message"
                        className="p-1.5 rounded-md text-zinc-500 hover:text-red-400 hover:bg-red-500/15 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
              {data && data.chatMessages.length === 0 && (
                <div className="py-8 text-center text-xs text-zinc-500">No chat messages yet.</div>
              )}
            </div>
          </div>
        )}

        {mode === "comments" && (
          <div className="divide-y divide-[#2a2d37]">
            {(data?.comments || []).map((c) => (
              <div key={c.id} className="py-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-medium text-zinc-100">{c.author}</span>
                      <span className="text-zinc-500">{c.time}</span>
                      <span className={c.resolved ? "text-emerald-400 font-medium" : "text-amber-400 font-medium"}>
                        {c.resolved ? "Resolved" : "Open"}
                      </span>
                    </div>
                    <p className="text-sm text-zinc-300 mt-1">{c.text}</p>
                    {c.reply && (
                      <p className="text-xs text-zinc-400 mt-1.5 pl-3 border-l-2 border-[#2a2d37]">
                        Reply: {c.reply}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleResolveComment(c.id, !c.resolved)}
                      title={c.resolved ? "Reopen" : "Mark resolved"}
                      className="p-1.5 rounded-md text-zinc-500 hover:text-emerald-400 hover:bg-[#1f2128] cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteComment(c.id)}
                      title="Delete comment"
                      className="p-1.5 rounded-md text-zinc-500 hover:text-red-400 hover:bg-red-500/15 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Write a reply..."
                    value={replyDrafts[c.id] || ""}
                    onChange={(e) => setReplyDrafts((p) => ({ ...p, [c.id]: e.target.value }))}
                    className="flex-1 rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-1.5 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => replyComment(c.id)}
                    className="inline-flex items-center gap-1 rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
                  >
                    <Send className="h-3 w-3" />
                    Reply
                  </button>
                </div>
              </div>
            ))}
            {data && data.comments.length === 0 && (
              <div className="py-8 text-center text-xs text-zinc-500">No comments on this class yet.</div>
            )}
          </div>
        )}

        {mode === "preview" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-zinc-400">Source:</span>
                <span className="font-medium text-zinc-100">{schedule.livePlatform || "AWS"}</span>
                <span className="text-zinc-400">•</span>
                {schedule.liveUrl ? (
                  <span className="text-emerald-400 font-medium">Stream Link Active ({schedule.status})</span>
                ) : (
                  <span className="text-red-400 font-medium">No Live Link Configured</span>
                )}
              </div>
              {schedule.liveUrl && (
                <a
                  href={schedule.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#8484f2] hover:underline"
                >
                  Open Link
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>

            <div className="aspect-video w-full rounded-md bg-[#111216] border border-[#2a2d37] overflow-hidden relative flex items-center justify-center">
              {embedUrl ? (
                <iframe
                  src={embedUrl}
                  className="w-full h-full"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                  title="Live stream preview"
                />
              ) : schedule.liveUrl ? (
                (() => {
                  const isDirectPlayable =
                    schedule.liveUrl.startsWith("blob:") ||
                    schedule.liveUrl.startsWith("data:video") ||
                    /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(schedule.liveUrl);

                  if (!previewError && isDirectPlayable) {
                    return (
                      <video
                        src={schedule.liveUrl}
                        poster={schedule.thumbnailUrl || undefined}
                        controls
                        autoPlay
                        playsInline
                        onError={() => setPreviewError(true)}
                        className="w-full h-full object-contain"
                      />
                    );
                  }

                  const platformLabel =
                    schedule.livePlatform === "Zoom Webinar" || schedule.livePlatform === "Zoom"
                      ? `${schedule.livePlatform} Link Ready`
                      : schedule.livePlatform === "Secure Video"
                      ? "Secure Video Stream Ready"
                      : `${schedule.livePlatform || "AWS"} Stream Link Ready`;

                  return (
                    <div className="relative w-full h-full flex items-center justify-center p-6">
                      {schedule.thumbnailUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={schedule.thumbnailUrl}
                          alt={schedule.topic}
                          className="absolute inset-0 w-full h-full object-cover opacity-25"
                        />
                      )}
                      <div className="relative z-10 text-center space-y-2 max-w-md">
                        <Radio className="h-6 w-6 text-emerald-500 mx-auto" />
                        <div className="text-sm font-medium text-zinc-100">{platformLabel}</div>
                        <div className="text-xs font-mono text-zinc-400 break-all">{schedule.liveUrl}</div>
                      </div>
                    </div>
                  );
                })()
              ) : (
                <div className="text-center px-6 space-y-1">
                  <div className="text-sm font-medium text-zinc-300">No stream URL configured</div>
                  <div className="text-xs text-zinc-400">
                    Use the Edit (Pencil) icon to add an AWS, Secure Video, YouTube, Vimeo, or Zoom link.
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
