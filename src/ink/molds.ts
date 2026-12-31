/** Os moldes dos monstros: corpos prontos que cada bicho veste com a sua cor, a sua cabeça e o que tiver de só seu. */
import { ellipse as el, line, poly, type Line } from "./ink";
import { K, dot, eyes, f, mirror, move, p, s, type Shape, type Sprite } from "./shapes";

export const RED = "#c9372c";

/** Encolhe ou estica até caber na caixa, com os pés no chão. O traço engrossa menos que o desenho, para o grande não virar borrão. */
export function fit(shapes: Shape[], w: number, h: number): Sprite {
  const xs = shapes.flatMap((q) => q.l.map(([x]) => x));
  const ys = shapes.flatMap((q) => q.l.map(([, y]) => y));
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min(w / (x1 - x0), h / (y1 - y0));
  const pen = Math.sqrt(k);
  return { w: (x1 - x0) * k, h: (y1 - y0) * k, shapes: move(shapes, -x0 * k, -y0 * k, k).map((q) => ({ ...q, ink: (q.ink ?? 2.6) * pen, gap: (q.gap ?? 3) * pen })) };
}

/** Tubo que afina ao longo de uma linha: cauda, pescoço, cobra, galho. */
export function tube(l: Line, from: number, to: number): Line {
  const side = (d: number): Line =>
    l.map(([x, y], i) => {
      const [ax, ay] = l[Math.max(0, i - 1)]!;
      const [bx, by] = l[Math.min(l.length - 1, i + 1)]!;
      const n = Math.hypot(bx - ax, by - ay) || 1;
      const r = (from + ((to - from) * i) / Math.max(1, l.length - 1)) * d;
      return [x - ((by - ay) / n) * r, y + ((bx - ax) / n) * r] as const;
    });
  const left = side(1);
  return [...left, ...side(-1).reverse(), left[0]!];
}
export const both = (make: (d: 1 | -1) => Shape[]): Shape[] => ([-1, 1] as const).flatMap(make);
export const fang = (x: number, y: number, h = 7, w = 2.4): Shape => f(poly(x - w, y, x + w, y, x, y + h), K.bone, { ink: 1.5 });
/** Asa de morcego vista de frente, saindo de (0, 0) para a direita. */
export const wing = (color: string): Shape[] => [
  f(p("M0 0 C14 -30 40 -54 76 -58 C68 -44 78 -32 68 -22 C74 -10 58 -2 54 10 C42 6 34 14 24 18 C16 24 6 22 0 18 Z"), color, { gap: 3.6 }),
  s(line(4, 2, 70, -52), 2.2), s(line(6, 8, 64, -20), 2), s(line(6, 13, 50, 8), 2),
];
export const wings = (color: string, y: number, k = 1): Shape[] => [...move(wing(color), 58, y, k), ...mirror(move(wing(color), 58, y, k), 50)];
export const flame = (x: number, y: number, h: number, color = K.fire): Shape => f(p(`M${x - h * 0.32} ${y} C${x - h * 0.6} ${y - h * 0.4} ${x - h * 0.1} ${y - h * 0.5} ${x} ${y - h} C${x + h * 0.15} ${y - h * 0.6} ${x + h * 0.6} ${y - h * 0.4} ${x + h * 0.32} ${y} Q${x} ${y + h * 0.12} ${x - h * 0.32} ${y} Z`), color, { ink: 2 });

/* ---------- moldes ---------- */

/** De frente, em duas pernas, com o corpo de quem não é gente. A cabeça (centro em 50, 40) é sempre por conta do bicho. */
export type Brute = { skin: string; top?: string; loin?: string; half?: number; leg?: number; arm?: number; claws?: boolean; back?: Shape[]; chest?: Shape[]; head: Shape[]; front?: Shape[] };
export function brute(o: Brute): Shape[] {
  const w = o.half ?? 22;
  const t = o.leg ?? 6;
  const a = o.arm ?? 6;
  // O magrinho também precisa de um vão entre as pernas.
  const hip = Math.max(w - 13, t + 2);
  return [
    ...(o.back ?? []),
    ...both((d) => [f(poly(50 + d * hip - t, 96, 50 + d * hip + t, 96, 50 + d * (hip + 1) + t, 120, 50 + d * (hip + 1) - t, 120), o.skin), f(p(`M${50 + d * (hip + 2) - t - 4} 124 C${50 + d * (hip + 2) - t - 4} 114 ${50 + d * (hip + 2) + t + 4} 114 ${50 + d * (hip + 2) + t + 4} 124 Z`), o.skin)]),
    // Braço 0: quem levanta os braços ou tem asa no lugar desenha os seus.
    ...(!a ? [] : both((d) => [f(tube(p(`M${50 + d * (w - 4)} 69 Q${50 + d * (w + 15)} 72 ${50 + d * (w + 13)} 94`), a + 1.5, a - 1), o.skin), f(el(50 + d * (w + 13), 96, a + 0.5), o.skin), ...(o.claws ? [-3, 0, 3].map((i) => s(line(50 + d * (w + 13) + i, 100, 50 + d * (w + 13) + i * 1.5, 108), 2)) : [])])),
    f(p(`M${50 - w} 67 Q50 57 ${50 + w} 67 L${50 + w + 1} 98 Q50 106 ${50 - w - 1} 98 Z`), o.top ?? o.skin),
    ...(o.chest ?? []),
    ...(o.loin ? [f(p(`M${50 - w - 1} 91 Q50 98 ${50 + w + 1} 91 L${50 + w} 106 L${50 + w * 0.5} 101 L50 111 L${50 - w * 0.5} 101 L${50 - w} 106 Z`), o.loin)] : []),
    ...o.head,
    ...(o.front ?? []),
  ];
}
/** Onde ficam as mãos do bruto. */
export const hands = (half = 22): { l: number; r: number; y: number } => ({ l: 50 - half - 13, r: 50 + half + 13, y: 96 });

/** De lado, em quatro patas, olhando para a direita. O corpo vai de (30, 58) a (146, 104); cabeça e rabo são por conta do bicho. */
export type Quad = { hide: string; legs?: number; foot?: string; tail: Shape[]; back?: Shape[]; belly?: number; over?: Shape[]; head: Shape[] };
export function quad(o: Quad): Shape[] {
  const t = o.legs ?? 8;
  const b = o.belly ?? 104;
  const leg = (x: number, lean: number): Shape[] => [f(poly(x - t, b - 20, x + t, b - 20, x + t * 0.7 + lean, 146, x - t * 0.7 + lean, 146), o.hide), f(p(`M${x - t + lean} 150 C${x - t + lean} 141 ${x + t + 5 + lean} 141 ${x + t + 6 + lean} 150 Z`), o.foot ?? o.hide)];
  return [
    ...o.tail, ...(o.back ?? []), ...leg(58, -2), ...leg(122, 2),
    f(p(`M30 78 C32 54 62 58 90 60 C116 54 144 52 148 74 C150 ${b - 4} 128 ${b} 92 ${b} C52 ${b + 4} 28 ${b} 30 78 Z`), o.hide, { gap: 3.2 }),
    ...leg(44, -2), ...leg(136, 2), ...(o.over ?? []), ...o.head,
  ];
}

