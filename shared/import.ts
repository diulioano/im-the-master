/**
 * Traz para cá uma ficha feita em outro lugar. Cada formato vira um rascunho
 * solto (`Loose`) e uma função só o transforma em personagem, dizendo o que leu
 * e o que precisa de conferência. Nada é salvo aqui: o montador abre preenchido.
 *
 * O que chega do arquivo é texto de fora: só passa o que couber em `CharacterSchema`.
 */
import { SUBCLASSES } from "./classes";
import { CharacterSchema, baseFor, derive, draftCharacter, modOf, proficiencyOf, type Character } from "./character";
import { addUp, signed } from "./dice";
import { ITEMS_MAX, named, stash } from "./items";
import { ABILITIES, ABILITY_NAME, SKILLS, SKILL_IDS, armorOf, classOf, raceOf, weaponOf, type Ability, type ArmorId, type ClassId, type RaceId, type SkillId, type WeaponId } from "./srd";

export type Imported = { character: Character; /** De onde veio, para a tela dizer. */ from: string; read: string[]; check: string[] };
export type ImportResult = ({ ok: true } & Imported) | { ok: false; error: string };
/** Campo de formulário, na ordem de leitura da página. */
export type SheetField = { name: string; value: string | boolean };

const fail = (error: string): ImportResult => ({ ok: false, error });

/* ---------- palavras ---------- */

export const plain = (s: string): string => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const key = (s: string): string => plain(s).replace(/[^a-z0-9]/g, "");
/**
 * Todo texto entra por aqui: espaço repetido vira um só. As buscas daqui para baixo
 * contam com isso e usam repetição limitada; com `\s*` solto, um arquivo torto (ou
 * feito de propósito) prendia o navegador por minutos.
 */
const tidy = (s: string): string =>
  s.slice(0, 60_000).replace(/[^\S\n]+/g, (x) => (x.includes("\t") ? "\t" : " ")).replace(/\n[ \t]?(?:\n[ \t]?)+/g, "\n\n").trim();

/** A primeira que casar vale: do nome mais específico para o mais solto. */
type Words<T> = readonly (readonly [RegExp, T])[];
const find = <T>(words: Words<T>, text: string): T | undefined => words.find(([re]) => re.test(text))?.[1];

const RACE_WORDS: Words<RaceId> = [
  [/\b(half[- ]?elf|(meio|meia)[- ]?elf[oa])\b/, "meioelfo"],
  [/\b(half[- ]?orc|(meio|meia)[- ]?orc|orc)\b/, "meioorc"],
  [/\b(human|human[oa])\b/, "humano"],
  [/\b(dragonborn|draconat[oa]|draconic[oa])\b/, "draconato"],
  [/\b(halfling|hobbit)\b/, "halfling"],
  [/\b(dwarf|ana|anao|duergar)\b/, "anao"],
  [/\b(gnome|gnom[oa])\b/, "gnomo"],
  [/\b(tiefling|tiferino)\b/, "tiefling"],
  [/\b(elf|elf[oa]|drow|eladrin)\b/, "elfo"],
];
/** Nomes que são exatamente a raça do SRD: não precisam de aviso. */
const SAME_RACE = /^(human|human[oa]|hill dwarf|dwarf|ana|anao|(anao|ana) da colina|high elf|elf|elf[oa]|alt[oa] elf[oa]|(lightfoot )?halfling|halfling pes[- ]leves|dragonborn|draconat[oa]|rock gnome|gnome|gnom[oa]|gnom[oa] das rochas|half[- ]?elf|mei[oa][- ]?elf[oa]|half[- ]?orc|mei[oa][- ]?orc|tiefling)$/;

const CLASS_WORDS: Words<ClassId> = [
  [/\b(barbarian|barbar[oa])\b/, "barbaro"],
  [/\b(bard|bard[oa])\b/, "bardo"],
  [/\b(warlock|brux[oa])\b/, "bruxo"],
  [/\b(cleric|clerig[oa])\b/, "clerigo"],
  [/\b(druid|druida|druidesa)\b/, "druida"],
  [/\b(sorcerer|feiticeir[oa])\b/, "feiticeiro"],
  [/\b(fighter|guerreir[oa])\b/, "guerreiro"],
  [/\b(rogue|ladin[oa])\b/, "ladino"],
  [/\b(wizard|mag[oa])\b/, "mago"],
  [/\b(monk|monge|monja)\b/, "monge"],
  [/\b(paladin|paladin[oa])\b/, "paladino"],
  [/\b(ranger|patrulheir[oa]|guardia|guardiao)\b/, "patrulheiro"],
];
const SRD_SUBCLASS: Record<ClassId, RegExp> = {
  barbaro: /berserk|furioso/,
  bardo: /\blore\b|conhecimento/,
  bruxo: /fiend|infer|corruptor/,
  clerigo: /\blife\b|\bvida\b/,
  druida: /\bland\b|\bterra\b/,
  feiticeiro: /dracon|dragon/,
  guerreiro: /champion|campe/,
  ladino: /thief|ladrao|ladra\b/,
  mago: /evo[ck]/,
  monge: /open hand|mao aberta|palma aberta/,
  paladino: /devotion|devocao/,
  patrulheiro: /hunter|cacador/,
};

const ABILITY_WORDS: Record<Ability, string[]> = {
  for: ["str", "strength", "forca", "for"],
  des: ["dex", "dexterity", "destreza", "des"],
  con: ["constitution", "constituicao", "con"],
  int: ["intelligence", "inteligencia", "int"],
  sab: ["wis", "wisdom", "sabedoria", "sab"],
  car: ["cha", "charisma", "carisma", "car"],
};
const SKILL_WORDS: Record<SkillId, string[]> = {
  acrobacia: ["acrobacia", "acrobatics", "acr"],
  arcanismo: ["arcanismo", "arcana", "arc"],
  atletismo: ["atletismo", "athletics", "ath"],
  atuacao: ["atuacao", "performance", "prf"],
  enganacao: ["enganacao", "deception", "blefe", "dec"],
  furtividade: ["furtividade", "stealth", "ste"],
  historia: ["historia", "history", "his"],
  intimidacao: ["intimidacao", "intimidation", "itm"],
  intuicao: ["intuicao", "insight", "ins"],
  investigacao: ["investigacao", "investigation", "inv"],
  adestrar: ["lidarcomanimais", "adestraranimais", "tratarcomanimais", "tratoanimal", "animalhandling", "animal", "ani"],
  medicina: ["medicina", "medicine", "med"],
  natureza: ["natureza", "nature", "nat"],
  percepcao: ["percepcao", "perception", "prc"],
  persuasao: ["persuasao", "persuasion", "per"],
  prestidigitacao: ["prestidigitacao", "sleightofhand", "slt"],
  religiao: ["religiao", "religion", "rel"],
  sobrevivencia: ["sobrevivencia", "survival", "sur"],
};
const skillOf = (word: string): SkillId | undefined => SKILL_IDS.find((s) => SKILL_WORDS[s].includes(key(word)));

