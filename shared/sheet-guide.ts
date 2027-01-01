/**
 * Guias, proficiências, pacotes iniciais e contas ao vivo usados no preenchimento
 * da ficha. Tudo puro (sem React nem DOM) para ser testado junto das regras.
 * Material do SRD 5.1 (CC-BY-4.0), resumido e traduzido.
 */
import { counterOf } from "./classes";
import { derive, finalAbilities, modOf, proficiencyOf, type Character } from "./character";
import { signed, withMod } from "./dice";
import { plain } from "./import";
import { named, type NewItem } from "./items";
import {
  ABILITIES,
  STANDARD_ARRAY,
  WEAPON_IDS,
  armorOf,
  classOf,
  raceOf,
  weaponOf,
  type Abilities,
  type Ability,
  type ArmorId,
  type ArmorKind,
  type ClassId,
  type RaceId,
  type SkillId,
  type WeaponId,
  type WeaponPropId,
} from "./srd";

export const formatWeight = (kg: number): string => `${String(kg).replace(".", ",")} kg`;

/* ---------- glossários curtos ---------- */

export const WEAPON_PROPS: Record<WeaponPropId, { name: string; text: string }> = {
  acuidade: {
    name: "Acuidade",
    text: "Você escolhe usar Força ou Destreza no ataque e no dano (o site pega o maior).",
  },
  leve: {
    name: "Leve",
    text: "Fácil de manejar: permite atacar com uma segunda arma leve usando a ação bônus.",
  },
  pesada: {
    name: "Pesada",
    text: "Grande demais para raças Pequenas (halfling e gnomo atacam com desvantagem).",
  },
  duasmaos: {
    name: "Duas mãos",
    text: "Precisa das duas mãos para atacar — não combina com escudo ao mesmo tempo.",
  },
  versatil: {
    name: "Versátil",
    text: "Pode ser usada com uma mão (junto com escudo) ou com duas mãos para causar mais dano.",
  },
  arremesso: {
    name: "Arremesso",
    text: "Você pode jogar a arma usando o mesmo atributo do golpe corpo a corpo.",
  },
  municao: {
    name: "Munição",
    text: "Exige flechas ou virotes; no fim do combate dá para recuperar metade.",
  },
  recarga: {
    name: "Recarga",
    text: "Dispara só uma vez por ação, ação bônus ou reação, mesmo com Ataque Extra.",
  },
  monge: {
    name: "Arma de monge",
    text: "Sem armadura nem escudo, o monge usa Destreza e o dado de Artes Marciais.",
  },
};

export const ARMOR_KINDS: Record<ArmorKind, { name: string; short: string; about: string }> = {
  nenhuma: {
    name: "Sem armadura",
    short: "Livre",
    about: "Soma toda a Destreza. Bárbaro, monge e feiticeiro dracônico têm cálculo próprio.",
  },
  leve: {
    name: "Leve",
    short: "Leve",
    about: "Soma toda a Destreza. Ótima para quem é ágil e precisa ficar quieto.",
  },
  media: {
    name: "Média",
    short: "Média",
    about: "Soma Destreza até no máximo +2. Equilíbrio entre mobilidade e proteção.",
  },
  pesada: {
    name: "Pesada",
    short: "Pesada",
    about: "Ignora Destreza, exige Força nas melhores e atrapalha Furtividade.",
  },
};

/* ---------- proficiências ---------- */

export type ClassProficiency = {
  armors: readonly ArmorKind[];
  shield: boolean;
  weapons: "todas" | "simples" | readonly WeaponId[];
  /** Armas marciais específicas além da lista base (ex.: bardo, ladino, monge). */
  extraWeapons?: readonly WeaponId[];
  armorText: string;
  weaponText: string;
};