export type Dragon = { hide: string; wing: string; eye: string; horns?: Shape[] };
/** O dragão sentado. O branco foi o primeiro; os outros trocam as cores e os chifres. */
export const dragon = (o: Dragon): Sprite => ({ w: 230, h: 210, shapes: move([
    f(p("M92 92 C60 60 40 18 6 10 C16 34 4 46 14 62 C8 78 26 86 28 102 C44 98 52 114 66 116 C80 122 96 118 104 112 Z"), o.wing, { gap: 4 }), s(line(94, 96, 14, 18), 2.6), s(line(92, 102, 18, 64), 2.4), s(line(92, 108, 32, 100), 2.4),
    f(p("M128 90 C146 54 176 22 214 18 C200 38 214 52 202 66 C208 82 188 90 184 104 C170 102 160 112 148 112 C138 116 126 112 122 108 Z"), o.wing, { gap: 4 }), s(line(128, 94, 206, 24), 2.6), s(line(130, 102, 200, 68), 2.4),
    f(p("M60 158 C22 176 8 204 48 202 C76 202 78 192 66 190 C48 192 44 182 72 176 Z"), o.hide), f(p("M70 196 C68 176 100 176 102 196 Z"), o.hide), f(p("M122 196 C124 176 156 176 154 196 Z"), o.hide),
    f(p("M66 138 C68 100 92 92 108 92 C136 92 156 110 156 144 C158 176 138 190 112 190 C82 190 64 174 66 138 Z"), o.hide, { gap: 4 }), f(p("M92 116 Q112 104 130 116 C140 144 134 176 112 180 C90 176 82 144 92 116 Z"), o.wing), ...[128, 142, 156, 168].map((y) => s(p(`M${92 - (y - 142) * 0.02} ${y} Q112 ${y + 6} 132 ${y}`), 2)),
    f(p("M98 106 C88 84 92 70 100 60 L134 62 C134 76 134 90 128 108 Z"), o.hide), ...(o.horns ?? [f(poly(86, 34, 66, 8, 100, 24), o.wing), f(poly(136, 34, 156, 6, 122, 22), o.wing)]),
    f(p("M84 44 C82 20 142 18 142 44 C146 58 136 62 136 72 C134 86 94 86 90 72 C90 62 80 58 84 44 Z"), o.hide, { gap: 3.4 }), f(el(101, 44, 6, 7), o.eye, { ink: 2 }), f(el(126, 44, 6, 7), o.eye, { ink: 2 }), dot(102, 45, 2.6), dot(125, 45, 2.6), s(line(92, 34, 107, 39), 3.4), s(line(135, 34, 120, 39), 3.4), dot(107, 64, 2), dot(120, 64, 2), s(p("M94 72 Q113 82 132 72"), 2.6), f(poly(99, 74, 105, 76, 101, 85), K.bone, { ink: 1.7 }), f(poly(128, 74, 122, 76, 126, 85), K.bone, { ink: 1.7 }),
    f(p("M72 148 C60 150 58 164 66 168 L78 162 Z"), o.hide), f(p("M150 148 C162 150 164 164 156 168 L144 162 Z"), o.hide),
  ], 3, 8) });

/* ---------- caras ---------- */

export const skull = (x: number, y: number, k = 1): Shape[] => move([
  f(p("M-20 0 C-22 -24 22 -24 20 0 C20 8 14 10 12 18 L-12 18 C-14 10 -20 8 -20 0 Z"), K.bone), f(el(-8, 0, 6, 7), K.black, { tint: 0.95 }), f(el(8, 0, 6, 7), K.black, { tint: 0.95 }),
  s(poly(0, 7, -3, 11, 3, 11), 1.6), ...[-6, 0, 6].map((i) => s(line(i, 13, i, 18), 1.6)),
], x, y, k);
/** Focinho de réptil de frente, com dentes à mostra. */
export const snout = (skin: string, eye: string): Shape[] => [
  f(p("M30 38 C30 18 70 18 70 38 C72 48 64 52 63 60 C60 70 40 70 37 60 C36 52 28 48 30 38 Z"), skin), f(el(39, 37, 4.5, 5), eye, { ink: 2 }), f(el(61, 37, 4.5, 5), eye, { ink: 2 }), dot(39, 38, 2), dot(61, 38, 2),
  dot(46, 54, 1.5), dot(54, 54, 1.5), s(p("M38 60 Q50 66 62 60"), 2), fang(43, 61, 6), fang(57, 61, 6),
];
export const bones = (x: number, y: number): Shape[] => [s(line(x, y, x + 16, y + 6), 4.4, K.bone), f(el(x, y, 3.4), K.bone, { ink: 1.5 }), f(el(x + 16, y + 6, 3.4), K.bone, { ink: 1.5 })];

/** Os ursos, de lado. */
export const bear = (hide: string, muzzle: string): Shape[] => quad({
    hide, legs: 11, belly: 112, tail: [f(el(30, 70, 7), hide)],
    over: [f(p("M100 62 C108 36 140 34 150 62 C150 84 120 88 104 80 Z"), hide, { gap: 3.2 }), ...[36, 48, 128, 140].map((x) => s(line(x + 6, 146, x + 7, 150), 2))],
    head: [f(el(140, 28, 9), hide), f(el(166, 26, 8), hide), f(p("M128 46 C126 22 176 18 178 44 C190 48 196 54 192 62 C188 72 172 72 164 72 C142 78 130 66 128 46 Z"), hide, { gap: 2.8 }), f(p("M170 50 C184 46 198 54 192 64 C186 72 174 70 168 68 Z"), muzzle), f(el(191, 54, 5, 4), K.black, { tint: 0.95 }), dot(162, 42, 2.8), s(p("M170 66 Q180 66 188 63"), 2.2), fang(178, 65, 6)],
  });
