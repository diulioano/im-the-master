/**
 * Golpes, magias e habilidades, no mesmo papel e lápis do resto. Aqui só há
 * tempo e traço: nada disto muda onde a peça está, o que clica nela ou o que
 * o mestre decidiu.
 */
import { isCentered } from "../../shared/aim";
import { EFFECT_STYLE, type EffectForm, type EffectKind, type EffectStyle } from "../../shared/effects";
import type { Area, Strike } from "../../shared/srd";
import { C } from "../ink/colors";
import { ellipse, hash, ink, line, pathLines, pencil, poly, rng, trace, type Line } from "../ink/ink";

type Ctx2D = CanvasRenderingContext2D;
const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
const out = (t: number): number => 1 - (1 - t) ** 3;
const both = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/** Os dados levam isto para parar de quicar: o golpe sai junto com o resultado. */
export const DICE_MS = 800;
/** Quanto o golpe fica na tela para quem pediu menos movimento: aparece pronto e some. */
export const STILL_MS = 1200;

/** Deslocamento só de pintura. `sx` e `sy` em larguras de quadrado, `turn` em radianos. */
export type Pose = { sx: number; sy: number; lift: number; turn: number };

export type AreaSwing = {
  cells: Map<number, number>;
  far: number;
  shape: Area["shape"];
  /** Centro de quem lançou e ponto mirado, em quadrados do mapa. */
  from: readonly [number, number];
  to: readonly [number, number];
};

export type Swing = {
  by: string;
  to: string | null;
  strike: Strike;
  kind?: EffectKind;
  form?: EffectForm;
  at: number;
  /** Do começo até encostar, e até sumir. */
  impact: number;
  ms: number;
  crit: "acerto" | "falha" | null;
  color: string;
  seed: number;
  area: AreaSwing | null;
};

const FLYING = new Set<Strike>(["flecha", "arremesso", "magia"]);
export const flies = (s: Strike): boolean => FLYING.has(s);
const RELEASE = 150;

export function swingTimes(strike: Strike, squares: number, area: boolean, form?: EffectForm): { impact: number; ms: number } {
  if (area || form === "area") return { impact: RELEASE, ms: 1320 };
  if (form === "aura") return { impact: 140, ms: 1050 };
  if (form === "onda") return { impact: 130, ms: 1180 };
  if (form === "queda") return { impact: 310, ms: 960 };
  if (form === "raio") return { impact: 210, ms: 840 };
  if (form === "toque") return { impact: 200, ms: 640 };
  if (form === "projetil") {
    const impact = RELEASE + clamp(110 + squares * 26, 170, 400);
    return { impact, ms: impact + 440 };
  }
  if (!flies(strike)) return { impact: 200, ms: 520 };
  const impact = RELEASE + clamp(110 + squares * 26, 170, 420);
  return { impact, ms: impact + (strike === "magia" ? 380 : 620) };
}

/** Espada em chamas continua sendo espada: o golpe é o da arma, só com a cor do elemento. Magia tem desenho próprio. */
export const isThemed = (s: Pick<Swing, "kind" | "form" | "strike">): boolean => Boolean(s.kind && (s.form || s.strike === "magia" || s.strike === "sopro"));

/** Quem ataca ou conjura: recua, avança, sobe ou vibra. `toward` é a direção do alvo na tela, já com tamanho 1. */
export function attackerPose(s: Swing, now: number, toward: readonly [number, number]): Pose | null {
  const t = now - s.at;
  if (t < 0 || t > s.ms) return null;
  const side = toward[0] < 0 ? -1 : 1;
  if (s.form === "aura" || s.form === "onda") {
    const k = clamp(t / 460);
    const lift = Math.sin(Math.PI * k) * (s.kind === "furia" ? 0.24 : 0.2);
    const shake = s.kind === "furia" ? Math.sin(t / 24) * 0.08 * (1 - k) : 0;
    return { sx: shake, sy: 0, lift, turn: s.kind === "furia" ? shake * 1.4 : Math.sin(Math.PI * k) * 0.07 * side };
  }
  if (s.area || s.form === "projetil" || s.form === "raio" || s.form === "queda" || (s.form !== "toque" && flies(s.strike))) {
    const pull = t < RELEASE ? both(t / RELEASE) : 1 - out(clamp((t - RELEASE) / 220));
    const lift = s.kind || s.strike === "magia" || s.area ? 0.18 * pull : 0;
    return { sx: -toward[0] * 0.1 * pull, sy: -toward[1] * 0.1 * pull, lift, turn: -0.12 * side * pull };
  }
  const reach = t < 120 ? -0.13 * both(t / 120) : t < s.impact ? -0.13 + 0.55 * out((t - 120) / (s.impact - 120)) : t < s.impact + 70 ? 0.42 : 0.42 * (1 - both(clamp((t - s.impact - 70) / 210)));
  // 1 natural: passa do ponto e cambaleia.
  const stumble = s.crit === "falha" && t > s.impact ? Math.sin((t - s.impact) / 38) * 0.2 * (1 - (t - s.impact) / (s.ms - s.impact)) : 0;
  return { sx: toward[0] * reach, sy: toward[1] * reach, lift: 0, turn: reach * 0.5 * side + stumble };
}

/** Só no 1 natural, que erra sempre. Fora isso quem diz se acertou é o mestre. */
export function dodgePose(s: Swing, now: number, toward: readonly [number, number]): Pose | null {
  const k = (now - s.at - s.impact + 110) / 380;
  if (k <= 0 || k >= 1) return null;
  const go = Math.sin(Math.PI * out(k));
  const side = toward[1] > 0 ? 1 : -1;
  return { sx: -toward[1] * 0.34 * go * side, sy: toward[0] * 0.2 * go * side, lift: 0.14 * go, turn: 0.2 * go * side };
}

export const HURT_MS = 420;
export function hurtPose(t: number, heal: boolean): Pose | null {
  if (t < 0 || t > HURT_MS) return null;
  const k = t / HURT_MS;
  if (heal) return { sx: 0, sy: 0, lift: Math.sin(Math.PI * k) * 0.22, turn: 0 };
  return { sx: Math.sin(k * Math.PI * 7) * 0.085 * (1 - k), sy: 0, lift: 0, turn: Math.sin(k * Math.PI * 7 + 0.6) * 0.09 * (1 - k) };
}

/* ---------- traço ---------- */

