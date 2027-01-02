/** Casa assombrada: a mobília de uma família rica, o que ficou no sótão e o que há embaixo do porão. */
import { folk } from "./folk";
import { ellipse as el, line, poly } from "./ink";
import { K, dot, f, mirror, move, p, s, type Shape, type Sprite } from "./shapes";

const MAHOGANY = "#7a3b2a";
const SHEET = "#dfe3ea";
const BRASS = "#c9a04a";
const IRON = "#565c70";
const WINE = "#7d2233";
const BLOOD = "#8e1f2a";

/** Argola de corrente, uma embaixo da outra. */
const chain = (x: number, y: number, n: number): Shape[] => Array.from({ length: n }, (_, i) => s(el(x, y + i * 9, i % 2 ? 2 : 4, 5.4), 2.2, IRON));

const skull = (x: number, y: number, k = 1): Shape[] => [
  f(p(`M${x - 9 * k} ${y} C${x - 11 * k} ${y - 16 * k} ${x + 11 * k} ${y - 16 * k} ${x + 9 * k} ${y} C${x + 8 * k} ${y + 4 * k} ${x + 5 * k} ${y + 5 * k} ${x + 5 * k} ${y + 9 * k} L${x - 5 * k} ${y + 9 * k} C${x - 5 * k} ${y + 5 * k} ${x - 8 * k} ${y + 4 * k} ${x - 9 * k} ${y} Z`), K.bone, { ink: 1.8 }),
  dot(x - 4 * k, y - 1 * k, 2.2 * k),
  dot(x + 4 * k, y - 1 * k, 2.2 * k),
];

/** Trapézio deitado: `a` é meia largura em cima, `b` embaixo. */
const tread = (cx: number, y0: number, a: number, y1: number, b: number) => poly(cx - a, y0, cx + a, y0, cx + b, y1, cx - b, y1);
const newel = (x: number, y: number, h: number, k = 1): Shape[] => [f(poly(x - 5 * k, y - h, x + 5 * k, y - h, x + 5 * k, y, x - 5 * k, y), K.wood, { ink: 2.2 }), f(el(x, y - h - 5 * k, 6.5 * k), BRASS, { ink: 2 })];
const CARPET = "#c8323f";

/** Lance que sobe para longe de quem olha: cada degrau é mais alto e mais estreito, e o último entra no vão do andar de cima. */
function stairsUp(): Sprite {
  const cx = 88;
  // Do chão ao alto: y da frente do degrau e meia largura.
  const at = Array.from({ length: 9 }, (_, i) => ({ y: 176 - i * 15 + i * i * 0.35, half: 66 - i * 4.2 }));
  const steps = at.slice(0, 8).flatMap(({ y, half }, i): Shape[] => {
    const up = at[i + 1]!;
    const rise = y - 10 + i * 0.35;
    return [
      // Espelho na sombra, piso claro, e a passadeira por cima dos dois.
      f(tread(cx, rise, half, y, half), K.dark, { ink: 2, gap: 3 }),
      f(tread(cx, up.y, up.half, rise, half), "#d9a566", { ink: 2.2, gap: 3.4 }),
      f(tread(cx, rise, half * 0.46, y, half * 0.46), "#8c1f2c", { ink: 1.4, gap: 2.6 }),
      f(tread(cx, up.y, up.half * 0.46, rise, half * 0.46), CARPET, { ink: 1.4, gap: 2.8 }),
    ];
  });
  const [low, top] = [at[0]!, at[8]!];
  const rail = [-1, 1].flatMap((d): Shape[] => [
    ...[1, 2, 3, 4, 5, 6, 7].map((i) => s(line(cx + d * (at[i]!.half + 1), at[i]!.y - 2, cx + d * (at[i]!.half + 1), at[i]!.y - 36 + i), 2.6, K.dark)),
    s(line(cx + d * (low.half + 2), low.y - 44, cx + d * (top.half + 2), top.y - 28), 6, K.dark),
    s(line(cx + d * (low.half + 2), low.y - 45, cx + d * (top.half + 2), top.y - 29), 2.4, K.wood),
    ...newel(cx + d * (low.half + 3), low.y + 2, 48),
  ]);
  return {
    w: 176, h: 180,
    shapes: [
      // O vão escuro lá em cima, com a moldura.
      f(p(`M${cx - 46} ${top.y + 6} L${cx - 46} 34 Q${cx} -14 ${cx + 46} 34 L${cx + 46} ${top.y + 6} Z`), K.wood, { ink: 2.6, gap: 3 }),
      f(p(`M${cx - 36} ${top.y + 4} L${cx - 36} 38 Q${cx} -2 ${cx + 36} 38 L${cx + 36} ${top.y + 4} Z`), "#232a45", { ink: 2, gap: 2, tint: 0.95 }),
      ...steps,
      ...rail,
    ],
  };
}

/** Abertura no piso vista de cima: os degraus descem para longe e escurecem até sumir; guarda-corpo dos três lados. */
function stairsDown(): Sprite {
  const cx = 88;
  const at = Array.from({ length: 7 }, (_, i) => ({ y: 126 - i * 12 + i * i * 0.5, half: 58 - i * 4.4 }));
  const wood = ["#d9a566", "#bd8a50", "#99693c", "#714b2d", "#4b3429", "#2f2732"];
  const wool = [CARPET, "#aa2835", "#861f2b", "#611a26", "#3f1722", "#29151f"];
  const steps = wood.flatMap((color, i): Shape[] => {
    const [near, far] = [at[i]!, at[i + 1]!];
    return [
      f(tread(cx, far.y, far.half, near.y, near.half), color, { ink: 2.2, gap: 3, tint: 0.95 }),
      f(tread(cx, far.y, far.half * 0.46, near.y, near.half * 0.46), wool[i]!, { ink: 1.3, gap: 2.8, tint: 0.95 }),
    ];
  });
  const [L, R, back, front] = [cx - 72, cx + 72, 44, 126];
  const posts = (x0: number, y0: number, x1: number, y1: number, n: number): Shape[] => Array.from({ length: n }, (_, i) => ((i + 1) / (n + 1))).map((k) => s(line(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - 30), 2.4, K.dark));
  const bar = (x0: number, y0: number, x1: number, y1: number): Shape[] => [s(line(x0, y0 - 31, x1, y1 - 31), 6, K.dark), s(line(x0, y0 - 32, x1, y1 - 32), 2.2, K.wood)];
  return {
    w: 176, h: 138,
    shapes: [
      // A borda do piso e o fundo do vão.
      f(tread(cx, back, 62, front + 6, 76), K.wood, { ink: 2.6, gap: 3.2 }),
      f(tread(cx, back + 5, 53, front, 64), "#1d2138", { ink: 2.2, gap: 2, tint: 1 }),
      ...steps,
      ...posts(L + 12, back, R - 12, back, 7), ...bar(L + 12, back, R - 12, back),
      ...posts(L + 12, back, L, front, 4), ...bar(L + 12, back, L, front),
      ...posts(R - 12, back, R, front, 4), ...bar(R - 12, back, R, front),
      ...newel(L + 12, back + 2, 34, 0.8), ...newel(R - 12, back + 2, 34, 0.8),
      ...newel(L, front + 8, 46), ...newel(R, front + 8, 46),
    ],
  };
}

