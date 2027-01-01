/** O que cada ficha pode escolher de magia e o que cada uma rola. A lista vem de spells.gen.json. */
import { finalAbilities, modOf, type Character } from "./character";
import { magicOf } from "./classes";
import { withMod } from "./dice";
import { leftOf, poolsOf, type Pool, type Spent } from "./rest";
import { classOf, type Ability, type Area, type ClassId } from "./srd";

type Table = Record<string, string>;
export type Spell = {
  id: string;
  name: string;
  /** Nome em inglês, para achar pelo que está no livro. */
  en: string;
  /** 0 = truque. */
  level: number;
  school: string;
  classes: ClassId[];
  /** Vem da subclasse do SRD, a partir deste nível de classe. */
  granted?: Partial<Record<ClassId, number>>;
  time: string;
  range: string;
  duration: string;
  components: string;
  concentration?: boolean;
  ritual?: boolean;
  text: string[];
  /** Pede ataque com magia. */
  attack?: boolean;
  /** Ataque corpo a corpo com magia (Toque chocante, Infligir ferimentos…). */
  melee?: boolean;
  save?: Ability;
  area?: Area;
  damage?: { byLevel?: Table; bySlot?: Table }[];
  /** Tipo de dano da base (fire, cold, radiant…), para a animação. */
  damageType?: string;
  heal?: Table;
};

type Who = Pick<Character, "cls" | "level" | "subclass">;

/** O maior círculo que a ficha conjura. O bruxo passa do 5º pelas arcanas místicas. */
export function maxCircle(c: Who): number {
  const slots = magicOf(c)?.slots ?? [];
  const top = slots.reduce((n, max, i) => (max ? i + 1 : n), 0);
  return c.cls === "bruxo" && c.level >= 11 ? Math.min(9, 6 + Math.floor((c.level - 11) / 2)) : top;
}

/** Magias que a subclasse do SRD dá sem a pessoa escolher. A do bruxo só entra na lista dele. */
export const grantedTo = (s: Spell, c: Who): boolean => c.cls !== "bruxo" && !c.subclass && c.level >= (s.granted?.[c.cls] ?? Infinity);

/** `any`: de qualquer classe, para Segredos mágicos, raça, talento ou o que o mestre deu. */
export function choosable(all: Spell[], c: Who, any = false): Spell[] {
  const magic = magicOf(c);
  const top = maxCircle(c);
  return all.filter((s) => {
    if (grantedTo(s, c)) return false;
    if (any) return s.level <= top;
    const mine = s.classes.includes(c.cls) || (c.cls === "bruxo" && !c.subclass && s.granted?.bruxo !== undefined);
    return mine && (s.level ? s.level <= top : (magic?.cantrips ?? 0) > 0);
  });
}

/** Quantas cabem. `prepara`: troca a cada descanso longo; `conhece`: troca ao subir de nível. */
export function allowance(c: Character): { cantrips: number; spells: number; how: "conhece" | "prepara" } {
  const magic = magicOf(c);
  const cantrips = magic?.cantrips ?? 0;
  if (magic?.known) return { cantrips, spells: magic.known, how: "conhece" };
  const ability = classOf(c.cls).casting?.ability;
  const mod = ability ? modOf(finalAbilities(c)[ability]) : 0;
  const levels = c.cls === "paladino" ? Math.floor(c.level / 2) : c.level;
  return { cantrips, spells: magic ? Math.max(1, levels + mod) : 0, how: "prepara" };
}

/** Quantas já foram escolhidas. Arcana mística não conta nas magias conhecidas do bruxo. */
export function chosenCount(picked: Spell[], c: Who): { cantrips: number; spells: number } {
  const counted = picked.filter((s) => !grantedTo(s, c));
  return { cantrips: counted.filter((s) => !s.level).length, spells: counted.filter((s) => s.level && !(c.cls === "bruxo" && s.level > 5)).length };
}

/** Quantas ainda cabem. */
export function roomLeft(all: Spell[], c: Character, ids: ReadonlySet<string>): { cantrips: number; spells: number } {
  const [room, have] = [allowance(c), chosenCount(all.filter((s) => ids.has(s.id)), c)];
  return { cantrips: Math.max(0, room.cantrips - have.cantrips), spells: Math.max(0, room.spells - have.spells) };
}

