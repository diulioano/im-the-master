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
