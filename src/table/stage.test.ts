import { describe, expect, it } from "vitest";
import type { LogView } from "../../shared/view";
import { captionOf, fitIn, lingerOf, stageScale } from "./stage";

const line = (id: string, kind: LogView["kind"], text = "x"): LogView => ({ id, at: 1, session: null, kind, who: "Nina", text }) as LogView;

describe("a tela da mesa", () => {
  it("cresce com a TV e não encolhe no tablet", () => {
    expect(stageScale(1920, 1080)).toBe(1.5);
    expect(stageScale(1024, 768)).toBe(1);
    expect(stageScale(7680, 4320)).toBe(2.4);
    // Em pé, quem manda é a largura.
    expect(stageScale(1080, 1920)).toBe(1);
  });

  it("a folha cabe inteira, grande quando é curta", () => {
    for (const [w, h] of [[560, 300], [560, 900], [880, 1400]] as const) {
      const k = fitIn(w, h, 1920, 1080);
      expect(w * k).toBeLessThanOrEqual(1920);
      expect(h * k).toBeLessThanOrEqual(1080);
    }
    expect(fitIn(560, 300, 1920, 1080)).toBeGreaterThan(2);
    expect(fitIn(0, 0, 1920, 1080)).toBe(1);
  });

  it("só narração e resumo viram legenda", () => {
    expect(captionOf([line("a", "narracao"), line("b", "rolagem")])?.id).toBe("a");
    expect(captionOf([line("a", "resumo"), line("b", "narracao")])?.id).toBe("b");
    expect(captionOf([line("a", "rolagem"), line("b", "mesa")])).toBeUndefined();
  });

  it("o trecho longo fica mais tempo", () => {
    expect(lingerOf("Chove.")).toBeLessThan(6000);
    expect(lingerOf("x".repeat(600))).toBeGreaterThan(45_000);
  });
});