/** Um começo que serve a qualquer mesa, da mais certa para a menos: quem nunca conjurou não lê trezentas magias antes de jogar. */
export const STARTERS: Partial<Record<ClassId, readonly string[]>> = {
  bardo: ["vicious-mockery", "minor-illusion", "mage-hand", "light", "healing-word", "hideous-laughter", "thunderwave", "charm-person", "sleep", "heroism", "cure-wounds", "invisibility", "shatter", "hold-person", "suggestion", "lesser-restoration", "hypnotic-pattern", "dispel-magic", "fear"],
  bruxo: ["eldritch-blast", "minor-illusion", "mage-hand", "chill-touch", "hellish-rebuke", "burning-hands", "charm-person", "protection-from-evil-and-good", "misty-step", "hold-person", "invisibility", "shatter", "counterspell", "hypnotic-pattern", "fly"],
  clerigo: ["sacred-flame", "guidance", "light", "thaumaturgy", "spare-the-dying", "bless", "cure-wounds", "healing-word", "guiding-bolt", "shield-of-faith", "sanctuary", "inflict-wounds", "command", "detect-magic", "spiritual-weapon", "aid", "hold-person", "prayer-of-healing", "lesser-restoration", "silence", "spirit-guardians", "revivify", "mass-healing-word", "dispel-magic"],
  druida: ["produce-flame", "guidance", "shillelagh", "druidcraft", "entangle", "healing-word", "faerie-fire", "goodberry", "thunderwave", "cure-wounds", "speak-with-animals", "detect-magic", "moonbeam", "pass-without-trace", "flaming-sphere", "spike-growth", "barkskin", "call-lightning", "conjure-animals", "dispel-magic"],
  feiticeiro: ["fire-bolt", "mage-hand", "light", "shocking-grasp", "minor-illusion", "prestidigitation", "magic-missile", "shield", "burning-hands", "mage-armor", "sleep", "scorching-ray", "misty-step", "mirror-image", "invisibility", "fireball", "counterspell", "haste", "fly"],
  mago: ["fire-bolt", "mage-hand", "light", "ray-of-frost", "minor-illusion", "magic-missile", "shield", "mage-armor", "sleep", "burning-hands", "detect-magic", "feather-fall", "misty-step", "scorching-ray", "invisibility", "web", "hold-person", "mirror-image", "fireball", "counterspell", "haste", "fly", "lightning-bolt"],
  paladino: ["bless", "cure-wounds", "shield-of-faith", "divine-favor", "command", "heroism", "detect-magic", "aid", "branding-smite", "find-steed", "lesser-restoration", "revivify", "dispel-magic"],
  patrulheiro: ["hunters-mark", "cure-wounds", "goodberry", "fog-cloud", "longstrider", "pass-without-trace", "spike-growth", "silence", "lesser-restoration", "conjure-animals"],
};

/** O que falta para completar a conta, sem mexer no que a pessoa já escolheu. Um de cada círculo por vez, do maior para o menor. */
export function suggestSpells(all: Spell[], c: Character, picked: ReadonlySet<string>): string[] {
  const left = roomLeft(all, c, picked);
  const offered = new Map(choosable(all, c).map((s) => [s.id, s]));
  const order = (STARTERS[c.cls] ?? []).flatMap((id) => (picked.has(id) ? [] : (offered.get(id) ?? [])));
  const out = order.filter((s) => !s.level).slice(0, left.cantrips);
  const rows = Array.from({ length: maxCircle(c) }, (_, i) => order.filter((s) => s.level === maxCircle(c) - i));
  for (let i = 0; rows.some((r) => r[i]); i++) out.push(...rows.flatMap((r) => r[i] ?? []));
  const cantrips = out.filter((s) => !s.level);
  return [...cantrips, ...out.filter((s) => s.level).slice(0, left.spells)].map((s) => s.id);
}

/** O que a ficha mostra: as escolhidas e as que vêm de graça, por círculo. */
export const spellsOf = (all: Spell[], c: Character): Spell[] => all.filter((s) => c.spells?.includes(s.id) || grantedTo(s, c));

/** De onde o gasto pode sair: espaços do círculo da magia para cima, ou a arcana mística. */
export function castPools(c: Character, spent: Spent | undefined, s: Spell): { pool: Pool; circle: number; left: number }[] {
  if (!s.level) return [];
  return poolsOf(c).flatMap((pool) => {
    const slot = /^e(\d)$/.exec(pool.id)?.[1];
    const circle = slot ? Number(slot) : pool.id === `arcana${s.level}` ? s.level : 0;
    return circle >= s.level ? [{ pool, circle, left: leftOf(pool, spent) }] : [];
  });
}

/** A linha da tabela que vale: a maior que não passa de `at`. */
const reached = (table: Table, at: number): string | undefined => {
  const key = Object.keys(table)
    .map(Number)
    .filter((k) => k <= at)
    .sort((a, b) => b - a)[0];
  return key === undefined ? undefined : table[key];
};

/** "2d8 + MOD" vira "2d8+3" com o modificador de quem conjura. */
function withCaster(formula: string, mod: number): string {
  const tight = formula.replaceAll(" ", "");
  return tight.endsWith("+MOD") ? withMod(tight.slice(0, -"+MOD".length), mod) : tight;
}

/** Dano e cura desta magia neste círculo. `flat`: cura de valor fixo, que não se rola. */
export function rollsOf(s: Spell, c: Character, circle: number): { damage?: string; heal?: string; flat?: string } {
  const ability = classOf(c.cls).casting?.ability;
  const mod = ability ? modOf(finalAbilities(c)[ability]) : 0;
  const damage = (s.damage ?? [])
    .flatMap((d) => (d.byLevel ? (reached(d.byLevel, c.level) ?? []) : d.bySlot ? (reached(d.bySlot, circle) ?? []) : []))
    .map((f) => withCaster(f, mod))
    .join("+");
  const heal = s.heal && reached(s.heal, circle);
  return {
    ...(damage ? { damage } : {}),
    ...(heal ? (/d/.test(heal) ? { heal: withCaster(heal, mod) } : { flat: heal }) : {}),
  };
}