export const CLASS_PROFICIENCIES: Record<ClassId, ClassProficiency> = {
  barbaro: {
    armors: ["nenhuma", "leve", "media"],
    shield: true,
    weapons: "todas",
    armorText: "leves, médias e escudos",
    weaponText: "simples e marciais",
  },
  bardo: {
    armors: ["nenhuma", "leve"],
    shield: false,
    weapons: "simples",
    extraWeapons: ["espadalonga", "rapieira", "espadacurta"],
    armorText: "leves",
    weaponText: "simples, espada longa, espada curta e rapieira",
  },
  bruxo: {
    armors: ["nenhuma", "leve"],
    shield: false,
    weapons: "simples",
    armorText: "leves",
    weaponText: "simples",
  },
  clerigo: {
    armors: ["nenhuma", "leve", "media"],
    shield: true,
    weapons: "simples",
    armorText: "leves, médias e escudos (pesadas no Domínio da Vida)",
    weaponText: "simples",
  },
  druida: {
    armors: ["nenhuma", "leve", "media"],
    shield: true,
    weapons: ["clava", "adaga", "maca", "bordao", "lanca", "cimitarra"],
    armorText: "leves, médias e escudos (evita metal)",
    weaponText: "clava, adaga, maça, bordão, lança e cimitarra",
  },
  feiticeiro: {
    armors: ["nenhuma"],
    shield: false,
    weapons: ["adaga", "bordao", "besta"],
    armorText: "nenhuma",
    weaponText: "adaga, bordão e besta leve",
  },
  guerreiro: {
    armors: ["nenhuma", "leve", "media", "pesada"],
    shield: true,
    weapons: "todas",
    armorText: "todas as armaduras e escudos",
    weaponText: "simples e marciais",
  },
  ladino: {
    armors: ["nenhuma", "leve"],
    shield: false,
    weapons: "simples",
    extraWeapons: ["espadalonga", "rapieira", "espadacurta"],
    armorText: "leves",
    weaponText: "simples, espada longa, espada curta e rapieira",
  },
  mago: {
    armors: ["nenhuma"],
    shield: false,
    weapons: ["adaga", "bordao", "besta"],
    armorText: "nenhuma",
    weaponText: "adaga, bordão e besta leve",
  },
  monge: {
    armors: ["nenhuma"],
    shield: false,
    weapons: "simples",
    extraWeapons: ["espadacurta"],
    armorText: "nenhuma",
    weaponText: "simples e espada curta",
  },
  paladino: {
    armors: ["nenhuma", "leve", "media", "pesada"],
    shield: true,
    weapons: "todas",
    armorText: "todas as armaduras e escudos",
    weaponText: "simples e marciais",
  },
  patrulheiro: {
    armors: ["nenhuma", "leve", "media"],
    shield: true,
    weapons: "todas",
    armorText: "leves, médias e escudos",
    weaponText: "simples e marciais",
  },
};

export const RACE_WEAPON_PROFS: Partial<Record<RaceId, readonly WeaponId[]>> = {
  elfo: ["espadalonga", "espadacurta", "arcocurto", "arcolongo"],
  anao: ["machadinha", "martelo"],
};

export function hasArmorProficiency(c: Pick<Character, "cls" | "subclass">, kind: ArmorKind): { proficient: boolean; source?: string } {
  if (kind === "nenhuma") return { proficient: true };
  if (CLASS_PROFICIENCIES[c.cls].armors.includes(kind)) return { proficient: true, source: classOf(c.cls).name };
  if (kind === "pesada" && c.cls === "clerigo" && !c.subclass) return { proficient: true, source: "Domínio da Vida" };
  return { proficient: false };
}

export function hasWeaponProficiency(c: Pick<Character, "race" | "cls">, weaponId: WeaponId): { proficient: boolean; source?: string } {
  const w = weaponOf(weaponId);
  if (w.category === "natural") return { proficient: true };
  const p = CLASS_PROFICIENCIES[c.cls];
  if (p.weapons === "todas") return { proficient: true, source: classOf(c.cls).name };
  if (p.weapons === "simples" && (w.category === "simples" || p.extraWeapons?.includes(weaponId))) {
    return { proficient: true, source: classOf(c.cls).name };
  }
  if (Array.isArray(p.weapons) && p.weapons.includes(weaponId)) {
    return { proficient: true, source: classOf(c.cls).name };
  }
  if (RACE_WEAPON_PROFS[c.race]?.includes(weaponId)) {
    return { proficient: true, source: raceOf(c.race).name };
  }
  return { proficient: false };
}

