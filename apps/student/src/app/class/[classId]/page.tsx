"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Plus,
  Send,
  X,
} from "lucide-react";
import { io } from "socket.io-client";
import { WS_EVENTS } from "@jkrankers/shared";
import { ClassVideoPlayer } from "@/components/ClassVideoPlayer";
import { getStudentToken, isStudentDemoMode, studentFetch } from "@/lib/api";

interface LectureDetail {
  id: string;
  liveStatus: string;
  schedule: {
    topic: string;
    subject: { name: string };
    faculty: { user: { name: string } };
    channel: { playbackUrl: string } | null;
  };
  slides: { id: string; slideNumber: number; thumbnailUrl: string; isCurrent: boolean }[];
  doubts: { id: string; question: string; status: string; slide: { slideNumber: number } }[];
  chatMessages: { id: string; senderName: string; message: string; createdAt: string }[];
}

const MAX_MESSAGE_LENGTH = 1000;

export default function StudentLecturePage() {
  const params = useParams<{ classId: string }>();
  const router = useRouter();
  const classId = params.classId;
  const classroomRef = useRef<HTMLDivElement>(null);
  const [lecture, setLecture] = useState<LectureDetail | null>(null);
  const [selectedSlideId, setSelectedSlideId] = useState<string>("");
  const [doubtText, setDoubtText] = useState("");
  const [chatText, setChatText] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [panelView, setPanelView] = useState<"chat" | "slides" | null>("chat");
  const [doubtComposerOpen, setDoubtComposerOpen] = useState(false);
  const [classRating, setClassRating] = useState(0);
  const [ratingPending, setRatingPending] = useState(false);
  const [ratingMessage, setRatingMessage] = useState<string | null>(null);
  const [ratingError, setRatingError] = useState(false);

  const handleBack = useCallback(() => {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  }, [router]);

  const load = useCallback(async () => {
    if (!classId) return;
    const res = await studentFetch<LectureDetail>(`/api/classes/${classId}`);
    setLecture(res);
    const active = res.slides.find((s) => s.isCurrent) || res.slides[0];
    if (active) setSelectedSlideId((current) => current || active.id);
  }, [classId]);

  useEffect(() => {
    load();
    if (isStudentDemoMode()) return;
    const socket = io(process.env.NEXT_PUBLIC_WS_URL || "http://localhost:4000", {
      auth: { token: getStudentToken() },
    });
    socket.emit(WS_EVENTS.JOIN_CLASS, classId);
    socket.on(WS_EVENTS.SLIDE_CHANGED, load);
    socket.on(WS_EVENTS.DOUBT_UPDATED, load);
    socket.on(WS_EVENTS.CHAT_MESSAGE, load);
    return () => {
      socket.emit(WS_EVENTS.LEAVE_CLASS, classId);
      socket.disconnect();
    };
  }, [classId, load]);

  useEffect(() => {
    if (lecture && lecture.liveStatus.toUpperCase() !== "LIVE") setDoubtComposerOpen(false);
  }, [lecture?.liveStatus]);

  useEffect(() => {
    document.querySelectorAll<HTMLElement>("[data-chat-messages]").forEach((list) => {
      if (list.getClientRects().length > 0) {
        list.scrollTo({ top: list.scrollHeight, behavior: "smooth" });
      }
    });
  }, [lecture?.chatMessages.length, panelView]);

  const handleFullscreenChange = useCallback((fullscreen: boolean) => {
    setIsFullscreen(fullscreen);
    if (fullscreen) {
      setPanelView("chat");
      setDoubtComposerOpen(false);
    }
  }, []);

  const toggleChat = useCallback(() => {
    setPanelView((view) => (view === "chat" ? null : "chat"));
  }, []);

  const openSlides = useCallback(() => {
    setPanelView("slides");
  }, []);

  const closePanel = useCallback(() => {
    setPanelView(null);
  }, []);

  const openSlideDoubt = useCallback((slideId: string) => {
    setSelectedSlideId(slideId);
    setPanelView("chat");
    setDoubtComposerOpen(true);
  }, []);

  const askDoubt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlideId || !doubtText.trim()) return;
    await studentFetch(`/api/classes/${classId}/doubts`, {
      method: "POST",
      body: JSON.stringify({ slideId: selectedSlideId, question: doubtText.trim() }),
    });
    setDoubtText("");
    setDoubtComposerOpen(false);
    load();
  };

  const sendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    await studentFetch(`/api/classes/${classId}/chat`, {
      method: "POST",
      body: JSON.stringify({ message: chatText.trim() }),
    });
    setChatText("");
    load();
  };

  const rateClass = useCallback(async (rating: number) => {
    setRatingPending(true);
    setRatingMessage(null);
    setRatingError(false);
    try {
      await studentFetch(`/api/classes/${classId}/rating`, {
        method: "POST",
        body: JSON.stringify({ rating }),
      });
      setClassRating(rating);
      setRatingMessage("Thanks for rating this class.");
    } catch (error) {
      setRatingError(true);
      setRatingMessage(
        error instanceof Error ? error.message : "Could not save your rating. Please try again."
      );
    } finally {
      setRatingPending(false);
    }
  }, [classId]);

  if (!lecture) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#09090E] p-6 text-sm text-zinc-500 dark:text-white/60">
        Loading lecture...
      </div>
    );
  }

  const isChatOpen = panelView === "chat";
  const isPanelOpen = panelView !== null;
  const isLive = lecture.liveStatus.toUpperCase() === "LIVE";
  const layoutClass = isFullscreen
    ? isPanelOpen
      ? "grid-cols-1 grid-rows-[minmax(0,1fr)_minmax(0,40%)] lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-1"
      : "grid-cols-1 grid-rows-1"
    : isPanelOpen
      ? "grid-cols-1 grid-rows-[auto_minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-1"
      : "grid-cols-1 grid-rows-[auto_minmax(0,1fr)] lg:grid-rows-1";
  const selectedSlide = lecture.slides.find((slide) => slide.id === selectedSlideId);
  const chatPanel = (
    <div className="flex h-full min-h-0 flex-col bg-[#111116]">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 text-xs font-semibold text-white/65">
        <span>{isLive ? "Live chat" : `Class comments (${lecture.doubts.length})`}</span>
        <button
          type="button"
          onClick={closePanel}
          aria-label="Close classroom panel"
          className="inline-flex rounded-md p-1 text-white/50 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {isLive ? (
        <>
          <div data-chat-messages className="flex-1 space-y-2 overflow-y-auto p-3">
            {lecture.chatMessages.length === 0 ? (
              <p className="py-6 text-center text-xs text-white/50">
                No messages yet. Start the class conversation.
              </p>
            ) : (
              lecture.chatMessages.map((message) => (
                <div key={message.id} className="rounded-xl bg-white/[0.04] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[11px] font-semibold text-[#C4A9FF]">
                      {message.senderName}
                    </p>
                    <time
                      dateTime={message.createdAt}
                      className="shrink-0 text-[10px] tabular-nums text-white/45"
                    >
                      {new Date(message.createdAt).toLocaleTimeString([], {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </time>
                  </div>
                  <p className="mt-1 break-words text-xs leading-relaxed text-white/80">
                    {message.message}
                  </p>
                </div>
              ))
            )}
          </div>
          {doubtComposerOpen && (
            <form
              onSubmit={askDoubt}
              className="mx-3 mb-2 space-y-2 rounded-xl border border-[#873BFA]/25 bg-[#873BFA]/[0.08] p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#C4A9FF]">
                  {selectedSlide ? `Question about Slide ${selectedSlide.slideNumber}` : "Choose a slide first"}
                </p>
                <button
                  type="button"
                  onClick={() => setDoubtComposerOpen(false)}
                  aria-label="Close doubt composer"
                  className="rounded-md p-1 text-white/50 hover:bg-white/10"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <textarea
                placeholder="What would you like to ask about this slide?"
                value={doubtText}
                onChange={(event) => setDoubtText(event.target.value)}
                maxLength={MAX_MESSAGE_LENGTH}
                aria-label="Slide-linked doubt"
                className="w-full resize-none rounded-lg border border-white/10 bg-[#09090E] p-2.5 text-xs text-white outline-none focus:border-[#873BFA]"
                rows={2}
                required
              />
              <p className="text-right text-[10px] tabular-nums text-white/45">
                {doubtText.length}/{MAX_MESSAGE_LENGTH}
              </p>
              <button
                type="submit"
                disabled={!selectedSlide || !doubtText.trim()}
                className="inline-flex min-h-9 w-full items-center justify-center gap-2 rounded-lg bg-[#873BFA] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#762AE8] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Send className="h-3.5 w-3.5" /> Submit doubt
              </button>
            </form>
          )}

          <div className="space-y-2 border-t border-white/10 p-3">
            <form onSubmit={sendChat} className="space-y-1">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Write a message..."
                  value={chatText}
                  onChange={(event) => setChatText(event.target.value)}
                  maxLength={MAX_MESSAGE_LENGTH}
                  aria-label="Chat message"
                  className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#09090E] px-3 py-2.5 text-xs text-white outline-none focus:border-[#873BFA]"
                  required
                />
                <button
                  type="submit"
                  aria-label="Send message"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#873BFA] text-white transition-colors hover:bg-[#762AE8]"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
              <p className="text-right text-[10px] tabular-nums text-white/45">
                {chatText.length}/{MAX_MESSAGE_LENGTH}
              </p>
            </form>
          </div>
        </>
      ) : (
        <div className="flex-1 space-y-2 overflow-y-auto p-3">
            {lecture.doubts.length === 0 ? (
              <p className="py-6 text-center text-xs text-white/50">
                No comments yet for this class.
              </p>
            ) : (
              lecture.doubts.map((doubt) => (
                <article key={doubt.id} className="rounded-xl bg-white/[0.04] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#B5EB00]">
                      Slide {doubt.slide.slideNumber}
                    </span>
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-bold uppercase text-white/55">
                      {doubt.status}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-white/80">{doubt.question}</p>
                </article>
              ))
            )}
        </div>
      )}
    </div>
  );

  const slidesPanel = (
    <div className="flex h-full min-h-0 flex-col bg-[#111116]">
      <div className="flex items-start justify-between gap-3 border-b border-white/10 p-4">
        <div>
          <h2 className="text-sm font-bold text-white">Class slides</h2>
          <p className="mt-1 text-[11px] text-white/50">
            Select a slide to view it.
          </p>
        </div>
        <button
          type="button"
          onClick={closePanel}
          aria-label="Close slides"
          className="inline-flex rounded-lg p-2 text-white/60 transition-colors hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {lecture.slides.length === 0 ? (
        <p className="flex-1 p-4 text-xs text-white/50">
          Slides are not available for this class yet.
        </p>
      ) : (
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
          {lecture.slides.map((slide) => (
            <div key={slide.id} className="relative">
              <button
                type="button"
                onClick={() => setSelectedSlideId(slide.id)}
                aria-label={`Select slide ${slide.slideNumber}`}
                aria-pressed={slide.id === selectedSlideId}
                className={`w-full rounded-xl border p-2 text-left transition-colors ${
                  slide.id === selectedSlideId
                    ? "border-[#873BFA] bg-[#873BFA]/[0.06]"
                    : "border-white/10 bg-white/[0.02] hover:border-white/20"
                }`}
              >
                <div className="relative aspect-video overflow-hidden rounded-lg bg-zinc-100 dark:bg-[#09090E]">
                  {slide.thumbnailUrl ? (
                    <img
                      src={slide.thumbnailUrl}
                      alt={`Slide ${slide.slideNumber}`}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs font-medium text-zinc-500 dark:text-white/50">
                      Slide {slide.slideNumber}
                    </div>
                  )}
                  {slide.isCurrent && (
                    <span className="absolute left-2 top-2 rounded-full bg-[#B5EB00] px-2 py-0.5 text-[9px] font-bold uppercase text-[#15121C]">
                      Current
                    </span>
                  )}
                </div>
                <div className="mt-2 flex items-center justify-between text-xs font-semibold text-white">
                  <span>Slide {slide.slideNumber}</span>
                  {slide.id === selectedSlideId && <span className="text-[#B5EB00]">Selected</span>}
                </div>
              </button>
              <button
                type="button"
                onClick={() => openSlideDoubt(slide.id)}
                aria-label={`Raise a doubt about slide ${slide.slideNumber}`}
                title="Raise a doubt about this slide"
                className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#873BFA] text-white shadow-lg transition-colors hover:bg-[#762AE8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#873BFA]"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div
      className={`w-full bg-black text-white ${
        isFullscreen ? "h-[100dvh] overflow-hidden" : "min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden"
      }`}
    >
      <main
        ref={classroomRef}
        className={`grid w-full ${isFullscreen ? "h-full" : "min-h-[100dvh] lg:h-full"} ${layoutClass}`}
      >
        <section className={`min-h-0 min-w-0 ${isFullscreen ? "h-full" : "h-auto lg:h-full"}`}>
          <ClassVideoPlayer
            playbackUrl={lecture.schedule.channel?.playbackUrl || null}
            liveStatus={lecture.liveStatus}
            classTitle={lecture.schedule.topic}
            classSubject={lecture.schedule.subject.name}
            chatOpen={isChatOpen}
            panelOpen={isPanelOpen}
            onToggleChat={toggleChat}
            onOpenSlides={openSlides}
            rating={classRating}
            ratingPending={ratingPending}
            ratingMessage={ratingMessage}
            ratingError={ratingError}
            onRate={rateClass}
            onBack={handleBack}
            onFullscreenChange={handleFullscreenChange}
            fullscreenTargetRef={classroomRef}
          />
        </section>

        {isPanelOpen && (
          <aside
            className="row-start-2 h-full min-h-0 overflow-hidden lg:row-start-auto"
          >
            {panelView === "slides" ? slidesPanel : chatPanel}
          </aside>
        )}
      </main>
    </div>
  );
}
