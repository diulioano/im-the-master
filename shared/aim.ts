/**
 * Onde um ataque pega. Só geometria: quem decide se vale é o mestre.
 * Regras do SRD 5.1: corpo a corpo alcança 1,5 m; à distância há alcance normal
 * e longo (com desvantagem); a largura do cone é igual à distância da origem.
 */
import { FOG, METERS_PER_TILE, cellOf, formatMeters, inside } from "./map";
import { isDoor, type Area } from "./srd";

export type Body = { x: number; y: number; size: number };
export type Field = { w: number; h: number; terrain: string; height: string; /** Quadrados com porta fechada: tampam como parede. */ doors?: ReadonlySet<number> };
export type Point = { x: number; y: number };
/** `reach` 0 = só à distância. Sem `reach` nem `range`: magia, o site não sabe o alcance. */
export type Reach = { reach?: number; range?: readonly [number, number] };
export type Band = "perto" | "longe" | "fora";

export const MELEE = 1.5;
/** Uma linha de magia tem 1,5 m de largura. */
const LINE_WIDTH = 1;

const gap = (a: number, al: number, b: number, bl: number): number => Math.max(0, b - (a + al - 1), a - (b + bl - 1));
/** Do quadrado mais próximo de um ao mais próximo do outro: criatura grande não mede do canto. */
export const metersApart = (a: Body, b: Body): number => Math.max(gap(a.x, a.size, b.x, b.size), gap(a.y, a.size, b.y, b.size)) * METERS_PER_TILE;

export function bandOf(r: Reach, meters: number): Band {
  if (r.reach === undefined && !r.range) return "perto";
  if (meters <= Math.max(r.reach ?? 0, r.range?.[0] ?? 0)) return "perto";
  return r.range && meters <= r.range[1] ? "longe" : "fora";
}
/** Adaga na mão ou arremessada? Depende de onde está o alvo. */
export const isShot = (r: Reach, meters: number): boolean => r.range !== undefined && meters > (r.reach ?? 0);

export const centerOf = (b: Body): Point => ({ x: b.x + b.size / 2, y: b.y + b.size / 2 });
const heightAt = (m: Field, x: number, y: number): number => {
  const [cx, cy] = [Math.floor(x), Math.floor(y)];
  if (!inside(m, cx, cy)) return 0;
  const c = cellOf(m, cx, cy);
  // O que está na névoa a pessoa não sabe, então também não avisa.
  return m.terrain[c] === FOG || m.terrain[c] === "." ? 0 : Number(m.height[c]);
};

/** Baú que é mímico só é objeto para quem não sabe: cada tela usa o que vê. */
export const closedDoors = (m: { w: number }, tokens: readonly { x: number; y: number; kind: string; look: string; open?: boolean }[]): Set<number> => new Set(tokens.filter((t) => t.kind === "objeto" && isDoor(t.look) && !t.open).map((t) => cellOf(m, t.x, t.y)));

/** Dois níveis acima dos dois lados já tampa: é a altura de uma parede sobre o piso. */
function blocked(m: Field, a: Point, b: Point, skip: (x: number, y: number) => boolean): boolean {
  const eye = Math.max(heightAt(m, a.x, a.y), heightAt(m, b.x, b.y));
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 4);
  for (let i = 1; i < steps; i++) {
    const [x, y] = [a.x + ((b.x - a.x) * i) / steps, a.y + ((b.y - a.y) * i) / steps];
    const [cx, cy] = [Math.floor(x), Math.floor(y)];
    if (!skip(cx, cy) && (heightAt(m, x, y) - eye >= 2 || m.doors?.has(cellOf(m, cx, cy)))) return true;
  }
  return false;
}
const covers = (b: Body, x: number, y: number): boolean => x >= b.x && y >= b.y && x < b.x + b.size && y < b.y + b.size;
export const wallBetween = (m: Field, a: Body, b: Body): boolean => blocked(m, centerOf(a), centerOf(b), (x, y) => covers(a, x, y) || covers(b, x, y));

/** Quadrados até `meters` de uma peça, sem contar os dela. */
export function cellsWithin(m: { w: number; h: number }, from: Body, meters: number): number[] {
  const n = Math.floor(meters / METERS_PER_TILE + 1e-6);
  const out: number[] = [];
  for (let y = Math.max(0, from.y - n); y <= Math.min(m.h - 1, from.y + from.size - 1 + n); y++)
    for (let x = Math.max(0, from.x - n); x <= Math.min(m.w - 1, from.x + from.size - 1 + n); x++) if (!covers(from, x, y)) out.push(cellOf(m, x, y));
  return out;
}