export function classProficiencySummary(c: Pick<Character, "cls" | "subclass">): string {
  const p = CLASS_PROFICIENCIES[c.cls];
  const armorText =
    c.cls === "clerigo"
      ? c.subclass
        ? "armaduras leves, médias e escudos"
        : "armaduras leves, médias, pesadas (Vida) e escudos"
      : p.armorText.startsWith("todas")
        ? p.armorText
        : `armaduras ${p.armorText}`;
  return `${classOf(c.cls).name} usa: ${armorText}; armas ${p.weaponText}.`;
}

/* ---------- prévias ao vivo de equipamento ---------- */

export type ArmorPreview = {
  ac: number;
  formula: string;
  proficient: boolean;
  profSource?: string;
  warnings: string[];
  note?: string;
};

export function armorFormula(c: Pick<Character, "cls" | "subclass">, armorId: ArmorId, shield: boolean): string {
  const armor = armorOf(armorId);
  const draconic = c.cls === "feiticeiro" && !c.subclass;
  let base = `${armor.base}`;
  if (armorId === "nenhuma") {
    if (c.cls === "barbaro") base = "10 + DES + CON";
    else if (c.cls === "monge" && !shield) base = "10 + DES + SAB";
    else if (draconic) base = "13 + DES";
    else base = "10 + DES";
  } else if (armor.maxDex === 2) {
    base = `${armor.base} + DES (máx. +2)`;
  } else if (armor.maxDex === 0) {
    base = `${armor.base} fixo`;
  } else {
    base = `${armor.base} + DES`;
  }
  return shield ? `${base} + 2 (escudo)` : base;
}

export function armorPreview(c: Character, armorId: ArmorId, shield = c.shield): ArmorPreview {
  const armor = armorOf(armorId);
  const abilities = finalAbilities(c);
  const ac = derive({ ...c, armor: armorId, shield, fixed: undefined }).ac;
  const prof = hasArmorProficiency(c, armor.kind);
  const warnings: string[] = [];
  if (!prof.proficient) {
    warnings.push("Sem proficiência: desvantagem em ataques e testes físicos, e não lança magias.");
  }
  if (armor.minStr && abilities.for < armor.minStr) {
    warnings.push(`Exige Força ${armor.minStr} (você tem ${abilities.for}): deslocamento cai 3 m.`);
  }
  if (armor.stealthDisadv) {
    warnings.push("Desvantagem em Furtividade.");
  }
  if (c.cls === "monge" && armorId !== "nenhuma") {
    warnings.push("Com armadura, o monge perde Defesa e Movimento sem Armadura.");
  }
  if (c.cls === "barbaro" && armor.kind === "pesada") {
    warnings.push("Armadura pesada impede Fúria e Movimento Rápido do bárbaro.");
  }
  let note: string | undefined;
  if (armorId === "nenhuma") {
    if (c.cls === "barbaro") note = "Usa Defesa sem Armadura (CON entra na CA).";
    else if (c.cls === "monge" && !shield) note = "Usa Defesa sem Armadura (SAB entra na CA).";
    else if (c.cls === "feiticeiro" && !c.subclass) note = "Usa Resiliência Dracônica (CA base 13).";
  }
  return {
    ac,
    formula: armorFormula(c, armorId, shield),
    proficient: prof.proficient,
    ...(prof.source ? { profSource: prof.source } : {}),
    warnings,
    ...(note ? { note } : {}),
  };
}

export const SHIELD_COST = "10 PO";
export const SHIELD_WEIGHT = 3;

export function shieldPreview(c: Character): { proficient: boolean; bonus: number; warnings: string[] } {
  const proficient = CLASS_PROFICIENCIES[c.cls].shield;
  const warnings: string[] = [];
  if (!proficient) {
    warnings.push("Sem proficiência: desvantagem em ataques e testes físicos, e não lança magias.");
  }
  if (c.cls === "monge") {
    warnings.push("Com escudo, o monge perde Defesa e Movimento sem Armadura.");
  }
  const twoHanded = [...c.weapons, ...(c.arms ?? []).map((a) => a.base)].filter((id) => weaponOf(id).props.includes("duasmaos"));
  if (twoHanded.length > 0) {
    warnings.push("Você escolheu arma de duas mãos — em combate, não dá para usar os dois ao mesmo tempo.");
  }
  return { proficient, bonus: 2, warnings };
}