/** O dragão adulto: maior, com crista de espinhos na testa e o sopro escapando da boca. */
export const adult = (o: Dragon & { horns: Shape[] }, breath: Shape[]): Sprite => fit([...dragon({ ...o, horns: [...o.horns, ...[100, 113, 126].map((x, i) => f(poly(x - 5, 28, x, i === 1 ? 2 : 10, x + 5, 28), o.wing))] }).shapes, ...breath], 320, 310);
/** Asa de penas aberta, saindo de (0, 0) para a direita. */
export const plume = (color: string, tip: string): Shape[] => [
  f(p("M0 4 C20 -30 52 -54 92 -56 C98 -44 92 -36 86 -32 C96 -28 92 -14 82 -12 C90 -4 82 8 72 6 C76 16 64 24 56 18 C56 30 42 32 36 24 C28 34 10 30 0 22 Z"), tip, { gap: 3.4 }),
  f(p("M0 4 C16 -22 40 -42 70 -44 C68 -30 54 -20 46 -8 C36 0 20 10 0 14 Z"), color, { gap: 3 }), s(line(48, -4, 78, -14), 2), s(line(40, 4, 66, 4), 2), s(line(60, -20, 84, -34), 2),
];
export const plumes = (color: string, tip: string, x: number, y: number, k = 1): Shape[] => [...move(plume(color, tip), x, y, k), ...mirror(move(plume(color, tip), x, y, k), 100)];
/** Ave de rapina de frente, asas abertas, num quadro de 200 de largura. */
export const raptor = (o: { body: string; wing: string; tip: string; head: string; crest?: Shape[]; under?: Shape[] }): Shape[] => [
  ...plumes(o.wing, o.tip, 122, 92, 1.05), f(p("M78 150 L64 192 L84 182 L100 198 L116 182 L136 192 L122 150 Z"), o.tip),
  ...(o.under ?? []),
  f(p("M70 98 C70 70 130 70 130 98 C136 134 122 162 100 166 C78 162 64 134 70 98 Z"), o.body, { gap: 3.2 }), ...[104, 118, 132, 146].flatMap((y, i) => (i % 2 ? [92, 108] : [84, 100, 116]).map((x) => s(p(`M${x - 6} ${y} Q${x} ${y + 7} ${x + 6} ${y}`), 1.9))),
  ...both((d) => [f(poly(100 + d * 14 - 5, 158, 100 + d * 14 + 5, 158, 100 + d * 14 + 5, 178, 100 + d * 14 - 5, 178), K.gold), ...[-9, 0, 9].map((x) => f(p(`M${100 + d * 14 + x - 4} 178 C${100 + d * 14 + x - 6} 190 ${100 + d * 14 + x} 194 ${100 + d * 14 + x} 194 C${100 + d * 14 + x} 194 ${100 + d * 14 + x + 6} 190 ${100 + d * 14 + x + 4} 178 Z`), K.gold, { ink: 2 }))]),
  ...(o.crest ?? []), f(p("M72 58 C70 24 130 24 128 58 C132 76 124 86 116 92 L108 84 L100 94 L92 84 L84 92 C76 86 68 76 72 58 Z"), o.head), f(el(86, 56, 7), K.gold, { ink: 2 }), f(el(114, 56, 7), K.gold, { ink: 2 }), dot(87, 57, 3), dot(113, 57, 3), s(line(74, 45, 94, 53), 4), s(line(126, 45, 106, 53), 4), f(p("M90 60 Q100 50 110 60 C112 74 106 82 100 88 C94 82 88 74 90 60 Z"), K.gold), s(line(96, 64, 95, 67), 1.8), s(line(104, 64, 105, 67), 1.8),
];
/** Quem paira: manto rasgado no lugar das pernas. */
export const shroud = (color: string, o: Partial<Shape> = {}): Shape => f(p("M26 58 C28 48 72 48 74 58 C82 80 82 96 92 112 C82 110 80 118 74 128 C68 114 62 120 56 134 C50 118 44 122 38 132 C34 116 26 118 14 122 C22 100 18 80 26 58 Z"), color, { gap: 3.6, ...o });
export const bolt = (x: number, y: number, k = 1): Shape => f(move([f(poly(4, 0, 12, 0, 8, 12, 15, 12, 2, 34, 5, 18, -2, 18), K.gold)], x, y, k)[0]!.l, K.gold, { ink: 2 });
export const boulder = (x: number, y: number, r: number): Shape[] => [f(poly(x - r, y + r * 0.3, x - r * 0.7, y - r * 0.7, x + r * 0.1, y - r, x + r * 0.9, y - r * 0.5, x + r, y + r * 0.4, x + r * 0.3, y + r, x - r * 0.6, y + r * 0.9), K.stone), s(line(x - r * 0.4, y - r * 0.4, x, y, x - r * 0.1, y + r * 0.5), 2)];

/* ---------- bichos com parentes ---------- */

export const rat = (hide: string): Shape[] => quad({
    hide, legs: 5, foot: K.pink, belly: 122, tail: [f(tube(p("M36 104 C0 116 -14 84 -34 100 C-44 108 -50 98 -48 90"), 5, 1.4), K.pink)],
    back: [], over: [f(p("M30 98 C28 58 84 52 116 66 C142 72 150 96 146 108 C130 126 50 130 30 98 Z"), hide, { gap: 3 })],
    head: [f(el(134, 56, 13, 15), K.pink), f(p("M118 88 C118 62 150 60 162 76 C176 84 186 94 186 100 C176 112 134 114 118 88 Z"), hide), f(el(150, 58, 11, 13), K.pink), dot(160, 86, 3.4), f(el(187, 99, 4), K.pink, { ink: 2 }), f(poly(168, 106, 175, 105, 172, 116), K.bone, { ink: 1.6 }), s(line(172, 98, 192, 88), 1.5), s(line(172, 101, 196, 108), 1.5)],
  });
export const horse = (hide: string, mane: string, tack: Shape[] = [], foot = mane): Shape[] => quad({
    hide, legs: 7, foot, belly: 100, tail: [f(p("M36 66 C10 60 4 92 10 122 C20 116 24 96 38 84 Z"), mane, { gap: 2.6 })],
    over: [f(p("M118 64 C124 34 134 14 150 6 L170 24 C158 40 152 62 150 86 C136 96 118 88 118 64 Z"), hide, { gap: 3 }), f(p("M114 62 C112 34 124 8 148 -4 C148 8 138 14 136 28 C130 32 134 42 126 48 C126 56 122 60 114 62 Z"), mane, { gap: 2.6 }), ...tack],
    head: [f(poly(146, 4, 146, -14, 156, 0), hide), f(p("M144 10 C146 -4 162 -4 168 6 C178 20 194 28 194 38 C192 48 178 46 172 40 C160 36 144 28 144 10 Z"), hide), dot(163, 11, 2.8), dot(189, 35, 1.8)],
  });
/** Sela com estribo e a rédea que passa por cima da cabeça. */
export const saddle = (cloth: string): Shape[] => [f(p("M66 54 C72 46 98 46 106 54 L104 78 L70 78 Z"), cloth), f(p("M72 56 C70 42 78 44 84 50 L98 48 C104 48 104 54 100 58 Z"), K.dark), s(line(88, 78, 88, 92), 2.6), s(el(88, 95, 4), 2.2)];
export const REINS: Shape[] = [s(line(176, 40, 184, 22), 2.6, K.dark), s(p("M178 40 C160 60 130 56 102 54"), 2.2, K.dark), f(p("M158 0 L162 12 L156 14 Z"), K.snow, { ink: 1.4 })];
export const snake = (hide: string, mark: string): Shape[] => [
    f(tube(p("M4 104 C20 92 40 104 60 108"), 1.5, 6), hide), f(tube(p("M60 108 C100 118 118 100 92 92 C60 86 14 94 22 74"), 7, 9), hide), f(tube(p("M22 74 C30 58 92 72 88 52 C84 40 58 48 52 32"), 9, 8), hide),
    ...[[34, 102], [80, 106], [94, 98], [66, 91], [36, 87], [40, 66], [62, 62], [82, 54], [64, 42]].map(([x, y]) => f(poly(x! - 5, y!, x!, y! - 4, x! + 5, y!, x!, y! + 4), mark, { ink: 1.5 })),
    f(p("M34 24 C34 6 62 2 74 14 C84 20 86 28 78 32 C66 40 38 42 34 24 Z"), hide), f(el(58, 16, 4.6), K.gold, { ink: 1.8 }), s(line(58, 12, 58, 20), 2.2), fang(70, 31, 9, 2), fang(77, 29, 8, 1.8), s(line(80, 26, 96, 24), 2.4, K.red), s(line(96, 24, 104, 18), 2, K.red), s(line(96, 24, 104, 29), 2, K.red),
  ];
