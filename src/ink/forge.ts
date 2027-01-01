/** Forja e masmorra: fornalha, cadinho, trilhos, engrenagens, runas e armadilhas. */
import { ellipse as el, line, poly } from "./ink";
import { K, dot, f, p, s, sword, type Shape, type Sprite } from "./shapes";

const IRON = "#4e566b";
const BRONZE = "#c48a3a";
const BASALT = "#535869";
const RUNE = "#52d9e8";

const wisp = (x: number, y: number): Shape => s(p(`M${x} ${y} C${x - 5} ${y - 7} ${x + 5} ${y - 12} ${x} ${y - 18}`), 1.8, K.stone);

const furnace = (lit: boolean): Sprite => ({
  w: 130, h: 150,
  shapes: [
    f(poly(38, 4, 92, 4, 98, 48, 32, 48), BASALT, { gap: 3.4 }),
    f(poly(32, 4, 98, 4, 96, 14, 34, 14), IRON),
    f(poly(14, 48, 116, 48, 122, 144, 8, 144), BASALT, { gap: 4 }),
    s(line(12, 74, 118, 74), 2.2, K.dark),
    s(line(10, 108, 120, 108), 2.2, K.dark),
    // Boca abobadada da fornalha.
    f(p("M28 144 L28 96 C28 60 102 60 102 96 L102 144 Z"), "#1e1a26", { tint: 0.94 }),
    ...(lit
      ? [
          f(p("M34 142 C24 116 48 104 54 78 C66 96 74 92 78 72 C94 98 100 120 96 142 Z"), K.fire),
          f(p("M44 142 C38 122 58 110 64 92 C76 112 86 124 82 142 Z"), K.gold, { ink: 1.6 }),
        ]
      : [
          f(p("M34 142 Q65 118 96 142 Z"), K.dark),
          wisp(54, 112), wisp(74, 106),
        ]),
    // Grade de ferro na boca.
    ...[44, 65, 86].map((x) => s(line(x, 78, x, 142), 3.4, IRON)),
    s(line(28, 118, 102, 118), 3, IRON),
    f(poly(6, 42, 124, 42, 120, 54, 10, 54), IRON),
    dot(22, 48, 2.4, BRONZE), dot(108, 48, 2.4, BRONZE),
  ],
});

const crucible = (lit: boolean): Sprite => ({
  w: 102, h: 112,
  shapes: [
    f(poly(18, 66, 28, 66, 16, 108, 8, 108), IRON),
    f(poly(74, 66, 84, 66, 94, 108, 86, 108), IRON),
    f(poly(46, 70, 56, 70, 56, 104, 46, 104), IRON),
    f(p("M10 38 L92 38 C88 76 74 86 51 86 C28 86 14 76 10 38 Z"), IRON, { gap: 3 }),
    f(el(51, 38, 42, 11), IRON),
    ...(lit
      ? [
          f(el(51, 38, 33, 7.6), K.fire, { ink: 1.8 }),
          f(el(46, 37, 16, 3.6), K.gold, { ink: 0, tint: 0.95 }),
          f(p("M78 39 C82 54 78 66 84 74 C88 64 88 50 84 39 Z"), K.fire, { ink: 1.5 }),
        ]
      : [
          f(el(51, 38, 33, 7.6), K.stone, { ink: 1.8 }),
          wisp(44, 28), wisp(60, 24),
        ]),
    s(line(8, 52, 94, 52), 2.8, BRONZE),
  ],
});

const runestone = (lit: boolean): Sprite => ({
  w: 84, h: 138,
  shapes: [
    f(poly(10, 118, 74, 118, 78, 134, 6, 134), BASALT),
    f(p("M18 118 L18 32 L42 6 L66 32 L66 118 Z"), BASALT, { gap: 3.4, angle: 1.5 }),
    s(line(24, 38, 60, 38), 2, lit ? RUNE : K.stone),
    // Glifos rúnicos verticais.
    s(line(42, 46, 42, 102), 3, lit ? RUNE : K.dark),
    s(line(42, 52, 54, 64), 2.6, lit ? RUNE : K.dark),
    s(line(42, 68, 30, 80), 2.6, lit ? RUNE : K.dark),
    s(line(42, 82, 55, 94), 2.6, lit ? RUNE : K.dark),
    ...(lit
      ? [f(el(42, 26, 7.5), RUNE, { ink: 1.8 }), dot(42, 26, 3, K.snow)]
      : [f(el(42, 26, 7.5), K.stone, { ink: 1.8 })]),
  ],
});

