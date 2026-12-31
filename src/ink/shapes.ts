/** O vocabulário dos recortes: formas, cores de lápis e as armas que mais de uma peça segura. Unidade: 100 = um quadrado do mapa. */
import { ellipse as el, line, pathLines, poly, type Line } from "./ink";
import { C } from "./colors";

export type Shape = { l: Line; fill?: string | undefined; ink?: number; gap?: number; angle?: number; color?: string; tint?: number };
/** `h` é a altura em pé; os pés ficam em (w/2, h). */
export type Sprite = { w: number; h: number; shapes: Shape[] };

export const p = (d: string): Line => pathLines(d)[0] ?? [];
export const f = (l: Line, fill: string, o: Partial<Shape> = {}): Shape => ({ l, fill, ...o });
export const s = (l: Line, width = 2.6, color?: string): Shape => ({ l, ink: width, ...(color ? { color } : {}) });
export const dot = (x: number, y: number, r = 2.2, color = C.pen as string): Shape => ({ l: el(x, y, r), fill: color, tint: 1, ink: 0 });
export const eyes = (x: number, y: number, gap = 14, r = 2.4): Shape[] => [dot(x - gap / 2, y, r), dot(x + gap / 2, y, r)];
export const move = (shapes: Shape[], dx: number, dy: number, k = 1): Shape[] => shapes.map((q) => ({ ...q, l: q.l.map(([x, y]) => [x * k + dx, y * k + dy] as const) }));
export const mirror = (shapes: Shape[], cx: number): Shape[] => shapes.map((q) => ({ ...q, l: q.l.map(([x, y]) => [2 * cx - x, y] as const) }));

export const K = {
  steel: "#9fb0c8", gold: "#f2c230", wood: "#b0713a", dark: "#6d4a2f", leaf: "#3f9b52", moss: "#7fae3c", bone: "#efe6cf", red: "#e23b3b",
  stone: "#9aa1ad", fire: "#f7922a", purple: "#7a4fd0", ice: "#9fd8ee", snow: "#e9f3fb", cloth: "#d8c7a3", black: "#4a4f66", pink: "#f0a3b1",
};
export const SKINS = ["#f4c9a4", "#e3a878", "#c68454", "#8f5a38", "#f0b893"];
export const HAIRS = ["#5a3a24", "#2f2a35", "#d98b2b", "#e8c75a", "#a8492a", "#8a8f9c"];

/* ---------- o que se leva na mão ---------- */

export const sword = (x: number, y: number, len = 44): Shape[] => [f(poly(x - 3, y - 6, x - 3, y - len, x, y - len - 8, x + 3, y - len, x + 3, y - 6), K.steel, { ink: 2 }), s(line(x - 9, y - 6, x + 9, y - 6), 3.4), s(line(x, y - 6, x, y + 5), 3.6)];
export const dagger = (x: number, y: number): Shape[] => sword(x, y, 20);
export const staff = (x: number, y: number, top: number): Shape[] => [f(poly(x - 2.4, top, x + 2.4, top, x + 2, y + 34, x - 2, y + 34), K.wood, { ink: 2 })];
export const axe = (x: number, y: number): Shape[] => [...staff(x, y - 6, y - 52), f(p(`M${x} ${y - 54} C${x + 12} ${y - 64} ${x + 24} ${y - 56} ${x + 22} ${y - 38} C${x + 14} ${y - 42} ${x + 8} ${y - 40} ${x} ${y - 34} Z`), K.steel), f(p(`M${x} ${y - 54} C${x - 10} ${y - 60} ${x - 18} ${y - 54} ${x - 17} ${y - 40} C${x - 10} ${y - 42} ${x - 6} ${y - 40} ${x} ${y - 36} Z`), K.steel)];
export const mace = (x: number, y: number): Shape[] => [...staff(x, y - 20, y - 30), f(el(x, y - 36, 9), K.steel), s(line(x - 9, y - 36, x + 9, y - 36), 1.8), s(line(x, y - 46, x, y - 27), 1.8)];
export const shield = (x: number, y: number, color: string): Shape[] => [f(p(`M${x - 14} ${y - 16} Q${x} ${y - 22} ${x + 14} ${y - 16} C${x + 15} ${y + 4} ${x + 8} ${y + 14} ${x} ${y + 20} C${x - 8} ${y + 14} ${x - 15} ${y + 4} ${x - 14} ${y - 16} Z`), color, { angle: 0.8 }), s(line(x, y - 17, x, y + 15), 1.8), s(line(x - 12, y - 4, x + 12, y - 4), 1.8)];
export const bow = (x: number, y: number): Shape[] => [s(p(`M${x - 4} ${y - 34} C${x + 18} ${y - 22} ${x + 18} ${y + 18} ${x - 4} ${y + 30}`), 4, K.dark), s(p(`M${x - 4} ${y - 34} C${x + 18} ${y - 22} ${x + 18} ${y + 18} ${x - 4} ${y + 30}`), 1.4), s(line(x - 4, y - 34, x - 4, y + 30), 1.2)];
