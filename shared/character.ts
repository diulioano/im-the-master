import { z } from "zod";
import {
  ABILITIES,
  ARMOR_IDS,
  CLASS_IDS,
  RACE_IDS,
  SKILLS,
  SKILL_IDS,
  STANDARD_ARRAY,
  WEAPON_IDS,
  armorOf,
  classOf,
  raceOf,
  weaponOf,
  type Abilities,
  type Ability,
  type ClassId,
  type RaceId,
  type SkillId,
  type WeaponId,
  strikeOf,
  type Strike,
} from "./srd";
import { bumpsOf, counterOf, expertiseOf } from "./classes";
import { addUp, isDice } from "./dice";
import { ITEMS_MAX, ItemSchema } from "./items";

/** Cores de lápis para o recorte do personagem. */
export const PENCILS = ["#e23b3b", "#f08a24", "#f2c230", "#43a047", "#17a398", "#2f6fde", "#7a4fd0", "#d9468f"] as const;

export const GOLD_MAX = 999_999;
export const DAMAGE_TYPES = ["cortante", "perfurante", "concussão", "fogo", "frio", "elétrico", "trovejante", "ácido", "veneno", "necrótico", "radiante", "psíquico", "energia"] as const;
export type DamageType = (typeof DAMAGE_TYPES)[number];
const dice = z.string().trim().refine(isDice, "Escreva os dados assim: 1d6.");
/** Arma com nome ou magia própria, ou um ataque que o livro não tem. O que não for dito vem da arma do livro. */
export const ArmSchema = z.object({
  /** A arma do SRD de que esta é feita: dá o alcance, o dado, o tipo e o atributo. */
  base: z.enum(WEAPON_IDS),
  name: z.string().trim().min(1).max(30).optional(),
  /** Soma no acerto e no dano. */
  bonus: z.number().int().min(1).max(3).optional(),
  /** Soma só no acerto: estilo de luta, falta de proficiência. */
  hit: z.number().int().min(-10).max(10).optional(),
  extra: z.object({ dice, type: z.enum(DAMAGE_TYPES) }).optional(),
  die: dice.optional(),
  type: z.enum(DAMAGE_TYPES).optional(),
  ability: z.enum(ABILITIES).optional(),
});
export type Arm = z.infer<typeof ArmSchema>;
export const ARMS_MAX = 6;
export const armName = (a: Arm): string => a.name ?? `${weaponOf(a.base).name}${a.bonus ? ` +${a.bonus}` : ""}`;

/** Acima de 20 só com item mágico; o SRD para em 30. */
const score = z.number().int().min(1).max(30);
const abilitiesSchema = z.object({ for: score, des: score, con: score, int: score, sab: score, car: score });

export const CharacterSchema = z.object({
  name: z.string().trim().min(1, "Dê um nome ao personagem.").max(40),
  race: z.enum(RACE_IDS),
  cls: z.enum(CLASS_IDS),
  level: z.number().int().min(1).max(20),
  color: z.enum(PENCILS),
  /** Valores antes do bônus de raça. */
  base: abilitiesSchema,
  /** Onde caem os +1 livres (meio-elfo). */
  freeBonus: z.array(z.enum(ABILITIES)).max(2),
  skills: z.array(z.enum(SKILL_IDS)).max(18),
  /** Perícias com a proficiência em dobro. */
  expertise: z.array(z.enum(SKILL_IDS)).max(8).optional(),
  /** Só o nome: o site conhece as regras de uma subclasse por classe, a do SRD. Sem o campo, é ela. */
  subclass: z.string().trim().min(1).max(40).optional(),
  background: z.string().trim().min(1).max(40).optional(),
  /** Talentos pegos no lugar de um aumento de atributo. Só o nome: a conta deles é da pessoa. */
  feats: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
  /** Acertados à mão, no lugar da conta do site: PV rolados, item mágico. */
  fixed: z.object({ maxHp: z.number().int().min(1).max(999).optional(), ac: z.number().int().min(1).max(40).optional() }).optional(),
  armor: z.enum(ARMOR_IDS),
  shield: z.boolean(),
  weapons: z.array(z.enum(WEAPON_IDS)).max(6),
  /** As que não estão no livro, ou estão com algo a mais. */
  arms: z.array(ArmSchema).max(ARMS_MAX).optional(),
  /** A mochila. Depois que a ficha existe, só os comandos `item.*` mexem aqui: ver `ficha.salvar`. */
  items: z.array(ItemSchema).max(ITEMS_MAX).optional(),
  /** Magias escolhidas, pelo id da base (shared/spells.gen.json). As da subclasse do SRD não entram aqui. */
  spells: z.array(z.string().regex(/^[a-z0-9-]+$/).max(60)).max(100).optional(),
  hp: z.number().int().min(0).max(999),
  tempHp: z.number().int().min(0).max(999),
  gold: z.number().int().min(0).max(GOLD_MAX),
  notes: z.string().max(4000),
});
export type Character = z.infer<typeof CharacterSchema>;

