/**
 * Conteúdo de regras do SRD 5.1 (CC-BY-4.0, Wizards of the Coast), traduzido.
 * Nada aqui vem dos livros de expansão nem de campanhas oficiais.
 */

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
/** `range`: alcance normal e longo, em metros. Além do normal, desvantagem; além do longo, não alcança. */
export type Weapon = { name: string; die: string; damage: string; ability: "for" | "des" | "acuidade"; ranged?: boolean; range?: readonly [number, number]; note?: string };
export const WEAPONS = {
  adaga: { name: "Adaga", die: "1d4", damage: "perfurante", ability: "acuidade", range: [6, 18], note: "leve, arremesso 6/18 m" },
  arcocurto: { name: "Arco curto", die: "1d6", damage: "perfurante", ability: "des", ranged: true, range: [24, 96], note: "24/96 m" },
  arcolongo: { name: "Arco longo", die: "1d8", damage: "perfurante", ability: "des", ranged: true, range: [45, 180], note: "45/180 m" },
  besta: { name: "Besta leve", die: "1d8", damage: "perfurante", ability: "des", ranged: true, range: [24, 96], note: "24/96 m" },
  bordao: { name: "Bordão", die: "1d6", damage: "concussão", ability: "for", note: "versátil 1d8" },
  cimitarra: { name: "Cimitarra", die: "1d6", damage: "cortante", ability: "acuidade", note: "leve" },
  clava: { name: "Clava", die: "1d4", damage: "concussão", ability: "for", note: "leve" },
  desarmado: { name: "Ataque desarmado", die: "1d4", damage: "concussão", ability: "acuidade", note: "artes marciais" },
  espadacurta: { name: "Espada curta", die: "1d6", damage: "perfurante", ability: "acuidade", note: "leve" },
  espadagrande: { name: "Espada grande", die: "2d6", damage: "cortante", ability: "for", note: "duas mãos" },
  espadalonga: { name: "Espada longa", die: "1d8", damage: "cortante", ability: "for", note: "versátil 1d10" },
  lanca: { name: "Lança", die: "1d6", damage: "perfurante", ability: "for", range: [6, 18], note: "versátil, arremesso 6/18 m" },
  maca: { name: "Maça", die: "1d6", damage: "concussão", ability: "for" },
  machadao: { name: "Machado grande", die: "1d12", damage: "cortante", ability: "for", note: "duas mãos" },
  machadinha: { name: "Machadinha", die: "1d6", damage: "cortante", ability: "for", range: [6, 18], note: "leve, arremesso 6/18 m" },
  martelo: { name: "Martelo de guerra", die: "1d8", damage: "concussão", ability: "for", note: "versátil 1d10" },
  rapieira: { name: "Rapieira", die: "1d8", damage: "perfurante", ability: "acuidade" },
} as const satisfies Record<string, Weapon>;
export type WeaponId = keyof typeof WEAPONS;
export const WEAPON_IDS = Object.keys(WEAPONS) as WeaponId[];
export const weaponOf = (id: WeaponId): Weapon => WEAPONS[id];
export const strikeOf = (w: Weapon): Strike => (w.ranged ? "flecha" : w.damage === "cortante" ? "corte" : w.damage === "perfurante" ? "estocada" : "impacto");

/** `maxDex`: quanto da Destreza entra na CA (undefined = toda). */
export type Armor = { name: string; base: number; maxDex?: number };
export const ARMORS = {
  nenhuma: { name: "Sem armadura", base: 10 },
  couro: { name: "Couro", base: 11 },
  courobatido: { name: "Couro batido", base: 12 },
  peles: { name: "Gibão de peles", base: 12, maxDex: 2 },
  camisao: { name: "Camisão de malha", base: 13, maxDex: 2 },
  escamas: { name: "Brunea", base: 14, maxDex: 2 },
  peitoral: { name: "Peitoral", base: 14, maxDex: 2 },
  meiaarmadura: { name: "Meia armadura", base: 15, maxDex: 2 },
  aneis: { name: "Cota de anéis", base: 14, maxDex: 0 },
  malha: { name: "Cota de malha", base: 16, maxDex: 0 },
  talas: { name: "Cota de talas", base: 17, maxDex: 0 },
  placas: { name: "Armadura de placas", base: 18, maxDex: 0 },
} as const satisfies Record<string, Armor>;
export type ArmorId = keyof typeof ARMORS;
export const ARMOR_IDS = Object.keys(ARMORS) as ArmorId[];
export const armorOf = (id: ArmorId): Armor => ARMORS[id];

