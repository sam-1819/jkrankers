"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CircleHelp,
  Maximize,
  Minimize,
  MessageCircle,
  Pause,
  Play,
  Radio,
  RotateCcw,
  RotateCw,
  Settings,
  Star,
  Volume2,
  VolumeX,
} from "lucide-react";

interface ClassVideoPlayerProps {
  playbackUrl: string | null;
  liveStatus: string;
  classTitle: string;
  classSubject: string;
  chatOpen: boolean;
  panelOpen: boolean;
  fullscreenTargetRef: React.RefObject<HTMLDivElement | null>;
  onToggleChat: () => void;
  onOpenSlides: () => void;
  rating: number;
  ratingPending: boolean;
  ratingMessage: string | null;
  ratingError: boolean;
  onRate: (rating: number) => void;
  onBack: () => void;
  onFullscreenChange: (isFullscreen: boolean) => void;
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60);
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

type RangeStyle = React.CSSProperties & { "--range-progress": string };

function getRangeStyle(value: number, min: number, max: number): RangeStyle {
  const progress = max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0;
  return { "--range-progress": `${progress}%` };
}

const iconButtonClass =
  "inline-flex h-10 w-10 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
const seekButtonClass =
  "inline-flex h-10 min-w-11 items-center justify-center gap-1 rounded-full px-2.5 text-white/75 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40";
const mobileActionClass =
  "inline-flex min-h-10 min-w-32 shrink-0 items-center justify-center gap-2 rounded-full bg-white/[0.06] px-4 text-xs font-semibold text-white/75 ring-1 ring-white/[0.08] transition-colors hover:bg-white/[0.1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

