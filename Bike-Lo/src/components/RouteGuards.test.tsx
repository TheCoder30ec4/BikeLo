import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { RequireAdmin, RequireAuth } from "./RouteGuards";

const auth = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock("@/hooks/use-auth", () => ({ useAuth: () => auth.value }));

function renderGuard(guard: "admin" | "auth") {
  const Guard = guard === "admin" ? RequireAdmin : RequireAuth;
  return render(
    <MemoryRouter initialEntries={["/admin"]}>
      <Routes>
        <Route path="/admin" element={<Guard><div>secret</div></Guard>} />
        <Route path="/login" element={<div>login page</div>} />
        <Route path="/" element={<div>home page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("RequireAdmin", () => {
  it("waits for auth loading instead of redirecting", () => {
    auth.value = { isLoading: true, isAuthenticated: false, user: null };
    renderGuard("admin");
    expect(screen.queryByText("login page")).toBeNull();
    expect(screen.queryByText("home page")).toBeNull();
    expect(screen.queryByText("secret")).toBeNull();
    expect(screen.getByRole("status")).toBeDefined();
  });

  it("redirects guests to /login once loaded", () => {
    auth.value = { isLoading: false, isAuthenticated: false, user: null };
    renderGuard("admin");
    expect(screen.getByText("login page")).toBeDefined();
  });

  it("redirects non-admins home", () => {
    auth.value = { isLoading: false, isAuthenticated: true, user: { role: "user" } };
    renderGuard("admin");
    expect(screen.getByText("home page")).toBeDefined();
  });

  it("renders children for admins", () => {
    auth.value = { isLoading: false, isAuthenticated: true, user: { role: "admin" } };
    renderGuard("admin");
    expect(screen.getByText("secret")).toBeDefined();
  });
});

describe("RequireAuth", () => {
  it("waits for loading, then redirects guests", () => {
    auth.value = { isLoading: true, isAuthenticated: false, user: null };
    const { unmount } = renderGuard("auth");
    expect(screen.queryByText("login page")).toBeNull();
    unmount();
    auth.value = { isLoading: false, isAuthenticated: false, user: null };
    renderGuard("auth");
    expect(screen.getByText("login page")).toBeDefined();
  });
});
