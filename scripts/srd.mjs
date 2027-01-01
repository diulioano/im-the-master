/**
 * Monta a base do SRD 5.1 em português, em public/srd/, um arquivo por assunto.
 * A estrutura e os números vêm da 5e-database (MIT), num commit fixo; o texto
 * em português mora em scripts/srd-pt/, indexado pelo trecho em inglês.
 *
 *   node scripts/srd.mjs                  grava public/srd/*.json e as versões enxutas de shared/ (spells.gen.json e items.gen.json)
 *   node scripts/srd.mjs --faltam x.json  grava o que ainda não tem tradução
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";

const COMMIT = "a6212beb4b278917c2cff41c2b04c4ef4f3e0d6f";
const BASE = `https://raw.githubusercontent.com/5e-bits/5e-database/${COMMIT}/src/2014/en`;
const root = new URL("..", import.meta.url);

export const FILES = {
  "Ability-Scores": "atributos",
  Alignments: "tendencias",
  Backgrounds: "antecedentes",
  Classes: "classes",
  Conditions: "condicoes",
  "Damage-Types": "tipos-de-dano",
  "Equipment-Categories": "categorias-de-equipamento",
  Equipment: "equipamentos",
  Feats: "talentos",
  Features: "caracteristicas",
  Languages: "idiomas",
  Levels: "niveis",
  "Magic-Items": "itens-magicos",
  "Magic-Schools": "escolas-de-magia",
  Monsters: "monstros",
  Proficiencies: "proficiencias",
  Races: "racas",
  "Rule-Sections": "secoes-de-regras",
  Rules: "regras",
  Skills: "pericias",
  Spells: "magias",
  Subclasses: "subclasses",
  Subraces: "sub-racas",
  Traits: "tracos",
  "Weapon-Properties": "propriedades-de-armas",
};

/** Endereços e carimbos da API: não são conteúdo. */
const DROP = new Set(["url", "updated_at", "image"]);
/** Chaves cujo texto aparece para quem lê. O resto são códigos, e ficam como estão. */
const TEXT = new Set([
  "name", "action_name", "full_name", "desc", "higher_level", "material", "range", "duration", "casting_time",
  "size", "alignment", "subtype", "languages", "script", "typical_speakers", "size_description", "language_desc", "age",
  "special", "weapon_category", "weapon_range", "category_range", "armor_category", "tool_category", "vehicle_category",
  "capacity", "unit", "damage_resistances", "damage_immunities", "damage_vulnerabilities", "string", "subclass_flavor",
  "attack_type", "notes", "options", "count",
]);
/** Nestes, `type` é o que a pessoa lê (dragão, armadura, idioma exótico). Nos demais é código. */
const TYPED = new Set(["Monsters", "Proficiencies", "Languages"]);

/** Distâncias seguem a conta da mesa (5 pés são 1,5 m), e uma libra é meio quilo. */
const times = (n, by) => Math.round(n * by * 1000) / 1000;
const feet = (s) => {
  const m = /^(\d+) ?(?:ft\.?|feet|foot)$/.exec(s);
  return m ? `${String(times(Number(m[1]), 0.3)).replace(".", ",")} m` : null;
};

/** Os números com unidade, achados pela chave e pela de quem os guarda. */
function metric(n, key, parent, holder) {
  if (key === "weight") return times(n, 0.5);
  if (key === "aura_range" || key === "speed" || parent === "range" || parent === "throw_range") return times(n, 0.3);
  if (key === "size" && parent === "area_of_effect") return times(n, 0.3);
  if (key === "quantity" && parent === "speed") return times(n, /mph/.test(holder.unit) ? 1.5 : 0.3);
  return n;
}
export const idOf = (en) => createHash("sha1").update(en).digest("hex").slice(0, 10);

/** Percorre o item e troca cada texto pelo que `say` devolver. */
function walk(value, key, file, say, top, parent = "", holder = null) {
  if (typeof value === "number") return metric(value, key, parent, holder);
  if (typeof value === "string") {
    const shown = TEXT.has(key) || (key === "speed") || (top && key === "type" && TYPED.has(file));
    if (!shown || !/[a-z]{2}/i.test(value)) return value;
    return feet(value) ?? say(value, key);
  }
  if (Array.isArray(value)) return value.map((v) => walk(v, key, file, say, false, parent, holder));
  if (!value || typeof value !== "object") return value;
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (DROP.has(k)) continue;
    // Deslocamentos e sentidos guardam o texto em chaves próprias (walk, fly, darkvision).
    const inner = (key === "speed" || key === "senses") && typeof v === "string" ? "speed" : k;
    out[k] = walk(v, inner, file, say, top === null, key, value);
    if (k === "name" && typeof v === "string") out.name_en = v;
  }
  return out;
}

