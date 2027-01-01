/** Taverna e vila: balcão, tonéis, mesas, fogão, estábulo e barricada de estrada. */
import { ellipse as el, line, poly } from "./ink";
import { K, dot, f, move, p, s, type Shape, type Sprite } from "./shapes";

const IRON = "#545d75";
const BRASS = "#c9963a";
const ALE = "#d9922c";
const STRAW = "#e8c860";

const flame = (x: number, y: number, k = 1): Shape[] => [
  f(p(`M${x - 5 * k} ${y} C${x - 9 * k} ${y - 8 * k} ${x - 2 * k} ${y - 12 * k} ${x} ${y - 19 * k} C${x + 4 * k} ${y - 11 * k} ${x + 9 * k} ${y - 7 * k} ${x + 5 * k} ${y} Z`), K.fire, { ink: 1.5 }),
  f(p(`M${x - 2.4 * k} ${y} C${x - 4 * k} ${y - 5 * k} ${x} ${y - 7 * k} ${x + 0.5 * k} ${y - 10 * k} C${x + 3 * k} ${y - 6 * k} ${x + 3.6 * k} ${y - 3 * k} ${x + 2.4 * k} ${y} Z`), K.gold, { ink: 0, tint: 0.95 }),
];
const wisp = (x: number, y: number): Shape => s(p(`M${x} ${y} C${x - 5} ${y - 7} ${x + 5} ${y - 12} ${x} ${y - 19}`), 1.7, K.stone);

const mug = (x: number, y: number, k = 1): Shape[] => [
  f(poly(x - 6 * k, y - 14 * k, x + 6 * k, y - 14 * k, x + 5 * k, y, x - 5 * k, y), K.wood, { ink: 1.7 }),
  f(p(`M${x - 6.5 * k} ${y - 14 * k} C${x - 6 * k} ${y - 20 * k} ${x + 6 * k} ${y - 20 * k} ${x + 6.5 * k} ${y - 14 * k} Z`), K.snow, { ink: 1.5 }),
  s(p(`M${x + 6 * k} ${y - 12 * k} Q${x + 11 * k} ${y - 7 * k} ${x + 5 * k} ${y - 3 * k}`), 2 * k),
];

const stove = (lit: boolean): Sprite => ({
  w: 122, h: 132,
  shapes: [
    f(poly(86, 4, 102, 4, 104, 52, 84, 52), IRON, { angle: 1.5 }),
    f(poly(80, 4, 108, 4, 108, 12, 80, 12), K.dark),
    f(poly(12, 114, 24, 114, 22, 129, 10, 129), K.dark),
    f(poly(98, 114, 110, 114, 112, 129, 100, 129), K.dark),
    f(poly(8, 52, 114, 52, 112, 116, 10, 116), "#9c4835", { gap: 3.4 }),
    f(poly(4, 44, 118, 44, 116, 56, 6, 56), IRON),
    // Panela borbulhante sobre a chapa quente.
    f(p("M24 22 C18 32 22 44 38 45 C54 44 58 32 52 22 Z"), IRON),
    f(el(38, 22, 15, 4.5), lit ? "#88cf38" : K.stone, { ink: 1.8 }),
    ...(lit ? [wisp(34, 16), wisp(44, 13)] : []),
    // Boca da lenha com fogo ou cinza apagada.
    f(p("M28 112 L28 80 C28 62 72 62 72 80 L72 112 Z"), "#201b24", { tint: 0.94 }),
    ...(lit
      ? [
          f(p("M34 110 C28 96 42 88 46 72 C54 84 68 92 64 110 Z"), K.fire, { ink: 1.8 }),
          f(p("M42 110 C38 98 48 92 51 82 C57 92 60 100 57 110 Z"), K.gold, { ink: 0, tint: 0.95 }),
          f(poly(32, 106, 68, 106, 68, 112, 32, 112), K.wood, { ink: 1.8 }),
        ]
      : [
          f(p("M32 110 Q50 96 68 110 Z"), K.stone, { ink: 1.8 }),
          wisp(46, 94), wisp(56, 90),
        ]),
    s(line(80, 74, 106, 74), 2.2), s(line(80, 96, 106, 96), 2.2),
    dot(84, 85, 2.2, BRASS),
  ],
});

