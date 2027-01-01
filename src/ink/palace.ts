/** Palácio e corte: mobiliário real, luzes de salão, relíquias e ornamentos de jardim. */
import { ellipse as el, line, poly } from "./ink";
import { K, dot, f, move, p, s, type Shape, type Sprite } from "./shapes";

const MARBLE = "#ece7dc";
const ROYAL = "#6f3f99";
const CRIMSON = "#c83842";
const COBALT = "#2c5db5";
const BRONZE = "#c48a3a";
const IRON = "#4f5870";
const GLASS = "#d4effa";

const flame = (x: number, y: number, k = 1): Shape[] => [
  f(p(`M${x - 5 * k} ${y} C${x - 9 * k} ${y - 8 * k} ${x - 2 * k} ${y - 12 * k} ${x} ${y - 18 * k} C${x + 4 * k} ${y - 11 * k} ${x + 9 * k} ${y - 7 * k} ${x + 5 * k} ${y} Z`), K.fire, { ink: 1.5 }),
  f(p(`M${x - 2.4 * k} ${y} C${x - 4 * k} ${y - 5 * k} ${x} ${y - 7 * k} ${x + 0.5 * k} ${y - 10 * k} C${x + 3 * k} ${y - 6 * k} ${x + 3.6 * k} ${y - 3 * k} ${x + 2.4 * k} ${y} Z`), K.gold, { ink: 0, tint: 0.95 }),
];
const wisp = (x: number, y: number): Shape => s(p(`M${x} ${y} C${x - 5} ${y - 6} ${x + 5} ${y - 11} ${x} ${y - 17}`), 1.6, K.stone);
const rose = (x: number, y: number, color: string = CRIMSON, r = 6.4): Shape[] => [
  f(el(x, y, r), color, { ink: 1.6, tint: 0.92 }),
  s(el(x, y, r * 0.45), 1.3, "#7a1c28"),
];
const crown = (x: number, y: number, k = 1): Shape[] => [
  f(poly(x - 14 * k, y, x - 17 * k, y - 16 * k, x - 7 * k, y - 8 * k, x, y - 20 * k, x + 7 * k, y - 8 * k, x + 17 * k, y - 16 * k, x + 14 * k, y), K.gold, { ink: 2 }),
  dot(x, y - 6 * k, 2.4 * k, CRIMSON),
  dot(x - 8 * k, y - 5 * k, 1.8 * k, COBALT),
  dot(x + 8 * k, y - 5 * k, 1.8 * k, COBALT),
];

const candelabra = (lit: boolean): Sprite => {
  const tips = [[16, 42], [32, 34], [48, 26], [64, 34], [80, 42]] as const;
  return {
    w: 96, h: 146,
    shapes: [
      f(poly(22, 134, 74, 134, 78, 143, 18, 143), K.gold),
      f(p("M32 134 C34 118 42 114 44 106 L52 106 C54 114 62 118 64 134 Z"), K.gold),
      f(poly(44, 52, 52, 52, 53, 110, 43, 110), K.gold, { angle: 1.5 }),
      f(el(48, 84, 7.5, 5), BRONZE, { ink: 2 }),
      s(p("M48 64 C28 66 16 58 16 44"), 4.2, K.gold), s(p("M48 64 C28 66 16 58 16 44"), 1.5),
      s(p("M48 58 C36 58 32 50 32 36"), 4, K.gold), s(p("M48 58 C36 58 32 50 32 36"), 1.5),
      s(p("M48 64 C68 66 80 58 80 44"), 4.2, K.gold), s(p("M48 64 C68 66 80 58 80 44"), 1.5),
      s(p("M48 58 C60 58 64 50 64 36"), 4, K.gold), s(p("M48 58 C60 58 64 50 64 36"), 1.5),
      ...tips.flatMap(([x, y]) => [
        f(el(x, y + 2, 7.5, 3), K.gold, { ink: 1.8 }),
        f(poly(x - 3.6, y - 14, x + 3.6, y - 14, x + 4, y + 1, x - 4, y + 1), K.snow, { ink: 1.8 }),
        ...(lit ? flame(x, y - 14, 0.85) : [s(line(x, y - 14, x, y - 18), 1.8), wisp(x, y - 19)]),
      ]),
    ],
  };
};