export const scorpion = (hide: string, leg: string): Shape[] => [
    ...both((d) => [[0, 40], [10, 50], [20, 54]].map(([y, x]) => s(p(`M${100 + d * 22} ${110 + y!} Q${100 + d * (x! + 6)} ${96 + y!} ${100 + d * (x! + 22)} ${128 + y!}`), 5, leg))),
    f(tube(p("M100 104 C100 70 150 66 146 36 C142 10 108 8 96 24"), 13, 6), hide), ...[[108, 82], [128, 66], [145, 48], [140, 26], [122, 14]].map(([x, y]) => s(el(x!, y!, 7, 4), 2)), f(p("M104 14 C92 10 82 18 82 28 C80 38 76 42 72 46 C86 46 100 38 104 26 Z"), K.black),
    f(p("M70 122 C68 96 132 96 130 122 C134 148 120 158 100 158 C80 158 66 148 70 122 Z"), hide, { gap: 3.4 }), s(p("M72 116 Q100 126 128 116"), 2.2), s(p("M70 130 Q100 140 130 130"), 2.2),
    ...both((d) => [f(tube(p(`M${100 + d * 22} 142 Q${100 + d * 56} 154 ${100 + d * 62} 128`), 6, 6), hide), f(p(`M${100 + d * 52} 126 C${100 + d * 40} 100 ${100 + d * 60} 82 ${100 + d * 72} 84 C${100 + d * 62} 94 ${100 + d * 62} 104 ${100 + d * 68} 108 C${100 + d * 70} 96 ${100 + d * 80} 92 ${100 + d * 86} 94 C${100 + d * 92} 116 ${100 + d * 78} 136 ${100 + d * 52} 126 Z`), hide)]),
    ...eyes(100, 146, 16, 3.2), dot(86, 141, 2), dot(114, 141, 2), f(poly(94, 154, 99, 156, 96, 166), K.bone, { ink: 1.8 }), f(poly(106, 154, 101, 156, 104, 166), K.bone, { ink: 1.8 }),
  ];
export const croc = (hide: string, dark: string): Shape[] => [
    f(tube(p("M60 100 C24 104 -4 92 -28 104 C-44 112 -56 108 -62 100"), 15, 2), hide), ...[[-40, 100], [-22, 92], [-4, 86], [14, 84], [32, 84]].map(([x, y]) => f(poly(x! - 7, y! + 8, x!, y! - 7, x! + 8, y! + 7), dark, { ink: 2 })),
    ...[70, 142].map((x) => f(tube(p(`M${x} 100 Q${x + 14} 112 ${x + 8} 124`), 8, 6), dark)),
    f(p("M44 98 C48 74 90 74 120 76 C150 74 172 82 174 98 C170 120 60 122 44 98 Z"), hide, { gap: 3.2 }), ...[56, 72, 88, 104, 120, 136, 152].map((x) => f(poly(x - 7, 82, x, 66, x + 7, 82), dark, { ink: 2 })), s(p("M56 108 Q110 118 166 106"), 2),
    ...[58, 128].flatMap((x) => [f(tube(p(`M${x} 104 Q${x - 8} 114 ${x} 128`), 9, 7), hide), f(p(`M${x - 8} 133 C${x - 8} 123 ${x + 16} 123 ${x + 17} 133 Z`), hide)]),
    f(p("M164 100 C190 100 220 104 246 114 C240 124 190 124 164 116 Z"), hide), ...[190, 204, 218, 232].map((x) => f(poly(x - 3, 107, x + 3, 108, x, 99), K.bone, { ink: 1.5 })),
    f(p("M158 92 C158 70 178 66 188 78 C212 80 240 80 252 88 C256 96 248 100 238 99 C210 100 188 104 170 106 C160 104 158 100 158 92 Z"), hide), ...[196, 210, 224, 238].map((x) => fang(x, 98, 7)), f(el(178, 78, 7), K.gold, { ink: 2 }), s(line(178, 72, 178, 84), 2.6), dot(247, 88, 2),
  ];
export const hog = (hide: string, mane: string): Shape[] => quad({
    hide, legs: 7, foot: K.black, belly: 112, tail: [s(p("M32 74 C18 72 14 60 22 56 C30 56 26 66 16 64"), 4, hide), s(p("M32 74 C18 72 14 60 22 56 C30 56 26 66 16 64"), 1.6)],
    over: [f(p("M30 82 C28 50 74 44 112 48 C146 48 156 76 150 98 C134 116 50 120 30 82 Z"), hide, { gap: 2.8 }), f(p("M58 54 L64 38 L74 50 L82 34 L92 47 L102 32 L110 46 L122 34 L126 50 L138 44 L138 62 C110 52 84 54 58 62 Z"), mane, { gap: 2.6 })],
    head: [f(poly(134, 60, 132, 36, 152, 52), hide), f(p("M124 82 C122 56 158 50 170 66 C184 74 198 84 198 94 C196 106 180 108 168 108 C142 114 126 104 124 82 Z"), hide, { gap: 2.8 }), f(p("M188 82 C200 80 206 104 194 108 C184 106 182 88 188 82 Z"), K.pink), dot(194, 91, 2), dot(195, 100, 2), dot(162, 76, 3), s(line(152, 66, 166, 70), 3), f(p("M176 104 C172 92 176 80 186 74 C184 86 188 94 190 102 Z"), K.bone, { ink: 2 })],
  });
export const toad = (hide: string, belly: string, spot: string): Shape[] => [
    ...both((d) => [f(p(`M${100 + d * 48} 116 C${100 + d * 104} 92 ${100 + d * 112} 138 ${100 + d * 84} 152 L${100 + d * 46} 156 Z`), hide), f(p(`M${100 + d * 60} 160 C${100 + d * 62} 146 ${100 + d * 100} 146 ${100 + d * 110} 160 Z`), hide)]),
    f(p("M36 116 C30 66 60 48 100 48 C140 48 170 66 164 116 C162 148 134 158 100 158 C66 158 38 148 36 116 Z"), hide, { gap: 3.6 }), f(p("M50 104 Q100 88 150 104 C154 138 132 152 100 152 C68 152 46 138 50 104 Z"), belly, { gap: 3.4 }),
    ...both((d) => [f(p(`M${100 + d * 46} 122 C${100 + d * 60} 130 ${100 + d * 56} 148 ${100 + d * 50} 158 L${100 + d * 34} 158 C${100 + d * 40} 146 ${100 + d * 38} 134 ${100 + d * 34} 126 Z`), hide), f(p(`M${100 + d * 42 - 20} 164 C${100 + d * 42 - 18} 152 ${100 + d * 42 + 18} 152 ${100 + d * 42 + 20} 164 Z`), hide), f(el(100 + d * 36, 46, 17), hide), f(el(100 + d * 36, 44, 10), K.gold, { ink: 2.2 }), f(el(100 + d * 36, 44, 7, 3), K.black, { tint: 1, ink: 0 })]),
    s(p("M44 86 Q100 112 156 86"), 3.4), dot(94, 74, 2), dot(106, 74, 2), ...[[58, 74, 4], [142, 74, 4], [74, 62, 3], [128, 62, 3], [22, 124, 5], [178, 124, 5]].map(([x, y, r]) => f(el(x!, y!, r!), spot, { ink: 1.6 })), f(p("M108 98 C116 98 124 96 128 94 C134 112 128 126 118 126 C110 122 114 108 108 98 Z"), K.pink, { ink: 2 }),
  ];