export function ClassVideoPlayer({
  playbackUrl,
  liveStatus,
  classTitle,
  classSubject,
  chatOpen,
  panelOpen,
  fullscreenTargetRef,
  onToggleChat,
  onOpenSlides,
  rating,
  ratingPending,
  ratingMessage,
  ratingError,
  onRate,
  onBack,
  onFullscreenChange,
}: ClassVideoPlayerProps) {
  const playerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [seekRange, setSeekRange] = useState({ start: 0, end: 0 });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [ratingOpen, setRatingOpen] = useState(false);
  const [playbackError, setPlaybackError] = useState("");
  const isLive = liveStatus.toUpperCase() === "LIVE";
  const seekMin = isLive ? seekRange.start : 0;
  const seekMax = isLive ? seekRange.end : duration;
  const canSeek = Boolean(playbackUrl && seekMax > seekMin);

  const revealPlayerControls = () => {
    setControlsVisible(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    if (!settingsOpen) {
      controlsTimeoutRef.current = setTimeout(() => setControlsVisible(false), 3000);
    }
  };

  useEffect(() => {
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    setControlsVisible(true);
    if (!settingsOpen) {
      controlsTimeoutRef.current = setTimeout(() => setControlsVisible(false), 3000);
    }
    return () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    };
  }, [isPlaying, settingsOpen]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      const fullscreen = document.fullscreenElement === fullscreenTargetRef.current;
      setIsFullscreen(fullscreen);
      onFullscreenChange(fullscreen);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, [fullscreenTargetRef, onFullscreenChange]);

  const updatePlaybackState = () => {
    const video = videoRef.current;
    if (!video) return;
    setCurrentTime(video.currentTime);
    if (Number.isFinite(video.duration)) setDuration(video.duration);
    if (video.seekable.length > 0) {
      const lastRange = video.seekable.length - 1;
      setSeekRange({
        start: video.seekable.start(lastRange),
        end: video.seekable.end(lastRange),
      });
    }
  };

  const togglePlayback = async () => {
    const video = videoRef.current;
    if (!video || !playbackUrl) return;
    setPlaybackError("");
    if (video.paused) {
      try {
        await video.play();
      } catch {
        setPlaybackError("Playback could not start. Check the stream URL or try again.");
      }
    } else {
      video.pause();
    }
  };

  const toggleFullscreen = async () => {
    const fullscreenTarget = fullscreenTargetRef.current;
    if (!fullscreenTarget) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await fullscreenTarget.requestFullscreen();
      }
    } catch {
      setPlaybackError("Fullscreen is unavailable in this browser.");
    }
  };

  const handleSeek = (value: string) => {
    const video = videoRef.current;
    if (!video || !canSeek) return;
    const nextTime = Number(value);
    video.currentTime = Math.min(seekMax, Math.max(seekMin, nextTime));
    setCurrentTime(video.currentTime);
  };

  const seekBy = (offset: number) => {
    const video = videoRef.current;
    if (!video || !canSeek) return;
    video.currentTime = Math.min(seekMax, Math.max(seekMin, video.currentTime + offset));
    setCurrentTime(video.currentTime);
  };

  const handleVolume = (value: string) => {
    const video = videoRef.current;
    const nextVolume = Number(value);
    setVolume(nextVolume);
    setIsMuted(nextVolume === 0);
    if (video) {
      video.volume = nextVolume;
      video.muted = nextVolume === 0;
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  return (
    <div
      ref={playerRef}
      className={`group relative flex flex-col justify-start overflow-hidden bg-black text-white sm:justify-center ${
        isFullscreen ? "h-full w-full rounded-none" : "h-auto w-full rounded-none lg:h-full"
      }`}
    >
      <div
        className={`relative mx-auto w-full shrink-0 ${
          isFullscreen ? "min-h-0 flex-1" : "aspect-video max-w-[calc(177.78dvh-124.44px)]"
        }`}
        onPointerMove={revealPlayerControls}
        onPointerDown={revealPlayerControls}
      >
        {playbackUrl ? (
          <video
            ref={videoRef}
            src={playbackUrl}
            playsInline
            preload="metadata"
            className="h-full w-full object-contain"
            onClick={togglePlayback}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onTimeUpdate={updatePlaybackState}
            onLoadedMetadata={updatePlaybackState}
            onDurationChange={updatePlaybackState}
            onError={() => setPlaybackError("This stream format could not be played by the browser.")}
          />
        ) : (
          <div className="absolute inset-0 bg-black">
            <div className="absolute inset-x-2 top-[52px] z-10 flex items-center justify-center gap-1.5 sm:hidden">
              {isLive ? (
                <Radio className="h-4 w-4 shrink-0 text-[#B5EB00]" />
              ) : (
                <Play className="h-4 w-4 shrink-0 text-white/60" />
              )}
              <p className="text-[10px] font-medium text-white/75">
                {isLive ? "Waiting for the live stream" : "Recording not available"}
              </p>
            </div>
            <div className="absolute inset-0 hidden flex-col items-center justify-center gap-3 px-6 text-center sm:flex">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-white/[0.05]">
                {isLive ? <Radio className="h-7 w-7 text-[#B5EB00]" /> : <Play className="h-7 w-7 text-white/60" />}
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  {isLive ? "Waiting for the live stream" : "Recording not available"}
                </p>
                <p className="mt-1 text-xs text-white/50">
                  {isLive ? "The player will be ready when the stream starts." : "This class does not have a recording yet."}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="absolute inset-x-0 top-0 z-20 hidden items-center justify-between bg-gradient-to-b from-black/75 to-transparent px-4 py-8 lg:flex">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to classes"
              title="Back"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/45 text-white/85 transition-colors hover:bg-black/70 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <span className="inline-flex items-center gap-2 rounded-full bg-black/45 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide">
              <span className={`h-2 w-2 rounded-full ${isLive ? "animate-pulse bg-red-500" : "bg-zinc-400"}`} />
              {liveStatus}
            </span>
          </div>
          <span className="max-w-[65%] truncate text-right text-xs font-medium text-white/75">
            {classSubject} · {classTitle}
          </span>
        </div>

        <div className="absolute left-3 top-4 z-20 flex max-w-[calc(100%-112px)] items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to classes"
            title="Back"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/45 text-white/90 backdrop-blur-sm transition-colors hover:bg-black/70 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <p className="flex min-w-0 items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-white/65">
              {isLive && <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-red-500" />}
              <span className="truncate">{isLive ? `Live · ${classSubject}` : classSubject}</span>
            </p>
            <p className="truncate text-[11px] font-semibold text-white/95">{classTitle}</p>
          </div>
        </div>

        <div
          className={`absolute inset-x-3 top-4 z-20 flex justify-end gap-1 transition-opacity duration-300 lg:hidden ${
            controlsVisible || !isPlaying ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          <div className="relative">
            <button
              type="button"
              onClick={() => setSettingsOpen((open) => !open)}
              aria-label="Playback settings"
              aria-expanded={settingsOpen}
              title="Playback settings"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white/85 backdrop-blur-sm transition-colors hover:bg-black/70 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
            >
              <Settings className="h-4 w-4" />
            </button>
            {settingsOpen && (
              <div className="absolute right-0 top-11 z-30 w-56 rounded-xl border border-white/10 bg-[#15141B] p-3 shadow-2xl">
                <p className="text-xs font-semibold text-white">Video quality</p>
                <div className="mt-2 flex items-center justify-between rounded-lg bg-white/[0.06] px-3 py-2 text-xs">
                  <span>Auto</span>
                  <span className="text-[#B5EB00]">Current</span>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-white/50">
                  Quality is managed by this stream. Fixed quality options aren’t available.
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white/85 backdrop-blur-sm transition-colors hover:bg-black/70 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </button>
        </div>

        <div
          className={`absolute inset-x-0 bottom-8 z-20 bg-gradient-to-t from-black via-black/80 to-transparent px-5 pb-3 pt-10 transition-opacity duration-300 lg:hidden ${
            controlsVisible || !isPlaying ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          <div className="flex items-center gap-3 px-1 py-1">
            <span className="shrink-0 text-[11px] tabular-nums text-white/75">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={seekMin}
              max={Math.max(seekMax, seekMin + 1)}
              step="0.1"
              value={canSeek ? Math.min(currentTime, seekMax) : seekMin}
              disabled={!canSeek}
              aria-label={isLive ? "Live stream timeline" : "Video timeline"}
              onChange={(event) => handleSeek(event.target.value)}
              style={getRangeStyle(currentTime, seekMin, seekMax)}
              className="classroom-range min-w-0 flex-1"
            />
            <span className="shrink-0 text-right text-[11px] tabular-nums text-white/65">
              {formatTime(isLive ? seekMax : duration)}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-1">
            <button
              type="button"
              onClick={togglePlayback}
              disabled={!playbackUrl}
              aria-label={isPlaying ? "Pause video" : "Play video"}
              title={isPlaying ? "Pause" : "Play"}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={() => seekBy(-10)}
              disabled={!canSeek}
              aria-label="Seek backward 10 seconds"
              title="Back 10 seconds"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RotateCcw className="h-4 w-4" />
              <span className="ml-0.5 text-[10px] font-semibold">10</span>
            </button>
            <button
              type="button"
              onClick={toggleMute}
              disabled={!playbackUrl}
              aria-label={isMuted ? "Unmute video" : "Mute video"}
              title={isMuted ? "Unmute" : "Mute"}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              disabled={!playbackUrl}
              aria-label="Volume"
              onChange={(event) => handleVolume(event.target.value)}
              style={getRangeStyle(isMuted ? 0 : volume, 0, 1)}
              className="classroom-range w-20 max-w-[25vw]"
            />
          </div>
        </div>

        {playbackError && (
          <div role="alert" className="absolute left-4 right-4 top-16 rounded-lg bg-red-950/90 px-3 py-2 text-xs text-red-100">
            {playbackError}
          </div>
        )}

      </div>

      <div className="relative mt-2 px-3 lg:hidden">
        {ratingOpen && (
          <div className="absolute bottom-full left-3 z-30 mb-2 w-[min(280px,calc(100vw-24px))] rounded-xl border border-white/10 bg-[#15141B] p-3 shadow-2xl">
            <p className="text-xs font-semibold text-white">Rate this class</p>
            <div className="mt-2 flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => onRate(value)}
                  disabled={ratingPending}
                  aria-label={`Rate class ${value} out of 5`}
                  title={`${value} out of 5`}
                  className="rounded-md p-1.5 transition-colors hover:bg-white/10 disabled:cursor-wait disabled:opacity-50"
                >
                  <Star
                    className={`h-6 w-6 ${
                      value <= rating ? "fill-amber-400 text-amber-400" : "text-white/45"
                    }`}
                  />
                </button>
              ))}
            </div>
            {ratingMessage && (
              <p className={`mt-2 text-[11px] ${ratingError ? "text-red-300" : "text-[#B5EB00]"}`}>
                {ratingMessage}
              </p>
            )}
          </div>
        )}

        <div
          aria-label="Class actions"
          className="flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain pb-2"
        >
          <button
            type="button"
            onClick={onOpenSlides}
            aria-label="Open slides to raise a doubt"
            className={`${mobileActionClass} snap-start ${panelOpen && !chatOpen ? "bg-[#873BFA]/20 text-white ring-[#873BFA]/50" : ""}`}
          >
            <CircleHelp className="h-4 w-4" />
            <span>Doubt</span>
          </button>
          <button
            type="button"
            onClick={onToggleChat}
            aria-label={chatOpen ? "Close chat and comments" : "Open chat and comments"}
            className={`${mobileActionClass} snap-start ${chatOpen ? "bg-[#873BFA]/20 text-white ring-[#873BFA]/50" : ""}`}
          >
            <MessageCircle className="h-4 w-4" />
            <span>Chat</span>
          </button>
          <button
            type="button"
            onClick={() => setRatingOpen((open) => !open)}
            aria-label="Rate this class"
            aria-expanded={ratingOpen}
            className={`${mobileActionClass} snap-start ${rating ? "text-amber-300" : ""}`}
          >
            <Star className={`h-4 w-4 ${rating ? "fill-amber-400 text-amber-400" : ""}`} />
            <span>Rate class</span>
          </button>
        </div>
      </div>

      <div className="hidden shrink-0 -translate-y-6 bg-black px-5 pb-3 pt-2 sm:px-6 lg:block">
        <div className="mb-1 flex justify-end">
          {isLive && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-red-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
              LIVE
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 px-1 py-1">
          <span className="shrink-0 text-[11px] tabular-nums text-white/65">
            {formatTime(currentTime)}
          </span>
          <input
            type="range"
            min={seekMin}
            max={Math.max(seekMax, seekMin + 1)}
            step="0.1"
            value={canSeek ? Math.min(currentTime, seekMax) : seekMin}
            disabled={!canSeek}
            aria-label={isLive ? "Live stream timeline" : "Video timeline"}
            onChange={(event) => handleSeek(event.target.value)}
            style={getRangeStyle(currentTime, seekMin, seekMax)}
            className="classroom-range min-w-0 flex-1"
          />
          <span className="shrink-0 text-right text-[11px] tabular-nums text-white/50">
            {formatTime(isLive ? seekMax : duration)}
          </span>
        </div>

        <div className="mt-2 hidden items-center gap-1 lg:flex">
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={togglePlayback}
              disabled={!playbackUrl}
              aria-label={isPlaying ? "Pause video" : "Play video"}
              title={isPlaying ? "Pause" : "Play"}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#09090E] shadow-sm shadow-black/30 transition-colors hover:bg-zinc-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={() => seekBy(-10)}
              disabled={!canSeek}
              aria-label="Seek backward 10 seconds"
              title="Back 10 seconds"
              className={seekButtonClass}
            >
              <RotateCcw className="h-4 w-4" />
              <span className="text-[10px] font-semibold">10</span>
            </button>
            <button
              type="button"
              onClick={() => seekBy(10)}
              disabled={!canSeek}
              aria-label="Seek forward 10 seconds"
              title="Forward 10 seconds"
              className={seekButtonClass}
            >
              <RotateCw className="h-4 w-4" />
              <span className="text-[10px] font-semibold">10</span>
            </button>
            <button
              type="button"
              onClick={toggleMute}
              disabled={!playbackUrl}
              aria-label={isMuted ? "Unmute video" : "Mute video"}
              title={isMuted ? "Unmute" : "Mute"}
              className={`${iconButtonClass} disabled:cursor-not-allowed disabled:opacity-40`}
            >
              {isMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              disabled={!playbackUrl}
              aria-label="Volume"
              onChange={(event) => handleVolume(event.target.value)}
              style={getRangeStyle(isMuted ? 0 : volume, 0, 1)}
              className="classroom-range w-16 sm:w-20"
            />
          </div>

          <div className="flex min-w-0 items-center gap-1 sm:flex-1 sm:justify-end">
            <button
              type="button"
              onClick={onOpenSlides}
              aria-label="Open slides to raise a doubt"
              title="Doubt"
              className={`${iconButtonClass} shrink-0 ${panelOpen && !chatOpen ? "text-[#B5EB00]" : ""}`}
            >
              <CircleHelp className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={onToggleChat}
              aria-label={chatOpen ? "Close chat and comments" : "Open chat and comments"}
              title={chatOpen ? "Close chat and comments" : "Open chat and comments"}
              className={`${iconButtonClass} ${chatOpen ? "text-[#B5EB00]" : ""}`}
            >
              <MessageCircle className="h-5 w-5" />
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setSettingsOpen((open) => !open)}
                aria-label="Playback settings"
                aria-expanded={settingsOpen}
                title="Playback settings"
                className={`${iconButtonClass} ${settingsOpen ? "text-[#B5EB00]" : ""}`}
              >
                <Settings className="h-5 w-5" />
              </button>
              {settingsOpen && (
                <div className="absolute bottom-12 right-0 z-30 w-56 rounded-xl border border-white/10 bg-[#15141B] p-3 shadow-2xl">
                  <p className="text-xs font-semibold text-white">Video quality</p>
                  <div className="mt-2 flex items-center justify-between rounded-lg bg-white/[0.06] px-3 py-2 text-xs">
                    <span>Auto</span>
                    <span className="text-[#B5EB00]">Current</span>
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-white/50">
                    Quality is managed by this stream. Fixed quality options aren’t available.
                  </p>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
              className={iconButtonClass}
            >
              {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
