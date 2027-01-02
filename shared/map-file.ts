/**
 * O mapa num arquivo: para guardar, levar a outra mesa ou passar a outro mestre.
 * Vai o que o mestre preparou (desenho, salas com o roteiro, luz, peças e áreas). Não vai o que aconteceu
 * nele: personagens, névoa aberta, condições, dano, e a magia que ainda está no ar.
 */
import { z } from "zod";
import { FOE_AC_MAX, FOE_ATTACKS_MAX, FOE_HP_MAX, FoeAttackSchema } from "./foes";
import { EFFECT_KINDS } from "./effects";
import { slug } from "./import";
import { ALOUD_MAX, MAX_HEIGHT, MAX_SIDE, MIN_SIDE, ROOM_NOTES_MAX, TERRAINS, TOKENS_MAX, type GameMap } from "./map";
import { AREA_SHAPES, MONSTER_IDS, NPC_IDS, PROPS, PROP_IDS, isDoor, monsterOf } from "./srd";
import type { Token } from "./room";
import type { View } from "./view";
import { BEDS_MAX, BED_IDS, WEATHER_IDS } from "./weather";
import { ZONES_MAX, shifted, type Zone } from "./zones";

export const MAP_KIND = "im-the-master/mapa";
/** A mesa recebe o arquivo numa mensagem só, e ela tem teto: ver MAX_FRAME em worker/table-room.ts. */
const MAP_FILE_MAX = 190_000;
const ROOMS_MAX = 100;

const side = z.number().int().min(MIN_SIDE).max(MAX_SIDE);
const coord = z.number().int().min(0).max(MAX_SIDE - 1);
const spot = z.number().min(-1).max(MAX_SIDE + 1).multipleOf(0.5);
const look = z.enum([...MONSTER_IDS, ...NPC_IDS, ...PROP_IDS]);
const base = { x: coord, y: coord, look, name: z.string().trim().min(1).max(40), hidden: z.literal(true).optional() };
const body = { ...base, maxHp: z.number().int().min(1).max(FOE_HP_MAX).optional(), ac: z.number().int().min(1).max(FOE_AC_MAX).optional(), attacks: z.array(FoeAttackSchema).max(FOE_ATTACKS_MAX).optional(), lit: z.boolean().optional() };
const PieceSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("monstro"), monster: z.enum(MONSTER_IDS), ...body }),
  z.object({ kind: z.literal("npc"), ...body }),
  z.object({ kind: z.literal("objeto"), ...base, look: z.enum(PROP_IDS), open: z.literal(true).optional(), lit: z.boolean().optional(), /** Escada: o lugar da outra ponta nesta lista. */ to: z.number().int().min(0).max(TOKENS_MAX - 1).optional() }),
]);
type Piece = z.infer<typeof PieceSchema>;

export const MapFileSchema = z
  .object({
    name: z.string().trim().min(1).max(60),
    w: side,
    h: side,
    terrain: z.string().refine((s) => [...s].every((t) => Object.hasOwn(TERRAINS, t))),
    height: z.string().regex(new RegExp(`^[0-${MAX_HEIGHT}]*$`)),
    dark: z.string().regex(/^[01]*$/).optional(),
    weather: z.enum(WEATHER_IDS).optional(),
    sounds: z.array(z.enum(BED_IDS)).max(BEDS_MAX).optional(),
    rooms: z
      .array(z.object({ name: z.string().trim().min(1).max(40), cells: z.array(z.number().int().min(0)).min(1).max(MAX_SIDE ** 2), aloud: z.string().trim().max(ALOUD_MAX).optional(), notes: z.string().trim().max(ROOM_NOTES_MAX).optional() }))
      .max(ROOMS_MAX),
    pieces: z.array(PieceSchema).max(TOKENS_MAX),
    zones: z
      .array(z.object({ name: z.string().trim().min(1).max(60), kind: z.enum(EFFECT_KINDS), shape: z.enum(AREA_SHAPES), size: z.number().min(1.5).max(36), x: spot, y: spot, from: z.object({ x: z.number().min(-1).max(MAX_SIDE + 1), y: z.number().min(-1).max(MAX_SIDE + 1), size: z.number().int().min(0).max(4) }).optional(), hidden: z.literal(true).optional() }))
      .max(ZONES_MAX),
  })
  // Camada de outro tamanho embaralharia o desenho; peça fora do papel não teria onde ficar.
  .refine((m) => [m.terrain, m.height, m.dark ?? m.terrain].every((layer) => layer.length === m.w * m.h) && m.rooms.every((r) => r.cells.every((c) => c < m.w * m.h)) && m.pieces.every((p) => p.x < m.w && p.y < m.h));
