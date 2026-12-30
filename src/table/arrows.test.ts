import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Arrows } from "./arrows";

describe("setas do teclado", () => {
  let steps: string[];
  let arrows: Arrows;
  beforeEach(() => {
    vi.useFakeTimers();
    steps = [];
    arrows = new Arrows((right, down) => steps.push(`${right},${down}`));
  });
  afterEach(() => vi.useRealTimers());

  it("um toque é um passo, mesmo solto antes de o passo sair", () => {
    expect(arrows.press("ArrowRight")).toBe(true);
    arrows.lift("ArrowRight");
    vi.advanceTimersByTime(1000);
    expect(steps).toEqual(["1,0"]);
  });
  it("duas juntas andam na diagonal, e não um passo para cada lado", () => {
    arrows.press("ArrowUp");
    vi.advanceTimersByTime(20);
    arrows.press("ArrowLeft");
    vi.advanceTimersByTime(60);
    arrows.lift("ArrowUp");
    arrows.lift("ArrowLeft");
    vi.advanceTimersByTime(1000);
    expect(steps).toEqual(["-1,-1"]);
  });
  it("segurar continua andando; soltar para", () => {
    arrows.press("ArrowDown");
    vi.advanceTimersByTime(200);
    expect(steps).toHaveLength(1);
    vi.advanceTimersByTime(400);
    expect(steps).toHaveLength(4);
    arrows.lift("ArrowDown");
    vi.advanceTimersByTime(1000);
    expect(steps).toHaveLength(4);
  });
  it("quem bate rápido não perde passo", () => {
    for (let i = 0; i < 4; i++) {
      arrows.press("ArrowRight");
      vi.advanceTimersByTime(60);
      arrows.lift("ArrowRight");
      vi.advanceTimersByTime(60);
    }
    vi.advanceTimersByTime(1000);
    expect(steps).toHaveLength(4);
  });
  it("lados opostos se anulam, a repetição do sistema não conta e outra tecla não é daqui", () => {
    arrows.press("ArrowLeft");
    arrows.press("ArrowRight");
    vi.advanceTimersByTime(100);
    arrows.clear();
    expect(arrows.press("ArrowUp", true)).toBe(true);
    vi.advanceTimersByTime(1000);
    expect(steps).toEqual([]);
    expect(arrows.press("n")).toBe(false);
  });
});
