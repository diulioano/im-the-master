/**
 * Conteúdo de regras do SRD 5.1 (CC-BY-4.0, Wizards of the Coast), traduzido.
 * Nada aqui vem dos livros de expansão nem de campanhas oficiais.
 */

import { SRD_MONSTERS, type SrdMonsterId } from "./monsters.gen";
import { OWN_MONSTERS, type OwnMonsterId } from "./own";

export const SRD_ATTRIBUTION =
  "Este site usa material do System Reference Document 5.1, da Wizards of the Coast LLC, disponível em dnd.wizards.com/resources/systems-reference-document sob a licença Creative Commons Attribution 4.0 International. Tradução e adaptação nossas.";

export const ABILITIES = ["for", "des", "con", "int", "sab", "car"] as const;
export type Ability = (typeof ABILITIES)[number];
export type Abilities = Record<Ability, number>;

export const ABILITY_NAME: Record<Ability, string> = {
  for: "Força",
  des: "Destreza",
  con: "Constituição",
  int: "Inteligência",
  sab: "Sabedoria",
  car: "Carisma",
};

export const SKILLS = {
  acrobacia: { name: "Acrobacia", ability: "des" },
  arcanismo: { name: "Arcanismo", ability: "int" },
  atletismo: { name: "Atletismo", ability: "for" },
  atuacao: { name: "Atuação", ability: "car" },
  enganacao: { name: "Enganação", ability: "car" },
  furtividade: { name: "Furtividade", ability: "des" },
  historia: { name: "História", ability: "int" },
  intimidacao: { name: "Intimidação", ability: "car" },
  intuicao: { name: "Intuição", ability: "sab" },
  investigacao: { name: "Investigação", ability: "int" },
  adestrar: { name: "Lidar com animais", ability: "sab" },
  medicina: { name: "Medicina", ability: "sab" },
  natureza: { name: "Natureza", ability: "int" },
  percepcao: { name: "Percepção", ability: "sab" },
  persuasao: { name: "Persuasão", ability: "car" },
  prestidigitacao: { name: "Prestidigitação", ability: "des" },
  religiao: { name: "Religião", ability: "int" },
  sobrevivencia: { name: "Sobrevivência", ability: "sab" },
} as const satisfies Record<string, { name: string; ability: Ability }>;
export type SkillId = keyof typeof SKILLS;
export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];

/* ---------- raças ---------- */

export type Race = {
  name: string;
  bonus: Partial<Abilities>;
  /** Pontos de +1 que o jogador distribui (meio-elfo). */
  freeBonus?: number;
  /** Deslocamento em metros (1 quadrado = 1,5 m). */
  speed: number;
  size: "Médio" | "Pequeno";
  darkvision: boolean;
  skills?: SkillId[];
  /** Perícias extras à escolha. */
  freeSkills?: number;
  hpPerLevel?: number;
  traits: { name: string; text: string }[];
};

export const RACES = {
  humano: {
    name: "Humano",
    bonus: { for: 1, des: 1, con: 1, int: 1, sab: 1, car: 1 },
    speed: 9,
    size: "Médio",
    darkvision: false,
    traits: [{ name: "Versátil", text: "+1 em todos os atributos e um idioma extra." }],
  },
  anao: {
    name: "Anão da colina",
    bonus: { con: 2, sab: 1 },
    speed: 7.5,
    size: "Médio",
    darkvision: true,
    hpPerLevel: 1,
    traits: [
      { name: "Resiliência anã", text: "Vantagem em resistências contra veneno e resistência a dano de veneno." },
      { name: "Tenacidade anã", text: "+1 ponto de vida por nível." },
      { name: "Conhecimento de pedra", text: "Dobro da proficiência em História sobre trabalhos em pedra." },
    ],
  },
  elfo: {
    name: "Alto elfo",
    bonus: { des: 2, int: 1 },
    speed: 9,
    size: "Médio",
    darkvision: true,
    skills: ["percepcao"],
    traits: [
      { name: "Ancestral feérico", text: "Vantagem contra ser enfeitiçado; magia não faz você dormir." },
      { name: "Transe", text: "Quatro horas de meditação valem por um descanso longo." },
      { name: "Truque", text: "Conhece um truque de mago." },
    ],
  },
  halfling: {
    name: "Halfling pés-leves",
    bonus: { des: 2, car: 1 },
    speed: 7.5,
    size: "Pequeno",
    darkvision: false,
    traits: [
      { name: "Sortudo", text: "Ao tirar 1 natural num d20 de ataque, teste ou resistência, role de novo e fique com o novo valor." },
      { name: "Corajoso", text: "Vantagem em resistências contra ficar amedrontado." },
      { name: "Furtividade natural", text: "Pode se esconder atrás de uma criatura maior que você." },
    ],
  },
  draconato: {
    name: "Draconato",
    bonus: { for: 2, car: 1 },
    speed: 9,
    size: "Médio",
    darkvision: false,
    traits: [
      { name: "Sopro", text: "Ação: 2d6 de dano do seu ancestral em área; resistência CD 8 + CON + proficiência reduz à metade." },
      { name: "Resistência a dano", text: "Resistência ao tipo de dano do seu ancestral dracônico." },
    ],
  },
  gnomo: {
    name: "Gnomo das rochas",
    bonus: { int: 2, con: 1 },
    speed: 7.5,
    size: "Pequeno",
    darkvision: true,
    traits: [
      { name: "Esperteza gnômica", text: "Vantagem em resistências de INT, SAB e CAR contra magia." },
      { name: "Engenhoqueiro", text: "Constrói pequenos mecanismos com ferramentas de funileiro." },
    ],
  },
  meioelfo: {
    name: "Meio-elfo",
    bonus: { car: 2 },
    freeBonus: 2,
    freeSkills: 2,
    speed: 9,
    size: "Médio",
    darkvision: true,
    traits: [
      { name: "Ancestral feérico", text: "Vantagem contra ser enfeitiçado; magia não faz você dormir." },
      { name: "Versatilidade em perícias", text: "Proficiência em duas perícias à escolha." },
    ],
  },
  meioorc: {
    name: "Meio-orc",
    bonus: { for: 2, con: 1 },
    speed: 9,
    size: "Médio",
    darkvision: true,
    skills: ["intimidacao"],
    traits: [
      { name: "Resistência implacável", text: "Uma vez por descanso longo, ao cair a 0 PV, fica com 1." },
      { name: "Ataques selvagens", text: "Num crítico corpo a corpo, role um dado de dano da arma a mais." },
    ],
  },
  tiefling: {
    name: "Tiefling",
    bonus: { car: 2, int: 1 },
    speed: 9,
    size: "Médio",
    darkvision: true,
    traits: [
      { name: "Resistência infernal", text: "Resistência a dano de fogo." },
      { name: "Legado infernal", text: "Conhece taumaturgia; repreensão infernal no nível 3 e escuridão no nível 5." },
    ],
  },
} as const satisfies Record<string, Race>;
export type RaceId = keyof typeof RACES;
export const RACE_IDS = Object.keys(RACES) as RaceId[];
export const raceOf = (id: RaceId): Race => RACES[id];

