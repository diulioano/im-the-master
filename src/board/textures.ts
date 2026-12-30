/** Chão e paredes: um punhado de desenhos por terreno, feitos uma vez e reaproveitados por toda a grade. */
import { hash, ellipse, ink, line, makeCanvas, pathLines, pencil, poly, rng, type Line } from "../ink/ink";
import { C } from "../ink/colors";
import { EFFECT_STYLE, type EffectKind } from "../../shared/effects";
import type { Terrain } from "../../shared/map";

export const TEX = 128;
const VARIANTS = 5;
const p = (d: string): Line => pathLines(d)[0] ?? [];

const COLORS: Record<Terrain, { top: string; side: string; tint: number }> = {
  ".": { top: C.paper, side: C.paper, tint: 0 },
  g: { top: "#74b657", side: "#a87445", tint: 0.5 },
  t: { top: "#c79a62", side: "#9c6b3f", tint: 0.5 },
  p: { top: "#b4bbc8", side: "#8c94a5", tint: 0.5 },
  r: { top: "#7f87a0", side: "#8a90a6", tint: 0.62 },
  m: { top: "#c98d50", side: "#94633a", tint: 0.55 },
  a: { top: "#4d9fdc", side: "#3a7fb8", tint: 0.55 },
  n: { top: "#cfe6f7", side: "#9dbbd6", tint: 0.42 },
  i: { top: "#8ed6ec", side: "#6cb9d4", tint: 0.6 },
  s: { top: "#eccb7a", side: "#c49c52", tint: 0.55 },
  l: { top: "#f0702c", side: "#b8452a", tint: 0.7 },
};

/** A cor chapada do terreno, para a planta em miniatura. */
export const terrainColor = (t: Terrain): string => COLORS[t].top;

function detail(ctx: CanvasRenderingContext2D, t: Terrain, seed: number): void {
  const r = rng(seed);
  const at = () => 16 + r() * (TEX - 32);
  const pen = (l: Line, width = 2.2, color: string = C.pen, alpha = 0.75) => ink(ctx, l, { color, width, seed: hash(seed, l.length, l[0]?.[0] ?? 0), amp: 1.2, alpha });
  const v = seed % VARIANTS;
  switch (t) {
    case "g":
      for (let i = 0; i < (v < 3 ? 2 : 1); i++) {
        const [x, y] = [at(), at()];
        pen(line(x - 5, y - 9, x, y), 2, "#2d7a3c");
        pen(line(x, y - 13, x + 1, y), 2, "#2d7a3c");
        pen(line(x + 8, y - 8, x + 2, y), 2, "#2d7a3c");
      }
      if (v === 4) for (const [x, y] of [[40, 50], [84, 88]] as const) pencil(ctx, ellipse(x, y, 5), { color: "#f2c230", seed, tint: 1 });
      break;
    case "t":
      for (let i = 0; i < 3; i++) pen(ellipse(at(), at(), 3 + r() * 3, 2 + r() * 2), 1.8, "#7a5130");
      if (v === 1) pen(p("M20 70 Q50 60 74 74"), 2, "#7a5130");
      break;
    case "p":
      if (v % 2) {
        pen(line(4, 64, 124, 62), 1.8, C.penSoft, 0.55);
        pen(line(v > 2 ? 44 : 74, 4, v > 2 ? 46 : 72, 63), 1.8, C.penSoft, 0.55);
        pen(line(v > 2 ? 84 : 36, 64, v > 2 ? 82 : 38, 124), 1.8, C.penSoft, 0.55);
      } else {
        pen(line(64, 4, 62, 124), 1.8, C.penSoft, 0.55);
        pen(line(4, v ? 40 : 84, 63, v ? 42 : 82), 1.8, C.penSoft, 0.55);
      }
      if (v === 2) pen(p("M84 30 L92 44 L88 56 L98 68"), 1.8);
      break;
    case "r":
      for (let i = -3; i < 9; i++) pen(line(i * 18, 126, i * 18 + 50, 2), 1.8, C.pen, 0.3);
      break;
    case "m":
      for (const y of [32, 64, 96]) pen(line(2, y, 126, y + 1), 2, "#6d4526");
      for (const [i, y] of [16, 48, 80, 112].entries()) {
        const x = 24 + ((i * 47 + v * 31) % 84);
        pen(line(x, y - 14, x, y + 14), 1.9, "#6d4526");
        pen(line(x + 8, y, x + 26, y + 1), 1.4, "#6d4526", 0.5);
      }
      break;
    case "a":
      for (let i = 0; i < 2; i++) {
        const [x, y] = [18 + r() * 50, 30 + i * 52 + r() * 14];
        pen(p(`M${x} ${y} Q${x + 10} ${y - 9} ${x + 20} ${y} Q${x + 30} ${y + 8} ${x + 42} ${y - 1}`), 2.4, i ? "#ffffff" : "#1f5fa8", 0.85);
      }
      break;
    case "n":
      if (v < 3) pen(p(`M${24 + v * 10} ${60 + v * 12} Q${50 + v * 8} ${46 + v * 12} ${78 + v * 6} ${62 + v * 10}`), 2, "#7fa8cc", 0.8);
      if (v === 3) for (let i = 0; i < 4; i++) pencil(ctx, ellipse(at(), at(), 2.4), { color: "#7fa8cc", seed, tint: 1 });
      break;
    case "i":
      pen(line(18 + v * 12, 24, 44 + v * 10, 54), 2, "#ffffff", 0.9);
      pen(line(30 + v * 12, 22, 48 + v * 10, 42), 2, "#ffffff", 0.9);
      if (v < 2) pen(p("M60 100 L76 84 L72 70 L92 58 M76 84 L96 92"), 1.8, "#2f86ad");
      break;
    case "s":
      for (let i = 0; i < 5; i++) pencil(ctx, ellipse(at(), at(), 1.8), { color: "#a87a30", seed, tint: 1 });
      if (v < 2) pen(p("M22 80 Q46 68 66 80 Q84 90 106 78"), 1.8, "#a87a30");
      break;
    case "l":
      pencil(ctx, ellipse(40 + v * 9, 48, 16, 11), { color: "#ffd23e", seed, tint: 0.9 });
      pencil(ctx, ellipse(88 - v * 5, 94, 10, 7), { color: "#ffd23e", seed, tint: 0.9 });
      pen(ellipse(40 + v * 9, 48, 18, 12), 2, "#a3271c");
      break;
  }
}