export type WeaponPreview = {
  id: WeaponId;
  name: string;
  hit: number;
  damage: string;
  versatileDamage?: string;
  abilityUsed: "for" | "des";
  usedReason?: "acuidade" | "monge";
  proficient: boolean;
  profSource?: string;
  warnings: string[];
  recommended: boolean;
};

export function weaponPreview(c: Character, weaponId: WeaponId): WeaponPreview {
  const w = weaponOf(weaponId);
  const abilities = finalAbilities(c);
  const mods = { for: modOf(abilities.for), des: modOf(abilities.des) };
  const proficiency = proficiencyOf(c.level);
  const monk = c.cls === "monge" && (weaponId === "desarmado" || weaponId === "bordao" || weaponId === "espadacurta");
  const finesse = w.ability === "acuidade" || monk;
  const abilityUsed: "for" | "des" = finesse ? (mods.des >= mods.for ? "des" : "for") : (w.ability as "for" | "des");
  const mod = mods[abilityUsed];
  const die = weaponId === "desarmado" && c.cls === "monge" ? `1d${counterOf("monge", "arteMarcial", c.level)}` : w.die;
  const prof = hasWeaponProficiency(c, weaponId);
  const warnings: string[] = [];
  if (!prof.proficient) {
    warnings.push("Fora da proficiência: rola ataque sem o bônus de proficiência.");
  }
  if (w.props.includes("pesada") && raceOf(c.race).size === "Pequeno") {
    warnings.push("Arma pesada: raças Pequenas atacam com desvantagem.");
  }
  const bestPhys: "for" | "des" = mods.des >= mods.for ? "des" : "for";
  const starter = classOf(c.cls).weapons.includes(weaponId);
  const recommended = starter || (prof.proficient && abilityUsed === bestPhys && warnings.length === 0 && w.category !== "natural");
  return {
    id: weaponId,
    name: w.name,
    hit: mod + proficiency,
    damage: withMod(die, mod),
    ...(w.versatileDie ? { versatileDamage: withMod(w.versatileDie, mod) } : {}),
    abilityUsed,
    ...(monk ? { usedReason: "monge" as const } : w.ability === "acuidade" ? { usedReason: "acuidade" as const } : {}),
    proficient: prof.proficient,
    ...(prof.source ? { profSource: prof.source } : {}),
    warnings,
    recommended,
  };
}

/* ---------- antecedentes sugeridos ---------- */

export type BackgroundPreset = {
  id: string;
  name: string;
  skills: readonly [SkillId, SkillId];
  about: string;
  prompt: string;
};

export const BACKGROUNDS: readonly BackgroundPreset[] = [
  {
    id: "acolito",
    name: "Acólito",
    skills: ["intuicao", "religiao"],
    about: "Cresceu em um templo ou ordem religiosa. Tem abrigo e respeito entre os fiéis.",
    prompt: "Qual divindade ou símbolo você carrega, e quem ainda espera por você no templo?",
  },
  {
    id: "forasteiro",
    name: "Forasteiro",
    skills: ["atletismo", "sobrevivencia"],
    about: "Vida longe das muralhas: orienta-se fácil na mata e encontra comida para o grupo.",
    prompt: "De que terra selvagem você veio e o que fez você procurar a cidade?",
  },
  {
    id: "soldado",
    name: "Soldado",
    skills: ["atletismo", "intimidacao"],
    about: "Treinado em campanhas e guardas. Reconhece patentes e ganha respeito em quartéis.",
    prompt: "Qual foi sua última batalha e que cicatriz ou lembrança ficou dela?",
  },
  {
    id: "criminoso",
    name: "Criminoso",
    skills: ["enganacao", "furtividade"],
    about: "Conhece vielas, senhas e contatos no submundo — sabe quem comprar e onde se esconder.",
    prompt: "Que dívida, crime ou contato antigo ainda pode bater à sua porta?",
  },
  {
    id: "sabio",
    name: "Sábio",
    skills: ["arcanismo", "historia"],
    about: "Passou anos em bibliotecas e arquivos. Sabe onde buscar uma resposta que ninguém sabe.",
    prompt: "Que mistério ou livro perdido move a sua busca?",
  },
  {
    id: "marinheiro",
    name: "Marinheiro",
    skills: ["atletismo", "percepcao"],
    about: "Acostumado a convés molhado, tempestades e portos. Consegue carona em navios de passagem.",
    prompt: "Qual foi o nome do seu último navio e por que você desembarcou?",
  },
  {
    id: "artista",
    name: "Artista",
    skills: ["acrobacia", "atuacao"],
    about: "Músico, ator ou contador de histórias. Garante cama e comida em tavernas com o seu ofício.",
    prompt: "Qual é a sua apresentação favorita e o que o público sempre comenta?",
  },
  {
    id: "heroi",
    name: "Herói do povo",
    skills: ["adestrar", "sobrevivencia"],
    about: "Saiu de gente comum para defender a vila. Camponeses acolhem e protegem você.",
    prompt: "Qual feito simples transformou você em herói na sua cidade natal?",
  },
  {
    id: "nobre",
    name: "Nobre",
    skills: ["historia", "persuasao"],
    about: "Criado entre salões, brasões e protocolos. Tem portas abertas junto à elite.",
    prompt: "O que sua família espera de você — e por que você pegou a estrada?",
  },
];