/* ---------- equipamento ---------- */

/** Como o golpe aparece no tabuleiro. */
export const STRIKES = ["corte", "estocada", "impacto", "mordida", "garra", "flecha", "arremesso", "magia", "sopro"] as const;
export type Strike = (typeof STRIKES)[number];
export type WeaponPropId = "acuidade" | "leve" | "pesada" | "duasmaos" | "versatil" | "arremesso" | "municao" | "recarga" | "monge";
export type WeaponCategory = "simples" | "marcial" | "natural";
/** `range`: alcance normal e longo, em metros. Além do normal, desvantagem; além do longo, não alcança. */
export type Weapon = {
  name: string;
  die: string;
  damage: string;
  ability: "for" | "des" | "acuidade";
  category: WeaponCategory;
  props: readonly WeaponPropId[];
  versatileDie?: string;
  ranged?: boolean;
  range?: readonly [number, number];
  cost?: string;
  weight?: number;
  note?: string;
  about: string;
};
export const WEAPONS = {
  adaga: {
    name: "Adaga",
    die: "1d4",
    damage: "perfurante",
    ability: "acuidade",
    category: "simples",
    props: ["acuidade", "leve", "arremesso", "monge"],
    range: [6, 18],
    cost: "2 PO",
    weight: 0.5,
    note: "leve, arremesso 6/18 m",
    about: "Fácil de esconder, ótima na mão secundária ou arremessada de emergência.",
  },
  arcocurto: {
    name: "Arco curto",
    die: "1d6",
    damage: "perfurante",
    ability: "des",
    category: "simples",
    props: ["municao", "duasmaos"],
    ranged: true,
    range: [24, 96],
    cost: "25 PO",
    weight: 1,
    note: "24/96 m",
    about: "Leve e simples: resolve bem tiros à distância sem exigir treino marcial.",
  },
  arcolongo: {
    name: "Arco longo",
    die: "1d8",
    damage: "perfurante",
    ability: "des",
    category: "marcial",
    props: ["municao", "pesada", "duasmaos"],
    ranged: true,
    range: [45, 180],
    cost: "50 PO",
    weight: 1,
    note: "45/180 m",
    about: "Maior alcance do jogo e bom dano, ideal para atirar antes do combate chegar perto.",
  },
  besta: {
    name: "Besta leve",
    die: "1d8",
    damage: "perfurante",
    ability: "des",
    category: "simples",
    props: ["municao", "recarga", "duasmaos"],
    ranged: true,
    range: [24, 96],
    cost: "25 PO",
    weight: 2.5,
    note: "24/96 m",
    about: "Dano alto para uma arma simples; a recarga limita a um disparo por ação.",
  },
  bordao: {
    name: "Bordão",
    die: "1d6",
    damage: "concussão",
    ability: "for",
    category: "simples",
    props: ["versatil", "monge"],
    versatileDie: "1d8",
    cost: "2 PP",
    weight: 2,
    note: "versátil 1d8",
    about: "Barato e confiável; com duas mãos bate mais forte e serve de apoio na estrada.",
  },
  cimitarra: {
    name: "Cimitarra",
    die: "1d6",
    damage: "cortante",
    ability: "acuidade",
    category: "marcial",
    props: ["acuidade", "leve"],
    cost: "25 PO",
    weight: 1.5,
    note: "leve",
    about: "Lâmina curva ágil: combina bem com duas armas ou com quem prefere Destreza.",
  },
  clava: {
    name: "Clava",
    die: "1d4",
    damage: "concussão",
    ability: "for",
    category: "simples",
    props: ["leve", "monge"],
    cost: "1 PP",
    weight: 1,
    note: "leve",
    about: "Simples, barata e leve — quebra o galho quando não há nada mais refinado.",
  },
  desarmado: {
    name: "Ataque desarmado",
    die: "1d4",
    damage: "concussão",
    ability: "acuidade",
    category: "natural",
    props: ["acuidade", "monge"],
    note: "artes marciais",
    about: "Soco, chute ou joelhada. No monge, o dado cresce com o nível pelas Artes Marciais.",
  },
  espadacurta: {
    name: "Espada curta",
    die: "1d6",
    damage: "perfurante",
    ability: "acuidade",
    category: "marcial",
    props: ["acuidade", "leve", "monge"],
    cost: "10 PO",
    weight: 1,
    note: "leve",
    about: "Rápida e versátil para ladinos, monges e quem luta com uma arma em cada mão.",
  },
  espadagrande: {
    name: "Espada grande",
    die: "2d6",
    damage: "cortante",
    ability: "for",
    category: "marcial",
    props: ["pesada", "duasmaos"],
    cost: "50 PO",
    weight: 3,
    note: "duas mãos",
    about: "Dois dados de dano tornam o impacto mais constante que o machado grande.",
  },
  espadalonga: {
    name: "Espada longa",
    die: "1d8",
    damage: "cortante",
    ability: "for",
    category: "marcial",
    props: ["versatil"],
    versatileDie: "1d10",
    cost: "15 PO",
    weight: 1.5,
    note: "versátil 1d10",
    about: "O clássico de uma ou duas mãos: funciona com escudo ou sozinha por mais dano.",
  },
  lanca: {
    name: "Lança",
    die: "1d6",
    damage: "perfurante",
    ability: "for",
    category: "simples",
    props: ["arremesso", "versatil", "monge"],
    versatileDie: "1d8",
    range: [6, 18],
    cost: "1 PO",
    weight: 1.5,
    note: "versátil, arremesso 6/18 m",
    about: "Pau para toda obra: uma mão, duas mãos ou arremesso quando o alvo foge.",
  },
  maca: {
    name: "Maça",
    die: "1d6",
    damage: "concussão",
    ability: "for",
    category: "simples",
    props: ["monge"],
    cost: "5 PO",
    weight: 2,
    about: "Robusta e simples, excelente contra esqueletos e inimigos que resistem a corte.",
  },
  machadao: {
    name: "Machado grande",
    die: "1d12",
    damage: "cortante",
    ability: "for",
    category: "marcial",
    props: ["pesada", "duasmaos"],
    cost: "30 PO",
    weight: 3.5,
    note: "duas mãos",
    about: "O maior dado único do SRD: brilha em críticos e nas mãos de bárbaros.",
  },
  machadinha: {
    name: "Machadinha",
    die: "1d6",
    damage: "cortante",
    ability: "for",
    category: "simples",
    props: ["leve", "arremesso", "monge"],
    range: [6, 18],
    cost: "5 PO",
    weight: 1,
    note: "leve, arremesso 6/18 m",
    about: "Boa arma reserva para quem luta com Força, útil de perto ou no arremesso.",
  },
  martelo: {
    name: "Martelo de guerra",
    die: "1d8",
    damage: "concussão",
    ability: "for",
    category: "marcial",
    props: ["versatil"],
    versatileDie: "1d10",
    cost: "15 PO",
    weight: 1,
    note: "versátil 1d10",
    about: "Equivalente de concussão à espada longa: usa com escudo ou em duas mãos.",
  },
  rapieira: {
    name: "Rapieira",
    die: "1d8",
    damage: "perfurante",
    ability: "acuidade",
    category: "marcial",
    props: ["acuidade"],
    cost: "25 PO",
    weight: 1,
    about: "Maior dano de uma mão usando Destreza, favorita de duelistas, bardos e ladinos.",
  },
} as const satisfies Record<string, Weapon>;
export type WeaponId = keyof typeof WEAPONS;
export const WEAPON_IDS = Object.keys(WEAPONS) as WeaponId[];
export const weaponOf = (id: WeaponId): Weapon => WEAPONS[id];
export const strikeOf = (w: Weapon): Strike => (w.ranged ? "flecha" : w.damage === "cortante" ? "corte" : w.damage === "perfurante" ? "estocada" : "impacto");

