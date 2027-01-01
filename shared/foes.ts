/** Monstros em bando e monstros mexidos: onde cabem vários de uma vez, e o que o mestre mudou num só. */
import { z } from "zod";
import { closedDoors, type Body } from "./aim";
import { parseFormula } from "./dice";
import { cellOf, inside, isHazard, isWall, xyOf } from "./map";
import { ABILITIES, AREA_SHAPES, STRIKES, monsterOf, type MonsterAttack, type MonsterId } from "./srd";

export const SQUAD_MAX = 12;
export const FOE_HP_MAX = 2000;
export const FOE_AC_MAX = 40;
export const FOE_ATTACKS_MAX = 8;

const meters = z.number().min(0).max(300);
/** O mesmo desenho do bestiário. O tipo é texto: lá também se lê "perfurante (1d4 de veneno, CON CD 9)". */
export const FoeAttackSchema = z.object({
  name: z.string().trim().min(1, "O ataque precisa de um nome.").max(30),
  dmg: z.string().trim().max(40).refine((f) => f === "" || parseFormula(f) !== null, "Escreva o dano assim: 2d6+3."),
  type: z.string().trim().max(120),
  strike: z.enum(STRIKES),
  hit: z.number().int().min(-10).max(30).optional(),
  reach: meters.optional(),
  range: z.tuple([meters, meters]).readonly().optional(),
  area: z.object({ shape: z.enum(AREA_SHAPES), size: z.number().positive().max(60) }).optional(),
  save: z.object({ ability: z.enum(ABILITIES), dc: z.number().int().min(1).max(40) }).optional(),
});

/** O que a peça tem de seu. Sem o campo, vale o livro. */
export type Tuned = { monster?: MonsterId; ac?: number; attacks?: MonsterAttack[] };
export const acOf = (t: Tuned): number | undefined => t.ac ?? (t.monster ? monsterOf(t.monster).ac : undefined);
export const attacksOf = (t: Tuned): readonly MonsterAttack[] => t.attacks ?? (t.monster ? monsterOf(t.monster).attacks : []);

const same = (a: MonsterAttack, b: MonsterAttack): boolean => {
  const flat = (k: MonsterAttack) => JSON.stringify([k.name, k.dmg, k.type, k.strike, k.hit, k.reach, k.range, k.area && [k.area.shape, k.area.size], k.save && [k.save.ability, k.save.dc]]);
  return flat(a) === flat(b);
};
/** Salvar sem mudar nada não deixa a peça presa a uma cópia do livro. */
export const asInBook = (attacks: readonly MonsterAttack[], monster: MonsterId | undefined): boolean => {
  const book = monster ? monsterOf(monster).attacks : [];
  return attacks.length === book.length && attacks.every((a, i) => same(a, book[i]!));
};

type Ground = { w: number; h: number; terrain: string; height: string };
type Piece = Body & { kind: string; look: string; open?: boolean };
/** Um degrau se sobe; dois são um muro. */
const STEP = 2;

/**
 * Onde cabem `n` peças iguais em volta de um quadrado, da mais perto para a mais longe. Espalha andando:
 * o bando fica todo do mesmo lado da parede e da porta fechada, e ninguém nasce em cima de ninguém.
 */
export function spotsFor(m: Ground, pieces: readonly Piece[], x: number, y: number, size: number, n: number): { x: number; y: number }[] {
  const at = cellOf(m, Math.max(0, Math.min(x, m.w - size)), Math.max(0, Math.min(y, m.h - size)));
  const doors = closedDoors(m, pieces);
  // Quem clica na lava quer o elemental na lava. De outro lugar, ninguém vai parar nela.
  const hot = isHazard(m.terrain[at]!);
  const open = (c: number): boolean => m.terrain[c] !== "." && !isWall(m.terrain[c]!) && !doors.has(c) && (hot || !isHazard(m.terrain[c]!));
  const taken = new Set<number>();
  const under = (c: number): number[] | null => {
    const [cx, cy] = xyOf(m, c);
    if (!inside(m, cx + size - 1, cy + size - 1)) return null;
    return Array.from({ length: size * size }, (_, i) => cellOf(m, cx + (i % size), cy + Math.floor(i / size)));
  };
  for (const p of pieces) for (let py = p.y; py < p.y + p.size; py++) for (let px = p.x; px < p.x + p.size; px++) if (inside(m, px, py)) taken.add(cellOf(m, px, py));
  if (!open(at)) return [];
  const seen = new Set([at]);
  const out: { x: number; y: number }[] = [];
  for (const c of seen) {
    const cells = under(c);
    if (cells?.every((q) => open(q) && !taken.has(q))) {
      for (const q of cells) taken.add(q);
      const [sx, sy] = xyOf(m, c);
      out.push({ x: sx, y: sy });
      if (out.length === n) break;
    }
    const [cx, cy] = xyOf(m, c);
    // Os lados antes das pontas: o bando cresce redondo.
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]] as const) {
      if (!inside(m, cx + dx, cy + dy)) continue;
      const q = cellOf(m, cx + dx, cy + dy);
      if (seen.has(q) || !open(q) || Math.abs(Number(m.height[q]) - Number(m.height[c])) >= STEP) continue;
      // Na diagonal, a quina da parede segura.
      if (dx && dy && (!open(cellOf(m, cx + dx, cy)) || !open(cellOf(m, cx, cy + dy)))) continue;
      seen.add(q);
    }
  }
  return out;
}
