/**
 * As áreas que ficam no mapa: a teia, a névoa, o óleo em chamas. Aqui moram o lugar e a
 * contagem. O que acontece com quem entra, e a hora de apagar, são da mesa.
 */
import { areaCells, centerOf, isCentered, type Body, type Field, type Point } from "./aim";
import type { EffectKind } from "./effects";
import { focusOf } from "./focus";
import { METERS_PER_TILE } from "./map";
import type { RoomState, Turn } from "./room";
import type { Spell } from "./spells";
import type { Area } from "./srd";

/** Posições em quadrados, com meio passo. */
export type Spot = Area & {
  /** O meio do círculo e do quadrado; para onde o cone e a linha apontam. */
  x: number;
  y: number;
  /** De onde o cone e a linha saem. No círculo, a criatura em volta da qual ele se fechou. */
  from?: Body;
};
export type Zone = Spot & {
  id: string;
  mapId: string;
  name: string;
  /** A cor é a do efeito. */
  kind: EffectKind;
  /** A peça que lançou: o dono dela também mexe na área. */
  caster?: string;
  /** A magia de concentração que a mantém. */
  focus?: string;
  /** Anda junto com esta peça. */
  on?: string;
  /** Só o mestre vê. */
  hidden?: true;
  /** Quantas rodadas ainda dura, contadas de `since`. Fora do combate ninguém conta. */
  rounds?: number;
  since?: { round: number; who: string };
};
/** Por que a área já devia ter saído. */
export type ZoneEnd = "tempo" | "foco";

export const ZONES_MAX = 40;

/** Os quadrados que ela cobre no mapa que esta tela conhece. `host`: a peça que ela acompanha. */
export function zoneCells(m: Field, z: Spot, host?: Body): number[] {
  const body = host ?? z.from;
  // Em volta de alguém, o raio conta da borda da criatura, não do umbigo dela.
  if (z.shape === "circulo" && body) return areaCells(m, { shape: z.shape, size: z.size + (body.size / 2) * METERS_PER_TILE }, body, centerOf(body));
  return areaCells(m, z, body ?? { x: z.x, y: z.y, size: 0 }, z);
}

/** A mesma área, tantos quadrados para o lado. Não deixa o meio sair da folha. */
export function shifted(m: { w: number; h: number }, z: Spot, dx: number, dy: number): Pick<Spot, "x" | "y" | "from"> {
  const at: Point = isCentered(z) ? z : (z.from ?? z);
  const by = (v: number, d: number, max: number) => Math.max(Math.ceil(-v), Math.min(Math.floor(max - v), d));
  const [sx, sy] = [by(at.x, dx, m.w), by(at.y, dy, m.h)];
  return { x: z.x + sx, y: z.y + sy, ...(z.from ? { from: { ...z.from, x: z.from.x + sx, y: z.from.y + sy } } : {}) };
}

/* ---------- a contagem ---------- */

/** Uma rodada passa quando a vez volta a quem jogava quando a área entrou. */
export function zoneLeft(z: Pick<Zone, "rounds" | "since">, turn: Turn | null): number | null {
  if (z.rounds === undefined) return null;
  if (!turn || !z.since) return z.rounds;
  const at = turn.order.findIndex((e) => e.tokenId === z.since!.who);
  return Math.max(0, z.rounds - Math.max(0, turn.round - z.since.round - (turn.at < at ? 1 : 0)));
}
/** A contagem parte da vez de agora. Sem combate, não parte. */
export const since = (turn: Turn | null): Pick<Zone, "since"> => (turn ? { since: { round: turn.round, who: turn.order[turn.at]!.tokenId } } : {});
/**
 * O combate começou, acabou, ou saiu dele quem marcava a rodada: o que faltava continua
 * faltando. Só conta a área do mapa em que se luta. Nada mudou, volta a mesma lista.
 */
export function recount(zones: Zone[], mapId: string | null, was: Turn | null, now: Turn | null): Zone[] {
  const next = zones.map((z) => {
    const { since: from, ...rest } = z;
    const on = now && z.mapId === mapId;
    if (z.rounds === undefined || (from ? on && now.order.some((e) => e.tokenId === from.who) : !on)) return z;
    return { ...rest, rounds: zoneLeft(z, was)!, ...(on ? since(now) : {}) };
  });
  return next.every((z, i) => z === zones[i]) ? zones : next;
}

export function zoneEnd(state: Pick<RoomState, "tokens" | "turn">, z: Zone): ZoneEnd | null {
  const caster = z.caster ? state.tokens[z.caster] : undefined;
  if (z.focus && (!caster || focusOf(caster)?.spell !== z.focus)) return "foco";
  return zoneLeft(z, state.turn) === 0 ? "tempo" : null;
}

/* ---------- o que cada magia deixa ---------- */

/** `around`: nasce em volta de quem lançou, com este raio, em vez de onde a pessoa apontou. */
export type Stay = { rounds?: number; around?: number; follows?: true };

/** Em volta de quem conjura. Cabana e globo ficam parados; o resto anda com a pessoa. */
const AROUND: Record<string, Pick<Stay, "around" | "follows">> = {
  "spirit-guardians": { around: 4.5, follows: true },
  "antilife-shell": { around: 3, follows: true },
  "antimagic-field": { around: 3, follows: true },
  "holy-aura": { around: 9, follows: true },
  "tiny-hut": { around: 3 },
  "globe-of-invulnerability": { around: 3 },
};
/** A área continua ali depois de lançada. Sono, Medo e companhia pegam quem está dentro na hora, e o lugar não importa mais. */
const STAYS = new Set([
  "alarm",
  "entangle",
  "fog-cloud",
  "grease",
  "silent-image",
  "darkness",
  "flaming-sphere",
  "gust-of-wind",
  "moonbeam",
  "silence",
  "spike-growth",
  "web",
  "zone-of-truth",
  "daylight",
  "magic-circle",
  "sleet-storm",
  "stinking-cloud",
  "wind-wall",
  "black-tentacles",
  "control-water",
  "guardian-of-faith",
  "private-sanctum",
  "wall-of-fire",
  "cloudkill",
  "hallow",
  "insect-plague",
  "teleportation-circle",
  "blade-barrier",
  "programmed-illusion",
  "wall-of-ice",
  "wall-of-thorns",
  "delayed-blast-fireball",
  "forcecage",
  "prismatic-wall",
  "reverse-gravity",
  "symbol",
  "earthquake",
  "incendiary-cloud",
]);

/** Do texto da base: "Até 1 minuto" são dez rodadas. O que passa de um minuto nenhum combate alcança. */
export const roundsOf = (duration: string): number | undefined => (/^(até )?1 rodada$/i.test(duration) ? 1 : /^(até )?1 minuto$/i.test(duration) ? 10 : undefined);

/** O que a magia deixa no mapa depois de lançada; `null` para a que acontece e acaba. */
export function stayOf(s: Pick<Spell, "id" | "duration">): Stay | null {
  const around = AROUND[s.id];
  const rounds = roundsOf(s.duration);
  return around || STAYS.has(s.id) ? { ...(rounds ? { rounds } : {}), ...around } : null;
}

/** A base não dá a área da esfera flamejante: é a dela mais o metro e meio em volta, onde quem termina a vez se queima. */
export const spellArea = (s: Pick<Spell, "id" | "area">): Area | undefined => (s.id === "flaming-sphere" ? { shape: "quadrado", size: 4.5 } : s.area);
