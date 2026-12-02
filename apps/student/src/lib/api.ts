import { mockStudentRequest } from "./mockApi";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const USE_MOCK_ONLY = process.env.NEXT_PUBLIC_MOCK_API === "true";

let demoFallbackActive = USE_MOCK_ONLY;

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
  if (USE_MOCK_ONLY) {
    demoFallbackActive = true;
    return mockStudentRequest<T>(path, options);
  }

  const token = getStudentToken();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);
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
      throw new Error(typeof err.error === "string" ? err.error : "Request failed");
    }
    return res.json() as Promise<T>;
  } catch (err) {
    if (err instanceof TypeError || (err instanceof DOMException && err.name === "AbortError")) {
      demoFallbackActive = true;
      return mockStudentRequest<T>(path, options);
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}
