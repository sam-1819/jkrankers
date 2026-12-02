import React, { useState } from "react";
import { io } from "socket.io-client";
import { WS_EVENTS } from "@jkrankers/shared";

const API_BASE = "http://localhost:4000";

declare global {
  interface Window {
    jkrStudio?: {
      obsConnect: (url: string, password?: string) => Promise<{ connected: boolean }>;
      obsSetStream: (action: "start" | "stop") => Promise<{ ok: boolean }>;
      obsSetRecord: (action: "start" | "stop") => Promise<{ ok: boolean }>;
      displayDoubtOnMaxhub: (payload: { studentName: string; slideNumber: number; question: string }) => Promise<{ displayed: boolean }>;
      pickPresentation: () => Promise<string | null>;
    };
  }
}

interface SchedulePayload {
  id: string;
  scheduleCode: string;
  topic: string;
  batch: { name: string };
  subject: { name: string };
  channel: { ingestUrl: string; streamKey: string } | null;
  classSession: {
    id: string;
    liveStatus: string;
    slides: { id: string; slideNumber: number; thumbnailUrl: string; isCurrent: boolean }[];
  };
}

export default function App() {
  const [token, setToken] = useState("");
  const [identifier, setIdentifier] = useState("aarav@jkrankers.com");
  const [password, setPassword] = useState("Faculty@123");
  const [scheduleCode, setScheduleCode] = useState("4829");
  const [schedule, setSchedule] = useState<SchedulePayload | null>(null);
  const [obsStatus, setObsStatus] = useState("Disconnected");
  const [statusMsg, setStatusMsg] = useState("");

  const api = async <T,>(path: string, init: RequestInit = {}): Promise<T> => {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json() as Promise<T>;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api<{ token: string }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier, password }),
    });
    setToken(res.token);
  };

  const loadScheduleByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api<SchedulePayload>(`/api/schedules/by-code/${scheduleCode}`);
    setSchedule(res);
    const socket = io(API_BASE);
    socket.emit(WS_EVENTS.JOIN_CLASS, res.classSession.id);
    socket.on(WS_EVENTS.DOUBT_DISPLAY_MAXHUB, (doubt: { student: { user: { name: string } }; slide: { slideNumber: number }; question: string }) => {
      window.jkrStudio?.displayDoubtOnMaxhub({
        studentName: doubt.student.user.name,
        slideNumber: doubt.slide.slideNumber,
        question: doubt.question,
      });
    });
  };

  const connectObs = async () => {
    try {
      await window.jkrStudio?.obsConnect("ws://127.0.0.1:4455");
      setObsStatus("Connected (OBS v5)");
    } catch {
      setObsStatus("OBS Connection Failed (Ensure OBS WebSocket v5 is running)");
    }
  };

  const endClass = async () => {
    if (!schedule) return;
    await api(`/api/classes/${schedule.classSession.id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ liveStatus: "ENDED", recordingStatus: "READY" }),
    });
    setStatusMsg("Class ended and status synced to Admin & Student platforms.");
  };

  if (!token) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#15121C" }}>
        <form onSubmit={handleLogin} style={{ width: 380, background: "#211C2B", padding: 28, borderRadius: 12, border: "1px solid rgba(255,255,255,0.1)" }}>
          <h1 style={{ margin: 0, fontSize: 20 }}>JK RANKERS STUDIO</h1>
          <p style={{ color: "#B5EB00", fontSize: 12, marginTop: 4 }}>Windows Desktop Teaching Console</p>
          <input value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="Faculty Email / Mobile" style={{ width: "100%", marginTop: 14, padding: 10, borderRadius: 8, background: "#15121C", color: "#fff", border: "1px solid rgba(255,255,255,0.15)" }} />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" style={{ width: "100%", marginTop: 10, padding: 10, borderRadius: 8, background: "#15121C", color: "#fff", border: "1px solid rgba(255,255,255,0.15)" }} />
          <button type="submit" style={{ width: "100%", marginTop: 14, padding: 10, borderRadius: 8, background: "#873BFA", color: "#fff", border: 0, fontWeight: 600, cursor: "pointer" }}>
            Faculty Sign In
          </button>
        </form>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "#15121C", padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#211C2B", padding: "12px 18px", borderRadius: 12, marginBottom: 16 }}>
        <div>
          <strong style={{ fontSize: 16 }}>JK RANKERS STUDIO</strong>
          <span style={{ marginLeft: 12, fontSize: 12, color: "#B5EB00" }}>OBS: {obsStatus}</span>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={connectObs} style={{ padding: "8px 12px", borderRadius: 8, background: "#873BFA", color: "#fff", border: 0, cursor: "pointer" }}>
            Connect OBS
          </button>
          <button onClick={() => window.jkrStudio?.obsSetRecord("start")} style={{ padding: "8px 12px", borderRadius: 8, background: "#B5EB00", color: "#15121C", border: 0, fontWeight: 700, cursor: "pointer" }}>
            Start Recording
          </button>
          <button onClick={endClass} style={{ padding: "8px 12px", borderRadius: 8, background: "#ef4444", color: "#fff", border: 0, cursor: "pointer" }}>
            End Class
          </button>
        </div>
      </div>

      {statusMsg && <div style={{ marginBottom: 12, color: "#B5EB00", fontSize: 13 }}>{statusMsg}</div>}

      <form onSubmit={loadScheduleByCode} style={{ display: "flex", gap: 10, marginBottom: 16 }}>
        <input
          value={scheduleCode}
          onChange={(e) => setScheduleCode(e.target.value)}
          placeholder="Enter 4-Digit Schedule Code"
          maxLength={4}
          style={{ padding: 10, borderRadius: 8, background: "#211C2B", color: "#fff", border: "1px solid rgba(255,255,255,0.15)", width: 220 }}
        />
        <button type="submit" style={{ padding: "10px 16px", borderRadius: 8, background: "#873BFA", color: "#fff", border: 0, fontWeight: 600, cursor: "pointer" }}>
          Load Class
        </button>
        <button
          type="button"
          onClick={() => window.jkrStudio?.pickPresentation()}
          style={{ padding: "10px 16px", borderRadius: 8, background: "#211C2B", color: "#B5EB00", border: "1px solid rgba(255,255,255,0.15)", cursor: "pointer" }}
        >
          Import PPT / PDF to Online Slide Map
        </button>
      </form>

      {schedule && (
        <div style={{ background: "#211C2B", padding: 18, borderRadius: 12, border: "1px solid rgba(255,255,255,0.1)" }}>
          <div style={{ fontSize: 12, color: "#B5EB00" }}>
            CODE #{schedule.scheduleCode} • {schedule.batch.name} • {schedule.subject.name}
          </div>
          <h2 style={{ margin: "6px 0" }}>{schedule.topic}</h2>
          {schedule.channel && (
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.7)", marginTop: 8 }}>
              AWS Ingest: {schedule.channel.ingestUrl}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