/** Contorno branco por baixo: o golpe também é um recorte, e se lê sobre qualquer chão. */
function stroke(ctx: Ctx2D, l: Line, color: string, width: number, seed: number, progress = 1): void {
  ink(ctx, l, { color: C.paper, width: width * 2.1, seed, amp: 1.2, progress });
  ink(ctx, l, { color, width, seed, amp: 1.2, progress });
}

/** Forma preenchida como recorte de papel pintado a lápis de cor e contornado à caneta. */
function cutout(ctx: Ctx2D, l: Line, fill: string, edge: string, r: number, seed: number, tint = 0.72): void {
  ctx.lineJoin = "round";
  ctx.beginPath();
  trace(ctx, l);
  ctx.closePath();
  ctx.strokeStyle = C.paper;
  ctx.lineWidth = Math.max(4, r * 0.26);
  ctx.stroke();
  ctx.fillStyle = C.paper;
  ctx.fill();
  pencil(ctx, l, { color: fill, seed, gap: Math.max(2.2, r * 0.14), tint, alpha: 0.78 });
  ink(ctx, l, { color: edge, width: Math.max(1.7, r * 0.09), seed, amp: 0.7 });
}

function star(r: number, spikes: number, seed: number, inner = 0.52): Line {
  const random = rng(seed);
  const xy: number[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
    const d = i % 2 ? r * inner : r * (0.82 + random() * 0.36);
    xy.push(Math.cos(a) * d, Math.sin(a) * d);
  }
  return poly(...xy);
}

function burst(ctx: Ctx2D, r: number, fill: string, seed: number, spikes = 9, edge: string = C.pen): void {
  cutout(ctx, star(r, spikes, seed), fill, edge, r, seed, 0.75);
}

/** Uma arcada: gengiva em arco por fora, dentes em serra por dentro. */
function teeth(ctx: Ctx2D, r: number, open: number, up: 1 | -1): void {
  const xy: number[] = [];
  const at = (x: number, y: number) => xy.push(x, (y * up - open * up) * r);
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI - (i / 10) * Math.PI;
    at(Math.cos(a) * r, -0.12 - Math.sin(a) * 0.62);
  }
  for (let i = 4; i >= 0; i--) {
    const x = -r + (i / 5) * 2 * r;
    at(x + r * 0.2, 0.26 - Math.abs(i - 2) * 0.05);
    at(x, -0.1);
  }
  const l = poly(...xy);
  ctx.lineJoin = "round";
  ctx.beginPath();
  trace(ctx, l);
  ctx.closePath();
  ctx.fillStyle = C.paper;
  ctx.fill();
  ink(ctx, l, { color: C.pen, width: Math.max(2, r * 0.09), seed: up + 5, amp: 0.6 });
}

/** Desenhada apontando para a direita, com a ponta em 0. */
function arrow(ctx: Ctx2D, len: number): void {
  const w = Math.max(2.2, len * 0.055);
  stroke(ctx, line(-len, 0, -len * 0.1, 0), "#8a5a30", w, 3);
  for (const [i, dy] of [-1, 1].entries()) stroke(ctx, line(-len * 0.98, 0, -len * 1.12, dy * len * 0.13, -len * 0.88, dy * len * 0.13, -len * 0.78, 0), C.red, w * 0.7, 7 + i);
  const head = poly(0, 0, -len * 0.24, -len * 0.1, -len * 0.18, 0, -len * 0.24, len * 0.1);
  ctx.fillStyle = "#9fb0c8";
  ctx.beginPath();
  trace(ctx, head);
  ctx.closePath();
  ctx.fill();
  ink(ctx, head, { color: C.pen, width: w * 0.7, seed: 5, amp: 0.5 });
}
function blade(ctx: Ctx2D, len: number): void {
  const w = Math.max(2.4, len * 0.09);
  const steel = poly(len * 0.5, 0, len * 0.3, -len * 0.11, -len * 0.12, -len * 0.09, -len * 0.12, len * 0.09, len * 0.3, len * 0.11);
  ctx.fillStyle = "#c9d3e2";
  ctx.beginPath();
  trace(ctx, steel);
  ctx.closePath();
  ctx.fill();
  ink(ctx, steel, { color: C.pen, width: w * 0.6, seed: 2, amp: 0.5 });
  stroke(ctx, line(-len * 0.14, -len * 0.2, -len * 0.14, len * 0.2), C.pen, w * 0.7, 3);
  stroke(ctx, line(-len * 0.14, 0, -len * 0.5, 0), "#8a5a30", w, 4);
}

function spark(ctx: Ctx2D, r: number, color: string, seed: number): void {
  const l = ellipse(0, 0, r);
  ctx.fillStyle = C.paper;
  ctx.beginPath();
  trace(ctx, ellipse(0, 0, r * 1.25));
  ctx.fill();
  pencil(ctx, l, { color, seed, gap: Math.max(2, r * 0.3), tint: 0.7, alpha: 0.8, angle: (seed % 6) * 0.5 });
  ink(ctx, l, { color, width: Math.max(1.6, r * 0.18), seed, amp: r * 0.16 });
}

/* ---------- emblemas desenhados por tema ---------- */

const pathAt = (d: string, scale: number): Line => (pathLines(d)[0] ?? []).map(([x, y]) => [x * scale, y * scale] as const);

