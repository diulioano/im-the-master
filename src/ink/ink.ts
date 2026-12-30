/**
 * Motor de desenho à mão. Tudo no tabuleiro passa por aqui: um traço nunca é
 * reto, a pressão da caneta varia e a cor é lápis de cor passado por cima.
 * O mesmo `seed` sempre produz o mesmo desenho.
 */

export type Pt = readonly [number, number];
export type Line = Pt[];

/* ---------- sorte com semente ---------- */

export function hash(...parts: (number | string)[]): number {
  let h = 2166136261;
  for (const p of parts) {
    const s = String(p);
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    h = Math.imul(h ^ 124, 16777619);
  }
  return h >>> 0;
}

export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ruído suave de uma dimensão em −1..1. */
function smoothNoise(seed: number): (t: number) => number {
  const at = (i: number) => (hash(seed, i) / 4294967295) * 2 - 1;
  return (t) => {
    const i = Math.floor(t);
    const f = t - i;
    const u = f * f * (3 - 2 * f);
    return at(i) * (1 - u) + at(i + 1) * u;
  };
}

/* ---------- formas ---------- */

/** Path com M, L, C, Q e Z absolutos → linhas. É o bastante para os recortes. */
export function pathLines(d: string): Line[] {
  const out: Line[] = [];
  const tokens = d.match(/[MLCQZ]|-?\d*\.?\d+/g) ?? [];
  let cur: Pt[] = [];
  let cmd = "";
  let i = 0;
  const num = () => Number(tokens[i++]);
  while (i < tokens.length) {
    const t = tokens[i]!;
    if (/[MLCQZ]/.test(t)) {
      cmd = t;
      i++;
      if (cmd === "Z") {
        if (cur[0]) cur.push(cur[0]);
        continue;
      }
    }
    const last = cur[cur.length - 1] ?? [0, 0];
    if (cmd === "M") {
      if (cur.length) out.push(cur);
      cur = [[num(), num()]];
      cmd = "L";
    } else if (cmd === "L") {
      cur.push([num(), num()]);
    } else if (cmd === "Q" || cmd === "C") {
      const c1: Pt = [num(), num()];
      const c2: Pt = cmd === "C" ? [num(), num()] : c1;
      const end: Pt = [num(), num()];
      for (let k = 1; k <= 14; k++) {
        const s = k / 14;
        const r = 1 - s;
        if (cmd === "Q") {
          cur.push([r * r * last[0] + 2 * r * s * c1[0] + s * s * end[0], r * r * last[1] + 2 * r * s * c1[1] + s * s * end[1]]);
        } else {
          const a = r * r * r;
          const b = 3 * r * r * s;
          const c = 3 * r * s * s;
          const e = s * s * s;
          cur.push([a * last[0] + b * c1[0] + c * c2[0] + e * end[0], a * last[1] + b * c1[1] + c * c2[1] + e * end[1]]);
        }
      }
    } else {
      i++;
    }
  }
  if (cur.length) out.push(cur);
  return out;
}

export function ellipse(cx: number, cy: number, rx: number, ry = rx, from = 0, to = Math.PI * 2): Line {
  const n = Math.max(10, Math.ceil((Math.abs(to - from) * Math.max(rx, ry)) / 2.5));
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as Pt;
  });
}

export const poly = (...xy: number[]): Line => {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < xy.length; i += 2) out.push([xy[i]!, xy[i + 1]!]);
  if (out[0]) out.push(out[0]);
  return out;
};

export const line = (...xy: number[]): Line => poly(...xy).slice(0, -1);

export function lengthOf(l: Line): number {
  let s = 0;
  for (let i = 1; i < l.length; i++) s += Math.hypot(l[i]![0] - l[i - 1]![0], l[i]![1] - l[i - 1]![1]);
  return s;
}

/** Pontos a cada `step`, para o traço tremer por igual em retas e curvas. */
function resample(l: Line, step: number): Line {
  const out: Pt[] = [];
  if (!l[0]) return out;
  out.push(l[0]);
  let carry = 0;
  for (let i = 1; i < l.length; i++) {
    const [ax, ay] = l[i - 1]!;
    const [bx, by] = l[i]!;
    const len = Math.hypot(bx - ax, by - ay);
    let d = step - carry;
    while (d < len) {
      out.push([ax + ((bx - ax) * d) / len, ay + ((by - ay) * d) / len]);
      d += step;
    }
    carry = len - (d - step);
  }
  out.push(l[l.length - 1]!);
  return out;
}