export const HAUNTED_ART: Record<string, () => Sprite> = {
  cravo: () => ({
    w: 148, h: 112,
    shapes: [
      // Tampa erguida, com o forro dourado virado para a sala.
      f(p("M34 48 L126 40 C142 20 128 4 104 8 C82 12 70 26 40 22 Z"), MAHOGANY, { gap: 3.4 }),
      f(p("M42 44 L120 37 C132 22 122 12 104 15 C84 19 72 32 46 29 Z"), BRASS, { ink: 1.8 }),
      s(line(96, 14, 104, 50), 3, K.dark),
      // Caixa em asa, pernas torneadas e teclado.
      f(p("M12 52 L128 46 C142 52 140 66 130 70 L14 74 Z"), MAHOGANY, { gap: 3 }),
      ...[22, 72, 122].map((x) => f(poly(x - 4, 72, x + 4, 72, x + 2, 108, x - 2, 108), K.dark)),
      f(poly(10, 56, 58, 54, 58, 64, 10, 66), K.snow, { ink: 2 }),
      ...[16, 23, 30, 37, 44, 51].map((x) => s(line(x, 55.5, x, 61), 2.6)),
      f(poly(20, 50, 50, 48, 46, 34, 24, 36), K.bone, { ink: 1.8 }),
      s(line(28, 40, 43, 39), 1.3), s(line(27, 44, 45, 43), 1.3),
    ],
  }),
  berco: () => ({
    w: 104, h: 108,
    shapes: [
      // Véu que cai do dossel sobre o berço.
      f(p("M52 4 C34 22 22 52 16 84 L88 84 C82 52 70 22 52 4 Z"), "#c8d3e6", { gap: 3 }),
      s(p("M52 6 C46 34 38 62 32 84"), 1.6, K.stone), s(p("M52 6 C58 34 66 62 72 84"), 1.6, K.stone),
      f(el(52, 6, 5), BRASS, { ink: 1.8 }),
      f(poly(12, 62, 92, 62, 88, 92, 16, 92), MAHOGANY, { gap: 3 }),
      ...[24, 38, 52, 66, 80].map((x) => s(line(x, 64, x, 90), 2.2, K.dark)),
      s(line(10, 62, 94, 62), 4.4, K.dark),
      // Pés de balanço.
      s(p("M8 96 Q52 114 96 96"), 4.6, K.dark),
    ],
  }),
  casadeboneca: () => ({
    w: 96, h: 112,
    shapes: [
      f(poly(10, 98, 86, 98, 90, 108, 6, 108), K.wood),
      f(poly(16, 42, 80, 42, 80, 98, 16, 98), "#d9d3c4", { gap: 3.2 }),
      f(poly(8, 44, 32, 12, 64, 12, 88, 44), "#4d5368", { gap: 3 }),
      f(poly(38, 30, 48, 14, 58, 30, 58, 44, 38, 44), "#d9d3c4", { ink: 2 }),
      f(poly(68, 4, 76, 4, 76, 26, 68, 18), WINE, { ink: 2 }),
      // As quatro janelinhas, uma delas acesa.
      ...([[24, 50], [60, 50], [24, 72], [60, 72]] as const).map(([x, y], i) => f(poly(x, y, x + 12, y, x + 12, y + 14, x, y + 14), i === 1 ? K.gold : K.black, { ink: 1.7 })),
      f(p("M42 98 L42 82 Q48 74 54 82 L54 98 Z"), MAHOGANY, { ink: 2 }),
      f(el(48, 36, 4), K.gold, { ink: 1.4 }),
      s(line(16, 68, 80, 68), 2),
    ],
  }),
  baubrinquedos: () => ({
    w: 104, h: 92,
    shapes: [
      // Urso de pano e soldadinho escapando da tampa.
      f(el(36, 34, 13, 12), "#b98a56"), f(el(26, 24, 5), "#b98a56", { ink: 1.8 }), f(el(46, 24, 5), "#b98a56", { ink: 1.8 }),
      dot(32, 33, 1.9), dot(41, 33, 1.9), s(line(33, 40, 40, 40), 1.6),
      f(poly(66, 22, 76, 22, 76, 48, 66, 48), K.red), f(el(71, 16, 5), "#f4c9a4", { ink: 1.8 }), f(poly(66, 12, 76, 12, 75, 2, 67, 2), K.black, { ink: 1.8 }),
      f(poly(10, 44, 94, 44, 90, 86, 14, 86), "#5f7fb5", { gap: 3 }),
      f(poly(7, 40, 97, 40, 97, 50, 7, 50), K.wood),
      f(poly(48, 56, 51, 64, 59, 64, 53, 69, 55, 77, 48, 72, 41, 77, 43, 69, 37, 64, 45, 64), K.gold, { ink: 1.7 }),
      s(line(26, 54, 24, 84), 2, K.dark), s(line(78, 54, 80, 84), 2, K.dark),
    ],
  }),
  vassoura: () => ({
    w: 60, h: 128,
    shapes: [
      f(poly(27, 4, 33, 4, 34, 82, 26, 82), K.wood, { ink: 2.2 }),
      f(p("M22 80 L38 80 C42 94 50 110 52 122 L8 122 C10 110 18 94 22 80 Z"), "#d9b257", { gap: 2.4, angle: 1.5 }),
      s(line(20, 86, 40, 86), 3.4, K.red), s(line(19, 92, 41, 92), 2, K.red),
      ...[16, 24, 31, 38, 45].map((x) => s(line(30 + (x - 30) * 0.5, 96, x, 121), 1.5, K.dark)),
    ],
  }),
  banheira: () => ({
    w: 122, h: 84,
    shapes: [
      ...[24, 98].map((x) => f(p(`M${x - 8} 68 C${x - 10} 78 ${x - 4} 82 ${x} 80 C${x + 6} 82 ${x + 10} 76 ${x + 6} 68 Z`), BRASS, { ink: 2 })),
      f(p("M6 30 L116 30 C114 58 100 72 78 72 L40 72 C20 72 8 56 6 30 Z"), K.snow, { gap: 3.6 }),
      f(el(61, 30, 56, 11), K.snow),
      f(el(61, 31, 47, 7), "#7d93a8", { ink: 1.7 }),
      // Torneira de latão.
      s(p("M104 28 L104 10 Q104 4 96 5 L90 6"), 4.4, BRASS), s(line(97, 14, 111, 14), 3, BRASS),
      s(p("M26 50 Q32 62 46 64"), 2, K.stone),
    ],
  }),
  escadasobe: () => stairsUp(),
  escadadesce: () => stairsDown(),
  caracol: () => ({
    w: 104, h: 138,
    shapes: [
      // Degraus em leque em volta do eixo: descem pela esquerda e somem por trás.
      ...([[0, 122, 1], [1, 108, -1], [2, 94, 1], [3, 80, -1], [4, 66, 1], [5, 52, -1], [6, 38, 1]] as const).flatMap(([i, y, d]) => [
        f(p(`M52 ${y} L${52 + d * 42} ${y - 4} L${52 + d * 40} ${y + 8} L52 ${y + 9} Z`), i % 2 ? "#8c95a8" : K.stone, { gap: 2.8 }),
        s(line(52 + d * 40, y - 3, 52 + d * 40, y - 24), 2, IRON),
      ]),
      f(poly(47, 8, 57, 8, 58, 134, 46, 134), IRON, { gap: 2.6 }),
      f(el(52, 7, 7), BRASS, { ink: 2 }),
      s(p("M12 104 Q58 84 92 68 Q40 54 12 42 Q48 28 90 20"), 3, K.dark),
    ],
  }),
  montacargas: () => ({
    w: 84, h: 116,
    shapes: [
      f(poly(6, 6, 78, 6, 78, 112, 6, 112), MAHOGANY, { gap: 3 }),
      f(poly(16, 26, 68, 26, 68, 90, 16, 90), K.black, { tint: 0.9 }),
      s(line(30, 26, 30, 58), 2, K.cloth), s(line(54, 26, 54, 58), 2, K.cloth),
      f(poly(20, 58, 64, 58, 64, 86, 20, 86), K.wood),
      f(el(42, 68, 13, 3.6), K.snow, { ink: 1.7 }), f(p("M32 67 C32 58 52 58 52 67 Z"), K.steel, { ink: 1.8 }), dot(42, 58, 2.2, K.gold),
      // Sineta que chama a criada.
      f(p("M36 22 C36 12 48 12 48 22 Z"), BRASS, { ink: 1.8 }), dot(42, 23.5, 1.8),
      s(line(14, 100, 70, 100), 2.4, BRASS),
    ],
  }),
  loboempalhado: () => ({
    w: 132, h: 112,
    shapes: [
      f(poly(10, 98, 122, 98, 126, 108, 6, 108), MAHOGANY),
      f(p("M18 56 C6 50 4 36 10 28 C14 40 22 44 30 50 Z"), K.black),
      ...[[30, 98], [44, 98], [82, 98], [96, 98]].map(([x, y]) => f(poly(x! - 5, 64, x! + 6, 64, x! + 5, y!, x! - 4, y!), "#5e6478")),
      f(p("M20 54 C32 40 70 42 92 40 C104 44 104 66 92 72 C66 78 36 78 24 72 C16 68 16 60 20 54 Z"), "#5e6478", { gap: 2.8 }),
      // Cabeça em rosnado, com a costura do taxidermista.
      f(p("M84 48 C84 30 96 20 108 22 L126 36 L124 46 L108 50 C102 58 90 58 84 48 Z"), "#747b91"),
      f(poly(92, 26, 94, 8, 104, 22), "#5e6478"), f(poly(104, 23, 110, 8, 114, 26), "#5e6478"),
      dot(108, 32, 2.8, K.gold), dot(108, 32, 1.3), dot(125, 37, 2.6),
      f(poly(112, 46, 115, 52, 118, 45), K.bone, { ink: 1.3 }), f(poly(119, 45, 121, 50, 123, 44), K.bone, { ink: 1.3 }),
      s(line(40, 52, 76, 50), 1.6, K.dark), ...[44, 52, 60, 68].map((x) => s(line(x, 48, x + 1, 55), 1.5, K.dark)),
    ],
  }),
  moveiscobertos: () => ({
    w: 122, h: 112,
    shapes: [
      // Um lençol por cima de algo com encosto: as dobras escorrem até o chão.
      f(p("M14 104 C16 74 18 54 26 40 C28 16 44 6 58 10 C74 6 84 20 86 42 C102 46 110 74 110 104 Q98 98 88 106 Q74 98 62 106 Q48 98 38 106 Q26 98 14 104 Z"), SHEET, { gap: 4 }),
      s(p("M36 42 C32 62 30 82 32 100"), 1.8, K.stone), s(p("M56 14 C52 42 56 72 54 100"), 1.8, K.stone), s(p("M84 44 C78 64 84 84 82 102"), 1.8, K.stone),
      s(p("M28 42 Q56 52 86 44"), 2, K.stone),
      s(p("M98 60 C100 76 102 88 100 100"), 1.6, K.stone),
    ],
  }),
  escrivaninha: () => ({
    w: 122, h: 100,
    shapes: [
      f(poly(8, 42, 114, 42, 114, 52, 8, 52), MAHOGANY),
      f(poly(12, 52, 42, 52, 42, 92, 12, 92), MAHOGANY, { gap: 3 }), f(poly(80, 52, 110, 52, 110, 92, 80, 92), MAHOGANY, { gap: 3 }),
      ...[64, 78].flatMap((y) => [s(line(14, y, 40, y), 1.8, K.dark), s(line(82, y, 108, y), 1.8, K.dark), dot(27, y - 5, 2, K.gold), dot(95, y - 5, 2, K.gold)]),
      // Papéis, pena no tinteiro e uma vela pela metade.
      f(poly(44, 34, 74, 32, 78, 42, 42, 42), K.bone, { ink: 1.8 }), s(line(50, 37, 68, 36), 1.3),
      f(poly(88, 32, 98, 32, 100, 42, 86, 42), K.black, { ink: 1.8 }), s(p("M93 32 C96 20 104 12 112 8"), 2.6, K.snow), s(p("M93 32 C96 20 104 12 112 8"), 1.1),
      f(poly(20, 26, 28, 26, 28, 42, 20, 42), K.bone, { ink: 1.8 }), s(line(24, 26, 24, 20), 1.6),
    ],
  }),
  ossinhos: () => ({
    w: 112, h: 76,
    shapes: [
      // Um cachorrinho sentado, só osso, de coleira: o rabo ainda abana.
      f(p("M10 68 Q56 54 104 68 Q56 80 10 68 Z"), WINE, { gap: 3 }),
      s(p("M30 58 C16 54 12 42 18 32"), 3.4, K.bone), s(p("M8 36 Q4 30 8 24"), 1.7), s(p("M26 24 Q30 20 28 14"), 1.7),
      s(p("M30 58 C38 44 52 36 66 36"), 5, K.bone),
      ...[40, 48, 56].map((x, i) => s(p(`M${x} ${48 - i * 5} Q${x + 9} ${56 - i * 3} ${x + 5} ${64 - i * 3}`), 3, K.bone)),
      s(line(66, 38, 66, 68), 4, K.bone), s(line(74, 40, 76, 68), 4, K.bone), s(line(30, 58, 42, 68), 4.4, K.bone),
      f(p("M62 32 C58 14 82 8 88 20 L104 26 C106 34 98 38 88 36 C80 42 66 42 62 32 Z"), K.bone, { ink: 2 }),
      f(p("M64 20 C56 20 54 32 60 38 C66 34 68 26 64 20 Z"), K.bone, { ink: 1.8 }), dot(80, 24, 3), dot(102, 29, 2.4), s(line(90, 34, 102, 33), 1.5),
      f(poly(62, 38, 80, 42, 79, 48, 61, 44), K.red, { ink: 1.7 }), f(el(71, 51, 4), BRASS, { ink: 1.5 }),
    ],
  }),
  estatuabalanca: () => ({
    w: 128, h: 150,
    shapes: [
      f(poly(30, 130, 98, 130, 104, 146, 24, 146), K.stone, { gap: 3.4 }),
      // Uma figura de manto, sem rosto, com o braço estendido.
      f(p("M50 40 C36 70 34 104 36 132 L92 132 C94 104 92 70 78 40 Z"), "#a7adb8", { gap: 3 }),
      s(p("M52 62 Q46 96 48 130"), 1.9, K.stone), s(p("M64 66 Q64 98 64 130"), 1.9, K.stone), s(p("M76 62 Q82 96 80 130"), 1.9, K.stone),
      f(p("M44 40 C40 4 88 4 84 40 C80 52 48 52 44 40 Z"), "#a7adb8", { gap: 3 }), f(p("M51 38 C50 18 78 18 77 38 C72 46 56 46 51 38 Z"), K.black, { tint: 0.9 }),
      // A balança, torta: um prato sempre pesa mais.
      s(line(64, 62, 64, 50), 3, BRASS), s(line(14, 74, 114, 54), 4, BRASS), f(el(64, 64, 5), BRASS, { ink: 1.7 }),
      s(line(14, 74, 4, 100), 1.6, IRON), s(line(14, 74, 26, 100), 1.6, IRON), f(p("M2 100 L28 100 C26 110 4 110 2 100 Z"), BRASS, { ink: 2 }),
      s(line(114, 54, 103, 78), 1.6, IRON), s(line(114, 54, 125, 78), 1.6, IRON), f(p("M101 78 L127 78 C125 88 103 88 101 78 Z"), BRASS, { ink: 2 }),
    ],
  }),
  nicho: () => ({
    w: 84, h: 110,
    shapes: [
      f(poly(6, 8, 78, 8, 78, 106, 6, 106), K.stone, { gap: 3.6 }),
      f(p("M18 92 L18 44 C18 16 66 16 66 44 L66 92 Z"), K.black, { tint: 0.88 }),
      f(poly(14, 92, 70, 92, 74, 100, 10, 100), "#7c8494"),
      // O penhor: um vidro tampado, com luz dentro e a etiqueta pendurada.
      f(p("M30 90 L30 60 C30 54 36 52 36 48 L48 48 C48 52 54 54 54 60 L54 90 Z"), "#b9dfe0", { ink: 2, gap: 2.6 }), f(poly(35, 42, 49, 42, 49, 49, 35, 49), K.wood, { ink: 1.8 }),
      f(el(42, 74, 7, 9), "#f4e7a1", { ink: 1.3 }), dot(42, 74, 2.4, K.gold),
      s(line(49, 50, 60, 58), 1.4), f(poly(55, 58, 67, 60, 65, 76, 53, 74), K.snow, { ink: 1.6 }), s(line(57, 65, 63, 66), 1.3, K.red),
      s(line(6, 40, 16, 40), 1.8), s(line(68, 62, 78, 62), 1.8),
    ],
  }),
  altarsangue: () => ({
    w: 124, h: 92,
    shapes: [
      f(poly(22, 44, 102, 44, 106, 88, 18, 88), "#7c8494", { gap: 3.4 }),
      f(poly(6, 28, 118, 28, 118, 46, 6, 46), K.stone),
      // O que escorreu e nunca foi limpo.
      f(p("M30 28 Q62 22 94 28 L90 46 L86 62 L82 46 L66 46 L62 74 L57 46 L44 46 L40 58 L36 46 Z"), BLOOD, { ink: 1.5, gap: 2.4 }),
      s(el(62, 66, 11), 2, K.black), s(line(54, 58, 70, 74), 1.8), s(line(70, 58, 54, 74), 1.8),
      ...chain(12, 48, 3), ...chain(112, 48, 3),
    ],
  }),
  monturo: () => ({
    w: 138, h: 96,
    shapes: [
      // Refugo, raízes e ossos: dois pontos no escuro que podem ser só água.
      f(p("M6 90 C8 62 24 52 36 48 C42 24 66 12 84 24 C104 22 116 44 120 58 C132 64 134 80 132 90 Q70 98 6 90 Z"), "#55603f", { gap: 3 }),
      s(p("M22 84 C30 62 52 66 60 42"), 4, K.dark), s(p("M116 86 C104 68 92 70 84 46"), 4, K.dark), s(p("M52 88 C60 76 78 78 90 86"), 3.4, K.dark),
      f(poly(28, 66, 52, 58, 54, 63, 30, 72), K.bone, { ink: 1.7 }), f(el(28, 69, 4), K.bone, { ink: 1.5 }),
      ...skull(98, 66, 0.9),
      f(p("M62 30 C68 20 80 22 80 32 C74 38 66 38 62 30 Z"), K.moss, { ink: 1.6 }), f(p("M36 52 C40 42 50 44 50 52 Z"), K.moss, { ink: 1.6 }),
      dot(66, 54, 3, "#c6d36a"), dot(78, 54, 3, "#c6d36a"),
    ],
  }),
  levadica: () => ({
    w: 104, h: 128,
    shapes: [
      f(poly(4, 4, 100, 4, 100, 20, 4, 20), K.stone),
      ...[14, 33, 52, 71, 90].map((x) => f(poly(x - 4, 18, x + 4, 18, x + 4, 112, x, 124, x - 4, 112), IRON, { gap: 2.4, ink: 2 })),
      ...[38, 64, 90].map((y) => f(poly(6, y - 3.5, 98, y - 3.5, 98, y + 3.5, 6, y + 3.5), IRON, { ink: 1.9 })),
      ...[38, 64, 90].flatMap((y) => [14, 33, 52, 71, 90].map((x) => dot(x, y, 2, "#a7aec0"))),
    ],
  }),
  rodadeferro: () => ({
    w: 92, h: 104,
    shapes: [
      f(poly(34, 78, 58, 78, 62, 100, 30, 100), K.stone),
      s(el(46, 44, 34), 8, IRON), s(el(46, 44, 38), 2), s(el(46, 44, 30), 1.8),
      ...[0, 1, 2].map((i) => {
        const a = (i * Math.PI) / 3 + 0.3;
        return s(line(46 - Math.cos(a) * 42, 44 - Math.sin(a) * 42, 46 + Math.cos(a) * 42, 44 + Math.sin(a) * 42), 4.6, IRON);
      }),
      f(el(46, 44, 8), BRASS, { ink: 2 }),
    ],
  }),
  grilhoes: () => ({
    w: 92, h: 112,
    shapes: [
      f(poly(10, 6, 82, 6, 82, 20, 10, 20), K.stone),
      ...[24, 68].flatMap((x) => [dot(x, 13, 3.6, IRON), ...chain(x, 24, 7), s(el(x, 94, 11, 10), 5.4, IRON), s(line(x - 3, 103, x + 3, 103), 3)]),
      s(p("M40 108 Q46 100 54 108"), 2, BLOOD),
    ],
  }),
  lajecripta: () => ({
    w: 88, h: 126,
    shapes: [
      f(p("M8 122 L8 34 C8 4 80 4 80 34 L80 122 Z"), "#8b93a3", { gap: 3.6 }),
      s(p("M18 116 L18 38 C18 16 70 16 70 38 L70 116"), 2),
      // Uma chave gravada, e embaixo o lugar do nome.
      s(el(44, 34, 8), 3), s(line(44, 42, 44, 66), 3), s(line(44, 56, 53, 56), 3), s(line(44, 65, 53, 65), 3),
      s(line(28, 78, 60, 78), 2.2), s(line(32, 88, 56, 88), 2.2),
      s(p("M66 120 L58 106 L64 96"), 1.7, K.black),
    ],
  }),
  catre: () => ({
    w: 92, h: 104,
    shapes: [
      f(poly(14, 8, 78, 8, 82, 96, 10, 96), K.wood, { gap: 3 }),
      f(poly(19, 14, 73, 14, 76, 90, 16, 90), "#a99d80", { gap: 3.2 }),
      f(p("M26 18 L66 18 C70 26 68 34 64 36 L28 36 C23 32 23 24 26 18 Z"), K.cloth, { ink: 2 }),
      f(p("M18 50 Q46 42 74 52 L76 90 L16 90 Z"), "#6e7158", { gap: 3 }),
      s(p("M28 58 Q34 72 30 88"), 1.6), s(p("M58 56 Q54 70 60 88"), 1.6),
      ...[[12, 97], [80, 97]].map(([x, y]) => dot(x!, y!, 4, K.dark)),
    ],
  }),
  portaoferro: () => ({
    w: 132, h: 150,
    shapes: [
      // Dois pilares de pedra com estátuas sem cabeça, e as folhas de ferro no meio.
      ...[14, 118].flatMap((x) => [f(poly(x - 11, 48, x + 11, 48, x + 12, 146, x - 12, 146), K.stone, { gap: 3.4 }), f(poly(x - 13, 40, x + 13, 40, x + 13, 49, x - 13, 49), "#7c8494"), f(p(`M${x - 8} 40 C${x - 11} 24 ${x - 7} 14 ${x - 4} 12 L${x + 4} 13 C${x + 8} 16 ${x + 11} 26 ${x + 8} 40 Z`), "#a7adb8")]),
      ...[32, 43, 54, 78, 89, 100].map((x) => s(line(x, 40 + Math.abs(66 - x) * 0.5, x, 144), 3.6, IRON)),
      s(line(63, 34, 63, 145), 4.6, IRON), s(line(69, 34, 69, 145), 4.6, IRON),
      s(p("M26 62 Q46 36 64 32"), 4, IRON), s(p("M106 62 Q86 36 68 32"), 4, IRON),
      s(line(26, 92, 106, 92), 3.6, IRON), s(line(26, 136, 106, 136), 3.6, IRON),
      ...[32, 43, 54, 78, 89, 100].map((x) => f(poly(x - 3.5, 42 + Math.abs(66 - x) * 0.5, x, 30 + Math.abs(66 - x) * 0.5, x + 3.5, 42 + Math.abs(66 - x) * 0.5), IRON, { ink: 1.5 })),
    ],
  }),
  arvoremorta: () => ({
    w: 128, h: 156,
    shapes: [
      f(p("M48 152 C56 122 52 98 46 76 C36 62 22 58 10 40 C26 52 38 54 48 62 C48 42 38 28 42 8 C50 26 56 40 60 56 C66 40 78 28 84 10 C86 30 74 46 70 64 C84 58 100 58 118 42 C108 62 88 68 72 80 C70 104 72 128 82 152 Q64 146 48 152 Z"), "#5b5563", { gap: 2.8, angle: 1.4 }),
      s(p("M58 140 C62 118 58 100 56 82"), 1.8, K.black), s(line(26, 50, 22, 34), 2.6, "#5b5563"), s(line(98, 56, 108, 30), 2.6, "#5b5563"),
      // Corvo pousado, que não sai dali.
      f(p("M96 26 C98 16 110 14 114 20 L122 22 L114 25 C112 32 100 34 92 36 Z"), K.black, { ink: 1.8 }), dot(111, 20, 1.4, K.snow),
    ],
  }),
  foices: () => ({
    w: 112, h: 134,
    shapes: [
      f(poly(4, 8, 16, 8, 16, 130, 4, 130), MAHOGANY), f(poly(96, 8, 108, 8, 108, 130, 96, 130), MAHOGANY), f(poly(4, 4, 108, 4, 108, 16, 4, 16), MAHOGANY),
      // Lâminas que cruzam o vão sem parar.
      f(p("M16 30 C46 24 76 36 92 58 C70 44 42 40 16 42 Z"), K.steel), f(p("M96 58 C66 52 36 66 20 88 C42 74 70 70 96 70 Z"), K.steel), f(p("M16 96 C46 90 74 100 90 120 C68 108 42 106 16 108 Z"), K.steel),
      s(p("M30 22 Q66 20 90 40"), 1.5, K.stone), s(p("M84 48 Q46 46 24 70"), 1.5, K.stone), s(p("M30 88 Q64 86 88 104"), 1.5, K.stone),
    ],
  }),
  manequim: () => ({
    w: 72, h: 128,
    shapes: [
      s(line(36, 76, 36, 116), 4.4, K.dark), s(p("M14 122 Q36 108 58 122"), 4.4, K.dark),
      ...[1, -1].flatMap((d) => (d > 0 ? [s(p("M36 20 C52 22 60 30 56 46 C50 58 54 68 58 80"), 2)] : mirror([s(p("M36 20 C52 22 60 30 56 46 C50 58 54 68 58 80"), 2)], 36))),
      f(p("M30 22 L42 22 C54 24 62 32 56 48 C50 60 54 70 60 82 L12 82 C18 70 22 60 16 48 C10 32 18 24 30 22 Z"), K.cloth, { gap: 3 }),
      f(el(36, 16, 6, 8), K.wood, { ink: 2 }),
      s(line(36, 26, 36, 80), 1.6, K.dark), s(p("M18 52 Q36 60 54 52"), 1.6, K.dark),
      s(line(44, 40, 54, 34), 1.6, K.red), dot(54, 34, 2, K.red),
    ],
  }),
  // Como a porta comum, as versões abertas não estão em PROPS: é o mestre que abre.
  lajecriptaAberta: () => ({
    w: 126, h: 126,
    shapes: [
      // O buraco da cripta, e a laje encostada do lado.
      f(p("M8 122 L8 34 C8 4 80 4 80 34 L80 122 Z"), K.black, { tint: 0.92, gap: 2.4 }),
      s(p("M8 122 L8 34 C8 4 80 4 80 34 L80 122"), 4, K.stone),
      f(p("M70 122 L84 36 C90 12 122 20 120 46 L112 122 Z"), "#8b93a3", { gap: 3.6 }),
      s(el(102, 44, 6), 2.6), s(line(101, 50, 98, 70), 2.6), s(line(99, 62, 106, 63), 2.6), s(line(98, 69, 105, 70), 2.6),
      s(line(88, 88, 108, 90), 2), s(line(87, 98, 106, 100), 2),
    ],
  }),
  levadicaAberta: () => ({
    w: 104, h: 128,
    shapes: [
      f(poly(4, 20, 14, 20, 14, 124, 4, 124), K.stone), f(poly(90, 20, 100, 20, 100, 124, 90, 124), K.stone),
      f(poly(4, 4, 100, 4, 100, 20, 4, 20), K.stone),
      // Recolhida: só as pontas aparecem embaixo da verga.
      ...[22, 37, 52, 67, 82].map((x) => f(poly(x - 4, 18, x + 4, 18, x + 4, 32, x, 42, x - 4, 32), IRON, { ink: 2 })),
      f(poly(14, 21, 90, 21, 90, 28, 14, 28), IRON, { ink: 1.9 }),
    ],
  }),
  portaoferroAberta: () => ({
    w: 132, h: 150,
    shapes: [
      ...[14, 118].flatMap((x) => [f(poly(x - 11, 48, x + 11, 48, x + 12, 146, x - 12, 146), K.stone, { gap: 3.4 }), f(poly(x - 13, 40, x + 13, 40, x + 13, 49, x - 13, 49), "#7c8494"), f(el(x, 30, 10), "#a7adb8")]),
      // As folhas abertas para dentro, vistas quase de lado.
      ...[1, -1].flatMap((d) => {
        const leaf = [s(line(28, 52, 28, 144), 4, IRON), s(line(36, 46, 36, 138), 3.4, IRON), s(line(44, 42, 44, 131), 4, IRON), s(line(28, 56, 44, 46), 3.4, IRON), s(line(28, 96, 44, 88), 3.4, IRON), s(line(28, 138, 44, 126), 3.4, IRON)];
        return d > 0 ? leaf : mirror(leaf, 66);
      }),
    ],
  }),
};