/** Símbolo de recorte para cada um dos 19 temas de magia e habilidade, centrado em (0, 0). */
function emblem(ctx: Ctx2D, kind: EffectKind, r: number, seed: number): void {
  const st = EFFECT_STYLE[kind];
  const w = Math.max(1.8, r * 0.14);
  switch (kind) {
    case "fogo": {
      const flame = pathAt("M0 -1.15 C0.65 -0.35 0.92 0.22 0.62 0.82 C0.35 1.12 -0.35 1.12 -0.64 0.8 C-0.96 0.22 -0.58 -0.2 -0.26 -0.65 C-0.1 -0.35 0.08 -0.75 0 -1.15 Z", r);
      cutout(ctx, flame, st.color, st.dark, r, seed, 0.82);
      pencil(ctx, ellipse(0, r * 0.35, r * 0.36, r * 0.45), { color: st.accent, seed: seed + 3, gap: Math.max(1.8, r * 0.15), tint: 0.9 });
      return;
    }
    case "gelo": {
      const crystal = poly(0, -r * 1.1, r * 0.55, -r * 0.35, r * 0.55, r * 0.35, 0, r * 1.1, -r * 0.55, r * 0.35, -r * 0.55, -r * 0.35);
      cutout(ctx, crystal, st.color, st.dark, r, seed, 0.55);
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        stroke(ctx, line(-Math.cos(a) * r * 0.95, -Math.sin(a) * r * 0.95, Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95), st.dark, w * 0.72, seed + i);
      }
      return;
    }
    case "raio": {
      const bolt = poly(r * 0.22, -r * 1.15, -r * 0.68, r * 0.05, -r * 0.04, r * 0.05, -r * 0.28, r * 1.15, r * 0.72, -r * 0.12, r * 0.06, -r * 0.12);
      cutout(ctx, bolt, st.color, st.dark, r, seed, 0.9);
      return;
    }
    case "trovao": {
      for (const [i, k] of [0.55, 0.98].entries()) {
        stroke(ctx, ellipse(0, 0, r * k, r * k, -1.1, 1.1), i ? st.color : st.dark, w, seed + i);
        stroke(ctx, ellipse(0, 0, r * k, r * k, Math.PI - 1.1, Math.PI + 1.1), i ? st.color : st.dark, w, seed + i + 5);
      }
      return;
    }
    case "acido": {
      const drop = pathAt("M0 -1.1 C0.48 -0.35 0.85 0.15 0.72 0.68 C0.58 1.08 -0.58 1.08 -0.72 0.68 C-0.85 0.15 -0.48 -0.35 0 -1.1 Z", r);
      cutout(ctx, drop, st.color, st.dark, r, seed, 0.78);
      cutout(ctx, ellipse(-r * 0.22, r * 0.28, r * 0.22), st.accent, st.dark, r * 0.4, seed + 2, 0.9);
      return;
    }
    case "veneno": {
      for (const [i, ox, oy, rad] of [[0, -0.42, 0.12, 0.56], [1, 0.42, 0.14, 0.54], [2, 0, -0.22, 0.66]] as const)
        cutout(ctx, ellipse(ox * r, oy * r, rad * r), i === 2 ? st.accent : st.color, st.dark, r * 0.6, seed + i, 0.65);
      return;
    }
    case "radiante": {
      cutout(ctx, star(r * 1.12, 8, seed, 0.42), st.color, st.dark, r, seed, 0.85);
      cutout(ctx, ellipse(0, 0, r * 0.36), st.accent, st.dark, r * 0.45, seed + 4, 0.9);
      return;
    }
    case "necrotico": {
      const wisp = pathAt("M0 -1.05 C0.82 -0.82 1.02 0.15 0.44 0.85 C0.12 0.32 -0.28 0.22 -0.55 0.75 C-1.08 0.18 -0.78 -0.85 0 -1.05 Z", r);
      cutout(ctx, wisp, st.color, st.dark, r, seed, 0.85);
      stroke(ctx, line(-r * 0.3, -r * 0.25, -r * 0.1, -r * 0.1), st.accent, w * 0.8, seed + 2);
      stroke(ctx, line(r * 0.3, -r * 0.25, r * 0.1, -r * 0.1), st.accent, w * 0.8, seed + 3);
      return;
    }
    case "psiquico": {
      const spiral: Line = [];
      for (let i = 0; i <= 20; i++) {
        const a = (i / 20) * Math.PI * 3.5;
        const d = (i / 20) * r;
        spiral.push([Math.cos(a) * d, Math.sin(a) * d]);
      }
      stroke(ctx, spiral, st.color, w * 1.05, seed);
      return;
    }
    case "energia": {
      const diamond = poly(0, -r * 1.15, r * 0.38, -r * 0.38, r * 1.15, 0, r * 0.38, r * 0.38, 0, r * 1.15, -r * 0.38, r * 0.38, -r * 1.15, 0, -r * 0.38, -r * 0.38);
      cutout(ctx, diamond, st.color, st.dark, r, seed, 0.82);
      return;
    }
    case "cura": {
      const a = r * 0.34;
      const b = r * 1.0;
      const plus = poly(-a, -b, a, -b, a, -a, b, -a, b, a, a, a, a, b, -a, b, -a, a, -b, a, -b, -a, -a, -a);
      cutout(ctx, plus, st.color, st.dark, r, seed, 0.82);
      return;
    }
    case "escudo": {
      const shield = pathAt("M0 -1.08 L0.88 -0.72 C0.88 0.18 0.56 0.72 0 1.08 C-0.56 0.72 -0.88 0.18 -0.88 -0.72 Z", r);
      cutout(ctx, shield, st.color, st.dark, r, seed, 0.55);
      stroke(ctx, line(0, -r * 0.65, 0, r * 0.65), st.accent, w * 0.7, seed + 2);
      return;
    }
    case "natureza": {
      const leaf = pathAt("M-0.9 0.7 C-0.75 -0.45 0.1 -1.05 0.98 -0.88 C0.95 0.12 0.28 0.88 -0.9 0.7 Z", r);
      cutout(ctx, leaf, st.color, st.dark, r, seed, 0.78);
      stroke(ctx, line(-r * 0.75, r * 0.58, r * 0.72, -r * 0.62), st.dark, w * 0.75, seed + 3);
      return;
    }
    case "portal": {
      stroke(ctx, ellipse(0, 0, r * 0.98, r * 0.72), st.color, w * 1.1, seed);
      stroke(ctx, ellipse(0, 0, r * 0.56, r * 0.42, 0.4, Math.PI * 1.75), st.accent, w * 0.9, seed + 2);
      return;
    }
    case "ilusao": {
      const d1 = poly(0, -r, r * 0.68, 0, 0, r, -r * 0.68, 0);
      cutout(ctx, d1, st.color, st.dark, r * 0.9, seed, 0.45);
      ctx.save();
      ctx.translate(r * 0.28, -r * 0.12);
      stroke(ctx, poly(0, -r * 0.75, r * 0.5, 0, 0, r * 0.75, -r * 0.5, 0), st.accent, w * 0.85, seed + 4);
      ctx.restore();
      return;
    }
    case "visao": {
      const eye = pathAt("M-1.08 0 Q0 -0.88 1.08 0 Q0 0.88 -1.08 0 Z", r);
      cutout(ctx, eye, C.paper, st.dark, r, seed, 0.95);
      cutout(ctx, ellipse(0, 0, r * 0.42), st.color, st.dark, r * 0.5, seed + 2, 0.85);
      return;
    }
    case "mutacao": {
      stroke(ctx, line(-r * 0.72, r * 0.35, 0, -r * 0.48, r * 0.72, r * 0.35), st.color, w * 1.15, seed);
      stroke(ctx, line(-r * 0.52, r * 0.85, 0, r * 0.08, r * 0.52, r * 0.85), st.accent, w * 0.95, seed + 3);
      return;
    }
    case "furia": {
      cutout(ctx, star(r * 1.15, 7, seed, 0.4), st.color, st.dark, r, seed, 0.88);
      return;
    }
    case "musica": {
      cutout(ctx, ellipse(-r * 0.28, r * 0.45, r * 0.44, r * 0.32), st.color, st.dark, r * 0.65, seed, 0.88);
      stroke(ctx, line(r * 0.12, r * 0.4, r * 0.12, -r * 0.88, r * 0.82, -r * 0.62), st.dark, w * 1.05, seed + 2);
      return;
    }
  }
}