/** O mesmo inglês com outro sentido num arquivo: "Light" é a propriedade (Leve) e o truque (Luz). */
const BY_FILE = { Spells: { Light: "Luz" } };

async function load(name) {
  const file = `5e-SRD-${name}.json`;
  const res = await fetch(`${BASE}/${file}`);
  if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
  return res.json();
}

async function dictionary() {
  const dir = new URL("scripts/srd-pt/", root);
  const names = await readdir(dir).catch(() => []);
  const all = {};
  for (const n of names.sort()) if (n.endsWith(".json")) Object.assign(all, JSON.parse(await readFile(new URL(n, dir), "utf8")));
  return all;
}

const local = process.argv.includes("--local");
const missing = new Map();
const built = {};
if (local) {
  for (const target of Object.values(FILES)) built[target] = JSON.parse(await readFile(new URL(`public/srd/${target}.json`, root), "utf8"));
} else {
  const pt = await dictionary();
  for (const [source, target] of Object.entries(FILES)) {
    const items = await load(source);
    built[target] = items.map((item) =>
      walk(item, "", source, (en, key) => {
        const id = idOf(en);
        const own = BY_FILE[source]?.[en];
        if (own) return own;
        if (pt[id] === undefined && !missing.has(id)) missing.set(id, { id, key, file: source, en });
        return pt[id] ?? en;
      }, null),
    );
  }
}

/** As magias no formato que a ficha usa: só o que ela mostra e rola. Ver shared/spells.ts. */
function grimoire({ magias, subclasses }) {
  const CLS = { barbarian: "barbaro", bard: "bardo", warlock: "bruxo", cleric: "clerigo", druid: "druida", sorcerer: "feiticeiro", fighter: "guerreiro", rogue: "ladino", wizard: "mago", monk: "monge", paladin: "paladino", ranger: "patrulheiro" };
  const ABILITY = { str: "for", dex: "des", con: "con", int: "int", wis: "sab", cha: "car" };
  const SHAPE = { sphere: "circulo", cylinder: "circulo", cube: "quadrado", cone: "cone", line: "linha" };
  // Aqui o cubo é o tamanho do objeto ou do pedaço que a magia alcança, não um lugar do mapa.
  const NO_AREA = new Set(["disintegrate", "teleport", "creation", "conjure-elemental", "magnificent-mansion"]);
  // Dez cubos de 3 m postos como a pessoa quiser: no mapa vira um quadrado de tamanho parecido.
  const SIDE = { "fire-storm": 9 };
  const PHYSICAL = new Set(["bludgeoning", "piercing", "slashing"]);
  // Vida e Devoção vêm sempre preparadas; o Ínfero só aumenta a lista do bruxo. Os círculos da Terra dependem do terreno.
  const granted = (index) => {
    const out = {};
    for (const sub of subclasses.filter((x) => ["life", "devotion", "fiend"].includes(x.index))) {
      const g = sub.spells.find((x) => x.spell.index === index);
      if (g) out[CLS[sub.class.index]] = Number(g.prerequisites[0].index.split("-")[1]);
    }
    return out;
  };
  return magias
    .map((s) => {
      // Numa Coluna de chamas, "4d6 OR 5d6" é a escolha de qual metade sobe; a ficha usa a primeira.
      const first = (table) => Object.fromEntries(Object.entries(table).map(([k, v]) => [k, v.split(" OR ")[0]]));
      const damage = (s.damage ?? []).filter((d) => d.damage_at_slot_level || d.damage_at_character_level);
      const types = (s.damage ?? []).map((d) => d.damage_type?.index).filter(Boolean);
      const damageType = types.find((t) => !PHYSICAL.has(t)) ?? types[0];
      const area = NO_AREA.has(s.index) ? undefined : s.area_of_effect;
      const size = SIDE[s.index] ?? area?.size;
      const gift = granted(s.index);
      return {
        id: s.index,
        name: s.name,
        en: s.name_en,
        level: s.level,
        school: s.school.name,
        classes: s.classes.map((c) => CLS[c.index]),
        ...(Object.keys(gift).length ? { granted: gift } : {}),
        time: s.casting_time,
        range: s.range,
        duration: s.duration,
        components: s.components.join(", ") + (s.material ? ` (${s.material.replace(/\.$/, "")})` : ""),
        ...(s.concentration ? { concentration: true } : {}),
        ...(s.ritual ? { ritual: true } : {}),
        text: [...s.desc, ...(s.higher_level ?? [])],
        ...(s.attack_type ? { attack: true } : {}),
        ...(s.attack_type === "corpo a corpo" ? { melee: true } : {}),
        ...(s.dc ? { save: ABILITY[s.dc.dc_type.index] } : {}),
        ...(area && size <= 36 ? { area: { shape: SHAPE[area.type], size } } : {}),
        ...(damage.length ? { damage: damage.map((d) => (d.damage_at_character_level ? { byLevel: first(d.damage_at_character_level) } : { bySlot: first(d.damage_at_slot_level) })) } : {}),
        ...(damageType ? { damageType } : {}),
        ...(s.heal_at_slot_level ? { heal: s.heal_at_slot_level } : {}),
      };
    })
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, "pt-BR"));
}

