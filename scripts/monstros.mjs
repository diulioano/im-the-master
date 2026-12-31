/**
 * Monta shared/monsters.gen.ts a partir de public/srd/monstros.json: os monstros
 * dos lotes abaixo, só com o que a mesa usa (CA, PV, tamanho, passo, resistências
 * e ataques com alcance, área e CD). O SRD já entrou inteiro; se a base crescer,
 * o bicho novo vai num lote e ganha um desenho em src/ink (beasts, animals, people,
 * dragons ou strange). Um teste cobra quem ficar sem.
 *
 *   node scripts/monstros.mjs            grava os lotes
 *   node scripts/monstros.mjs --faltam   lista quem do SRD ainda não entrou
 */
import { readFile, writeFile } from "node:fs/promises";

const root = new URL("..", import.meta.url);
const all = JSON.parse(await readFile(new URL("public/srd/monstros.json", root), "utf8"));

/** Estes já existem em shared/srd.ts, com outro nome de chave: ids de peça salvos em mesas antigas não mudam. */
const BY_HAND = {
  goblin: "goblin", kobold: "kobold", orc: "orc", bandit: "bandido", skeleton: "esqueleto", zombie: "zumbi", wolf: "lobo", "giant-spider": "aranha",
  ogre: "ogro", owlbear: "urso", "ochre-jelly": "gosma", mimic: "mimico", manticore: "manticora", "young-white-dragon": "dragao",
};