/** Linha irregular de relâmpago entre dois pontos. */
function jagged(ax: number, ay: number, bx: number, by: number, seed: number, segs = 7, amp = 14): Line {
  const random = rng(seed);
  const [dx, dy] = [bx - ax, by - ay];
  const len = Math.hypot(dx, dy) || 1;
  const [nx, ny] = [-dy / len, dx / len];
  const outLine: Line = [[ax, ay]];
  for (let i = 1; i < segs; i++) {
    const q = i / segs;
    const off = (random() - 0.5) * 2 * amp * Math.sin(Math.PI * q);
    outLine.push([ax + dx * q + nx * off, ay + dy * q + ny * off]);
  }
  outLine.push([bx, by]);
  return outLine;
}

/** Linha ondulada entre dois pontos (psíquico, música, sombra). */
function wavy(ax: number, ay: number, bx: number, by: number, phase: number, waves = 3, amp = 10): Line {
  const [dx, dy] = [bx - ax, by - ay];
  const len = Math.hypot(dx, dy) || 1;
  const [nx, ny] = [-dy / len, dx / len];
  const steps = Math.max(10, Math.ceil(len / 12));
  const outLine: Line = [];
  for (let i = 0; i <= steps; i++) {
    const q = i / steps;
    const off = Math.sin(q * Math.PI * 2 * waves + phase) * amp * Math.sin(Math.PI * q);
    outLine.push([ax + dx * q + nx * off, ay + dy * q + ny * off]);
  }
  return outLine;
}

/** Espalha traços radiais de impacto na cor do tema. */
function radialBurst(ctx: Ctx2D, x: number, y: number, r: number, st: EffectStyle, grow: number, seed: number, rays = 9): void {
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2 + (seed % 7);
    const [a0, a1] = [r * 0.25 + r * 0.42 * grow, r * 0.5 + r * (0.62 + (hash(seed, i) % 35) / 100) * grow];
    stroke(ctx, line(Math.cos(a) * a0, Math.sin(a) * a0, Math.cos(a) * a1, Math.sin(a) * a1), i % 2 ? st.accent : st.color, Math.max(2.6, r * 0.12), hash(seed, i));
  }
  ctx.restore();
}

export type Stage = {
  /** Meio do corpo de quem ataca e do alvo, na tela, e o tamanho do alvo. */
  from: readonly [number, number];
  to: readonly [number, number];
  size: number;
  /** Achatamento da perspectiva (1 de cima, ~0.5 em pé). */
  squash?: number;
};

/* ---------- efeitos temáticos (todas as magias e habilidades) ---------- */

