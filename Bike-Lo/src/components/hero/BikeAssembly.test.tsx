import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const anime = vi.hoisted(() => {
  const tl: Record<string, unknown> = {};
  tl.add = vi.fn(() => tl);
  tl.play = vi.fn();
  tl.restart = vi.fn();
  tl.revert = vi.fn();
  tl.seek = vi.fn();
  return { tl, createTimeline: vi.fn(() => tl) };
});
vi.mock("animejs", () => ({
  createTimeline: anime.createTimeline,
  svg: { createDrawable: (x: unknown) => x },
  stagger: () => 0,
}));

import BikeAssembly from "./BikeAssembly";

const PARTS = ["rear-wheel", "front-wheel", "frame", "fork", "shocks", "engine", "tank", "side-panel", "seat", "headlamp", "exhaust", "fenders", "handlebar", "speed-lines"];

function mockMotion(reduce: boolean) {
  window.matchMedia = ((q: string) => ({ matches: reduce && q.includes("reduce"), addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
}

beforeEach(() => vi.clearAllMocks());

describe("BikeAssembly", () => {
  it("renders every part group with an accessible label", () => {
    mockMotion(false);
    const { container } = render(<BikeAssembly />);
    expect(screen.getByLabelText("Motorcycle assembling animation")).toBeTruthy();
    for (const p of PARTS) expect(container.querySelector(`g[data-part="${p}"]`), p).not.toBeNull();
    expect(anime.createTimeline).toHaveBeenCalledTimes(1);
  });

  it("reduced motion renders final frame without creating a timeline", () => {
    mockMotion(true);
    const { container } = render(<BikeAssembly />);
    expect(anime.createTimeline).not.toHaveBeenCalled();
    expect(container.querySelectorAll("g[data-part]").length).toBe(PARTS.length);
  });

  it("reverts timeline on unmount", () => {
    mockMotion(false);
    render(<BikeAssembly />).unmount();
    expect(anime.tl.revert).toHaveBeenCalled();
  });
});