const cache = new Map<string, HTMLCanvasElement>();
function memo(key: string, paint: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  let c = cache.get(key);
  if (!c) {
    const [canvas, ctx] = makeCanvas(TEX, TEX);
    paint(ctx);
    cache.set(key, (c = canvas));
  }
  return c;
}
const full = poly(-2, -2, TEX + 2, -2, TEX + 2, TEX + 2, -2, TEX + 2);

export function topTexture(t: Terrain, x: number, y: number): HTMLCanvasElement {
  const v = hash("top", x, y) % VARIANTS;
  return memo(`top${t}${v}`, (ctx) => {
    const { top, tint } = COLORS[t];
    ctx.fillStyle = C.paper;
    ctx.fillRect(0, 0, TEX, TEX);
    pencil(ctx, full, { color: top, seed: hash(t, v), gap: 6, width: 4.2, tint, alpha: 0.5, angle: t === "a" || t === "i" ? 0.05 : -0.85 });
    detail(ctx, t, hash("d", t, v) - (hash("d", t, v) % VARIANTS) + v);
    // Quadrícula a lápis: dá para contar quadrados sem poluir.
    ctx.strokeStyle = "rgb(27 47 143 / 0.34)";
    ctx.lineWidth = 3.4;
    ctx.strokeRect(0, 0, TEX, TEX);
  });
}

/** `shade` 0 = lado claro, 1 = lado na sombra. */
export function sideTexture(t: Terrain, shade: number): HTMLCanvasElement {
  return memo(`side${t}${shade}`, (ctx) => {
    const { side } = COLORS[t];
    ctx.fillStyle = C.paper;
    ctx.fillRect(0, 0, TEX, TEX);
    pencil(ctx, full, { color: side, seed: hash("side", t), gap: 7, width: 5, tint: 0.62, alpha: 0.6, angle: 1.45 });
    if (t === "r" || t === "p") {
      ink(ctx, line(0, 64, TEX, 63), { color: C.pen, width: 3, seed: 3, alpha: 0.5 });
      ink(ctx, line(shade ? 40 : 80, 0, shade ? 41 : 79, 63), { color: C.pen, width: 3, seed: 4, alpha: 0.5 });
      ink(ctx, line(shade ? 90 : 30, 64, shade ? 89 : 31, TEX), { color: C.pen, width: 3, seed: 5, alpha: 0.5 });
    }
    if (shade) {
      ctx.fillStyle = "rgb(27 47 143 / 0.2)";
      ctx.fillRect(0, 0, TEX, TEX);
    }
  });
}