function paintEffect(ctx: Ctx2D, s: Swing, t: number, after: number, { from, to, size, squash = 0.56 }: Stage, calm: boolean): void {
  const kind = s.kind!;
  const st = EFFECT_STYLE[kind];
  const r = size * 0.5;
  const beat = calm ? 0 : Math.floor(t / 60);
  const missed = s.crit === "falha";
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const far = Math.hypot(dx, dy);
  const form = (s.form === "raio" || s.form === "projetil") && far < 6 ? "aura" : (s.form ?? "projetil");
  const angle = Math.atan2(dy, dx);
  const width = Math.max(3.2, size * 0.08);

  switch (form) {
    case "projetil": {
      if (t < RELEASE && !calm) return;
      const k = calm ? 0.82 : clamp((t - RELEASE) / Math.max(1, s.impact - RELEASE));
      const over = missed ? Math.min(64, far * 0.35) : 0;
      // Mísseis mágicos / energia lançam três dardos em arcos paralelos.
      const bolts = kind === "energia" ? [-0.24, 0, 0.24] : [0];
      for (const [bIdx, curve] of bolts.entries()) {
        const bK = calm ? 0.84 : clamp(k * 1.15 - bIdx * 0.08);
        const arc = Math.min(115, far * 0.16) + curve * Math.min(90, far * 0.45);
        const [nx, ny] = far > 1 ? [-dy / far, dx / far] : [0, -1];
        const spot = (q: number): [number, number] => [
          from[0] + (dx + Math.cos(angle) * over) * q + nx * Math.sin(Math.PI * q) * curve * 46,
          from[1] + (dy + Math.sin(angle) * over) * q - Math.sin(Math.PI * q) * Math.max(14, arc) + ny * Math.sin(Math.PI * q) * curve * 46,
        ];
        if (bK < 1) {
          for (const [i, back] of [0.24, 0.16, 0.08].entries()) {
            if (bK < back) continue;
            ctx.save();
            ctx.translate(...spot(bK - back));
            spark(ctx, r * (0.12 + i * 0.065), i % 2 ? st.accent : st.color, hash(s.seed, bIdx, beat, i));
            ctx.restore();
          }
          const [px, py] = spot(Math.max(0, bK - 0.04));
          const [qx, qy] = spot(Math.min(1, bK + 0.04));
          ctx.save();
          ctx.translate(...spot(bK));
          ctx.rotate(Math.atan2(qy - py, qx - px) + Math.PI / 2);
          emblem(ctx, kind, r * (bolts.length > 1 ? 0.34 : 0.46), hash(s.seed, bIdx, beat));
          ctx.restore();
        }
      }
      if ((k >= 1 || calm) && !missed) {
        const grow = calm ? 0.85 : out(clamp(after / 190));
        radialBurst(ctx, to[0], to[1], r * 1.05, st, grow, s.seed, kind === "radiante" ? 10 : 8);
        if (after < 220 || calm) {
          ctx.save();
          ctx.translate(...to);
          const sc = calm ? 0.9 : 1.15 - clamp(after / 220) * 0.45;
          ctx.scale(sc, sc);
          emblem(ctx, kind, r * 0.56, hash(s.seed, beat));
          ctx.restore();
        }
      }
      return;
    }

    case "raio": {
      const progress = calm ? 1 : clamp(t / Math.max(1, s.impact));
      const beam =
        kind === "raio"
          ? jagged(from[0], from[1], to[0], to[1], hash(s.seed, beat), 8, Math.max(10, r * 0.35))
          : kind === "psiquico" || kind === "musica" || kind === "necrotico" || kind === "ilusao"
            ? wavy(from[0], from[1], to[0], to[1], calm ? 0 : t / 75, 3, Math.max(7, r * 0.24))
            : line(from[0], from[1], to[0], to[1]);
      stroke(ctx, beam, st.color, width * 1.15, hash(s.seed, beat), progress);
      ink(ctx, beam, { color: st.accent, width: width * 0.48, seed: hash(s.seed, beat, 9), amp: 0.7, progress });
      if (kind === "raio" && progress > 0.4) {
        const mid: [number, number] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
        const fork = jagged(mid[0], mid[1], mid[0] + Math.cos(angle + 0.6) * r * 1.2, mid[1] + Math.sin(angle + 0.6) * r * 1.2, hash(s.seed, beat, 3), 4, 8);
        stroke(ctx, fork, st.accent, width * 0.55, hash(s.seed, beat, 4));
      }
      // Notas musicais, cruzes de cura ou brilhos viajando pelo feixe.
      for (let i = 0; i < 3; i++) {
        const q = calm ? 0.25 + i * 0.28 : clamp(((t / 520 + i * 0.32) % 1) * progress);
        ctx.save();
        ctx.translate(from[0] + dx * q, from[1] + dy * q - Math.sin(Math.PI * q) * r * 0.35);
        emblem(ctx, kind, r * 0.3, hash(s.seed, i, beat));
        ctx.restore();
      }
      if ((after >= 0 || calm) && !missed) {
        const grow = calm ? 0.8 : out(clamp(after / 180));
        radialBurst(ctx, to[0], to[1], r * 0.9, st, grow, s.seed + 5, 7);
        ctx.save();
        ctx.translate(...to);
        ctx.scale(grow, grow);
        emblem(ctx, kind, r * 0.52, hash(s.seed, beat, 7));
        ctx.restore();
      }
      return;
    }

    case "toque": {
      const k = calm ? 1 : clamp((after + 45) / 140);
      if (k <= 0) return;
      const right = dx >= 0 ? 1 : -1;
      const grow = calm ? 0.9 : out(clamp((after + 20) / 180));
      ctx.save();
      ctx.translate(...to);
      if (kind === "fogo" || kind === "furia" || kind === "necrotico" || kind === "energia" || kind === "radiante") {
        const a0 = right > 0 ? -2.4 : -0.7;
        const a1 = right > 0 ? 0.7 : -3.8;
        stroke(ctx, ellipse(-right * r * 0.25, 0, r * 1.12, r * 0.92, a0, a1), st.color, width * 1.1, s.seed, k);
        if (k > 0.3) stroke(ctx, ellipse(-right * r * 0.36, 0, r * 0.9, r * 0.72, a0, a1), st.accent, width * 0.5, s.seed + 1, (k - 0.3) / 0.7);
      } else {
        stroke(ctx, ellipse(0, 0, r * (0.4 + grow * 0.78), r * (0.4 + grow * 0.78) * squash), st.color, width * 0.9, s.seed);
      }
      if (!missed) {
        const pop = calm ? 1 : out(clamp((after + 10) / 150));
        ctx.scale(pop, pop);
        emblem(ctx, kind, r * 0.62, hash(s.seed, beat));
      }
      ctx.restore();
      if (!missed) radialBurst(ctx, to[0], to[1], r * 0.95, st, grow, s.seed, 7);
      return;
    }

    case "queda": {
      const drop = calm ? 1 : clamp(t / Math.max(1, s.impact));
      const topY = to[1] - size * 2.4;
      const curY = topY + (to[1] - topY) * out(drop);
      // Coluna descendo do alto.
      const shaftAlpha = calm ? 0.85 : clamp(1 - Math.max(0, after) / 420);
      if (shaftAlpha > 0.04) {
        ctx.save();
        ctx.globalAlpha *= shaftAlpha;
        const beam = kind === "raio" ? jagged(to[0], topY, to[0], curY, hash(s.seed, beat), 7, r * 0.28) : line(to[0], topY, to[0], curY);
        stroke(ctx, beam, st.color, Math.max(6, r * 0.44), hash(s.seed, beat));
        ink(ctx, beam, { color: st.accent, width: Math.max(3, r * 0.2), seed: hash(s.seed, beat, 2), amp: 0.7 });
        ctx.restore();
      }
      if (drop < 1 && !calm) {
        ctx.save();
        ctx.translate(to[0], curY);
        emblem(ctx, kind, r * 0.52, hash(s.seed, beat));
        ctx.restore();
      }
      if (after >= 0 || calm) {
        const grow = calm ? 0.82 : out(clamp(after / 240));
        const ringR = r * (0.45 + grow * 1.15);
        stroke(ctx, ellipse(to[0], to[1] + r * 0.28, ringR, ringR * squash), st.color, width * 0.85, s.seed + 3);
        radialBurst(ctx, to[0], to[1], r * 1.1, st, grow, s.seed, 9);
        ctx.save();
        ctx.translate(to[0], to[1] - r * 0.2 * grow);
        emblem(ctx, kind, r * 0.58, hash(s.seed, beat, 5));
        ctx.restore();
      }
      return;
    }

    case "aura": {
      const k = calm ? 0.55 : clamp(t / s.ms);
      const grow = calm ? 0.85 : out(clamp(t / 280));
      const [cx, cy] = [to[0], to[1]];
      const feetY = cy + r * 0.45;
      // Círculo mágico / aura no chão em volta dos pés.
      stroke(ctx, ellipse(cx, feetY, r * 1.15 * grow, r * 1.15 * grow * squash), st.color, width * 0.9, hash(s.seed, beat));
      stroke(ctx, ellipse(cx, feetY, r * 0.82 * grow, r * 0.82 * grow * squash, 0.3, Math.PI * 1.85), st.accent, width * 0.55, hash(s.seed, beat, 2));

      if (kind === "escudo") {
        // Domo protetor curvado envolvendo a peça.
        const dome = ellipse(cx, cy + r * 0.12, r * 1.18 * grow, r * 1.25 * grow, Math.PI * 1.05, Math.PI * 1.95);
        stroke(ctx, dome, st.color, width * 1.1, s.seed + 1);
        ink(ctx, ellipse(cx, cy + r * 0.12, r * 0.98 * grow, r * 1.05 * grow, Math.PI * 1.12, Math.PI * 1.88), { color: st.accent, width: width * 0.5, seed: s.seed + 2 });
      } else if (kind === "furia") {
        // Riscos de fúria subindo com força em volta do personagem.
        for (let i = 0; i < 6; i++) {
          const ox = (i / 5 - 0.5) * r * 1.9;
          const up = (calm ? 0.5 : (k * 1.8 + i * 0.2) % 1) * r * 1.4;
          stroke(ctx, line(cx + ox, feetY - up * 0.3, cx + ox * 0.85, feetY - up - r * 0.65), i % 2 ? st.accent : st.color, width * 0.85, hash(s.seed, i, beat));
        }
      } else if (kind === "portal") {
        stroke(ctx, ellipse(cx, cy, r * 1.1 * grow, r * 0.48 * grow, k * 4, k * 4 + Math.PI * 1.5), st.accent, width * 0.85, hash(s.seed, beat, 4));
      } else if (kind === "radiante") {
        stroke(ctx, ellipse(cx, cy - r * 1.05, r * 0.68 * grow, r * 0.24 * grow), st.color, width * 0.95, s.seed + 7);
      }

      // Emblemas subindo suavemente em volta da peça.
      for (let i = 0; i < 4; i++) {
        const lift = calm ? 0.45 + i * 0.12 : clamp((t / 780 + i * 0.22) % 1);
        const a = (i / 4) * Math.PI * 2 + (calm ? 0.4 : k * 2.1);
        const ex = cx + Math.cos(a) * r * 0.95;
        const ey = feetY - lift * r * 1.65;
        ctx.save();
        ctx.globalAlpha *= calm ? 0.95 : Math.sin(Math.PI * lift);
        ctx.translate(ex, ey);
        emblem(ctx, kind, r * (0.26 + (i % 2) * 0.08), hash(s.seed, i, beat));
        ctx.restore();
      }
      ctx.save();
      ctx.translate(cx, cy - r * (0.95 + (calm ? 0.15 : k * 0.35)));
      ctx.scale(grow, grow);
      emblem(ctx, kind, r * 0.44, hash(s.seed, beat, 9));
      ctx.restore();
      return;
    }

    case "onda": {
      const k = calm ? 0.58 : clamp(t / s.ms);
      const [cx, cy] = [from[0], from[1] + r * 0.35];
      const maxR = size * 2.15;
      for (let i = 0; i < 3; i++) {
        const p = calm ? 0.32 + i * 0.28 : clamp(k * 1.35 - i * 0.18);
        if (p <= 0 || p >= 1) continue;
        const rad = r * 0.35 + maxR * out(p);
        ctx.save();
        ctx.globalAlpha *= calm ? 0.9 - i * 0.2 : 1 - p * 0.85;
        stroke(ctx, ellipse(cx, cy, rad, rad * squash), i % 2 ? st.accent : st.color, width * (1.05 - i * 0.18), hash(s.seed, i, beat));
        ctx.restore();
      }
      // Emblemas cavalgando a borda da onda.
      const ring = r * 0.4 + maxR * out(clamp(k * 1.15));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + (calm ? 0.3 : k * 0.9);
        ctx.save();
        ctx.translate(cx + Math.cos(a) * ring, cy + Math.sin(a) * ring * squash - r * 0.28);
        emblem(ctx, kind, r * 0.34, hash(s.seed, i, beat));
        ctx.restore();
      }
      return;
    }

    default:
      return;
  }
}