/** Um lote por linha, com os índices do SRD. Para crescer: some um lote aqui, rode e desenhe. */
const BATCHES = [
  [
    "hobgoblin", "bugbear", "gnoll", "lizardfolk", "cultist", "knight", "mage", "assassin",
    "brown-bear", "giant-rat", "dire-wolf", "riding-horse", "giant-poisonous-snake", "swarm-of-bats", "giant-scorpion",
    "ghoul", "ghost", "mummy", "lich", "vampire-vampire",
    "minotaur", "medusa", "griffon", "basilisk", "hydra",
    "imp", "hell-hound", "balor", "troll", "hill-giant", "fire-giant",
    "young-red-dragon", "young-green-dragon", "young-black-dragon", "young-blue-dragon", "adult-red-dragon",
    "fire-elemental", "stone-golem", "gelatinous-cube", "treant",
  ],
  [
    "black-bear", "panther", "lion", "crocodile", "giant-eagle", "giant-toad", "boar", "giant-centipede", "swarm-of-rats", "swarm-of-insects",
    "harpy", "chimera", "cockatrice", "worg", "roc", "wyvern",
    "wight", "wraith", "specter", "shadow", "vampire-spawn",
    "stone-giant", "frost-giant", "cloud-giant", "ettin",
    "adult-black-dragon", "adult-green-dragon", "adult-blue-dragon", "adult-white-dragon",
    "air-elemental", "earth-elemental", "water-elemental", "iron-golem", "clay-golem", "flesh-golem", "black-pudding", "gray-ooze",
    "succubus-incubus", "werewolf-hybrid",
  ],
  [
    "ape", "baboon", "giant-ape", "hyena", "giant-hyena", "jackal", "mastiff", "cat", "tiger", "saber-toothed-tiger", "draft-horse", "warhorse",
    "pony", "mule", "camel", "deer", "elk", "giant-elk", "goat", "giant-goat", "polar-bear", "badger", "giant-badger", "weasel", "giant-weasel",
    "rat", "giant-rat-diseased", "giant-boar", "elephant", "mammoth", "rhinoceros", "axe-beak", "blood-hawk", "eagle", "hawk", "raven", "vulture",
    "giant-vulture", "owl", "giant-owl", "giant-crocodile", "lizard", "giant-lizard", "frog", "giant-frog", "poisonous-snake", "flying-snake",
    "constrictor-snake", "giant-constrictor-snake", "crab", "giant-crab", "octopus", "giant-octopus", "sea-horse", "giant-sea-horse", "reef-shark",
    "hunter-shark", "giant-shark", "killer-whale", "quipper", "plesiosaurus", "triceratops", "tyrannosaurus-rex", "bat", "giant-bat", "stirge",
    "giant-fire-beetle", "giant-wasp", "scorpion", "spider", "giant-wolf-spider", "swarm-of-beetles", "swarm-of-centipedes",
    "swarm-of-poisonous-snakes", "swarm-of-quippers", "swarm-of-ravens", "swarm-of-spiders", "swarm-of-wasps", "vampire-bat",
  ],
  [
    "acolyte", "archmage", "bandit-captain", "berserker", "commoner", "cult-fanatic", "deep-gnome-svirfneblin", "drow", "druid", "duergar",
    "gladiator", "grimlock", "guard", "half-red-dragon-veteran", "merfolk", "noble", "priest", "sahuagin", "scout", "spy", "thug", "tribal-warrior",
    "veteran", "werebear-human", "wereboar-human", "wererat-human", "weretiger-human", "werewolf-human", "werebear-bear", "wereboar-boar",
    "wererat-rat", "weretiger-tiger", "werewolf-wolf", "werebear-hybrid", "wereboar-hybrid", "wererat-hybrid", "weretiger-hybrid", "ghast",
    "minotaur-skeleton", "mummy-lord", "ogre-zombie", "vampire-mist", "warhorse-skeleton", "will-o-wisp", "oni", "storm-giant", "blink-dog", "dryad",
    "satyr", "sprite", "green-hag", "sea-hag",
  ],
  [
    "black-dragon-wyrmling", "blue-dragon-wyrmling", "brass-dragon-wyrmling", "bronze-dragon-wyrmling", "copper-dragon-wyrmling",
    "gold-dragon-wyrmling", "green-dragon-wyrmling", "red-dragon-wyrmling", "silver-dragon-wyrmling", "white-dragon-wyrmling", "young-brass-dragon",
    "adult-brass-dragon", "young-bronze-dragon", "adult-bronze-dragon", "young-copper-dragon", "adult-copper-dragon", "young-gold-dragon",
    "adult-gold-dragon", "young-silver-dragon", "adult-silver-dragon", "ancient-black-dragon", "ancient-blue-dragon", "ancient-brass-dragon",
    "ancient-bronze-dragon", "ancient-copper-dragon", "ancient-gold-dragon", "ancient-green-dragon", "ancient-red-dragon", "ancient-silver-dragon",
    "ancient-white-dragon", "pseudodragon", "dragon-turtle",
  ],
  [
    "aboleth", "chuul", "cloaker", "gibbering-mouther", "otyugh", "androsphinx", "gynosphinx", "lamia", "centaur", "drider", "guardian-naga",
    "spirit-naga", "merrow", "doppelganger", "winter-wolf", "death-dog", "hippogriff", "gorgon", "behir", "bulette", "rust-monster", "tarrasque",
    "ankheg", "darkmantle", "ettercap", "grick", "kraken", "phase-spider", "purple-worm", "remorhaz", "roper", "animated-armor", "flying-sword",
    "homunculus", "rug-of-smothering", "shield-guardian", "awakened-shrub", "awakened-tree", "shambling-mound", "shrieker", "violet-fungus", "azer",
    "djinni", "efreeti", "gargoyle", "invisible-stalker", "dust-mephit", "ice-mephit", "magma-mephit", "steam-mephit", "magmin", "salamander", "xorn",
    "barbed-devil", "bearded-devil", "bone-devil", "chain-devil", "dretch", "erinyes", "glabrezu", "hezrou", "horned-devil", "ice-devil", "lemure",
    "marilith", "nalfeshnee", "night-hag", "nightmare", "pit-fiend", "quasit", "rakshasa", "vrock", "couatl", "deva", "planetar", "solar", "pegasus",
    "unicorn",
  ],
];

const SIZE = { Miúdo: 1, Pequeno: 1, Média: 1, Grande: 2, Enorme: 3, Imenso: 4 };
const KIND = {
  aberração: "aberracao", besta: "besta", celestial: "celestial", constructo: "constructo", corruptor: "corruptor", dragão: "dragao", elemental: "elemental",
  "enxame de bestas Miúdas": "enxame", fadas: "fada", gigante: "gigante", gosma: "gosma", humanoide: "humanoide", monstruosidade: "monstruosidade", "mortos-vivos": "mortovivo", planta: "planta",
};
const ABILITY = { str: "for", dex: "des", con: "con", int: "int", wis: "sab", cha: "car" };
const NAMED = { Força: "for", Destreza: "des", Constituição: "con", Inteligência: "int", Sabedoria: "sab", Carisma: "car" };
const FULL = { str: "strength", dex: "dexterity", con: "constitution", int: "intelligence", wis: "wisdom", cha: "charisma" };
const MOVES = { walk: "", climb: "escalada ", fly: "voo ", swim: "nado ", burrow: "escavação " };