const brazier = (lit: boolean): Sprite => ({
  w: 96, h: 112,
  shapes: [
    f(poly(20, 62, 29, 62, 16, 108, 8, 108), BRONZE),
    f(poly(67, 62, 76, 62, 88, 108, 80, 108), BRONZE),
    f(poly(44, 66, 52, 66, 53, 104, 43, 104), BRONZE),
    s(line(18, 92, 78, 92), 3.4, K.gold),
    ...(lit
      ? [
          f(p("M24 44 C12 24 30 16 36 0 C44 12 46 18 50 -6 C64 12 60 22 68 24 C74 16 78 24 72 44 Z"), K.fire),
          f(p("M34 44 C26 28 42 22 48 8 C58 22 66 30 60 44 Z"), K.gold, { ink: 1.6 }),
        ]
      : [
          f(p("M22 46 Q48 34 74 46 Z"), K.black, { tint: 0.9 }),
          wisp(40, 34), wisp(56, 30),
        ]),
    f(p("M8 44 L88 44 C84 68 68 74 48 74 C28 74 12 68 8 44 Z"), BRONZE, { gap: 3 }),
    f(poly(4, 38, 92, 38, 90, 48, 6, 48), K.gold),
    ...([20, 38, 58, 76] as const).map((x) => dot(x, 43, 2, CRIMSON)),
    s(p("M20 56 Q48 64 76 56"), 2.2, K.gold),
  ],
});

const chandelier = (lit: boolean): Sprite => {
  const candles = [[20, 68], [42, 76], [90, 76], [112, 68], [44, 42], [88, 42]] as const;
  return {
    w: 132, h: 138,
    shapes: [
      s(line(66, 2, 66, 108), 3.6, K.gold),
      ...[10, 20, 30].map((y) => s(el(66, y, 4, 5), 2, BRONZE)),
      f(el(66, 44, 24, 6), K.gold),
      f(el(66, 76, 48, 9), K.gold),
      s(p("M66 34 C44 48 22 58 18 72"), 3.4, K.gold),
      s(p("M66 34 C88 48 110 58 114 72"), 3.4, K.gold),
      s(p("M66 64 C46 86 24 84 18 76"), 2.4, K.ice),
      s(p("M66 64 C86 86 108 84 114 76"), 2.4, K.ice),
      // Pingentes de cristal lapidado.
      ...[[24, 88], [42, 96], [66, 118], [90, 96], [108, 88]].map(([x, y]) =>
        f(poly(x!, y! - 10, x! + 5.5, y!, x!, y! + 14, x! - 5.5, y!), lit ? GLASS : "#c4d0e0", { ink: 1.8, tint: 0.78 }),
      ),
      f(el(66, 104, 8, 9), lit ? GLASS : "#c4d0e0", { ink: 2 }),
      ...candles.flatMap(([x, y]) => [
        f(poly(x - 3.4, y - 14, x + 3.4, y - 14, x + 3.6, y, x - 3.6, y), K.snow, { ink: 1.7 }),
        ...(lit ? flame(x, y - 14, 0.78) : [s(line(x, y - 14, x, y - 18), 1.6), wisp(x, y - 19)]),
      ]),
    ],
  };
};