/** `null`: é arma, mas o site não tem. */
const WEAPON_WORDS: Words<WeaponId | null> = [
  [/unarmed|desarmad/, "desarmado"],
  [/short ?sword|espada curta/, "espadacurta"],
  [/great ?sword|espada grande|montante/, "espadagrande"],
  [/long ?sword|espada longa/, "espadalonga"],
  [/short ?bow|arco curto/, "arcocurto"],
  [/long ?bow|arco longo/, "arcolongo"],
  [/(hand|heavy) crossbow|besta (de mao|pesada)/, null],
  [/crossbow|\bbesta\b/, "besta"],
  [/quarterstaff|bordao|cajado/, "bordao"],
  [/scimitar|cimitarra/, "cimitarra"],
  [/great ?club|(clava|maca) (grande|estrela)|morningstar/, null],
  [/\bclub\b|\bclava\b|porrete/, "clava"],
  [/dagger|adaga|punhal/, "adaga"],
  [/great ?axe|machado grande/, "machadao"],
  [/hand ?axe|machadinha/, "machadinha"],
  [/war ?hammer|martelo de guerra/, "martelo"],
  [/rapier|rapieira|florete/, "rapieira"],
  [/\bspear\b|^lanca(?! de)/, "lanca"],
  [/\bmace\b|\bmaca\b/, "maca"],
];
const ARMOR_WORDS: Words<ArmorId> = [
  [/studded leather|couro batido/, "courobatido"],
  [/\bleather armor|^leather$|armadura de couro|^couro$/, "couro"],
  [/hide armor|^hide$|gibao de peles/, "peles"],
  [/chain shirt|camisao de malha|camisa de malha/, "camisao"],
  [/scale mail|brunea|cota de escamas/, "escamas"],
  [/breastplate|peitoral/, "peitoral"],
  [/half[- ]?plate|meia[- ]armadura/, "meiaarmadura"],
  [/ring mail|cota de aneis/, "aneis"],
  [/chain ?mail|cota de malha/, "malha"],
  [/splint|cota de talas/, "talas"],
  [/plate armor|full plate|^plate$|armadura de placas|armadura completa|^placas$/, "placas"],
];
/** O item, não a magia Escudo nem "escudeiro". */
const SHIELD = /(^|[^a-z])(shield|escudo)([^a-z]|$)/;

/* ---------- rascunho ---------- */

type Weaponry = { name: string; hit?: number; damage?: string };
type Loose = {
  from: string;
  name?: string;
  race?: string;
  /** O texto inteiro de classe e nível: "Fighter 3 / Rogue 2". */
  cls?: string;
  level?: number;
  subclass?: string;
  background?: string;
  scores: Partial<Abilities>;
  /** Só o modificador, quando a ficha não traz o valor. */
  mods: Partial<Abilities>;
  maxHp?: number;
  hp?: number;
  tempHp?: number;
  ac?: number;
  proficiency?: number;
  /** 1 = proficiente, 2 = especialista, "x" = marcada, sem dizer qual. */
  marks: Partial<Record<SkillId, 1 | 2 | "x">>;
  totals: Partial<Record<SkillId, number>>;
  weapons: Weaponry[];
  /** Nomes do que está na mochila ou vestido. */
  gear: string[];
  gold?: number;
  coins: [amount: number, name: string][];
  notes: [title: string, text: string][];
};
type Abilities = Record<Ability, number>;
const loose = (from: string): Loose => ({ from, scores: {}, mods: {}, marks: {}, totals: {}, weapons: [], gear: [], coins: [], notes: [] });

