/**
 * Escadas ligadas: quem para numa aparece ao lado da outra. Na mesma folha a passagem é na hora;
 * para outro mapa, que a mesa inteira vê junto, quem leva é o mestre, com o grupo todo.
 */
import { spotsFor } from "./foes";
import type { GameMap } from "./map";
import { isStair } from "./srd";

type Stair = { id: string; kind: string; look: string; to?: string };
type Placed = { mapId: string; x: number; y: number; size: number };
type Crowd = Parameters<typeof spotsFor>[1][number] & { id: string; mapId: string };

/** O que se diz de quem passa, e de quem fica esperando nela. */
const WORDS: Record<string, readonly [went: string, waits: string]> = {
  escadasobe: ["subiu a escada", "até a escada"],
  escadadesce: ["desceu a escada", "até a escada"],
  caracol: ["pegou a escada em caracol", "até a escada em caracol"],
  alcapao: ["passou pelo alçapão", "até o alçapão"],
};
export const wentBy = (look: string): string => (WORDS[look] ?? ["pegou a escada"])[0];
export const waitsAt = (look: string): string => (WORDS[look] ?? ["", "até a escada"])[1];

/** A outra ponta. A ligação vale dos dois lados: apagar ou religar uma das escadas solta a outra. */
export function exitOf<T extends Stair>(tokens: Readonly<Record<string, T>>, stair: T): T | null {
  const other = stair.to === undefined ? undefined : tokens[stair.to];
  return other && other.to === stair.id && [stair, other].every((t) => t.kind === "objeto" && isStair(t.look)) ? other : null;
}

/** A escada ligada que está debaixo desta peça. */
export function stairUnder<T extends Stair & Placed>(tokens: Readonly<Record<string, T>>, who: Placed): T | null {
  const under = (t: T) => t.mapId === who.mapId && t.x >= who.x && t.y >= who.y && t.x < who.x + who.size && t.y < who.y + who.size;
  return Object.values(tokens).find((t) => t.to !== undefined && under(t) && exitOf(tokens, t)) ?? null;
}

/** Onde quem passa aparece: o chão livre mais perto da outra ponta. Vazio = não cabe ninguém ali. */
export const besideStair = (map: GameMap, tokens: readonly Crowd[], stair: Placed, size: number, n: number, going: ReadonlySet<string>): { x: number; y: number }[] =>
  spotsFor(map, tokens.filter((t) => t.mapId === map.id && !going.has(t.id)), stair.x, stair.y, size, n);
