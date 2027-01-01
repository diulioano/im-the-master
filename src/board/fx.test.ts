import { describe, expect, it } from "vitest";
import { EFFECT_FORMS, EFFECT_KINDS, EFFECT_STYLE, type EffectForm, type EffectKind } from "../../shared/effects";
import { AREA_SHAPES, type Strike } from "../../shared/srd";
import { play } from "../ui/sound";
import { attackerPose, isThemed, paintAreaSwing, paintSwing, swingTimes, type Swing } from "./fx";

/** Canvas mínimo que confere se nenhuma coordenada vira NaN ou Infinity. */
function fakeCtx() {
  let ops = 0;
  const check = (...nums: number[]) => {
    for (const n of nums) {
      if (!Number.isFinite(n)) throw new Error(`coordenada inválida: ${n}`);
    }
    ops++;
  };
  const ctx = {
    save: () => ops++,
    restore: () => ops++,
    translate: (x: number, y: number) => check(x, y),
    rotate: (a: number) => check(a),
    scale: (x: number, y: number) => check(x, y),
    beginPath: () => ops++,
    closePath: () => ops++,
    moveTo: (x: number, y: number) => check(x, y),
    lineTo: (x: number, y: number) => check(x, y),
    quadraticCurveTo: (a: number, b: number, c: number, d: number) => check(a, b, c, d),
    bezierCurveTo: (a: number, b: number, c: number, d: number, e: number, f: number) => check(a, b, c, d, e, f),
    ellipse: (x: number, y: number, rx: number, ry: number, r: number, s: number, e: number) => check(x, y, rx, ry, r, s, e),
    arc: (x: number, y: number, r: number, s: number, e: number) => check(x, y, r, s, e),
    rect: (x: number, y: number, w: number, h: number) => check(x, y, w, h),
    fillRect: (x: number, y: number, w: number, h: number) => check(x, y, w, h),
    fill: () => ops++,
    stroke: () => ops++,
    clip: () => ops++,
    setLineDash: () => ops++,
    globalAlpha: 1,
    lineWidth: 1,
    lineCap: "round",
    lineJoin: "round",
    fillStyle: "",
    strokeStyle: "",
    shadowColor: "",
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, ops: () => ops };
}