/** O mesmo corpo de gente em tamanho de criança. */
const child = (sprite: Sprite): Sprite => ({ w: 92, h: 96, shapes: move(sprite.shapes, 1, 0, 0.75) });

type Kid = { skin: string; hair: string; cloth: string; trim: string; dark: string };
const ALIVE: Kid = { skin: "#f4d9c2", hair: "#4a2f26", cloth: "#5d6f9e", trim: K.snow, dark: K.dark };
/** Azulado e sem cor própria: o lápis quase não encosta. */
const GHOST: Kid = { skin: "#dfeaf4", hair: "#9db4cf", cloth: "#a9c3de", trim: "#f2f7fc", dark: "#8aa2c0" };

const girl = ({ skin, hair, cloth, trim, dark }: Kid): Sprite =>
  child(
    folk("humano", {
      skin, cloth, hair, robe: true, braids: true,
      extra: ({ hy, top, hem, foot, rx, ry }) => ({
        body: [
          // Capote remendado e um cachecol grande demais.
          f(poly(34, foot - 30, 48, foot - 32, 49, foot - 18, 35, foot - 16), trim, { ink: 1.7 }), s(line(50, top + 14, 50, foot - 6), 2, dark), dot(54, top + 24, 2.2, dark), dot(54, top + 38, 2.2, dark),
          s(line(34, hem - 18, 66, hem - 18), 2.6, dark),
        ],
        front: [
          f(p(`M30 ${hy + 17} Q50 ${hy + 31} 70 ${hy + 17} L70 ${hy + 27} Q50 ${hy + 40} 30 ${hy + 27} Z`), trim, { ink: 2 }), f(poly(58, hy + 30, 69, hy + 27, 73, hy + 54, 61, hy + 55), trim, { ink: 2 }),
          // A cautela na mão, com o carimbo.
          f(poly(rx - 6, ry - 20, rx + 12, ry - 17, rx + 9, ry + 8, rx - 9, ry + 5), "#f1e6c8", { ink: 1.8 }), s(line(rx - 3, ry - 12, rx + 8, ry - 10), 1.4, dark), f(el(rx + 1, ry - 1, 3.6), K.red, { ink: 1.2 }),
        ],
      }),
    }),
  );

