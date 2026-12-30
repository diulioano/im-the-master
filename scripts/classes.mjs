/**
 * Busca as classes, do nível 1 ao 20, na base que alimenta a dnd5eapi.co e
 * regrava shared/classes.gen.ts. Só números e nomes de características: o texto
 * em português mora em shared/classes.text.ts, e um teste cobra o que faltar.
 *
 *   node scripts/classes.mjs                 (baixa do GitHub)
 *   node scripts/classes.mjs <pasta>         (usa um clone de 5e-bits/5e-database)
 */
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const BASE = "https://raw.githubusercontent.com/5e-bits/5e-database/main/src/2014/en";
const folder = process.argv[2];
const load = async (name) => {
  const file = `5e-SRD-${name}.json`;
  if (folder) return JSON.parse(await readFile(join(folder, "src/2014/en", file), "utf8"));
  const res = await fetch(`${BASE}/${file}`);
  if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
  return res.json();
};

const IDS = { barbarian: "barbaro", bard: "bardo", warlock: "bruxo", cleric: "clerigo", druid: "druida", sorcerer: "feiticeiro", fighter: "guerreiro", rogue: "ladino", wizard: "mago", monk: "monge", paladin: "paladino", ranger: "patrulheiro" };
const ABILITY = { str: "for", dex: "des", con: "con", int: "int", wis: "sab", cha: "car" };
/** O que cada classe conta por nível e vale mostrar na ficha. */
const COUNTERS = {
  barbarian: { furias: "rage_count", danoFuria: "rage_damage_bonus" },
  bard: { inspiracao: "bardic_inspiration_die" },
  warlock: { invocacoes: "invocations_known" },
  cleric: { canalizar: "channel_divinity_charges" },
  druid: { formaNd: "wild_shape_max_cr" },
  sorcerer: { feiticaria: "sorcery_points", metamagias: "metamagic_known" },
  fighter: { surtos: "action_surges", indomavel: "indomitable_uses" },
  rogue: { furtivo: "sneak_attack" },
  wizard: { recuperacao: "arcane_recovery_levels" },
  monk: { ki: "ki_points", arteMarcial: "martial_arts", passo: "unarmored_movement" },
  paladin: { aura: "aura_range" },
  ranger: {},
};
/** Falhas da base, conferidas com o SRD 5.1. */
const SUBCLASS_FIX = { "supreme-healing": "life" };
const NOT_A_FEATURE = new Set(["metamagic-twinned-spell"]);

const [classes, levels, features] = await Promise.all(["Classes", "Levels", "Features"].map(load));

const out = {};
for (const [index, id] of Object.entries(IDS)) {
  const cls = classes.find((c) => c.index === index);
  const rows = levels.filter((l) => l.class.index === index && !l.subclass).sort((a, b) => a.level - b.level);
  if (!cls || rows.length !== 20) throw new Error(`${index}: esperava 20 níveis, vieram ${rows.length}`);
  const mine = features.filter((f) => f.class.index === index && !f.parent && !NOT_A_FEATURE.has(f.index));
  const isBump = (f) => f.index.includes("ability-score-improvement");
  const byLevel = (a, b) => a.level - b.level || a.index.localeCompare(b.index);
  const spell = (key) => rows.map((r) => r.spellcasting?.[key] ?? 0);
  const counters = Object.fromEntries(
    Object.entries(COUNTERS[index]).map(([name, key]) => [
      name,
      rows.map((r) => {
        const v = r.class_specific[key];
        return key === "sneak_attack" ? v.dice_count : key === "martial_arts" ? v.dice_value : (v ?? 0);
      }),
    ]),
  );
  out[id] = {
    hitDie: cls.hit_die,
    saves: cls.saving_throws.map((s) => ABILITY[s.index]),
    // A contagem pronta da base erra no ladino; a lista de características está certa.
    bumps: mine.filter(isBump).map((f) => f.level).sort((a, b) => a - b),
    features: mine.filter((f) => !isBump(f)).sort(byLevel).map((f) => ({ level: f.level, key: f.index, ...(f.subclass || SUBCLASS_FIX[f.index] ? { sub: true } : {}) })),
    ...(cls.spellcasting
      ? {
          slots: rows.map((r) => Array.from({ length: 9 }, (_, i) => r.spellcasting?.[`spell_slots_level_${i + 1}`] ?? 0).join("")),
          ...(spell("cantrips_known").some(Boolean) ? { cantrips: spell("cantrips_known") } : {}),
          ...(spell("spells_known").some(Boolean) ? { known: spell("spells_known") } : {}),
        }
      : {}),
    counters,
  };
}

const body = Object.entries(out)
  .map(([id, c]) => {
    const lines = Object.entries(c).map(([k, v]) => (k === "features" ? `    features: [\n${v.map((f) => `      ${JSON.stringify(f)},`).join("\n")}\n    ],` : `    ${k}: ${JSON.stringify(v)},`));
    return `  ${id}: {\n${lines.join("\n")}\n  },`;
  })
  .join("\n");
await writeFile(
  new URL("../shared/classes.gen.ts", import.meta.url),
  `/**
 * Gerado por scripts/classes.mjs. Não edite à mão.
 * Fonte: github.com/5e-bits/5e-database (MIT), a base da dnd5eapi.co, com o
 * conteúdo do SRD 5.1 (CC-BY-4.0, Wizards of the Coast).
 */
import type { Ability, ClassId } from "./srd";

export type ClassTable = {
  hitDie: number;
  saves: Ability[];
  /** Níveis em que o atributo aumenta. */
  bumps: number[];
  /** \`sub\`: vem da subclasse do SRD, não da classe. */
  features: { level: number; key: string; sub?: boolean }[];
  /** Um texto por nível; cada dígito é quantos espaços há do 1º ao 9º círculo. */
  slots?: string[];
  cantrips?: number[];
  known?: number[];
  /** Vinte valores cada, um por nível. */
  counters: Record<string, number[]>;
};

export const CLASS_TABLES: Record<ClassId, ClassTable> = {
${body}
};
`,
);
console.log(`shared/classes.gen.ts: ${Object.keys(out).length} classes, ${Object.values(out).reduce((n, c) => n + c.features.length, 0)} características`);