export function wobble(l: Line, seed: number, amp: number, step = 6): Line {
  const nx = smoothNoise(hash(seed, "x"));
  const ny = smoothNoise(hash(seed, "y"));
  // Forma pequena precisa de passo curto, senão um olho vira hexágono.
  const pts = resample(l, Math.min(step, Math.max(1.2, lengthOf(l) / 14)));
  const closed = l.length > 2 && l[0]![0] === l[l.length - 1]![0] && l[0]![1] === l[l.length - 1]![1];
  const n = pts.length - 1;
  return pts.map(([x, y], i) => {
    // Fecha a forma sem salto: o fim do ruído volta para o começo.
    const k = closed && i > n * 0.8 ? (i - n * 0.8) / (n * 0.2) : 0;
    const t = i * 0.55;
    const dx = nx(t) * (1 - k) + nx(0) * k;
    const dy = ny(t) * (1 - k) + ny(0) * k;
    return [x + dx * amp, y + dy * amp];
  });
}

/* ---------- tinta ---------- */

export type InkStyle = { color: string; width: number; seed: number; amp?: number; /** 0..1: quanto do traço já saiu da caneta. */ progress?: number; alpha?: number };

/** Traço de caneta com pressão: afina nas pontas e engrossa no meio. */
export function ink(ctx: CanvasRenderingContext2D, l: Line, s: InkStyle): void {
  const progress = s.progress ?? 1;
  if (progress <= 0 || l.length < 2) return;
  let pts = wobble(l, s.seed, s.amp ?? 0.9);
  if (progress < 1) pts = pts.slice(0, Math.max(2, Math.ceil(pts.length * progress)));
  const press = smoothNoise(hash(s.seed, "p"));
  const n = pts.length - 1;
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[Math.min(n, i + 1)]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const taper = Math.min(1, 0.45 + Math.min(i, n - i) * 0.22);
    const w = (s.width / 2) * taper * (0.85 + press(i * 0.35) * 0.28);
    const ox = (-(b[1] - a[1]) / len) * w;
    const oy = ((b[0] - a[0]) / len) * w;
    const p = pts[i]!;
    left.push([p[0] + ox, p[1] + oy]);
    right.push([p[0] - ox, p[1] - oy]);
  }
  ctx.save();
  if (s.alpha !== undefined) ctx.globalAlpha *= s.alpha;
  ctx.fillStyle = s.color;
  ctx.beginPath();
  trace(ctx, left);
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i]![0], right[i]![1]);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function trace(ctx: CanvasRenderingContext2D, l: Line): void {
  l.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
}

export type PencilStyle = { color: string; seed: number; /** Espaço entre riscos. */ gap?: number; angle?: number; width?: number; alpha?: number; tint?: number };

/** Preenche como lápis de cor: uma base clara e riscos que não cobrem tudo. */
export function pencil(ctx: CanvasRenderingContext2D, l: Line, s: PencilStyle): void {
  if (l.length < 3) return;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of l) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x);
    y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  const random = rng(s.seed);
  const angle = s.angle ?? -0.9;
  const gap = s.gap ?? 3;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const reach = Math.hypot(x1 - x0, y1 - y0) / 2 + gap;
  ctx.save();
  ctx.beginPath();
  trace(ctx, l);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = s.color;
  ctx.globalAlpha *= s.tint ?? 0.55;
  ctx.fillRect(x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 2);
  ctx.globalAlpha = (ctx.globalAlpha / (s.tint ?? 0.55)) * (s.alpha ?? 0.6);
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.strokeStyle = s.color;
  ctx.lineCap = "round";
  for (let y = -reach; y < reach; y += gap * (0.7 + random() * 0.6)) {
    ctx.lineWidth = (s.width ?? gap * 0.62) * (0.7 + random() * 0.6);
    ctx.beginPath();
    ctx.moveTo(-reach, y + (random() - 0.5) * gap);
    ctx.quadraticCurveTo(0, y + (random() - 0.5) * gap * 2, reach, y + (random() - 0.5) * gap);
    ctx.stroke();
  }
  ctx.restore();
}

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return [c, c.getContext("2d")!];
}