const boy = ({ skin, hair, cloth, trim, dark }: Kid): Sprite =>
  child(
    folk("humano", {
      skin, cloth, hair, pants: dark,
      extra: ({ hy, top, hem, lx, ly }) => ({
        body: [f(poly(36, hem - 22, 48, hem - 22, 48, hem - 10, 36, hem - 10), trim, { ink: 1.7 }), s(line(50, top + 8, 50, hem - 4), 2, dark), dot(55, top + 18, 2, dark), dot(55, top + 30, 2, dark)],
        front: [
          // Um barquinho de papel, feito de anúncio de leilão.
          f(poly(lx - 12, ly - 4, lx + 22, ly - 4, lx + 14, ly + 10, lx - 4, ly + 10), K.snow, { ink: 2 }), f(poly(lx + 5, ly - 24, lx + 16, ly - 4, lx - 6, ly - 4), K.snow, { ink: 2 }), s(line(lx + 1, ly + 3, lx + 10, ly + 3), 1.3, K.red),
        ],
        // Boina caída para um lado.
        hat: [f(p(`M29 ${hy - 10} C26 ${hy - 32} 68 ${hy - 36} 76 ${hy - 14} C64 ${hy - 20} 44 ${hy - 18} 29 ${hy - 10} Z`), dark, { ink: 2 }), f(el(52, hy - 29, 3), trim, { ink: 1.5 })],
      }),
    }),
  );

