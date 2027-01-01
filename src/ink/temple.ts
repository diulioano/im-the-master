/** Templo e cripta: sarcófago, obelisco, urnas, piras, esfinge e oásis no deserto. */
import { ellipse as el, line, poly } from "./ink";
import { K, dot, f, p, s, type Shape, type Sprite } from "./shapes";

const SAND = "#d8ad6a";
const SAND_DARK = "#a87a3d";
const BRONZE = "#c48a3a";
const LAPIS = "#2b529c";
const TERRA = "#c46d42";

const flame = (x: number, y: number, k = 1): Shape[] => [
  f(p(`M${x - 10 * k} ${y} C${x - 18 * k} ${y - 16 * k} ${x - 4 * k} ${y - 26 * k} ${x} ${y - 42 * k} C${x + 8 * k} ${y - 24 * k} ${x + 18 * k} ${y - 14 * k} ${x + 10 * k} ${y} Z`), K.fire),
  f(p(`M${x - 5 * k} ${y} C${x - 8 * k} ${y - 10 * k} ${x} ${y - 16 * k} ${x + 1 * k} ${y - 24 * k} C${x + 7 * k} ${y - 14 * k} ${x + 8 * k} ${y - 8 * k} ${x + 5 * k} ${y} Z`), K.gold, { ink: 0, tint: 0.95 }),
];
const wisp = (x: number, y: number): Shape => s(p(`M${x} ${y} C${x - 6} ${y - 9} ${x + 6} ${y - 15} ${x} ${y - 23}`), 1.8, K.stone);

const pyre = (lit: boolean): Sprite => ({
  w: 102, h: 128,
  shapes: [
    f(poly(18, 112, 84, 112, 88, 124, 14, 124), SAND_DARK),
    f(poly(30, 72, 72, 72, 76, 114, 26, 114), SAND, { angle: 1.5 }),
    s(line(32, 92, 70, 92), 2.4, K.gold),
    ...(lit ? flame(51, 52, 1.08) : [f(p("M24 54 Q51 40 78 54 Z"), K.stone), wisp(46, 38), wisp(58, 32)]),
    f(p("M10 52 L92 52 C84 74 70 80 51 80 C32 80 18 74 10 52 Z"), SAND_DARK, { gap: 3 }),
    f(poly(6, 46, 96, 46, 94, 56, 8, 56), K.gold),
    dot(51, 66, 3.6, LAPIS),
  ],
});

const censer = (lit: boolean): Sprite => ({
  w: 84, h: 122,
  shapes: [
    s(line(20, 62, 14, 116), 4, BRONZE),
    s(line(64, 62, 70, 116), 4, BRONZE),
    s(line(42, 68, 42, 114), 4, BRONZE),
    s(line(18, 96, 66, 96), 2.8, K.gold),
    f(p("M14 52 L70 52 C66 72 56 76 42 76 C28 76 18 72 14 52 Z"), BRONZE, { gap: 2.8 }),
    f(el(42, 52, 29, 8), K.gold),
    ...(lit
      ? [
          f(el(42, 51, 20, 5), K.fire, { ink: 1.5 }),
          wisp(34, 42), wisp(44, 34), wisp(54, 40),
        ]
      : [f(el(42, 51, 20, 5), K.dark, { ink: 1.5 })]),
    s(p("M42 44 C30 22 54 22 42 4"), 2, BRONZE),
  ],
});

