/** Costa em obras, charco e grutas de maré: andaimes, guincho, trenó, ídolo da tormenta e o que a água deixa. */
import { ellipse as el, line, poly } from "./ink";
import { bolt, both, boulder, each, flame, skull, tube } from "./molds";
import { K, dot, eyes, f, move, p, s, type Shape, type Sprite } from "./shapes";

const PLANK = "#c99a5e";
const ROPE = "#d9c48d";
const SEA = "#4d9fdc";
const GLOW = "#8ff0e2";
const CLAY = "#b9744a";
const SLATE = "#8790a3";

const rope = (l: ReturnType<typeof line>, w = 3.4): Shape[] => [s(l, w + 1.8), s(l, w, ROPE)];
const pole = (x0: number, y0: number, x1: number, y1: number, r = 4, color: string = K.wood): Shape => f(tube(line(x0, y0, x1, y1), r, r), color, { ink: 2.2 });
const plank = (x0: number, y0: number, x1: number, y1: number, h = 9): Shape => f(poly(x0, y0, x1, y1, x1, y1 + h, x0, y0 + h), PLANK, { ink: 2.2 });
const star = (x: number, y: number, r: number, color: string): Shape => f(poly(x, y - r, x + r * 0.26, y - r * 0.26, x + r, y, x + r * 0.26, y + r * 0.26, x, y + r, x - r * 0.26, y + r * 0.26, x - r, y, x - r * 0.26, y - r * 0.26), color, { ink: 1.6 });

const beacon = (lit: boolean): Sprite => ({
  w: 104, h: 150,
  shapes: [
    f(poly(20, 132, 84, 132, 92, 146, 12, 146), SLATE), f(poly(32, 104, 72, 104, 78, 133, 26, 133), SLATE), s(line(30, 119, 74, 119), 2),
    ...(lit ? both((d) => [f(poly(52 + d * 26, 50, 52 + d * 48, 32, 52 + d * 48, 84, 52 + d * 26, 72), "#ffe98a", { ink: 0, tint: 0.55, gap: 4 })]) : []),
    f(p("M24 104 C12 78 14 42 34 26 L70 26 C90 42 92 78 80 104 Z"), lit ? "#ffe07a" : "#b9cfd8", { gap: 3 }),
    ...[44, 58, 72, 86].map((y) => s(p(`M20 ${y} Q52 ${y + 9} 84 ${y}`), 2)), s(line(52, 28, 52, 104), 2),
    ...(lit ? [f(el(52, 66, 13, 16), K.fire), f(el(52, 68, 6, 9), K.snow, { ink: 0, tint: 0.95 })] : [f(el(52, 66, 12, 15), K.black, { tint: 0.7 })]),
    // A rachadura que dá nome à torre.
    f(poly(66, 28, 84, 40, 72, 54, 78, 66, 62, 56, 68, 44), K.black, { tint: 0.88 }),
    f(poly(28, 18, 76, 18, 72, 28, 32, 28), K.gold), f(p("M36 18 Q52 -2 68 18 Z"), K.gold), dot(52, 6, 3),
  ],
});
const bonfire = (lit: boolean): Sprite => ({
  w: 96, h: 150,
  shapes: [
    pole(28, 146, 42, 74), pole(68, 146, 54, 74), pole(48, 148, 48, 78), ...rope(line(33, 112, 63, 112)),
    f(p("M16 66 L80 66 L70 90 Q48 98 26 90 Z"), K.black, { gap: 2.6 }), ...[30, 42, 54, 66].map((x) => s(line(x, 68, x, 90), 2)), s(line(14, 66, 82, 66), 4),
    ...(lit ? [flame(48, 66, 58), flame(34, 66, 30), flame(63, 66, 34), flame(48, 65, 30, K.gold)] : [f(p("M24 66 Q48 46 72 66 Z"), K.stone), s(p("M46 50 C38 40 54 34 46 22"), 1.9, K.stone)]),
  ],
});
const rod = (lit: boolean): Sprite => ({
  w: 92, h: 176,
  shapes: [
    f(poly(22, 156, 70, 156, 78, 172, 14, 172), SLATE), f(poly(30, 140, 62, 140, 68, 157, 24, 157), SLATE),
    pole(46, 142, 46, 34, 4, "#c9814a"), ...[120, 104, 88].map((y) => f(el(46, y, 11, 4.5), "#c9814a", { ink: 2 })),
    f(el(46, 60, 14), lit ? GLOW : K.steel), s(el(46, 60, 7), 1.8), f(poly(41, 36, 46, 4, 51, 36), K.gold),
    ...(lit ? [...[bolt(62, 20, 1), bolt(16, 30, 0.9)], s(p("M30 62 L20 70 L24 80 L12 90"), 3, GLOW), s(p("M62 58 L74 64 L70 76 L82 84"), 3, GLOW)] : []),
  ],
});