export type ArmorKind = "nenhuma" | "leve" | "media" | "pesada";
/** `maxDex`: quanto da Destreza entra na CA (undefined = toda). */
export type Armor = {
  name: string;
  base: number;
  maxDex?: number;
  kind: ArmorKind;
  minStr?: number;
  stealthDisadv?: boolean;
  cost?: string;
  weight?: number;
  about: string;
};
export const ARMORS = {
  nenhuma: {
    name: "Sem armadura",
    base: 10,
    kind: "nenhuma",
    about: "Liberdade total. Bárbaro, monge e feiticeiro dracônico têm bônus próprio sem ela.",
  },
  couro: {
    name: "Couro",
    base: 11,
    kind: "leve",
    cost: "10 PO",
    weight: 5,
    about: "Proteção inicial silenciosa e flexível para quem soma toda a Destreza.",
  },
  courobatido: {
    name: "Couro batido",
    base: 12,
    kind: "leve",
    cost: "45 PO",
    weight: 6.5,
    about: "A melhor armadura leve: boa defesa sem atrapalhar acrobacias nem Furtividade.",
  },
  peles: {
    name: "Gibão de peles",
    base: 12,
    maxDex: 2,
    kind: "media",
    cost: "10 PO",
    weight: 6,
    about: "Feita de couro grosso e peles — barata, rústica e não faz barulho.",
  },
  camisao: {
    name: "Camisão de malha",
    base: 13,
    maxDex: 2,
    kind: "media",
    cost: "50 PO",
    weight: 10,
    about: "Usada por baixo das roupas: discreta, silenciosa e dá proteção equilibrada.",
  },
  escamas: {
    name: "Brunea",
    base: 14,
    maxDex: 2,
    kind: "media",
    stealthDisadv: true,
    cost: "50 PO",
    weight: 22.5,
    about: "Escamas metálicas sobrepostas: boa CA média pelo preço, mas pesa e chacoalha.",
  },
  peitoral: {
    name: "Peitoral",
    base: 14,
    maxDex: 2,
    kind: "media",
    cost: "400 PO",
    weight: 10,
    about: "Mesma proteção da brunea sem atrapalhar Furtividade — sonho de quem não quer barulho.",
  },
  meiaarmadura: {
    name: "Meia armadura",
    base: 15,
    maxDex: 2,
    kind: "media",
    stealthDisadv: true,
    cost: "750 PO",
    weight: 20,
    about: "O topo das médias: quase igual a uma pesada, mas permite somar até +2 de Destreza.",
  },
  aneis: {
    name: "Cota de anéis",
    base: 14,
    maxDex: 0,
    kind: "pesada",
    stealthDisadv: true,
    cost: "30 PO",
    weight: 20,
    about: "A pesada mais barata e sem exigência de Força, mas oferece pouca proteção.",
  },
  malha: {
    name: "Cota de malha",
    base: 16,
    maxDex: 0,
    kind: "pesada",
    minStr: 13,
    stealthDisadv: true,
    cost: "75 PO",
    weight: 27.5,
    about: "Padrão inicial de guerreiros e paladinos: ignora Destreza e segura bem golpes.",
  },
  talas: {
    name: "Cota de talas",
    base: 17,
    maxDex: 0,
    kind: "pesada",
    minStr: 15,
    stealthDisadv: true,
    cost: "200 PO",
    weight: 30,
    about: "Ótima transição antes da armadura de placas: sólida e bem mais acessível.",
  },
  placas: {
    name: "Armadura de placas",
    base: 18,
    maxDex: 0,
    kind: "pesada",
    minStr: 15,
    stealthDisadv: true,
    cost: "1.500 PO",
    weight: 32.5,
    about: "O auge da defesa metálica comum. Cara, pesada e muito barulhenta.",
  },
} as const satisfies Record<string, Armor>;
export type ArmorId = keyof typeof ARMORS;
export const ARMOR_IDS = Object.keys(ARMORS) as ArmorId[];
export const armorOf = (id: ArmorId): Armor => ARMORS[id];

