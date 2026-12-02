import { mockApiRequest } from "./mockApi";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const USE_MOCK_ONLY = process.env.NEXT_PUBLIC_MOCK_API === "true";

let demoFallbackActive = USE_MOCK_ONLY;

export function isDemoMode(): boolean {
  return demoFallbackActive;
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("jkr_admin_token");
}

export function setToken(token: string) {
  localStorage.setItem("jkr_admin_token", token);
}

export function clearToken() {
  localStorage.removeItem("jkr_admin_token");
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (USE_MOCK_ONLY) {
    demoFallbackActive = true;
    return mockApiRequest<T>(path, options);
  }

  const token = getToken();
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
      return mockApiRequest<T>(path, options);
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}
