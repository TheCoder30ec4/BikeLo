import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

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
  svg: { createDrawable: (x: unknown) => x, createMotionPath: () => ({}) },
  stagger: () => 0,
}));

import BikeAssembly from "./BikeAssembly";

const REQUIRED = [
  "rear-wheel", "front-wheel", "frame", "swingarm", "fork", "shock-near", "shock-far", "crankcase", "cylinder",
  "carburettor", "air-filter", "kickstarter", "front-sprocket", "rear-sprocket", "chain", "tank", "seat",
  "side-panel", "number-plate", "front-fender", "rear-fender", "headlamp", "headlamp-beam", "gauges", "handlebar",
  "levers", "mirrors", "cables", "exhaust", "exhaust-puffs", "footpegs", "side-stand", "bolts",
  "blueprint-grid", "dimension-lines", "speed-lines",
];

function mockMotion(reduce: boolean) {
  window.matchMedia = ((q: string) => ({ matches: reduce && q.includes("reduce"), addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

describe("BikeAssembly", () => {
  it("renders 25+ named parts inside an accessible replay button", () => {
    mockMotion(false);
    const { container } = render(<BikeAssembly />);
    const btn = screen.getByRole("button", { name: "Replay bike assembly animation" });
    expect(btn.getAttribute("type")).toBe("button");
    expect(container.querySelectorAll("g[data-part]").length).toBeGreaterThanOrEqual(25);
    for (const p of REQUIRED) expect(container.querySelector(`g[data-part="${p}"]`), p).not.toBeNull();
    expect(container.querySelector(".sr-only")?.textContent).toMatch(/again/i);
    expect(anime.createTimeline).toHaveBeenCalledTimes(1);
    expect(anime.tl.play).toHaveBeenCalledTimes(1);
  });

  it("reduced motion shows the final frame and creates no timeline", () => {
    mockMotion(true);
    const { container } = render(<BikeAssembly />);
    expect(anime.createTimeline).not.toHaveBeenCalled();
    expect(container.querySelectorAll("g[data-part]").length).toBeGreaterThanOrEqual(25);
    expect(container.querySelector<SVGElement>("g[data-part='tank']")?.style.opacity).toBe("");
  });

  it("reverts the timeline and clears inline hide on unmount", () => {
    mockMotion(false);
    const { container, unmount } = render(<BikeAssembly />);
    const tank = container.querySelector<SVGElement>("g[data-part='tank']")!;
    expect(tank.style.opacity).toBe("0");
    unmount();
    expect(anime.tl.revert).toHaveBeenCalledTimes(1);
    expect(tank.style.opacity).toBe("");
  });

  it("restarts once per gesture (hover + focus + click), again after the gap", () => {
    mockMotion(false);
    render(<BikeAssembly />);
    const btn = screen.getByRole("button");
    vi.advanceTimersByTime(2000);
    fireEvent.mouseEnter(btn);
    fireEvent.focus(btn);
    fireEvent.click(btn);
    expect(anime.tl.restart).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1000);
    fireEvent.click(btn);
    expect(anime.tl.restart).toHaveBeenCalledTimes(2);
  });

  it("does not restart in the instant after autoplay begins", () => {
    mockMotion(false);
    render(<BikeAssembly />);
    fireEvent.mouseEnter(screen.getByRole("button"));
    expect(anime.tl.restart).not.toHaveBeenCalled();
  });
});