export const TEMPLE_ART: Record<string, () => Sprite> = {
  sarcofago: () => ({
    w: 96, h: 146,
    shapes: [
      f(poly(10, 128, 86, 128, 90, 142, 6, 142), SAND_DARK),
      f(p("M28 12 L68 12 L84 42 L68 130 L28 130 L12 42 Z"), K.gold, { gap: 3.4, angle: 1.4 }),
      f(p("M32 18 L64 18 L76 44 L62 122 L34 122 L20 44 Z"), LAPIS, { ink: 2 }),
      // Colar real e máscara funerária dourada.
      f(p("M22 48 Q48 76 74 48 L68 38 Q48 56 28 38 Z"), K.gold, { ink: 1.8 }),
      f(el(48, 30, 14, 15), K.gold, { ink: 2 }),
      s(line(40, 28, 45, 28), 2, LAPIS), s(line(51, 28, 56, 28), 2, LAPIS),
      s(line(48, 66, 48, 120), 4, K.gold),
      ...[76, 92, 108].map((y) => s(line(32, y, 64, y), 2.4, K.gold)),
      dot(48, 48, 3, K.red),
    ],
  }),
  obelisco: () => ({
    w: 78, h: 168,
    shapes: [
      f(poly(8, 150, 70, 150, 74, 164, 4, 164), SAND_DARK),
      f(poly(16, 136, 62, 136, 66, 151, 12, 151), SAND),
      f(poly(26, 36, 52, 36, 58, 138, 20, 138), SAND, { gap: 3.4, angle: 1.5 }),
      f(poly(39, 6, 52, 36, 26, 36), K.gold, { ink: 2.2 }),
      s(line(39, 10, 39, 35), 1.6, K.snow),
      // Glifos gravados no fuste.
      f(el(39, 54, 6, 4), LAPIS, { ink: 1.4 }),
      s(line(33, 68, 45, 68), 2, SAND_DARK),
      s(line(39, 72, 39, 86), 2, SAND_DARK),
      f(poly(33, 98, 45, 98, 39, 110), SAND_DARK, { ink: 1.5 }),
      s(line(32, 120, 46, 120), 2, SAND_DARK),
    ],
  }),
  urna: () => ({
    w: 76, h: 102,
    shapes: [
      f(p("M24 28 L52 28 C66 42 64 76 50 96 L26 96 C12 76 10 42 24 28 Z"), TERRA, { gap: 3 }),
      f(p("M14 54 Q38 64 62 54 L61 64 Q38 74 15 64 Z"), LAPIS, { ink: 1.8 }),
      s(line(18, 59, 58, 59), 2, K.gold),
      f(poly(22, 22, 54, 22, 50, 32, 26, 32), K.gold),
      // Tampa em ponta de lótus/orelhas estilizadas.
      f(poly(28, 22, 32, 6, 38, 16, 44, 6, 48, 22), SAND_DARK, { ink: 2 }),
      dot(38, 42, 2.2, K.gold),
    ],
  }),
  pilhaossos: () => ({
    w: 112, h: 68,
    shapes: [
      f(p("M10 60 C16 38 42 30 62 34 C84 30 104 42 106 60 Q58 68 10 60 Z"), K.stone, { gap: 4 }),
      // Fêmures e costelas cruzadas.
      f(poly(14, 52, 68, 36, 70, 42, 16, 58), K.bone, { ink: 2 }),
      f(poly(38, 38, 98, 54, 96, 60, 36, 44), K.bone, { ink: 2 }),
      f(el(14, 55, 5), K.bone, { ink: 1.8 }),
      f(el(98, 57, 5), K.bone, { ink: 1.8 }),
      // Crânio principal em destaque.
      f(p("M38 38 C36 14 70 14 68 38 C68 46 62 48 60 54 L46 54 C44 48 38 46 38 38 Z"), K.bone, { ink: 2.2 }),
      dot(47, 36, 3.6), dot(59, 36, 3.6),
      s(line(50, 48, 50, 54), 1.5), s(line(56, 48, 56, 54), 1.5),
      // Segundo crânio menor tombado.
      f(el(80, 48, 10, 9), K.bone, { ink: 2 }),
      dot(77, 48, 2.2), dot(84, 48, 2.2),
    ],
  }),
  pira: () => pyre(true),
  piraApagada: () => pyre(false),
  incensario: () => censer(true),
  incensarioApagada: () => censer(false),
  esfinge: () => ({
    w: 132, h: 120,
    shapes: [
      f(poly(8, 100, 124, 100, 128, 116, 4, 116), SAND_DARK),
      // Corpo agachado e patas estendidas.
      f(p("M20 98 C20 68 44 52 78 56 C100 58 110 76 112 100 Z"), SAND, { gap: 3.4 }),
      f(poly(84, 88, 120, 88, 122, 100, 82, 100), SAND),
      // Asas de pedra recolhidas.
      f(p("M36 68 C22 44 40 24 62 42 L68 72 Z"), SAND_DARK, { gap: 3 }),
      // Toucado nemes azul-dourado e rosto esculpido.
      f(p("M68 48 C66 20 100 18 98 48 L104 68 L62 68 Z"), LAPIS),
      s(line(66, 36, 100, 36), 2.4, K.gold),
      s(line(64, 52, 102, 52), 2.4, K.gold),
      f(el(83, 44, 11, 13), SAND, { ink: 2 }),
      s(line(77, 41, 81, 41), 2), s(line(85, 41, 89, 41), 2),
      s(line(79, 50, 87, 50), 1.8),
    ],
  }),
  cacto: () => ({
    w: 92, h: 134,
    shapes: [
      f(p("M38 128 L38 24 C38 8 56 8 56 24 L56 128 Q47 132 38 128 Z"), "#468f48", { gap: 3 }),
      f(p("M38 84 L18 84 C10 84 10 52 18 46 L26 46 C22 54 22 72 28 72 L38 72 Z"), "#468f48"),
      f(p("M56 68 L74 68 C82 68 82 36 74 30 L66 30 C70 38 70 56 64 56 L56 56 Z"), "#468f48"),
      s(line(44, 20, 44, 124), 1.7, "#27572d"),
      s(line(50, 20, 50, 124), 1.7, "#27572d"),
      f(el(47, 10, 8, 5), K.red, { ink: 1.6 }),
      dot(47, 10, 2.8, K.gold),
      f(p("M28 130 Q47 120 66 130 Z"), SAND),
    ],
  }),
  pavilhao: () => ({
    w: 158, h: 126,
    shapes: [
      f(p("M79 14 L148 116 Q79 124 10 116 Z"), "#f0e0bc", { gap: 4 }),
      // Listras carmesim da tenda nômade.
      f(p("M79 14 L52 117 L30 116 Z"), "#b83842"),
      f(p("M79 14 L106 117 L128 116 Z"), "#b83842"),
      f(p("M79 26 L98 118 L60 118 Z"), "#201b24", { tint: 0.85 }),
      s(line(79, 2, 79, 22), 3.6, K.gold),
      f(el(79, 6, 6), K.gold, { ink: 1.8 }),
      s(line(12, 114, 2, 122), 2.2, K.dark),
      s(line(146, 114, 156, 122), 2.2, K.dark),
    ],
  }),
  espelhosol: () => ({
    w: 96, h: 130,
    shapes: [
      f(poly(18, 114, 78, 114, 82, 126, 14, 126), SAND_DARK),
      f(poly(38, 72, 58, 72, 60, 116, 36, 116), SAND),
      // Suporte em crescente de bronze.
      s(p("M20 50 C20 82 76 82 76 50"), 5.5, BRONZE),
      s(p("M20 50 C20 82 76 82 76 50"), 1.6),
      // Raios solares e disco espelhado.
      ...Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4;
        return s(line(48 + Math.cos(a) * 26, 42 + Math.sin(a) * 26, 48 + Math.cos(a) * 38, 42 + Math.sin(a) * 38), 3, K.gold);
      }),
      f(el(48, 42, 26), K.gold),
      f(el(48, 42, 19), "#c4eef7", { tint: 0.88, ink: 2 }),
      s(line(38, 32, 54, 48), 2.4, K.snow),
    ],
  }),
  bacia: () => ({
    w: 112, h: 80,
    shapes: [
      f(poly(32, 58, 80, 58, 84, 76, 28, 76), SAND_DARK),
      f(p("M6 26 L106 26 C98 56 80 64 56 64 C32 64 14 56 6 26 Z"), SAND, { gap: 3.4 }),
      f(el(56, 26, 50, 13), SAND_DARK),
      f(el(56, 26, 42, 9.5), "#4d9fdc", { tint: 0.82 }),
      s(p("M26 24 Q42 19 56 26"), 2, K.snow),
      f(el(72, 26, 6, 4), K.pink, { ink: 1.5 }),
      dot(72, 26, 2, K.gold),
    ],
  }),
  estatuacobra: () => ({
    w: 94, h: 140,
    shapes: [
      f(poly(10, 122, 84, 122, 88, 136, 6, 136), SAND_DARK),
      f(el(47, 114, 32, 12), SAND),
      f(el(47, 100, 24, 10), SAND_DARK),
      // Capelo aberto da naja em pedra esculpida.
      f(p("M47 104 C28 96 14 64 20 34 C26 12 68 12 74 34 C80 64 66 96 47 104 Z"), SAND, { gap: 3.2 }),
      f(p("M47 96 C36 86 28 60 32 36 C36 22 58 22 62 36 C66 60 58 86 47 96 Z"), K.gold, { ink: 1.8 }),
      f(el(47, 36, 12, 10), SAND_DARK, { ink: 2 }),
      dot(42, 34, 2.8, "#4ac47a"), dot(52, 34, 2.8, "#4ac47a"),
      s(p("M47 46 L47 58 L43 64"), 2, K.red),
      s(line(47, 58, 51, 64), 2, K.red),
    ],
  }),
};
