import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AdminUsers from "./AdminUsers";
import type { UserResponse } from "@/types/api";

vi.mock("@/hooks/use-auth", () => ({ useAuth: () => ({ user: { id: "1", email: "boss@example.com", name: "Boss", role: "admin" } }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const api = vi.hoisted(() => ({
  listUsersApi: vi.fn(),
  updateUserRoleApi: vi.fn(),
  setUserStatusApi: vi.fn(),
  deleteUserApi: vi.fn(),
}));
vi.mock("@/services/authService", () => api);

const u = (id: number, email: string, extra: Partial<UserResponse> = {}): UserResponse => ({
  id, name: `U${id}`, email, phone: "9000000000", role: "user", status: "active", ...extra,
});

const view = () => render(<MemoryRouter><AdminUsers /></MemoryRouter>);

beforeEach(() => {
  vi.clearAllMocks();
  api.listUsersApi.mockResolvedValue([u(1, "boss@example.com", { role: "admin" }), u(2, "rider@example.com")]);
});

describe("AdminUsers", () => {
  it("offers no access/delete actions on the signed-in admin's own row", async () => {
    view();
    const rows = await screen.findAllByTestId("user-row");
    expect(within(rows[0]).queryByRole("button", { name: "Delete" })).toBeNull();
    expect(within(rows[0]).queryByRole("button", { name: "Remove access" })).toBeNull();
    expect(within(rows[1]).getByRole("button", { name: "Delete" })).toBeDefined();
  });

  it("removes and shows access state", async () => {
    api.setUserStatusApi.mockResolvedValue(u(2, "rider@example.com", { status: "inactive" }));
    view();
    const rows = await screen.findAllByTestId("user-row");
    fireEvent.click(within(rows[1]).getByRole("button", { name: "Remove access" }));
    await waitFor(() => expect(api.setUserStatusApi).toHaveBeenCalledWith(2, "inactive"));
    expect(await within(rows[1]).findByRole("button", { name: "Restore access" })).toBeDefined();
    expect(within(rows[1]).getByText("No access")).toBeDefined();
  });

  it("deletes only after confirmation", async () => {
    api.deleteUserApi.mockResolvedValue({ message: "ok" });
    view();
    const rows = await screen.findAllByTestId("user-row");
    fireEvent.click(within(rows[1]).getByRole("button", { name: "Delete" }));
    expect(api.deleteUserApi).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole("button", { name: "Delete user" }));
    await waitFor(() => expect(api.deleteUserApi).toHaveBeenCalledWith(2));
    await waitFor(() => expect(screen.getAllByTestId("user-row")).toHaveLength(1));
  });
});