/** Papel vegetal: só o mestre vê, por cima do que os jogadores ainda não viram. */
export const vellum = (): HTMLCanvasElement =>
  memo("vellum", (ctx) => {
    ctx.fillStyle = "rgb(236 241 250 / 0.5)";
    ctx.fillRect(0, 0, TEX, TEX);
    ctx.strokeStyle = "rgb(74 88 128 / 0.42)";
    ctx.lineWidth = 3;
    for (let i = -TEX; i < TEX; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, TEX);
      ctx.lineTo(i + TEX, 0);
      ctx.stroke();
    }
  });

const GLOOM = { "1": { fill: "rgb(24 34 92 / 0.2)", line: "rgb(24 34 92 / 0.3)", gap: 20 }, "2": { fill: "rgb(38 46 88 / 0.5)", line: "rgb(16 22 62 / 0.45)", gap: 14 }, "3": { fill: "rgb(13 17 44 / 0.9)", line: "rgb(74 88 148 / 0.34)", gap: 17 } };
/** Escuro a lápis, em camadas: penumbra é um risco leve, breu é a folha quase toda preenchida. */
export const gloom = (level: "1" | "2" | "3", v: number): HTMLCanvasElement =>
  memo(`gloom${level}${v % 3}`, (ctx) => {
    const { fill, line: color, gap } = GLOOM[level];
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, TEX, TEX);
    for (let i = -TEX; i < TEX; i += gap) ink(ctx, line(i, TEX + 4, i + TEX + 8, -4), { color, width: 5, seed: hash(level, v % 3, i), amp: 1.6 });
  });

/** Rabisco na beira do desconhecido: o desenho continua, só não foi feito ainda. */
export const scribble = (v: number): HTMLCanvasElement =>
  memo(`scribble${v % 3}`, (ctx) => {
    const r = rng(hash("scribble", v % 3));
    let d = "M8 40";
    for (let i = 0; i < 9; i++) d += ` Q${18 + i * 11} ${r() * 30} ${14 + i * 12} ${44 + r() * 50}`;
    ink(ctx, p(d), { color: C.graphite, width: 2.6, seed: v, alpha: 0.5 });
  });

/** Quadrado que uma área vai atingir: riscado de lápis vermelho, com o chão ainda à vista. */
export const danger = (): HTMLCanvasElement =>
  memo("danger", (ctx) => {
    ctx.fillStyle = "rgb(216 38 47 / 0.2)";
    ctx.fillRect(0, 0, TEX, TEX);
    for (let i = -TEX; i < TEX; i += 26) ink(ctx, line(i, TEX + 4, i + TEX + 8, -4), { color: C.red, width: 7, seed: i + 200, alpha: 0.72, amp: 1.6 });
  });