/* ---------- classes ---------- */
/* O que muda por nível está em classes.ts. */

export type CharClass = {
  name: string;
  hitDie: 6 | 8 | 10 | 12;
  saves: [Ability, Ability];
  /** Ordem sugerida para o conjunto padrão 15, 14, 13, 12, 10, 8. */
  priority: Ability[];
  skillCount: number;
  skills: SkillId[] | "todas";
  casting?: { ability: Ability; from: number };
  armor: ArmorId;
  shield?: boolean;
  weapons: WeaponId[];
};

export const CLASSES = {
  barbaro: {
    name: "Bárbaro",
    hitDie: 12,
    saves: ["for", "con"],
    priority: ["for", "con", "des", "sab", "car", "int"],
    skillCount: 2,
    skills: ["adestrar", "atletismo", "intimidacao", "natureza", "percepcao", "sobrevivencia"],
    armor: "nenhuma",
    weapons: ["machadao", "machadinha"],
  },
  bardo: {
    name: "Bardo",
    hitDie: 8,
    saves: ["des", "car"],
    priority: ["car", "des", "con", "sab", "int", "for"],
    skillCount: 3,
    skills: "todas",
    casting: { ability: "car", from: 1 },
    armor: "couro",
    weapons: ["rapieira", "adaga"],
  },
  bruxo: {
    name: "Bruxo",
    hitDie: 8,
    saves: ["sab", "car"],
    priority: ["car", "con", "des", "sab", "int", "for"],
    skillCount: 2,
    skills: ["arcanismo", "enganacao", "historia", "intimidacao", "investigacao", "natureza", "religiao"],
    casting: { ability: "car", from: 1 },
    armor: "couro",
    weapons: ["besta", "adaga"],
  },
  clerigo: {
    name: "Clérigo",
    hitDie: 8,
    saves: ["sab", "car"],
    priority: ["sab", "con", "for", "car", "des", "int"],
    skillCount: 2,
    skills: ["historia", "intuicao", "medicina", "persuasao", "religiao"],
    casting: { ability: "sab", from: 1 },
    armor: "escamas",
    shield: true,
    weapons: ["maca", "besta"],
  },
  druida: {
    name: "Druida",
    hitDie: 8,
    saves: ["int", "sab"],
    priority: ["sab", "con", "des", "int", "car", "for"],
    skillCount: 2,
    skills: ["adestrar", "arcanismo", "intuicao", "medicina", "natureza", "percepcao", "religiao", "sobrevivencia"],
    casting: { ability: "sab", from: 1 },
    armor: "couro",
    shield: true,
    weapons: ["cimitarra", "bordao"],
  },
  feiticeiro: {
    name: "Feiticeiro",
    hitDie: 6,
    saves: ["con", "car"],
    priority: ["car", "con", "des", "sab", "int", "for"],
    skillCount: 2,
    skills: ["arcanismo", "enganacao", "intuicao", "intimidacao", "persuasao", "religiao"],
    casting: { ability: "car", from: 1 },
    armor: "nenhuma",
    weapons: ["besta", "adaga"],
  },
  guerreiro: {
    name: "Guerreiro",
    hitDie: 10,
    saves: ["for", "con"],
    priority: ["for", "con", "des", "sab", "car", "int"],
    skillCount: 2,
    skills: ["acrobacia", "adestrar", "atletismo", "historia", "intimidacao", "intuicao", "percepcao", "sobrevivencia"],
    armor: "malha",
    shield: true,
    weapons: ["espadalonga", "besta"],
  },
  ladino: {
    name: "Ladino",
    hitDie: 8,
    saves: ["des", "int"],
    priority: ["des", "con", "int", "car", "sab", "for"],
    skillCount: 4,
    skills: ["acrobacia", "atletismo", "atuacao", "enganacao", "furtividade", "intimidacao", "intuicao", "investigacao", "percepcao", "persuasao", "prestidigitacao"],
    armor: "couro",
    weapons: ["rapieira", "arcocurto", "adaga"],
  },
  mago: {
    name: "Mago",
    hitDie: 6,
    saves: ["int", "sab"],
    priority: ["int", "con", "des", "sab", "car", "for"],
    skillCount: 2,
    skills: ["arcanismo", "historia", "intuicao", "investigacao", "medicina", "religiao"],
    casting: { ability: "int", from: 1 },
    armor: "nenhuma",
    weapons: ["bordao", "adaga"],
  },
  monge: {
    name: "Monge",
    hitDie: 8,
    saves: ["for", "des"],
    priority: ["des", "sab", "con", "for", "int", "car"],
    skillCount: 2,
    skills: ["acrobacia", "atletismo", "furtividade", "historia", "intuicao", "religiao"],
    armor: "nenhuma",
    weapons: ["desarmado", "bordao"],
  },
  paladino: {
    name: "Paladino",
    hitDie: 10,
    saves: ["sab", "car"],
    priority: ["for", "car", "con", "sab", "des", "int"],
    skillCount: 2,
    skills: ["atletismo", "intimidacao", "intuicao", "medicina", "persuasao", "religiao"],
    casting: { ability: "car", from: 2 },
    armor: "malha",
    shield: true,
    weapons: ["espadalonga", "lanca"],
  },
  patrulheiro: {
    name: "Patrulheiro",
    hitDie: 10,
    saves: ["for", "des"],
    priority: ["des", "sab", "con", "for", "int", "car"],
    skillCount: 3,
    skills: ["adestrar", "atletismo", "furtividade", "intuicao", "investigacao", "natureza", "percepcao", "sobrevivencia"],
    casting: { ability: "sab", from: 2 },
    armor: "couro",
    weapons: ["arcolongo", "espadacurta"],
  },
} as const satisfies Record<string, CharClass>;
export type ClassId = keyof typeof CLASSES;
export const CLASS_IDS = Object.keys(CLASSES) as ClassId[];
export const classOf = (id: ClassId): CharClass => CLASSES[id];