/** Nasce num ponto do mapa, em vez de sair de alguém. */
export const isCentered = (a: Pick<Area, "shape">): boolean => a.shape === "circulo" || a.shape === "quadrado";
/** Onde o ponto apontado encaixa: o círculo, no canto de um quadrado; o quadrado, de um jeito que os lados caiam na quadrícula. */
export function snapArea(a: Area, x: number, y: number): Point {
  const odd = a.shape === "quadrado" && Math.round(a.size / METERS_PER_TILE) % 2 === 1;
  const snap = (v: number) => (!isCentered(a) ? Math.round(v * 2) / 2 : odd ? Math.floor(v) + 0.5 : Math.round(v));
  return { x: snap(x), y: snap(y) };
}

/**
 * Quadrados que uma área atinge: conta o quadrado com pelo menos metade coberta
 * e sem parede entre ele e a origem. Cone e linha saem da borda da peça em
 * direção a `to`; círculo e quadrado nascem em `to`.
 */
export function areaCells(m: Field, area: Area, from: Body, to: Point): number[] {
  const size = area.size / METERS_PER_TILE;
  const mid = centerOf(from);
  const len = Math.hypot(to.x - mid.x, to.y - mid.y);
  const dir = len < 0.01 ? { x: 0, y: 1 } : { x: (to.x - mid.x) / len, y: (to.y - mid.y) / len };
  const edge = from.size / 2 / Math.max(Math.abs(dir.x), Math.abs(dir.y));
  const centered = isCentered(area);
  const o = centered ? to : { x: mid.x + dir.x * edge, y: mid.y + dir.y * edge };
  const hit = (x: number, y: number): boolean => {
    const [dx, dy] = [x - o.x, y - o.y];
    if (area.shape === "circulo") return Math.hypot(dx, dy) <= size;
    if (area.shape === "quadrado") return Math.max(Math.abs(dx), Math.abs(dy)) <= size / 2;
    const along = dx * dir.x + dy * dir.y;
    const side = Math.abs(dy * dir.x - dx * dir.y);
    return along > 0 && along <= size && side <= (area.shape === "cone" ? along / 2 : LINE_WIDTH / 2);
  };
  // A origem fica num canto de quadrado: olha um pouco para dentro da área.
  const eye = centered ? o : { x: o.x + dir.x * 0.05, y: o.y + dir.y * 0.05 };
  const base = centered ? heightAt(m, o.x, o.y) : heightAt(m, mid.x, mid.y);
  const out: number[] = [];
  const r = size + 1;
  for (let y = Math.max(0, Math.floor(o.y - r)); y <= Math.min(m.h - 1, Math.ceil(o.y + r)); y++)
    for (let x = Math.max(0, Math.floor(o.x - r)); x <= Math.min(m.w - 1, Math.ceil(o.x + r)); x++) {
      if (!centered && covers(from, x, y)) continue;
      let covered = 0;
      for (let i = 0; i < 16; i++) if (hit(x + 0.125 + (i % 4) * 0.25, y + 0.125 + Math.floor(i / 4) * 0.25)) covered++;
      // De uma peça grande o bico do cone nasce entre dois quadrados e não enche metade de nenhum; quem está colado também leva.
      const beside = !centered && covers({ x: from.x - 1, y: from.y - 1, size: from.size + 2 }, x, y);
      if (covered < (beside ? 4 : 8) || heightAt(m, x + 0.5, y + 0.5) - base >= 2) continue;
      if (blocked(m, eye, { x: x + 0.5, y: y + 0.5 }, (cx, cy) => covers(from, cx, cy))) continue;
      out.push(cellOf(m, x, y));
    }
  return out;
}

export function bodiesIn<T extends Body>(m: { w: number }, cells: Iterable<number>, bodies: readonly T[]): T[] {
  const set = cells instanceof Set ? (cells as Set<number>) : new Set(cells);
  return bodies.filter((b) => {
    for (let y = b.y; y < b.y + b.size; y++) for (let x = b.x; x < b.x + b.size; x++) if (set.has(cellOf(m, x, y))) return true;
    return false;
  });
}

export const areaName = (a: Area): string => `${a.shape === "circulo" ? "círculo com raio" : a.shape} de ${formatMeters(a.size)}`;