const mod = (n) => Math.floor((n - 10) / 2);
const meters = (s) => Number(s.replace(",", "."));
const low = (s) => s.toLowerCase();
const list = (a, last = "e") => (a.length > 1 ? `${a.slice(0, -1).join(", ")} ${last} ${a.at(-1)}` : (a[0] ?? ""));
const one = (map, key, what) => {
  if (!(key in map)) throw new Error(`${what}: ${key}`);
  return map[key];
};
const rating = (n) => ({ 0.125: "1/8", 0.25: "1/4", 0.5: "1/2" })[n] ?? String(n);

function speed(s) {
  const modes = Object.entries(MOVES).filter(([k]) => s[k] && s[k] !== "0 m");
  return modes.map(([k, word]) => `${word}${s[k]}${k === "fly" && s.hover ? " (paira)" : ""}`).join(", ") || "0 m";
}

/** Como o golpe aparece no tabuleiro: primeiro pelo nome, depois pelo tipo de dano. */
function strikeOf(en, type, shot, spell) {
  if (spell) return "magia";
  if (/bow|sling|dart|spike|web|quill/i.test(en) && shot) return "flecha";
  if (shot) return "arremesso";
  if (/bite|beak|fang|proboscis|blood drain|mandible|snake hair|gore|tusk|horn|sting/i.test(en)) return /gore|tusk|horn|sting/i.test(en) ? "estocada" : "mordida";
  if (/claw|talon|rake|pincer/i.test(en)) return "garra";
  if (/tendril|smother/i.test(en)) return "impacto";
  return { cortante: "corte", perfurante: "estocada", concussão: "impacto" }[type] ?? "magia";
}

const SAVE = /teste de resistência de (Força|Destreza|Constituição|Inteligência|Sabedoria|Carisma)(?: ou (?:de )?[A-ZÀ-Ú][a-zà-ú]+)? CD (\d+)/;
const HURT = /\((\d+d\d+(?: [+-] \d+)?)\) de dano (?:de )?([a-zà-ú]+)/;

function areaOf(desc) {
  const cone = /cone (?:de [a-z]+ )?de ([\d,]+) m/.exec(desc);
  if (cone) return { shape: "cone", size: meters(cone[1]) };
  const line = /linha (?:de [a-zà-ú]+ )?de ([\d,]+) m de comprimento/.exec(desc);
  if (line) return { shape: "linha", size: meters(line[1]) };
  const ball = /a até ([\d,]+) m desse ponto/.exec(desc);
  return ball ? { shape: "circulo", size: meters(ball[1]) } : null;
}

const clean = (name) => name.replace(/ \([^)]*\)$/, "");

/** Nome, acerto, jeito do golpe e até onde vai. */
function base({ name, name_en, desc, attack_bonus }, type) {
  const reach = /alcance ([\d,]+) m/.exec(desc);
  const range = /distância ([\d,]+)(?:\/([\d,]+))? m/.exec(desc);
  const strike = strikeOf(name_en, type, !!range && !reach, /com magia/.test(desc));
  const far = reach ? meters(reach[1]) : 0;
  return {
    name: clean(name),
    hit: attack_bonus,
    dmg: "",
    type: "",
    strike,
    // Só de longe, e não é flecha: de perto não alcança. Enxame ataca dentro do próprio quadrado, e vale o vizinho.
    ...(range && !reach && strike !== "flecha" ? { reach: 0 } : far > 1.5 ? { reach: far } : {}),
    ...(range ? { range: [meters(range[1]), meters(range[2] ?? range[1])] } : {}),
  };
}