export const findBackground = (name?: string): BackgroundPreset | undefined => {
  if (!name?.trim()) return undefined;
  const q = plain(name);
  return BACKGROUNDS.find((b) => plain(b.name) === q);
};

/* ---------- pacotes iniciais (SRD) e itens avulsos ---------- */

export type AdventurePack = {
  id: string;
  srdIndex: string;
  name: string;
  cost: string;
  about: string;
  recommendedFor: readonly ClassId[];
  items: readonly string[];
};

export const ADVENTURE_PACKS: readonly AdventurePack[] = [
  {
    id: "explorador",
    srdIndex: "explorers-pack",
    name: "Pacote de explorador",
    cost: "10 PO",
    about: "Viagens longas ao ar livre, acampamento e estradas frias.",
    recommendedFor: ["barbaro", "guerreiro", "paladino", "patrulheiro", "druida", "monge"],
    items: ["Mochila", "Saco de dormir", "Kit de refeição", "Caixa de fogo", "10× Tocha", "10× Rações (1 dia)", "Odre", "Corda de cânhamo (15 m)"],
  },
  {
    id: "aventureiro",
    srdIndex: "dungeoneers-pack",
    name: "Pacote de aventureiro",
    cost: "12 PO",
    about: "Masmorras, portas emperradas, escaladas e ruínas escuras.",
    recommendedFor: ["guerreiro", "ladino", "paladino", "patrulheiro", "monge", "feiticeiro"],
    items: ["Mochila", "Pé de cabra", "Martelo", "10× Píton", "10× Tocha", "Caixa de fogo", "10× Rações (1 dia)", "Odre", "Corda de cânhamo (15 m)"],
  },
  {
    id: "assaltante",
    srdIndex: "burglars-pack",
    name: "Pacote de assaltante",
    cost: "16 PO",
    about: "Infiltração, armadilhas, escuridão controlada e fugas rápidas.",
    recommendedFor: ["ladino"],
    items: [
      "Mochila",
      "Esferas de metal (saco com 1.000)",
      "Barbante (3 m)",
      "Sino",
      "5× Vela",
      "Pé de cabra",
      "Martelo",
      "10× Píton",
      "Lanterna coberta",
      "2× Óleo (frasco)",
      "5× Rações (1 dia)",
      "Caixa de fogo",
      "Odre",
      "Corda de cânhamo (15 m)",
    ],
  },
  {
    id: "estudioso",
    srdIndex: "scholars-pack",
    name: "Pacote de estudioso",
    cost: "40 PO",
    about: "Pesquisas, anotações arcanas, mapas e cartas.",
    recommendedFor: ["mago", "bruxo"],
    items: ["Mochila", "Livro", "Tinta (frasco de 30 ml)", "Caneta-tinteiro", "10× Pergaminho (uma folha)", "Saquinho de areia", "Faca pequena"],
  },
  {
    id: "sacerdote",
    srdIndex: "priests-pack",
    name: "Pacote de sacerdote",
    cost: "19 PO",
    about: "Rituais, vigílias, conforto e cerimônias no caminho.",
    recommendedFor: ["clerigo", "paladino"],
    items: ["Mochila", "Cobertor", "10× Vela", "Caixa de fogo", "2× Rações (1 dia)", "Odre", "Caixa de esmolas", "2× Bloco de incenso", "Incensário", "Vestes"],
  },
  {
    id: "artista",
    srdIndex: "entertainers-pack",
    name: "Pacote de artista",
    cost: "40 PO",
    about: "Tavernas, disfarces e chamar (ou despistar) atenção.",
    recommendedFor: ["bardo"],
    items: ["Mochila", "Saco de dormir", "2× Roupas de fantasia", "5× Vela", "5× Rações (1 dia)", "Odre", "Kit de disfarce"],
  },
  {
    id: "diplomata",
    srdIndex: "diplomats-pack",
    name: "Pacote de diplomata",
    cost: "39 PO",
    about: "Negociações, corte, contratos e boa apresentação.",
    recommendedFor: ["bardo", "bruxo"],
    items: [
      "Baú",
      "2× Estojo para mapas ou pergaminhos",
      "Roupas finas",
      "Tinta (frasco de 30 ml)",
      "Caneta-tinteiro",
      "Lâmpada",
      "2× Óleo (frasco)",
      "5× Papel (uma folha)",
      "Perfume (frasco)",
      "Cera para lacre",
      "Sabão",
    ],
  },
];