export const PALACE_ART: Record<string, () => Sprite> = {
  /* ---------- salão do trono e corte ---------- */
  estandarte: () => ({
    w: 84, h: 164,
    shapes: [
      f(poly(22, 150, 62, 150, 66, 161, 18, 161), MARBLE),
      f(poly(38, 14, 46, 14, 47, 151, 37, 151), K.wood, { angle: 1.5 }),
      f(poly(42, 2, 48, 16, 42, 22, 36, 16), K.gold, { ink: 2 }),
      f(poly(10, 26, 74, 26, 74, 33, 10, 33), K.gold),
      dot(10, 29.5, 4, K.gold), dot(74, 29.5, 4, K.gold),
      f(p("M16 33 L68 33 L68 128 L42 108 L16 128 Z"), CRIMSON, { gap: 3.4, angle: 1.4 }),
      s(p("M22 39 L62 39 L62 117 L42 101 L22 117 Z"), 2.2, K.gold),
      ...crown(42, 74, 0.85),
      s(line(16, 128, 16, 139), 2.8, K.gold), s(line(68, 128, 68, 139), 2.8, K.gold),
    ],
  }),
  colunareal: () => ({
    w: 82, h: 158,
    shapes: [
      f(poly(6, 142, 76, 142, 78, 155, 4, 155), MARBLE),
      f(poly(14, 130, 68, 130, 72, 142, 10, 142), MARBLE),
      f(poly(20, 32, 62, 32, 64, 131, 18, 131), MARBLE, { angle: 1.5, gap: 4 }),
      ...[30, 41, 52].map((x) => s(line(x, 36, x, 128), 1.8, "#8c867b")),
      f(p("M10 14 L72 14 L66 34 L16 34 Z"), K.gold),
      f(el(14, 20, 8, 7), K.gold), f(el(68, 20, 8, 7), K.gold),
      f(poly(6, 6, 76, 6, 74, 15, 8, 15), MARBLE),
      dot(41, 24, 3.6, CRIMSON),
    ],
  }),
  candelabro: () => candelabra(true),
  candelabroApagada: () => candelabra(false),
  braseiro: () => brazier(true),
  braseiroApagada: () => brazier(false),
  lustre: () => chandelier(true),
  lustreApagada: () => chandelier(false),
  armadura: () => ({
    w: 100, h: 146,
    shapes: [
      f(poly(16, 132, 84, 132, 88, 143, 12, 143), K.wood),
      f(poly(46, 26, 54, 26, 55, 133, 45, 133), K.dark),
      // Alabarda apoiada ao lado da armadura.
      f(poly(82, 22, 88, 22, 87, 134, 82, 134), K.wood, { ink: 2 }),
      f(poly(85, 4, 90, 22, 80, 22), K.steel, { ink: 2 }),
      f(p("M85 20 C96 18 98 34 92 42 Q87 36 85 34 Z"), K.steel, { ink: 2 }),
      // Penacho carmesim no elmo.
      f(p("M50 12 C56 -2 76 0 78 22 C70 14 60 16 52 22 Z"), CRIMSON, { ink: 2 }),
      // Pernas e saia de placas.
      f(poly(32, 92, 46, 92, 44, 132, 30, 132), K.steel),
      f(poly(54, 92, 68, 92, 70, 132, 56, 132), K.steel),
      f(p("M28 52 Q50 44 72 52 L68 96 Q50 102 32 96 Z"), K.steel, { gap: 3 }),
      f(el(26, 58, 12, 10), K.steel), f(el(74, 58, 12, 10), K.steel),
      f(poly(20, 66, 30, 66, 28, 98, 18, 98), K.steel),
      f(poly(70, 66, 80, 66, 82, 98, 72, 98), K.steel),
      s(line(50, 50, 50, 96), 2.8, K.gold), s(line(32, 74, 68, 74), 2.8, K.gold),
      f(p("M34 34 C32 12 68 12 66 34 L62 48 Q50 52 38 48 Z"), K.steel),
      s(line(38, 32, 62, 32), 3.4, K.black), s(line(50, 26, 50, 44), 2, K.gold),
    ],
  }),
  panoplia: () => ({
    w: 106, h: 118,
    shapes: [
      // Duas espadas cruzadas atrás do brasão.
      f(poly(16, 12, 23, 8, 88, 92, 81, 96), K.steel, { ink: 2 }),
      f(poly(90, 12, 83, 8, 18, 92, 25, 96), K.steel, { ink: 2 }),
      s(line(74, 98, 92, 84), 4.2, K.gold), s(line(14, 84, 32, 98), 4.2, K.gold),
      dot(92, 104, 4.4, K.gold), dot(14, 104, 4.4, K.gold),
      // Escudo heráldico real.
      f(p("M24 24 Q53 16 82 24 C84 62 72 86 53 102 C34 86 22 62 24 24 Z"), COBALT, { gap: 3.2 }),
      f(p("M53 21 Q68 21 82 24 C83 42 80 54 76 60 L53 60 Z"), CRIMSON, { ink: 1.8 }),
      f(p("M24 60 L53 60 L53 102 C37 88 26 74 24 60 Z"), CRIMSON, { ink: 1.8 }),
      s(line(53, 21, 53, 101), 4, K.gold), s(line(24, 58, 82, 58), 4, K.gold),
      ...crown(53, 55, 0.72),
    ],
  }),
  tapecaria: () => ({
    w: 116, h: 144,
    shapes: [
      f(poly(10, 14, 18, 14, 19, 141, 9, 141), K.wood),
      f(poly(98, 14, 106, 14, 107, 141, 97, 141), K.wood),
      f(poly(4, 134, 24, 134, 24, 142, 4, 142), K.dark),
      f(poly(92, 134, 112, 134, 112, 142, 92, 142), K.dark),
      f(poly(6, 12, 110, 12, 110, 20, 6, 20), K.gold),
      dot(8, 16, 4.4, K.gold), dot(108, 16, 4.4, K.gold),
      f(poly(18, 20, 98, 20, 98, 124, 18, 124), ROYAL, { gap: 3.4 }),
      s(poly(24, 26, 92, 26, 92, 118, 24, 118), 2, K.gold),
      // Cena bordada: sol dourado, torre de castelo e colina verde.
      f(el(76, 44, 10), K.gold, { ink: 1.8 }),
      f(p("M25 117 Q58 84 91 117 Z"), K.leaf, { ink: 1.8 }),
      f(poly(38, 56, 62, 56, 64, 102, 36, 102), MARBLE, { ink: 1.8 }),
      f(poly(34, 56, 50, 36, 66, 56), COBALT, { ink: 1.8 }),
      f(p("M45 102 L45 84 C45 76 55 76 55 84 L55 102 Z"), K.dark, { ink: 1.6 }),
      ...[24, 36, 48, 60, 72, 84, 92].map((x) => s(line(x, 124, x, 133), 2.4, K.gold)),
    ],
  }),

  /* ---------- banquete e música ---------- */
  banquete: () => ({
    w: 158, h: 98,
    shapes: [
      f(poly(16, 64, 26, 64, 25, 95, 17, 95), K.dark),
      f(poly(132, 64, 142, 64, 141, 95, 133, 95), K.dark),
      f(p("M6 34 L152 34 L156 68 Q130 74 110 68 Q80 74 48 68 Q24 74 2 68 Z"), K.snow, { gap: 4 }),
      f(p("M14 34 L144 34 L146 56 L12 56 Z"), CRIMSON, { gap: 3.4 }),
      s(line(12, 54, 146, 54), 2.6, K.gold),
      // Travessa central com assado e frutas, taças douradas e velas.
      f(el(79, 34, 26, 9), K.steel, { ink: 2 }),
      f(p("M60 32 C62 18 96 18 98 32 Q79 38 60 32 Z"), "#b86732", { ink: 2 }),
      f(el(44, 34, 11, 5), K.gold, { ink: 1.8 }),
      dot(40, 29, 3.6, ROYAL), dot(46, 27, 3.6, ROYAL), dot(49, 31, 3.2, K.leaf),
      ...([24, 114, 132] as const).map((x) => f(p(`M${x - 5} 22 L${x + 5} 22 L${x + 2} 31 L${x + 4} 36 L${x - 4} 36 L${x - 2} 31 Z`), K.gold, { ink: 1.7 })),
      ...([32, 124] as const).flatMap((x) => [
        f(poly(x - 2.6, 18, x + 2.6, 18, x + 2.8, 33, x - 2.8, 33), K.snow, { ink: 1.5 }),
        ...flame(x, 18, 0.65),
      ]),
    ],
  }),
  harpa: () => ({
    w: 96, h: 138,
    shapes: [
      f(poly(14, 124, 78, 124, 82, 135, 10, 135), K.gold),
      ...[30, 39, 48, 57, 66].map((x, i) => s(line(x, 26 + i * 5, x, 114 - i * 8), 1.6, "#d9a22b")),
      f(poly(18, 14, 28, 14, 29, 124, 17, 124), K.gold, { angle: 1.5 }),
      f(p("M20 14 C36 -2 62 28 84 18 C90 26 84 36 74 38 C56 42 42 26 24 28 Z"), K.gold),
      f(p("M76 34 L86 36 C76 76 62 106 42 126 L26 126 C48 102 64 72 76 34 Z"), BRONZE, { gap: 3 }),
      f(el(23, 12, 8, 6), K.gold),
      dot(52, 22, 2.2, CRIMSON),
    ],
  }),
  buffet: () => ({
    w: 122, h: 102,
    shapes: [
      f(poly(10, 44, 112, 44, 110, 92, 12, 92), K.wood, { gap: 3.4 }),
      f(poly(14, 92, 24, 92, 22, 100, 14, 100), K.dark),
      f(poly(98, 92, 108, 92, 108, 100, 100, 100), K.dark),
      f(poly(4, 36, 118, 36, 116, 46, 6, 46), MARBLE),
      f(poly(18, 52, 56, 52, 56, 84, 18, 84), K.dark, { ink: 2 }),
      f(poly(66, 52, 104, 52, 104, 84, 66, 84), K.dark, { ink: 2 }),
      dot(50, 68, 2.6, K.gold), dot(72, 68, 2.6, K.gold),
      // Garrafas de vinho, licoreira e taças sobre o tampo.
      f(p("M20 36 L20 20 L24 14 L24 6 L30 6 L30 14 L34 20 L34 36 Z"), "#3e7d4f", { ink: 1.8 }),
      f(p("M40 36 L40 22 L44 16 L44 10 L50 10 L50 16 L54 22 L54 36 Z"), CRIMSON, { ink: 1.8 }),
      f(el(72, 27, 10, 9), "#96243a", { ink: 2 }),
      f(poly(69, 10, 75, 10, 76, 19, 68, 19), GLASS, { ink: 1.8 }),
      ...([92, 106] as const).map((x) => f(p(`M${x - 5} 20 L${x + 5} 20 L${x + 2} 30 L${x + 4} 36 L${x - 4} 36 L${x - 2} 30 Z`), K.gold, { ink: 1.7 })),
    ],
  }),
  vaso: () => ({
    w: 84, h: 118,
    shapes: [
      // Ramalhete de folhas e rosas.
      f(p("M14 48 C2 34 14 14 32 16 C38 2 62 4 64 20 C80 18 86 38 72 48 Z"), K.leaf, { gap: 3 }),
      ...rose(26, 30, CRIMSON, 7), ...rose(44, 18, K.pink, 7.2), ...rose(60, 30, CRIMSON, 6.8), ...rose(44, 36, K.gold, 6),
      // Vaso de porcelana azul e branca com asas douradas.
      s(p("M22 64 C6 64 6 88 22 92"), 3.8, K.gold),
      s(p("M62 64 C78 64 78 88 62 92"), 3.8, K.gold),
      f(p("M28 46 L56 46 L54 60 C72 70 68 98 54 114 L30 114 C16 98 12 70 30 60 Z"), K.snow, { gap: 3.4 }),
      f(el(42, 46, 16, 5), K.snow),
      f(p("M20 74 Q42 84 64 74 L63 88 Q42 98 21 88 Z"), COBALT, { ink: 1.8 }),
      ...([30, 42, 54] as const).map((x) => dot(x, 84, 2.4, K.snow)),
      f(poly(24, 108, 60, 108, 62, 116, 22, 116), K.gold),
    ],
  }),

  /* ---------- aposentos reais e galeria ---------- */
  camadossel: () => ({
    w: 138, h: 156,
    shapes: [
      // Fundo escuro do dossel e postes de trás.
      f(poly(18, 22, 120, 22, 120, 118, 18, 118), "#3a244f", { tint: 0.72, gap: 4 }),
      f(poly(10, 18, 20, 18, 20, 152, 10, 152), K.wood),
      f(poly(118, 18, 128, 18, 128, 152, 118, 152), K.wood),
      // Colchão, travesseiros e colcha real.
      f(poly(16, 94, 122, 94, 124, 144, 14, 144), K.snow),
      f(p("M26 84 C40 76 62 76 66 86 C64 96 34 98 24 94 Z"), K.snow, { ink: 2 }),
      f(p("M72 86 C76 76 98 76 112 84 C114 94 84 98 72 94 Z"), K.snow, { ink: 2 }),
      f(p("M14 106 Q69 114 124 106 L126 144 Q69 152 12 144 Z"), CRIMSON, { gap: 3.4 }),
      s(p("M14 118 Q69 126 124 118"), 2.8, K.gold),
      // Cortinas púrpuras abertas e presas dos lados.
      f(p("M18 26 L44 26 C36 58 26 78 20 116 L16 116 Z"), ROYAL, { gap: 3 }),
      f(p("M120 26 L94 26 C102 58 112 78 118 116 L122 116 Z"), ROYAL, { gap: 3 }),
      s(line(14, 78, 30, 82), 3, K.gold), s(line(124, 78, 108, 82), 3, K.gold),
      // Dossel com sanefa dourada no topo.
      f(p("M4 18 L134 18 L130 34 Q112 42 96 34 Q69 44 42 34 Q24 42 8 34 Z"), ROYAL),
      s(p("M8 32 Q24 40 42 32 Q69 42 96 32 Q112 40 130 32"), 2.8, K.gold),
      f(poly(6, 10, 132, 10, 134, 20, 4, 20), K.gold),
      ...crown(69, 14, 0.72),
    ],
  }),
  espelho: () => ({
    w: 86, h: 146,
    shapes: [
      f(poly(10, 132, 76, 132, 80, 143, 6, 143), K.gold),
      f(p("M10 134 L10 46 C10 8 76 8 76 46 L76 134 Z"), K.gold, { gap: 3 }),
      f(p("M20 124 L20 48 C20 20 66 20 66 48 L66 124 Z"), GLASS, { gap: 3.6, tint: 0.78 }),
      s(line(26, 62, 54, 34), 3, K.snow),
      s(line(28, 78, 60, 46), 2, K.snow),
      s(line(32, 112, 56, 88), 2.4, K.snow),
      f(el(43, 12, 11, 8), K.gold),
      dot(43, 12, 3.2, CRIMSON),
    ],
  }),
  quadro: () => ({
    w: 92, h: 136,
    shapes: [
      // Cavalete de madeira.
      f(poly(26, 86, 35, 86, 20, 133, 12, 133), K.dark),
      f(poly(57, 86, 66, 86, 80, 133, 72, 133), K.dark),
      f(poly(42, 4, 50, 4, 50, 126, 42, 126), K.wood),
      // Moldura dourada e retrato do monarca.
      f(poly(10, 14, 82, 14, 82, 96, 10, 96), K.gold),
      f(poly(19, 23, 73, 23, 73, 87, 19, 87), "#284073", { tint: 0.85, gap: 3 }),
      f(p("M26 87 C28 66 64 66 66 87 Z"), CRIMSON, { ink: 1.8 }),
      f(el(46, 52, 12, 13), "#f0c29e", { ink: 1.8 }),
      ...crown(46, 41, 0.56),
      dot(42, 51, 1.5), dot(50, 51, 1.5),
      f(poly(6, 92, 86, 92, 86, 100, 6, 100), K.wood),
    ],
  }),
  relogio: () => ({
    w: 78, h: 156,
    shapes: [
      f(poly(10, 136, 68, 136, 72, 152, 6, 152), K.dark),
      f(poly(16, 48, 62, 48, 64, 138, 14, 138), K.wood, { angle: 1.5 }),
      f(p("M10 50 L10 28 C10 4 68 4 68 28 L68 50 Z"), K.wood),
      dot(39, 7, 5, K.gold),
      // Mostrador branco e ponteiros.
      f(el(39, 34, 18), K.snow),
      s(el(39, 34, 18), 2.4, K.gold),
      s(line(39, 34, 39, 21), 2.4), s(line(39, 34, 48, 30), 2.2),
      dot(39, 34, 2.2, K.gold),
      // Caixa do pêndulo.
      f(poly(24, 62, 54, 62, 54, 126, 24, 126), "#221b2b", { tint: 0.85 }),
      s(line(39, 64, 44, 110), 2.4, K.gold),
      f(el(45, 112, 8), K.gold, { ink: 2 }),
    ],
  }),
  diva: () => ({
    w: 138, h: 86,
    shapes: [
      f(poly(16, 64, 25, 64, 20, 83, 12, 83), K.gold),
      f(poly(112, 64, 121, 64, 126, 83, 118, 83), K.gold),
      // Encosto curvo de veludo carmesim.
      f(p("M14 54 C6 24 28 8 52 14 C72 18 82 38 110 42 L116 58 L14 58 Z"), CRIMSON, { gap: 3 }),
      s(p("M16 44 C14 20 34 12 52 18 C72 24 80 42 108 46"), 3, K.gold),
      // Assento estofado e almofada roxa.
      f(p("M10 52 L126 48 C134 54 134 66 124 68 L14 68 C6 66 6 56 10 52 Z"), CRIMSON),
      s(line(12, 66, 126, 66), 3.4, K.gold),
      f(el(34, 44, 14, 9), ROYAL, { ink: 2 }),
      dot(34, 44, 2.4, K.gold),
    ],
  }),

  /* ---------- conselho e observatório ---------- */
  mesaconselho: () => ({
    w: 148, h: 102,
    shapes: [
      f(poly(32, 62, 44, 62, 40, 99, 28, 99), K.dark),
      f(poly(104, 62, 116, 62, 120, 99, 108, 99), K.dark),
      f(el(74, 52, 68, 28), K.wood, { gap: 3.6 }),
      s(el(74, 52, 62, 23), 2.2, K.gold),
      // Mapa do reino estendido com peças de tática.
      f(poly(28, 36, 116, 34, 120, 64, 24, 66), K.bone, { gap: 4 }),
      s(p("M38 54 C52 40 66 56 82 44 C94 38 104 52 112 48"), 2.4, COBALT),
      s(line(90, 42, 100, 52), 2.4, CRIMSON), s(line(100, 42, 90, 52), 2.4, CRIMSON),
      ...[[46, 46, COBALT], [58, 52, COBALT], [92, 56, CRIMSON], [104, 42, CRIMSON]].map(([x, y, c]) =>
        f(poly(Number(x), Number(y) - 9, Number(x) + 5, Number(y) + 3, Number(x) - 5, Number(y) + 3), String(c), { ink: 1.6 }),
      ),
      // Tinteiro e pena branca.
      f(el(128, 42, 5, 4), K.black),
      f(p("M129 40 C130 24 140 16 146 12 C144 24 138 34 129 40 Z"), K.snow, { ink: 1.7 }),
    ],
  }),
  globo: () => ({
    w: 104, h: 148,
    shapes: [
      f(poly(20, 134, 84, 134, 88, 145, 16, 145), MARBLE),
      f(poly(32, 120, 72, 120, 76, 135, 28, 135), MARBLE),
      f(poly(46, 94, 58, 94, 60, 121, 44, 121), K.gold),
      // Anéis armilares de latão em torno da esfera celeste.
      s(el(52, 54, 42), 4.6, K.gold), s(el(52, 54, 42), 1.6),
      s(el(52, 54, 40, 16), 3.6, BRONZE),
      s(el(52, 54, 18, 40), 3.6, BRONZE),
      s(line(18, 88, 86, 20), 3.2, K.gold),
      f(poly(86, 20, 78, 22, 84, 28), K.gold, { ink: 1.6 }),
      f(el(52, 54, 17), "#284c94", { gap: 2.6 }),
      ...[[46, 48], [58, 46], [52, 58], [60, 56], [44, 58]].map(([x, y]) => dot(x!, y!, 1.8, K.gold)),
      dot(52, 10, 4.4, K.gold),
    ],
  }),
  atril: () => ({
    w: 88, h: 128,
    shapes: [
      f(poly(20, 114, 68, 114, 72, 125, 16, 125), K.wood),
      f(poly(38, 52, 50, 52, 52, 115, 36, 115), K.gold),
      f(poly(10, 32, 78, 32, 72, 62, 16, 62), K.wood),
      // Grimório ou decreto real aberto.
      f(poly(12, 20, 44, 26, 44, 56, 12, 50), K.bone, { ink: 2 }),
      f(poly(44, 26, 76, 20, 76, 50, 44, 56), K.bone, { ink: 2 }),
      s(line(44, 26, 44, 56), 2.4),
      ...([32, 39, 46] as const).map((y) => s(line(18, y - 2, 38, y + 1), 1.5)),
      ...([32, 39, 46] as const).map((y) => s(line(50, y + 1, 70, y - 2), 1.5)),
      f(poly(42, 54, 48, 54, 50, 80, 45, 74, 40, 80), CRIMSON, { ink: 1.6 }),
    ],
  }),

  /* ---------- tesouro e relicário ---------- */
  relicario: () => ({
    w: 92, h: 134,
    shapes: [
      f(poly(14, 120, 78, 120, 82, 131, 10, 131), MARBLE),
      f(poly(24, 64, 68, 64, 70, 121, 22, 121), MARBLE, { angle: 1.5 }),
      s(line(36, 70, 36, 116), 1.7, "#8c867b"), s(line(56, 70, 56, 116), 1.7, "#8c867b"),
      // Fundo vítreo da cúpula atrás da coroa, com brilho e contorno por cima.
      f(p("M18 56 L18 32 C18 4 74 4 74 32 L74 56 Z"), GLASS, { tint: 0.36, gap: 6, ink: 0 }),
      f(poly(14, 56, 78, 56, 76, 66, 16, 66), K.gold),
      f(p("M24 56 Q46 44 68 56 Z"), CRIMSON, { ink: 1.8 }),
      ...crown(46, 50, 0.9),
      s(p("M18 56 L18 32 C18 4 74 4 74 32 L74 56 Z"), 2.2),
      s(p("M26 42 C26 24 34 16 44 13"), 2.4, K.snow),
      dot(46, 7, 4, K.gold),
    ],
  }),
  cofre: () => ({
    w: 102, h: 98,
    shapes: [
      f(poly(10, 22, 24, 8, 94, 8, 86, 22), IRON),
      f(poly(10, 22, 86, 22, 86, 94, 10, 94), IRON, { gap: 3 }),
      f(poly(86, 22, 94, 8, 94, 82, 86, 94), "#363d52"),
      f(poly(18, 30, 78, 30, 78, 86, 18, 86), "#636d87", { ink: 2.2 }),
      // Dobradiças e roda de segredo dourada.
      f(poly(10, 34, 20, 34, 20, 44, 10, 44), K.gold, { ink: 1.8 }),
      f(poly(10, 72, 20, 72, 20, 82, 10, 82), K.gold, { ink: 1.8 }),
      f(el(50, 58, 16), K.gold),
      f(el(50, 58, 6), IRON, { ink: 1.8 }),
      ...[0, 0.785, 1.57, 2.356].map((a) => s(line(50 - Math.cos(a) * 14, 58 - Math.sin(a) * 14, 50 + Math.cos(a) * 14, 58 + Math.sin(a) * 14), 2.4, K.dark)),
      ...[[24, 36], [72, 36], [24, 80], [72, 80]].map(([x, y]) => dot(x!, y!, 2.2)),
    ],
  }),

  /* ---------- jardins reais e pátio ---------- */
  topiaria: () => ({
    w: 86, h: 148,
    shapes: [
      f(poly(22, 134, 64, 134, 68, 145, 18, 145), MARBLE),
      f(p("M20 100 L66 100 L60 134 L26 134 Z"), MARBLE, { gap: 3.4 }),
      f(el(43, 100, 26, 6), MARBLE),
      f(poly(38, 76, 48, 76, 49, 102, 37, 102), K.wood),
      // Três bolas podadas em espiral, com botões de rosa.
      f(el(43, 72, 28, 22), "#2f8545", { gap: 3 }),
      f(el(43, 42, 21, 17), K.leaf, { gap: 3 }),
      f(el(43, 18, 13, 12), "#58ad54", { gap: 2.8 }),
      ...[[28, 72, K.pink], [56, 76, CRIMSON], [36, 42, K.gold], [52, 46, K.pink], [43, 16, CRIMSON]].map(([x, y, c]) => dot(Number(x), Number(y), 3.4, String(c))),
    ],
  }),
  banco: () => ({
    w: 136, h: 84,
    shapes: [
      f(p("M14 48 L122 48 L118 24 Q68 10 18 24 Z"), MARBLE, { gap: 3.6 }),
      ...([36, 68, 100] as const).map((x) => s(el(x, 34, 9, 8), 2, "#8c867b")),
      f(poly(18, 56, 30, 56, 28, 81, 16, 81), MARBLE),
      f(poly(106, 56, 118, 56, 120, 81, 108, 81), MARBLE),
      f(p("M6 46 L130 46 L126 60 L10 60 Z"), MARBLE),
      f(el(12, 46, 8, 6), MARBLE), f(el(124, 46, 8, 6), MARBLE),
      s(line(14, 53, 122, 53), 1.8, "#8c867b"),
    ],
  }),
  leao: () => ({
    w: 124, h: 122,
    shapes: [
      f(poly(8, 104, 116, 104, 120, 119, 4, 119), MARBLE),
      s(p("M100 94 C118 86 116 62 104 58"), 5, K.stone), s(p("M100 94 C118 86 116 62 104 58"), 1.8),
      f(p("M44 64 C56 54 96 60 100 84 C104 98 92 104 76 104 L42 104 Z"), MARBLE, { gap: 3.4 }),
      f(poly(20, 94, 54, 94, 54, 105, 18, 105), MARBLE),
      f(poly(32, 62, 48, 62, 46, 104, 30, 104), MARBLE),
      // Juba esculpida e rosto altivo.
      f(p("M20 44 C14 20 34 10 48 14 C64 10 76 26 70 46 C72 64 56 72 44 70 C28 72 18 60 20 44 Z"), "#d4ccbe", { gap: 2.8 }),
      f(el(42, 42, 14, 13), MARBLE),
      dot(37, 40, 2.2), dot(47, 40, 2.2),
      f(poly(39, 46, 45, 46, 42, 50), K.stone, { ink: 1.5 }),
      ...crown(44, 16, 0.52),
    ],
  }),
  caramanchao: () => ({
    w: 158, h: 152,
    shapes: [
      f(poly(8, 136, 36, 136, 38, 149, 6, 149), MARBLE),
      f(poly(122, 136, 150, 136, 152, 149, 120, 149), MARBLE),
      f(poly(14, 56, 30, 56, 32, 137, 12, 137), MARBLE),
      f(poly(128, 56, 144, 56, 146, 137, 126, 137), MARBLE),
      // Arco de ferro forjado entrelaçado de rosas trepadeiras.
      s(p("M22 58 C22 4 136 4 136 58"), 9, IRON),
      s(p("M30 62 C30 16 128 16 128 62"), 4, IRON),
      ...[0.35, 0.75, 1.15, 1.57, 2.0, 2.4, 2.8].map((a) => s(line(79 + Math.cos(a) * 56, 58 - Math.sin(a) * 48, 79 + Math.cos(a) * 46, 58 - Math.sin(a) * 38), 2.4, IRON)),
      // Folhagem e rosas subindo pelo arco.
      ...[[18, 84], [22, 54], [42, 24], [79, 12], [116, 24], [136, 54], [140, 84]].map(([x, y]) => f(el(x!, y!, 14, 10), K.leaf, { gap: 2.8, ink: 1.8 })),
      ...move([
        ...rose(22, 62, CRIMSON, 6.5), ...rose(36, 30, K.pink, 6.8), ...rose(64, 14, CRIMSON, 7),
        ...rose(94, 14, K.gold, 6.5), ...rose(122, 30, CRIMSON, 6.8), ...rose(136, 62, K.pink, 6.5),
      ], 0, 0),
    ],
  }),
};