/* ---------- classes ---------- */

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
  /** Destaques até o nível 6, que é até onde vai a primeira campanha. */
  features: { level: number; name: string; text: string }[];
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
    features: [
      { level: 1, name: "Fúria", text: "Bônus no dano corpo a corpo e resistência a dano concussivo, cortante e perfurante." },
      { level: 1, name: "Defesa sem armadura", text: "CA 10 + DES + CON." },
      { level: 2, name: "Ataque descuidado", text: "Vantagem nos ataques de Força do turno; inimigos têm vantagem contra você." },
      { level: 3, name: "Caminho primitivo", text: "Berserker: frenesi durante a fúria." },
      { level: 5, name: "Ataque extra", text: "Dois ataques por ação de ataque." },
    ],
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
    features: [
      { level: 1, name: "Inspiração de bardo", text: "Ação bônus: dá 1d6 a um aliado para somar num d20 (d8 no nível 5)." },
      { level: 2, name: "Pau para toda obra", text: "Metade da proficiência em testes sem proficiência." },
      { level: 3, name: "Colégio do conhecimento", text: "Três perícias extras e palavras cortantes." },
    ],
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
    features: [
      { level: 1, name: "Patrono: o Ínfero", text: "Ao derrubar um inimigo, ganha PV temporários (CAR + nível)." },
      { level: 2, name: "Invocações místicas", text: "Duas invocações à escolha." },
      { level: 3, name: "Dádiva do pacto", text: "Corrente, lâmina ou tomo." },
    ],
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
    features: [
      { level: 1, name: "Domínio da vida", text: "Curas recuperam 2 + nível da magia a mais." },
      { level: 2, name: "Canalizar divindade", text: "Expulsar mortos-vivos ou preservar a vida." },
      { level: 5, name: "Destruir mortos-vivos", text: "Mortos-vivos de ND 1/2 ou menos são destruídos ao falhar." },
    ],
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
    features: [
      { level: 2, name: "Forma selvagem", text: "Vira um animal que já viu, duas vezes por descanso curto." },
      { level: 2, name: "Círculo da terra", text: "Recupera espaços de magia num descanso curto." },
    ],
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
    features: [
      { level: 1, name: "Linhagem dracônica", text: "CA 13 + DES sem armadura e +1 PV por nível." },
      { level: 2, name: "Fonte de magia", text: "Pontos de feitiçaria iguais ao nível." },
      { level: 3, name: "Metamagia", text: "Duas opções à escolha." },
    ],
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
    features: [
      { level: 1, name: "Retomar o fôlego", text: "Ação bônus: recupera 1d10 + nível PV, uma vez por descanso." },
      { level: 2, name: "Surto de ação", text: "Uma ação a mais no turno, uma vez por descanso." },
      { level: 3, name: "Campeão", text: "Crítico com 19 ou 20." },
      { level: 5, name: "Ataque extra", text: "Dois ataques por ação de ataque." },
    ],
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
    features: [
      { level: 1, name: "Ataque furtivo", text: "1d6 extra por turno com vantagem ou aliado perto do alvo (+1d6 a cada 2 níveis)." },
      { level: 1, name: "Especialização", text: "Dobra a proficiência em duas perícias." },
      { level: 2, name: "Ação ardilosa", text: "Correr, desengajar ou esconder como ação bônus." },
      { level: 3, name: "Ladrão", text: "Mãos rápidas e escalada veloz." },
      { level: 5, name: "Esquiva sobrenatural", text: "Reação: metade do dano de um ataque." },
    ],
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
    features: [
      { level: 1, name: "Recuperação arcana", text: "Recupera espaços de magia num descanso curto, uma vez por dia." },
      { level: 2, name: "Escola de evocação", text: "Aliados escapam das suas evocações em área." },
    ],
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
    features: [
      { level: 1, name: "Defesa sem armadura", text: "CA 10 + DES + SAB." },
      { level: 1, name: "Artes marciais", text: "Ataque desarmado como ação bônus." },
      { level: 2, name: "Ki", text: "Pontos iguais ao nível: rajada de golpes, defesa paciente, passo do vento." },
      { level: 5, name: "Ataque atordoante", text: "1 ki: o alvo resiste com CON ou fica atordoado." },
    ],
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
    features: [
      { level: 1, name: "Cura pelas mãos", text: "Reserva de 5 × nível PV para curar pelo toque." },
      { level: 2, name: "Destruição divina", text: "Gasta um espaço de magia: +2d8 radiante no acerto." },
      { level: 5, name: "Ataque extra", text: "Dois ataques por ação de ataque." },
      { level: 6, name: "Aura de proteção", text: "Você e aliados a 3 m somam seu CAR nas resistências." },
    ],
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
    features: [
      { level: 1, name: "Inimigo favorito", text: "Vantagem para rastrear e lembrar informações dele." },
      { level: 1, name: "Explorador natural", text: "Vantagens num terreno escolhido." },
      { level: 3, name: "Caçador", text: "Assassino de colossos: +1d8 contra alvo já ferido." },
      { level: 5, name: "Ataque extra", text: "Dois ataques por ação de ataque." },
    ],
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

