/** Subir um nível: o que muda na ficha e como ela fica. Uma conta só para a tela, que mostra antes, e para a mesa, que grava. */
import { derive, finalAbilities, spendPoints, type Character } from "./character";
import { CLASS_TABLES } from "./classes.gen";
import { SUBCLASSES, countersOf, gainsAt, magicOf, type Feature } from "./classes";
import { ABILITIES, classOf, type Ability, type SkillId } from "./srd";

export const TOP_LEVEL = 20;
export const FEATS_MAX = 10;

/** O que a pessoa decide ao subir. Tudo em branco também sobe: a média nos PV, e o resto fica para depois. */
export type Choices = {
  /** Até dois +1, no mesmo atributo ou em dois. */
  raise?: readonly Ability[] | undefined;
  /** No lugar do aumento. Só o nome: o SRD traz um talento só. */
  feat?: string | undefined;
  skills?: readonly SkillId[] | undefined;
  expertise?: readonly SkillId[] | undefined;
  subclass?: string | undefined;
};

/** O nível traz aumento de atributo, ou um talento no lugar? */
export const bumpAt = (c: Pick<Character, "cls">, level: number): boolean => CLASS_TABLES[c.cls].bumps.includes(level);

/** O dado de vida rolado e o que ele vira em PV. Ninguém ganha menos de 1 por nível. */
export const hitDieOf = (c: Pick<Character, "cls">): number => classOf(c.cls).hitDie;
const worth = (die: number, con: number): number => Math.max(1, die + con);

export const canRaise = (c: Character, a: Ability): boolean => finalAbilities(c)[a] < 20;

/** A ficha um nível acima. `die`: o que saiu no dado de vida; sem ele, a média. */
export function grow(c: Character, choices: Choices = {}, die?: number): Character {
  const base = { ...c.base };
  // Passar de 20 só com item mágico.
  if (!choices.feat) for (const a of choices.raise ?? []) if (canRaise({ ...c, base }, a)) base[a]++;
  const subclass = choices.subclass?.trim();
  const next: Character = {
    ...c,
    level: c.level + 1,
    base,
    ...(choices.skills ? { skills: [...choices.skills] } : {}),
    ...(choices.expertise?.length ? { expertise: [...choices.expertise] } : {}),
    ...(subclass ? { subclass } : {}),
    ...(choices.feat ? { feats: [...(c.feats ?? []), choices.feat].slice(-FEATS_MAX) } : {}),
  };
  const site = (x: Character) => derive({ ...x, fixed: undefined });
  const [old, now] = [site(c), site(next)];
  const average = worth(hitDieOf(c) / 2 + 1, now.mods.con);
  const more = now.maxHp - old.maxHp + (die === undefined ? 0 : worth(die, now.mods.con) - average);
  // PV que já não eram os da conta do site continuam não sendo: sobem a partir do que a ficha tinha.
  const maxHp = Math.min(999, derive(c).maxHp + more);
  const { maxHp: _, ...fixed } = c.fixed ?? {};
  const own = maxHp !== now.maxHp ? { ...fixed, maxHp } : fixed;
  return { ...next, fixed: Object.keys(own).length ? own : undefined };
}

export type Change = { label: string; from: string; to: string };
/** Os números que mudam de um nível para o outro, na ordem em que a pessoa sente na mesa. */
export function changesOf(c: Character, next: Character): Change[] {
  const [a, b] = [derive(c), derive(next)];
  const out: Change[] = [];
  const put = (label: string, from: string | number, to: string | number) => from !== to && out.push({ label, from: String(from), to: String(to) });
  put("Bônus de proficiência", `+${a.proficiency}`, `+${b.proficiency}`);
  const was = new Map(countersOf(c).map((n) => [n.id, n.value]));
  for (const n of countersOf(next)) put(n.label, was.get(n.id) ?? "–", n.value);
  const [before, after] = [magicOf(c), magicOf(next)];
  put("Truques", before?.cantrips ?? 0, after?.cantrips ?? 0);
  after?.slots.forEach((n, i) => put(`Espaços de ${i + 1}º círculo`, before?.slots[i] ?? 0, n));
  return out;
}

/** O que chega com o nível, sem o lembrete do aumento de atributo: ele tem passo próprio. */
export const newsAt = (next: Character): Feature[] => gainsAt(next).filter((f) => f.key !== "ability-score-improvement");

/** A subclasse se escolhe neste nível. */
export const choosesPath = (next: Character): boolean => SUBCLASSES[next.cls].level === next.level;

/** Onde a classe mais usa os dois pontos: um palpite para quem não quer pensar nisso agora. */
export function suggestRaise(c: Character): Ability[] {
  const spent = spendPoints({ ...c, level: c.level + 1 }, 2);
  return ABILITIES.flatMap((a) => Array.from({ length: spent[a] - c.base[a] }, () => a));
}
