/**
 * Resolve the API base URL. VITE_API_URL wins; the localhost fallback is dev-only.
 * In a production build without VITE_API_URL we use same-origin relative URLs.
 */
export function resolveApiBase(env: { VITE_API_URL?: string; DEV?: boolean }): string {
  const configured = env.VITE_API_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  return env.DEV ? "http://localhost:8000" : "";
}

export const API_BASE = resolveApiBase(import.meta.env);

const ACCESS_TOKEN_KEY = "2trueprice_access_token";
const REFRESH_TOKEN_KEY = "2trueprice_refresh_token";
const USER_STORAGE_KEY = "2trueprice_user";

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

/** Persist access and refresh tokens in localStorage (client-side). Call after login. */
export function setTokens(access: string, refresh: string): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, access);
  localStorage.setItem(REFRESH_TOKEN_KEY, refresh);
}

export function clearTokens(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

/** Turn an API error body ({detail: string | [{msg}]}) into a message. */
function errorMessage(data: unknown, res: Response): string {
  const detail = (data as { detail?: unknown } | null)?.detail;
  if (typeof detail === "string" && detail) return detail;
  if (Array.isArray(detail) && detail.length) {
    return detail
      .map((e) => (typeof e === "string" ? e : ((e as { msg?: string })?.msg ?? "Invalid value")))
      .join(", ");
  }
  return res.statusText || `Request failed (${res.status})`;
}

/** Read a JSON response; throws Error(detail) on non-2xx. 204 / empty body gives {}. */
export async function parseJson<T = unknown>(res: Response): Promise<T> {
  const text = await res.text();
  let data: unknown = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      if (res.ok) throw new Error("Unexpected response from the server.");
    }
  }
  if (!res.ok) throw new Error(errorMessage(data, res));
  return data as T;
}

let refreshPromise: Promise<string> | null = null;

/** Exchange the refresh token for new tokens. Concurrent callers share one request. */
export function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const refresh = getRefreshToken();
      if (!refresh) throw new Error("No refresh token");
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refresh }),
      });
      const data = await parseJson<{ access_token: string; refresh_token: string }>(res);
      setTokens(data.access_token, data.refresh_token);
      return data.access_token;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

function redirectToLogin(): void {
  const path = window.location.pathname;
  if (path !== "/login" && path !== "/signup") window.location.assign("/login");
}

function send(url: string, options: RequestInit, token: string | null): Promise<Response> {
  const headers = new Headers(options.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return fetch(url, { ...options, headers });
}

/**
 * fetch with the bearer token. On 401 try one refresh and retry once;
 * if that fails clear the session and (unless redirect=false) go to /login.
 */
export async function fetchWithAuth(
  path: string,
  options: RequestInit = {},
  { redirect = true }: { redirect?: boolean } = {}
): Promise<Response> {
  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
  const res = await send(url, options, getAccessToken());
  if (res.status !== 401 || !getRefreshToken()) return res;

  try {
    const token = await refreshAccessToken();
    const retry = await send(url, options, token);
    if (retry.status !== 401) return retry;
  } catch {
    // fall through to session reset
  }
  clearTokens();
  if (redirect) redirectToLogin();
  return res;
}