export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8] as const;

export const CONDITIONS = {
  caido: "Caído",
  envenenado: "Envenenado",
  amedrontado: "Amedrontado",
  agarrado: "Agarrado",
  impedido: "Impedido",
  atordoado: "Atordoado",
  paralisado: "Paralisado",
  cego: "Cego",
  invisivel: "Invisível",
  enfeiticado: "Enfeitiçado",
  incapacitado: "Incapacitado",
  inconsciente: "Inconsciente",
  surdo: "Surdo",
  petrificado: "Petrificado",
  concentrando: "Concentrando",
} as const;
export type ConditionId = keyof typeof CONDITIONS;
export const CONDITION_IDS = Object.keys(CONDITIONS) as ConditionId[];

/* ---------- bestiário ---------- */

export const AREA_SHAPES = ["circulo", "quadrado", "cone", "linha"] as const;
export type Area = { shape: (typeof AREA_SHAPES)[number]; /** Raio do círculo, lado do quadrado, comprimento do resto. Em metros. */ size: number };
/** `reach` só quando passa de 1,5 m. `area` não rola ataque: quem está dentro faz a resistência. */
export type MonsterAttack = { name: string; dmg: string; type: string; strike: Strike; hit?: number; reach?: number; range?: readonly [number, number]; area?: Area; save?: { ability: Ability; dc: number } };
/** Os tipos de criatura do SRD, na ordem em que a gaveta de peças mostra. */
export const MONSTER_KINDS = {
  humanoide: "Humanoides",
  besta: "Bestas",
  enxame: "Enxames",
  mortovivo: "Mortos-vivos",
  monstruosidade: "Monstruosidades",
  dragao: "Dragões",
  gigante: "Gigantes",
  corruptor: "Corruptores",
  aberracao: "Aberrações",
  elemental: "Elementais",
  constructo: "Constructos",
  gosma: "Gosmas",
  planta: "Plantas",
  fada: "Fadas",
  celestial: "Celestiais",
} as const;
export type MonsterKind = keyof typeof MONSTER_KINDS;
/** Lado da peça em quadrados: 1 = até médio, 2 = grande, 3 = enorme, 4 = imenso. */
export type Size = 1 | 2 | 3 | 4;
export type Monster = {
  name: string;
  /** O nome em inglês, para quem procura pelo livro. */
  en: string;
  kind: MonsterKind;
  ac: number;
  hp: number;
  size: Size;
  speed: string;
  cr: string;
  dex: number;
  /** FOR, DES, CON, INT, SAB, CAR. Os escritos à mão guardam as deles em trial.ts. */
  saves?: [number, number, number, number, number, number];
  attacks: MonsterAttack[];
  note?: string;
};