/** Repete uma forma nos pontos [x, y, a, b] da lista. */
export const each = (at: readonly (readonly number[])[], make: (x: number, y: number, a: number, b: number) => Shape | Shape[]): Shape[] => at.flatMap((v) => make(v[0]!, v[1]!, v[2] ?? 0, v[3] ?? 0));
/** Um punhado do mesmo bichinho: [x, y, escala, giro em graus]. */
export const swarm = (at: readonly (readonly number[])[], make: (i: number) => Shape[]): Shape[] =>
  at.flatMap(([x = 0, y = 0, k = 1, turn = 0], i) => {
    const [c, n] = [Math.cos(turn / 57.3) * k, Math.sin(turn / 57.3) * k];
    return make(i).map((q) => ({ ...q, l: q.l.map(([a, b]) => [x + a * c - b * n, y + a * n + b * c] as const) }));
  });

type Dog = { hide: string; ears?: "pé" | "redonda" | "caída"; muzzle?: string; eye?: string; legs?: number; tail?: Shape[]; over?: Shape[]; face?: Shape[]; back?: Shape[]; foot?: string };
export const dogHead = (o: Dog): Shape[] => [
  ...(o.ears === "caída" ? [] : o.ears === "redonda" ? [f(el(140, 24, 9, 11), o.hide), f(el(162, 20, 8, 10), o.hide), s(el(162, 21, 4, 6), 1.6)] : [f(poly(136, 30, 136, 2, 154, 20), o.hide), f(poly(156, 22, 166, -2, 170, 28), o.hide)]),
  f(p("M130 46 C132 16 168 14 174 34 C186 40 200 46 198 54 C194 64 178 66 168 68 C146 74 130 66 130 46 Z"), o.hide, { gap: 2.8 }),
  ...(o.muzzle ? [f(p("M172 42 C188 42 202 48 198 56 C192 66 176 64 168 66 C164 58 166 48 172 42 Z"), o.muzzle)] : []),
  dot(197, 48, 4), dot(163, 37, 2.8, o.eye), s(line(153, 28, 167, 32), 2.4), s(p("M170 60 Q184 60 194 56"), 2.2), fang(180, 58, 6, 2),
  ...(o.ears === "caída" ? [f(p("M136 26 C124 30 124 56 134 66 C144 60 148 40 148 26 Z"), o.hide)] : []), ...(o.face ?? []),
];
/** Lobo, cão, hiena, chacal: de lado, com o pescoço erguido. */
export const dog = (o: Dog): Shape[] => quad({
  hide: o.hide, legs: o.legs ?? 7, belly: 102, ...(o.foot ? { foot: o.foot } : {}), ...(o.back ? { back: o.back } : {}), tail: o.tail ?? [f(p("M38 74 C16 68 -2 52 -4 26 C8 40 22 46 42 60 Z"), o.hide)],
  over: [f(tube(p("M118 82 Q140 74 150 50"), 21, 16), o.hide), ...(o.over ?? [])], head: dogHead(o),
});

type Cat = { hide: string; marks?: Shape[]; muzzle?: string; eye?: string; legs?: number; tail?: Shape[]; teeth?: number; face?: Shape[]; over?: Shape[] };
/** Felino de lado. */
export const cat = (o: Cat): Shape[] => quad({
  hide: o.hide, legs: o.legs ?? 8, belly: 104, tail: o.tail ?? [f(tube(p("M36 74 C8 78 10 40 -10 34 C-22 30 -26 42 -18 48"), 5.4, 3.4), o.hide)],
  over: [f(p("M106 64 C114 42 144 44 150 64 C150 86 124 94 108 84 Z"), o.hide), ...(o.over ?? []), ...(o.marks ?? [])],
  head: [
    f(el(140, 28, 9, 10), o.hide), f(el(168, 26, 8, 10), o.hide), f(p("M126 50 C126 24 178 22 182 46 C194 50 196 62 188 70 C178 78 164 76 154 78 C138 78 126 68 126 50 Z"), o.hide, { gap: 2.6 }),
    ...(o.muzzle ? [f(p("M168 56 C182 48 198 56 192 66 C186 78 168 76 162 72 C160 66 162 60 168 56 Z"), o.muzzle)] : []),
    f(el(161, 47, 5.4, 4.6), o.eye ?? K.gold, { ink: 1.8 }), s(line(161, 43, 161, 51), 2.4), f(poly(186, 53, 195, 56, 189, 60), K.pink, { ink: 1.5 }), s(p("M168 70 Q180 70 190 65"), 2), fang(180, 67, o.teeth ?? 6, o.teeth ? 3.4 : 2), s(line(180, 61, 204, 55), 1.4), s(line(180, 63, 205, 66), 1.4), ...(o.face ?? []),
  ],
});
/** Listras de tigre pelo corpo e pelas pernas. */
export const stripes = (color: string): Shape[] => each([[52, 62, 4], [66, 60, -2], [80, 60, 3], [94, 62, -3], [108, 60, 4], [60, 102, 5], [84, 104, -4], [104, 104, 3]], (x, y, a) => s(p(`M${x} ${y} Q${x + a} ${y + (y > 90 ? -9 : 9)} ${x - a} ${y + (y > 90 ? -20 : 20)}`), 3.4, color));

