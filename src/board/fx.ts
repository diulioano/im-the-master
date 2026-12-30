/**
 * Golpes e reações, no mesmo papel e lápis do resto. Aqui só há tempo e traço:
 * nada disto muda onde a peça está, o que clica nela ou o que o mestre decidiu.
 */
import type { Strike } from "../../shared/srd";
import { C } from "../ink/colors";
import { ellipse, hash, ink, line, pencil, poly, rng, trace, type Line } from "../ink/ink";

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

export type Swing = {
  by: string;
  to: string | null;
  strike: Strike;
  at: number;
  /** Do começo até encostar, e até sumir. */
  impact: number;
  ms: number;
  crit: "acerto" | "falha" | null;
  color: string;
  seed: number;
  area: { cells: Map<number, number>; far: number } | null;
};

const FLYING = new Set<Strike>(["flecha", "arremesso", "magia"]);
export const flies = (s: Strike): boolean => FLYING.has(s);
const RELEASE = 150;

export function swingTimes(strike: Strike, squares: number, area: boolean): { impact: number; ms: number } {
  if (area) return { impact: RELEASE, ms: 1250 };
  if (!flies(strike)) return { impact: 200, ms: 520 };
  const impact = RELEASE + clamp(110 + squares * 26, 170, 420);
  return { impact, ms: impact + (strike === "magia" ? 380 : 620) };
}

/** Quem ataca: recua, avança, volta. `toward` é a direção do alvo na tela, já com tamanho 1. */
export function attackerPose(s: Swing, now: number, toward: readonly [number, number]): Pose | null {
  const t = now - s.at;
  if (t < 0 || t > s.ms) return null;
  const side = toward[0] < 0 ? -1 : 1;
  if (s.area || flies(s.strike)) {
    const pull = t < RELEASE ? both(t / RELEASE) : 1 - out(clamp((t - RELEASE) / 220));
    const lift = s.strike === "magia" || s.area ? 0.16 * pull : 0;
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

function star(r: number, spikes: number, seed: number): Line {
  const random = rng(seed);
  const xy: number[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
    const d = i % 2 ? r * 0.52 : r * (0.82 + random() * 0.36);
    xy.push(Math.cos(a) * d, Math.sin(a) * d);
  }
  return poly(...xy);
}

function burst(ctx: Ctx2D, r: number, fill: string, seed: number, spikes = 9): void {
  const l = star(r, spikes, seed);
  ctx.lineJoin = "round";
  ctx.strokeStyle = C.paper;
  ctx.lineWidth = r * 0.2;
  ctx.beginPath();
  trace(ctx, l);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = C.paper;
  ctx.fill();
  pencil(ctx, l, { color: fill, seed, gap: Math.max(2.4, r * 0.11), tint: 0.75, alpha: 0.7 });
  ink(ctx, l, { color: C.pen, width: Math.max(1.8, r * 0.07), seed, amp: 0.8 });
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

export type Stage = {
  /** Meio do corpo de quem ataca e do alvo, na tela, e o tamanho do alvo. */
  from: readonly [number, number];
  to: readonly [number, number];
  size: number;
};

/** O que o golpe deixa no ar. Pinta por cima das peças; `calm` mostra só o instante do impacto. */
export function paintSwing(ctx: Ctx2D, s: Swing, now: number, { from, to, size }: Stage, calm: boolean): void {
  if (s.area) return;
  const t = calm ? s.impact + 90 : now - s.at;
  if (t < 0) return;
  const gone = calm ? 0 : clamp((t - (s.ms - 170)) / 170);
  const after = t - s.impact;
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
        if (k < 1) for (const [i, back] of [0.24, 0.16, 0.08].entries()) {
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
      stroke(ctx, ellipse(-right * r * 0.35, 0, r * 1.15, r * 0.95, a0, a1), C.red, width, s.seed, k);
      if (k > 0.35) stroke(ctx, ellipse(-right * r * 0.5, r * 0.06, r * 0.95, r * 0.75, a0, a1), C.pen, width * 0.45, s.seed + 1, (k - 0.35) / 0.65);
      break;
    }
    case "garra":
      for (let i = -1; i <= 1; i++) {
        const [x, y] = [i * r * 0.44, Math.abs(i) * r * 0.12];
        stroke(ctx, line(x + right * r * 0.42, y - r * 0.85, x + right * r * 0.12, y - r * 0.1, x - right * r * 0.36, y + r * 0.72), C.red, width * 0.85, s.seed + i, clamp(k * 1.7 - (i + 1) * 0.3));
      }
      break;
    case "estocada": {
      const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
      stroke(ctx, line(-ux * r * 1.5, -uy * r * 1.5, ux * r * 0.25, uy * r * 0.25), C.red, width, s.seed, k);
      if (k >= 1 && !missed) {
        ctx.translate(ux * r * 0.35, uy * r * 0.35);
        ctx.scale(out(clamp((after - 60) / 90)), out(clamp((after - 60) / 90)));
        burst(ctx, r * 0.55, C.paper, s.seed, 5);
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
      burst(ctx, r * 1.05, missed ? C.grid : "#f7922a", s.seed, 8);
    }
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