/** Os escritos à mão. Os outros vêm da base do SRD, em lotes: ver scripts/monstros.mjs. */
const FIRST = {
  goblin: { name: "Goblin", en: "Goblin", kind: "humanoide", ac: 15, hp: 7, size: 1, speed: "9 m", cr: "1/4", dex: 2, attacks: [{ name: "Cimitarra", hit: 4, dmg: "1d6+2", type: "cortante", strike: "corte" }, { name: "Arco curto", hit: 4, dmg: "1d6+2", type: "perfurante", strike: "flecha", range: [24, 96] }], note: "Desengaja ou se esconde como ação bônus." },
  kobold: { name: "Kobold", en: "Kobold", kind: "humanoide", ac: 12, hp: 5, size: 1, speed: "9 m", cr: "1/8", dex: 2, attacks: [{ name: "Adaga", hit: 4, dmg: "1d4+2", type: "perfurante", strike: "estocada" }], note: "Tática de matilha. Sensível à luz do sol." },
  orc: { name: "Orc", en: "Orc", kind: "humanoide", ac: 13, hp: 15, size: 1, speed: "9 m", cr: "1/2", dex: 1, attacks: [{ name: "Machado grande", hit: 5, dmg: "1d12+3", type: "cortante", strike: "corte" }, { name: "Azagaia", hit: 5, dmg: "1d6+3", type: "perfurante", strike: "estocada", range: [9, 36] }], note: "Agressivo: ação bônus para avançar até um inimigo." },
  bandido: { name: "Bandido", en: "Bandit", kind: "humanoide", ac: 12, hp: 11, size: 1, speed: "9 m", cr: "1/8", dex: 1, attacks: [{ name: "Cimitarra", hit: 3, dmg: "1d6+1", type: "cortante", strike: "corte" }, { name: "Besta leve", hit: 3, dmg: "1d8+1", type: "perfurante", strike: "flecha", range: [24, 96] }] },
  esqueleto: { name: "Esqueleto", en: "Skeleton", kind: "mortovivo", ac: 13, hp: 13, size: 1, speed: "9 m", cr: "1/4", dex: 2, attacks: [{ name: "Espada curta", hit: 4, dmg: "1d6+2", type: "perfurante", strike: "estocada" }, { name: "Arco curto", hit: 4, dmg: "1d6+2", type: "perfurante", strike: "flecha", range: [24, 96] }], note: "Vulnerável a concussão. Imune a veneno." },
  zumbi: { name: "Zumbi", en: "Zombie", kind: "mortovivo", ac: 8, hp: 22, size: 1, speed: "6 m", cr: "1/4", dex: -2, attacks: [{ name: "Pancada", hit: 3, dmg: "1d6+1", type: "concussão", strike: "impacto" }], note: "Fortitude de morto-vivo: CON CD 5 + dano para ficar com 1 PV." },
  lobo: { name: "Lobo", en: "Wolf", kind: "besta", ac: 13, hp: 11, size: 1, speed: "12 m", cr: "1/4", dex: 2, attacks: [{ name: "Mordida", hit: 4, dmg: "2d4+2", type: "perfurante", strike: "mordida" }], note: "Tática de matilha. FOR CD 11 ou cai." },
  aranha: { name: "Aranha gigante", en: "Giant Spider", kind: "besta", ac: 14, hp: 26, size: 2, speed: "9 m, escalada 9 m", cr: "1", dex: 3, attacks: [{ name: "Mordida", hit: 5, dmg: "1d8+3", type: "perfurante", strike: "mordida" }], note: "Veneno: CON CD 11, 2d8. Teia recarrega 5–6." },
  ogro: { name: "Ogro", en: "Ogre", kind: "gigante", ac: 11, hp: 59, size: 2, speed: "12 m", cr: "2", dex: -1, attacks: [{ name: "Clava grande", hit: 6, dmg: "2d8+4", type: "concussão", strike: "impacto" }] },
  urso: { name: "Urso-coruja", en: "Owlbear", kind: "monstruosidade", ac: 13, hp: 59, size: 2, speed: "12 m", cr: "3", dex: 1, attacks: [{ name: "Bico", hit: 7, dmg: "1d10+5", type: "perfurante", strike: "mordida" }, { name: "Garras", hit: 7, dmg: "2d8+5", type: "cortante", strike: "garra" }] },
  gosma: { name: "Geleia ocre", en: "Ochre Jelly", kind: "gosma", ac: 8, hp: 45, size: 2, speed: "3 m, escalada 3 m", cr: "2", dex: -2, attacks: [{ name: "Pseudópode", hit: 4, dmg: "2d6+2", type: "concussão", strike: "impacto" }], note: "Se divide com dano cortante ou elétrico." },
  mimico: { name: "Mímico", en: "Mimic", kind: "monstruosidade", ac: 12, hp: 58, size: 1, speed: "4,5 m", cr: "2", dex: 1, attacks: [{ name: "Mordida", hit: 5, dmg: "1d8+3", type: "perfurante", strike: "mordida" }], note: "Parece um baú até atacar." },
  manticora: { name: "Mantícora", en: "Manticore", kind: "monstruosidade", ac: 14, hp: 68, size: 2, speed: "9 m, voo 15 m", cr: "3", dex: 3, attacks: [{ name: "Garras", hit: 5, dmg: "1d6+3", type: "cortante", strike: "garra" }, { name: "Espinho da cauda", hit: 5, dmg: "1d8+3", type: "perfurante", strike: "flecha", range: [30, 60] }] },
  dragao: { name: "Dragão branco jovem", en: "Young White Dragon", kind: "dragao", ac: 17, hp: 133, size: 2, speed: "12 m, voo 24 m", cr: "6", dex: 0, attacks: [{ name: "Mordida", hit: 7, dmg: "2d10+4", type: "perfurante", strike: "mordida", reach: 3 }, { name: "Garra", hit: 7, dmg: "2d6+4", type: "cortante", strike: "garra" }, { name: "Sopro de gelo", dmg: "10d8", type: "frio, metade se resistir", strike: "sopro", area: { shape: "cone", size: 9 }, save: { ability: "con", dc: 15 } }], note: "O sopro recarrega com 5 ou 6 no d6." },
} as const satisfies Record<string, Monster>;
export type FirstMonsterId = keyof typeof FIRST;
export type MonsterId = FirstMonsterId | SrdMonsterId | OwnMonsterId;
export const MONSTERS: Record<MonsterId, Monster> = { ...FIRST, ...SRD_MONSTERS, ...OWN_MONSTERS };
export const MONSTER_IDS = Object.keys(MONSTERS) as MonsterId[];
export const monsterOf = (id: MonsterId): Monster => MONSTERS[id];
/** Arco não bate de perto; o resto alcança 1,5 m se não disser outra coisa. */
export const reachOf = (k: MonsterAttack): number => k.reach ?? (k.strike === "flecha" ? 0 : 1.5);

/** Rótulo curto da raça para etiquetas e busca na gaveta de peças. */
export const RACE_LABEL: Record<RaceId, string> = {
  humano: "Humano",
  anao: "Anão",
  elfo: "Elfo",
  halfling: "Halfling",
  draconato: "Draconato",
  gnomo: "Gnomo",
  meioelfo: "Meio-elfo",
  meioorc: "Meio-orc",
  tiefling: "Tiefling",
};