/** O pacote aberto, pronto para a mochila: "10× Tocha" são dez tochas. */
export const packItems = (pack: AdventurePack): NewItem[] =>
  pack.items.map((line) => {
    const m = /^(\d+)× (.+)$/.exec(line);
    return m ? named(m[2]!, Number(m[1])) : named(line);
  });

export type UsefulItem = { id: string; name: string; cost: string; about: string; /** O que entra na mochila, com o nome do livro. */ gives: NewItem };

export const USEFUL_ITEMS: readonly UsefulItem[] = [
  { id: "pocao", name: "Poção de cura", cost: "50 PO", about: "Ação: recupera 2d4+2 PV.", gives: named("Poção de cura") },
  { id: "corda", name: "Corda de cânhamo (15 m)", cost: "1 PO", about: "Amarrar, escalar e puxar aliados.", gives: named("Corda de cânhamo (15 m)") },
  { id: "tochas", name: "Tochas (5)", cost: "5 PC", about: "Luz plena 6 m, penumbra mais 6 m (1 h).", gives: named("Tocha", 5) },
  { id: "kitcurandeiro", name: "Kit de curandeiro", cost: "5 PO", about: "10 usos: estabiliza quem está a 0 PV sem teste.", gives: { ...named("Kit de curandeiro"), charges: { left: 10, max: 10 } } },
  { id: "ferramentasladrao", name: "Ferramentas de ladrão", cost: "25 PO", about: "Abrir fechaduras e desarmar armadilhas.", gives: named("Ferramentas de ladrão") },
  { id: "pedecabra", name: "Pé de cabra", cost: "2 PO", about: "Vantagem em Força para forçar portas e caixotes.", gives: named("Pé de cabra") },
  { id: "lanterna", name: "Lanterna furta-fogo", cost: "10 PO", about: "Cone de luz plena 18 m + 18 m penumbra (6 h/óleo).", gives: named("Lanterna furta-fogo") },
  { id: "simbolosagrado", name: "Símbolo sagrado (amuleto)", cost: "5 PO", about: "Substitui materiais baratos de magias divinas.", gives: named("Amuleto") },
  { id: "focoarcano", name: "Foco arcano (cristal)", cost: "10 PO", about: "Substitui materiais baratos de magias arcanas.", gives: named("Cristal") },
  { id: "grimorio", name: "Grimório", cost: "50 PO", about: "Caderno de couro onde o mago guarda e copia magias.", gives: named("Grimório") },
];

export const NOTES_LIMIT = 4000;

/* ---------- nomes sugeridos por raça ---------- */

