import React, { useEffect, useRef, useState } from "react";
import type { BoardPage, BoardTheme, BoardTool, DoubtItem, Point, StrokeShape } from "../types";

interface WhiteboardCanvasProps {
  page: BoardPage;
  pageIndex: number;
  totalPages: number;
  boardTheme: BoardTheme;
  pinnedDoubt: DoubtItem | null;
  onUnpinDoubt: () => void;
  onChangeTheme: (theme: BoardTheme) => void;
  onUpdatePage: (updater: (prev: BoardPage) => BoardPage) => void;
  onPrevPage: () => void;
  onNextPage: () => void;
  onAddBlankPage: () => void;
  onImportSlides: (files: FileList) => void;
}

const COLORS = ["#FFFFFF", "#B5EB00", "#873BFA", "#38BDF8", "#FACC15", "#FF4D6D", "#15121C"];
const SIZES = [3, 6, 12, 22];

function drawArrowHead(ctx: CanvasRenderingContext2D, from: Point, to: Point, size: number) {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const headLen = Math.max(12, size * 3);
  ctx.beginPath();
  ctx.moveTo(to.x, to.y);
  ctx.lineTo(to.x - headLen * Math.cos(angle - Math.PI / 6), to.y - headLen * Math.sin(angle - Math.PI / 6));
  ctx.moveTo(to.x, to.y);
  ctx.lineTo(to.x - headLen * Math.cos(angle + Math.PI / 6), to.y - headLen * Math.sin(angle + Math.PI / 6));
  ctx.stroke();
}

