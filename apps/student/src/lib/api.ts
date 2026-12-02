import { mockStudentRequest } from "./mockApi";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const USE_MOCK_ONLY = process.env.NEXT_PUBLIC_MOCK_API === "true";

let demoFallbackActive = USE_MOCK_ONLY;
const GET_CACHE = new Map<string, { data: unknown; expiresAt: number }>();
const GET_INFLIGHT = new Map<string, Promise<unknown>>();

export function isStudentDemoMode(): boolean {
  return demoFallbackActive;
}

export function getStudentToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("jkr_student_token");
}

export function setStudentToken(token: string) {
  localStorage.setItem("jkr_student_token", token);
}

export function clearStudentToken() {
  localStorage.removeItem("jkr_student_token");
  localStorage.removeItem("jkr_student_mock_enrollments_v1");
}

export async function studentFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const isRemoteHostUsingLocalhostApi =
    typeof window !== "undefined" &&
    API_BASE.includes("localhost") &&
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1";

  if (USE_MOCK_ONLY || isRemoteHostUsingLocalhostApi) {
    demoFallbackActive = true;
    return mockStudentRequest<T>(path, options);
  }

  const method = (options.method || "GET").toUpperCase();
  const token = getStudentToken();
  const cacheKey = `${token || "anon"}:${path}`;

  if (method === "GET") {
    const cached = GET_CACHE.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }
    const inflight = GET_INFLIGHT.get(cacheKey);
    if (inflight) {
      return inflight as Promise<T>;
    }
  } else {
    GET_CACHE.clear();
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000);
  const runRequest = async (): Promise<T> => {
    try {
      const res = await fetch(`${API_BASE}${path}`, {
        ...options,
        cache: "no-store",
        signal: options.signal ?? controller.signal,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(options.headers || {}),
        },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: res.statusText }));
        let msg = res.statusText || "Request failed";
        if (typeof err?.error === "string") {
          msg = err.error;
        } else if (err?.error?.fieldErrors && typeof err.error.fieldErrors === "object") {
          const firstField = Object.entries(err.error.fieldErrors as Record<string, string[]>)
            .find(([, msgs]) => Array.isArray(msgs) && msgs.length > 0);
          if (firstField) {
            msg = `${firstField[0]}: ${firstField[1][0]}`;
          }
        }
        throw new Error(msg);
      }
      demoFallbackActive = false;
      const json = (await res.json()) as T;
      if (method === "GET") {
        GET_CACHE.set(cacheKey, { data: json, expiresAt: Date.now() + 45_000 });
      }
      return json;
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        throw new Error("Backend request timed out. Please check your connection.");
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
      if (method === "GET") {
        GET_INFLIGHT.delete(cacheKey);
      }
    }
  };

  if (method === "GET") {
    const promise = runRequest();
    GET_INFLIGHT.set(cacheKey, promise);
    return promise;
  }
  return runRequest();
}
