import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

vi.mock("@/services/bikeService", async (orig) => ({
  ...(await orig<typeof import("@/services/bikeService")>()),
  getBikes: vi.fn(),
}));

// jsdom has no IntersectionObserver; motion's whileInView needs one.
vi.stubGlobal(
  "IntersectionObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

import { getBikes } from "@/services/bikeService";
import PopularBikes from "@/components/PopularBikes";

const view = () =>
  render(
    <MemoryRouter>
      <PopularBikes />
    </MemoryRouter>,
  );

describe("PopularBikes", () => {
  it("shows a bike from the API", async () => {
    vi.mocked(getBikes).mockResolvedValue([
      { id: 7, make: "KTM", model_name: "Duke 390", year: 2021, price: "190000", km_driven: 12000, images: [] },
    ] as never);
    view();
    expect(await screen.findByText("KTM Duke 390")).toBeTruthy();
  });

  it("shows the empty state", async () => {
    vi.mocked(getBikes).mockResolvedValue([]);
    view();
    expect(await screen.findByText(/No bikes are listed/)).toBeTruthy();
  });

  it("shows the error state", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(getBikes).mockRejectedValue(new Error("down"));
    view();
    expect(await screen.findByRole("alert")).toBeTruthy();
  });
});
