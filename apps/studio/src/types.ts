export type BoardTool =
  | "pointer"
  | "pen"
  | "highlighter"
  | "eraser"
  | "line"
  | "rect"
  | "circle"
  | "arrow"
  | "laser";

export type BoardTheme = "dark" | "light" | "grid" | "ruled";

export interface Point {
  x: number;
  y: number;
}

export interface StrokeShape {
  id: string;
  tool: Exclude<BoardTool, "pointer" | "laser">;
  color: string;
  size: number;
  points: Point[];
}

export interface BoardPage {
  id: string;
  slideId?: string;
  slideNumber: number;
  title: string;
  backgroundUrl?: string;
  strokes: StrokeShape[];
  redoStack: StrokeShape[];
}

export interface DoubtItem {
  id: string;
  question: string;
  status?: string;
  slide?: { slideNumber: number } | null;
  student?: { user?: { name?: string } } | null;
  createdAt?: string;
}

export interface PollOption {
  id: string;
  label: string;
  votes?: number;
  _count?: { responses: number };
}

export interface PollItem {
  id: string;
  question: string;
  isActive: boolean;
  options: PollOption[];
}

export interface SchedulePayload {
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
    doubts?: DoubtItem[];
    polls?: PollItem[];
  };
}

declare global {
  interface Window {
    jkrStudio?: {
      obsConnect: (url: string, password?: string) => Promise<{ connected: boolean }>;
      obsSetStream: (action: "start" | "stop") => Promise<{ ok: boolean }>;
      obsSetRecord: (action: "start" | "stop") => Promise<{ ok: boolean }>;
      obsConfigureStream: (ingestUrl: string, streamKey: string) => Promise<{ ok: boolean }>;
      displayDoubtOnMaxhub: (payload: {
        studentName: string;
        slideNumber: number;
        question: string;
      }) => Promise<{ displayed: boolean }>;
      pickPresentation: () => Promise<string | null>;
    };
  }
}