/** NPCs e objetos que o mestre recorta para o mapa. */
export const NPCS = {
  aldeao: "Aldeão",
  taverneira: "Taverneira",
  guarda: "Guarda",
  anciao: "Anciã",
  mercador: "Mercador",
  nobre: "Nobre",
  ferreiro: "Ferreiro anão",
  mineira: "Mineira anã",
  sabio: "Sábio élfico",
  batedora: "Batedora élfica",
  cozinheiro: "Cozinheiro halfling",
  mensageira: "Mensageira halfling",
  capitao: "Capitão draconato",
  sacerdotisa: "Sacerdotisa draconata",
  engenhoqueiro: "Engenhoqueiro gnomo",
  alquimista: "Alquimista gnoma",
  menestrel: "Menestrel meio-elfo",
  diplomata: "Diplomata meio-elfa",
  estalajadeiro: "Estalajadeiro meio-orc",
  capataz: "Capataz meio-orca",
  cartomante: "Cartomante tiefling",
  comerciante: "Comerciante tiefling",
  menina: "Menina de tranças",
  menino: "Menino de boina",
  meninafantasma: "Fantasma de menina",
  meninofantasma: "Fantasma de menino",
  ama: "Ama sem voz",
  senhor: "Senhor decaído",
  senhora: "Senhora decaída",
  cavalheiro: "Cavalheiro de cartola",
  vulto: "Vulto de capuz",
  // Gente de costa, estrada e obra
  mestraobras: "Mestra de obras anã",
  barqueira: "Barqueira anã",
  sargento: "Sargento",
  soldado: "Soldado",
  prefeito: "Prefeito",
  ferreira: "Ferreira",
  pescador: "Pescador",
  crianca: "Criança",
  estalajadeira: "Dona de estalagem",
  veterana: "Veterana de guerra",
  capita: "Capitã de navio",
  exilado: "Exilado drow",
  criada: "Criada élfica",
  escriba: "Mago escriba élfico",
  clerigo: "Clérigo halfling",
  barda: "Barda halfling",
  corsario: "Corsário draconato",
  acolita: "Acólita draconata",
  aprendiz: "Aprendiz gnoma",
  pastor: "Pastor de cabras gnomo",
  quituteira: "Quituteira gnoma",
  fiscal: "Fiscal da pesca meio-elfa",
  copeiro: "Copeiro meio-elfo",
  pedreira: "Pedreira meio-orca",
  antiquario: "Antiquário tiefling",
  espia: "Espiã tiefling",
} as const;
export type NpcId = keyof typeof NPCS;
export const NPC_IDS = Object.keys(NPCS) as NpcId[];

/** Quem é de cada raça. Uma lista por raça, para não repetir os nomes de cima um a um. */
const FOLK_OF = {
  humano: ["aldeao", "taverneira", "guarda", "anciao", "mercador", "nobre", "sargento", "soldado", "prefeito", "ferreira", "pescador", "crianca", "estalajadeira", "veterana", "capita", "menina", "menino", "meninafantasma", "meninofantasma", "ama", "senhor", "senhora", "cavalheiro", "vulto"],
  anao: ["ferreiro", "mineira", "mestraobras", "barqueira"],
  elfo: ["sabio", "batedora", "exilado", "criada", "escriba"],
  halfling: ["cozinheiro", "mensageira", "clerigo", "barda"],
  draconato: ["capitao", "sacerdotisa", "corsario", "acolita"],
  gnomo: ["engenhoqueiro", "alquimista", "aprendiz", "pastor", "quituteira"],
  meioelfo: ["menestrel", "diplomata", "fiscal", "copeiro"],
  meioorc: ["estalajadeiro", "capataz", "pedreira"],
  tiefling: ["cartomante", "comerciante", "antiquario", "espia"],
} as const satisfies Record<RaceId, readonly NpcId[]>;
type Placed = (typeof FOLK_OF)[RaceId][number];
/** Se faltar alguém em FOLK_OF, a compilação para aqui. */
export const NPC_RACE: Record<NpcId, RaceId> = Object.fromEntries(Object.entries(FOLK_OF).flatMap(([race, folk]) => folk.map((npc) => [npc, race]))) as Record<Placed, RaceId>;

/** O que sobra de um navio, e o que o mar põe em volta. */
const SEA_PROPS = {
  mastro: "Mastro",
  mastrocaido: "Mastro caído",
  leme: "Timão",
  ancora: "Âncora",
  canhao: "Canhão",
  balas: "Balas de canhão",
  figuradeproa: "Figura de proa",
  escotilha: "Escotilha",
  sino: "Sino",
  cartas: "Mesa de cartas",
  rededormir: "Rede de dormir",
  bandeira: "Bandeira pirata",
  corda: "Corda",
  escada: "Escada",
  lampiao: "Lampião",
  bote: "Bote",
  redepesca: "Rede de pesca",
  coral: "Coral",
  concha: "Concha gigante",
  alga: "Algas altas",
  coqueiro: "Coqueiro",
  baleia: "Ossada de baleia",
  destrocos: "Destroços",
  bauaberto: "Baú aberto",
  tesouro: "Tesouro",
  restos: "Esqueleto caído",
  anfora: "Ânfora",
  garrafa: "Garrafa com bilhete",
} as const;

/** O que enfeita um palácio, seus salões de corte e seus jardins. */
const PALACE_PROPS = {
  estandarte: "Estandarte real",
  colunareal: "Coluna de mármore",
  candelabro: "Candelabro",
  braseiro: "Braseiro real",
  lustre: "Lustre de cristal",
  armadura: "Armadura real",
  panoplia: "Panóplia de armas",
  tapecaria: "Tapeçaria",
  banquete: "Mesa de banquete",
  harpa: "Harpa dourada",
  buffet: "Aparador de vinhos",
  vaso: "Vaso imperial",
  camadossel: "Cama com dossel",
  espelho: "Espelho real",
  quadro: "Retrato real",
  relogio: "Relógio de pêndulo",
  diva: "Divã real",
  mesaconselho: "Mesa do conselho",
  globo: "Esfera armilar",
  atril: "Atril de grimório",
  relicario: "Relicário",
  cofre: "Cofre de ferro",
  topiaria: "Topiaria",
  banco: "Banco de mármore",
  leao: "Estátua de leão",
  caramanchao: "Arco de rosas",
} as const;

/** O que enfeita uma taverna, estalagem, cozinha, estábulo e vila de estrada. */
const TAVERN_PROPS = {
  balcao: "Balcão de taverna",
  tonel: "Tonel de cerveja",
  prateleira: "Prateleira de garrafas",
  banqueta: "Banqueta",
  mesaredonda: "Mesa de taverna",
  palco: "Palco de bardo",
  feno: "Fardo de feno",
  cocho: "Cocho de água",
  fogao: "Fogão a lenha",
  castical: "Castiçal de mesa",
  tabuleta: "Tabuleta de taverna",
  alcapao: "Alçapão",
  quadroavisos: "Quadro de avisos",
  barricada: "Barricada",
} as const;