/** Galhada, saindo de (152, 18). */
const antlers = (k: number): Shape[] => {
  const horn = "#8a6a45";
  const side = (d: number): Shape[] => [f(tube(p(`M152 18 C${152 - d * 20 * k} ${18 - 14 * k} ${152 - d * 26 * k} ${18 - 34 * k} ${152 - d * 16 * k} ${18 - 58 * k}`), 3.4, 1.6), horn, { ink: 1.8 }), ...each([[0.2, 15, 16], [0.55, 22, 34], [0.8, 20, 46]], (_t, dx, up) => f(tube(line(152 - d * dx * k, 18 - up * k, 152 - d * (dx + 17) * k, 18 - (up + 13) * k), 2.6, 1.2), horn, { ink: 1.6 }))];
  return [...side(1), ...side(-1)];
};
/** Veado, alce: pernas finas, pescoço alto. */
export const deer = (hide: string, neck: string, horns: number, extra: Shape[] = []): Shape[] => quad({
  hide, legs: 5.4, foot: K.black, belly: 98, tail: [f(poly(36, 62, 18, 58, 30, 80), K.snow)],
  over: [f(tube(p("M126 82 Q146 62 152 34"), 19, 10), neck), ...extra],
  head: [...antlers(horns), f(poly(146, 24, 122, 16, 146, 36), hide), f(p("M142 32 C142 14 164 12 170 22 C184 28 194 36 192 44 C186 52 168 48 158 48 C146 48 142 42 142 32 Z"), hide), dot(191, 40, 3.4), dot(163, 27, 2.8), s(p("M176 47 L188 47"), 2)],
});
/** Cabra: chifre para trás e barbicha. */
export const goat = (hide: string, horn: number): Shape[] => quad({
  hide, legs: 6, foot: K.black, belly: 104, tail: [f(poly(36, 64, 20, 50, 28, 76), hide)],
  over: [f(tube(p("M124 80 Q142 62 148 42"), 18, 12), hide), ...each([[52, 104], [68, 108], [84, 108], [100, 108], [114, 104]], (x, y) => f(poly(x - 7, y - 6, x + 7, y - 6, x, y + 9), hide, { ink: 1.8 }))],
  head: [f(tube(p(`M150 26 C${142 - horn * 8} ${10 - horn * 16} ${120 - horn * 20} ${8 - horn * 14} ${116 - horn * 18} ${26 + horn * 4}`), 5 + horn * 2, 1.4), K.stone), f(tube(p(`M160 24 C${152 - horn * 6} ${4 - horn * 16} ${130 - horn * 16} ${-2 - horn * 14} ${124 - horn * 16} ${14 + horn * 2}`), 5 + horn * 2, 1.4), K.stone), f(poly(146, 34, 122, 38, 146, 46), hide), f(p("M140 40 C140 22 164 20 172 30 C184 38 192 48 188 56 C180 62 166 58 158 58 C146 58 140 52 140 40 Z"), hide), f(poly(166, 57, 180, 57, 170, 80), K.snow, { ink: 1.8 }), dot(186, 50, 2.4), f(el(163, 38, 4.4, 3.6), K.gold, { ink: 1.6 }), s(line(160, 38, 166, 38), 2), s(p("M174 56 L185 56"), 1.8)],
});
/** Elefante e mamute. */
export const pachyderm = (hide: string, o: { fur?: string; tusk: number }): Shape[] => quad({
  hide, legs: 13, belly: 112, tail: [s(p("M34 70 C18 76 16 96 20 108"), 4, hide), s(p("M34 70 C18 76 16 96 20 108"), 1.6), f(poly(16, 106, 25, 106, 21, 118), K.black, { ink: 1.6 })],
  over: [f(p("M26 88 C22 36 78 26 112 34 C152 34 162 70 154 102 C140 124 48 124 26 88 Z"), hide, { gap: 4 }), ...(o.fur ? [f(p("M28 92 L36 112 L46 100 L56 120 L68 104 L78 122 L90 106 L102 122 L112 104 L124 118 L132 102 L146 110 L152 88 C120 100 60 100 28 92 Z"), o.fur, { gap: 3 })] : [])],
  head: [
    ...(o.fur ? [f(p("M132 40 C134 8 176 4 184 34 Z"), o.fur)] : []),
    f(tube(p("M182 64 C206 78 206 108 200 130 C198 144 208 148 216 140"), 14, 5), hide), ...each([[196, 84], [201, 98], [201, 112]], (x, y) => s(line(x - 9, y + 2, x + 6, y), 1.8)),
    f(p(`M178 86 C186 ${98 + o.tusk * 6} ${200 + o.tusk * 8} ${102 + o.tusk * 10} ${212 + o.tusk * 12} ${92 - o.tusk * 10} C${204 + o.tusk * 8} ${96 + o.tusk * 2} 194 92 190 80 Z`), K.bone),
    f(p("M130 60 C126 24 178 18 194 44 C200 60 194 80 182 86 C160 96 134 88 130 60 Z"), hide, { gap: 3.6 }), f(p("M142 40 C112 30 102 72 122 98 C138 104 156 84 156 60 Z"), o.fur ?? hide, { gap: 3.6 }), dot(176, 52, 3.2), s(p("M168 44 Q176 40 184 45"), 2.2),
  ],
});