export const COAST_ART: Record<string, () => Sprite> = {
  andaime: () => ({
    w: 130, h: 178,
    shapes: [
      pole(30, 170, 30, 14, 3.6), pole(106, 170, 106, 14, 3.6), s(line(32, 164, 104, 104), 4, K.wood), s(line(32, 164, 104, 104), 1.4), s(line(104, 88, 32, 32), 4, K.wood), s(line(104, 88, 32, 32), 1.4),
      plank(8, 24, 122, 22), plank(8, 90, 122, 92), pole(18, 174, 18, 8, 4.4), pole(116, 174, 116, 8, 4.4),
      ...each([[18, 28], [116, 26], [18, 96], [116, 97]], (x, y) => [s(line(x - 7, y - 5, x + 7, y + 6), 3.2, ROPE), s(line(x + 7, y - 5, x - 7, y + 6), 3.2, ROPE)]),
      // Balde e pano esquecidos no andar de cima.
      f(poly(66, 4, 86, 4, 82, 22, 70, 22), K.steel), s(p("M66 4 Q76 -8 86 4"), 2), f(p("M36 24 C44 20 56 24 60 23 L56 48 Q48 40 40 50 Z"), K.cloth),
    ],
  }),
  guincho: () => ({
    w: 140, h: 176,
    shapes: [
      pole(22, 168, 60, 20, 5), pole(96, 168, 60, 20, 5), pole(54, 30, 126, 8, 5), plank(8, 162, 112, 162, 10),
      f(el(120, 14, 11), K.steel), dot(120, 14, 3), ...rope(line(128, 16, 128, 92), 2.6), ...rope(line(112, 18, 58, 118), 2.6),
      f(tube(line(36, 122, 82, 122), 13, 13), K.wood), ...[46, 54, 62, 70].map((x) => s(line(x, 110, x, 134), 3, ROPE)), s(line(84, 122, 98, 122, 98, 106), 4), dot(98, 104, 4, K.dark),
      s(line(128, 92, 112, 106), 2), s(line(128, 92, 138, 106), 2), f(poly(106, 106, 140, 106, 140, 134, 106, 134), PLANK), s(line(106, 106, 140, 134), 2), s(line(140, 106, 106, 134), 2),
    ],
  }),
  escadamao: () => ({ w: 70, h: 168, shapes: [pole(16, 164, 24, 6, 4), pole(56, 164, 48, 6, 4), ...[24, 48, 72, 96, 120, 144].map((y) => plank(20 - y * 0.05, y, 51 + y * 0.05, y - 1, 7)), ...each([[22, 48], [50, 47]], (x, y) => s(line(x - 5, y - 2, x + 5, y + 8), 3, ROPE))] }),
  toras: () => ({
    w: 156, h: 104,
    shapes: [[30, 84], [76, 86], [122, 84], [53, 52], [99, 52], [76, 21]].flatMap(([x, y], i) => [
      f(el(x!, y!, 20, 18), i % 2 ? "#a5723b" : K.wood, { gap: 2.8 }), f(el(x!, y!, 14, 12), "#e2bd84", { ink: 1.9 }), s(el(x! + 1, y!, 8, 7), 1.5), dot(x! + 1, y!, 2),
    ]).concat([s(line(10, 96, 4, 70), 5, K.dark), s(line(144, 96, 151, 70), 5, K.dark)]),
  }),
  estacas: () => ({
    w: 150, h: 96,
    shapes: [
      f(p("M6 88 Q40 72 76 82 Q116 70 146 88 Q110 98 74 94 Q36 98 6 88 Z"), "#a98a55"),
      ...[[20, 84, 44, 16], [46, 86, 62, 10], [72, 86, 86, 18], [98, 84, 108, 8], [124, 84, 136, 20]].flatMap(([a, b, c, d]) => [f(poly(a! - 7, b!, a! + 7, b!, c! + 5, d! + 16, c! + 3, d!, c! - 5, d! + 15), PLANK, { ink: 2.3 }), s(line(a! + 2, b! - 12, c!, d! + 22), 1.5)]),
      ...rope(line(18, 58, 130, 56)),
    ],
  }),
  monteentulho: () => ({
    w: 158, h: 100,
    shapes: [
      pole(104, 84, 142, 12, 5, "#9a6b3e"), f(poly(8, 92, 22, 58, 50, 64, 62, 94), SLATE), f(poly(96, 94, 106, 60, 136, 62, 152, 94), K.stone), f(poly(40, 70, 58, 30, 92, 24, 112, 58, 100, 92, 48, 92), "#aaa79f", { gap: 3.2 }),
      s(line(58, 32, 74, 58, 66, 90), 2), s(line(74, 58, 110, 60), 2), f(poly(20, 96, 34, 76, 58, 80, 62, 97), CLAY), f(poly(78, 97, 88, 78, 108, 84, 110, 97), "#cfcbc2"), f(poly(60, 30, 50, 10, 74, 8, 82, 26), CLAY), s(line(56, 20, 78, 17), 1.8),
    ],
  }),
  torresino: () => ({
    w: 124, h: 206,
    shapes: [
      pole(16, 200, 30, 58, 5.5), pole(108, 200, 94, 58, 5.5), s(line(20, 176, 102, 112), 4.4, K.wood), s(line(104, 176, 22, 112), 4.4, K.wood), plank(16, 112, 108, 112, 9),
      f(poly(62, 4, 118, 60, 6, 60), CLAY, { gap: 3 }), s(line(34, 38, 90, 38), 2), s(line(22, 50, 102, 50), 2), s(line(62, 60, 62, 72), 4),
      f(p("M44 104 C50 96 46 72 62 70 C78 72 74 96 80 104 Z"), K.gold, { gap: 2.6 }), s(p("M42 104 Q62 110 82 104"), 4), dot(62, 110, 4, K.dark), s(p("M52 96 C56 88 54 80 58 76"), 2, K.snow), ...rope(line(64, 112, 66, 168), 2.6), f(el(66, 172, 5), ROPE, { ink: 1.8 }),
    ],
  }),
  banca: () => ({
    w: 158, h: 138,
    shapes: [
      pole(18, 132, 18, 34), pole(140, 132, 140, 34), f(poly(10, 82, 148, 82, 144, 130, 14, 130), PLANK, { gap: 3 }), s(line(12, 98, 146, 98), 2), s(line(13, 114, 145, 114), 2),
      // Peixe, pão e maçã à mostra.
      f(p("M24 76 C32 64 50 64 58 76 L68 68 L68 84 L58 78 C50 88 32 88 24 76 Z"), K.steel), dot(33, 74, 2), f(el(88, 76, 14, 8), "#d9a25a"), s(line(82, 72, 86, 80), 1.7), s(line(90, 71, 94, 79), 1.7), ...each([[112, 77], [124, 77], [118, 68]], (x, y) => f(el(x, y, 7), K.red, { ink: 2 })),
      ...[0, 1, 2, 3, 4].map((i) => f(p(`M${20 + i * 24} 8 L${44 + i * 24} 8 L${36 + i * 29} 40 Q${22 + i * 29} 54 ${7 + i * 29} 40 Z`), i % 2 ? K.snow : "#2f7ab8", { gap: 2.6 })),
    ],
  }),
  barcaca: () => ({
    w: 186, h: 98,
    shapes: [
      pole(150, 62, 178, 2, 3), f(p("M6 44 L180 44 L160 88 Q92 98 26 88 Z"), K.wood, { gap: 3.2 }), s(p("M14 60 Q92 68 173 60"), 2.2), s(p("M20 75 Q92 84 166 75"), 2.2), f(poly(2, 34, 184, 34, 181, 47, 6, 47), PLANK),
      f(poly(28, 10, 58, 8, 60, 36, 28, 36), PLANK), s(line(28, 10, 60, 36), 2), f(el(84, 22, 17, 14), K.cloth), s(line(78, 9, 90, 9), 3.4, ROPE), f(poly(106, 12, 132, 12, 134, 36, 104, 36), K.dark), s(line(105, 20, 133, 20), 2.4, K.steel), s(p("M0 90 Q22 82 44 92 Q70 100 96 91 Q128 84 184 93"), 2.6, SEA),
    ],
  }),
  treno: () => ({
    w: 168, h: 104,
    shapes: [
      s(p("M10 94 L140 94 Q162 94 160 70"), 7, K.dark), s(p("M10 94 L140 94 Q162 94 160 70"), 2), ...[34, 76, 118].map((x) => pole(x, 92, x, 70, 3.4)), plank(8, 62, 148, 62, 11),
      f(poly(20, 28, 56, 26, 58, 62, 20, 62), PLANK), s(line(20, 28, 58, 62), 2), s(line(56, 26, 20, 62), 2), f(p("M62 62 C58 40 66 30 80 30 C96 30 102 44 98 62 Z"), K.cloth), s(line(72, 33, 88, 33), 3.4, ROPE), f(p("M104 62 L104 42 Q120 30 136 42 L136 62 Z"), K.moss), ...rope(p("M14 62 C40 14 110 12 142 62"), 2.8), ...rope(p("M158 72 Q170 56 166 40"), 2.8),
    ],
  }),
  gaiolamadeira: () => ({ w: 116, h: 134, shapes: [f(poly(8, 118, 108, 118, 112, 130, 4, 130), PLANK), f(poly(20, 24, 96, 24, 96, 118, 20, 118), K.black, { tint: 0.35, ink: 0 }), s(p("M60 116 C48 106 50 92 60 90 C72 92 70 106 78 116"), 2.4, K.bone), ...[14, 34, 54, 74, 94].map((x, i) => pole(x + 4, 120, x + 4 + (i % 2), 18, 4.2)), pole(6, 20, 110, 18, 5), pole(8, 70, 108, 71, 3.6), ...each([[18, 20], [98, 19], [18, 71], [98, 71]], (x, y) => [s(line(x - 7, y - 6, x + 7, y + 6), 3, ROPE), s(line(x + 7, y - 6, x - 7, y + 6), 3, ROPE)])] }),
  beliche: () => ({
    w: 150, h: 138,
    shapes: [
      ...[62, 116].flatMap((y) => [f(poly(14, y - 16, 138, y - 16, 138, y, 14, y), K.cloth), f(poly(58, y - 18, 138, y - 18, 138, y + 1, 54, y + 1), y < 100 ? "#a8432f" : "#3f6fb0", { gap: 2.8 }), f(p(`M18 ${y - 16} C18 ${y - 29} 46 ${y - 29} 48 ${y - 16} Z`), K.snow), plank(10, y, 142, y, 9)]),
      pole(12, 134, 12, 14, 5), pole(140, 134, 140, 14, 5), ...[80, 96].map((y) => s(line(108, y, 130, y), 4, K.wood)), f(el(12, 12, 6), K.wood), f(el(140, 12, 6), K.wood),
    ],
  }),
  escrivaninha: () => ({
    w: 146, h: 124,
    shapes: [
      f(poly(14, 62, 42, 62, 42, 118, 14, 118), K.wood), f(poly(104, 62, 132, 62, 132, 118, 104, 118), K.wood), ...[80, 98].flatMap((y) => [s(line(14, y, 42, y), 2), s(line(104, y, 132, y), 2), dot(28, y - 8, 2.4, K.gold), dot(118, y - 8, 2.4, K.gold)]), f(poly(4, 50, 142, 50, 138, 63, 8, 63), PLANK),
      f(poly(38, 40, 82, 34, 90, 50, 44, 52), K.bone), ...[40, 44].map((y) => s(line(50, y + 1, 80, y - 3), 1.5)), f(poly(100, 34, 118, 34, 121, 50, 97, 50), K.black), f(p("M110 36 C108 14 122 4 134 2 C132 16 124 30 112 36 Z"), K.snow), s(line(110, 36, 128, 10), 1.6), f(poly(12, 38, 32, 36, 32, 50, 12, 50), "#7a4fd0"), f(poly(14, 28, 30, 28, 30, 38, 14, 38), K.red),
    ],
  }),
  caixarunica: () => ({
    w: 104, h: 94,
    shapes: [
      f(poly(8, 40, 74, 40, 74, 90, 8, 90), "#566079", { gap: 2.8 }), f(poly(74, 40, 98, 26, 98, 74, 74, 90), "#3f475c", { gap: 2.8 }), f(poly(8, 40, 32, 24, 98, 26, 74, 40), SLATE),
      s(p("M28 52 L28 78 M28 52"), 3.4, GLOW), s(line(28, 52, 28, 78), 3.4, GLOW), s(line(28, 58, 40, 52), 3.4, GLOW), s(line(28, 68, 40, 62), 3.4, GLOW), s(line(52, 52, 62, 64, 52, 78), 3.4, GLOW), s(line(86, 46, 86, 66), 3, GLOW), ...each([[40, 14, 7], [64, 8, 5], [82, 14, 4]], (x, y, r) => star(x, y, r, GLOW)),
    ],
  }),
  estatuaquebrada: () => ({
    w: 128, h: 140,
    shapes: [
      f(poly(18, 122, 84, 122, 90, 136, 12, 136), SLATE), f(poly(26, 108, 76, 108, 80, 123, 22, 123), K.stone), f(p("M34 108 C30 84 36 66 40 54 L48 60 L54 46 L62 58 L68 52 C70 70 72 88 70 108 Z"), K.stone, { gap: 3 }), s(p("M44 64 Q40 86 44 106"), 2), s(p("M60 64 Q64 86 60 106"), 2),
      ...move([f(el(0, 0, 17, 16), K.stone), ...eyes(0, 1, 13, 2), s(line(-5, 9, 6, 9), 2), s(line(-14, -8, 4, -14, 13, -6), 2)], 104, 118), f(tube(line(8, 130, 28, 104), 5, 4), K.stone), ...each([[46, 50], [60, 88]], (x, y) => f(el(x, y, 8, 5), K.moss, { ink: 1.8 })),
    ],
  }),
  estatuatormenta: () => ({
    w: 150, h: 226,
    shapes: [
      f(poly(22, 202, 128, 202, 138, 222, 12, 222), SLATE), f(poly(34, 184, 116, 184, 122, 203, 28, 203), K.stone),
      f(p("M44 184 C40 150 46 118 52 96 L98 96 C104 118 110 150 106 184 Z"), SLATE, { gap: 3.4 }), ...[58, 75, 92].map((x) => s(p(`M${x} 104 Q${x + (x - 75) * 0.3} 142 ${x + (x - 75) * 0.5} 182`), 2)), f(tube(p("M52 100 C32 96 24 72 28 46"), 9, 7), SLATE), f(tube(p("M98 100 C120 104 124 124 112 136"), 9, 8), SLATE),
      f(p("M50 104 Q75 118 100 104 L96 90 L54 90 Z"), K.stone), f(el(75, 62, 24, 25), SLATE), f(p("M52 66 C50 96 62 108 75 116 C88 108 100 96 98 66 C90 78 60 78 52 66 Z"), K.stone), dot(66, 58, 4, GLOW), dot(84, 58, 4, GLOW), s(line(57, 50, 70, 54), 3.4), s(line(93, 50, 80, 54), 3.4), f(p("M48 54 C44 30 60 24 58 12 C70 20 72 26 78 10 C84 24 96 22 94 10 C106 26 106 42 102 54 C92 40 58 40 48 54 Z"), K.stone),
      // O raio que ele segura desde sempre.
      f(poly(26, 2, 44, 2, 32, 30, 46, 30, 18, 78, 26, 42, 12, 42), K.gold, { gap: 2.4 }),
    ],
  }),
  tridente: () => ({
    w: 84, h: 152,
    shapes: [f(p("M8 144 C12 124 34 122 42 130 C52 120 74 126 78 144 Q42 152 8 144 Z"), "#cdb98a"), pole(44, 136, 38, 54, 3.4, K.steel), s(p("M14 12 C12 42 24 54 38 54 C54 54 64 40 60 10"), 6.4, K.steel), s(p("M14 12 C12 42 24 54 38 54 C54 54 64 40 60 10"), 2), s(line(38, 56, 37, 10), 6, K.steel), ...each([[14, 16], [37, 12], [60, 14]], (x, y) => f(poly(x - 7, y, x, y - 14, x + 7, y), K.steel, { ink: 2 })), ...rope(p("M30 70 Q46 76 46 64"), 3), f(p("M42 72 C60 76 58 94 70 98 C56 104 46 92 42 72 Z"), "#2f7a4a")],
  }),
  pararaios: () => rod(true),
  pararaiosApagada: () => rod(false),
  lentefarol: () => beacon(true),
  lentefarolApagada: () => beacon(false),
  fogareu: () => bonfire(true),
  fogareuApagada: () => bonfire(false),
  fioalarme: () => ({ w: 150, h: 62, shapes: [pole(10, 58, 14, 8, 3.6), pole(140, 58, 136, 8, 3.6), s(p("M14 18 Q75 32 136 18"), 2), ...[36, 60, 90, 114].flatMap((x, i) => [s(line(x, 24, x, 31), 1.6), f(p(`M${x - 7} ${44 + (i % 2) * 2} C${x - 6} 34 ${x - 3} 31 ${x} 31 C${x + 3} 31 ${x + 6} 34 ${x + 7} ${44 + (i % 2) * 2} Z`), K.gold, { ink: 1.9 }), dot(x, 48 + (i % 2) * 2, 2)])] }),
  portalagua: () => ({
    w: 150, h: 182,
    shapes: [
      ...boulder(22, 164, 18), ...boulder(126, 166, 18), f(p("M14 168 C-2 90 30 10 75 10 C120 10 152 90 136 168 Z"), SLATE, { gap: 3.4 }), f(p("M34 168 C22 96 46 34 75 34 C104 34 128 96 116 168 Z"), SEA, { gap: 3 }),
      ...[[75, 106, 30, 44], [75, 106, 19, 29], [75, 106, 9, 14]].map(([x, y, a, b], i) => s(el(x!, y!, a!, b!, i, i + 5), 3, i % 2 ? GLOW : K.snow)), ...each([[24, 92], [38, 42], [75, 21], [112, 42], [126, 92]], (x, y) => star(x, y, 8, GLOW)), s(p("M30 170 Q52 160 75 170 Q98 178 120 168"), 3, K.snow),
    ],
  }),
  ninho: () => ({
    w: 136, h: 84,
    shapes: [
      f(p("M6 62 C10 40 126 40 130 62 C126 84 12 86 6 62 Z"), K.dark, { gap: 2.6 }), ...[[10, 66, 60, 50], [30, 78, 92, 56], [126, 66, 78, 52], [70, 80, 116, 56]].map(([a, b, c, d]) => s(line(a!, b!, c!, d!), 2.4, PLANK)), ...each([[50, 52, 0], [68, 50, 0], [86, 53, 0]], (x, y) => f(el(x, y, 9, 11), K.bone)),
      f(tube(p("M24 62 C34 40 46 62 40 44 C36 34 30 30 34 16"), 6, 4.4), K.leaf), f(el(36, 13, 8, 6), K.leaf), dot(33, 12, 1.8), dot(39, 12, 1.8), s(line(36, 18, 36, 25), 1.8, K.red), f(tube(p("M112 62 C96 44 112 38 104 24"), 6, 4.4), K.moss), f(el(103, 20, 8, 6), K.moss), dot(100, 19, 1.8), dot(106, 19, 1.8), s(line(103, 25, 103, 32), 1.8, K.red),
    ],
  }),
  totemosso: () => ({ w: 104, h: 172, shapes: [f(p("M20 166 C26 150 78 150 84 166 Z"), "#7c6a4b"), pole(52, 164, 52, 30, 5), pole(18, 82, 86, 78, 4), ...skull(52, 32, 1.05), ...skull(52, 82, 0.72), ...both((d) => [s(line(52 + d * 34, 82, 52 + d * 34, 98), 2), f(poly(52 + d * 34 - 6, 98, 52 + d * 34 + 6, 98, 52 + d * 34, 118), K.red, { ink: 1.8 }), s(p(`M${52 + d * 18} 18 C${52 + d * 30} 8 ${52 + d * 34} -2 ${52 + d * 30} -12`), 5.4, K.bone), s(p(`M${52 + d * 18} 18 C${52 + d * 30} 8 ${52 + d * 34} -2 ${52 + d * 30} -12`), 1.6)]), ...rope(line(42, 118, 62, 124), 3), ...rope(line(42, 126, 62, 132), 3)] }),
};
