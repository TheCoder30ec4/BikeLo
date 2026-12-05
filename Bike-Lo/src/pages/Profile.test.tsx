import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Profile from "./Profile";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
const api = vi.hoisted(() => ({ meApi: vi.fn(), deleteMyAccountApi: vi.fn() }));

const authValue = vi.hoisted(() => ({
  user: { id: "2", email: "rider@example.com", name: "Rider", role: "user" },
  isAuthenticated: true,
  logout: vi.fn(),
}));
vi.mock("@/hooks/use-auth", () => ({ useAuth: () => authValue }));
vi.mock("sonner", () => ({ toast }));
vi.mock("@/services/authService", () => api);

const view = () =>
  render(
    <MemoryRouter initialEntries={["/profile"]}>
      <Routes>
        <Route path="/profile" element={<Profile />} />
        <Route path="/" element={<p>home page</p>} />
      </Routes>
    </MemoryRouter>,
  );

const openDialog = async () => {
  fireEvent.click(await screen.findByRole("button", { name: "Delete account" }));
  return screen.getByRole("button", { name: "Delete my account" });
};

beforeEach(() => {
  vi.clearAllMocks();
  authValue.logout.mockResolvedValue(undefined);
  api.meApi.mockResolvedValue({ id: 2, name: "Rider", email: "rider@example.com", phone: "9000000000", role: "user", status: "active" });
});

describe("Profile danger zone", () => {
  it("links to the policy and needs DELETE typed before confirming", async () => {
    view();
    expect((await screen.findByRole("link", { name: "account deletion policy" })).getAttribute("href")).toBe("/account-deletion");
    const confirm = await openDialog();
    expect((confirm as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Type DELETE to confirm"), { target: { value: "delete" } });
    expect((confirm as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Type DELETE to confirm"), { target: { value: "DELETE" } });
    expect((confirm as HTMLButtonElement).disabled).toBe(false);
    expect(api.deleteMyAccountApi).not.toHaveBeenCalled();
  });

  it("deletes, logs out and goes home", async () => {
    api.deleteMyAccountApi.mockResolvedValue({ message: "ok" });
    view();
    const confirm = await openDialog();
    fireEvent.change(screen.getByLabelText("Type DELETE to confirm"), { target: { value: "DELETE" } });
    fireEvent.click(confirm);
    await waitFor(() => expect(api.deleteMyAccountApi).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(authValue.logout).toHaveBeenCalled());
    expect(toast.success).toHaveBeenCalled();
    expect(await screen.findByText("home page")).toBeDefined();
  });

  it("shows the server error and stays signed in", async () => {
    api.deleteMyAccountApi.mockRejectedValue(new Error("Cannot delete the last admin"));
    view();
    const confirm = await openDialog();
    fireEvent.change(screen.getByLabelText("Type DELETE to confirm"), { target: { value: "DELETE" } });
    fireEvent.click(confirm);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Cannot delete the last admin"));
    expect(authValue.logout).not.toHaveBeenCalled();
  });
});