/** Ataque que rola para acertar. O que pede resistência depois do golpe fica por extenso ao lado do dano. */
function swing(a) {
  const { desc } = a;
  const parts = (a.damage ?? []).filter((d) => !d.dc).map((d) => (d.from ? { ...d.from.options[0], other: d.from.options.slice(1).map((o) => low(o.damage_type.name)) } : d));
  const types = parts.map((d) => {
    const first = low(d.damage_type.name);
    return list([...new Set([first, ...(d.other ?? [])])], "ou");
  });
  const later = desc.slice(SAVE.exec(desc)?.index ?? desc.length);
  const save = SAVE.exec(later);
  const extra = save && HURT.exec(later);
  const rider = save ? [extra && `${extra[1].replace(/ /g, "")} de ${extra[2]}`, `${one(NAMED, save[1], a.name).toUpperCase()} CD ${save[2]}`].filter(Boolean).join(", ") : "";
  const held = !parts.length && /(impedid|agarrad|amaldiçoad)/.exec(desc)?.[1];
  // O golpe só encosta e o estrago vem na resistência, como o cuspe da naga: rola os dados do estrago.
  const late = !parts.length && extra;
  if (late) return { ...base(a), dmg: extra[1].replace(/ /g, ""), type: `${extra[2]}${/metade/.test(later) ? ", metade se resistir" : ""} (${one(NAMED, save[1], a.name).toUpperCase()} CD ${save[2]})` };
  // O tapete aperta quem segura: o dano não é do golpe, vem no começo de cada turno do alvo.
  const crush = held && /no início de cada turno do alvo/.test(desc) && HURT.exec(desc);
  const type = [[...new Set(types)].join(" e ") || (held ? `alvo ${held}o${crush ? `, ${crush[1].replace(/ /g, "")} de ${crush[2]} no início de cada turno dele` : ""}` : "sem dano"), rider && `(${rider})`].filter(Boolean).join(" ");
  return {
    ...base(a, types[0]?.split(" ou ")[0]),
    // A mesa só rola fórmula de dois caracteres ou mais: "1" de dano fixo vai como "+1".
    dmg: parts.map((d) => d.damage_dice).join("+").replace(/^(\d)$/, "+$1"),
    type,
  };
}

/** Sopro, onda, explosão: ninguém rola para acertar, quem está na área resiste. */
function burst(a, desc = a.desc) {
  const save = SAVE.exec(desc);
  const hurt = HURT.exec(desc);
  const all = (a.damage ?? []).filter((d) => d.damage_dice);
  // "3d6 de concussão mais 3d6 cortante": o segundo dano vem emendado no primeiro.
  const more = hurt && !all.length && /^ (?:mais|e) \d+ (.*)/s.exec(desc.slice(hurt.index + hurt[0].length));
  const second = more && HURT.exec(more[1])?.index === 0 ? HURT.exec(more[1]) : null;
  const told = [hurt, second].filter(Boolean);
  const dice = all.map((d) => d.damage_dice).join("+") || told.map((h) => h[1].replace(/ /g, "")).join("+");
  if (!dice || (!save && !a.dc)) return null;
  const area = areaOf(desc);
  const kind = all.length ? list([...new Set(all.map((d) => low(d.damage_type.name)))]) : list(told.map((h) => h[2]));
  return {
    name: clean(a.name),
    dmg: dice,
    type: `${kind}${/metade/.test(desc) ? ", metade se resistir" : ""}`,
    strike: /breath|spray/i.test(a.name_en) ? "sopro" : "magia",
    ...(area ? { area } : {}),
    save: { ability: a.dc ? ABILITY[a.dc.dc_type.index] : NAMED[save[1]], dc: a.dc?.dc_value ?? Number(save[2]) },
  };
}

function attacksOf(m) {
  const out = [];
  for (const a of m.actions ?? []) {
    if (a.multiattack_type) continue;
    if (a.attack_bonus !== undefined && /para acertar/.test(a.desc)) out.push(swing(a));
    else if (a.options?.from?.options?.[0]?.option_type === "breath") {
      for (const o of a.options.from.options) {
        // Cada sopro tem o seu parágrafo no texto da ação.
        const own = a.desc.split("\n").find((t) => t.startsWith(o.name)) ?? a.desc;
        if (o.damage?.length) out.push(burst({ ...o, desc: own }, own));
      }
    } else out.push(burst(a));
  }
  // Duas formas com a mesma arma: uma linha basta.
  return out.filter((k, i) => k && out.findIndex((q) => q && JSON.stringify(q) === JSON.stringify(k)) === i);
}

