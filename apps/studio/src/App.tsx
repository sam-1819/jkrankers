import React, { useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { WS_EVENTS } from "@jkrankers/shared";
import WhiteboardCanvas from "./components/WhiteboardCanvas";
import ClassroomPanel from "./components/ClassroomPanel";
import type { BoardPage, BoardTheme, DoubtItem, PollItem, SchedulePayload } from "./types";

const DEFAULT_API = "http://localhost:4000";

function formatTimer(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, "0")).join(":");
}

const initialBlankPage = (): BoardPage => ({
  id: `blank-${Date.now()}`,
  slideNumber: 1,
  title: "Whiteboard",
  strokes: [],
  redoStack: [],
});

export default function App() {
  const [apiBase, setApiBase] = useState<string>(
    () => localStorage.getItem("jkr_studio_api") || DEFAULT_API
  );
  const [token, setToken] = useState<string>("");
  const [identifier, setIdentifier] = useState("aarav@jkrankers.com");
  const [password, setPassword] = useState("Faculty@123");
  const [authError, setAuthError] = useState("");

  const [scheduleCode, setScheduleCode] = useState("4829");
  const [schedule, setSchedule] = useState<SchedulePayload | null>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [showPanel, setShowPanel] = useState(true);

  const [pages, setPages] = useState<BoardPage[]>([initialBlankPage()]);
  const [pageIndex, setPageIndex] = useState(0);
  const [boardTheme, setBoardTheme] = useState<BoardTheme>("dark");

  const [doubts, setDoubts] = useState<DoubtItem[]>([]);
  const [polls, setPolls] = useState<PollItem[]>([]);
  const [pinnedDoubt, setPinnedDoubt] = useState<DoubtItem | null>(null);

  const [obsUrl, setObsUrl] = useState("ws://127.0.0.1:4455");
  const [obsPassword, setObsPassword] = useState("");
  const [obsStatus, setObsStatus] = useState("Disconnected");
  const [isStreaming, setIsStreaming] = useState(false);
  const [isRecording, setIsRecording] = useState(false);

  const [isLive, setIsLive] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!isLive) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [isLive]);

  useEffect(() => {
    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  const api = async <T,>(path: string, init: RequestInit = {}): Promise<T> => {
    const res = await fetch(`${apiBase.replace(/\/$/, "")}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init.headers || {}),
      },
    });
    if (!res.ok) {
      const msg = await res.text();
      throw new Error(msg || `HTTP ${res.status}`);
    }
    return res.json() as Promise<T>;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    localStorage.setItem("jkr_studio_api", apiBase);
    try {
      const res = await api<{ token: string }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ identifier, password }),
      });
      setToken(res.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Login failed");
    }
  };

  const attachSocket = (classId: string) => {
    socketRef.current?.disconnect();
    const socket = io(apiBase.replace(/\/$/, ""), { auth: { token } });
    socketRef.current = socket;
    socket.emit(WS_EVENTS.JOIN_CLASS, classId);

    socket.on(WS_EVENTS.DOUBT_CREATED, (doubt: DoubtItem) => {
      setDoubts((prev) => [doubt, ...prev.filter((d) => d.id !== doubt.id)]);
    });

    socket.on(WS_EVENTS.DOUBT_UPDATED, (doubt: DoubtItem) => {
      setDoubts((prev) => prev.map((d) => (d.id === doubt.id ? doubt : d)));
    });

    socket.on(WS_EVENTS.DOUBT_DISPLAY_MAXHUB, (doubt: DoubtItem) => {
      setPinnedDoubt(doubt);
      window.jkrStudio?.displayDoubtOnMaxhub({
        studentName: doubt.student?.user?.name || "Student",
        slideNumber: doubt.slide?.slideNumber || 1,
        question: doubt.question,
      });
    });

    socket.on(WS_EVENTS.POLL_PUBLISHED, (poll: PollItem) => {
      setPolls((prev) => [poll, ...prev.filter((p) => p.id !== poll.id)]);
    });

    socket.on(WS_EVENTS.POLL_VOTED, (poll: PollItem) => {
      setPolls((prev) => prev.map((p) => (p.id === poll.id ? poll : p)));
    });

    socket.on(WS_EVENTS.POLL_CLOSED, (poll: PollItem) => {
      setPolls((prev) => prev.map((p) => (p.id === poll.id ? poll : p)));
    });
  };

  const loadScheduleByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg("");
    try {
      const res = await api<SchedulePayload>(`/api/schedules/by-code/${scheduleCode.trim()}`);
      setSchedule(res);
      setIsLive(res.classSession.liveStatus === "LIVE");
      setElapsedSec(0);
      setDoubts(res.classSession.doubts || []);
      setPolls(res.classSession.polls || []);

      if (res.classSession.slides.length > 0) {
        setPages(
          res.classSession.slides.map((s) => ({
            id: s.id,
            slideId: s.id,
            slideNumber: s.slideNumber,
            title: `Slide ${s.slideNumber}`,
            backgroundUrl: s.thumbnailUrl,
            strokes: [],
            redoStack: [],
          }))
        );
        const curIdx = res.classSession.slides.findIndex((s) => s.isCurrent);
        setPageIndex(curIdx >= 0 ? curIdx : 0);
      } else {
        setPages([initialBlankPage()]);
        setPageIndex(0);
      }

      attachSocket(res.classSession.id);
      setStatusMsg(`Loaded Class #${res.scheduleCode} (${res.batch.name} • ${res.subject.name})`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Failed to load schedule code");
    }
  };

  const syncSlideToStudents = async (targetIdx: number) => {
    setPageIndex(targetIdx);
    const target = pages[targetIdx];
    if (schedule && target?.slideId) {
      try {
        await api(`/api/classes/${schedule.classSession.id}/slides/${target.slideId}/current`, {
          method: "PATCH",
        });
      } catch {
        // Non-blocking sync
      }
    }
  };

  const handleToggleLive = async () => {
    if (!schedule) return;
    const nextLive = !isLive;
    try {
      await api(`/api/classes/${schedule.classSession.id}/status`, {
        method: "PATCH",
        body: JSON.stringify(
          nextLive
            ? { liveStatus: "LIVE" }
            : { liveStatus: "ENDED", recordingStatus: "READY" }
        ),
      });
      setIsLive(nextLive);
      setStatusMsg(
        nextLive
          ? "Class is now LIVE on Student Portal!"
          : "Class ended and synced to Admin & Student platforms."
      );
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Failed to update live status");
    }
  };

  const handleConnectObs = async () => {
    if (!window.jkrStudio) {
      setObsStatus("Browser Mode (Run Electron for OBS)");
      return;
    }
    try {
      await window.jkrStudio.obsConnect(obsUrl, obsPassword || undefined);
      setObsStatus("Connected (OBS v5)");
    } catch {
      setObsStatus("Connection Failed (Check OBS WebSocket v5)");
    }
  };

  const handleSyncObsStreamKey = async () => {
    if (!schedule?.channel || !window.jkrStudio?.obsConfigureStream) return;
    try {
      await window.jkrStudio.obsConfigureStream(
        schedule.channel.ingestUrl,
        schedule.channel.streamKey
      );
      setStatusMsg("OBS RTMP Ingest URL & Stream Key synced from Admin Dashboard.");
    } catch {
      setStatusMsg("Failed to configure OBS stream settings (Connect OBS first).");
    }
  };

  const handleToggleStream = async () => {
    if (!window.jkrStudio) return;
    const action = isStreaming ? "stop" : "start";
    await window.jkrStudio.obsSetStream(action);
    setIsStreaming(!isStreaming);
  };

  const handleToggleRecord = async () => {
    if (!window.jkrStudio) return;
    const action = isRecording ? "stop" : "start";
    await window.jkrStudio.obsSetRecord(action);
    setIsRecording(!isRecording);
  };

  const handlePinDoubt = async (doubt: DoubtItem) => {
    setPinnedDoubt(doubt);
    window.jkrStudio?.displayDoubtOnMaxhub({
      studentName: doubt.student?.user?.name || "Student",
      slideNumber: doubt.slide?.slideNumber || 1,
      question: doubt.question,
    });
  };

  const handleResolveDoubt = async (doubtId: string) => {
    if (!schedule) return;
    try {
      await api(`/api/classes/${schedule.classSession.id}/doubts/${doubtId}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "RESOLVED" }),
      });
    } catch {
      // Ignore if offline
    }
    setDoubts((prev) => prev.filter((d) => d.id !== doubtId));
    if (pinnedDoubt?.id === doubtId) setPinnedDoubt(null);
  };

  const handleCreatePoll = async (question: string, options: string[]) => {
    if (!schedule) return;
    const created = await api<PollItem>(`/api/classes/${schedule.classSession.id}/polls`, {
      method: "POST",
      body: JSON.stringify({ question, options }),
    });
    setPolls((prev) => [created, ...prev.filter((p) => p.id !== created.id)]);
  };

  const handleClosePoll = async (pollId: string) => {
    if (!schedule) return;
    const closed = await api<PollItem>(
      `/api/classes/${schedule.classSession.id}/polls/${pollId}/close`,
      { method: "PATCH" }
    );
    setPolls((prev) => prev.map((p) => (p.id === pollId ? closed : p)));
  };

  const handleImportSlides = (files: FileList) => {
    const newPages: BoardPage[] = Array.from(files).map((file, idx) => ({
      id: `local-${Date.now()}-${idx}`,
      slideNumber: pages.length + idx + 1,
      title: file.name.replace(/\.[^/.]+$/, ""),
      backgroundUrl: URL.createObjectURL(file),
      strokes: [],
      redoStack: [],
    }));
    setPages((prev) => [...prev, ...newPages]);
    setPageIndex(pages.length);
  };

  if (!token) {
    return (
      <div className="tx-auth-screen">
        <form onSubmit={handleLogin} className="tx-auth-card">
          <div className="tx-brand-badge">TEACHERX STUDIO • DESKTOP CONSOLE</div>
          <h1 className="tx-auth-title">JK RANKERS STUDIO</h1>
          <p className="tx-auth-sub">
            Sign in with your Faculty account to load your Admin Dashboard Class Code, Smartboard, and OBS Stream.
          </p>

          <label className="tx-label">Dashboard API URL</label>
          <input
            value={apiBase}
            onChange={(e) => setApiBase(e.target.value)}
            placeholder="http://localhost:4000"
            className="tx-input"
          />

          <label className="tx-label">Faculty Email / Mobile</label>
          <input
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="aarav@jkrankers.com"
            className="tx-input"
          />

          <label className="tx-label">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="tx-input"
          />

          <button type="submit" className="tx-btn-primary">
            Sign In & Open Teaching Board
          </button>

          {authError && <div className="tx-error">{authError}</div>}
        </form>
      </div>
    );
  }

  const currentPage = pages[pageIndex] || pages[0];

  return (
    <div className="tx-shell">
      {/* Top Studio Control Bar */}
      <header className="tx-topbar">
        <div className="tx-top-left">
          <div className="tx-logo-chip">JK</div>
          <div className="tx-class-meta">
            <strong>{schedule ? schedule.topic : "JK RANKERS TEACHERX STUDIO"}</strong>
            <span>
              {schedule
                ? `CODE #${schedule.scheduleCode} • ${schedule.batch.name} • ${schedule.subject.name}`
                : `Connected to ${apiBase}`}
            </span>
          </div>
        </div>

        <form onSubmit={loadScheduleByCode} className="tx-code-form">
          <input
            value={scheduleCode}
            onChange={(e) => setScheduleCode(e.target.value)}
            placeholder="Code"
            maxLength={6}
            className="tx-code-input"
          />
          <button type="submit" className="tx-btn-top purple">
            Load Code
          </button>
        </form>

        <div className="tx-top-right">
          {isLive && <div className="tx-timer">LIVE {formatTimer(elapsedSec)}</div>}

          <button
            type="button"
            onClick={handleToggleLive}
            disabled={!schedule}
            className={`tx-btn-top ${isLive ? "danger" : "lime"}`}
          >
            {isLive ? "End Class" : "Go Live"}
          </button>

          <button
            type="button"
            onClick={() => setShowPanel((s) => !s)}
            className="tx-btn-top"
          >
            {showPanel ? "Hide Panel" : "Show Panel"}
          </button>

          <button
            type="button"
            onClick={() => setToken("")}
            className="tx-btn-top"
            title="Sign Out"
          >
            Logout
          </button>
        </div>
      </header>

      {statusMsg && (
        <div className="tx-banner-msg">
          <span>{statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg("")} className="tx-icon-mini">
            ✕
          </button>
        </div>
      )}

      {/* Main Teaching Stage + Side Classroom Panel */}
      <div className="tx-workspace">
        <WhiteboardCanvas
          page={currentPage}
          pageIndex={pageIndex}
          totalPages={pages.length}
          boardTheme={boardTheme}
          pinnedDoubt={pinnedDoubt}
          onUnpinDoubt={() => setPinnedDoubt(null)}
          onChangeTheme={setBoardTheme}
          onUpdatePage={(updater) =>
            setPages((prev) => prev.map((p, idx) => (idx === pageIndex ? updater(p) : p)))
          }
          onPrevPage={() => syncSlideToStudents(Math.max(0, pageIndex - 1))}
          onNextPage={() => syncSlideToStudents(Math.min(pages.length - 1, pageIndex + 1))}
          onAddBlankPage={() => {
            const nextNum = pages.length + 1;
            setPages((prev) => [
              ...prev,
              {
                id: `blank-${Date.now()}`,
                slideNumber: nextNum,
                title: `Board ${nextNum}`,
                strokes: [],
                redoStack: [],
              },
            ]);
            setPageIndex(pages.length);
          }}
          onImportSlides={handleImportSlides}
        />

        {showPanel && (
          <ClassroomPanel
            schedule={schedule}
            doubts={doubts}
            polls={polls}
            obsUrl={obsUrl}
            obsPassword={obsPassword}
            obsStatus={obsStatus}
            isStreaming={isStreaming}
            isRecording={isRecording}
            onChangeObsUrl={setObsUrl}
            onChangeObsPassword={setObsPassword}
            onConnectObs={handleConnectObs}
            onSyncObsStreamKey={handleSyncObsStreamKey}
            onToggleStream={handleToggleStream}
            onToggleRecord={handleToggleRecord}
            onPinDoubt={handlePinDoubt}
            onResolveDoubt={handleResolveDoubt}
            onCreatePoll={handleCreatePoll}
            onClosePoll={handleClosePoll}
          />
        )}
      </div>
    </div>
  );
}