describe("animações no tabuleiro (src/board/fx.ts)", () => {
  it("arma encantada golpeia como arma, na cor do elemento", () => {
    const strikes: Strike[] = ["corte", "estocada", "impacto", "garra", "mordida", "flecha", "arremesso"];
    for (const strike of strikes) {
      const times = swingTimes(strike, 3, false);
      const swing: Swing = { by: "a", to: "b", strike, kind: "fogo", at: 1000, ...times, crit: null, color: EFFECT_STYLE.fogo.color, seed: 7, area: null };
      expect(isThemed(swing), strike).toBe(false);
      for (const t of [0, times.impact - 30, times.impact + 90, times.ms]) {
        const { ctx, ops } = fakeCtx();
        paintSwing(ctx, swing, 1000 + t, { from: [120, 120], to: [300, 210], size: 56 }, false);
        expect(ops()).toBeGreaterThan(0);
      }
    }
    expect(isThemed({ kind: "fogo", strike: "magia" })).toBe(true);
    expect(isThemed({ kind: "fogo", strike: "garra", form: "area" })).toBe(true);
    expect(isThemed({ strike: "magia" })).toBe(false);
  });
  it("renderiza todas as combinações de 19 temas × 7 formas em movimento e em modo calmo sem erro", () => {
    for (const kind of EFFECT_KINDS) {
      for (const form of EFFECT_FORMS) {
        const times = swingTimes("magia", 4, form === "area", form);
        expect(times.ms).toBeGreaterThan(0);
        expect(times.impact).toBeGreaterThanOrEqual(0);
        expect(times.impact).toBeLessThanOrEqual(times.ms);

        const swing: Swing = {
          by: "a",
          to: "b",
          strike: "magia",
          kind,
          form,
          at: 1000,
          ...times,
          crit: null,
          color: EFFECT_STYLE[kind].color,
          seed: 42,
          area: null,
        };

        for (const calm of [false, true]) {
          const { ctx, ops } = fakeCtx();
          for (const ratio of [0, 0.25, 0.55, 0.85, 0.99]) {
            const now = 1000 + times.ms * ratio;
            const pose = attackerPose(swing, now, [1, 0]);
            if (pose) expect(Number.isFinite(pose.sx) && Number.isFinite(pose.sy) && Number.isFinite(pose.lift) && Number.isFinite(pose.turn)).toBe(true);
            paintSwing(ctx, swing, now, { from: [120, 120], to: [300, 210], size: 56, squash: 0.56 }, calm);
          }
          // Alvo na própria peça (ex.: Palavra curativa / Escudo em si mesmo) não pode quebrar nem gerar NaN.
          paintSwing(ctx, swing, 1000 + times.impact, { from: [120, 120], to: [120, 120], size: 56, squash: 0.56 }, calm);
          expect(ops(), `${kind}/${form}/calm=${calm} desenhou nada`).toBeGreaterThan(0);
        }
      }
    }
  });

  it("renderiza áreas (círculo, cone e linha) para todos os 19 temas em movimento e em modo calmo", () => {
    const shapes = AREA_SHAPES;
    for (const kind of EFFECT_KINDS) {
      for (const shape of shapes) {
        const times = swingTimes("magia", 5, true, "area");
        const swing: Swing = {
          by: "a",
          to: null,
          strike: "magia",
          kind,
          form: "area",
          at: 500,
          ...times,
          crit: null,
          color: EFFECT_STYLE[kind].color,
          seed: 77,
          area: { cells: new Map([[0, 0], [1, 1], [2, 2]]), far: 2, shape, from: [2, 2], to: [5, 3] },
        };
        for (const calm of [false, true]) {
          const { ctx, ops } = fakeCtx();
          paintAreaSwing(
            ctx,
            swing,
            500 + times.ms * 0.45,
            { from: [100, 100], to: [280, 160], points: [[140, 115, 0.5], [190, 130, 1.2], [240, 145, 2]], tile: 48, squash: 0.56 },
            calm,
          );
          expect(ops(), `area ${kind}/${shape}/calm=${calm} desenhou nada`).toBeGreaterThan(0);
        }
      }
    }
  });

  it("preserva golpes clássicos de armas sem tema e aceita todos os cues de som", () => {
    const strikes: Strike[] = ["corte", "estocada", "garra", "mordida", "impacto", "flecha", "arremesso", "magia", "sopro"];
    for (const strike of strikes) {
      const times = swingTimes(strike, 3, false);
      const swing: Swing = { by: "a", to: "b", strike, at: 100, ...times, crit: "acerto", color: "#2f6fde", seed: 11, area: null };
      const { ctx, ops } = fakeCtx();
      paintSwing(ctx, swing, 100 + times.impact, { from: [80, 80], to: [200, 150], size: 52 }, false);
      expect(ops(), strike).toBeGreaterThan(0);
    }
    // Em ambiente sem AudioContext, tocar cada cue temático deve ser inofensivo e tipado.
    for (const kind of EFFECT_KINDS) {
      expect(() => play(`fx:${kind as EffectKind}`)).not.toThrow();
    }
  });

  it("respeita tipo de retorno para crítico de falha em projétil e raio", () => {
    const forms: EffectForm[] = ["projetil", "raio", "toque", "queda"];
    for (const form of forms) {
      const times = swingTimes("magia", 4, false, form);
      const swing: Swing = { by: "a", to: "b", strike: "magia", kind: "fogo", form, at: 0, ...times, crit: "falha", color: EFFECT_STYLE.fogo.color, seed: 9, area: null };
      const { ctx, ops } = fakeCtx();
      paintSwing(ctx, swing, times.impact + 20, { from: [100, 100], to: [250, 180], size: 48 }, false);
      expect(ops()).toBeGreaterThan(0);
    }
  });
});