export type MapFile = z.infer<typeof MapFileSchema>;

/** Só a tela do mestre tem tudo isto: a de quem joga não sabe o que está coberto. `null` sem mapa. */
export function mapFileOf(view: View): MapFile | null {
  const { map, tokens, zones } = view;
  if (!map || view.you.role !== "mestre") return null;
  const kept = tokens.filter((t) => t.kind !== "personagem");
  const place = new Map(kept.map((t, i) => [t.id, i]));
  // Escada que sai em outro mapa perde a ligação: o outro mapa não vai no arquivo.
  const exits = new Map(view.stairs.flatMap((s) => (s.to !== undefined && place.has(s.to) ? [[s.id, place.get(s.to)!] as const] : [])));
  const pieces = kept.map((t): Piece => {
    const at = { x: t.x, y: t.y, name: t.name, ...(t.lit !== undefined ? { lit: t.lit } : {}) };
    if (t.kind === "objeto") return { kind: "objeto", ...at, look: t.look as keyof typeof PROPS, ...(t.hidden ? { hidden: true as const } : {}), ...(t.open ? { open: true as const } : {}), ...(exits.has(t.id) ? { to: exits.get(t.id)! } : {}) };
    const own = { ...at, look: t.look as Piece["look"], ...(t.maxHp !== undefined ? { maxHp: t.maxHp } : {}), ...(t.ac !== undefined ? { ac: t.ac } : {}), ...(t.attacks ? { attacks: t.attacks } : {}) };
    // O monstro que já saiu da sombra volta a ela; o disfarçado continua à vista, que é o disfarce.
    if (t.monster) return { kind: "monstro", monster: t.monster, ...own, ...(t.hidden || !(t.look in PROPS) ? { hidden: true as const } : {}) };
    return { kind: "npc", ...own, ...(t.hidden ? { hidden: true as const } : {}) };
  });
  return {
    name: map.name,
    w: map.w,
    h: map.h,
    terrain: map.terrain,
    height: map.height,
    ...(map.dark?.includes("1") ? { dark: map.dark } : {}),
    ...(map.air ? { weather: map.air.weather } : {}),
    ...(map.sounds ? { sounds: map.sounds } : {}),
    rooms: map.rooms.map(({ name, cells, aloud, notes }) => ({ name, cells, ...(aloud ? { aloud } : {}), ...(notes ? { notes } : {}) })),
    pieces,
    // Com prazo, com dono ou colada numa peça, a área é de uma luta que já passou.
    zones: zones.filter((q) => !q.on && !q.focus && q.left === undefined).map(({ name, kind, shape, size, x, y, from, hidden }) => ({ name, kind, shape, size, x, y, ...(from ? { from } : {}), ...(hidden ? { hidden } : {}) })),
  };
}

export const mapFileName = (m: MapFile): string => `${slug(m.name, "mapa")}.mapa.json`;
export const toMapFile = (m: MapFile): string => JSON.stringify({ kind: MAP_KIND, version: 1, map: m });

