import { describe, it, expect, vi, beforeEach } from "vitest";
import { fetchWithAuth, resolveApiBase, setTokens, getAccessToken, getRefreshToken } from "./api";

function json(status: number, body: unknown = {}) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

describe("resolveApiBase", () => {
  it("prefers VITE_API_URL and trims trailing slashes", () => {
    expect(resolveApiBase({ VITE_API_URL: "https://api.example.com/", DEV: false })).toBe("https://api.example.com");
  });

  it("falls back to localhost only in dev", () => {
    expect(resolveApiBase({ DEV: true })).toBe("http://localhost:8000");
    expect(resolveApiBase({ DEV: false })).toBe("");
  });

  it("never falls back to 0.0.0.0", () => {
    expect(resolveApiBase({ DEV: true })).not.toContain("0.0.0.0");
    expect(resolveApiBase({ VITE_API_URL: "  ", DEV: false })).not.toContain("0.0.0.0");
  });
});

describe("fetchWithAuth", () => {
  const assign = vi.fn();

  beforeEach(() => {
    assign.mockReset();
    vi.stubGlobal("location", { pathname: "/profile", assign });
    setTokens("old-access", "old-refresh");
  });

  it("refreshes once on 401 (single-flight) and retries each request with the new token", async () => {
    const calls: { url: string; auth: string | null }[] = [];
    let refreshCalls = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        const auth = new Headers(init?.headers).get("Authorization");
        calls.push({ url, auth });
        if (url.endsWith("/auth/refresh")) {
          refreshCalls++;
          await new Promise((r) => setTimeout(r, 10));
          return json(200, { access_token: "new-access", refresh_token: "new-refresh", token_type: "bearer" });
        }
        return auth === "Bearer new-access" ? json(200, { ok: true }) : json(401, { detail: "expired" });
      })
    );

    const results = await Promise.all([fetchWithAuth("/a"), fetchWithAuth("/b"), fetchWithAuth("/c")]);

    expect(results.map((r) => r.status)).toEqual([200, 200, 200]);
    expect(refreshCalls).toBe(1);
    expect(getAccessToken()).toBe("new-access");
    expect(getRefreshToken()).toBe("new-refresh");
    expect(calls.filter((c) => c.auth === "Bearer new-access")).toHaveLength(3);
    expect(assign).not.toHaveBeenCalled();
  });

  it("clears tokens and redirects to /login when the refresh fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        url.endsWith("/auth/refresh") ? json(401, { detail: "Invalid refresh token" }) : json(401, { detail: "expired" })
      )
    );

    const res = await fetchWithAuth("/auth/me");

    expect(res.status).toBe(401);
    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
    expect(assign).toHaveBeenCalledWith("/login");
  });

  it("does not redirect when redirect is false", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => json(401, { detail: "expired" }))
    );
    await fetchWithAuth("/auth/me", {}, { redirect: false });
    expect(assign).not.toHaveBeenCalled();
    expect(getAccessToken()).toBeNull();
  });

  it("retries only once when the retried request is still 401", async () => {
    const fetchMock = vi.fn(async (url: string) =>
      url.endsWith("/auth/refresh")
        ? json(200, { access_token: "n", refresh_token: "r", token_type: "bearer" })
        : json(401, { detail: "nope" })
    );
    vi.stubGlobal("fetch", fetchMock);

    await fetchWithAuth("/x");

    // original + refresh + one retry
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(assign).toHaveBeenCalledWith("/login");
  });
});