/** O que o golpe ou magia deixa no ar. Pinta por cima das peças; `calm` mostra só o instante do impacto. */
export function paintSwing(ctx: Ctx2D, s: Swing, now: number, stage: Stage, calm: boolean): void {
  if (s.area) return;
  const t = calm ? s.impact + 90 : now - s.at;
  if (t < 0) return;
  const gone = calm ? 0 : clamp((t - (s.ms - 190)) / 190);
  const after = t - s.impact;
  const { from, to, size } = stage;
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const angle = Math.atan2(dy, dx);
  const right = dx >= 0 ? 1 : -1;
  const missed = s.crit === "falha";
  const r = size * 0.5;

  ctx.save();
  ctx.globalAlpha *= 1 - gone;
  if (s.crit === "acerto" && after > 0) {
    ctx.save();
    ctx.translate(...to);
    const k = out(clamp(after / 130));
    ctx.scale(k, k);
    ctx.rotate(-0.12);
    burst(ctx, r * 1.7, C.marker, s.seed, 12);
    ctx.restore();
  }

  if (isThemed(s)) {
    paintEffect(ctx, s, t, after, stage, calm);
    return ctx.restore();
  }
  const element = s.kind ? EFFECT_STYLE[s.kind] : null;
  const tint = element?.color ?? C.red;

  if (flies(s.strike)) {
    const len = Math.max(38, size * 0.8);
    const far = Math.hypot(dx, dy);
    const over = missed ? Math.min(70, far * 0.35) : 0;
    const k = clamp((t - RELEASE) / (s.impact - RELEASE));
    if (t >= RELEASE || calm) {
      const arc = Math.min(110, far * (s.strike === "magia" ? 0.12 : 0.26));
      const spot = (q: number): [number, number] => [from[0] + (dx + Math.cos(angle) * over) * q, from[1] + (dy + Math.sin(angle) * over) * q - Math.sin(Math.PI * q) * arc];
      const [x, y] = spot(k);
      if (s.strike === "magia") {
        const beat = Math.floor(t / 55);
        if (k < 1)
          for (const [i, back] of [0.24, 0.16, 0.08].entries()) {
            if (k < back) continue;
            ctx.save();
            ctx.translate(...spot(k - back));
            spark(ctx, r * (0.14 + i * 0.07), s.color, hash(s.seed, beat, i));
            ctx.restore();
          }
        ctx.translate(x, y);
        if (k < 1) spark(ctx, r * 0.4, s.color, hash(s.seed, beat));
        else if (!missed) {
          const grow = out(clamp(after / 170));
          for (let i = 0; i < 9; i++) {
            const a = (i / 9) * Math.PI * 2 + (s.seed % 7);
            const [a0, a1] = [r * 0.3 + r * 0.45 * grow, r * 0.55 + r * (0.6 + (hash(s.seed, i) % 40) / 100) * grow];
            stroke(ctx, line(Math.cos(a) * a0, Math.sin(a) * a0, Math.cos(a) * a1, Math.sin(a) * a1), s.color, Math.max(3, r * 0.13), hash(s.seed, i));
          }
          if (after < 150) spark(ctx, r * 0.55 * (1 - after / 300), s.color, hash(s.seed, beat));
        }
      } else {
        if (element)
          for (const back of k < 1 ? [0.2, 0.1] : [0]) {
            if (k < back) continue;
            ctx.save();
            ctx.translate(...spot(k - back));
            spark(ctx, r * (k < 1 ? 0.2 : Math.max(0.05, 0.5 * (1 - after / 620))), tint, hash(s.seed, Math.floor(t / 55), back * 10));
            ctx.restore();
          }
        const [px, py] = spot(Math.max(0, k - 0.04));
        const [qx, qy] = spot(Math.min(1, k + 0.04));
        ctx.translate(x, y);
        // Fincada, ainda treme um pouco.
        const quiver = after > 0 ? Math.sin(after / 17) * 0.14 * Math.exp(-after / 90) : 0;
        ctx.rotate(Math.atan2(qy - py, qx - px) + quiver);
        if (s.strike === "flecha") arrow(ctx, len);
        else {
          ctx.rotate(k < 1 ? (t / 42) * right : 0);
          blade(ctx, len * 1.05);
        }
      }
    }
    return ctx.restore();
  }

  // Corpo a corpo: o traço cai um pouco antes do fim do avanço.
  const k = clamp((after + 45) / 120);
  if (k <= 0) return ctx.restore();
  ctx.translate(to[0] - (missed ? Math.cos(angle) * r * 0.9 : 0), to[1] - (missed ? r * 0.2 : 0));
  const width = Math.max(4, size * 0.09);
  switch (s.strike) {
    case "corte": {
      const a0 = right > 0 ? -2.5 : -0.64;
      const a1 = right > 0 ? 0.75 : -3.9;
      stroke(ctx, ellipse(-right * r * 0.35, 0, r * 1.15, r * 0.95, a0, a1), tint, width, s.seed, k);
      if (k > 0.35) stroke(ctx, ellipse(-right * r * 0.5, r * 0.06, r * 0.95, r * 0.75, a0, a1), element?.accent ?? C.pen, width * 0.45, s.seed + 1, (k - 0.35) / 0.65);
      break;
    }
    case "garra":
      for (let i = -1; i <= 1; i++) {
        const [x, y] = [i * r * 0.44, Math.abs(i) * r * 0.12];
        stroke(ctx, line(x + right * r * 0.42, y - r * 0.85, x + right * r * 0.12, y - r * 0.1, x - right * r * 0.36, y + r * 0.72), tint, width * 0.85, s.seed + i, clamp(k * 1.7 - (i + 1) * 0.3));
      }
      break;
    case "estocada": {
      const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
      stroke(ctx, line(-ux * r * 1.5, -uy * r * 1.5, ux * r * 0.25, uy * r * 0.25), tint, width, s.seed, k);
      if (k >= 1 && !missed) {
        ctx.translate(ux * r * 0.35, uy * r * 0.35);
        ctx.scale(out(clamp((after - 60) / 90)), out(clamp((after - 60) / 90)));
        burst(ctx, r * 0.55, element?.accent ?? C.paper, s.seed, 5);
      }
      break;
    }
    case "mordida": {
      const open = 1.15 * (1 - out(k));
      teeth(ctx, r * 0.95, open + 0.06, 1);
      teeth(ctx, r * 0.95, open + 0.06, -1);
      break;
    }
    default: {
      ctx.scale(out(k), out(k));
      ctx.rotate(0.1 * right);
      burst(ctx, r * 1.05, missed ? C.grid : (element?.color ?? "#f7922a"), s.seed, 8);
    }
  }
  ctx.restore();
}