export type MapRead = { ok: true; map: MapFile } | { ok: false; error: string };
export function readMapFile(raw: string): MapRead {
  const fail = (error: string): MapRead => ({ ok: false, error });
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return fail("O arquivo está cortado ou não é um mapa. Baixe de novo e tente outra vez.");
  }
  const { kind, map } = (typeof data === "object" && data !== null ? data : {}) as { kind?: unknown; map?: unknown };
  if (kind === "im-the-master/ficha") return fail("Isto é uma ficha. Ela entra em Fichas, ao criar o personagem.");
  if (kind !== MAP_KIND) return fail("Não reconheci este arquivo. Aqui entra o mapa baixado deste site.");
  const parsed = MapFileSchema.safeParse(map);
  if (!parsed.success) return fail("Este mapa é daqui, mas foi alterado e não abre mais.");
  if (JSON.stringify(parsed.data).length > MAP_FILE_MAX) return fail("Este mapa é grande demais para entrar de uma vez. Diminua o roteiro das salas ou as peças.");
  return { ok: true, map: parsed.data };
}

/** O que há nele, para quem vai trazer: "24 por 16 quadrados, 5 salas, 9 monstros e 31 objetos". */
export function aboutMap(m: MapFile): string {
  const count = (n: number, one: string, many: string) => (n ? [`${n} ${n === 1 ? one : many}`] : []);
  const of = (kind: Piece["kind"]) => m.pieces.filter((p) => p.kind === kind).length;
  const all = [`${m.w} por ${m.h} quadrados`, ...count(m.rooms.length, "sala", "salas"), ...count(of("monstro"), "monstro", "monstros"), ...count(of("npc"), "pessoa", "pessoas"), ...count(of("objeto"), "objeto", "objetos")];
  return new Intl.ListFormat("pt-BR").format(all);
}

/** Tudo com identidade nova: o mesmo arquivo pode entrar duas vezes. Nasce coberto. */
export function unpackMap(m: MapFile, newId: () => string): { map: GameMap; tokens: Token[]; zones: Zone[] } {
  const { name, w, h, terrain, height, dark, weather, sounds } = m;
  const map: GameMap = { id: newId(), name, w, h, terrain, height, revealed: "0".repeat(w * h), ...(dark ? { dark } : {}), ...(weather ? { weather } : {}), ...(sounds?.length ? { sounds } : {}), rooms: m.rooms.map((r) => ({ id: newId(), name: r.name, cells: [...new Set(r.cells)], ...(r.aloud ? { aloud: r.aloud } : {}), ...(r.notes ? { notes: r.notes } : {}) })) };
  const ids = m.pieces.map(() => newId());
  const tokens = m.pieces.map((p, i): Token => {
    const size = p.kind === "monstro" ? monsterOf(p.monster).size : 1;
    const at = { id: ids[i]!, mapId: map.id, x: Math.min(p.x, w - size), y: Math.min(p.y, h - size), size, kind: p.kind, look: p.look, name: p.name, hidden: p.hidden ?? false, conditions: [], ...(p.lit !== undefined ? { lit: p.lit } : {}) };
    if (p.kind === "objeto") return { ...at, ...(p.open && isDoor(p.look) ? { open: true } : {}), ...(p.to !== undefined && ids[p.to] ? { to: ids[p.to]! } : {}) };
    const hp = p.maxHp ?? (p.kind === "monstro" ? monsterOf(p.monster).hp : 4);
    return { ...at, ...(p.kind === "monstro" ? { monster: p.monster } : {}), hp, maxHp: hp, ...(p.ac !== undefined ? { ac: p.ac } : {}), ...(p.attacks ? { attacks: p.attacks } : {}) };
  });
  const zones = m.zones.map(({ from, hidden, ...q }): Zone => {
    const at = { ...q, ...(from ? { from } : {}) };
    return { ...at, ...shifted(map, at, 0, 0), id: newId(), mapId: map.id, ...(hidden ? { hidden } : {}) };
  });
  return { map, tokens, zones };
}