/** Equipamento e itens mágicos no formato que a mochila usa. Ver shared/items.ts. */
function trove({ equipamentos, "itens-magicos": magicos }) {
  const kg = (e) => (e.weight ? { kg: e.weight } : {});
  const KIND = { weapon: "Armas e armaduras", armor: "Armas e armaduras", tools: "Ferramentas", "mounts-and-vehicles": "Montarias", "adventuring-gear": "Aventura" };
  const sentence = (parts) => parts.filter(Boolean).join(", ");
  const stat = (e) => {
    if (e.damage) return sentence([`${e.damage.damage_dice} ${e.damage.damage_type.name.toLowerCase()}`, e.two_handed_damage && `${e.two_handed_damage.damage_dice} em duas mãos`, ...e.properties.filter((p) => !["monk", "versatile"].includes(p.index)).map((p) => p.name.toLowerCase())]);
    if (e.armor_class) return sentence([`${e.armor_category === "Escudo" ? "+" : ""}${e.armor_class.base} de CA${e.armor_class.dex_bonus ? ` + DES${e.armor_class.max_bonus ? ` (até ${e.armor_class.max_bonus})` : ""}` : ""}`, e.str_minimum && `Força ${e.str_minimum}`, e.stealth_disadvantage && "desvantagem em Furtividade"]);
    if (e.vehicle_category) return sentence([e.speed && `anda ${String(e.speed.quantity).replace(".", ",")} ${e.speed.unit}`, e.capacity && `carrega ${e.capacity}`]);
    return "";
  };
  const gear = equipamentos.map((e) => ({
    name: e.name,
    en: e.name_en,
    kind: e.contents?.length ? "Pacotes" : KIND[e.equipment_category.index],
    cost: `${e.cost.quantity.toLocaleString("pt-BR")} ${e.cost.unit}`,
    ...kg(e),
    ...(stat(e) ? { stat: stat(e) } : {}),
    text: [...(e.desc ?? []), ...(e.special ?? [])],
    // "O kit tem dez usos": o único equipamento comum que conta uso.
    ...(e.index === "healers-kit" ? { charges: 10 } : {}),
    ...(e.quantity ? { lot: e.quantity } : {}),
    ...(e.contents?.length ? { pack: e.contents.map((c) => [c.item.name, c.quantity]) } : {}),
  }));
  // Quem tem variantes é só o título delas: na mochila entra a "Munição +1", não a "+1, +2 ou +3".
  const magic = magicos.filter((m) => !m.variants.length).map((m) => {
    const [line, ...text] = m.desc;
    const said = text.join(" ");
    const charges = /(?:tem|com|possui) (\d+) (?:cargas|contas|usos)/.exec(said)?.[1];
    const heal = m.equipment_category.index === "potion" && /recupera (\d+d\d+(?: \+ \d+)?) pontos de vida/.exec(said)?.[1];
    return {
      name: m.name,
      en: m.name_en,
      kind: ["potion", "scroll"].includes(m.equipment_category.index) ? "Poções e pergaminhos" : "Mágicos",
      rarity: m.rarity.name.toLowerCase(),
      stat: line,
      text,
      ...(charges ? { charges: Number(charges) } : {}),
      ...(heal ? { heal: heal.replace(/ /g, "") } : {}),
    };
  });
  return [...gear, ...magic].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

/** O que a tela lê sem passar por public/srd/: entra no pacote do site, e por isso existe também na demonstração. */
const lean = async () => {
  await writeFile(new URL("shared/spells.gen.json", root), `${JSON.stringify(grimoire(built))}\n`);
  await writeFile(new URL("shared/items.gen.json", root), `${JSON.stringify(trove(built))}\n`);
};

const at = process.argv.indexOf("--faltam");
if (at > 0) {
  await writeFile(process.argv[at + 1], JSON.stringify([...missing.values()]));
  console.log(`${missing.size} trechos sem tradução`);
} else if (local) {
  await lean();
  console.log("shared/spells.gen.json e shared/items.gen.json atualizados a partir de public/srd/");
} else {
  if (missing.size) throw new Error(`${missing.size} trechos sem tradução. Rode com --faltam para ver quais.`);
  await mkdir(new URL("public/srd/", root), { recursive: true });
  for (const [name, items] of Object.entries(built)) await writeFile(new URL(`public/srd/${name}.json`, root), `${JSON.stringify(items)}\n`);
  await lean();
  console.log(`${Object.keys(built).length} arquivos em public/srd/, shared/spells.gen.json e shared/items.gen.json`);
}