/** Roupão preto em farrapos e pele de quem devia estar enterrado. */
const fallen = (lady: boolean): Sprite =>
  folk("humano", {
    skin: "#a9b59a", cloth: "#33303f", hair: lady ? "#3c3236" : "#6d6a70", robe: true, longHair: lady,
    extra: ({ hy, top, foot, lx, ly, rx, ry }) => ({
      back: [f(p(`M30 ${top} C10 ${top + 30} 14 ${foot - 20} 16 ${foot - 4} L28 ${foot - 14} L36 ${foot - 2} L48 ${foot - 12} L60 ${foot - 2} L72 ${foot - 14} L84 ${foot - 4} C86 ${foot - 20} 90 ${top + 30} 70 ${top} Z`), "#232130")],
      body: [
        f(p(`M42 ${top + 1} L50 ${top + 18} L58 ${top + 1} Z`), "#a9b59a", { ink: 1.8 }),
        // A chave da casa, no pescoço.
        f(el(50, top + 21, 5), BRASS, { ink: 1.8 }), s(line(50, top + 26, 50, top + 40), 3, BRASS), s(line(50, top + 34, 56, top + 34), 2.4, BRASS), s(line(50, top + 39, 56, top + 39), 2.4, BRASS),
        ...[30, 44, 58].map((x) => s(line(x, foot - 26, x + 5, foot - 10), 1.8, K.stone)),
      ],
      front: [
        // Garras, olheiras e a boca comprida demais.
        ...[[lx, ly], [rx, ry]].flatMap(([x, y]) => [-4, 0, 4].map((d) => s(line(x! + d, y! + 6, x! + d * 1.6, y! + 15), 2.2, K.bone))),
        s(p(`M36 ${hy + 7} Q42 ${hy + 11} 47 ${hy + 7}`), 1.8, "#5a5470"), s(p(`M53 ${hy + 7} Q58 ${hy + 11} 64 ${hy + 7}`), 1.8, "#5a5470"),
        f(p(`M40 ${hy + 10} Q50 ${hy + 21} 60 ${hy + 10} Q50 ${hy + 14} 40 ${hy + 10} Z`), BLOOD, { ink: 1.7 }),
        ...[44, 50, 56].map((x) => f(poly(x - 2, hy + 12, x + 2, hy + 12, x, hy + 17), K.bone, { ink: 1 })),
      ],
      hat: lady
        ? [f(p(`M36 ${hy - 17} C38 ${hy - 31} 62 ${hy - 31} 64 ${hy - 17} Q50 ${hy - 22} 36 ${hy - 17} Z`), "#3c3236"), dot(42, hy - 21, 2.2, BRASS), dot(50, hy - 23, 2.2, BRASS), dot(58, hy - 21, 2.2, BRASS)]
        : [f(p(`M40 ${hy + 21} Q50 ${hy + 36} 60 ${hy + 21} Q50 ${hy + 25} 40 ${hy + 21} Z`), "#6d6a70", { ink: 1.8 })],
    }),
  });

