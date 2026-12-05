import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import Auth from "./Auth";

const signup = vi.hoisted(() => vi.fn());
const login = vi.hoisted(() => vi.fn());
const resendOtpApi = vi.hoisted(() => vi.fn());
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ login, signup }),
}));
vi.mock("@/services/authService", () => ({ resendOtpApi }));

function Where() {
  const loc = useLocation();
  return <div data-testid="where">{loc.pathname + loc.search}</div>;
}

describe("signup", () => {
  it("navigates to /verify-otp?email=... after account creation", async () => {
    signup.mockResolvedValue({ message: "sent", email: "rider@example.com" });
    render(
      <MemoryRouter initialEntries={["/signup"]}>
        <Routes>
          <Route path="/signup" element={<Auth />} />
          <Route path="/verify-otp" element={<Where />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText("Full Name"), { target: { value: "Rider One" } });
    fireEvent.change(screen.getAllByLabelText("Email").find((el) => el.id === "signup-email")!, {
      target: { value: "rider@example.com" },
    });
    fireEvent.change(document.getElementById("signup-password")!, { target: { value: "password123" } });
    fireEvent.change(document.getElementById("signup-confirm")!, { target: { value: "password123" } });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() => expect(screen.getByTestId("where").textContent).toBe("/verify-otp?email=rider%40example.com"));
    expect(signup).toHaveBeenCalledWith("Rider One", "rider@example.com", "password123", "");
  });

  it("shows the name error when the name is empty", async () => {
    render(
      <MemoryRouter initialEntries={["/signup"]}>
        <Routes>
          <Route path="/signup" element={<Auth />} />
        </Routes>
      </MemoryRouter>
    );
    fireEvent.submit(screen.getByLabelText("Full Name").closest("form")!);
    expect(await screen.findByText("Full name is required")).toBeDefined();
  });
});

describe("login of an unverified account", () => {
  it("sends a fresh code, then opens /verify-otp", async () => {
    login.mockRejectedValue(new Error("User not verified"));
    resendOtpApi.mockResolvedValue({ message: "sent" });
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route path="/login" element={<Auth />} />
          <Route path="/verify-otp" element={<Where />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(document.getElementById("login-email")!, { target: { value: "old@example.com" } });
    fireEvent.change(document.getElementById("login-password")!, { target: { value: "password123" } });
    fireEvent.submit(document.getElementById("login-email")!.closest("form")!);

    await waitFor(() => expect(screen.getByTestId("where").textContent).toBe("/verify-otp?email=old%40example.com"));
    expect(resendOtpApi).toHaveBeenCalledWith("old@example.com");
  });
});
