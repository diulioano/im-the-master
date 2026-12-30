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
import { withMod } from "./dice";

/** Cores de lápis para o recorte do personagem. */
export const PENCILS = ["#e23b3b", "#f08a24", "#f2c230", "#43a047", "#17a398", "#2f6fde", "#7a4fd0", "#d9468f"] as const;

const score = z.number().int().min(1).max(20);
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
  armor: z.enum(ARMOR_IDS),
  shield: z.boolean(),
  weapons: z.array(z.enum(WEAPON_IDS)).max(6),
  hp: z.number().int().min(0).max(999),
  tempHp: z.number().int().min(0).max(999),
  gold: z.number().int().min(0).max(999_999),
  notes: z.string().max(4000),
});
export type Character = z.infer<typeof CharacterSchema>;

/** O que os colegas de mesa enxergam quando as fichas não estão abertas. */
export type CharacterSummary = Pick<Character, "name" | "race" | "cls" | "level" | "color">;

export const summaryOf = (c: Character): CharacterSummary => ({ name: c.name, race: c.race, cls: c.cls, level: c.level, color: c.color });

export const modOf = (value: number): number => Math.floor((value - 10) / 2);
export const proficiencyOf = (level: number): number => 2 + Math.floor((level - 1) / 4);

export function finalAbilities(c: Pick<Character, "base" | "race" | "freeBonus">): Abilities {
  const race = raceOf(c.race);
  const out = { ...c.base };
  for (const a of ABILITIES) out[a] += race.bonus[a] ?? 0;
  for (const a of c.freeBonus.slice(0, race.freeBonus ?? 0)) out[a] += 1;
  for (const a of ABILITIES) out[a] = Math.min(20, out[a]);
  return out;
}

export type AttackLine = { id: WeaponId; name: string; hit: number; damage: string; type: string; strike: Strike; /** Metros; 0 = só à distância. */ reach: number; range?: readonly [number, number]; note?: string };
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
  skills: Record<SkillId, { mod: number; proficient: boolean }>;
  attacks: AttackLine[];
  spell?: { ability: Ability; dc: number; attack: number };
};

/** Tudo que o site calcula sozinho a partir das escolhas da ficha. */
export function derive(c: Character): Derived {
  const race = raceOf(c.race);
  const cls = classOf(c.cls);
  const abilities = finalAbilities(c);
  const mods = Object.fromEntries(ABILITIES.map((a) => [a, modOf(abilities[a])])) as Abilities;
  const proficiency = proficiencyOf(c.level);

  const perLevel = Math.max(1, cls.hitDie / 2 + 1 + mods.con);
  const bonusHp = (race.hpPerLevel ?? 0) + (c.cls === "feiticeiro" ? 1 : 0);
  const maxHp = Math.max(1, cls.hitDie + mods.con) + perLevel * (c.level - 1) + bonusHp * c.level;

  const armor = armorOf(c.armor);
  let ac = armor.base + Math.min(mods.des, armor.maxDex ?? Infinity);
  if (c.armor === "nenhuma") {
    if (c.cls === "barbaro") ac = 10 + mods.des + mods.con;
    if (c.cls === "monge" && !c.shield) ac = 10 + mods.des + mods.sab;
    if (c.cls === "feiticeiro") ac = 13 + mods.des;
  }
  if (armor.maxDex === 0) ac = armor.base;
  if (c.shield) ac += 2;

  const proficient = new Set<SkillId>([...(race.skills ?? []), ...c.skills]);
  const jack = c.cls === "bardo" && c.level >= 2 ? Math.floor(proficiency / 2) : 0;
  const skills = Object.fromEntries(
    SKILL_IDS.map((id) => {
      const has = proficient.has(id);
      return [id, { mod: mods[SKILLS[id].ability] + (has ? proficiency : jack), proficient: has }];
    }),
  ) as Derived["skills"];
  const saves = Object.fromEntries(
    ABILITIES.map((a) => {
      const has = cls.saves.includes(a);
      return [a, { mod: mods[a] + (has ? proficiency : 0), proficient: has }];
    }),
  ) as Derived["saves"];

  const attacks = c.weapons.map((id): AttackLine => {
    const w = weaponOf(id);
    const monk = c.cls === "monge" && (id === "desarmado" || id === "bordao" || id === "espadacurta");
    const finesse = w.ability === "acuidade" || monk;
    const mod = finesse ? Math.max(mods.for, mods.des) : mods[w.ability as "for" | "des"];
    const die = id === "desarmado" && c.level >= 5 ? "1d6" : w.die;
    return { id, name: w.name, hit: mod + proficiency, damage: withMod(die, mod), type: w.damage, strike: strikeOf(w), reach: w.ranged ? 0 : 1.5, ...(w.range ? { range: w.range } : {}), ...(w.note ? { note: w.note } : {}) };
  });

  const casting = cls.casting && c.level >= cls.casting.from ? cls.casting : undefined;
  return {
    abilities,
    mods,
    proficiency,
    maxHp,
    ac,
    initiative: mods.des + jack,
    speed: race.speed,
    passivePerception: 10 + skills.percepcao.mod,
    saves,
    skills,
    attacks,
    ...(casting ? { spell: { ability: casting.ability, dc: 8 + proficiency + mods[casting.ability], attack: proficiency + mods[casting.ability] } } : {}),
  };
}

export function skillChoices(race: RaceId, cls: ClassId): { count: number; options: SkillId[] } {
  const r = raceOf(race);
  const k = classOf(cls);
  const given = new Set<SkillId>(r.skills ?? []);
  // Quem ganha perícias livres da raça pode escolher qualquer uma.
  const options = k.skills === "todas" || r.freeSkills ? SKILL_IDS : k.skills;
  return { count: k.skillCount + (r.freeSkills ?? 0), options: options.filter((s) => !given.has(s)) };
}

/** Ficha pronta para jogar com as escolhas padrão da raça e da classe. */
export function draftCharacter(name: string, race: RaceId, cls: ClassId, color: Character["color"], level = 1): Character {
  const k = classOf(cls);
  const base = Object.fromEntries(k.priority.map((a, i) => [a, STANDARD_ARRAY[i]!])) as Abilities;
  const r = raceOf(race);
  const freeBonus = r.freeBonus ? k.priority.filter((a) => !r.bonus[a]).slice(0, r.freeBonus) : [];
  const { count, options } = skillChoices(race, cls);
  const c: Character = {
    name,
    race,
    cls,
    level,
    color,
    base,
    freeBonus,
    skills: options.slice(0, count),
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