export type Area = { shape: "cone" | "linha" | "circulo"; /** Comprimento ou raio, em metros. */ size: number };
/** `reach` só quando passa de 1,5 m. `area` não rola ataque: quem está dentro faz a resistência. */
export type MonsterAttack = { name: string; dmg: string; type: string; strike: Strike; hit?: number; reach?: number; range?: readonly [number, number]; area?: Area; save?: { ability: Ability; dc: number } };
export type Monster = {
  name: string;
  sprite: string;
  ac: number;
  hp: number;
  /** Lado em quadrados: 1 = médio, 2 = grande. */
  size: 1 | 2;
  speed: string;
  cr: string;
  dex: number;
  attacks: MonsterAttack[];
  note?: string;
};

export const MONSTERS = {
  goblin: { name: "Goblin", sprite: "goblin", ac: 15, hp: 7, size: 1, speed: "9 m", cr: "1/4", dex: 2, attacks: [{ name: "Cimitarra", hit: 4, dmg: "1d6+2", type: "cortante", strike: "corte" }, { name: "Arco curto", hit: 4, dmg: "1d6+2", type: "perfurante", strike: "flecha", range: [24, 96] }], note: "Desengaja ou se esconde como ação bônus." },
  kobold: { name: "Kobold", sprite: "kobold", ac: 12, hp: 5, size: 1, speed: "9 m", cr: "1/8", dex: 2, attacks: [{ name: "Adaga", hit: 4, dmg: "1d4+2", type: "perfurante", strike: "estocada" }], note: "Tática de matilha. Sensível à luz do sol." },
  orc: { name: "Orc", sprite: "orc", ac: 13, hp: 15, size: 1, speed: "9 m", cr: "1/2", dex: 1, attacks: [{ name: "Machado grande", hit: 5, dmg: "1d12+3", type: "cortante", strike: "corte" }, { name: "Azagaia", hit: 5, dmg: "1d6+3", type: "perfurante", strike: "estocada", range: [9, 36] }], note: "Agressivo: ação bônus para avançar até um inimigo." },
  bandido: { name: "Bandido", sprite: "bandido", ac: 12, hp: 11, size: 1, speed: "9 m", cr: "1/8", dex: 1, attacks: [{ name: "Cimitarra", hit: 3, dmg: "1d6+1", type: "cortante", strike: "corte" }, { name: "Besta leve", hit: 3, dmg: "1d8+1", type: "perfurante", strike: "flecha", range: [24, 96] }] },
  esqueleto: { name: "Esqueleto", sprite: "esqueleto", ac: 13, hp: 13, size: 1, speed: "9 m", cr: "1/4", dex: 2, attacks: [{ name: "Espada curta", hit: 4, dmg: "1d6+2", type: "perfurante", strike: "estocada" }, { name: "Arco curto", hit: 4, dmg: "1d6+2", type: "perfurante", strike: "flecha", range: [24, 96] }], note: "Vulnerável a concussão. Imune a veneno." },
  zumbi: { name: "Zumbi", sprite: "zumbi", ac: 8, hp: 22, size: 1, speed: "6 m", cr: "1/4", dex: -2, attacks: [{ name: "Pancada", hit: 3, dmg: "1d6+1", type: "concussão", strike: "impacto" }], note: "Fortitude de morto-vivo: CON CD 5 + dano para ficar com 1 PV." },
  lobo: { name: "Lobo", sprite: "lobo", ac: 13, hp: 11, size: 1, speed: "12 m", cr: "1/4", dex: 2, attacks: [{ name: "Mordida", hit: 4, dmg: "2d4+2", type: "perfurante", strike: "mordida" }], note: "Tática de matilha. FOR CD 11 ou cai." },
  aranha: { name: "Aranha gigante", sprite: "aranha", ac: 14, hp: 26, size: 2, speed: "9 m, escalada 9 m", cr: "1", dex: 3, attacks: [{ name: "Mordida", hit: 5, dmg: "1d8+3", type: "perfurante", strike: "mordida" }], note: "Veneno: CON CD 11, 2d8. Teia recarrega 5–6." },
  ogro: { name: "Ogro", sprite: "ogro", ac: 11, hp: 59, size: 2, speed: "12 m", cr: "2", dex: -1, attacks: [{ name: "Clava grande", hit: 6, dmg: "2d8+4", type: "concussão", strike: "impacto" }] },
  urso: { name: "Urso-coruja", sprite: "ursocoruja", ac: 13, hp: 59, size: 2, speed: "12 m", cr: "3", dex: 1, attacks: [{ name: "Bico", hit: 7, dmg: "1d10+5", type: "perfurante", strike: "mordida" }, { name: "Garras", hit: 7, dmg: "2d8+5", type: "cortante", strike: "garra" }] },
  gosma: { name: "Gosma ocre", sprite: "gosma", ac: 8, hp: 45, size: 2, speed: "3 m, escalada 3 m", cr: "2", dex: -2, attacks: [{ name: "Pseudópode", hit: 4, dmg: "2d6+2", type: "concussão", strike: "impacto" }], note: "Se divide com dano cortante ou elétrico." },
  mimico: { name: "Mímico", sprite: "mimico", ac: 12, hp: 58, size: 1, speed: "4,5 m", cr: "2", dex: 1, attacks: [{ name: "Mordida", hit: 5, dmg: "1d8+3", type: "perfurante", strike: "mordida" }], note: "Parece um baú até atacar." },
  manticora: { name: "Mantícora", sprite: "manticora", ac: 14, hp: 68, size: 2, speed: "9 m, voo 15 m", cr: "3", dex: 3, attacks: [{ name: "Garras", hit: 5, dmg: "1d6+3", type: "cortante", strike: "garra" }, { name: "Espinho da cauda", hit: 5, dmg: "1d8+3", type: "perfurante", strike: "flecha", range: [30, 60] }] },
  dragao: { name: "Dragão branco jovem", sprite: "dragao", ac: 17, hp: 133, size: 2, speed: "12 m, voo 24 m", cr: "6", dex: 0, attacks: [{ name: "Mordida", hit: 7, dmg: "2d10+4", type: "perfurante", strike: "mordida", reach: 3 }, { name: "Garra", hit: 7, dmg: "2d6+4", type: "cortante", strike: "garra" }, { name: "Sopro de gelo", dmg: "10d8", type: "frio, metade se resistir", strike: "sopro", area: { shape: "cone", size: 9 }, save: { ability: "con", dc: 15 } }], note: "O sopro recarrega com 5 ou 6 no d6." },
} as const satisfies Record<string, Monster>;
export type MonsterId = keyof typeof MONSTERS;
export const MONSTER_IDS = Object.keys(MONSTERS) as MonsterId[];
export const monsterOf = (id: MonsterId): Monster => MONSTERS[id];
/** Arco não bate de perto; o resto alcança 1,5 m se não disser outra coisa. */
export const reachOf = (k: MonsterAttack): number => k.reach ?? (k.strike === "flecha" ? 0 : 1.5);

/** NPCs e objetos que o mestre recorta para o mapa. */
export const NPCS = {
  aldeao: "Aldeão",
  taverneira: "Taverneira",
  guarda: "Guarda",
  anciao: "Anciã",
} as const;
export type NpcId = keyof typeof NPCS;
export const NPC_IDS = Object.keys(NPCS) as NpcId[];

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
  coluna: "Coluna",
  altar: "Altar",
  cristal: "Cristal",
  tenda: "Tenda",
  placa: "Placa",
  casa: "Casa",
} as const;
export type PropId = keyof typeof PROPS;
export const PROP_IDS = Object.keys(PROPS) as PropId[];