/** A área acontecendo: rabisco cheio na cor e no traço da magia. Três desenhos para tremer. */
export const blast = (color: string, v: number, kind?: EffectKind): HTMLCanvasElement =>
  memo(`blast${kind ?? ""}${color}${v % 3}`, (ctx) => {
    const style = kind ? EFFECT_STYLE[kind] : null;
    const main = style?.color ?? color;
    const accent = style?.accent ?? C.paper;
    const dark = style?.dark ?? C.pen;
    ctx.globalAlpha = 0.92;
    pencil(ctx, full, { color: C.paper, seed: v + 1, gap: 6, width: 8, tint: 0.52, alpha: 0.9, angle: 0.4 + v });
    pencil(ctx, full, { color: main, seed: hash(main, v), gap: 9, width: 7.5, tint: 0.42, alpha: 0.92, angle: -0.7 + (v % 3) * 0.5 });
    const r = rng(hash("blast", kind ?? color, v));
    const draw = (l: Line, stroke: string, width = 4, alpha = 0.75) => ink(ctx, l, { color: stroke, width, seed: hash(v, l.length, Math.round(l[0]?.[0] ?? 0)), alpha });

    switch (kind) {
      case "fogo":
        for (let i = 0; i < 3; i++) {
          const [x, y] = [22 + r() * 76, 46 + r() * 58];
          pencil(ctx, p(`M${x} ${y} Q${x - 14} ${y - 20} ${x + 2} ${y - 38} Q${x + 16} ${y - 18} ${x} ${y} Z`), { color: accent, seed: v + i, tint: 0.85, gap: 3 });
          draw(p(`M${x} ${y} Q${x - 14} ${y - 20} ${x + 2} ${y - 38} Q${x + 16} ${y - 18} ${x} ${y}`), dark, 3.4, 0.8);
        }
        return;
      case "gelo":
        for (let i = 0; i < 2; i++) {
          const [x, y] = [34 + i * 54 + (r() - 0.5) * 16, 40 + r() * 48];
          for (let a = 0; a < 3; a++) {
            const ang = (a * Math.PI) / 3 + v * 0.2;
            draw(line(x - Math.cos(ang) * 20, y - Math.sin(ang) * 20, x + Math.cos(ang) * 20, y + Math.sin(ang) * 20), C.paper, 5, 0.95);
            draw(line(x - Math.cos(ang) * 18, y - Math.sin(ang) * 18, x + Math.cos(ang) * 18, y + Math.sin(ang) * 18), dark, 2.4, 0.8);
          }
        }
        return;
      case "raio":
        for (let i = 0; i < 2; i++) {
          const y0 = 26 + i * 54;
          const bolt = line(10, y0, 38, y0 + (r() - 0.5) * 26, 66, y0 - 16 + r() * 32, 96, y0 + (r() - 0.5) * 28, 118, y0);
          draw(bolt, C.paper, 7, 0.95);
          draw(bolt, accent, 3.4, 0.95);
        }
        return;
      case "trovao":
        for (let i = 1; i <= 2; i++) {
          const rad = 22 + i * 19 + (v % 3) * 4;
          draw(ellipse(64, 64, rad, rad, -0.4 + i, 2.4 + i), C.paper, 6, 0.85);
          draw(ellipse(64, 64, rad, rad, -0.4 + i, 2.4 + i), dark, 3, 0.78);
        }
        return;
      case "acido":
      case "veneno":
        for (let i = 0; i < 4; i++) {
          const [x, y, rad] = [24 + r() * 80, 24 + r() * 80, 8 + r() * 11];
          pencil(ctx, ellipse(x, y, rad), { color: accent, seed: v + i, tint: 0.7, gap: 3 });
          draw(ellipse(x, y, rad), dark, 2.8, 0.75);
        }
        return;
      case "radiante":
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + v * 0.25;
          draw(line(64 + Math.cos(a) * 14, 64 + Math.sin(a) * 14, 64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50), C.paper, 6, 0.9);
          draw(line(64 + Math.cos(a) * 14, 64 + Math.sin(a) * 14, 64 + Math.cos(a) * 48, 64 + Math.sin(a) * 48), dark, 2.6, 0.72);
        }
        return;
      case "necrotico":
        for (let i = 0; i < 3; i++) {
          const [x, y] = [18 + r() * 76, 26 + r() * 76];
          draw(p(`M${x} ${y + 18} Q${x + 12} ${y - 20} ${x + 32} ${y - 8} Q${x + 16} ${y + 6} ${x + 38} ${y + 16}`), dark, 4.4, 0.85);
        }
        return;
      case "psiquico":
      case "ilusao":
        for (let i = 0; i < 2; i++) {
          const [x, y] = [36 + i * 52, 42 + i * 40];
          draw(ellipse(x, y, 22, 14, 0, Math.PI * 1.6), C.paper, 5.5, 0.85);
          draw(ellipse(x, y, 16, 10, 0.8, Math.PI * 2.2), dark, 2.8, 0.78);
        }
        return;
      case "cura":
        for (let i = 0; i < 3; i++) {
          const [x, y] = [26 + r() * 76, 26 + r() * 76];
          draw(line(x - 11, y, x + 11, y), C.paper, 7, 0.95);
          draw(line(x, y - 11, x, y + 11), C.paper, 7, 0.95);
          draw(line(x - 9, y, x + 9, y), dark, 3.2, 0.9);
          draw(line(x, y - 9, x, y + 9), dark, 3.2, 0.9);
        }
        return;
      case "natureza":
        for (let i = 0; i < 3; i++) {
          const y = 24 + i * 38;
          draw(p(`M10 ${y} Q42 ${y - 20} 66 ${y} Q92 ${y + 20} 118 ${y - 4}`), dark, 3.6, 0.82);
          pencil(ctx, ellipse(44 + i * 16, y - 8, 9, 5), { color: accent, seed: v + i, tint: 0.85, gap: 2.5 });
        }
        return;
      case "escudo":
      case "portal":
      case "visao":
        draw(ellipse(64, 64, 42), C.paper, 6, 0.85);
        draw(ellipse(64, 64, 42), dark, 2.8, 0.78);
        draw(ellipse(64, 64, 24), accent, 2.8, 0.82);
        return;
      default:
        for (let i = 0; i < 3; i++) {
          const [x, y] = [18 + r() * 80, 26 + r() * 76];
          draw(p(`M${x} ${y} Q${x + 14} ${y - 24} ${x + 24} ${y - 2} Q${x + 32} ${y + 18} ${x + 44} ${y - 6}`), dark, 4, 0.65);
        }
    }
  });