export const FORGE_ART: Record<string, () => Sprite> = {
  fornalha: () => furnace(true),
  fornalhaApagada: () => furnace(false),
  fole: () => ({
    w: 118, h: 86,
    shapes: [
      f(poly(84, 42, 114, 36, 114, 52, 84, 56), BRONZE),
      f(p("M16 44 L86 24 L86 72 L16 58 Z"), K.dark, { gap: 3.2 }),
      ...[32, 48, 64].map((x) => s(line(x, 38 - (x - 32) * 0.2, x, 62 + (x - 32) * 0.14), 2.6, K.black)),
      f(p("M8 38 L86 16 L88 26 L10 48 Z"), K.wood),
      f(p("M8 52 L88 68 L86 78 L10 62 Z"), K.wood),
      f(poly(2, 34, 14, 38, 12, 48, 2, 44), K.wood, { ink: 1.8 }),
      f(poly(2, 50, 12, 52, 12, 62, 2, 60), K.wood, { ink: 1.8 }),
      dot(74, 24, 2.2, BRONZE), dot(74, 68, 2.2, BRONZE),
    ],
  }),
  cadinho: () => crucible(true),
  cadinhoApagada: () => crucible(false),
  armeria: () => ({
    w: 112, h: 128,
    shapes: [
      f(poly(10, 110, 102, 110, 104, 124, 8, 124), K.dark),
      f(poly(16, 18, 26, 18, 26, 112, 16, 112), K.wood),
      f(poly(86, 18, 96, 18, 96, 112, 86, 112), K.wood),
      s(line(12, 44, 100, 44), 5, K.wood),
      s(line(12, 84, 100, 84), 5, K.wood),
      // Machado, espada e martelo no suporte.
      ...sword(56, 98, 72),
      s(line(36, 18, 36, 106), 4, K.dark),
      f(p("M36 22 C50 18 52 44 36 46 Z"), K.steel, { ink: 2 }),
      s(line(76, 16, 76, 106), 4, K.dark),
      f(poly(66, 16, 86, 16, 86, 30, 66, 30), K.steel, { ink: 2 }),
    ],
  }),
  vagoneta: () => ({
    w: 126, h: 102,
    shapes: [
      // Monte de minério e cristais no topo.
      f(p("M22 36 C28 14 54 10 68 20 C84 10 100 18 104 36 Z"), BASALT),
      f(poly(36, 28, 44, 12, 54, 28), RUNE, { ink: 1.8 }),
      f(poly(66, 28, 76, 8, 86, 28), K.gold, { ink: 1.8 }),
      f(poly(12, 34, 114, 34, 100, 82, 26, 82), IRON, { gap: 3.4 }),
      f(poly(8, 28, 118, 28, 116, 38, 10, 38), K.dark),
      s(line(42, 38, 46, 82), 2.4, K.dark),
      s(line(84, 38, 80, 82), 2.4, K.dark),
      ...([34, 92] as const).flatMap((x) => [
        f(el(x, 86, 13), K.dark),
        f(el(x, 86, 5), K.steel, { ink: 1.8 }),
      ]),
    ],
  }),
  trilho: () => ({
    w: 112, h: 52,
    shapes: [
      ...[18, 42, 66, 90].map((x) => f(poly(x - 6, 8, x + 6, 8, x + 9, 46, x - 3, 46), K.dark, { ink: 2 })),
      f(poly(2, 16, 110, 16, 110, 23, 2, 23), K.steel, { ink: 2 }),
      f(poly(2, 33, 110, 33, 110, 40, 2, 40), K.steel, { ink: 2 }),
      ...[18, 42, 66, 90].flatMap((x) => [dot(x, 19.5, 1.8, IRON), dot(x + 2, 36.5, 1.8, IRON)]),
    ],
  }),
  engrenagem: () => {
    const teeth = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);
    const toothShapes = teeth.map((a) => {
      const [c, sn] = [Math.cos(a), Math.sin(a)];
      const [px, py] = [-sn * 9, c * 9];
      return f(poly(62 + c * 40 - px, 62 + sn * 40 - py, 62 + c * 56 - px * 0.8, 62 + sn * 56 - py * 0.8, 62 + c * 56 + px * 0.8, 62 + sn * 56 + py * 0.8, 62 + c * 40 + px, 62 + sn * 40 + py), BRONZE, { ink: 2 });
    });
    return {
      w: 124, h: 124,
      shapes: [
        ...toothShapes,
        f(el(62, 62, 44), BRONZE, { gap: 3.2 }),
        f(el(62, 62, 28), "#e6edf7", { tint: 1, ink: 2.2 }),
        ...([0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2] as const).map((a) =>
          s(line(62 + Math.cos(a) * 12, 62 + Math.sin(a) * 12, 62 + Math.cos(a) * 32, 62 + Math.sin(a) * 32), 6, IRON),
        ),
        f(el(62, 62, 14), IRON),
        dot(62, 62, 5, K.gold),
      ],
    };
  },
  pilhaferro: () => ({
    w: 108, h: 72,
    shapes: [
      f(poly(8, 52, 34, 42, 54, 48, 28, 64), K.steel, { ink: 2 }),
      f(poly(8, 52, 28, 64, 54, 48, 54, 62, 28, 68), IRON, { ink: 1.8 }),
      f(poly(50, 50, 76, 40, 100, 48, 74, 64), BRONZE, { ink: 2 }),
      f(poly(30, 34, 56, 24, 80, 32, 54, 46), K.snow, { ink: 2 }),
      f(poly(30, 34, 54, 46, 54, 56, 30, 44), K.steel, { ink: 1.8 }),
    ],
  }),
  runa: () => runestone(true),
  runaApagada: () => runestone(false),
  espinhos: () => ({
    w: 108, h: 74,
    shapes: [
      f(poly(6, 38, 102, 38, 106, 68, 2, 68), IRON, { gap: 3 }),
      s(line(10, 52, 98, 52), 2, K.dark),
      ...[[20, 48], [38, 44], [56, 52], [74, 46], [90, 54], [30, 62], [66, 62], [48, 60]].map(([x, y]) =>
        f(poly(x! - 5.5, y!, x!, y! - 34, x! + 5.5, y!), K.steel, { ink: 1.9 }),
      ),
      ...[[20, 14], [56, 18], [74, 12]].map(([x, y]) => dot(x!, y!, 1.8, K.red)),
    ],
  }),
  tina: () => ({
    w: 108, h: 88,
    shapes: [
      f(p("M10 34 L98 34 L92 80 Q54 88 16 80 Z"), K.wood, { gap: 3.4, angle: 0.1 }),
      s(p("M12 48 Q54 56 96 48"), 3.4, IRON),
      s(p("M15 68 Q54 76 93 68"), 3.4, IRON),
      f(el(54, 34, 44, 11), K.dark),
      f(el(54, 34, 36, 8), "#3a6f9c", { tint: 0.85 }),
      wisp(42, 24), wisp(66, 22),
      s(line(68, 32, 94, 12), 3.6, IRON),
      f(el(94, 12, 4), K.fire, { ink: 1.5 }),
    ],
  }),
  estalagmite: () => ({
    w: 102, h: 132,
    shapes: [
      f(poly(10, 126, 22, 54, 38, 126), BASALT, { angle: 1.5 }),
      f(poly(62, 126, 78, 42, 94, 126), BASALT, { angle: 1.5 }),
      f(poly(26, 128, 52, 8, 76, 128), K.stone, { gap: 3.2, angle: 1.5 }),
      s(line(52, 12, 46, 124), 2, "#3a3e4f"),
      s(line(52, 12, 62, 92), 1.6, K.snow),
      f(p("M8 128 Q51 118 96 128 Z"), BASALT),
    ],
  }),
  gema: () => ({
    w: 106, h: 86,
    shapes: [
      f(p("M8 80 C4 54 22 26 48 16 C76 8 100 32 98 62 C102 74 96 82 88 82 Q48 86 8 80 Z"), BASALT, { gap: 3.6 }),
      f(poly(26, 56, 36, 34, 48, 50, 38, 66), K.gold, { ink: 1.8 }),
      f(poly(58, 36, 72, 20, 82, 38, 68, 50), RUNE, { ink: 1.8 }),
      f(poly(54, 68, 66, 56, 76, 70, 62, 76), K.gold, { ink: 1.8 }),
      s(line(36, 36, 40, 56), 1.6, K.snow),
      s(line(72, 24, 70, 42), 1.6, K.snow),
    ],
  }),
};