const candlestick = (lit: boolean): Sprite => ({
  w: 62, h: 98,
  shapes: [
    f(el(31, 86, 22, 8), BRASS),
    f(el(31, 82, 15, 5), K.gold),
    s(p("M51 82 C60 80 58 68 48 72"), 3.2, BRASS),
    f(poly(24, 34, 38, 34, 39, 82, 23, 82), K.snow),
    f(p("M24 38 Q22 54 26 58 Q28 46 31 52 Q36 62 38 40 Z"), K.snow, { ink: 1.6, tint: 0.95 }),
    ...(lit ? flame(31, 33, 1.05) : [s(line(31, 34, 31, 25), 2.2), wisp(31, 22)]),
  ],
});

export const TAVERN_ART: Record<string, () => Sprite> = {
  balcao: () => ({
    w: 126, h: 98,
    shapes: [
      f(poly(8, 38, 118, 38, 116, 94, 10, 94), K.dark, { gap: 3.4 }),
      ...[20, 50, 80].map((x) => f(poly(x, 48, x + 24, 48, x + 24, 84, x, 84), K.wood, { ink: 2 })),
      f(poly(2, 28, 124, 28, 122, 40, 4, 40), K.wood),
      s(line(6, 33, 120, 33), 1.8, BRASS),
      ...mug(28, 29, 0.95),
      ...mug(52, 29, 0.85),
      f(p("M82 28 L82 14 L88 6 L96 6 L102 14 L102 28 Z"), "#8a4d2c", { ink: 2 }),
      s(p("M101 14 Q110 16 102 24"), 2.2),
      f(poly(68, 22, 74, 22, 74, 29, 68, 29), BRASS, { ink: 1.6 }),
    ],
  }),
  tonel: () => ({
    w: 112, h: 108,
    shapes: [
      // Cavalete de madeira e grande tonel deitado.
      f(poly(16, 76, 28, 76, 24, 104, 12, 104), K.dark),
      f(poly(84, 76, 96, 76, 100, 104, 88, 104), K.dark),
      f(p("M18 18 L84 18 C100 32 100 66 84 82 L18 82 C6 66 6 32 18 18 Z"), K.wood, { gap: 3.4, angle: 0.1 }),
      s(p("M32 18 Q40 50 32 82"), 3.6, IRON),
      s(p("M68 18 Q76 50 68 82"), 3.6, IRON),
      f(el(18, 50, 12, 30), K.dark),
      f(poly(4, 52, 16, 52, 16, 59, 4, 59), BRASS, { ink: 1.8 }),
      s(line(8, 46, 8, 56), 2.4, BRASS),
      ...mug(12, 103, 0.8),
      f(poly(48, 8, 56, 8, 56, 19, 48, 19), K.wood, { ink: 1.8 }),
    ],
  }),
  prateleira: () => ({
    w: 108, h: 132,
    shapes: [
      f(poly(6, 6, 102, 6, 102, 128, 6, 128), K.wood, { angle: 1.5 }),
      ...[16, 54, 92].map((y) => f(poly(14, y, 94, y, 94, y + 30, 14, y + 30), K.dark, { tint: 0.9 })),
      // Garrafas coloridas e canecas alinhadas.
      ...[[22, 46, "#3e7d4f"], [38, 46, "#b8452a"], [54, 46, "#4d9fdc"], [72, 46, "#96243a"], [26, 84, "#d9922c"], [46, 84, "#6f3f99"], [68, 84, "#3e7d4f"]].map(([x, y, col]) =>
        f(p(`M${Number(x) - 5} ${Number(y)} L${Number(x) - 5} ${Number(y) - 14} L${Number(x) - 2} ${Number(y) - 20} L${Number(x) + 2} ${Number(y) - 20} L${Number(x) + 5} ${Number(y) - 14} L${Number(x) + 5} ${Number(y)} Z`), String(col), { ink: 1.6 }),
      ),
      ...mug(82, 84, 0.72),
      f(p("M24 122 L28 100 L44 100 L48 122 Z"), "#c9743f", { ink: 1.8 }),
      f(p("M60 122 L62 104 L76 104 L78 122 Z"), "#8a5d38", { ink: 1.8 }),
    ],
  }),
  banqueta: () => ({
    w: 64, h: 78,
    shapes: [
      f(poly(14, 24, 22, 24, 12, 74, 5, 74), K.dark),
      f(poly(42, 24, 50, 24, 59, 74, 52, 74), K.dark),
      f(poly(28, 28, 36, 28, 36, 70, 28, 70), K.dark),
      s(line(12, 54, 52, 54), 3, K.wood),
      f(el(32, 22, 24, 9), K.wood),
      s(el(32, 22, 16, 5), 1.6, K.dark),
    ],
  }),
  mesaredonda: () => ({
    w: 122, h: 98,
    shapes: [
      f(poly(22, 54, 32, 54, 26, 93, 18, 93), K.dark),
      f(poly(90, 54, 100, 54, 104, 93, 96, 93), K.dark),
      f(poly(54, 58, 68, 58, 70, 88, 52, 88), K.dark),
      f(el(61, 44, 54, 22), K.wood, { gap: 3.4 }),
      s(el(61, 44, 44, 16), 1.8, K.dark),
      ...mug(34, 40, 0.85),
      ...mug(86, 44, 0.8),
      f(el(62, 42, 14, 6), K.snow, { ink: 1.7 }),
      f(poly(56, 38, 68, 34, 70, 42, 54, 43), K.gold, { ink: 1.6 }),
      f(poly(46, 50, 53, 49, 54, 55, 47, 56), K.bone, { ink: 1.4 }),
      dot(50, 52, 1.4),
    ],
  }),
  palco: () => ({
    w: 146, h: 96,
    shapes: [
      f(poly(8, 58, 138, 58, 142, 92, 4, 92), K.dark, { gap: 3.4 }),
      f(poly(4, 38, 142, 38, 138, 60, 8, 60), K.wood),
      s(line(14, 48, 132, 48), 1.8, K.dark),
      // Cortina lateral vermelha e alaúde encostado.
      f(poly(14, 6, 20, 6, 20, 40, 14, 40), K.gold, { ink: 1.8 }),
      f(p("M18 10 L54 10 Q42 28 20 42 Z"), "#b83842", { gap: 3 }),
      f(p("M92 38 C80 34 80 18 94 18 C100 18 104 22 106 20 C110 30 104 40 92 38 Z"), ALE, { ink: 2 }),
      f(el(94, 28, 3.8), K.dark, { ink: 1.4 }),
      s(line(105, 22, 128, 6), 3.6, K.dark),
    ],
  }),
  feno: () => ({
    w: 108, h: 86,
    shapes: [
      f(poly(10, 26, 30, 12, 100, 14, 82, 28), "#f0d27a"),
      f(poly(10, 26, 82, 28, 82, 78, 10, 76), STRAW, { gap: 3.2 }),
      f(poly(82, 28, 100, 14, 100, 62, 82, 78), "#c49530"),
      s(line(30, 27, 30, 77), 3.2, K.dark),
      s(line(62, 28, 62, 78), 3.2, K.dark),
      s(line(30, 27, 48, 13), 2.8, K.dark),
      s(line(62, 28, 80, 14), 2.8, K.dark),
      ...[18, 44, 72].map((x) => s(line(x, 76, x - 4, 84), 2, "#8f6720")),
      s(line(10, 42, 2, 36), 2, "#c49530"),
      s(line(100, 38, 106, 32), 2, "#c49530"),
    ],
  }),
  cocho: () => ({
    w: 122, h: 78,
    shapes: [
      f(poly(10, 26, 112, 26, 106, 72, 16, 72), K.wood, { gap: 3.2, angle: 0.1 }),
      f(poly(6, 20, 116, 20, 112, 34, 10, 34), K.dark),
      f(el(61, 24, 48, 10), "#4d9fdc", { tint: 0.82 }),
      s(p("M32 23 Q46 18 62 24"), 2, K.snow),
      s(p("M72 25 Q84 20 94 26"), 1.8, K.snow),
      s(line(14, 48, 108, 48), 3, IRON),
      s(line(26, 34, 24, 72), 2.4, IRON),
      s(line(96, 34, 98, 72), 2.4, IRON),
    ],
  }),
  fogao: () => stove(true),
  fogaoApagada: () => stove(false),
  castical: () => candlestick(true),
  casticalApagada: () => candlestick(false),
  tabuleta: () => ({
    w: 102, h: 152,
    shapes: [
      f(poly(12, 138, 36, 138, 38, 149, 10, 149), K.stone),
      f(poly(20, 10, 28, 10, 29, 140, 19, 140), K.dark, { angle: 1.5 }),
      s(line(26, 20, 92, 20), 4.6, IRON),
      s(line(28, 38, 48, 20), 3, IRON),
      s(line(44, 20, 44, 34), 2.2, IRON),
      s(line(78, 20, 78, 34), 2.2, IRON),
      f(p("M32 34 L90 34 L94 76 L61 86 L28 76 Z"), K.wood, { gap: 3.2 }),
      s(p("M37 39 L85 39 L88 72 L61 80 L34 72 Z"), 1.8, BRASS),
      // Emblema simples de javali caolho.
      f(el(61, 58, 15, 12), K.dark),
      f(poly(48, 48, 52, 38, 57, 46), K.dark, { ink: 1.6 }),
      f(poly(74, 48, 70, 38, 65, 46), K.dark, { ink: 1.6 }),
      dot(55, 55, 2.2, K.gold),
      s(line(64, 52, 70, 58), 2, K.snow),
      f(el(61, 63, 6, 4), K.pink, { ink: 1.4 }),
    ],
  }),
  alcapao: () => ({
    w: 108, h: 78,
    shapes: [
      f(poly(4, 14, 104, 14, 100, 74, 8, 74), K.stone),
      f(poly(14, 20, 94, 20, 90, 68, 18, 68), K.wood, { angle: 0.1 }),
      s(line(17, 36, 92, 36), 2, K.dark),
      s(line(18, 52, 91, 52), 2, K.dark),
      f(poly(18, 26, 30, 26, 30, 32, 18, 32), IRON, { ink: 1.6 }),
      f(poly(18, 56, 30, 56, 30, 62, 18, 62), IRON, { ink: 1.6 }),
      s(el(78, 44, 6.5, 5), 2.8, IRON),
      dot(78, 44, 2.2, BRASS),
    ],
  }),
  quadroavisos: () => ({
    w: 122, h: 136,
    shapes: [
      f(poly(18, 86, 28, 86, 27, 132, 19, 132), K.dark),
      f(poly(94, 86, 104, 86, 103, 132, 95, 132), K.dark),
      f(poly(10, 28, 112, 28, 112, 90, 10, 90), K.wood, { gap: 3.4 }),
      f(poly(4, 28, 61, 6, 118, 28), "#c4573c"),
      // Cartazes pregados com cera vermelha.
      f(poly(18, 36, 44, 34, 46, 68, 20, 70), K.bone, { ink: 1.8 }),
      s(line(23, 44, 39, 43), 1.6), s(line(24, 52, 38, 51), 1.6),
      dot(31, 37, 2.8, K.red),
      f(poly(52, 38, 76, 40, 74, 78, 50, 76), "#f0dfb2", { ink: 1.8 }),
      s(line(56, 50, 70, 51), 1.6), s(line(56, 58, 68, 59), 1.6),
      dot(63, 41, 2.8, K.red),
      f(poly(80, 36, 104, 38, 102, 64, 78, 62), K.snow, { ink: 1.8 }),
      dot(91, 39, 2.6, BRASS),
    ],
  }),
  barricada: () => move([
    f(poly(12, 82, 22, 12, 32, 82), K.wood),
    f(poly(36, 82, 46, 6, 56, 82), K.dark),
    f(poly(62, 82, 72, 10, 82, 82), K.wood),
    f(poly(86, 82, 96, 14, 106, 82), K.dark),
    f(poly(4, 42, 118, 36, 118, 54, 4, 60), K.wood, { gap: 3 }),
    f(poly(8, 64, 114, 62, 114, 78, 8, 80), "#8a5d38"),
    f(el(26, 82, 18, 10), K.cloth),
    f(el(94, 82, 19, 10), K.cloth),
    s(line(18, 42, 18, 56), 2.4, IRON),
    s(line(98, 38, 98, 52), 2.4, IRON),
  ], 0, 4).reduce<Sprite>((acc, q) => ({ ...acc, shapes: [...acc.shapes, q] }), { w: 122, h: 98, shapes: [] }),
};