/** O que os colegas de mesa enxergam quando as fichas não estão abertas. */
export type CharacterSummary = Pick<Character, "name" | "race" | "cls" | "level" | "color">;

export const summaryOf = (c: Character): CharacterSummary => ({ name: c.name, race: c.race, cls: c.cls, level: c.level, color: c.color });

export const modOf = (value: number): number => Math.floor((value - 10) / 2);
export const proficiencyOf = (level: number): number => 2 + Math.floor((level - 1) / 4);

export function finalAbilities(c: Pick<Character, "base" | "race" | "freeBonus" | "cls" | "level">): Abilities {
  const race = raceOf(c.race);
  const out = { ...c.base };
  for (const a of ABILITIES) out[a] += race.bonus[a] ?? 0;
  for (const a of c.freeBonus.slice(0, race.freeBonus ?? 0)) out[a] += 1;
  // Bônus de raça para em 20. Valor que já veio maior é de item, e fica como está.
  for (const a of ABILITIES) out[a] = Math.min(Math.max(20, c.base[a]), out[a]);
  if (c.cls === "barbaro" && c.level === 20) for (const a of ["for", "con"] as const) out[a] = Math.max(out[a], Math.min(24, out[a] + 4));
  return out;
}

export type AttackLine = { id: WeaponId; name: string; hit: number; damage: string; type: string; /** Dano que não é de lâmina nem de pancada: dá a cor do golpe. */ magic?: DamageType; strike: Strike; /** Metros; 0 = só à distância. */ reach: number; range?: readonly [number, number]; note?: string };
export type Derived = {
  abilities: Abilities;
  mods: Abilities;
  proficiency: number;
  maxHp: number;
  ac: number;
  initiative: number;
  speed: number;
  passivePerception: number;
  saves: Record<Ability, { mod: number; proficient: boolean }>;
  skills: Record<SkillId, { mod: number; proficient: boolean; expert: boolean }>;
  attacks: AttackLine[];
  spell?: { ability: Ability; dc: number; attack: number };
};

