import React, { useState } from "react";
import type { DoubtItem, PollItem, SchedulePayload } from "../types";

interface ClassroomPanelProps {
  schedule: SchedulePayload | null;
  doubts: DoubtItem[];
  polls: PollItem[];
  obsUrl: string;
  obsPassword: string;
  obsStatus: string;
  isStreaming: boolean;
  isRecording: boolean;
  onChangeObsUrl: (v: string) => void;
  onChangeObsPassword: (v: string) => void;
  onConnectObs: () => void;
  onSyncObsStreamKey: () => void;
  onToggleStream: () => void;
  onToggleRecord: () => void;
  onPinDoubt: (doubt: DoubtItem) => void;
  onResolveDoubt: (doubtId: string) => void;
  onCreatePoll: (question: string, options: string[]) => Promise<void>;
  onClosePoll: (pollId: string) => Promise<void>;
}

export default function ClassroomPanel({
  schedule,
  doubts,
  polls,
  obsUrl,
  obsPassword,
  obsStatus,
  isStreaming,
  isRecording,
  onChangeObsUrl,
  onChangeObsPassword,
  onConnectObs,
  onSyncObsStreamKey,
  onToggleStream,
  onToggleRecord,
  onPinDoubt,
  onResolveDoubt,
  onCreatePoll,
  onClosePoll,
}: ClassroomPanelProps) {
  const [tab, setTab] = useState<"doubts" | "polls" | "obs">("doubts");
  const [pollQuestion, setPollQuestion] = useState("Which option is correct?");
  const [pollOptionsText, setPollOptionsText] = useState("A, B, C, D");
  const [creatingPoll, setCreatingPoll] = useState(false);

  const handleLaunchPoll = async (e: React.FormEvent) => {
    e.preventDefault();
    const opts = pollOptionsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!pollQuestion.trim() || opts.length < 2) return;
    setCreatingPoll(true);
    try {
      await onCreatePoll(pollQuestion.trim(), opts);
    } finally {
      setCreatingPoll(false);
    }
  };

  return (
    <aside className="tx-panel">
      <div className="tx-panel-tabs">
        <button
          type="button"
          onClick={() => setTab("doubts")}
          className={`tx-panel-tab ${tab === "doubts" ? "active" : ""}`}
        >
          Doubts ({doubts.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("polls")}
          className={`tx-panel-tab ${tab === "polls" ? "active" : ""}`}
        >
          Polls ({polls.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("obs")}
          className={`tx-panel-tab ${tab === "obs" ? "active" : ""}`}
        >
          OBS / Stream
        </button>
      </div>

      <div className="tx-panel-body">
        {tab === "doubts" && (
          <div className="tx-stack">
            {doubts.length === 0 ? (
              <div className="tx-empty">
                No student doubts yet. Live doubts from the Student Portal will appear here in real time.
              </div>
            ) : (
              doubts.map((d) => (
                <div key={d.id} className="tx-card">
                  <div className="tx-card-meta">
                    <span>{d.student?.user?.name || "Student"}</span>
                    {d.slide?.slideNumber ? <span>Slide #{d.slide.slideNumber}</span> : null}
                  </div>
                  <p className="tx-card-text">{d.question}</p>
                  <div className="tx-card-actions">
                    <button type="button" onClick={() => onPinDoubt(d)} className="tx-btn-sm primary">
                      Show on Board
                    </button>
                    <button type="button" onClick={() => onResolveDoubt(d.id)} className="tx-btn-sm">
                      Resolve
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "polls" && (
          <div className="tx-stack">
            <form onSubmit={handleLaunchPoll} className="tx-card">
              <div className="tx-card-title">Launch Quick Poll</div>
              <input
                value={pollQuestion}
                onChange={(e) => setPollQuestion(e.target.value)}
                placeholder="Poll question..."
                className="tx-input"
              />
              <input
                value={pollOptionsText}
                onChange={(e) => setPollOptionsText(e.target.value)}
                placeholder="Options comma separated (A, B, C, D)"
                className="tx-input"
              />
              <button type="submit" disabled={!schedule || creatingPoll} className="tx-btn-sm primary full">
                {creatingPoll ? "Publishing..." : "Publish Poll to Students"}
              </button>
            </form>

            {polls.map((poll) => {
              const totalVotes = poll.options.reduce(
                (acc, o) => acc + (o._count?.responses ?? o.votes ?? 0),
                0
              );
              return (
                <div key={poll.id} className="tx-card">
                  <div className="tx-card-meta">
                    <span>{poll.isActive ? "LIVE POLL" : "CLOSED"}</span>
                    <span>{totalVotes} votes</span>
                  </div>
                  <p className="tx-card-text">{poll.question}</p>
                  <div className="tx-poll-bars">
                    {poll.options.map((o) => {
                      const count = o._count?.responses ?? o.votes ?? 0;
                      const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                      return (
                        <div key={o.id} className="tx-poll-row">
                          <div className="tx-poll-label">
                            <span>{o.label}</span>
                            <span>
                              {count} ({pct}%)
                            </span>
                          </div>
                          <div className="tx-poll-track">
                            <div className="tx-poll-fill" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {poll.isActive && (
                    <button
                      type="button"
                      onClick={() => onClosePoll(poll.id)}
                      className="tx-btn-sm danger full"
                      style={{ marginTop: 8 }}
                    >
                      Close Poll
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {tab === "obs" && (
          <div className="tx-stack">
            <div className="tx-card">
              <div className="tx-card-title">OBS WebSocket v5</div>
              <div className="tx-status-line">Status: {obsStatus}</div>
              <input
                value={obsUrl}
                onChange={(e) => onChangeObsUrl(e.target.value)}
                placeholder="ws://127.0.0.1:4455"
                className="tx-input"
              />
              <input
                type="password"
                value={obsPassword}
                onChange={(e) => onChangeObsPassword(e.target.value)}
                placeholder="OBS WebSocket Password (optional)"
                className="tx-input"
              />
              <div className="tx-card-actions">
                <button type="button" onClick={onConnectObs} className="tx-btn-sm primary">
                  Connect OBS
                </button>
                <button
                  type="button"
                  onClick={onSyncObsStreamKey}
                  disabled={!schedule?.channel}
                  className="tx-btn-sm"
                >
                  Sync RTMP Key
                </button>
              </div>
              <div className="tx-card-actions" style={{ marginTop: 8 }}>
                <button type="button" onClick={onToggleStream} className={`tx-btn-sm ${isStreaming ? "danger" : "primary"}`}>
                  {isStreaming ? "Stop OBS Stream" : "Start OBS Stream"}
                </button>
                <button type="button" onClick={onToggleRecord} className={`tx-btn-sm ${isRecording ? "danger" : ""}`}>
                  {isRecording ? "Stop Recording" : "Start Recording"}
                </button>
              </div>
            </div>

            {schedule?.channel ? (
              <div className="tx-card">
                <div className="tx-card-title">Admin Dashboard Stream Config</div>
                <div className="tx-kv">
                  <span>Ingest URL</span>
                  <code>{schedule.channel.ingestUrl}</code>
                </div>
                <div className="tx-kv">
                  <span>Stream Key</span>
                  <code>{"•".repeat(12)}{schedule.channel.streamKey.slice(-4)}</code>
                </div>
              </div>
            ) : (
              <div className="tx-empty">Load a class code to see its RTMP Ingest URL & Stream Key.</div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
