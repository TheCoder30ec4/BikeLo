import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { BikeAdminControls } from "./BikeAdminControls";
import { validateNewImages, MAX_IMAGE_BYTES } from "./BikeImageManager";
import type { BikeResponse } from "@/types/api";

const auth = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock("@/hooks/use-auth", () => ({ useAuth: () => auth.value }));

const bike = {
  id: "3f2b8c1e-0000-4000-8000-000000000001", make: "Hero", model_name: "Roadster", year: 2021, km_driven: 1, ownership: 1,
  price: 100, insurance: true, is_new: false, description: null, is_ad: false, image_count: 0, created_at: "2024-01-01T00:00:00Z",
  updated_at: null, images: [],
} satisfies BikeResponse;

const view = () => render(<MemoryRouter><BikeAdminControls bike={bike} onChange={() => {}} /></MemoryRouter>);

describe("BikeAdminControls", () => {
  it("shows Edit and Delete to admins", () => {
    auth.value = { user: { role: "admin" } };
    view();
    expect(screen.getByRole("button", { name: "Edit" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Delete" })).toBeDefined();
  });
  it.each([[{ user: { role: "user" } }], [{ user: null }]])("hides controls for non-admins", (a) => {
    auth.value = a;
    view();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("validateNewImages", () => {
  const img = (type = "image/png", size = 10) => new File([new Uint8Array(size)], "a.png", { type });
  it("caps at 6 total, 5MB, image types", () => {
    expect(validateNewImages(4, [img(), img()])).toBeNull();
    expect(validateNewImages(5, [img(), img()])).toMatch(/at most 6/);
    expect(validateNewImages(0, [img("application/pdf")])).toMatch(/not a JPG/);
    expect(validateNewImages(0, [img("image/png", MAX_IMAGE_BYTES + 1)])).toMatch(/5 MB/);
  });
});