const NUMBER = /[+\-−–]?\d+/;
const numberIn = (s: string | undefined): number | undefined => {
  const m = s && NUMBER.exec(s.replace(/(\d)[.,](?=\d{3}\b)/g, "$1"));
  return m ? Number(m[0].replace(/[−–]/, "-")) : undefined;
};
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.trunc(n)));
const list = (items: string[]): string => (items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} e ${items.at(-1)!}`);

/**
 * O valor e o modificador trocam de lugar conforme o gosto de quem preenche, até
 * na ficha oficial. O par se explica sozinho: 16 e +3, em qualquer ordem.
 */
function abilityFrom(texts: string[]): { score?: number; mod?: number } {
  const found = texts.flatMap((t) => [...t.slice(0, 40).matchAll(/([+\-−–])? ?(\d{1,4})/g)].map((m) => ({ sign: Boolean(m[1]), n: (m[1] && m[1] !== "+" ? -1 : 1) * Number(m[2]) })));
  const free = found.filter((f) => !f.sign && f.n >= 1 && f.n <= 30).map((f) => f.n);
  const pair = free.find((a) => found.some((b) => b.n !== a && b.n === modOf(a)));
  if (pair !== undefined) return { score: pair };
  const top = Math.max(...free);
  // Um número solto e pequeno é o modificador sem o sinal.
  if (free.length && (top > 5 || found.length > 1)) return { score: top };
  const [only] = found;
  return only && Math.abs(only.n) <= 10 ? { mod: only.n } : {};
}

function classFrom(text: string): { cls?: ClassId; level?: number; subclass?: string; all: [ClassId, number][]; unknown: string } {
  const all: [ClassId, number][] = [];
  let subclass: string | undefined;
  let unknown = "";
  let total = 0;
  for (const raw of text.split(/[/,;&\n]| e /)) {
    const part = plain(raw);
    if (!part) continue;
    const cls = find(CLASS_WORDS, part);
    const n = Number(/\d+/.exec(part)?.[0] ?? 0);
    total += n;
    const rest = raw.replace(/\d+/g, " ").replace(/[()[\]–—:-]/g, " ").split(/\s+/).filter((w) => w && !find(CLASS_WORDS, plain(w)) && !/^(nivel|level|lvl|nv|de|do|da|of|the|o|a|º|°)\.?$/.test(plain(w))).join(" ");
    if (cls) all.push([cls, n]);
    else if (rest && !all.length) unknown ||= rest;
    if (rest && (cls || all.length)) subclass ??= rest;
  }
  const main = [...all].sort((a, b) => b[1] - a[1])[0];
  return { ...(main ? { cls: main[0] } : {}), ...(total ? { level: total } : {}), ...(subclass ? { subclass } : {}), all, unknown };
}

/* ---------- do rascunho ao personagem ---------- */

const NOTES_MAX = 4000;

function assemble(l: Loose, color: Character["color"]): ImportResult {
  const read: string[] = [];
  const check: string[] = [];
  const own: [string, string][] = [];
  // Nome, raça e classe aparecem nos avisos: um campo trocado não pode virar um parágrafo.
  for (const k of ["name", "race", "cls", "subclass", "background"] as const) if (l[k]) l[k] = l[k].slice(0, 120);

  const kls = classFrom(l.cls ?? "");
  const race = l.race ? find(RACE_WORDS, plain(l.race)) : undefined;
  const hasScores = ABILITIES.some((a) => l.scores[a] !== undefined || l.mods[a] !== undefined);
  // Formulário em branco já vem com zeros e exemplos: número sozinho não é personagem.
  if ((!hasScores && !kls.cls && !(l.name && race)) || !(kls.cls || race || l.name)) return fail("Não achei uma ficha de D&D 5e aí. Confira se o arquivo é o certo ou cole o texto dela.");

  const cls = kls.cls ?? "guerreiro";
  const level = clamp(l.level ?? kls.level ?? 1, 1, 20);
  const c: Character = { ...draftCharacter("", race ?? "humano", cls, color, level) };

  c.name = (l.name ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
  if (c.name) read.push("nome");
  else check.push("Falta o nome.");

  if (race) {
    read.push("raça");
    if (!SAME_RACE.test(plain(l.race!))) {
      check.push(`“${l.race!.trim()}” não está no site. Usei ${raceOf(race).name}: os atributos continuam os da ficha, os traços são outros.`);
      own.push(["Raça na ficha original", l.race!]);
    }
  } else {
    check.push(l.race ? `O site não tem a raça “${l.race.trim()}”. Deixei Humano só para o recorte: os atributos continuam os da ficha.` : "Não achei a raça. Deixei Humano.");
    if (l.race) own.push(["Raça na ficha original", l.race]);
  }

  if (kls.cls) read.push(l.level ?? kls.level ? "classe e nível" : "classe");
  else {
    const said = kls.unknown || l.cls?.trim();
    check.push(said ? `O site não tem a classe “${said}”. Deixei Guerreiro: escolha a mais parecida.` : "Não achei a classe. Deixei Guerreiro.");
    if (said) own.push(["Classe na ficha original", l.cls!]);
  }
  if (!(l.level ?? kls.level)) check.push("Não achei o nível. Deixei 1.");
  if (new Set(kls.all.map(([k]) => k)).size > 1) {
    check.push(`É multiclasse (${l.cls!.trim()}). O site trabalha com uma classe: ficou ${classOf(cls).name} de nível ${level}, com o resto nas anotações.`);
    own.push(["Classes na ficha original", l.cls!]);
  }

  const sub = SUBCLASSES[cls];
  const said = (l.subclass ?? kls.subclass)?.replace(/\s+/g, " ").trim();
  if (kls.cls && level >= sub.level) {
    if (!said) check.push(`A ficha não diz ${sub.kind.toLowerCase()}. Deixei ${sub.name}, do SRD.`);
    else {
      read.push("subclasse");
      if (!SRD_SUBCLASS[cls].test(plain(said))) {
        c.subclass = said.slice(0, 40);
        check.push(`O site guarda o nome “${c.subclass}”, mas não conhece as regras dela. Anote o que ela dá.`);
      }
    }
  }
  if (l.background?.trim()) (c.background = l.background.replace(/\s+/g, " ").trim().slice(0, 40)), read.push("antecedente");

  /* atributos: a ficha traz o valor final; aqui se guarda o de antes do bônus */
  const guessed: string[] = [];
  const missing: string[] = [];
  const finals: Partial<Abilities> = {};
  for (const a of ABILITIES) {
    const mod = l.mods[a];
    const want = l.scores[a] ?? (mod === undefined ? undefined : 10 + mod * 2);
    if (want === undefined) {
      if (hasScores) missing.push(ABILITY_NAME[a]);
      continue;
    }
    if (l.scores[a] === undefined) guessed.push(ABILITY_NAME[a]);
    finals[a] = clamp(want, 1, 30);
  }
  c.base = baseFor(c, finals);
  if (hasScores) read.push("atributos");
  else check.push(`Não achei os atributos. Deixei os sugeridos para ${classOf(cls).name.toLowerCase()}.`);
  if (missing.length) check.push(`Não achei ${list(missing)}.`);
  if (guessed.length) check.push(`Só achei o modificador de ${list(guessed)}: o valor pode ser um ponto maior.`);

  /* perícias */
  const mods = derive(c).mods;
  const prof = l.proficiency ?? proficiencyOf(level);
  const known: SkillId[] = [];
  const expert: SkillId[] = [];
  for (const s of SKILL_IDS) {
    const mark = l.marks[s];
    const over = l.totals[s] === undefined || !hasScores ? 0 : l.totals[s] - mods[SKILLS[s].ability];
    if (mark || over >= prof) known.push(s);
    if (mark === 2 || (mark !== 1 && over >= prof * 2)) expert.push(s);
  }
  if (known.length) {
    c.skills = known.filter((s) => !raceOf(c.race).skills?.includes(s));
    c.expertise = expert.slice(0, 8);
    read.push("perícias");
  } else check.push("Não achei as perícias. Deixei as sugeridas.");
  if (!c.expertise?.length) delete c.expertise;

  /* armas */
  const weapons: WeaponId[] = [];
  const others: string[] = [];
  const kept: { id: WeaponId; from: Weaponry }[] = [];
  const fist = (id: WeaponId | null | undefined) => id === "desarmado" && cls !== "monge";
  for (const w of l.weapons) {
    const id = find(WEAPON_WORDS, plain(w.name));
    if (fist(id)) continue;
    if (id && !weapons.includes(id) && weapons.length < 6) weapons.push(id), kept.push({ id, from: w });
    else if (!id) others.push([w.name.trim(), w.hit === undefined ? "" : signed(w.hit), w.damage?.trim() ?? ""].filter(Boolean).join(" "));
  }
  // Na mochila também há arma, mas só entra se a ficha não listou nenhum ataque.
  if (!weapons.length) for (const g of l.gear) {
    const id = find(WEAPON_WORDS, plain(g));
    if (id && !fist(id) && !weapons.includes(id) && weapons.length < 6) weapons.push(id);
  }
  if (weapons.length) (c.weapons = weapons), read.push("armas");
  else if (l.weapons.length || l.gear.length) c.weapons = [];
  if (others.length) {
    own.push(["Outros ataques", others.join("; ")]);
    check.push(`O site não tem ${list(others.slice(0, 3))}${others.length > 3 ? " e outros" : ""}. Está nas anotações.`);
  }

  /* armadura: entre o que a pessoa tem, vale a combinação que dá a CA da ficha */
  const owned = [...new Set(l.gear.flatMap((g) => find(ARMOR_WORDS, plain(g)) ?? []))];
  const shield = l.gear.some((g) => SHIELD.test(plain(g)));
  if (l.gear.length || l.ac !== undefined) {
    const tries = (owned.length ? [...owned, "nenhuma" as const] : l.gear.length ? ["nenhuma" as const] : [c.armor, "nenhuma" as const]).flatMap((armor) => (shield ? [true, false] : l.gear.length ? [false] : [c.shield, !c.shield]).map((s) => ({ armor, shield: s })));
    const hit = tries.find((t) => derive({ ...c, ...t }).ac === l.ac) ?? tries[0]!;
    Object.assign(c, hit);
    read.push(l.ac === undefined ? "armadura" : "CA");
    const ours = derive(c).ac;
    if (l.ac !== undefined && l.ac !== ours && l.ac >= 1 && l.ac <= 40) {
      c.fixed = { ...c.fixed, ac: l.ac };
      check.push(`CA ${l.ac} veio da ficha. Com ${armorOf(c.armor).name.toLowerCase()}${c.shield ? " e escudo" : ""}, a conta do site dá ${ours}.`);
    }
  }

  /* vida */
  const maxHp = l.maxHp ?? l.hp;
  if (maxHp !== undefined && maxHp >= 1 && maxHp <= 999) {
    read.push("PV");
    const ours = derive(c).maxHp;
    if (l.maxHp !== undefined && maxHp !== ours) {
      c.fixed = { ...c.fixed, maxHp };
      check.push(`PV máximo ${maxHp} veio da ficha. A conta do site dá ${ours}.`);
    }
  } else check.push("Não achei os PV. O site calculou.");
  const top = derive(c).maxHp;
  // Chegar à mesa a 0 PV já abriria os testes contra a morte.
  c.hp = l.hp && l.hp > 0 ? Math.min(l.hp, top) : top;
  c.tempHp = clamp(l.tempHp ?? 0, 0, 999);

  /* contas que não batem: quase sempre é arma mágica */
  for (const { id, from } of kept) {
    const ours = derive({ ...c, arms: undefined }).attacks.find((x) => x.id === id)!;
    if (from.hit === undefined || from.hit === ours.hit) continue;
    // O mesmo tanto a mais no acerto e no dano é arma mágica. Só no acerto costuma ser estilo de luta.
    const bonus = from.hit - ours.hit;
    const dealt = /\d+ ?d ?\d+(?: ?[+−–-] ?\d+)?/.exec(from.damage ?? "")?.[0].replace(/ /g, "").replace(/[−–]/, "-");
    if (bonus >= 1 && bonus <= 3 && dealt === addUp([ours.damage], bonus)) {
      const name = from.name.trim().slice(0, 30);
      c.arms = [...(c.arms ?? []), { base: id, bonus, ...(name && plain(name) !== plain(weaponOf(id).name) ? { name } : {}) }];
      c.weapons = c.weapons.filter((w) => w !== id);
      check.push(`${weaponOf(id).name}: pelos números da ficha, entrou como arma mágica +${bonus}.`);
      continue;
    }
    check.push(`${weaponOf(id).name}: na ficha o ataque é ${signed(from.hit)}, no site ${signed(ours.hit)}. Se for arma mágica ou estilo de luta, acerte em Equipamento.`);
    own.push([from.name.trim(), `${signed(from.hit)}${from.damage ? `, ${from.damage.trim()}` : ""}`]);
  }

  const gold = l.gold ?? 0;
  c.gold = clamp(gold, 0, 999_999);
  if (l.gold !== undefined) read.push("ouro");
  const purse = l.coins.filter(([n]) => n > 0).map(([n, name]) => `${n} ${name}`);
  if (purse.length) own.push(["Outras moedas", list(purse)]);

  const seen = new Set<string>();
  const notes = [...own, ...l.notes]
    .map(([title, text]) => `${title}: ${tidy(text).replace(/[ \t]\n/g, "\n")}`)
    .filter((t) => !/: ?$/.test(t) && !seen.has(t) && seen.add(t))
    .join("\n\n");
  if (l.notes.some(([, t]) => t.trim())) read.push("anotações");
  if (notes.length > NOTES_MAX) check.push("As anotações passaram de 4.000 letras. O fim ficou de fora.");
  c.notes = notes.slice(0, NOTES_MAX);

  // Sem nome a ficha ainda abre no montador, que pede um.
  const parsed = CharacterSchema.safeParse({ ...c, name: c.name || "?" });
  if (!parsed.success) return fail("Li a ficha, mas os números dela não fazem sentido em D&D 5e. Confira o arquivo.");
  return { ok: true, character: { ...parsed.data, name: c.name }, from: l.from, read, check };
}

/* ---------- campos com nome: PDF preenchível e texto "Rótulo: valor" ---------- */

/** Rótulos como `key()` os deixa: sem espaço, acento nem pontuação. */
const LABELS = {
  name: ["charactername", "charactername2", "nomedopersonagem", "nomepersonagem", "personagem", "nome", "name"],
  cls: ["classlevel", "classlevel2", "classeenivel", "classenivel", "classe", "classes", "class"],
  level: ["nivel", "niveldepersonagem", "niveldopersonagem", "level", "lvl", "nv"],
  race: ["race", "race2", "species", "raca", "especie"],
  subclass: ["subclasse", "subclass", "arquetipo", "arquetipomarcial", "caminho", "dominio", "juramento", "circulo", "colegio", "patrono", "origem", "tradicao", "escola"],
  background: ["background", "background2", "antecedente"],
  maxHp: ["hpmax", "maxhp", "pvmax", "pvmaximo", "pvmaximos", "pvtotal", "pvtotais", "pontosdevidamaximos", "maximodepontosdevida", "hitpointmaximum", "vidamaxima"],
  hp: ["hpcurrent", "currenthp", "pvatual", "pvatuais", "pontosdevidaatuais", "pontosdevida", "hitpoints", "pv", "hp", "vida"],
  tempHp: ["hptemp", "temphp", "pvtemporarios", "pontosdevidatemporarios"],
  ac: ["ac", "ca", "classedearmadura", "armorclass"],
  proficiency: ["profbonus", "bonusdeproficiencia", "proficiencybonus"],
  gp: ["gp", "po", "ouro", "pecasdeouro", "gold"],
  weapons: ["armas", "ataques", "armaseataques", "ataqueseconjuracao", "ataquesemagias", "weapons", "attacks"],
  armor: ["armadura", "armor", "armaduras"],
  gear: ["equipment", "equipamento", "equipamentos", "itens", "inventario", "mochila", "gear", "inventory"],
  skills: ["pericias", "skills", "periciascomproficiencia"],
  expertise: ["especializacao", "especialista", "expertise"],
} as const satisfies Record<string, readonly string[]>;
type Label = keyof typeof LABELS;

const NOTES: readonly (readonly [title: string, labels: readonly string[]])[] = [
  ["Magias", ["magias", "truques", "truquesemagias", "spells", "grimorio"]],
  ["Idiomas e proficiências", ["proficiencieslang", "idiomaseproficiencias", "outrasproficienciaseidiomas", "idiomas", "languages"]],
  ["Características", ["featuresandtraits", "feattraits", "caracteristicas", "caracteristicasehabilidades", "caracteristicasetracos", "talentos", "feats"]],
  ["Personalidade", ["personalitytraits", "tracosdepersonalidade", "personalidade"]],
  ["Ideais", ["ideals", "ideais", "ideal"]],
  ["Vínculos", ["bonds", "vinculos", "ligacoes"]],
  ["Defeitos", ["flaws", "defeitos", "fraquezas"]],
  ["Tesouro", ["treasure", "tesouro"]],
  ["Aliados", ["allies", "alliesorganizations", "aliados"]],
  ["História", ["backstory", "historiadopersonagem", "biografia"]],
  ["Anotações", ["additionalnotes1", "additionalnotes2", "anotacoes", "notas"]],
];
const COINS: readonly (readonly [string, readonly string[]])[] = [
  ["PP (platina)", ["pp", "platina", "pecasdeplatina"]],
  ["PE (electro)", ["ep", "electro"]],
  ["PPr (prata)", ["sp", "prata", "pecasdeprata"]],
  ["PC (cobre)", ["cp", "cobre", "pecasdecobre"]],
];

/** Na ficha oficial em inglês, as bolinhas das perícias só têm número. */
const OFFICIAL_BOXES = Object.fromEntries(
  (["acrobacia", "adestrar", "arcanismo", "atletismo", "enganacao", "historia", "intuicao", "intimidacao", "investigacao", "medicina", "natureza", "percepcao", "atuacao", "persuasao", "religiao", "prestidigitacao", "furtividade", "sobrevivencia"] as const).map((s, i) => [`checkbox${23 + i}`, `${SKILL_WORDS[s][0]!}prof`]),
);
/** Ficha brasileira de fã em que todo campo se chama "Campo de Texto" e um número. */
const BRAZILIAN: Record<string, string> = {
  ...Object.fromEntries([[0, "nome"], [8, "classlevel"], [9, "antecedente"], [13, "raca"], [25, "ca"], [28, "profbonus"], [27, "forca"], [29, "modforca"], [30, "destreza"], [33, "moddestreza"], [32, "constituicao"], [31, "modconstituicao"], [35, "inteligencia"], [34, "modinteligencia"], [36, "sabedoria"], [39, "modsabedoria"], [38, "carisma"], [37, "modcarisma"], [42, "hpmax"], [40, "hpcurrent"], [41, "hptemp"], [45, "wpnname"], [48, "wpn1atkbonus"], [51, "wpn1damage"], [46, "wpnname2"], [49, "wpn2atkbonus"], [52, "wpn2damage"], [47, "wpnname3"], [50, "wpn3atkbonus"], [53, "wpn3damage"], [55, "cp"], [57, "sp"], [58, "ep"], [59, "gp"], [56, "pp"], [6, "equipamento"], [14, "caracteristicas"], [1, "personalitytraits"], [2, "ideals"], [3, "bonds"], [4, "flaws"], [7, "proficiencieslang"], [17, "backstory"], [16, "tesouro"]].map(([n, to]) => [`campodetexto${n}`, String(to)])),
  // Perícias em ordem alfabética: 66 a 83 nos números, 6 a 23 nas bolinhas.
  ...Object.fromEntries((["acrobacia", "arcanismo", "atletismo", "atuacao", "enganacao", "furtividade", "historia", "intimidacao", "intuicao", "investigacao", "adestrar", "medicina", "natureza", "percepcao", "persuasao", "prestidigitacao", "religiao", "sobrevivencia"] as const).flatMap((s, i) => [[`campodetexto${66 + i}`, SKILL_WORDS[s][0]!], [`caixadeselecao${6 + i}`, `${SKILL_WORDS[s][0]!}prof`]])),
};

const SPELL_LEVEL: Record<string, string> = { cantrips: "Truques" };

function readFields(fields: SheetField[], from: string): Loose {
  const l = loose(from);
  const brazilian = fields.filter((f) => /^campodetexto\d+$/.test(key(f.name))).length > 60;
  const text = new Map<string, string>();
  const ticked = new Set<string>();
  const spells = new Map<string, string[]>();
  let circle = "Magias";
  for (const f of fields) {
    let k = key(f.name);
    k = (brazilian && BRAZILIAN[k]) || OFFICIAL_BOXES[k] || k;
    if (typeof f.value === "boolean") {
      if (f.value) ticked.add(k);
      continue;
    }
    const v = tidy(f.value);
    if (!v || /^[-–—]+$/.test(v)) continue;
    // O D&D Beyond repete os nomes das magias em cada página: aqui vale a ordem, não o nome.
    const head = /^spellheader\d+$/.test(k) && /= ?(\w+)/.exec(v)?.[1];
    if (head) circle = SPELL_LEVEL[head.toLowerCase()] ?? `${Number.parseInt(head, 10)}º círculo`;
    else if (/^spellname\d+$/.test(k) || /^spells\d{3,}$/.test(k)) {
      const name = v.replace(/ ?(\[R\]|<C>)/g, "").trim();
      const have = spells.get(circle) ?? [];
      // "spell" é o exemplo que vem escrito em alguns formulários.
      if (!/^spell$/i.test(name) && !have.includes(name)) spells.set(circle, [...have, name]);
    }
    else if (!text.has(k)) text.set(k, v);
  }
  const first = (labels: readonly string[]) => labels.map((x) => text.get(x)).find(Boolean);
  const get = (label: Label) => first(LABELS[label]);
  const put = <K extends keyof Loose>(k: K, v: Loose[K] | undefined) => void (v !== undefined && (l[k] = v));

  put("name", get("name"));
  put("race", get("race"));
  put("cls", get("cls"));
  put("level", numberIn(get("level")));
  put("subclass", get("subclass"));
  put("background", get("background"));
  put("ac", numberIn(get("ac")));
  put("proficiency", numberIn(get("proficiency")));
  put("tempHp", numberIn(get("tempHp")));
  put("maxHp", numberIn(get("maxHp")));
  const hp = get("hp");
  // "28/31" ou "28 de 31".
  const both = hp && /(\d{1,4}) ?(?:\/|de|of) ?(\d{1,4})/.exec(hp);
  if (both) (l.hp = Number(both[1])), (l.maxHp ??= Number(both[2]));
  else put("hp", numberIn(hp));

  for (const a of ABILITIES) {
    const words = ABILITY_WORDS[a];
    const got = abilityFrom([first(words), first(words.flatMap((w) => [`${w}mod`, `mod${w}`, `modificadorde${w}`]))].filter((t) => t !== undefined));
    if (got.score !== undefined) l.scores[a] = got.score;
    else if (got.mod !== undefined) l.mods[a] = got.mod;
  }
  for (const s of SKILL_IDS) {
    const names = SKILL_WORDS[s].filter((w) => w.length > 3);
    const total = numberIn(first(names));
    if (total !== undefined) l.totals[s] = total;
    const mark = first(names.map((w) => `${w}prof`));
    if (mark) l.marks[s] = /^e/i.test(mark) ? 2 : 1;
    else if (names.some((w) => ticked.has(`${w}prof`))) l.marks[s] = "x";
  }
  for (const w of (get("skills") ?? "").split(/[,;\n]| e /)) {
    const s = skillOf(w.split(/[(+\-−–\d]/)[0]!);
    if (s) l.marks[s] ??= /especiali|expert/i.test(w) ? 2 : "x", (l.totals[s] ??= numberIn(w));
    if (s && l.totals[s] === undefined) delete l.totals[s];
  }
  for (const w of (get("expertise") ?? "").split(/[,;\n]| e /)) {
    const s = skillOf(w);
    if (s) l.marks[s] = 2;
  }

  for (let i = 1; i <= 12; i++) {
    const name = text.get(i === 1 ? "wpnname" : `wpnname${i}`) ?? (i === 1 ? text.get("wpnname1") : undefined);
    const hit = numberIn(text.get(`wpn${i}atkbonus`));
    const damage = text.get(`wpn${i}damage`);
    if (name) l.weapons.push({ name, ...(hit === undefined ? {} : { hit }), ...(damage ? { damage } : {}) });
  }
  for (const w of (get("weapons") ?? "").split(/[,;\n]| e /)) {
    const name = w.split(/[(:]? ?[+−–] ?\d|\(/)[0]!.trim();
    const hit = /(?:^|\s)([+−–-] ?\d{1,3})(?!\d| ?d)/.exec(w)?.[1]?.replace(/\s/g, "");
    const damage = /\d{1,3}d\d{1,3}(?: ?[+−–-] ?\d{1,3})?/.exec(w)?.[0];
    if (name) l.weapons.push({ name, ...(hit ? { hit: numberIn(hit)! } : {}), ...(damage ? { damage } : {}) });
  }

  const bag: string[] = [];
  for (let i = 0; i < 150; i++) {
    const name = text.get(`eqname${i}`);
    const n = text.get(`eqqty${i}`);
    if (name) bag.push(n && n !== "1" ? `${name} (${n})` : name);
  }
  bag.push(...(get("gear") ?? "").split(/[,;\n]/).map((x) => x.trim().replace(/^[-•*]/, "").trim()).filter(Boolean));
  const worn = (get("armor") ?? "").split(/[,;\n+]| e /).map((x) => x.trim()).filter(Boolean);
  l.gear = [...worn, ...bag];

  put("gold", numberIn(get("gp")));
  l.coins = COINS.flatMap(([name, labels]): [number, string][] => [[numberIn(first(labels)) ?? 0, name]]);

  if (spells.size) l.notes.push(["Magias", [...spells].map(([k, v]) => (k === "Magias" ? v.join(", ") : `${k}: ${v.join(", ")}`)).join("\n")]);
  if (bag.length) l.notes.push(["Mochila", bag.join(", ")]);

  /* Características do D&D Beyond: um texto só, partido em caixas */
  let traits = "";
  for (let i = 1; text.has(`featurestraits${i}`); i++) traits += `${text.get(`featurestraits${i}`)!}\n`;
  if (traits) {
    const lines = traits.split("\n").map((x) => x.split("•")[0]!.trim()).filter(Boolean);
    const at = lines.findIndex((x) => /^\*.*(subclass|primal path|bard college|divine domain|druid circle|martial archetype|monastic tradition|sacred oath|ranger archetype|roguish archetype|sorcerous origin|otherworldly patron|arcane tradition)/i.test(x));
    const pick = at < 0 ? undefined : lines.slice(at, at + 4).find((x, i) => (i ? x.startsWith("|") : x.includes("|")))?.split("|")[1];
    if (pick) l.subclass ??= pick.trim();
    const from = lines.findIndex((x) => /^=+\s*feats/i.test(x));
    const feats = from < 0 ? [] : lines.slice(from + 1).slice(0, (lines.slice(from + 1).findIndex((x) => x.startsWith("===")) + 1 || Infinity) - 1);
    const names = feats.filter((x) => x.startsWith("*")).map((x) => x.slice(1).trim());
    if (names.length) l.notes.push(["Talentos", names.join(", ")]);
  }
  for (const [title, labels] of NOTES) {
    const v = [...new Set(labels.map((x) => text.get(x)).filter((x) => x !== undefined))].join("\n");
    if (v) l.notes.push([title, v.replace(/===([^=\n]{1,80})===\s*/g, (_, t: string) => `${t.trim()}: `)]);
  }
  return l;
}

export function fromFields(fields: SheetField[], color: Character["color"], from = "PDF"): ImportResult {
  if (!fields.some((f) => typeof f.value === "string" && f.value.trim())) return fail("Os campos deste PDF estão vazios. Se ele foi preenchido em outro programa, abra lá e copie o texto para cá.");
  return assemble(readFields(fields, from), color);
}

/* ---------- texto solto ---------- */

const ALL_LABELS = new Set<string>([...Object.values(LABELS).flat(), ...NOTES.flatMap(([, x]) => x), ...COINS.flatMap(([, x]) => x), ...Object.values(ABILITY_WORDS).flat(), ...Object.values(SKILL_WORDS).flat().filter((w) => w.length > 3)]);

/** "Classe: Guerreiro 3" vira campo; o que não tem rótulo é procurado no texto inteiro. */
export function fromText(raw: string, color: Character["color"], from = "texto colado"): ImportResult {
  const text = tidy(raw);
  if (!text) return fail("Cole o texto da ficha primeiro.");
  if (text.startsWith("{")) return fromJson(raw, color);

  const fields: SheetField[] = [];
  const loners: string[] = [];
  let open: { name: string; value: string } | null = null;
  for (const line of text.split("\n")) {
    const said = line.replace(/^[-•*#\s]+/, "");
    const at = said.search(/[:=\t]/);
    if (at > 0 && at <= 41 && ALL_LABELS.has(key(said.slice(0, at)))) {
      open = { name: said.slice(0, at), value: said.slice(at + 1).trim() };
      fields.push(open);
    } else if (!line.trim()) open = null;
    else if (ALL_LABELS.has(key(line)) && key(line).length > 3) {
      // Título numa linha, conteúdo nas de baixo.
      open = { name: line, value: "" };
      fields.push(open);
    } else if (open) open.value += `${open.value ? "\n" : ""}${line.trim()}`;
    else loners.push(line.trim());
  }
  const l = readFields(fields, from);
  const flat = plain(text);

  const loneScores: Partial<Abilities> = {};
  for (const a of ABILITIES) {
    if (l.scores[a] !== undefined) continue;
    // "FOR 16 (+3)", "Força: 16". Só número logo depois: "for" e "con" também são palavras.
    const m = new RegExp(`(?:^|[^a-z])(?:${ABILITY_WORDS[a].join("|")}) ?[:=–-]? ?(\\d{1,2})(?!\\d| ?d\\d)`).exec(flat);
    if (m) loneScores[a] = clamp(Number(m[1]), 1, 30);
  }
  // Um só no meio do texto é frase ("for 1 ou 2 dias"); atributo anda em bando.
  if (Object.keys(loneScores).length + Object.keys(l.scores).length >= 3) Object.assign(l.scores, loneScores);
  // Tabela: os seis nomes numa linha, os seis números na outra.
  const table = /(?:for|str)\W{1,5}(?:des|dex)\W{1,5}con\W{1,5}int\W{1,5}(?:sab|wis)\W{1,5}(?:car|cha)\W{1,5}((?:\d{1,2}(?: ?\([^)]{0,8}\))?(?: ?[|,/])? ?){6})/.exec(flat);
  if (table) table[1]!.replace(/\([^)]{0,8}\)/g, " ").match(/\d{1,2}/g)!.slice(0, 6).forEach((n, i) => (l.scores[ABILITIES[i]!] = clamp(Number(n), 1, 30)));

  for (const s of SKILL_IDS) {
    if (l.totals[s] !== undefined || l.marks[s]) continue;
    const m = new RegExp(`(?:${SKILL_WORDS[s].filter((w) => w.length > 5).join("|")}) ?[:(]? ?([+−–-] ?\\d{1,3})`).exec(flat);
    if (m) l.totals[s] = numberIn(m[1]!.replace(/\s/g, ""))!;
  }

  const short = loners.slice(0, 12).join("\n");
  l.race ??= RACE_WORDS.map(([re]) => re.exec(plain(short))?.[0]).find(Boolean);
  if (!l.cls) {
    const said = CLASS_WORDS.map(([re]) => re.exec(plain(short))?.[0]).find(Boolean);
    // "Tabaxi Artífice 3": o site não tem, mas diz o que leu em vez de fingir que não viu.
    const line = loners.slice(1, 3).find((x) => /^[^\d:]{3,40}\s\d{1,2}$/.test(x) && !ALL_LABELS.has(key(x.replace(/\d{1,2}$/, ""))));
    if (said ?? line) l.cls = said ?? line!;
  }
  if (l.cls && l.level === undefined && !/\d/.test(l.cls)) {
    // Só letras: o que a pessoa escreveu não pode entrar cru numa expressão.
    const word = /[a-z]{3,30}/.exec(plain(l.cls))?.[0];
    const m = /(?:nivel|level|lvl|nv)\.? ?:? ?(\d{1,2})|(\d{1,2}) ?[ºo°]? ?nivel/.exec(flat) ?? (word ? new RegExp(`${word} (\\d{1,2})(?!\\d)`).exec(flat) : null);
    if (m) l.level = Number(m[1] ?? m[2]);
  }
  if (l.ac === undefined) l.ac = numberIn(/(?:^|[^a-z])(?:ca|ac) ?[:=]? ?(\d{1,2})(?!\d)/.exec(flat)?.[1]);
  if (l.ac === undefined) delete l.ac;
  if (l.maxHp === undefined && l.hp === undefined) {
    const m = /(?:^|[^a-z])(?:pv|hp) ?[:=]? ?(\d{1,3})(?: ?\/ ?(\d{1,3}))?/.exec(flat);
    if (m) (l.hp = Number(m[1])), (l.maxHp = Number(m[2] ?? m[1]));
  } else if (l.maxHp === undefined && l.hp !== undefined) l.maxHp = l.hp;
  // Primeira linha curta, sem número e sem rótulo: é o nome.
  const title = loners[0];
  if (!l.name && title) {
    const name = title.split(/[,(–—|]/)[0]!.trim();
    if (name.length <= 40 && !/\d/.test(name)) l.name = name;
  }
  return assemble(l, color);
}

/* ---------- arquivos JSON ---------- */

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
/** Caminho seguro num JSON que ninguém garantiu. */
const dig = (o: unknown, path: string): unknown => path.split(".").reduce<unknown>((x, k) => (isObject(x) && Object.hasOwn(x, k) ? x[k] : undefined), o);
const num = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" ? numberIn(v) : undefined);
const str = (v: unknown): string | undefined => (typeof v === "string" ? tidy(v) || undefined : undefined);
const unhtml = (s: string): string => s.replace(/<\/(p|div|li|h\d)>|<br ?\/?>/gi, "\n").replace(/<[^<>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").trim();

/** O arquivo que este site baixa. */
/** A mesa troca estes códigos ao guardar a ficha. */
const nextId = () => {
  let n = 0;
  return () => `novo${++n}`;
};

export const FILE_KIND = "im-the-master/ficha";
export const toFile = (c: Character): string => JSON.stringify({ kind: FILE_KIND, version: 1, character: c }, null, 2);
/** O nome de alguém ou de um lugar, do jeito que todo sistema aceita em arquivo. */
export const slug = (name: string, other: string): string => plain(name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || other;
export const fileName = (c: Character): string => `${slug(c.name, "personagem")}.ficha.json`;

export function fromJson(raw: string, color: Character["color"]): ImportResult {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return fail("O arquivo está cortado ou não é JSON. Baixe de novo e tente outra vez.");
  }
  if (dig(data, "kind") === FILE_KIND) {
    const parsed = CharacterSchema.safeParse(dig(data, "character"));
    if (!parsed.success) return fail("Esta ficha é daqui, mas foi alterada e não abre mais.");
    const c = parsed.data;
    const top = derive(c).maxHp;
    return { ok: true, character: { ...c, hp: c.hp > 0 ? Math.min(c.hp, top) : top }, from: "arquivo deste site", read: ["ficha inteira"], check: [] };
  }
  const sys = dig(data, "system") ?? dig(data, "data");
  if (isObject(sys) && isObject(sys.abilities)) return fromFoundry(data as Json, sys, color);
  return fail("Não reconheci este JSON. O site lê a ficha baixada daqui e a exportada do Foundry VTT.");
}

function fromFoundry(actor: Json, sys: Json, color: Character["color"]): ImportResult {
  if (actor.type !== undefined && actor.type !== "character") return fail("Este arquivo do Foundry é de um monstro ou NPC, não de um personagem.");
  const l = loose("Foundry VTT");
  const items = (Array.isArray(actor.items) ? actor.items : []).filter(isObject);
  const of = (...types: string[]) => items.filter((i) => types.includes(String(i.type)));
  const names = (...types: string[]) => of(...types).flatMap((i) => str(i.name) ?? []);
  const detail = (k: string, type: string) => names(type)[0] ?? (/\s|^[A-Z][a-z]+$/.test(str(dig(sys, `details.${k}`)) ?? "") ? str(dig(sys, `details.${k}`)) : undefined);
  const put = <K extends keyof Loose>(k: K, v: Loose[K] | undefined) => void (v !== undefined && (l[k] = v));

  put("name", str(actor.name));
  put("race", detail("race", "race"));
  put("background", detail("background", "background"));
  const classes = of("class").map((i) => `${str(i.name) ?? ""} ${num(dig(i, "system.levels") ?? dig(i, "data.levels")) ?? 1}`);
  if (classes.length) l.cls = classes.join(" / ");
  put("subclass", names("subclass")[0] ?? str(dig(of("class")[0], "system.subclass")) ?? str(dig(of("class")[0], "data.subclass")));

  const EN = { for: "str", des: "dex", con: "con", int: "int", sab: "wis", car: "cha" } as const;
  for (const a of ABILITIES) {
    const v = num(dig(sys, `abilities.${EN[a]}.value`));
    if (v !== undefined) l.scores[a] = v;
  }
  for (const s of SKILL_IDS) {
    const v = num(dig(sys, `skills.${SKILL_WORDS[s].at(-1)!}.value`));
    if (v !== undefined && v >= 1) l.marks[s] = v >= 2 ? 2 : 1;
  }

  put("tempHp", num(dig(sys, "attributes.hp.temp")));
  put("maxHp", num(dig(sys, "attributes.hp.max")));
  if (l.maxHp === undefined) {
    // Sem máximo gravado, o Foundry soma os dados de vida rolados em cada nível.
    const con = modOf(l.scores.con ?? 10);
    let total = 0;
    let rolled = false;
    for (const i of of("class")) {
      const die = Number(/\d+/.exec(str(dig(i, "system.hd.denomination")) ?? str(dig(i, "system.hitDice")) ?? "")?.[0] ?? 0);
      const adv = dig(i, "system.advancement");
      const hp = (Array.isArray(adv) ? adv : isObject(adv) ? Object.values(adv) : []).find((x) => dig(x, "type") === "HitPoints");
      for (const v of Object.values((dig(hp, "value") ?? {}) as Json)) {
        if (typeof v === "number") rolled = true;
        total += (v === "max" ? die : v === "avg" ? die / 2 + 1 : (num(v) ?? 0)) + con;
      }
    }
    if (rolled && total > 0) l.maxHp = total;
  }
  const hp = num(dig(sys, "attributes.hp.value"));
  // Sem o máximo não dá para saber se a pessoa está ferida: entra inteira.
  if (l.maxHp !== undefined) put("hp", hp);
  if (dig(sys, "attributes.ac.calc") === "flat" || dig(sys, "attributes.ac.calc") === undefined) put("ac", num(dig(sys, "attributes.ac.flat")) ?? num(dig(sys, "attributes.ac.value")));

  const worn = (i: Json) => (dig(i, "system.equipped") ?? dig(i, "data.equipped")) !== false;
  const count = (i: Json) => num(dig(i, "system.quantity") ?? dig(i, "data.quantity")) ?? 1;
  l.weapons = [...of("weapon")].sort((a, b) => Number(worn(b)) - Number(worn(a))).flatMap((i) => (str(i.name) ? [{ name: str(i.name)! }] : []));
  l.gear = of("equipment").filter(worn).flatMap((i) => str(i.name) ?? []);

  put("gold", num(dig(sys, "currency.gp")));
  l.coins = (["pp", "ep", "sp", "cp"] as const).map((k, i) => [num(dig(sys, `currency.${k}`)) ?? 0, COINS[i]![0]]);

  const spells = new Map<number, string[]>();
  for (const i of of("spell")) {
    const lv = num(dig(i, "system.level") ?? dig(i, "data.level")) ?? 0;
    if (str(i.name)) spells.set(lv, [...(spells.get(lv) ?? []), str(i.name)!]);
  }
  if (spells.size) l.notes.push(["Magias", [...spells].sort((a, b) => a[0] - b[0]).map(([lv, v]) => `${lv ? `${lv}º círculo` : "Truques"}: ${v.join(", ")}`).join("\n")]);
  const bag = of("weapon", "equipment", "consumable", "tool", "loot", "container", "backpack").flatMap((i) => (str(i.name) ? named(str(i.name)!, count(i)) : []));
  for (const [title, k] of [["Personalidade", "trait"], ["Ideais", "ideal"], ["Vínculos", "bond"], ["Defeitos", "flaw"], ["História", "biography.value"]] as const) {
    const v = str(dig(sys, `details.${k}`));
    if (v && unhtml(v)) l.notes.push([title, unhtml(v)]);
  }
  const made = assemble(l, color);
  const packed = stash([], bag.slice(0, ITEMS_MAX), nextId());
  return made.ok && packed?.length ? { ...made, character: { ...made.character, items: packed }, read: [...made.read, "a mochila"] } : made;
}