/** O que compõe uma forja anã, fundição vulcânica e mina de pedra. */
const FORGE_PROPS = {
  fornalha: "Fornalha",
  fole: "Fole de forja",
  cadinho: "Cadinho de ferro",
  armeria: "Suporte de armas",
  vagoneta: "Vagoneta de minério",
  trilho: "Trilho de mina",
  engrenagem: "Engrenagem gigante",
  pilhaferro: "Pilha de lingotes",
  runa: "Pedra rúnica",
  espinhos: "Armadilha de espinhos",
  tina: "Tina de têmpera",
  estalagmite: "Estalagmite",
  gema: "Veio de minério",
} as const;

/** O que guarda um templo no deserto, oásis, ossário e cripta antiga. */
const TEMPLE_PROPS = {
  sarcofago: "Sarcófago",
  obelisco: "Obelisco",
  urna: "Urna funerária",
  pilhaossos: "Pilha de ossos",
  pira: "Pira sagrada",
  incensario: "Incensário",
  esfinge: "Estátua de esfinge",
  cacto: "Cacto",
  pavilhao: "Tenda do deserto",
  espelhosol: "Disco solar",
  bacia: "Bacia ritual",
  estatuacobra: "Estátua de serpente",
} as const;

/** A mobília de uma família rica, o que ficou no sótão dela e o que há embaixo do porão. */
const HAUNTED_PROPS = {
  cravo: "Cravo",
  loboempalhado: "Lobo empalhado",
  montacargas: "Monta-cargas",
  banheira: "Banheira",
  berco: "Berço com véu",
  casadeboneca: "Casa de boneca",
  baubrinquedos: "Baú de brinquedos",
  ossinhos: "Cachorrinho de ossos",
  vassoura: "Vassoura",
  manequim: "Manequim de costura",
  moveiscobertos: "Móvel coberto",
  caracol: "Escada em caracol",
  catre: "Catre de palha",
  lajecripta: "Laje de cripta",
  nicho: "Nicho com vidro",
  grilhoes: "Grilhões",
  estatuabalanca: "Estátua com balança",
  altarsangue: "Altar manchado",
  levadica: "Levadiça",
  rodadeferro: "Roda da levadiça",
  monturo: "Monturo",
  foices: "Lâminas no vão",
  portaoferro: "Portão de ferro",
  arvoremorta: "Árvore morta",
} as const;

/** O que há numa vila em obras, no charco ao lado e nas grutas de maré. */
const COAST_PROPS = {
  andaime: "Andaime",
  guincho: "Guincho",
  escadamao: "Escada de mão",
  toras: "Pilha de toras",
  estacas: "Estacas afiadas",
  monteentulho: "Monte de entulho",
  torresino: "Torre do sino",
  banca: "Banca de mercado",
  barcaca: "Barcaça",
  treno: "Trenó de carga",
  gaiolamadeira: "Gaiola de madeira",
  beliche: "Beliche",
  escrivaninha: "Escrivaninha",
  caixarunica: "Caixa rúnica",
  estatuaquebrada: "Estátua quebrada",
  estatuatormenta: "Estátua da tormenta",
  tridente: "Tridente cravado",
  pararaios: "Para-raios",
  lentefarol: "Lente de farol",
  fogareu: "Fogaréu de praia",
  fioalarme: "Fio de alarme",
  portalagua: "Portal de água",
  ninho: "Ninho de serpentes",
  totemosso: "Totem de ossos",
} as const;

export const PROPS = {
  pinheiro: "Pinheiro",
  arvore: "Árvore",
  pedra: "Pedra",
  arbusto: "Arbusto",
  mesa: "Mesa",
  bau: "Baú",
  barril: "Barril",
  fogueira: "Fogueira",
  tocha: "Tocha",
  porta: "Porta",
  escadasobe: "Escada que sobe",
  escadadesce: "Escada que desce",
  coluna: "Coluna",
  altar: "Altar",
  cristal: "Cristal",
  tenda: "Tenda",
  placa: "Placa",
  casa: "Casa",
  cama: "Cama",
  cadeira: "Cadeira",
  trono: "Trono",
  estante: "Estante",
  lareira: "Lareira",
  lanterna: "Lanterna",
  caldeirao: "Caldeirão",
  bigorna: "Bigorna",
  caixote: "Caixote",
  carroca: "Carroça",
  jaula: "Jaula",
  alavanca: "Alavanca",
  poco: "Poço",
  fonte: "Fonte",
  estatua: "Estátua",
  lapide: "Lápide",
  caixao: "Caixão",
  tronco: "Tronco caído",
  cogumelo: "Cogumelo gigante",
  ...SEA_PROPS,
  ...PALACE_PROPS,
  ...TAVERN_PROPS,
  ...FORGE_PROPS,
  ...TEMPLE_PROPS,
  ...HAUNTED_PROPS,
  ...COAST_PROPS,
} as const;
export type PropId = keyof typeof PROPS;
export const PROP_IDS = Object.keys(PROPS) as PropId[];
export const isSeaProp = (p: PropId): boolean => p in SEA_PROPS;
export const isPalaceProp = (p: PropId): boolean => p in PALACE_PROPS;
export const isTavernProp = (p: PropId): boolean => p in TAVERN_PROPS;
export const isForgeProp = (p: PropId): boolean => p in FORGE_PROPS;
export const isTempleProp = (p: PropId): boolean => p in TEMPLE_PROPS;
export const isCoastProp = (p: PropId): boolean => p in COAST_PROPS;
export const isHauntedProp = (p: PropId): boolean => p in HAUNTED_PROPS;

/** O que abre e fecha: fechado, tampa a passagem, a mira e a luz. Cada um tem o desenho aberto, `…Aberta`. */
const DOORS = new Set<string>(["porta", "portaoferro", "levadica", "lajecripta"] satisfies PropId[]);
export const isDoor = (look: string): boolean => DOORS.has(look);
/** O que leva a outro lugar, se o mestre ligar a outra ponta: ver stairs.ts. */
const STAIRS = new Set<string>(["escadasobe", "escadadesce", "caracol", "escada", "escadamao", "alcapao"] satisfies PropId[]);
export const isStair = (look: string): boolean => STAIRS.has(look);
