/**
 * Os recortes dos monstros que vêm da base do SRD, com a chave igual ao id de shared/monsters.gen.ts.
 * Quatro moldes (bruto, bicho, dragão, gente) dão conta da maioria; quem não cabe em nenhum é desenhado do zero.
 * Desenhe em qualquer tamanho: `fit` ajusta para os quadrados que a peça ocupa.
 */
import { ellipse as el, line, poly, type Line } from "./ink";
import { folk } from "./folk";
import { K, SKINS, axe, bow, dagger, dot, eyes, f, mace, mirror, move, p, s, shield, staff, sword, type Shape, type Sprite } from "./shapes";

/** Encolhe ou estica até caber na caixa, com os pés no chão. O traço engrossa menos que o desenho, para o grande não virar borrão. */
function fit(shapes: Shape[], w: number, h: number): Sprite {
  const xs = shapes.flatMap((q) => q.l.map(([x]) => x));
  const ys = shapes.flatMap((q) => q.l.map(([, y]) => y));
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min(w / (x1 - x0), h / (y1 - y0));
  const pen = Math.sqrt(k);
  return { w: (x1 - x0) * k, h: (y1 - y0) * k, shapes: move(shapes, -x0 * k, -y0 * k, k).map((q) => ({ ...q, ink: (q.ink ?? 2.6) * pen, gap: (q.gap ?? 3) * pen })) };
}

