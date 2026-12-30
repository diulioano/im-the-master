import { line, poly, type Line } from "../ink/ink";
import type { Sprite } from "../ink/sprites";

const ngon = (n: number, r: number, turn: number): Line => poly(...Array.from({ length: n }, (_, i) => [50 + Math.cos(turn + (i / n) * Math.PI * 2) * r, 50 + Math.sin(turn + (i / n) * Math.PI * 2) * r]).flat());
const UP = -Math.PI / 2;
const edges = (from: Line, to: Line, pairs: [number, number][]): Line[] => pairs.map(([a, b]) => line(...from[a]!, ...to[b]!));

const hex = ngon(6, 46, UP);
const tri = ngon(3, 27, UP);
const deca = ngon(10, 46, UP);
const penta = ngon(5, 25, UP);
const ten = [poly(50, 5, 93, 44, 50, 95, 7, 44), line(50, 5, 28, 57, 50, 71, 72, 57, 50, 5), line(28, 57, 7, 44), line(72, 57, 93, 44), line(50, 71, 50, 95)];

const DICE: Record<number, { color: string; lines: Line[] }> = {
  4: { color: "#43a047", lines: [poly(50, 8, 95, 86, 5, 86)] },
  6: { color: "#e23b3b", lines: [poly(13, 15, 85, 12, 88, 86, 15, 88)] },
  8: { color: "#f08a24", lines: [poly(50, 4, 91, 50, 50, 96, 9, 50), line(9, 50, 50, 78, 91, 50)] },
  10: { color: "#17a398", lines: ten },
  12: { color: "#7a4fd0", lines: [deca, penta, ...edges(penta, deca, [[0, 0], [1, 2], [2, 4], [3, 6], [4, 8]])] },
  20: { color: "#2f6fde", lines: [hex, tri, ...edges(tri, hex, [[0, 0], [0, 1], [0, 5], [1, 1], [1, 2], [1, 3], [2, 3], [2, 4], [2, 5]])] },
  100: { color: "#d9468f", lines: ten },
};

export const dieSprite = (sides: number): Sprite => {
  const { color, lines } = DICE[sides] ?? DICE[20]!;
  return { w: 100, h: 100, shapes: lines.map((l, i) => (i ? { l, ink: 2.2 } : { l, fill: color, ink: 4, tint: 0.34, gap: 4 })) };
};