export const HAUNTED_PEOPLE: Record<string, () => Sprite> = {
  menina: () => girl(ALIVE),
  menino: () => boy({ ...ALIVE, cloth: "#7c4a3a" }),
  meninafantasma: () => girl(GHOST),
  meninofantasma: () => boy(GHOST),
  ama: () =>
    folk("humano", {
      skin: "#dfe6ea", cloth: "#9fb0c4", hair: "#7d7480", robe: true, longHair: true,
      extra: ({ hy, top, foot, lx, ly }) => ({
        body: [
          f(p(`M38 ${top + 12} L62 ${top + 12} L69 ${foot - 10} Q50 ${foot - 4} 31 ${foot - 10} Z`), "#e8eef3", { ink: 2 }),
          // Um buraco no pescoço, costurado com linha: foi por ali que saiu a voz.
          f(el(50, top + 3, 6, 4.4), K.black, { ink: 1.6 }), ...[44, 48, 52, 56].map((x) => s(line(x, top - 3, x + 1, top + 9), 1.5, K.red)),
          ...[36, 48, 60].map((x) => s(line(x, foot - 24, x + (x < 50 ? -2 : 2), foot - 12), 1.6, "#8fa0ae")),
        ],
        front: [
          // Boca riscada, olhos abertos, e um sininho para chamar.
          f(el(42, hy + 2, 4, 5), K.snow, { ink: 1.6 }), f(el(58, hy + 2, 4, 5), K.snow, { ink: 1.6 }), dot(42, hy + 3, 1.8), dot(58, hy + 3, 1.8), s(line(42, hy + 13, 58, hy + 13), 2),
          f(p(`M${lx - 9} ${ly + 16} C${lx - 6} ${ly + 8} ${lx - 6} ${ly + 2} ${lx} ${ly} C${lx + 6} ${ly + 2} ${lx + 6} ${ly + 8} ${lx + 9} ${ly + 16} Z`), BRASS, { ink: 1.9 }), dot(lx, ly + 19, 2.4),
        ],
        hat: [f(p(`M30 ${hy - 10} C30 ${hy - 32} 70 ${hy - 32} 70 ${hy - 10} Q50 ${hy - 20} 30 ${hy - 10} Z`), "#e8eef3", { ink: 2 })],
      }),
    }),
  senhor: () => fallen(false),
  senhora: () => fallen(true),
  cavalheiro: () =>
    folk("humano", {
      skin: "#4a4f5e", cloth: "#5f7a6a", hair: "#4a4f5e", pants: "#3b4038",
      extra: ({ hy, top, hem, foot, lx, ly, rx, ry }) => ({
        back: [f(p(`M32 ${top + 6} L22 ${foot - 12} L36 ${foot - 6} L48 ${hem} L52 ${hem} L64 ${foot - 6} L78 ${foot - 12} L68 ${top + 6} Z`), "#4c6355", { gap: 3 })],
        body: [
          f(p(`M42 ${top} L50 ${top + 24} L58 ${top} Z`), K.snow, { ink: 2 }), f(poly(44, top + 4, 50, top + 8, 56, top + 4, 56, top + 12, 50, top + 8, 44, top + 12), "#d98b2b", { ink: 1.6 }),
          // Etiquetas de preço alfinetadas no casaco.
          ...([[36, top + 24], [62, top + 20], [60, top + 38]] as const).flatMap(([x, y]) => [f(poly(x - 5, y, x + 5, y - 1, x + 6, y + 11, x - 4, y + 12), "#f1e6c8", { ink: 1.5 }), s(line(x - 2, y + 5, x + 3, y + 5), 1.3, K.red)]),
        ],
        front: [
          // Embaixo da aba não há rosto: só duas moedas.
          f(el(42, hy + 3, 4.4), K.gold, { ink: 1.6 }), f(el(58, hy + 3, 4.4), K.gold, { ink: 1.6 }),
          s(line(rx, ry - 8, rx + 3, foot), 4, K.wood), f(el(rx, ry - 10, 5), BRASS, { ink: 1.7 }),
          f(poly(lx - 11, ly - 8, lx + 7, ly - 8, lx + 7, ly + 14, lx - 11, ly + 14), "#8a5a3a", { ink: 2 }), s(line(lx - 7, ly - 8, lx - 7, ly + 14), 1.8, K.gold),
        ],
        hat: [f(poly(33, hy - 48, 69, hy - 46, 66, hy - 10, 34, hy - 10), "#3b4038", { gap: 3 }), f(poly(34, hy - 20, 67, hy - 19, 66, hy - 11, 34, hy - 11), "#d98b2b", { ink: 1.7 }), f(p(`M20 ${hy - 9} Q50 ${hy - 18} 80 ${hy - 9} Q50 ${hy} 20 ${hy - 9} Z`), "#3b4038")],
      }),
    }),
  vulto: () => ({
    w: 118, h: 134,
    shapes: [
      f(p("M48 34 C24 56 16 98 12 128 L26 121 L36 130 L48 122 L60 130 L72 121 L84 128 C80 98 74 56 48 34 Z"), "#55506a", { gap: 3 }),
      f(p("M64 62 C80 66 90 78 95 90 L88 98 C80 90 70 88 62 88 Z"), "#55506a", { gap: 3 }),
      f(p("M22 48 C18 12 78 12 74 48 C72 62 62 68 48 70 C34 68 24 62 22 48 Z"), "#55506a", { gap: 3 }),
      // Onde devia haver rosto não há nada.
      f(p("M31 46 C30 24 66 24 65 46 C63 58 56 63 48 64 C40 63 33 58 31 46 Z"), K.black, { tint: 0.98, gap: 2 }),
      s(p("M40 76 Q36 102 32 122"), 1.8, K.stone), s(p("M56 76 Q60 102 64 122"), 1.8, K.stone),
      // Estende a cautela, à espera de quem a pague.
      s(line(95, 92, 98, 84), 1.4), f(poly(88, 62, 110, 66, 106, 90, 84, 86), "#f1e6c8", { ink: 2 }), s(line(91, 70, 104, 72), 1.5, K.stone), s(line(90, 76, 102, 78), 1.5, K.stone), f(el(100, 84, 3.4), K.red, { ink: 1.2 }),
    ],
  }),
};
