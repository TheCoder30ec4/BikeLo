import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { BookingDialog } from "./BookingDialog";

const t = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast: t }));

function setup(submit: () => Promise<{ message: string }>) {
  const onOpenChange = vi.fn();
  render(<BookingDialog open onOpenChange={onOpenChange} title="Book" summary="s" defaultName="Asha" defaultPhone="9999999999" submit={submit} />);
  return onOpenChange;
}

describe("BookingDialog", () => {
  it("closes at once, then toasts success when the API resolves", async () => {
    let resolve!: (v: { message: string }) => void;
    const onOpenChange = setup(() => new Promise((r) => (resolve = r)));
    fireEvent.click(screen.getByRole("button", { name: "Send request" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(t.success).not.toHaveBeenCalled();
    resolve({ message: "Request received" });
    await waitFor(() => expect(t.success).toHaveBeenCalledWith("Request received"));
  });
  it("toasts an error on failure", async () => {
    setup(() => Promise.reject(new Error("boom")));
    fireEvent.click(screen.getByRole("button", { name: "Send request" }));
    await waitFor(() => expect(t.error).toHaveBeenCalledWith("boom"));
  });
});