const PHYSICAL: ReadonlySet<string> = new Set(["cortante", "perfurante", "concussão"] satisfies DamageType[]);
/** Tudo que o site calcula sozinho a partir das escolhas da ficha. */
export function derive(c: Character): Derived {
  const race = raceOf(c.race);
  const cls = classOf(c.cls);
  const abilities = finalAbilities(c);
  const mods = Object.fromEntries(ABILITIES.map((a) => [a, modOf(abilities[a])])) as Abilities;
  const proficiency = proficiencyOf(c.level);

  const perLevel = Math.max(1, cls.hitDie / 2 + 1 + mods.con);
  // Escama de dragão é da linhagem dracônica, não de todo feiticeiro.
  const draconic = c.cls === "feiticeiro" && !c.subclass;
  const bonusHp = (race.hpPerLevel ?? 0) + (draconic ? 1 : 0);
  const maxHp = c.fixed?.maxHp ?? Math.max(1, cls.hitDie + mods.con) + perLevel * (c.level - 1) + bonusHp * c.level;

  const armor = armorOf(c.armor);
  let ac = armor.base + Math.min(mods.des, armor.maxDex ?? Infinity);
  if (c.armor === "nenhuma") {
    if (c.cls === "barbaro") ac = 10 + mods.des + mods.con;
    if (c.cls === "monge" && !c.shield) ac = 10 + mods.des + mods.sab;
    if (draconic) ac = 13 + mods.des;
  }
  if (armor.maxDex === 0) ac = armor.base;
  if (c.shield) ac += 2;
  if (c.fixed?.ac) ac = c.fixed.ac;

  let speed = race.speed;
  if (c.cls === "monge" && c.armor === "nenhuma" && !c.shield) speed += (counterOf("monge", "passo", c.level) / 10) * 3;
  if (c.cls === "barbaro" && c.level >= 5 && armor.maxDex !== 0) speed += 3;

  const proficient = new Set<SkillId>([...(race.skills ?? []), ...c.skills]);
  const expert = new Set<SkillId>(c.expertise);
  const jack = c.cls === "bardo" && c.level >= 2 ? Math.floor(proficiency / 2) : 0;
  const skills = Object.fromEntries(
    SKILL_IDS.map((id) => {
      const has = proficient.has(id);
      const twice = has && expert.has(id);
      return [id, { mod: mods[SKILLS[id].ability] + (twice ? proficiency * 2 : has ? proficiency : jack), proficient: has, expert: twice }];
    }),
  ) as Derived["skills"];
  const saves = Object.fromEntries(
    ABILITIES.map((a) => {
      const late = (c.cls === "monge" && c.level >= 14) || (c.cls === "ladino" && c.level >= 15 && a === "sab");
      const has = cls.saves.includes(a) || late;
      return [a, { mod: mods[a] + (has ? proficiency : 0), proficient: has }];
    }),
  ) as Derived["saves"];

  const attacks = [...(c.arms ?? []), ...c.weapons.map((base): Arm => ({ base }))].map((arm): AttackLine => {
    const { base: id, bonus = 0, extra } = arm;
    const w = weaponOf(id);
    const monk = c.cls === "monge" && (id === "desarmado" || id === "bordao" || id === "espadacurta");
    const finesse = w.ability === "acuidade" || monk;
    const mod = arm.ability ? mods[arm.ability] : finesse ? Math.max(mods.for, mods.des) : mods[w.ability as "for" | "des"];
    const die = arm.die ?? (id === "desarmado" && c.cls === "monge" ? `1d${counterOf("monge", "arteMarcial", c.level)}` : w.die);
    const type = arm.type ?? w.damage;
    const magic = [extra?.type, arm.type].find((t) => t && !PHYSICAL.has(t));
    // "Versátil 1d10" deixa de valer quando o dado é outro.
    const note = w.note && !(arm.die && w.versatileDie) ? { note: w.note } : {};
    return {
      id,
      name: armName(arm),
      hit: mod + proficiency + bonus + (arm.hit ?? 0),
      damage: addUp([die, ...(extra ? [extra.dice] : [])], mod + bonus)!,
      type: extra && extra.type !== type ? `${type} e ${extra.type}` : type,
      ...(magic ? { magic } : {}),
      strike: strikeOf(PHYSICAL.has(type) ? { ...w, damage: type } : w),
      reach: w.ranged ? 0 : 1.5,
      ...(w.range ? { range: w.range } : {}),
      ...note,
    };
  });

  const casting = cls.casting && c.level >= cls.casting.from ? cls.casting : undefined;
  return {
    abilities,
    mods,
    proficiency,
    maxHp,
    ac,
    initiative: mods.des + jack,
    speed,
    passivePerception: 10 + skills.percepcao.mod,
    saves,
    skills,
    attacks,
    ...(casting ? { spell: { ability: casting.ability, dc: 8 + proficiency + mods[casting.ability], attack: proficiency + mods[casting.ability] } } : {}),
  };
}