/** Tubo que afina ao longo de uma linha: cauda, pescoço, cobra, galho. */
function tube(l: Line, from: number, to: number): Line {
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
const both = (make: (d: 1 | -1) => Shape[]): Shape[] => ([-1, 1] as const).flatMap(make);
const fang = (x: number, y: number, h = 7, w = 2.4): Shape => f(poly(x - w, y, x + w, y, x, y + h), K.bone, { ink: 1.5 });
/** Asa de morcego vista de frente, saindo de (0, 0) para a direita. */
const wing = (color: string): Shape[] => [
  f(p("M0 0 C14 -30 40 -54 76 -58 C68 -44 78 -32 68 -22 C74 -10 58 -2 54 10 C42 6 34 14 24 18 C16 24 6 22 0 18 Z"), color, { gap: 3.6 }),
  s(line(4, 2, 70, -52), 2.2), s(line(6, 8, 64, -20), 2), s(line(6, 13, 50, 8), 2),
];
const wings = (color: string, y: number, k = 1): Shape[] => [...move(wing(color), 58, y, k), ...mirror(move(wing(color), 58, y, k), 50)];
const flame = (x: number, y: number, h: number, color = K.fire): Shape => f(p(`M${x - h * 0.32} ${y} C${x - h * 0.6} ${y - h * 0.4} ${x - h * 0.1} ${y - h * 0.5} ${x} ${y - h} C${x + h * 0.15} ${y - h * 0.6} ${x + h * 0.6} ${y - h * 0.4} ${x + h * 0.32} ${y} Q${x} ${y + h * 0.12} ${x - h * 0.32} ${y} Z`), color, { ink: 2 });

/* ---------- moldes ---------- */

/** De frente, em duas pernas, com o corpo de quem não é gente. A cabeça (centro em 50, 40) é sempre por conta do bicho. */
type Brute = { skin: string; top?: string; loin?: string; half?: number; leg?: number; arm?: number; claws?: boolean; back?: Shape[]; chest?: Shape[]; head: Shape[]; front?: Shape[] };
function brute(o: Brute): Shape[] {
  const w = o.half ?? 22;
  const t = o.leg ?? 6;
  const a = o.arm ?? 6;
  // O magrinho também precisa de um vão entre as pernas.
  const hip = Math.max(w - 13, t + 2);
  return [
    ...(o.back ?? []),
    ...both((d) => [f(poly(50 + d * hip - t, 96, 50 + d * hip + t, 96, 50 + d * (hip + 1) + t, 120, 50 + d * (hip + 1) - t, 120), o.skin), f(p(`M${50 + d * (hip + 2) - t - 4} 124 C${50 + d * (hip + 2) - t - 4} 114 ${50 + d * (hip + 2) + t + 4} 114 ${50 + d * (hip + 2) + t + 4} 124 Z`), o.skin)]),
    ...both((d) => [f(tube(p(`M${50 + d * (w - 4)} 69 Q${50 + d * (w + 15)} 72 ${50 + d * (w + 13)} 94`), a + 1.5, a - 1), o.skin), f(el(50 + d * (w + 13), 96, a + 0.5), o.skin), ...(o.claws ? [-3, 0, 3].map((i) => s(line(50 + d * (w + 13) + i, 100, 50 + d * (w + 13) + i * 1.5, 108), 2)) : [])]),
    f(p(`M${50 - w} 67 Q50 57 ${50 + w} 67 L${50 + w + 1} 98 Q50 106 ${50 - w - 1} 98 Z`), o.top ?? o.skin),
    ...(o.chest ?? []),
    ...(o.loin ? [f(p(`M${50 - w - 1} 91 Q50 98 ${50 + w + 1} 91 L${50 + w} 106 L${50 + w * 0.5} 101 L50 111 L${50 - w * 0.5} 101 L${50 - w} 106 Z`), o.loin)] : []),
    ...o.head,
    ...(o.front ?? []),
  ];
}
/** Onde ficam as mãos do bruto. */
const hands = (half = 22): { l: number; r: number; y: number } => ({ l: 50 - half - 13, r: 50 + half + 13, y: 96 });

/** De lado, em quatro patas, olhando para a direita. O corpo vai de (30, 58) a (146, 104); cabeça e rabo são por conta do bicho. */
type Quad = { hide: string; legs?: number; foot?: string; tail: Shape[]; back?: Shape[]; belly?: number; over?: Shape[]; head: Shape[] };
function quad(o: Quad): Shape[] {
  const t = o.legs ?? 8;
  const b = o.belly ?? 104;
  const leg = (x: number, lean: number): Shape[] => [f(poly(x - t, b - 20, x + t, b - 20, x + t * 0.7 + lean, 146, x - t * 0.7 + lean, 146), o.hide), f(p(`M${x - t + lean} 150 C${x - t + lean} 141 ${x + t + 5 + lean} 141 ${x + t + 6 + lean} 150 Z`), o.foot ?? o.hide)];
  return [
    ...o.tail, ...(o.back ?? []), ...leg(58, -2), ...leg(122, 2),
    f(p(`M30 78 C32 54 62 58 90 60 C116 54 144 52 148 74 C150 ${b - 4} 128 ${b} 92 ${b} C52 ${b + 4} 28 ${b} 30 78 Z`), o.hide, { gap: 3.2 }),
    ...leg(44, -2), ...leg(136, 2), ...(o.over ?? []), ...o.head,
  ];
}

type Dragon = { hide: string; wing: string; eye: string; horns?: Shape[] };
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

const skull = (x: number, y: number, k = 1): Shape[] => move([
  f(p("M-20 0 C-22 -24 22 -24 20 0 C20 8 14 10 12 18 L-12 18 C-14 10 -20 8 -20 0 Z"), K.bone), f(el(-8, 0, 6, 7), K.black, { tint: 0.95 }), f(el(8, 0, 6, 7), K.black, { tint: 0.95 }),
  s(poly(0, 7, -3, 11, 3, 11), 1.6), ...[-6, 0, 6].map((i) => s(line(i, 13, i, 18), 1.6)),
], x, y, k);
/** Focinho de réptil de frente, com dentes à mostra. */
const snout = (skin: string, eye: string): Shape[] => [
  f(p("M30 38 C30 18 70 18 70 38 C72 48 64 52 63 60 C60 70 40 70 37 60 C36 52 28 48 30 38 Z"), skin), f(el(39, 37, 4.5, 5), eye, { ink: 2 }), f(el(61, 37, 4.5, 5), eye, { ink: 2 }), dot(39, 38, 2), dot(61, 38, 2),
  dot(46, 54, 1.5), dot(54, 54, 1.5), s(p("M38 60 Q50 66 62 60"), 2), fang(43, 61, 6), fang(57, 61, 6),
];
const bones = (x: number, y: number): Shape[] => [s(line(x, y, x + 16, y + 6), 4.4, K.bone), f(el(x, y, 3.4), K.bone, { ink: 1.5 }), f(el(x + 16, y + 6, 3.4), K.bone, { ink: 1.5 })];

/* ---------- os desenhos ---------- */

const RED = "#c9372c";
export const BEAST_ART: Record<string, () => Sprite> = {
  /* gente e parecidos */
  hobgoblin: () => fit(brute({
    skin: "#cf6b43", top: K.steel, loin: RED, half: 21,
    chest: [s(line(50, 62, 50, 92), 2), s(p("M30 78 Q50 84 70 78"), 2)],
    head: [
      ...both((d) => [f(poly(50 + d * 17, 36, 50 + d * 36, 26, 50 + d * 18, 48), "#cf6b43")]), f(p("M44 24 C40 8 60 8 56 24 C64 18 66 8 62 2 C50 -2 38 6 44 24 Z"), K.black),
      f(p("M30 40 C28 18 72 18 70 40 C72 56 62 64 50 64 C38 64 28 56 30 40 Z"), "#cf6b43"), f(p("M30 34 C32 16 68 16 70 34 Q50 24 30 34 Z"), K.steel), ...eyes(50, 41, 18, 2.6), s(line(35, 34, 46, 38), 3), s(line(65, 34, 54, 38), 3), f(el(50, 48, 4, 3.4), K.red, { ink: 1.8 }), s(p("M39 55 Q50 52 61 55"), 2.2), f(poly(41, 55, 46, 54, 43, 47), K.bone, { ink: 1.5 }), f(poly(59, 55, 54, 54, 57, 47), K.bone, { ink: 1.5 }),
    ],
    front: [...sword(hands(21).r, 96, 46), ...shield(hands(21).l, 94, RED)],
  }), 128, 130),
  bugbear: () => fit(brute({
    skin: "#a8733c", top: K.dark, half: 27, leg: 8, arm: 8, claws: true,
    chest: [s(line(28, 64, 66, 98), 4), f(poly(40, 60, 60, 60, 50, 74), "#a8733c")],
    head: [
      ...both((d) => [f(p(`M${50 + d * 16} 26 C${50 + d * 28} 6 ${50 + d * 40} 12 ${50 + d * 36} 24 C${50 + d * 34} 34 ${50 + d * 26} 40 ${50 + d * 18} 40 Z`), "#a8733c"), f(el(50 + d * 29, 23, 4, 6), K.pink, { ink: 1.6 })]),
      f(p("M27 42 L31 34 L28 28 L37 26 L40 17 L48 22 L56 16 L61 25 L71 28 L69 35 L74 43 L69 50 L70 58 L61 60 L52 68 L42 61 L31 58 L32 50 Z"), "#a8733c", { gap: 2.6 }), ...eyes(50, 38, 18, 2.6), s(line(36, 30, 46, 34), 3), s(line(64, 30, 54, 34), 3), f(el(50, 50, 12, 9), K.cloth, { ink: 2 }), f(el(50, 45, 5, 3.6), K.black, { tint: 0.95 }), fang(44, 53), fang(56, 53),
    ],
    front: [...mace(hands(27).r, 104), ...[0, 60, 120, 180, 240, 300].map((a) => s(line(90 + Math.cos(a / 57.3) * 9, 68 + Math.sin(a / 57.3) * 9, 90 + Math.cos(a / 57.3) * 15, 68 + Math.sin(a / 57.3) * 15), 2.6))],
  }), 136, 138),
  gnoll: () => fit(brute({
    skin: "#bd9455", top: "#7a4a35", loin: K.dark, half: 19, claws: true,
    chest: [s(line(34, 66, 62, 94), 3.4)],
    head: [
      f(p("M50 8 L58 14 L66 12 L68 22 L76 26 L72 36 L78 46 L70 52 L72 64 L58 62 L42 62 L28 64 L30 52 L22 46 L28 36 L24 26 L32 22 L34 12 L42 14 Z"), K.dark, { gap: 2.6 }), ...both((d) => [f(poly(50 + d * 10, 24, 50 + d * 25, 4, 50 + d * 23, 30), "#bd9455")]),
      f(p("M33 34 C33 18 67 18 67 34 C68 44 60 46 59 56 C58 68 42 68 41 56 C40 46 32 44 33 34 Z"), "#bd9455"), f(el(41, 36, 4, 4), K.gold, { ink: 1.8 }), f(el(59, 36, 4, 4), K.gold, { ink: 1.8 }), dot(41, 36, 1.8), dot(59, 36, 1.8), f(el(50, 49, 5, 3.6), K.black, { tint: 0.95 }), s(p("M42 58 Q50 53 58 58"), 2), fang(45, 57, 6), fang(55, 57, 6), dot(38, 26, 2, K.dark), dot(62, 27, 2, K.dark), dot(50, 24, 2, K.dark),
    ],
    front: [...staff(hands(19).r, 92, 20), f(poly(75, 22, 82, -2, 89, 22, 82, 28), K.steel), ...[[34, 74], [66, 84]].map(([x, y]) => dot(x!, y!, 2.4, K.dark))],
  }), 128, 136),
  lizardfolk: () => fit(brute({
    skin: "#5f9e5a", loin: K.cloth, half: 20, claws: true,
    back: [f(tube(p("M56 92 C84 100 104 108 108 84"), 9, 1.5), "#5f9e5a"), f(poly(50, 2, 60, 12, 70, 12, 70, 24, 78, 32, 66, 40, 34, 40, 22, 32, 30, 24, 30, 12, 40, 12), K.fire)],
    chest: [f(p("M40 66 Q50 62 60 66 L62 92 Q50 98 38 92 Z"), "#cfd48a"), ...[72, 80, 88].map((y) => s(line(40, y, 60, y), 1.7))],
    head: snout("#5f9e5a", K.gold),
    front: [...mace(hands(20).r, 100), ...shield(hands(20).l, 94, K.bone), s(line(hands(20).l - 8, 86, hands(20).l + 8, 100), 2)],
  }), 136, 128),
  cultist: () => folk("humano", {
    skin: SKINS[0]!, cloth: "#5a3b72", robe: true, noHair: true,
    extra: ({ hy, top, hem, R, rx, ry }) => ({
      body: [f(el(50, top + 14, 7), K.red, { ink: 2 }), dot(50, top + 14, 2.4), s(line(50, hem - 18, 50, hem + 10), 2.4, K.red)],
      front: dagger(rx, ry),
      hat: [f(p(`M${50 - R - 6} ${hy + 18} C${50 - R - 12} ${hy - 20} 42 ${hy - 26} 50 ${hy - 40} C58 ${hy - 26} ${50 + R + 12} ${hy - 20} ${50 + R + 6} ${hy + 18} C${50 + R - 2} ${hy - 2} 62 ${hy - 12} 50 ${hy - 14} C38 ${hy - 12} ${50 - R + 2} ${hy - 2} ${50 - R - 6} ${hy + 18} Z`), "#5a3b72")],
    }),
  }),
  knight: () => fit(folk("humano", {
    skin: SKINS[0]!, cloth: K.steel, noHair: true, pants: K.steel,
    extra: ({ hy, top, hem, half, R, lx, ly, rx, ry }) => ({
      back: [f(p(`M${50 - half} ${top} C${50 - half - 16} ${top + 30} ${50 - half - 14} ${hem} ${50 - half - 8} ${hem + 12} L${50 + half + 8} ${hem + 12} C${50 + half + 14} ${hem} ${50 + half + 16} ${top + 30} ${50 + half} ${top} Z`), "#3f6fb0")],
      body: [f(p(`M39 ${top + 1} L61 ${top + 1} L64 ${hem + 6} Q50 ${hem + 11} 36 ${hem + 6} Z`), "#3f6fb0"), f(poly(50, top + 8, 56, top + 18, 50, top + 28, 44, top + 18), K.gold, { ink: 2 })],
      front: [...sword(rx, ry, 52), ...shield(lx, ly, "#3f6fb0"), s(line(lx, ly - 16, lx, ly + 16), 3, K.gold), s(line(lx - 11, ly - 4, lx + 11, ly - 4), 3, K.gold)],
      hat: [f(p(`M50 ${hy - 20} C40 ${hy - 44} 74 ${hy - 48} 82 ${hy - 26} C72 ${hy - 32} 62 ${hy - 26} 56 ${hy - 18} Z`), K.red), f(p(`M${50 - R - 2} ${hy + 18} C${50 - R - 5} ${hy - 28} ${50 + R + 5} ${hy - 28} ${50 + R + 2} ${hy + 18} Q50 ${hy + 27} ${50 - R - 2} ${hy + 18} Z`), K.steel), f(poly(34, hy - 2, 66, hy - 2, 64, hy + 5, 36, hy + 5), K.black, { tint: 0.95 }), s(line(50, hy + 5, 50, hy + 21), 2), ...[41, 59].map((x) => s(line(x, hy + 10, x, hy + 17), 2))],
    }),
  }).shapes, 120, 134),
  mage: () => fit(folk("humano", {
    skin: SKINS[3]!, cloth: "#2f5fae", hair: K.stone, beard: true, robe: true,
    extra: ({ hy, hem, lx, ly, rx, ry }) => ({
      body: [s(line(32, hem + 6, 68, hem + 6), 3.4, K.gold)],
      front: [...staff(rx, ry, ry - 50), f(el(rx, ry - 56, 8), K.ice), f(el(rx - 3, ry - 59, 2.4), K.snow, { ink: 0, tint: 0.9 }), flame(lx, ly - 2, 24), flame(lx, ly - 2, 12, K.gold)],
      hat: [f(p(`M24 ${hy - 8} Q50 ${hy - 20} 76 ${hy - 8} Q50 ${hy + 1} 24 ${hy - 8} Z`), "#2f5fae"), f(p(`M35 ${hy - 11} C40 ${hy - 28} 44 ${hy - 46} 66 ${hy - 50} C58 ${hy - 40} 62 ${hy - 26} 65 ${hy - 11} Q50 ${hy - 5} 35 ${hy - 11} Z`), "#2f5fae"), s(p(`M36 ${hy - 14} Q50 ${hy - 8} 64 ${hy - 14}`), 3.4, K.gold)],
    }),
  }).shapes, 120, 138),
  assassin: () => folk("humano", {
    skin: SKINS[1]!, cloth: "#3c4152", noHair: true, pants: K.black,
    extra: ({ hy, top, hem, half, R, lx, ly, rx, ry }) => ({
      back: [f(p(`M${50 - half + 2} ${top} C${50 - half - 16} ${top + 28} ${50 - half - 18} ${hem - 4} ${50 - half - 10} ${hem + 10} L${50 + half + 10} ${hem + 10} C${50 + half + 18} ${hem - 4} ${50 + half + 16} ${top + 28} ${50 + half - 2} ${top} Z`), "#3c4152")],
      body: [s(line(50 - half + 2, top + 4, 50 + half - 2, hem - 22), 4, K.dark), f(poly(45, hem - 24, 55, hem - 24, 55, hem - 15, 45, hem - 15), K.moss, { ink: 1.8 })],
      front: [...dagger(rx, ry), ...dagger(lx, ly), dot(lx, ly - 30, 2.6, K.leaf), dot(rx, ry - 30, 2.6, K.leaf), f(p(`M${50 - R + 1} ${hy + 5} Q50 ${hy + 10} ${50 + R - 1} ${hy + 5} Q${50 + R - 4} ${hy + 19} 50 ${hy + 21} Q${50 - R + 4} ${hy + 19} ${50 - R + 1} ${hy + 5} Z`), "#3c4152")],
      hat: [f(p(`M${50 - R - 6} ${hy + 15} C${50 - R - 10} ${hy - 22} 42 ${hy - 26} 50 ${hy - 31} C58 ${hy - 26} ${50 + R + 10} ${hy - 22} ${50 + R + 6} ${hy + 15} C${50 + R - 2} ${hy - 2} 62 ${hy - 10} 50 ${hy - 9} C38 ${hy - 10} ${50 - R + 2} ${hy - 2} ${50 - R - 6} ${hy + 15} Z`), "#3c4152")],
    }),
  }),
  medusa: () => fit(folk("elfo", {
    skin: "#8fb887", cloth: "#7b5ea7", robe: true, noHair: true,
    extra: ({ hy, top, R, lx, ly, rx, ry }) => ({
      back: [
        ...[-150, -122, -96, -70, -44, -18, 8, -176].flatMap((a, i) => {
          const [c, n] = [Math.cos(a / 57.3), Math.sin(a / 57.3)];
          const [hx, hyy] = [50 + c * (R + 18), hy + n * (R + 18)];
          return [f(tube(p(`M${50 + c * 12} ${hy + n * 12} Q${50 + c * (R + 6) - n * 9 * (i % 2 ? 1 : -1)} ${hy + n * (R + 6) + c * 9 * (i % 2 ? 1 : -1)} ${hx} ${hyy}`), 5, 3.4), K.leaf, { ink: 1.8 }), f(el(hx + c * 3, hyy + n * 3, 5.4), K.leaf, { ink: 1.8 }), dot(hx + c * 4, hyy + n * 4, 1.6, K.red)];
        }),
      ],
      body: [s(p(`M36 ${top + 6} Q50 ${top + 16} 64 ${top + 6}`), 3, K.gold)],
      front: [f(el(42.5, hy + 2, 4.6, 4), K.gold, { ink: 1.8 }), f(el(57.5, hy + 2, 4.6, 4), K.gold, { ink: 1.8 }), dot(42.5, hy + 2, 1.6), dot(57.5, hy + 2, 1.6), fang(46, hy + 11, 5, 1.6), fang(54, hy + 11, 5, 1.6), ...bow(rx, ry), ...dagger(lx, ly)],
    }),
  }).shapes, 130, 140),
  "vampire-vampire": () => folk("humano", {
    skin: "#dfe0e8", cloth: "#33364a", noHair: true, pants: K.black,
    extra: ({ hy, top, hem, half, R }) => ({
      back: [
        f(p(`M${50 - half} ${top} C${50 - half - 26} ${top + 24} ${50 - half - 22} ${hem} ${50 - half - 18} ${hem + 15} L50 ${hem + 6} L${50 + half + 18} ${hem + 15} C${50 + half + 22} ${hem} ${50 + half + 26} ${top + 24} ${50 + half} ${top} Z`), "#2b2d3d"),
        f(poly(50, top + 14, 22, hy + 6, 28, top + 10), RED), f(poly(50, top + 14, 78, hy + 6, 72, top + 10), RED),
      ],
      body: [f(poly(43, top - 1, 57, top - 1, 55, hem - 22, 45, hem - 22), K.snow), f(poly(50, top + 3, 41, top - 2, 41, top + 8), K.red, { ink: 1.8 }), f(poly(50, top + 3, 59, top - 2, 59, top + 8), K.red, { ink: 1.8 })],
      front: [f(p(`M${50 - R - 1} ${hy + 1} C${50 - R - 3} ${hy - 25} ${50 + R + 3} ${hy - 25} ${50 + R + 1} ${hy + 1} L62 ${hy - 10} L50 ${hy - 2} L38 ${hy - 10} Z`), "#2b2d3d", { gap: 2.4 }), dot(42.5, hy + 2, 2.6, K.red), dot(57.5, hy + 2, 2.6, K.red), fang(46, hy + 11, 6, 1.8), fang(54, hy + 11, 6, 1.8)],
    }),
  }),
  lich: () => folk("humano", {
    skin: K.bone, cloth: "#4b3a6b", noHair: true, robe: true,
    extra: ({ hy, top, hem, lx, ly, rx, ry }) => ({
      back: [f(p(`M26 ${hy + 24} C20 ${hy - 26} 80 ${hy - 26} 74 ${hy + 24} Q50 ${hy + 34} 26 ${hy + 24} Z`), "#33264b")],
      body: [f(poly(43, top, 57, top, 60, hem + 14, 40, hem + 14), "#33264b"), ...[10, 22, 34].map((y) => f(el(50, top + y, 3), K.gold, { ink: 1.5 }))],
      front: [...skull(50, hy - 1), dot(42, hy - 1, 2.8, "#5fe08a"), dot(58, hy - 1, 2.8, "#5fe08a"), ...staff(rx, ry, ry - 50), ...skull(rx, ry - 58, 0.5), flame(lx, ly - 2, 26, "#5fe08a")],
      hat: [f(poly(30, hy - 12, 27, hy - 33, 38, hy - 22, 50, hy - 38, 62, hy - 22, 73, hy - 33, 70, hy - 12), K.gold), f(el(50, hy - 19, 3.4), K.purple, { ink: 1.6 })],
    }),
  }),

  /* mortos-vivos */
  ghoul: () => fit(brute({
    skin: "#a9b39a", loin: K.dark, half: 16, leg: 4.6, arm: 4.6, claws: true,
    chest: [74, 81, 88].map((y) => s(p(`M39 ${y} Q50 ${y + 4} 61 ${y}`), 1.8)),
    head: [
      ...both((d) => [f(poly(50 + d * 16, 36, 50 + d * 32, 28, 50 + d * 16, 48), "#a9b39a")]), f(p("M31 40 C28 18 72 18 69 40 C70 50 64 68 50 68 C36 68 30 50 31 40 Z"), "#a9b39a"),
      f(el(41, 38, 6, 5.4), K.red, { ink: 2 }), f(el(59, 38, 6, 5.4), K.red, { ink: 2 }), dot(41, 38, 2), dot(59, 38, 2), f(p("M37 51 Q50 47 63 51 Q60 65 50 65 Q40 65 37 51 Z"), K.black, { tint: 0.95 }), ...[42, 47, 53, 58].map((x) => fang(x, 50, 5, 2)), f(p("M46 60 C46 74 40 78 44 84 C52 84 55 72 54 60 Z"), K.pink, { ink: 1.8 }), s(line(44, 22, 40, 12), 2), s(line(52, 20, 54, 10), 2),
    ],
  }), 112, 124),
  mummy: () => fit(brute({
    skin: "#dccfa8", half: 20,
    chest: [68, 76, 84, 92].map((y, i) => s(line(30, y + (i % 2 ? 4 : -2), 70, y + (i % 2 ? -2 : 4)), 2)),
    head: [
      f(p("M30 42 C28 18 72 18 70 42 C70 58 62 64 50 64 C38 64 30 58 30 42 Z"), "#dccfa8"), f(p("M33 36 Q50 32 67 36 L66 46 Q50 43 34 46 Z"), K.black, { tint: 0.95 }), dot(42, 41, 3, K.fire), dot(58, 41, 3, K.fire), ...[[34, 26, 64, 24], [31, 33, 68, 30], [33, 54, 66, 50], [38, 61, 62, 57]].map(([a, b, c, d]) => s(line(a!, b!, c!, d!), 1.9)),
      f(p("M66 58 C78 60 80 72 90 70 C88 80 74 78 66 66 Z"), "#dccfa8", { ink: 2 }),
    ],
    front: [...both((d) => [76, 85].map((y) => s(line(50 + d * 26, y, 50 + d * 38, y - 4), 1.8))), ...both((d) => [106, 113].map((y) => s(line(50 + d * 8 - 6, y, 50 + d * 8 + 6, y + 3), 1.8))), f(p("M17 98 C12 110 20 114 14 124 C24 122 26 108 22 100 Z"), "#dccfa8", { ink: 1.8 })],
  }), 116, 126),
  ghost: () => fit([
    f(p("M22 48 C22 8 78 8 78 48 C82 74 86 92 98 108 C88 108 84 114 78 124 C72 112 66 112 58 126 C52 112 46 114 38 124 C34 112 24 112 10 116 C18 96 20 74 22 48 Z"), "#c9dcf2", { gap: 4.6, tint: 0.3 }), f(p("M24 62 C8 60 4 74 -4 70 C-2 86 16 88 26 80 Z"), "#c9dcf2", { gap: 4.6, tint: 0.3 }), f(p("M76 62 C92 60 96 74 104 70 C102 86 84 88 74 80 Z"), "#c9dcf2", { gap: 4.6, tint: 0.3 }),
    f(el(40, 42, 6, 9), "#3a4a78", { tint: 0.95 }), f(el(60, 42, 6, 9), "#3a4a78", { tint: 0.95 }), f(el(50, 64, 7, 10), "#3a4a78", { tint: 0.95 }), dot(41, 40, 2, K.snow), dot(61, 40, 2, K.snow), ...[[20, 86], [28, 92], [37, 95], [46, 94]].map(([x, y]) => s(el(x!, y!, 5, 3.4), 2.4)), f(el(56, 98, 8), K.black),
  ], 122, 132),

  /* bestas */
  "brown-bear": () => fit(quad({
    hide: "#8a5a35", legs: 11, belly: 112, tail: [f(el(30, 70, 7), "#8a5a35")],
    over: [f(p("M100 62 C108 36 140 34 150 62 C150 84 120 88 104 80 Z"), "#8a5a35", { gap: 3.2 }), ...[36, 48, 128, 140].map((x) => s(line(x + 6, 146, x + 7, 150), 2))],
    head: [f(el(140, 28, 9), "#8a5a35"), f(el(166, 26, 8), "#8a5a35"), f(p("M128 46 C126 22 176 18 178 44 C190 48 196 54 192 62 C188 72 172 72 164 72 C142 78 130 66 128 46 Z"), "#8a5a35", { gap: 2.8 }), f(p("M170 50 C184 46 198 54 192 64 C186 72 174 70 168 68 Z"), "#c79a6a"), f(el(191, 54, 5, 4), K.black, { tint: 0.95 }), dot(162, 42, 2.8), s(p("M170 66 Q180 66 188 63"), 2.2), fang(178, 65, 6)],
  }), 214, 170),
  "giant-rat": () => fit(quad({
    hide: "#8d7f78", legs: 5, foot: K.pink, belly: 122, tail: [f(tube(p("M36 104 C0 116 -14 84 -34 100 C-44 108 -50 98 -48 90"), 5, 1.4), K.pink)],
    back: [], over: [f(p("M30 98 C28 58 84 52 116 66 C142 72 150 96 146 108 C130 126 50 130 30 98 Z"), "#8d7f78", { gap: 3 })],
    head: [f(el(134, 56, 13, 15), K.pink), f(p("M118 88 C118 62 150 60 162 76 C176 84 186 94 186 100 C176 112 134 114 118 88 Z"), "#8d7f78"), f(el(150, 58, 11, 13), K.pink), dot(160, 86, 3.4), f(el(187, 99, 4), K.pink, { ink: 2 }), f(poly(168, 106, 175, 105, 172, 116), K.bone, { ink: 1.6 }), s(line(172, 98, 192, 88), 1.5), s(line(172, 101, 196, 108), 1.5)],
  }), 120, 74),
  "dire-wolf": () => fit(quad({
    hide: "#5d6478", legs: 9, tail: [f(p("M36 72 C14 66 -6 50 -8 22 C6 36 20 40 42 58 Z"), "#5d6478", { gap: 2.8 })],
    over: [f(p("M96 62 L98 46 L108 50 L112 34 L122 40 L130 26 L138 38 L150 40 L156 74 L144 100 L132 92 L120 98 L112 84 L100 82 Z"), "#474c60", { gap: 2.8 })],
    head: [f(poly(136, 26, 138, 0, 152, 18), "#5d6478"), f(poly(156, 20, 166, -2, 170, 24), "#5d6478"), f(p("M130 44 C132 14 172 12 176 32 C190 38 204 44 202 52 C198 64 178 64 168 68 C146 72 130 64 130 44 Z"), "#5d6478", { gap: 2.8 }), dot(200, 47, 4), dot(164, 36, 3.2, K.red), s(line(152, 26, 168, 32), 3), s(p("M168 58 Q184 58 196 55"), 2.4), fang(178, 57, 8, 3), fang(189, 56, 7, 2.6)],
  }), 214, 164),
  "riding-horse": () => fit(quad({
    hide: "#a5683b", legs: 7, foot: K.black, belly: 100, tail: [f(p("M36 66 C10 60 4 92 10 122 C20 116 24 96 38 84 Z"), K.black, { gap: 2.6 })],
    over: [f(p("M118 64 C124 34 134 14 150 6 L170 24 C158 40 152 62 150 86 C136 96 118 88 118 64 Z"), "#a5683b", { gap: 3 }), f(p("M114 62 C112 34 124 8 148 -4 C148 8 138 14 136 28 C130 32 134 42 126 48 C126 56 122 60 114 62 Z"), K.black, { gap: 2.6 }), f(p("M66 54 C72 46 98 46 106 54 L104 78 L70 78 Z"), RED), f(p("M72 56 C70 42 78 44 84 50 L98 48 C104 48 104 54 100 58 Z"), K.dark), s(line(88, 78, 88, 92), 2.6), s(el(88, 95, 4), 2.2)],
    head: [f(poly(146, 4, 146, -14, 156, 0), "#a5683b"), f(p("M144 10 C146 -4 162 -4 168 6 C178 20 194 28 194 38 C192 48 178 46 172 40 C160 36 144 28 144 10 Z"), "#a5683b"), dot(163, 11, 2.8), dot(189, 35, 1.8), s(line(176, 40, 184, 22), 2.6, K.dark), s(p("M178 40 C160 60 130 56 102 54"), 2.2, K.dark), f(p("M158 0 L162 12 L156 14 Z"), K.snow, { ink: 1.4 })],
  }), 214, 196),
  "giant-poisonous-snake": () => fit([
    f(tube(p("M4 104 C20 92 40 104 60 108"), 1.5, 6), "#4f9a4a"), f(tube(p("M60 108 C100 118 118 100 92 92 C60 86 14 94 22 74"), 7, 9), "#4f9a4a"), f(tube(p("M22 74 C30 58 92 72 88 52 C84 40 58 48 52 32"), 9, 8), "#4f9a4a"),
    ...[[34, 102], [80, 106], [94, 98], [66, 91], [36, 87], [40, 66], [62, 62], [82, 54], [64, 42]].map(([x, y]) => f(poly(x! - 5, y!, x!, y! - 4, x! + 5, y!, x!, y! + 4), K.gold, { ink: 1.5 })),
    f(p("M34 24 C34 6 62 2 74 14 C84 20 86 28 78 32 C66 40 38 42 34 24 Z"), "#4f9a4a"), f(el(58, 16, 4.6), K.gold, { ink: 1.8 }), s(line(58, 12, 58, 20), 2.2), fang(70, 31, 9, 2), fang(77, 29, 8, 1.8), s(line(80, 26, 96, 24), 2.4, K.red), s(line(96, 24, 104, 18), 2, K.red), s(line(96, 24, 104, 29), 2, K.red),
  ], 118, 108),
  "swarm-of-bats": () => fit([[30, 34, 1], [92, 20, 0.8], [78, 70, 1.05], [22, 88, 0.75], [124, 60, 0.7]].flatMap(([x, y, k], i) => move([
    ...both((d) => [f(p(`M${d * 5} 0 C${d * 14} -16 ${d * 28} -16 ${d * 38} -8 C${d * 33} -4 ${d * 34} 4 ${d * 30} 8 C${d * 25} 3 ${d * 21} 5 ${d * 19} 11 C${d * 14} 5 ${d * 9} 7 ${d * 5} 9 Z`), i % 2 ? "#6b5a78" : "#4d4560", { gap: 2.6 })]),
    ...both((d) => [f(poly(d * 2, -6, d * 9, -19, d * 9, -3), "#4d4560", { ink: 2 })]), f(el(0, 1, 9, 10), i % 2 ? "#6b5a78" : "#4d4560"), dot(-3.4, -1, 1.8, K.red), dot(3.4, -1, 1.8, K.red), fang(-2, 5, 4, 1.3), fang(2, 5, 4, 1.3),
  ], x!, y!, k)), 140, 118),
  "giant-scorpion": () => fit([
    ...both((d) => [[0, 40], [10, 50], [20, 54]].map(([y, x]) => s(p(`M${100 + d * 22} ${110 + y!} Q${100 + d * (x! + 6)} ${96 + y!} ${100 + d * (x! + 22)} ${128 + y!}`), 5, "#5a3524"))),
    f(tube(p("M100 104 C100 70 150 66 146 36 C142 10 108 8 96 24"), 13, 6), "#a5522c"), ...[[108, 82], [128, 66], [145, 48], [140, 26], [122, 14]].map(([x, y]) => s(el(x!, y!, 7, 4), 2)), f(p("M104 14 C92 10 82 18 82 28 C80 38 76 42 72 46 C86 46 100 38 104 26 Z"), K.black),
    f(p("M70 122 C68 96 132 96 130 122 C134 148 120 158 100 158 C80 158 66 148 70 122 Z"), "#a5522c", { gap: 3.4 }), s(p("M72 116 Q100 126 128 116"), 2.2), s(p("M70 130 Q100 140 130 130"), 2.2),
    ...both((d) => [f(tube(p(`M${100 + d * 22} 142 Q${100 + d * 56} 154 ${100 + d * 62} 128`), 6, 6), "#a5522c"), f(p(`M${100 + d * 52} 126 C${100 + d * 40} 100 ${100 + d * 60} 82 ${100 + d * 72} 84 C${100 + d * 62} 94 ${100 + d * 62} 104 ${100 + d * 68} 108 C${100 + d * 70} 96 ${100 + d * 80} 92 ${100 + d * 86} 94 C${100 + d * 92} 116 ${100 + d * 78} 136 ${100 + d * 52} 126 Z`), "#a5522c")]),
    ...eyes(100, 146, 16, 3.2), dot(86, 141, 2), dot(114, 141, 2), f(poly(94, 154, 99, 156, 96, 166), K.bone, { ink: 1.8 }), f(poly(106, 154, 101, 156, 104, 166), K.bone, { ink: 1.8 }),
  ], 214, 182),

  /* monstruosidades */
  minotaur: () => fit(brute({
    skin: "#8f5a3a", loin: "#6b2f2a", half: 27, leg: 8, arm: 8,
    chest: [s(p("M34 76 Q42 82 50 76 Q58 82 66 76"), 2.2), s(line(50, 76, 50, 90), 1.8)],
    head: [
      ...both((d) => [f(p(`M${50 + d * 14} 26 C${50 + d * 26} 28 ${50 + d * 38} 22 ${50 + d * 38} 2 C${50 + d * 50} 20 ${50 + d * 44} 40 ${50 + d * 18} 40 Z`), K.bone), f(poly(50 + d * 18, 38, 50 + d * 35, 44, 50 + d * 18, 49), "#8f5a3a")]),
      f(p("M31 36 C30 16 70 16 69 36 C70 48 64 50 64 60 C62 72 38 72 36 60 C36 50 30 48 31 36 Z"), "#8f5a3a"), f(p("M40 20 L45 28 L50 18 L55 28 L60 20 L58 34 L42 34 Z"), K.dark), dot(41, 39, 3, K.red), dot(59, 39, 3, K.red), s(line(35, 32, 46, 37), 3), s(line(65, 32, 54, 37), 3), f(el(50, 58, 13, 9), "#d3a37d"), dot(45, 56, 2), dot(55, 56, 2), s(el(50, 64, 4.4), 2.4, K.gold),
    ],
    front: [...axe(hands(27).r, 100), ...mirror(axe(hands(27).r, 100).slice(1, 2), hands(27).r)],
  }), 214, 214),
  griffon: () => fit(quad({
    hide: "#c9954c", legs: 8, foot: K.gold, tail: [f(tube(p("M36 76 C8 74 4 42 -14 48"), 5, 3), "#c9954c"), f(p("M-10 42 C-26 30 -36 48 -24 58 C-16 60 -10 54 -10 42 Z"), "#8a5a35")],
    over: [
      f(p("M112 60 C116 36 140 30 156 44 C160 70 150 98 134 100 C116 96 108 82 112 60 Z"), K.snow, { gap: 3 }), ...[[124, 66], [138, 70], [130, 82]].map(([x, y]) => s(p(`M${x! - 6} ${y} Q${x} ${y! + 7} ${x! + 6} ${y}`), 2)),
      f(p("M112 82 C90 70 60 40 58 -8 C74 -2 78 6 84 2 C90 10 98 6 100 14 C110 12 114 24 122 26 C132 44 130 70 112 82 Z"), "#8a5a35", { gap: 3.4 }), s(line(112, 72, 68, 8), 2.2), s(line(116, 66, 90, 14), 2.2), s(line(120, 58, 108, 22), 2.2),
    ],
    head: [f(poly(140, 18, 134, -2, 154, 10), K.snow), f(p("M132 34 C130 8 170 4 176 24 C178 44 160 56 146 54 C136 52 132 46 132 34 Z"), K.snow), f(p("M168 20 C184 16 198 26 194 46 C186 40 176 40 168 40 Z"), K.gold), f(el(160, 24, 5), K.gold, { ink: 2 }), dot(161, 24, 2.2), s(line(150, 14, 167, 19), 3)],
  }), 214, 186),
  basilisk: () => fit([
    f(tube(p("M52 96 C20 98 -4 88 -20 108 C-26 118 -36 116 -40 108"), 15, 2), "#7d8a4a"), ...[64, 88, 112, 134].map((x) => f(tube(p(`M${x} 96 Q${x + 12} 108 ${x + 4} 124`), 7, 5), "#6a763d")),
    f(poly(42, 78, 50, 58, 60, 72, 70, 50, 82, 68, 94, 46, 106, 66, 118, 46, 128, 66, 142, 52, 146, 74, 100, 88), RED),
    f(p("M36 92 C40 68 74 66 102 66 C134 64 152 74 154 90 C152 112 116 112 92 112 C60 114 36 110 36 92 Z"), "#7d8a4a", { gap: 3.2 }), ...[54, 78, 102, 126].flatMap((x) => [f(tube(p(`M${x} 102 Q${x - 6} 112 ${x + 2} 128`), 8, 6), "#7d8a4a"), f(p(`M${x - 7} 132 C${x - 7} 123 ${x + 13} 123 ${x + 14} 132 Z`), "#7d8a4a")]),
    ...[[64, 80], [84, 76], [106, 78], [126, 78]].map(([x, y]) => s(p(`M${x! - 5} ${y} Q${x} ${y! + 7} ${x! + 5} ${y}`), 1.9)),
    f(p("M138 84 C138 58 166 54 178 64 C196 68 208 78 206 86 C200 98 178 100 164 102 C148 104 138 98 138 84 Z"), "#7d8a4a"), f(poly(150, 62, 146, 42, 162, 58), K.bone), f(el(170, 72, 8), "#d8ff6b", { ink: 2.4 }), s(line(170, 65, 170, 79), 3), s(p("M168 92 Q188 92 202 85"), 2.4), ...[178, 187, 196].map((x) => fang(x, 90, 7)), dot(200, 77, 2),
  ], 164, 96),
  hydra: () => fit([
    f(tube(p("M70 150 C30 160 0 140 -16 156 C-26 166 -38 158 -38 148"), 18, 2), "#4c8a74"),
    ...([[-58, 66, 74, 40, -1], [58, 60, 196, 34, 1], [-32, 18, 84, -10, -1], [34, 14, 176, -14, 1], [0, 0, 132, -36, 1]] as const).flatMap(([dx, dy, hx, hy, d]) => [
      f(tube(p(`M${128 + dx * 0.35} 128 C${128 + dx * 1.5} ${96 + dy * 0.4} ${128 + dx * 0.4} ${60 + dy * 0.4} ${hx} ${hy + 8}`), 14, 8), "#4c8a74"),
      ...move([
        ...both((q) => [f(poly(q * 4, -10, q * 14, -24, q * 14, -4), K.fire, { ink: 2 })]), f(p("M-14 -2 C-14 -18 12 -20 18 -8 C32 -4 38 2 36 8 C30 18 8 18 0 16 C-10 14 -14 8 -14 -2 Z"), "#4c8a74"), f(el(8, -5, 4), K.gold, { ink: 1.8 }), dot(9, -5, 1.8), s(p("M10 9 Q24 10 34 6"), 2), fang(18, 9, 7, 2), fang(28, 8, 6, 2), dot(32, 0, 1.6),
      ].map((q) => (d < 0 ? mirror([q], 0)[0]! : q)), hx, hy, 1.15),
    ]),
    f(p("M64 138 C64 104 96 98 130 98 C166 98 192 108 192 140 C192 168 160 176 128 176 C96 176 64 168 64 138 Z"), "#4c8a74", { gap: 3.6 }), f(p("M98 116 Q128 106 158 116 C164 140 154 166 128 170 C102 166 92 140 98 116 Z"), "#c9d79a"), ...[128, 142, 156].map((y) => s(p(`M100 ${y} Q128 ${y + 7} 156 ${y}`), 2)),
    ...both((d) => [f(p(`M${128 + d * 60 - 22} 184 C${128 + d * 60 - 22} 152 ${128 + d * 60 + 22} 152 ${128 + d * 60 + 22} 184 Z`), "#4c8a74"), ...[-10, 0, 10].map((i) => s(line(128 + d * 60 + i, 176, 128 + d * 60 + i, 184), 2.2))]),
  ], 310, 300),

  /* corruptores */
  imp: () => fit(brute({
    skin: "#c8463f", half: 13, leg: 4, arm: 4, claws: true,
    back: [...wings("#8c2f33", 74, 0.72), f(tube(p("M54 94 C84 112 100 92 92 70"), 3.4, 2), "#c8463f"), f(poly(86, 72, 92, 54, 99, 71), K.black)],
    head: [
      ...both((d) => [f(p(`M${50 + d * 8} 26 C${50 + d * 14} 16 ${50 + d * 14} 8 ${50 + d * 10} 0 C${50 + d * 26} 6 ${50 + d * 26} 22 ${50 + d * 18} 34 Z`), K.black), f(poly(50 + d * 16, 38, 50 + d * 34, 32, 50 + d * 17, 49), "#c8463f")]),
      f(p("M31 40 C31 20 69 20 69 40 C68 54 58 60 50 68 C42 60 32 54 31 40 Z"), "#c8463f"), f(el(41, 41, 5, 4.6), K.gold, { ink: 2 }), f(el(59, 41, 5, 4.6), K.gold, { ink: 2 }), dot(42, 42, 2), dot(58, 42, 2), s(line(34, 33, 46, 38), 2.8), s(line(66, 33, 54, 38), 2.8), s(p("M39 53 Q50 60 61 53"), 2.4), fang(44, 55, 5, 1.8), fang(56, 55, 5, 1.8),
    ],
  }), 112, 102),
  "hell-hound": () => fit(quad({
    hide: "#4b3b40", legs: 8, tail: [f(tube(p("M36 76 C14 72 4 56 2 40"), 5, 3), "#4b3b40"), flame(1, 44, 30), flame(1, 43, 14, K.gold)],
    back: [flame(58, 66, 24), flame(76, 64, 28), flame(96, 64, 30), flame(114, 62, 34)],
    over: [s(p("M54 78 L64 86 L60 94 L74 98"), 2.4, K.fire), s(p("M92 74 L100 84 L112 82 L118 94"), 2.4, K.fire)],
    head: [f(poly(136, 28, 136, 2, 152, 20), "#4b3b40"), f(poly(154, 22, 162, 0, 168, 26), "#4b3b40"), f(p("M128 48 C130 18 170 16 174 34 C188 38 202 42 200 50 C196 58 176 58 168 60 L188 66 C184 76 166 76 156 72 C140 72 128 66 128 48 Z"), "#4b3b40", { gap: 2.8 }), f(p("M174 60 C190 56 200 64 214 58 C210 70 218 74 210 80 C200 74 188 76 178 66 Z"), K.fire, { ink: 2 }), dot(198, 45, 3.6), dot(160, 38, 3.6, K.gold), s(line(148, 28, 164, 34), 3), fang(176, 58, 6), fang(187, 56, 6)],
  }), 128, 104),
  balor: () => fit(brute({
    skin: "#a8322b", loin: K.black, half: 28, leg: 9, arm: 9, claws: true,
    back: [...wings("#5e2430", 60, 0.95), ...[26, 38, 50, 62, 74].map((x, i) => flame(x, 66, i % 2 ? 46 : 36))],
    chest: [s(p("M32 76 Q41 84 50 76 Q59 84 68 76"), 2.6), s(p("M44 86 L50 94 L57 86"), 2.4, K.fire)],
    head: [
      ...both((d) => [f(p(`M${50 + d * 10} 28 C${50 + d * 30} 26 ${50 + d * 36} 6 ${50 + d * 24} -10 C${50 + d * 50} 0 ${50 + d * 46} 38 ${50 + d * 18} 44 Z`), K.black)]),
      f(p("M31 38 C30 18 70 18 69 38 C70 54 62 66 50 68 C38 66 30 54 31 38 Z"), "#a8322b"), f(poly(35, 40, 47, 44, 37, 47), K.gold, { ink: 1.8 }), f(poly(65, 40, 53, 44, 63, 47), K.gold, { ink: 1.8 }), s(line(33, 34, 48, 41), 3.4), s(line(67, 34, 52, 41), 3.4), f(p("M38 54 Q50 50 62 54 Q58 65 50 65 Q42 65 38 54 Z"), K.black, { tint: 0.95 }), ...[42, 47, 53, 58].map((x) => fang(x, 53, 5, 2)),
    ],
    front: [flame(hands(28).r, 92, 66), ...sword(hands(28).r, 98, 58), s(p("M9 96 C-14 104 -4 122 -24 116 C-40 112 -30 92 -44 88"), 4.6, K.fire), s(p("M9 96 C-14 104 -4 122 -24 116 C-40 112 -30 92 -44 88"), 1.8)],
  }), 330, 310),

  /* gigantes */
  troll: () => fit(brute({
    skin: "#6f9a62", loin: K.dark, half: 23, leg: 6, arm: 6.4, claws: true,
    chest: [s(p("M40 78 Q50 84 60 78"), 2), ...[[38, 72], [60, 86], [44, 88]].map(([x, y]) => f(el(x!, y!, 3), "#4e7446", { ink: 1.4 }))],
    head: [
      ...both((d) => [f(poly(50 + d * 15, 34, 50 + d * 36, 22, 50 + d * 17, 46), "#6f9a62")]), f(p("M28 42 C20 10 44 0 50 6 C60 -2 82 12 72 42 L66 26 L58 34 L50 24 L42 34 L34 26 Z"), "#3c4a3a", { gap: 2.4 }),
      f(p("M33 34 C36 22 64 22 67 34 C70 50 66 68 50 70 C34 68 30 50 33 34 Z"), "#6f9a62"), dot(42, 36, 2.8, K.gold), dot(58, 36, 2.8, K.gold), s(line(36, 30, 47, 34), 3), s(line(64, 30, 53, 34), 3), f(p("M46 36 C44 48 42 56 50 58 C58 56 56 48 54 36 Z"), "#6f9a62"), s(p("M38 62 Q50 58 62 62"), 2.2), f(poly(39, 62, 44, 61, 41, 52), K.bone, { ink: 1.5 }), f(poly(61, 62, 56, 61, 59, 52), K.bone, { ink: 1.5 }),
    ],
  }), 200, 216),
  "hill-giant": () => fit(brute({
    skin: "#d9a878", top: "#8a6a45", loin: "#6d4a2f", half: 30, leg: 10, arm: 9,
    chest: [f(p("M34 84 Q50 78 66 84 Q66 99 50 101 Q34 99 34 84 Z"), "#d9a878"), dot(50, 92, 2), s(line(24, 66, 62, 82), 3.6, K.dark), ...[[30, 74], [70, 72], [74, 86]].map(([x, y]) => s(line(x!, y!, x! + 4, y! + 6), 1.8))],
    head: [
      ...both((d) => [f(el(50 + d * 20, 42, 5, 7), "#d9a878")]), f(p("M31 40 C30 18 70 18 69 40 C72 58 62 66 50 66 C38 66 28 58 31 40 Z"), "#d9a878"), f(p("M29 34 C24 10 44 8 50 13 C58 6 78 14 71 34 L64 24 L56 29 L48 22 L40 29 L35 24 Z"), "#7a4a2a", { gap: 2.4 }), ...eyes(50, 40, 16, 2.4), s(p("M36 33 Q50 38 64 33"), 4), f(el(50, 48, 7, 5), "#c98c5e", { ink: 2 }), s(p("M39 58 Q50 54 61 58"), 2.4), f(poly(42, 58, 47, 57, 44, 51), K.bone, { ink: 1.4 }),
    ],
    front: [f(p("M88 106 C84 70 78 30 84 4 C90 -8 108 -8 112 6 C116 34 104 74 98 108 Z"), K.wood), s(line(90, 18, 102, 14), 2.2), s(line(89, 40, 104, 34), 2.2), s(line(100, 6, 112, -4), 4.4), f(el(93, 97, 9), "#d9a878")],
  }), 290, 300),
  "fire-giant": () => fit(brute({
    skin: "#5f4a4c", top: "#7a7f92", loin: K.dark, half: 29, leg: 9, arm: 9,
    chest: [s(p("M24 80 Q50 88 76 80"), 2.4), s(line(50, 62, 50, 92), 2.2), ...both((d) => [f(p(`M${50 + d * 18} 60 C${50 + d * 30} 54 ${50 + d * 42} 62 ${50 + d * 40} 76 L${50 + d * 24} 74 Z`), "#7a7f92")])],
    head: [
      flame(38, 30, 34), flame(50, 26, 40), flame(62, 30, 34), f(p("M31 38 C30 20 70 20 69 38 C70 54 62 60 50 60 C38 60 30 54 31 38 Z"), "#5f4a4c"), f(p("M30 34 C32 18 68 18 70 34 Q50 26 30 34 Z"), "#7a7f92"), dot(42, 40, 3, K.gold), dot(58, 40, 3, K.gold), s(line(36, 34, 47, 38), 3), s(line(64, 34, 53, 38), 3),
      f(p("M31 42 C28 66 38 80 42 74 C46 84 54 84 58 74 C62 80 72 66 69 42 C64 52 56 50 50 50 C44 50 36 52 31 42 Z"), K.fire, { gap: 2.8 }), s(line(44, 57, 56, 57), 2.4),
    ],
    front: [...move(sword(0, 0, 60), hands(29).r, 100, 1.45), f(el(hands(29).r, 97, 9), "#5f4a4c")],
  }), 290, 310),

  /* dragões */
  "young-red-dragon": () => dragon({ hide: "#d8453a", wing: "#a92f35", eye: K.gold, horns: both((d) => [f(p(`M${113 + d * 14} 32 C${113 + d * 28} 26 ${113 + d * 44} 10 ${113 + d * 46} -12 C${113 + d * 62} 10 ${113 + d * 50} 34 ${113 + d * 26} 44 Z`), K.bone)]) }),
  "young-green-dragon": () => dragon({ hide: "#4f9f57", wing: "#8fbf4a", eye: K.gold, horns: [f(p("M90 32 C92 8 104 -10 122 -14 C118 -6 130 -4 126 4 C138 6 132 14 138 18 C134 22 138 28 134 34 Z"), "#8fbf4a"), s(line(100, 26, 118, -8), 2), s(line(114, 26, 125, 4), 2)] }),
  "young-black-dragon": () => dragon({ hide: "#565a6e", wing: "#3b3e50", eye: "#a7e04a", horns: both((d) => [f(p(`M${113 + d * 18} 40 C${113 + d * 46} 34 ${113 + d * 50} 58 ${113 + d * 34} 72 C${113 + d * 38} 56 ${113 + d * 32} 50 ${113 + d * 22} 54 Z`), K.bone)]) }),
  "young-blue-dragon": () => dragon({ hide: "#3f78c9", wing: "#8fb6e8", eye: K.gold, horns: [...both((d) => [f(poly(113 + d * 24, 34, 113 + d * 48, 18, 113 + d * 42, 34, 113 + d * 54, 42, 113 + d * 26, 54), "#8fb6e8")]), f(poly(106, 30, 114, -16, 121, 30), K.bone)] }),
  "adult-red-dragon": () => fit([
    ...dragon({
      hide: "#c9332c", wing: "#8f2530", eye: K.gold,
      horns: [
        ...both((d) => [f(p(`M${113 + d * 12} 32 C${113 + d * 30} 26 ${113 + d * 50} 4 ${113 + d * 50} -26 C${113 + d * 72} 4 ${113 + d * 56} 36 ${113 + d * 26} 46 Z`), K.bone), f(p(`M${113 + d * 26} 54 C${113 + d * 38} 52 ${113 + d * 46} 44 ${113 + d * 50} 34 C${113 + d * 54} 52 ${113 + d * 42} 64 ${113 + d * 24} 64 Z`), K.bone)]),
        ...[100, 113, 126].map((x, i) => f(poly(x - 5, 28, x, i === 1 ? 2 : 10, x + 5, 28), "#8f2530")),
      ],
    }).shapes,
    f(p("M112 90 C102 100 100 116 108 128 C108 118 114 116 116 106 C122 114 120 122 124 130 C134 116 128 100 122 90 Z"), K.fire, { ink: 2 }), f(p("M114 92 C110 100 112 108 116 112 C122 106 122 98 119 92 Z"), K.gold, { ink: 1.6 }),
  ], 320, 310),

  /* elementais, constructos, gosmas e plantas */
  "fire-elemental": () => fit([
    f(p("M60 190 C20 176 26 140 34 118 C16 124 2 112 -6 92 C10 100 22 94 26 78 C28 60 44 56 44 34 C56 42 60 54 60 62 C70 44 62 20 82 -4 C84 20 104 30 100 58 C108 52 110 42 110 32 C126 48 130 64 130 80 C140 94 150 92 162 82 C158 108 144 124 126 120 C140 148 134 178 100 190 C108 180 84 176 82 188 C76 180 60 182 60 190 Z"), K.fire, { gap: 4 }),
    f(p("M62 172 C42 150 50 124 60 106 C62 90 70 84 78 60 C84 84 98 88 100 108 C112 128 114 152 96 172 C90 162 70 160 62 172 Z"), K.gold, { ink: 2, gap: 3.6 }),
    f(poly(58, 98, 74, 106, 62, 112), K.black, { tint: 0.95 }), f(poly(102, 98, 86, 106, 98, 112), K.black, { tint: 0.95 }), f(p("M62 124 L70 130 L78 124 L86 130 L98 124 C96 142 88 148 80 148 C70 148 64 140 62 124 Z"), K.red),
    flame(8, 60, 18), flame(148, 44, 20), flame(24, 32, 14),
  ], 200, 214),
  "stone-golem": () => fit([
    ...both((d) => [f(poly(100 + d * 10, 150, 100 + d * 44, 148, 100 + d * 48, 198, 100 + d * 8, 200), K.stone, { gap: 3.6 }), s(line(100 + d * 12, 176, 100 + d * 44, 172), 2)]),
    ...both((d) => [f(poly(100 + d * 56, 74, 100 + d * 92, 84, 100 + d * 92, 122, 100 + d * 60, 118), K.stone, { gap: 3.6 }), f(poly(100 + d * 58, 120, 100 + d * 98, 122, 100 + d * 102, 162, 100 + d * 86, 172, 100 + d * 58, 164), K.stone, { gap: 3.6 }), s(line(100 + d * 74, 160, 100 + d * 74, 170), 2.2), s(line(100 + d * 88, 158, 100 + d * 88, 168), 2.2)]),
    f(poly(38, 74, 70, 60, 130, 60, 162, 74, 154, 116, 138, 156, 62, 156, 46, 116), K.stone, { gap: 4 }), f(poly(100, 84, 116, 100, 100, 118, 84, 100), "#58b7e0"), s(poly(52, 116, 72, 122, 78, 138, 96, 140).slice(0, -1), 2.2), s(poly(146, 84, 130, 90, 126, 104).slice(0, -1), 2.2),
    f(poly(70, 14, 128, 12, 136, 40, 128, 66, 72, 66, 64, 40), K.stone, { gap: 3.6 }), f(poly(76, 32, 94, 36, 92, 44, 78, 42), "#58b7e0"), f(poly(124, 32, 106, 36, 108, 44, 122, 42), "#58b7e0"), s(line(72, 28, 96, 32), 4), s(line(128, 28, 104, 32), 4), s(line(84, 56, 116, 56), 3), f(p("M68 16 C74 4 94 6 98 13 C92 20 76 22 68 16 Z"), K.moss, { ink: 2 }), f(p("M126 62 C140 56 158 66 156 76 C146 78 132 72 126 62 Z"), K.moss, { ink: 2 }),
  ], 214, 212),
  "gelatinous-cube": () => fit([
    f(poly(8, 52, 60, 14, 196, 16, 192, 152, 146, 188, 10, 186), "#a5e0c0", { gap: 5, tint: 0.35 }),
    ...skull(62, 96, 1.1), ...bones(94, 132), ...bones(40, 150), ...move(sword(0, 0, 52), 118, 100, 1).map((q) => ({ ...q, l: q.l.map(([x, y]) => [118 + (x - 118) * 0.8 - (y - 100) * 0.6, 100 + (x - 118) * 0.6 + (y - 100) * 0.8] as const) })), f(el(110, 160, 8), K.gold, { ink: 2 }), f(el(78, 66, 5), K.snow, { ink: 1.8 }), f(el(34, 76, 4), K.snow, { ink: 1.8 }), f(el(166, 70, 6), K.snow, { ink: 1.8 }), f(el(170, 124, 4), K.snow, { ink: 1.8 }),
    s(line(8, 52, 146, 54), 3), s(line(146, 54, 146, 188), 3), s(line(146, 54, 196, 16), 3), s(line(20, 66, 20, 106), 4, K.snow), s(line(28, 62, 60, 62), 4, K.snow),
  ], 204, 196),
  treant: () => fit([
    ...both((d) => [f(p(`M${100 + d * 8} 176 C${100 + d * 14} 196 ${100 + d * 26} 200 ${100 + d * 20} 222 L${100 + d * 60} 226 C${100 + d * 48} 210 ${100 + d * 46} 194 ${100 + d * 40} 170 Z`), "#7d5836"), s(line(100 + d * 34, 210, 100 + d * 36, 224), 2.2)]),
    ...both((d) => [f(tube(p(`M${100 + d * 34} 118 C${100 + d * 62} 112 ${100 + d * 78} 126 ${100 + d * 84} 156`), 11, 7), "#7d5836"), ...[[-10, 186], [2, 190], [13, 182]].map(([x, y]) => f(tube(line(100 + d * 84, 154, 100 + d * 84 + x!, y!), 4.4, 1.6), "#7d5836", { ink: 2 })), f(p(`M${100 + d * 58} 112 C${100 + d * 56} 98 ${100 + d * 76} 94 ${100 + d * 82} 104 C${100 + d * 96} 106 ${100 + d * 90} 122 ${100 + d * 78} 120 Z`), K.leaf)]),
    f(p("M62 178 C70 150 66 116 54 88 L146 88 C134 116 130 150 138 178 Q100 192 62 178 Z"), "#7d5836", { gap: 3.6 }), s(p("M74 150 C78 160 74 170 76 180"), 2), s(p("M124 146 C120 158 126 168 122 180"), 2),
    f(p("M30 82 C2 74 8 38 36 36 C36 6 76 -6 98 12 C124 -10 164 4 164 34 C196 38 198 76 168 84 C152 104 122 100 112 88 C96 102 76 100 68 92 C52 100 36 96 30 82 Z"), K.leaf, { gap: 4.4 }), ...[[56, 44], [92, 34], [130, 48], [76, 66], [150, 68]].map(([x, y]) => s(p(`M${x! - 9} ${y! + 4} Q${x} ${y! - 6} ${x! + 9} ${y! + 4}`), 2.4)),
    f(el(84, 120, 7, 8), K.gold), f(el(116, 120, 7, 8), K.gold), dot(85, 121, 3), dot(115, 121, 3), s(line(72, 106, 92, 112), 4.4), s(line(128, 106, 108, 112), 4.4), f(p("M94 122 C92 134 92 140 100 142 C108 140 108 134 106 122 Z"), "#96703f"), f(p("M80 152 Q100 144 120 152 Q112 168 100 168 Q88 168 80 152 Z"), K.black, { tint: 0.95 }), f(p("M80 146 C72 162 84 178 88 168 C92 182 108 182 112 168 C116 178 128 162 120 146 Q100 156 80 146 Z"), K.moss, { gap: 2.8 }),
  ], 290, 320),
};