/** O que o mestre precisa lembrar na vez dele, numa olhada. */
function noteOf(m, attacks) {
  const used = new Set(attacks.map((k) => k.name));
  const times = (u) => (!u ? "" : u.type === "per day" ? ` (${u.times}/dia)` : u.type?.startsWith("recharge on") ? ` (recarrega ${u.min_value === 6 ? "6" : `${u.min_value}–6`})` : u.type?.startsWith("recharge") ? " (recarrega no descanso)" : "");
  const multi = m.actions?.find((a) => a.name_en === "Multiattack");
  const again = (m.actions ?? []).filter((a) => a.usage && (used.has(clean(a.name)) || a.options)).map((a) => `${a.name}${times(a.usage)}`);
  const also = (m.actions ?? []).filter((a) => a !== multi && !used.has(clean(a.name)) && !a.options).map((a) => `${clean(a.name)}${a.dc ? `, ${ABILITY[a.dc.dc_type.index].toUpperCase()} CD ${a.dc.dc_value}` : ""}${times(a.usage)}`);
  const traits = (m.special_abilities ?? []).map((s) => `${s.name}${times(s.usage)}`);
  return [
    multi?.desc.split("\n")[0],
    again.length && `${list(again)}.`,
    also.length && `Também: ${also.join("; ")}.`,
    m.damage_vulnerabilities.length && `Vulnerável a ${list(m.damage_vulnerabilities)}.`,
    m.damage_immunities.length && `Imune a ${m.damage_immunities.join("; ")}.`,
    m.damage_resistances.length && `Resiste a ${m.damage_resistances.join("; ")}.`,
    traits.length && `Traços: ${traits.join("; ")}.`,
  ].filter(Boolean).join(" ");
}

const wanted = new Set(BATCHES.flat());
const missing = all.filter((m) => !(m.index in BY_HAND) && !wanted.has(m.index));
if (process.argv.includes("--faltam")) {
  for (const kind of new Set(missing.map((m) => m.type))) console.log(`${kind}: ${missing.filter((m) => m.type === kind).map((m) => `${m.name} (${m.index})`).join(", ")}\n`);
  console.log(`Faltam ${missing.length} de ${all.length}.`);
  process.exit(0);
}
for (const id of wanted) if (id in BY_HAND || !all.some((m) => m.index === id)) throw new Error(`${id}: não existe na base, ou já está em shared/srd.ts`);

const rows = all
  .filter((m) => wanted.has(m.index))
  .map((m) => {
    const attacks = attacksOf(m);
    const saves = Object.keys(ABILITY).map((k) => m.proficiencies.find((x) => x.proficiency.index === `saving-throw-${k}`)?.value ?? mod(m[FULL[k]]));
    const note = noteOf(m, attacks);
    return [m.index, {
      name: m.name,
      en: m.name_en,
      kind: one(KIND, m.type, m.index),
      // A maior sem magia. "Caído" é exceção, não armadura.
      ac: Math.max(...m.armor_class.filter((c) => c.type === "natural" || c.type === "armor" || c.type === "dex").map((c) => c.value)),
      hp: m.hit_points,
      size: one(SIZE, m.size, m.index),
      speed: speed(m.speed),
      cr: rating(m.challenge_rating),
      dex: mod(m.dexterity),
      saves,
      attacks,
      ...(note ? { note } : {}),
    }];
  })
  .sort(([, a], [, b]) => a.name.localeCompare(b.name, "pt-BR"));

const text = `/** Gerado por scripts/monstros.mjs a partir de public/srd/monstros.json. Não edite à mão. */
import type { Monster } from "./srd";

export type SrdMonsterId =
${rows.map(([id]) => `  | ${JSON.stringify(id)}`).join("\n")};

export const SRD_MONSTERS: Record<SrdMonsterId, Monster> = {
${rows.map(([id, m]) => `  ${JSON.stringify(id)}: ${JSON.stringify(m)},`).join("\n")}
};
`;
await writeFile(new URL("shared/monsters.gen.ts", root), text);
console.log(`${rows.length} monstros em shared/monsters.gen.ts (${Math.round(text.length / 1024)} KB)`);