/** `own`: a lista da classe. `free`: quantas podem vir de qualquer lugar (antecedente, raça, colégio). */
export type SkillRules = { given: SkillId[]; own: SkillId[]; count: number; free: number };
export function skillRules(c: Pick<Character, "race" | "cls" | "level" | "subclass">): SkillRules {
  const r = raceOf(c.race);
  const k = classOf(c.cls);
  const given = [...(r.skills ?? [])];
  const own = (k.skills === "todas" ? SKILL_IDS : k.skills).filter((s) => !given.includes(s));
  const lore = c.cls === "bardo" && c.level >= 3 && !c.subclass ? 3 : 0;
  return { given, own, count: k.skillCount, free: BACKGROUND_SKILLS + (r.freeSkills ?? 0) + lore };
}
/** Todo antecedente dá duas perícias. */
export const BACKGROUND_SKILLS = 2;

/** Quantas faltam. As da classe enchem primeiro a conta dela; o que passa ou vem de fora gasta as livres. `free` negativo: passou. */
export function skillsLeft({ own, count, free }: SkillRules, chosen: SkillId[]): { own: number; free: number } {
  const inside = Math.min(count, chosen.filter((s) => own.includes(s)).length);
  return { own: count - inside, free: free - (chosen.length - inside) };
}

/** Quanto anotar antes do bônus de raça para a ficha fechar nestes valores. */
export function baseFor(c: Pick<Character, "base" | "race" | "freeBonus" | "cls" | "level">, want: Partial<Abilities>): Abilities {
  const out = { ...c.base };
  for (const a of ABILITIES) {
    const target = want[a];
    if (target === undefined) continue;
    let miss = Infinity;
    for (let base = 1; base <= 30; base++) {
      const off = Math.abs(finalAbilities({ ...c, base: { ...c.base, [a]: base } })[a] - target);
      if (off < miss) [out[a], miss] = [base, off];
    }
  }
  return out;
}

const sum = (base: Abilities): number => ABILITIES.reduce((n, a) => n + base[a], 0);
type Scores = Pick<Character, "base" | "cls" | "level"> & { feats?: readonly string[] | undefined };
/** Pontos de atributo que vieram com os níveis e ainda não foram somados. `from`: a ficha antes de mexer. */
export function pointsLeft(c: Scores, from?: Scores): number {
  const came = bumpsOf(c) - (from ? bumpsOf(from) : 0);
  // Cada talento ficou no lugar de um aumento.
  const feats = (c.feats?.length ?? 0) - (from?.feats?.length ?? 0);
  const spent = sum(c.base) - (from ? sum(from.base) : STANDARD_ARRAY.reduce((n, v) => n + v, 0)) + feats * 2;
  return Math.max(0, came * 2 - spent);
}
/** Soma os pontos no que a classe mais usa, sem passar de 20. */
export function spendPoints(c: Character, points: number): Abilities {
  const base = { ...c.base };
  for (const a of classOf(c.cls).priority) while (points > 0 && finalAbilities({ ...c, base })[a] < 20) base[a]++, points--;
  return base;
}

/** Ficha pronta para jogar com as escolhas padrão da raça e da classe. */
export function draftCharacter(name: string, race: RaceId, cls: ClassId, color: Character["color"], level = 1): Character {
  const k = classOf(cls);
  const base = Object.fromEntries(k.priority.map((a, i) => [a, STANDARD_ARRAY[i]!])) as Abilities;
  const r = raceOf(race);
  const freeBonus = r.freeBonus ? k.priority.filter((a) => !r.bonus[a]).slice(0, r.freeBonus) : [];
  const { given, own, count, free } = skillRules({ race, cls, level });
  // Começa pelo que a classe faz bem.
  const best = (list: SkillId[]) => [...list].sort((a, b) => k.priority.indexOf(SKILLS[a].ability) - k.priority.indexOf(SKILLS[b].ability));
  const first = best(own).slice(0, count);
  const rest = best(SKILL_IDS.filter((s) => !given.includes(s) && !first.includes(s)));
  const skills = [...first, ...rest.slice(0, free)];
  const expertise = skills.slice(0, expertiseOf({ cls, level }));
  const c: Character = {
    name,
    race,
    cls,
    level,
    color,
    base,
    freeBonus,
    skills,
    ...(expertise.length ? { expertise } : {}),
    armor: k.armor,
    shield: k.shield ?? false,
    weapons: [...k.weapons],
    hp: 1,
    tempHp: 0,
    gold: 10,
    notes: "",
  };
  return { ...c, hp: derive(c).maxHp };
}
