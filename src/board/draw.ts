/** Os jeitos de marcar quadrados no mapa: o pincel, o arrasto de canto a canto e o balde. */
import { cellOf, inside, isWall, xyOf } from "../../shared/map";

/** `caixa`: cheia. `moldura`: só a beirada, as paredes de uma sala num arrasto. */
export type Shape = "pincel" | "caixa" | "moldura" | "balde";
export const SHAPES = [
  { id: "caixa", name: "Retângulo" },
  { id: "moldura", name: "Contorno" },
  { id: "balde", name: "Balde" },
] as const;

type Side = { w: number; h: number };
type Ground = Side & { terrain: string; height: string };
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/** Do quadrado `a` ao `b`, nos dois sentidos. */
export function boxCells(m: Side, a: number, b: number, hollow = false): number[] {
  const [[ax, ay], [bx, by]] = [xyOf(m, a), xyOf(m, b)];
  const [x0, x1, y0, y1] = [Math.min(ax, bx), Math.max(ax, bx), Math.min(ay, by), Math.max(ay, by)];
  const out: number[] = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!hollow || y === y0 || y === y1 || x === x0 || x === x1) out.push(cellOf(m, x, y));
  return out;
}

/** Espalha pelos lados, sem diagonal, enquanto `goes` deixar. */
function flood(m: Side, from: number, goes: (to: number) => boolean): number[] {
  const seen = new Set([from]);
  for (const c of seen) {
    const [x, y] = xyOf(m, c);
    for (const [dx, dy] of SIDES) {
      if (!inside(m, x + dx, y + dy)) continue;
      const n = cellOf(m, x + dx, y + dy);
      if (!seen.has(n) && goes(n)) seen.add(n);
    }
  }
  return [...seen];
}

/** O pedaço que o olho vê como um só: mesmo terreno, na mesma altura. */
export const sameGround = (m: Ground, from: number): number[] => flood(m, from, (n) => m.terrain[n] === m.terrain[from] && m.height[n] === m.height[from]);

/**
 * A sala em volta de um quadrado, até as paredes e as portas, com elas junto: revelar só o chão
 * deixaria a sala sem parede. Clicar na parede pega a parede.
 */
export function enclosed(m: Ground, from: number, doors: ReadonlySet<number>): number[] {
  const stops = (c: number) => isWall(m.terrain[c]!) || doors.has(c);
  if (isWall(m.terrain[from]!)) return sameGround(m, from);
  if (doors.has(from)) return [from];
  const floor = flood(m, from, (n) => !stops(n));
  const all = new Set(floor);
  for (const c of floor) {
    const [x, y] = xyOf(m, c);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (inside(m, x + dx, y + dy) && stops(cellOf(m, x + dx, y + dy))) all.add(cellOf(m, x + dx, y + dy));
  }
  return [...all];
}