/* ---------- área no ar (por cima dos quadrados riscados) ---------- */

export type AreaStage = {
  /** Origem da peça (ou centro do círculo), ponto final na tela, e centros dos quadrados atingidos. */
  from: readonly [number, number];
  to: readonly [number, number];
  points: readonly (readonly [number, number, number])[];
  /** Largura de um quadrado na tela e achatamento da perspectiva. */
  tile: number;
  squash: number;
};

/** O que sobe ou atravessa o ar numa magia em área (Bola de fogo, Relâmpago, Cone de frio, Sopro…). */
export function paintAreaSwing(ctx: Ctx2D, s: Swing, now: number, stage: AreaStage, calm: boolean): void {
  if (!s.area || !stage.points.length) return;
  const t = calm ? s.impact + 360 : now - s.at;
  if (t < s.impact && !calm) return;
  const kind: EffectKind = s.kind ?? (s.strike === "sopro" ? "gelo" : "energia");
  const st = EFFECT_STYLE[kind];
  const gone = calm ? 0 : clamp((t - (s.ms - 260)) / 260);
  const p = calm ? 0.65 : clamp((t - s.impact) / Math.max(1, s.ms - s.impact - 120));
  const beat = calm ? 0 : Math.floor(t / 70);
  const r = clamp(stage.tile * 0.42, 14, 48);
  const width = Math.max(3.4, stage.tile * 0.09);

  ctx.save();
  ctx.globalAlpha *= 1 - gone;

  if (s.area.shape === "linha") {
    // Do conjurador até o quadrado mais distante da linha.
    const farPt = stage.points.reduce((best, q) => (q[2] > best[2] ? q : best), stage.points[0]!);
    const drawP = calm ? 1 : clamp((t - s.impact) / 240);
    const beam =
      kind === "raio"
        ? jagged(stage.from[0], stage.from[1], farPt[0], farPt[1], hash(s.seed, beat), 10, Math.max(12, stage.tile * 0.28))
        : kind === "trovao" || kind === "psiquico"
          ? wavy(stage.from[0], stage.from[1], farPt[0], farPt[1], calm ? 0 : t / 70, 5, Math.max(8, stage.tile * 0.2))
          : line(stage.from[0], stage.from[1], farPt[0], farPt[1]);
    stroke(ctx, beam, st.color, width * 1.35, hash(s.seed, beat), drawP);
    ink(ctx, beam, { color: st.accent, width: width * 0.55, seed: hash(s.seed, beat, 2), amp: 0.8, progress: drawP });
  } else if (isCentered(s.area)) {
    // Onda expansiva a partir do centro + explosão / coluna central.
    const maxScreen = Math.max(stage.tile * 0.8, ...stage.points.map(([x, y]) => Math.hypot(x - stage.to[0], (y - stage.to[1]) / Math.max(0.45, stage.squash))));
    const ringR = maxScreen * out(clamp(p * 1.25));
    stroke(ctx, ellipse(stage.to[0], stage.to[1], ringR, ringR * stage.squash), st.color, width * 1.15, hash(s.seed, beat));
    if (kind === "trovao" || kind === "radiante" || kind === "escudo" || kind === "cura") {
      stroke(ctx, ellipse(stage.to[0], stage.to[1], ringR * 0.65, ringR * 0.65 * stage.squash), st.accent, width * 0.7, hash(s.seed, beat, 3));
    }
    if (kind === "fogo" || kind === "radiante" || kind === "raio") {
      const shaftAlpha = calm ? 0.75 : clamp(1 - p * 1.45);
      if (shaftAlpha > 0.05) {
        ctx.save();
        ctx.globalAlpha *= shaftAlpha;
        const beam = kind === "raio" ? jagged(stage.to[0], stage.to[1] - stage.tile * 3.2, stage.to[0], stage.to[1], hash(s.seed, beat), 7, r * 0.35) : line(stage.to[0], stage.to[1] - stage.tile * 2.8, stage.to[0], stage.to[1]);
        stroke(ctx, beam, st.color, Math.max(7, r * 0.55), hash(s.seed, beat, 4));
        ink(ctx, beam, { color: st.accent, width: Math.max(3.5, r * 0.24), seed: hash(s.seed, beat, 5) });
        ctx.restore();
      }
    }
    const core = calm ? 0.9 : Math.sin(Math.PI * clamp(p * 1.35));
    if (core > 0.05) {
      ctx.save();
      ctx.translate(stage.to[0], stage.to[1] - r * 0.25);
      ctx.scale(core, core);
      emblem(ctx, kind, r * 0.88, hash(s.seed, beat, 6));
      ctx.restore();
    }
  } else {
    // Cone: rajadas saindo da peça rumo à boca do cone.
    const step = Math.max(1, Math.floor(stage.points.length / 6));
    for (let i = 0; i < stage.points.length; i += step) {
      const [px, py] = stage.points[i]!;
      const q = calm ? 0.85 : clamp(p * 1.5 - (i % 3) * 0.12);
      if (q <= 0) continue;
      const sx = stage.from[0] + (px - stage.from[0]) * Math.max(0, q - 0.35);
      const sy = stage.from[1] + (py - stage.from[1]) * Math.max(0, q - 0.35);
      const ex = stage.from[0] + (px - stage.from[0]) * q;
      const ey = stage.from[1] + (py - stage.from[1]) * q;
      stroke(ctx, line(sx, sy, ex, ey), i % 2 ? st.accent : st.color, width * 0.85, hash(s.seed, i, beat));
    }
  }

  // Até 9 emblemas flutuando sobre os quadrados atingidos, seguindo a onda de propagação.
  const pickStep = Math.max(1, Math.ceil(stage.points.length / 9));
  for (let i = 0; i < stage.points.length; i += pickStep) {
    const [px, py, dist] = stage.points[i]!;
    const delay = (dist / s.area.far) * 320;
    const local = calm ? 0.55 : clamp((t - s.impact - delay) / 560);
    if (local <= 0 || local >= 1) continue;
    const lift = out(local) * r * (kind === "gelo" || kind === "cura" || kind === "fogo" || kind === "veneno" ? 1.1 : 0.65);
    const scale = calm ? 0.85 : Math.sin(Math.PI * local);
    ctx.save();
    ctx.globalAlpha *= scale;
    ctx.translate(px, py - lift);
    ctx.scale(0.55 + scale * 0.55, 0.55 + scale * 0.55);
    emblem(ctx, kind, r * 0.52, hash(s.seed, i, beat));
    ctx.restore();
  }

  ctx.restore();
}