function renderStroke(ctx: CanvasRenderingContext2D, stroke: StrokeShape, theme: BoardTheme) {
  if (stroke.points.length === 0) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (stroke.tool === "eraser") {
    ctx.globalCompositeOperation = "destination-out";
    ctx.strokeStyle = "rgba(0,0,0,1)";
    ctx.lineWidth = stroke.size * 2.4;
  } else if (stroke.tool === "highlighter") {
    ctx.globalAlpha = 0.32;
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = stroke.size * 3.2;
  } else {
    ctx.strokeStyle = stroke.color === "#FFFFFF" && theme !== "dark" ? "#15121C" : stroke.color;
    ctx.lineWidth = stroke.size;
  }

  const pts = stroke.points;
  const start = pts[0];
  const end = pts[pts.length - 1];

  if (stroke.tool === "pen" || stroke.tool === "highlighter" || stroke.tool === "eraser") {
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    if (pts.length === 1) {
      ctx.lineTo(start.x + 0.1, start.y + 0.1);
    } else {
      for (let i = 1; i < pts.length - 1; i++) {
        const midX = (pts[i].x + pts[i + 1].x) / 2;
        const midY = (pts[i].y + pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
      }
      ctx.lineTo(end.x, end.y);
    }
    ctx.stroke();
  } else if (stroke.tool === "line") {
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
  } else if (stroke.tool === "arrow") {
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    drawArrowHead(ctx, start, end, stroke.size);
  } else if (stroke.tool === "rect") {
    ctx.strokeRect(start.x, start.y, end.x - start.x, end.y - start.y);
  } else if (stroke.tool === "circle") {
    const rx = Math.abs(end.x - start.x) / 2;
    const ry = Math.abs(end.y - start.y) / 2;
    const cx = (start.x + end.x) / 2;
    const cy = (start.y + end.y) / 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export default function WhiteboardCanvas({
  page,
  pageIndex,
  totalPages,
  boardTheme,
  pinnedDoubt,
  onUnpinDoubt,
  onChangeTheme,
  onUpdatePage,
  onPrevPage,
  onNextPage,
  onAddBlankPage,
  onImportSlides,
}: WhiteboardCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [tool, setTool] = useState<BoardTool>("pen");
  const [color, setColor] = useState<string>("#B5EB00");
  const [size, setSize] = useState<number>(4);
  const [activeStroke, setActiveStroke] = useState<StrokeShape | null>(null);
  const [laserTrail, setLaserTrail] = useState<Point[]>([]);

  // Resize canvas cleanly to match container
  useEffect(() => {
    const syncSize = () => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;
      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncSize();
    const obs = new ResizeObserver(syncSize);
    if (containerRef.current) obs.observe(containerRef.current);
    return () => obs.disconnect();
  }, []);

  // Re-render strokes whenever page or activeStroke changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);

    for (const s of page.strokes) {
      renderStroke(ctx, s, boardTheme);
    }
    if (activeStroke) {
      renderStroke(ctx, activeStroke, boardTheme);
    }

    if (laserTrail.length > 1) {
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = "#FF3B30";
      ctx.shadowColor = "#FF3B30";
      ctx.shadowBlur = 12;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(laserTrail[0].x, laserTrail[0].y);
      for (let i = 1; i < laserTrail.length; i++) {
        ctx.lineTo(laserTrail[i].x, laserTrail[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }
  }, [page.strokes, activeStroke, laserTrail, boardTheme]);

  // Fade laser trail automatically
  useEffect(() => {
    if (laserTrail.length === 0) return;
    const timer = window.setTimeout(() => {
      setLaserTrail((prev) => prev.slice(2));
    }, 60);
    return () => window.clearTimeout(timer);
  }, [laserTrail]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (tool === "pointer") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    if (tool === "laser") {
      setLaserTrail([pt]);
      return;
    }
    setActiveStroke({
      id: `${Date.now()}-${Math.random()}`,
      tool,
      color,
      size,
      points: [pt],
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getPoint(e);
    if (tool === "laser" && e.buttons > 0) {
      setLaserTrail((prev) => [...prev.slice(-18), pt]);
      return;
    }
    if (!activeStroke) return;
    setActiveStroke((prev) => (prev ? { ...prev, points: [...prev.points, pt] } : null));
  };

  const handlePointerUp = () => {
    if (!activeStroke) return;
    const finalized = activeStroke;
    setActiveStroke(null);
    onUpdatePage((prev) => ({
      ...prev,
      strokes: [...prev.strokes, finalized],
      redoStack: [],
    }));
  };

  const handleUndo = () => {
    onUpdatePage((prev) => {
      if (prev.strokes.length === 0) return prev;
      const last = prev.strokes[prev.strokes.length - 1];
      return {
        ...prev,
        strokes: prev.strokes.slice(0, -1),
        redoStack: [...prev.redoStack, last],
      };
    });
  };

  const handleRedo = () => {
    onUpdatePage((prev) => {
      if (prev.redoStack.length === 0) return prev;
      const next = prev.redoStack[prev.redoStack.length - 1];
      return {
        ...prev,
        strokes: [...prev.strokes, next],
        redoStack: prev.redoStack.slice(0, -1),
      };
    });
  };

  const handleClear = () => {
    onUpdatePage((prev) => ({ ...prev, strokes: [], redoStack: [] }));
  };

  const handleExportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const out = document.createElement("canvas");
    out.width = canvas.width;
    out.height = canvas.height;
    const ctx = out.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = boardTheme === "dark" ? "#0E1117" : "#FFFFFF";
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas, 0, 0);
    const link = document.createElement("a");
    link.download = `${page.title.replace(/\s+/g, "_")}_slide_${page.slideNumber}.png`;
    link.href = out.toDataURL("image/png");
    link.click();
  };

  const boardBgStyle: React.CSSProperties =
    boardTheme === "dark"
      ? { background: "#0E1117" }
      : boardTheme === "grid"
      ? {
          backgroundColor: "#FFFFFF",
          backgroundImage:
            "linear-gradient(to right, rgba(135,59,250,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(135,59,250,0.12) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }
      : boardTheme === "ruled"
      ? {
          backgroundColor: "#FFFDF7",
          backgroundImage: "linear-gradient(to bottom, rgba(56,189,248,0.22) 1px, transparent 1px)",
          backgroundSize: "100% 34px",
        }
      : { background: "#FFFFFF" };

  return (
    <div className="tx-board-wrap">
      {/* Canvas Stage */}
      <div ref={containerRef} className="tx-stage" style={boardBgStyle}>
        {page.backgroundUrl && (
          <img
            src={page.backgroundUrl}
            alt={page.title}
            className="tx-slide-bg"
            draggable={false}
          />
        )}

        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="tx-canvas"
          style={{ cursor: tool === "pointer" ? "default" : "crosshair" }}
        />

        {/* Top-left Slide Badge */}
        <div className="tx-slide-pill">
          <span>
            Slide {pageIndex + 1} / {totalPages}
          </span>
          <span className="tx-slide-title">• {page.title}</span>
        </div>

        {/* Pinned Doubt Overlay on Board */}
        {pinnedDoubt && (
          <div className="tx-pinned-doubt">
            <div className="tx-pinned-head">
              <span>
                PINNED DOUBT • {pinnedDoubt.student?.user?.name || "Student"}
                {pinnedDoubt.slide?.slideNumber ? ` (Slide #${pinnedDoubt.slide.slideNumber})` : ""}
              </span>
              <button type="button" onClick={onUnpinDoubt} className="tx-icon-mini">
                ✕
              </button>
            </div>
            <p className="tx-pinned-body">{pinnedDoubt.question}</p>
          </div>
        )}
      </div>

      {/* Bottom TeacherX Floating Dock */}
      <div className="tx-dock">
        {/* Slide Navigation */}
        <div className="tx-dock-group">
          <button type="button" onClick={onPrevPage} disabled={pageIndex === 0} className="tx-btn-tool" title="Previous Slide">
            ◀
          </button>
          <span className="tx-page-count">
            {pageIndex + 1}/{totalPages}
          </span>
          <button
            type="button"
            onClick={onNextPage}
            disabled={pageIndex >= totalPages - 1}
            className="tx-btn-tool"
            title="Next Slide"
          >
            ▶
          </button>
          <button type="button" onClick={onAddBlankPage} className="tx-btn-tool" title="Add Blank Board Page">
            + Page
          </button>
        </div>

        <div className="tx-divider" />

        {/* Drawing Tools */}
        <div className="tx-dock-group">
          {(
            [
              ["pointer", "Cursor"],
              ["pen", "Pen"],
              ["highlighter", "Highlight"],
              ["eraser", "Eraser"],
              ["line", "Line"],
              ["arrow", "Arrow"],
              ["rect", "Box"],
              ["circle", "Circle"],
              ["laser", "Laser"],
            ] as [BoardTool, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTool(id)}
              className={`tx-btn-tool ${tool === id ? "active" : ""}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="tx-divider" />

        {/* Colors & Sizes */}
        <div className="tx-dock-group">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setColor(c);
                if (tool === "eraser" || tool === "pointer") setTool("pen");
              }}
              className={`tx-swatch ${color === c ? "active" : ""}`}
              style={{ background: c }}
              title={c}
            />
          ))}
          <select
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
            className="tx-select-mini"
            title="Stroke Size"
          >
            {SIZES.map((s) => (
              <option key={s} value={s}>
                {s}px
              </option>
            ))}
          </select>
        </div>

        <div className="tx-divider" />

        {/* History, Theme & Export */}
        <div className="tx-dock-group">
          <button type="button" onClick={handleUndo} disabled={page.strokes.length === 0} className="tx-btn-tool">
            Undo
          </button>
          <button type="button" onClick={handleRedo} disabled={page.redoStack.length === 0} className="tx-btn-tool">
            Redo
          </button>
          <button type="button" onClick={handleClear} className="tx-btn-tool">
            Clear
          </button>
          <select
            value={boardTheme}
            onChange={(e) => onChangeTheme(e.target.value as BoardTheme)}
            className="tx-select-mini"
            title="Board Background"
          >
            <option value="dark">Dark Board</option>
            <option value="light">White Board</option>
            <option value="grid">Math Grid</option>
            <option value="ruled">Ruled Paper</option>
          </select>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onImportSlides(e.target.files);
                e.target.value = "";
              }
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="tx-btn-tool accent"
            title="Import Slide Images"
          >
            + Slides
          </button>
          <button type="button" onClick={handleExportPng} className="tx-btn-tool" title="Save Annotated Slide PNG">
            Save PNG
          </button>
        </div>
      </div>
    </div>
  );
}