export const RACE_NAMES: Record<RaceId, readonly string[]> = {
  humano: ["Helena", "Caio", "Beatriz", "Tomás", "Lívia", "Mateus", "Clara", "Rafael", "Sofia", "Bento"],
  anao: ["Thrain", "Bram", "Bruna", "Dori", "Hilda", "Garrick", "Nora", "Torin", "Freya", "Balin"],
  elfo: ["Lirael", "Aelar", "Sylvi", "Elenor", "Faelar", "Naeris", "Taelen", "Ysera", "Caelin", "Arwen"],
  halfling: ["Tobi", "Pippa", "Milo", "Lola", "Bico", "Cora", "Nilo", "Teca", "Sam", "Gina"],
  draconato: ["Vrak", "Arjhan", "Sora", "Kriv", "Nala", "Torinn", "Biri", "Rhogar", "Mishann", "Zarek"],
  gnomo: ["Zook", "Tink", "Boddyn", "Nyx", "Pipo", "Zanna", "Wrenn", "Fini", "Gimble", "Pip"],
  meioelfo: ["Darian", "Selene", "Lucca", "Mirela", "Kael", "Íris", "Vitor", "Elora", "Rowan", "Tália"],
  meioorc: ["Grom", "Shag", "Kira", "Durok", "Vega", "Morg", "Rasha", "Thok", "Yara", "Hruk"],
  tiefling: ["Malakor", "Zara", "Kaelen", "Vesper", "Orpheus", "Nemeia", "Azazel", "Lilit", "Caim", "Sable"],
};

export function suggestName(race: RaceId, current = "", rng: (sides: number) => number = (n) => Math.floor(Math.random() * n) + 1): string {
  const pool = RACE_NAMES[race].filter((n) => plain(n) !== plain(current));
  const list = pool.length ? pool : RACE_NAMES[race];
  return list[(Math.max(1, rng(list.length)) - 1) % list.length]!;
}

/* ---------- métodos de atributos ---------- */

export const POINT_BUY_BUDGET = 27;
export const POINT_BUY_COST: Record<number, number> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
};

export function pointBuySpent(base: Abilities): number | null {
  let total = 0;
  for (const a of ABILITIES) {
    const cost = POINT_BUY_COST[base[a]];
    if (cost === undefined) return null;
    total += cost;
  }
  return total;
}

export function nextPointCost(value: number): number | null {
  if (value < 8 || value >= 15) return null;
  return POINT_BUY_COST[value + 1]! - POINT_BUY_COST[value]!;
}

export function isStandardArray(base: Abilities): boolean {
  const sorted = ABILITIES.map((a) => base[a]).sort((a, b) => b - a);
  return sorted.every((v, i) => v === STANDARD_ARRAY[i]);
}

export function swapStandardScore(base: Abilities, ability: Ability, nextValue: number): Abilities {
  const current = base[ability];
  if (current === nextValue) return base;
  const other = ABILITIES.find((a) => a !== ability && base[a] === nextValue);
  return other ? { ...base, [ability]: nextValue, [other]: current } : { ...base, [ability]: nextValue };
}

export function standardArrayForClass(cls: ClassId): Abilities {
  const priority = classOf(cls).priority;
  return Object.fromEntries(priority.map((a, i) => [a, STANDARD_ARRAY[i]!])) as Abilities;
}

export type RolledScore = { dice: [number, number, number, number]; droppedIndex: number; total: number };

export function roll4d6Set(rng: (sides: number) => number = (n) => Math.floor(Math.random() * n) + 1): RolledScore[] {
  return Array.from({ length: 6 }, () => {
    const dice: [number, number, number, number] = [rng(6), rng(6), rng(6), rng(6)];
    let droppedIndex = 0;
    for (let i = 1; i < 4; i++) if (dice[i]! < dice[droppedIndex]!) droppedIndex = i;
    const total = dice.reduce((s, d, i) => (i === droppedIndex ? s : s + d), 0);
    return { dice, droppedIndex, total };
  }).sort((a, b) => b.total - a.total);
}

export function assignScoresByClass(cls: ClassId, totals: readonly number[]): Abilities {
  const sorted = [...totals].sort((a, b) => b - a);
  const priority = classOf(cls).priority;
  return Object.fromEntries(priority.map((a, i) => [a, sorted[i] ?? 10])) as Abilities;
}

export function weaponLineSummary(c: Character, weaponId: WeaponId): string {
  const wp = weaponPreview(c, weaponId);
  return `${wp.name} ${signed(wp.hit)} (${wp.damage})`;
}

export const ALL_WEAPON_IDS = WEAPON_IDS;
