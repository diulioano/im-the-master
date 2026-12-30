/** As figurinhas, recortadas como tudo na mesa. */
import type { StickerId } from "../../shared/view";
import { ellipse as el, line, pathLines, poly, type Line } from "../ink/ink";
import type { Shape, Sprite } from "../ink/sprites";

const p = (d: string): Line => pathLines(d)[0] ?? [];
const f = (l: Line, fill: string, o: Partial<Shape> = {}): Shape => ({ l, fill, ...o });
const s = (l: Line, ink = 4): Shape => ({ l, ink });
const dot = (x: number, y: number, r: number): Shape => ({ l: el(x, y, r), fill: "#1b2f8f", tint: 1, ink: 0 });
const face = (color: string, ...rest: Shape[]): Sprite => ({ w: 100, h: 100, shapes: [f(el(50, 50, 44), color, { gap: 4, ink: 3.6 }), ...rest] });
const YELLOW = "#ffcf33";

export const STICKER_ART: Record<StickerId, Sprite> = {
  risada: face(YELLOW, s(p("M20 42 L34 34 L22 28")), s(p("M80 42 L66 34 L78 28")), f(p("M22 54 L78 54 C76 82 24 82 22 54 Z"), "#c81e27", { ink: 3.4, tint: 0.7 }), f(p("M36 72 Q50 62 64 72 Q50 80 36 72 Z"), "#f0a3b1", { ink: 0, tint: 0.9 })),
  joia: { w: 100, h: 100, shapes: [f(p("M34 46 C44 38 50 26 50 12 C50 2 68 4 66 20 C66 28 62 36 60 40 L84 40 C94 42 92 54 86 56 C92 62 88 70 82 71 C86 78 80 84 75 84 C76 92 70 94 64 94 L46 94 Q38 92 34 86 Z"), "#f4c9a4", { ink: 3.6, gap: 4 }), f(poly(10, 44, 32, 44, 32, 92, 10, 92), "#2f6fde", { ink: 3.6 }), s(line(64, 56, 84, 56), 2.6), s(line(64, 71, 82, 71), 2.6)] },
  coracao: { w: 100, h: 94, shapes: [f(p("M50 90 C18 64 4 46 6 28 C8 6 38 0 50 24 C62 0 92 6 94 28 C96 46 82 64 50 90 Z"), "#e23b3b", { ink: 3.8, gap: 4, tint: 0.62 }), s(p("M20 32 C20 22 26 18 32 18"), 3)] },
  susto: face("#bcd9f5", f(el(34, 40, 9, 11), "#fbfcff", { ink: 3 }), f(el(66, 40, 9, 11), "#fbfcff", { ink: 3 }), dot(34, 42, 3.4), dot(66, 42, 3.4), s(p("M22 22 Q32 14 40 22")), s(p("M60 22 Q68 14 78 22")), f(el(50, 72, 9, 13), "#4a4f66", { ink: 3.4, tint: 0.85 })),
  choro: face(YELLOW, s(p("M22 38 Q32 46 42 38")), s(p("M58 38 Q68 46 78 38")), s(p("M34 76 Q50 60 66 76")), f(p("M28 46 C22 58 18 66 26 72 C34 72 34 60 28 46 Z"), "#4d9fdc", { ink: 2.8, tint: 0.7 }), f(p("M72 46 C66 58 66 72 74 72 C82 66 78 58 72 46 Z"), "#4d9fdc", { ink: 2.8, tint: 0.7 })),
  raiva: face("#f0615a", s(line(20, 28, 42, 40), 5.4), s(line(80, 28, 58, 40), 5.4), dot(34, 48, 4.4), dot(66, 48, 4.4), f(p("M30 66 L70 66 L68 80 L32 80 Z"), "#fbfcff", { ink: 3.2 }), s(line(43, 66, 43, 80), 2.6), s(line(57, 66, 57, 80), 2.6)),
  ideia: { w: 100, h: 110, shapes: [f(p("M36 74 C34 62 18 54 18 36 C18 2 82 2 82 36 C82 54 66 62 64 74 Z"), "#ffe14a", { ink: 3.8, gap: 4 }), f(p("M36 78 L64 78 L62 98 Q50 106 38 98 Z"), "#9fb0c8", { ink: 3.4 }), s(line(37, 88, 63, 86), 2.6), s(p("M40 50 L46 40 L54 50 L60 40"), 3)] },
  caveira: { w: 100, h: 104, shapes: [f(p("M10 44 C8 -8 92 -8 90 44 C90 58 84 66 74 70 L74 98 L26 98 L26 70 C16 66 10 58 10 44 Z"), "#efe6cf", { ink: 3.8, gap: 4.4 }), f(el(33, 46, 11, 13), "#4a4f66", { ink: 3, tint: 0.92 }), f(el(67, 46, 11, 13), "#4a4f66", { ink: 3, tint: 0.92 }), f(poly(50, 58, 56, 70, 44, 70), "#4a4f66", { ink: 2.4, tint: 0.92 }), s(line(42, 80, 42, 98), 3), s(line(50, 80, 50, 98), 3), s(line(58, 80, 58, 98), 3)] },
};