type Perch = { body: string; wing: string; head: string; beak: "gancho" | "reto"; bill?: string; belly?: string; crest?: Shape[]; ruff?: Shape[]; eye?: string };
/** Ave pousada, de lado, asa fechada. */
export const perch = (o: Perch): Shape[] => [
  f(poly(18, 74, -14, 104, 2, 106, 8, 112, 34, 92), o.wing), ...[46, 58].flatMap((x) => [s(line(x, 96, x + 2, 112), 4, o.bill ?? K.gold), ...[-7, 0, 9].map((a) => s(line(x + 2, 112, x + 2 + a, 118), 3, o.bill ?? K.gold))]),
  f(p("M14 82 C10 48 44 36 62 34 C86 38 88 78 66 94 C46 106 20 102 14 82 Z"), o.belly ?? o.body, { gap: 2.8 }), f(p("M2 94 C10 62 32 46 56 50 C64 70 48 90 2 94 Z"), o.wing, { gap: 2.8 }), s(p("M20 84 Q38 78 50 62"), 1.8), s(p("M14 90 Q34 88 46 76"), 1.8),
  ...(o.ruff ?? []), ...(o.crest ?? []), f(el(66, 28, 17, 16), o.head),
  ...(o.beak === "gancho" ? [f(p("M78 20 C94 18 100 30 94 42 C90 36 84 35 78 35 Z"), o.bill ?? K.gold)] : [f(p("M80 20 C92 20 104 28 110 34 C100 38 88 38 78 36 Z"), o.bill ?? K.gold), s(line(82, 29, 100, 32), 1.6)]),
  f(el(70, 25, 4.4), o.eye ?? K.gold, { ink: 1.8 }), dot(71, 25, 2), s(line(62, 17, 76, 21), 2.6),
];
/** Coruja de frente. */
export const owl = (body: string, face: string, belly: string): Shape[] => [
  f(poly(20, 26, 14, 2, 36, 16), body), f(poly(80, 26, 86, 2, 64, 16), body), f(p("M18 46 C10 0 90 0 82 46 C92 78 82 112 50 114 C18 112 8 78 18 46 Z"), body, { gap: 3 }), f(p("M32 64 Q50 56 68 64 C74 88 66 106 50 108 C34 106 26 88 32 64 Z"), belly),
  ...each([[42, 72], [56, 72], [49, 82], [40, 92], [56, 92]], (x, y) => s(p(`M${x - 5} ${y} Q${x} ${y + 6} ${x + 5} ${y}`), 1.8)), ...both((d) => [f(p(`M${50 + d * 30} 52 C${50 + d * 46} 66 ${50 + d * 44} 92 ${50 + d * 28} 104 C${50 + d * 24} 86 ${50 + d * 24} 68 ${50 + d * 30} 52 Z`), body), f(el(50 + d * 15, 38, 15), face), f(el(50 + d * 15, 38, 8.6), K.gold, { ink: 2 }), dot(50 + d * 15, 38, 4), ...[-6, 0, 6].map((x) => s(line(50 + d * 12 + x, 111, 50 + d * 12 + x * 1.3, 118), 3.2, K.gold))]), f(poly(44, 44, 56, 44, 50, 58), K.gold),
];
/** Morcego de frente, asas abertas. */
export const bat = (hide: string, web: string, eye: string, extra: Shape[] = []): Shape[] => [
  ...both((d) => [f(p(`M${50 + d * 10} 40 C${50 + d * 34} 6 ${50 + d * 70} 2 ${50 + d * 98} 18 C${50 + d * 86} 26 ${50 + d * 92} 42 ${50 + d * 82} 52 C${50 + d * 72} 42 ${50 + d * 62} 46 ${50 + d * 58} 62 C${50 + d * 46} 50 ${50 + d * 32} 54 ${50 + d * 14} 66 Z`), web, { gap: 3 }), s(line(50 + d * 14, 42, 50 + d * 90, 20), 2), s(line(50 + d * 16, 48, 50 + d * 78, 46), 1.8), s(line(50 + d * 16, 54, 50 + d * 56, 56), 1.8)]), ...extra,
  f(p("M36 44 C36 34 64 34 64 44 C68 66 60 82 50 84 C40 82 32 66 36 44 Z"), hide), ...both((d) => [f(poly(50 + d * 4, 20, 50 + d * 18, -8, 50 + d * 19, 24), hide), f(poly(50 + d * 9, 16, 50 + d * 16, 2, 50 + d * 16, 19), K.pink, { ink: 1.5 }), s(line(50 + d * 6, 83, 50 + d * 8, 92), 2.6)]),
  f(el(50, 30, 18, 16), hide), f(el(42, 27, 4.6), eye, { ink: 1.8 }), f(el(58, 27, 4.6), eye, { ink: 1.8 }), dot(42, 27, 1.8), dot(58, 27, 1.8), f(poly(46, 33, 54, 33, 50, 37), K.pink, { ink: 1.4 }), s(p("M42 39 Q50 43 58 39"), 2), fang(46, 40, 6, 1.7), fang(54, 40, 6, 1.7),
];
/** Tubarão e baleia: nadando para a direita. */
export const shark = (hide: string, belly: string, extra: Shape[] = []): Shape[] => [
  f(p("M14 58 C2 44 -10 30 -24 20 C-20 40 -14 50 -10 58 C-16 70 -20 82 -22 96 C-6 86 8 74 14 62 Z"), hide), f(p("M80 36 C84 16 98 2 114 -4 C110 14 114 28 124 36 Z"), hide), f(p("M118 72 C122 92 116 108 104 118 C98 104 94 90 96 74 Z"), hide),
  f(p("M10 60 C40 26 116 20 170 48 C182 54 184 62 174 68 C124 96 52 88 10 60 Z"), hide, { gap: 3.4 }), f(p("M30 68 C70 82 126 78 176 64 C172 70 168 72 160 76 C116 94 62 88 30 68 Z"), belly), f(p("M96 74 C92 92 80 104 64 110 C66 96 70 84 74 74 Z"), hide), ...[118, 126, 134].map((x) => s(p(`M${x} 46 Q${x - 5} 54 ${x} 62`), 2)), dot(154, 50, 3), ...extra,
];
export const jaws = (y = 66): Shape[] => [f(p(`M136 ${y + 4} Q156 ${y + 6} 172 ${y - 2} Q160 ${y + 12} 142 ${y + 12} Z`), K.black, { tint: 0.95, ink: 2 }), ...[143, 150, 157, 164].map((x) => fang(x, y + 4 - (x - 143) * 0.16, 5, 2.2))];
/** Polvo: cabeça alta, oito braços que se enrolam. */
export const octopus = (hide: string, spot: string, eye = K.gold): Shape[] => [
  ...both((d) => each([[18, 92, 96, 40], [16, 74, 118, 64], [11, 48, 128, 96], [5, 18, 126, 112]], (x, tx, y, up) => f(tube(p(`M${100 + d * x} 78 C${100 + d * (x + 26)} ${y + 18} ${100 + d * (tx - 8)} ${y + 16} ${100 + d * tx} ${y - 8} C${100 + d * (tx + 6)} ${up + (y - up) * 0.5} ${100 + d * (tx - 14)} ${y - 26} ${100 + d * (tx - 12)} ${y - 12}`), 10, 2.4), hide))),
  f(p("M58 60 C50 -8 150 -8 142 60 C144 84 128 98 100 98 C72 98 56 84 58 60 Z"), hide, { gap: 3.6 }), ...each([[78, 20, 6], [116, 14, 7], [100, 34, 4], [126, 40, 5]], (x, y, r) => f(el(x, y, r, r * 0.8), spot, { ink: 1.7 })), ...both((d) => [f(el(100 + d * 20, 62, 11, 10), eye, { ink: 2.2 }), f(el(100 + d * 20, 62, 7, 3), K.black, { tint: 1, ink: 0 }), s(line(100 + d * 8, 50, 100 + d * 30, 46), 3)]),
];
/** Caranguejo de frente. */
export const crab = (hide: string, dark: string): Shape[] => [
  ...both((d) => [...each([[0, 44], [9, 50], [17, 48]], (y, x) => s(p(`M${60 + d * 30} ${58 + y} Q${60 + d * (x + 6)} ${46 + y} ${60 + d * (x + 14)} ${70 + y}`), 5, dark)), f(tube(p(`M${60 + d * 28} 46 Q${60 + d * 54} 44 ${60 + d * 52} 26`), 6, 5), hide), f(p(`M${60 + d * 42} 28 C${60 + d * 32} 6 ${60 + d * 48} -10 ${60 + d * 60} -8 C${60 + d * 52} 0 ${60 + d * 52} 8 ${60 + d * 57} 11 C${60 + d * 59} 2 ${60 + d * 68} -2 ${60 + d * 73} 0 C${60 + d * 78} 18 ${60 + d * 64} 34 ${60 + d * 42} 28 Z`), hide), s(line(60 + d * 10, 38, 60 + d * 13, 22), 3.4), f(el(60 + d * 13, 20, 6), K.snow, { ink: 2 }), dot(60 + d * 13, 20, 2.8)]),
  f(p("M20 58 C22 26 98 26 100 58 C96 82 78 86 60 86 C42 86 24 82 20 58 Z"), hide, { gap: 3 }), s(p("M44 68 Q60 76 76 68"), 2.4), ...each([[42, 46, 4], [60, 42, 3], [80, 48, 4]], (x, y, r) => s(el(x, y, r, r * 0.7), 1.8)),
];
/** Lagarto de lado, rente ao chão. */
export const lizard = (hide: string, dark: string, crest: Shape[] = []): Shape[] => [
  f(tube(p("M52 60 C20 62 0 40 -24 56 C-36 64 -46 58 -46 48"), 12, 1.6), hide), ...[60, 118].map((x) => f(tube(p(`M${x} 62 Q${x + 14} 74 ${x + 8} 86`), 6, 4.4), dark)), ...crest,
  f(p("M36 60 C40 36 78 38 104 40 C130 38 142 48 142 60 C136 80 60 82 36 60 Z"), hide, { gap: 3 }), ...each([[58, 50], [76, 47], [94, 49], [112, 50]], (x, y) => f(el(x, y, 5, 3.4), dark, { ink: 1.7 })),
  ...[48, 108].flatMap((x) => [f(tube(p(`M${x} 66 Q${x - 8} 76 ${x} 88`), 7, 5), hide), ...[-6, 0, 7].map((a) => s(line(x, 88, x + a, 94), 3, dark))]),
  f(p("M130 52 C132 32 158 30 170 42 C184 46 192 52 190 58 C182 68 160 70 148 70 C136 70 130 64 130 52 Z"), hide), f(el(158, 45, 5), K.gold, { ink: 1.8 }), dot(159, 45, 2.2), dot(186, 52, 1.8), s(p("M156 61 Q174 62 188 57"), 2),
];
/** Aranha vista de cima. */
export const spider = (hide: string, mark: Shape[], eye: string): Shape[] => [
  ...both((d) => each([[30, 34, -8], [40, 62, 14], [38, 84, 66], [26, 60, 96]], (k, x, y) => s(p(`M${60 + d * 12} ${56 + y * 0.1} Q${60 + d * (k + 14)} ${y - 8 + (y > 50 ? 0 : 6)} ${60 + d * (x + 8)} ${y + 18}`), 5, hide))),
  ...both((d) => each([[30, 34, -8], [40, 62, 14], [38, 84, 66], [26, 60, 96]], (k, x, y) => s(p(`M${60 + d * 12} ${56 + y * 0.1} Q${60 + d * (k + 14)} ${y - 8 + (y > 50 ? 0 : 6)} ${60 + d * (x + 8)} ${y + 18}`), 1.8))),
  f(p("M32 26 C32 -10 88 -10 88 26 C90 50 76 60 60 60 C44 60 30 50 32 26 Z"), hide, { gap: 2.8 }), ...mark, f(p("M40 68 C40 52 80 52 80 68 C82 84 72 92 60 92 C48 92 38 84 40 68 Z"), hide), ...each([[52, 76, 4.4], [68, 76, 4.4], [44, 70, 2.4], [76, 70, 2.4], [56, 67, 2], [64, 67, 2]], (x, y, r) => f(el(x, y, r), eye, { ink: 1.5 })), fang(54, 88, 11, 2.8), fang(66, 88, 11, 2.8),
];
/** Vespa de lado; também serve miúda, no enxame. */
export const wasp = (hide: string, band: string): Shape[] => [
  f(p("M52 34 C34 4 6 -12 -10 -6 C-6 14 22 34 50 42 Z"), K.ice, { tint: 0.35 }), f(p("M58 32 C52 0 34 -26 16 -28 C12 -6 32 22 54 38 Z"), K.ice, { tint: 0.35 }), ...[52, 62, 72].map((x, i) => s(p(`M${x} 52 Q${x + 2 - i * 4} 66 ${x - 8 + i * 6} 78`), 3)),
  f(p("M44 40 C24 34 -2 46 -8 66 C-10 82 0 92 10 88 C32 82 46 62 48 50 Z"), hide), ...each([[24, 42, 34, 72], [10, 50, 22, 82], [-2, 62, 10, 88]], (x, y, a, b) => s(line(x, y, a, b), 6, band)), f(poly(0, 88, 10, 90, 0, 106), K.black), f(el(58, 44, 16, 13), hide), f(el(80, 40, 13, 13), hide), f(el(84, 37, 5, 6.4), K.black, { tint: 0.95 }), s(p("M82 28 Q90 14 100 16"), 2.2), s(p("M86 29 Q98 20 106 25"), 2.2), f(poly(86, 50, 94, 48, 92, 58), K.black, { ink: 1.6 }),
];
/** Rã sentada, de lado. */
export const frog = (hide: string, belly: string, spots: Shape[]): Shape[] => [
  f(p("M8 74 C-2 50 22 24 48 18 C66 6 92 10 104 28 C112 38 108 48 96 50 C94 66 84 78 70 82 L22 84 C14 84 10 80 8 74 Z"), hide, { gap: 3 }), f(p("M72 50 C84 52 94 52 98 48 C98 62 88 78 70 82 L58 82 C68 74 72 62 72 50 Z"), belly), ...spots,
  f(p("M12 78 C2 58 20 44 38 50 C54 56 54 74 44 84 L18 86 Z"), hide), f(p("M14 88 C16 80 48 78 60 88 Z"), hide), f(tube(p("M76 62 Q84 72 78 84"), 6, 4), hide), f(p("M66 89 C70 82 88 82 94 89 Z"), hide), f(el(82, 12, 11), hide), f(el(84, 11, 6.4), K.gold, { ink: 2 }), f(el(85, 11, 2, 4), K.black, { tint: 1, ink: 0 }), s(p("M74 40 Q92 46 106 36"), 2.4), dot(103, 27, 1.7),
];
/** Constritora enrodilhada, cabeça no alto do rolo. */
export const coil = (hide: string, mark: string): Shape[] => [
  f(tube(p("M16 128 C-8 126 -18 112 -26 116"), 9, 1.6), hide), f(p("M4 116 C4 92 176 92 176 116 C176 142 4 142 4 116 Z"), hide, { gap: 3.4 }), f(p("M18 92 C18 70 160 70 160 92 C160 114 18 114 18 92 Z"), hide, { gap: 3.4 }), f(p("M36 68 C36 50 142 50 142 68 C142 88 36 88 36 68 Z"), hide, { gap: 3.4 }),
  f(tube(p("M60 62 C52 34 84 40 96 18"), 14, 12), hide), ...each([[30, 124, 10], [66, 128, 11], [106, 128, 11], [146, 122, 10], [46, 101, 9], [88, 104, 10], [130, 101, 9], [62, 78, 8], [104, 80, 8], [68, 46, 6], [82, 34, 6]], (x, y, r) => f(poly(x - r, y, x, y - r * 0.5, x + r, y, x, y + r * 0.5), mark, { ink: 1.7 })),
  f(p("M86 14 C86 -8 124 -10 138 4 C152 10 158 18 150 24 C136 34 112 34 100 32 C90 30 86 24 86 14 Z"), hide), f(el(126, 8, 5), K.gold, { ink: 1.8 }), s(line(126, 4, 126, 12), 2.2), s(p("M120 26 Q138 26 150 20"), 2), s(line(152, 18, 168, 18), 2.4, K.red), s(line(168, 18, 176, 12), 2, K.red), s(line(168, 18, 176, 24), 2, K.red),
];
/** Cavalo-marinho. */
export const seahorse = (hide: string, fin: string): Shape[] => [
  f(poly(18, 22, 24, -2, 32, 10, 42, -8, 46, 10, 56, 2, 52, 24), fin), f(p("M18 54 C2 54 -6 68 0 84 C10 84 20 78 26 72 Z"), fin), f(tube(p("M36 36 C16 60 62 80 42 108 C30 128 8 118 16 104 C22 96 32 104 26 110"), 17, 3), hide, { gap: 3 }), ...each([[24, 58, 52, 56], [28, 70, 58, 70], [32, 84, 62, 84], [30, 98, 56, 100]], (x, y, a, b) => s(line(x, y, a, b), 1.9)),
  f(p("M20 28 C20 6 56 6 58 24 L84 30 C90 32 90 42 84 42 L56 44 C44 52 22 46 20 28 Z"), hide), f(el(46, 24, 5), K.snow, { ink: 1.8 }), dot(47, 24, 2.4), s(line(80, 31, 81, 41), 1.8),
];
