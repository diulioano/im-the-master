/** "Pedir teste": o mestre escolhe o quê e quem, cada um rola num clique e o resultado chega junto. */
import { derive } from "./character";
import { ABILITY_NAME, MONSTERS, SKILLS, type Ability, type FirstMonsterId, type MonsterId, type SkillId } from "./srd";
import type { Sheet, Token } from "./room";

export type TrialWhat = { kind: "pericia"; skill: SkillId } | { kind: "atributo" | "resistencia"; ability: Ability };
/** `id`: ficha de quem joga, peça de monstro. */
export type TrialSeat = { id: string; total?: number; crit?: "acerto" | "falha" };
export type Trial = {
  id: string;
  what: TrialWhat;
  dc?: number;
  /** Só o mestre vê os números: ninguém sabe se procurou mal ou se não havia nada. */
  secret: boolean;
  seats: TrialSeat[];
  /** A linha de dano que pediu esta resistência. */
  of?: string;
};

export const trialName = (w: TrialWhat): string => (w.kind === "pericia" ? SKILLS[w.skill].name : `${w.kind === "atributo" ? "Teste" : "Resistência"} de ${ABILITY_NAME[w.ability]}`);
/** 20 e 1 naturais não decidem teste nem resistência no 5e: vale a soma. */
export const passes = (seat: TrialSeat, dc: number | undefined): boolean | null => (seat.total === undefined || dc === undefined ? null : seat.total >= dc);

/** Modificadores de resistência do SRD 5.1, já com a proficiência de quem tem. */
type Saves = Record<Ability, number>;
const saves = (...[f, d, c, i, s, h]: [number, number, number, number, number, number]): Saves => ({ for: f, des: d, con: c, int: i, sab: s, car: h });
const FIRST_SAVES: Record<FirstMonsterId, Saves> = {
  goblin: saves(-1, 2, 0, 0, -1, -1),
  kobold: saves(-2, 2, -1, -1, -2, -1),
  orc: saves(3, 1, 3, -2, 0, 0),
  bandido: saves(0, 1, 1, 0, 0, 0),
  esqueleto: saves(0, 2, 2, -2, -1, -3),
  zumbi: saves(1, -2, 3, -4, 0, -3),
  lobo: saves(1, 2, 1, -4, 1, -2),
  aranha: saves(2, 3, 1, -4, 0, -3),
  ogro: saves(4, -1, 3, -3, -2, -2),
  urso: saves(5, 1, 3, -4, 1, -2),
  gosma: saves(2, -2, 2, -4, -2, -5),
  mimico: saves(3, 1, 2, -3, 1, -1),
  manticora: saves(3, 3, 3, -2, 1, -1),
  dragao: saves(4, 3, 7, -2, 3, 4),
};
export const MONSTER_SAVES = { ...FIRST_SAVES, ...Object.fromEntries(Object.entries(MONSTERS).flatMap(([id, m]) => (m.saves ? [[id, saves(...m.saves)]] : []))) } as Record<MonsterId, Saves>;

export function sheetMod(sheet: Sheet, w: TrialWhat): number {
  const d = derive(sheet.data);
  return w.kind === "pericia" ? d.skills[w.skill].mod : w.kind === "atributo" ? d.mods[w.ability] : d.saves[w.ability].mod;
}
/** Gente comum tem 10 em tudo. */
export const tokenSave = (t: Token, ability: Ability): number => (t.monster ? MONSTER_SAVES[t.monster][ability] : 0);