/* ---------- números ---------- */

export type Float = { id: string; text: string; color: string; at: number; heavy: boolean; seed: number };
export const FLOAT_MS = 1250;

/** `scale` acompanha a lente: de longe, dois feridos lado a lado não podem tapar um ao outro. */
export function paintFloat(ctx: Ctx2D, f: Float, now: number, x: number, y: number, scale: number, calm: boolean): void {
  const t = now - f.at;
  if (t < 0 || t > FLOAT_MS) return;
  const k = calm ? 1 : clamp(t / 190);
  const size = (f.heavy ? 46 : 36) * scale * (calm ? 1 : k < 1 ? 0.5 + 0.75 * out(k) : 1 + 0.25 * (1 - clamp((t - 190) / 110)));
  ctx.save();
  ctx.translate(x, y - (calm ? 14 : 34 * scale * out(clamp(t / 700))));
  ctx.rotate((((f.seed % 9) - 4) * Math.PI) / 180);
  if (!calm) ctx.globalAlpha *= 1 - clamp((t - (FLOAT_MS - 260)) / 260);
  ctx.font = `900 ${size}px 'Londrina Solid', sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.lineJoin = "round";
  ctx.strokeStyle = C.pen;
  ctx.lineWidth = size * 0.3;
  ctx.strokeText(f.text, 0, 0);
  ctx.strokeStyle = C.paper;
  ctx.lineWidth = size * 0.2;
  ctx.strokeText(f.text, 0, 0);
  ctx.fillStyle = f.color;
  ctx.fillText(f.text, 0, 0);
  ctx.restore();
}
