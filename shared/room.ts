/**
 * Regras da mesa. `apply` é puro: recebe o estado, quem age e o comando, e
 * devolve um estado novo mais o que entra no diário. O Durable Object e o modo
 * demonstração usam exatamente este arquivo.
 */
import { z } from "zod";
import { centerOf, isCentered, type Body } from "./aim";
import { CharacterSchema, GOLD_MAX, derive, type Character } from "./character";
import { rollFormula, withMod, type Rng, type RollResult } from "./dice";
import { EFFECT_FORMS, EFFECT_KINDS, type EffectForm, type EffectKind } from "./effects";
import { FOE_AC_MAX, FOE_ATTACKS_MAX, FOE_HP_MAX, FoeAttackSchema, SQUAD_MAX, acOf, asInBook, spotsFor } from "./foes";
import { focusOf, relieved, shaken, withFocus, type Focus } from "./focus";
import { ItemEditSchema, NewItemSchema, PACK_FULL, QTY_MAX, haul, stash, take, withQty, type Item, type NewItem } from "./items";
import { change, deathSave, deathState, dying, replay, shift, type Death, type Step, type Vitals } from "./life";
import { TOP_LEVEL, bumpAt, grow, hitDieOf } from "./levelup";
import { inPitch, isLamp, isLit } from "./light";
import { ALOUD_MAX, MAX_HEIGHT, MAX_SIDE, METERS_PER_TILE, MIN_SIDE, ROOM_NOTES_MAX, TERRAIN_KEYS, TOKENS_MAX, blankMap, cellOf, formatMeters, inside, metersBetween, resizeMap, setCells, xyOf, type GameMap, type Room } from "./map";
import { MapFileSchema, unpackMap } from "./map-file";
import { ADVENTURE_IDS, adventureInfo, papersFit, withAdventure } from "./adventure";
import { DraftSchema, PAPERS_MAX, type Handout } from "./papers";
import { RECAP_MAX, recapOf, type Recap } from "./recap";
import { HIT_DICE, leftOf, poolsOf, restored, spend, type Spent } from "./rest";
import { SAMPLE_IDS, withSampleMap } from "./sample";
import { ABILITIES, ABILITY_NAME, AREA_SHAPES, CONDITION_IDS, MONSTER_IDS, NPCS, NPC_IDS, PROPS, PROP_IDS, SKILL_IDS, STRIKES, classOf, isDoor, isStair, monsterOf, type Ability, type Area, type ConditionId, type MonsterAttack, type MonsterId, type NpcId, type PropId, type Size, type SkillId, type Strike } from "./srd";
import { besideStair, exitOf, stairUnder, waitsAt, wentBy } from "./stairs";
import { passes, sheetMod, tokenSave, trialName, type Trial, type TrialSeat } from "./trial";
import { BEDS_MAX, BED_IDS, WEATHER_IDS } from "./weather";
import { ZONES_MAX, recount, shifted, since, type Spot, type Zone } from "./zones";

export const SCHEMA_VERSION = 1;

export type Role = "mestre" | "jogador";
export type Member = { userId: string; name: string; role: Role };

/** `look` é o recorte que aparece; `monster` é o que ele é de verdade. */
export type Token = {
  id: string;
  mapId: string;
  x: number;
  y: number;
  size: Size;
  kind: "personagem" | "monstro" | "npc" | "objeto";
  look: string;
  name: string;
  hidden: boolean;
  conditions: ConditionId[];
  charId?: string;
  monster?: MonsterId;
  hp?: number;
  maxHp?: number;
  /** O que o mestre mudou nesta criatura. Sem o campo, vale o livro: ver foes.ts. */
  ac?: number;
  attacks?: MonsterAttack[];
  /** Só porta. Sem o campo, fechada. */
  open?: true;
  /** Só escada: a peça em que ela sai. Vale se a outra também aponta para cá: ver stairs.ts. */
  to?: string;
  /** Tocha na mão, ou lampião apagado. Sem o campo, `isLit` decide pelo recorte. */
  lit?: boolean;
  /** A magia que ela segura. Só existe junto da condição "concentrando". */
  focus?: Focus;
};
/** `death` (testes contra a morte) e `spent` ficam fora de `data`, que o jogador salva inteira. */
export type Sheet = { id: string; ownerId: string; data: Character; death?: Death; spent?: Spent; /** Tem Inspiração guardada. Só cabe uma. */ inspired?: true };
export type TurnEntry = { tokenId: string; init: number };
/** De onde a peça da vez saiu e quanto já andou. */
export type Walk = { x: number; y: number; meters: number };
/** `walk` só existe depois do primeiro passo, e some quando a vez passa. */
export type Turn = { order: TurnEntry[]; at: number; round: number; walk?: Walk };
export type Session = { id: string; number: number; startedAt: number; endedAt: number | null };

/** Um perigo que enche aos poucos, à vista de todos ou só do mestre. */
export type Clock = { id: string; name: string; size: 4 | 6 | 8; filled: number; hidden: boolean };

/** De quem é a vida: personagem guarda na ficha, o resto na própria peça. */
export type LifeKey = { sheetId: string } | { tokenId: string };
/** `id` é o da linha no diário. `by: null` = só o mestre desfaz. `open`: a mesa toda leu a linha. */
export type Change = Step & { id: string; key: LifeKey; by: string | null; what: string; open: boolean; /** O que mudou junto nos gastos. */ spent?: Spent; /** A poção que virou esta cura, e de qual mochila saiu. */ drunk?: { sheetId: string; item: NewItem } };

/**
 * O que o mestre tirou da mesa e ainda dá para devolver. `what` é a frase que ele lê.
 * Só o mestre tira, e só ele fica sabendo: nada daqui vai para o diário nem para quem joga.
 */
export type Gone = { id: string; what: string } & (
  | { kind: "pecas"; tokens: Token[]; /** O combate antes e depois de elas saírem. */ before: Turn | null; after: Turn | null; /** As áreas que andavam com elas. */ zones?: Zone[] }
  | { kind: "combate"; turn: Turn }
  | { kind: "sala"; mapId: string; w: number; h: number; at: number; room: Room }
  | { kind: "relogio"; at: number; clock: Clock }
  | { kind: "areas"; zones: Zone[] }
  | { kind: "folha"; paper: Handout }
);

/** A tela da mesa: coberta, com o mapa visto de cima, ou com uma folha avulsa por cima dele. */
export type Stage = { cover?: true; flat?: true; paper?: string };

export type RoomState = {
  schema: number;
  table: { id: string; name: string; campaign: string; openSheets: boolean; /** Mestre segura as peças enquanto narra. */ locked: boolean };
  members: Record<string, Member>;
  maps: Record<string, GameMap>;
  activeMapId: string | null;
  tokens: Record<string, Token>;
  sheets: Record<string, Sheet>;
  /** As folhas avulsas do mestre, mostradas ou não. */
  papers: Record<string, Handout>;
  turn: Turn | null;
  session: Session | null;
  /** Últimas mudanças de vida, da mais antiga para a mais nova. */
  recent: Change[];
  /** O teste que o mestre pediu e ainda está na mesa. */
  trial: Trial | null;
  /** Quem levantou a mão, na ordem. */
  hands: string[];
  clocks: Clock[];
  /** O resumo da última sessão encerrada, à espera da próxima. */
  recap: Recap | null;
  /** Do mais antigo para o mais novo. */
  gone: Gone[];
  /** As áreas que ficam nos mapas. */
  zones: Zone[];
  /** A TV da mesa, que o mestre comanda de longe. */
  stage: Stage;
};

export type LogKind = "rolagem" | "dano" | "cura" | "movimento" | "narracao" | "sessao" | "resumo" | "descanso" | "mesa" | "bilhete" | "tesouro" | "folha";
/** O que o tabuleiro encena. `x` e `y` da área em quadrados, com meio passo. */
export type Fx = {
  part: "golpe" | "dano" | "cura" | "efeito";
  strike: Strike;
  by: string;
  at?: string;
  area?: Area & { x: number; y: number };
  /** Dano crítico: no chão, vale duas falhas. */
  crit?: true;
  /** Tema e forma da animação para magias e habilidades. */
  kind?: EffectKind;
  form?: EffectForm;
  /** Dano direto sem rolagem de ataque (Mísseis mágicos, Chama sagrada…): encena no tabuleiro. */
  cast?: true;
};
/** Público e nomes ficam congelados na hora: revelar algo depois não abre o passado. */
export type LogEntry = {
  id: string;
  at: number;
  session: number | null;
  kind: LogKind;
  who: string;
  text: string;
  /** `bilhete`: só quem escreveu e quem recebeu, em `note`. */
  audience: "todos" | "mestre" | "bilhete";
  roll?: RollResult & { advantage?: "vantagem" | "desvantagem" };
  color?: string;
  tokenId?: string;
  /** PV que mudaram, o mesmo número do texto. */
  delta?: number;
  fx?: Fx;
  /** Versão do mestre quando a pública precisa esconder algo. */
  gm?: { who?: string; text?: string; tokenId?: string; fx?: Fx };
  /** Só para o mestre, sem marcar a linha como segredo: "CA 13: acerta". */
  hint?: string;
  /** Só para o mestre: a resistência que este dano pede. */
  save?: { ability: Ability; dc: number };
  /** Só para o mestre: a rolagem que virou este dano. */
  of?: string;
  /** Esta linha desfez aquela. */
  undid?: string;
  note?: { from: string; to: string; /** Nome de quem recebe, congelado. */ name: string };
  /** A folha que o mestre mostrou: o texto dela fica num lugar só. */
  paper?: string;
};

const id = z.string().min(1).max(64);
const cell = z.number().int().min(0).max(MAX_SIDE * MAX_SIDE - 1);
const cells = z.array(cell).min(1).max(MAX_SIDE * MAX_SIDE);
const side = z.number().int().min(MIN_SIDE).max(MAX_SIDE);
const coord = z.number().int().min(0).max(MAX_SIDE - 1);
const half = z.number().min(-1).max(MAX_SIDE + 1).multipleOf(0.5);
/** A linha em diagonal começa na beira do quadrado, e a beira não cai em meio passo. */
const edge = z.number().min(-1).max(MAX_SIDE + 1);
const area = z.object({ shape: z.enum(AREA_SHAPES), size: z.number().min(1.5).max(36), x: half, y: half });
const terrain = z.enum(TERRAIN_KEYS);
/** Como cai o d20. `inspired`: gasta a Inspiração da ficha; a vantagem dela já vem na conta de `advantage`. */
const luck = { advantage: z.enum(["vantagem", "desvantagem"]).optional(), inspired: z.boolean().optional() };
const skill = z.enum(SKILL_IDS as [SkillId, ...SkillId[]]);
const ability = z.enum(ABILITIES);
const mapName = z.string().trim().min(1, "Dê um nome ao mapa.").max(60);
/** Nome da magia de concentração que este comando começa. */
const focus = z.string().trim().min(1).max(60);
const zoneName = z.string().trim().min(1, "Dê um nome à área.").max(60);
const rounds = z.number().int().min(1).max(100);
/** A área continua no mapa. `around`: em volta de quem lançou, com este raio, e não onde a pessoa apontou. */
const stays = z.object({ name: zoneName, rounds: rounds.optional(), around: z.number().min(1.5).max(36).optional(), follows: z.boolean().optional() });

export const CommandSchema = z.discriminatedUnion("t", [
  z.object({ t: z.literal("mesa.editar"), name: z.string().trim().min(1, "A mesa precisa de um nome.").max(60).optional(), campaign: z.string().trim().max(120).optional(), openSheets: z.boolean().optional(), locked: z.boolean().optional() }),
  z.object({ t: z.literal("sessao.abrir") }),
  z.object({ t: z.literal("sessao.encerrar") }),
  z.object({ t: z.literal("mapa.criar"), name: mapName, w: side, h: side, fill: terrain }),
  z.object({ t: z.literal("mapa.pronto"), sample: z.enum(SAMPLE_IDS) }),
  /** Os mapas, as folhas e o relógio de uma aventura inteira. */
  z.object({ t: z.literal("aventura.pronta"), adventure: z.enum(ADVENTURE_IDS) }),
  /** Um mapa que veio de um arquivo: ver map-file.ts. */
  z.object({ t: z.literal("mapa.trazer"), map: MapFileSchema }),
  z.object({ t: z.literal("mapa.editar"), mapId: id, name: mapName.optional(), w: side.optional(), h: side.optional() }),
  /** O que cai sobre o mapa e o que se ouve nele. Cada aparelho decide se mostra e se toca. */
  z.object({ t: z.literal("mapa.clima"), mapId: id, weather: z.enum(WEATHER_IDS).nullable(), sounds: z.array(z.enum(BED_IDS)).max(BEDS_MAX) }),
  z.object({ t: z.literal("mapa.abrir"), mapId: id }),
  z.object({ t: z.literal("mapa.apagar"), mapId: id }),
  z.object({ t: z.literal("mapa.pintar"), mapId: id, cells, terrain: terrain.optional(), height: z.number().int().min(0).max(MAX_HEIGHT).optional() }),
  z.object({ t: z.literal("nevoa"), mapId: id, cells, revealed: z.boolean() }),
  z.object({ t: z.literal("luz"), mapId: id, cells, dark: z.boolean() }),
  z.object({ t: z.literal("sala.salvar"), mapId: id, roomId: id.optional(), name: z.string().trim().min(1, "Dê um nome à sala.").max(40), cells }),
  z.object({ t: z.literal("sala.anotar"), mapId: id, roomId: id, name: z.string().trim().min(1, "Dê um nome à sala.").max(40).optional(), aloud: z.string().trim().max(ALOUD_MAX).optional(), notes: z.string().trim().max(ROOM_NOTES_MAX).optional() }),
  z.object({ t: z.literal("sala.apagar"), mapId: id, roomId: id }),
  z.object({
    t: z.literal("peca.por"),
    mapId: id,
    x: coord,
    y: coord,
    what: z.discriminatedUnion("kind", [
      z.object({ kind: z.literal("personagem"), charId: id }),
      z.object({ kind: z.literal("monstro"), monster: z.enum(MONSTER_IDS) }),
      z.object({ kind: z.literal("npc"), npc: z.enum(NPC_IDS) }),
      z.object({ kind: z.literal("objeto"), prop: z.enum(PROP_IDS) }),
    ]),
    hidden: z.boolean().optional(),
    /** Só monstro e gente: quantos de uma vez, em volta do quadrado. */
    count: z.number().int().min(1).max(SQUAD_MAX).optional(),
  }),
  /** Muda uma criatura só, sem mexer no livro. `null` volta ao que o livro diz. */
  z.object({
    t: z.literal("peca.ajustar"),
    tokenId: id,
    maxHp: z.number().int().min(1).max(FOE_HP_MAX).optional(),
    ac: z.number().int().min(1).max(FOE_AC_MAX).nullable().optional(),
    attacks: z.array(FoeAttackSchema).max(FOE_ATTACKS_MAX).nullable().optional(),
  }),
  /** `via`: os quadrados pisados, até o destino. Sem ele, vale a linha reta. */
  z.object({ t: z.literal("peca.mover"), tokenId: id, x: coord, y: coord, via: z.array(cell).max(200).optional() }),
  /** Desfaz os passos desta vez: a peça volta para onde a vez começou. */
  z.object({ t: z.literal("peca.voltar"), tokenId: id }),
  /** Liga duas escadas, nos dois sentidos. `null` solta. */
  z.object({ t: z.literal("escada.ligar"), tokenId: id, to: id.nullable() }),
  /** O grupo inteiro passa por uma escada. Se ela sai em outro mapa, a mesa vai junto. */
  z.object({ t: z.literal("escada.grupo"), tokenId: id }),
  z.object({
    t: z.literal("peca.editar"),
    tokenId: id,
    name: z.string().trim().min(1, "A peça precisa de um nome.").max(40).optional(),
    look: z.enum([...MONSTER_IDS, ...NPC_IDS, ...PROP_IDS]).optional(),
    hidden: z.boolean().optional(),
    conditions: z.array(z.enum(CONDITION_IDS)).max(CONDITION_IDS.length).optional(),
  }),
  z.object({ t: z.literal("peca.tirar"), tokenIds: z.array(id).min(1).max(100) }),
  /** Põe de volta o que saiu: peças, combate encerrado, sala ou relógio apagado. */
  z.object({ t: z.literal("devolver"), id }),
  /** Negativo = dano, positivo = cura. `of`: a rolagem de onde veio. */
  z.object({ t: z.literal("pv"), tokenIds: z.array(id).min(1).max(50), delta: z.number().int().min(-999).max(999), of: id.optional(), crit: z.boolean().optional() }),
  /** `ids`: as linhas do diário que saem. */
  z.object({ t: z.literal("pv.desfazer"), ids: z.array(id).min(1).max(50) }),
  z.object({ t: z.literal("porta"), tokenId: id, open: z.boolean() }),
  /** Tocha na mão de uma criatura, ou tocha e fogueira do mapa. */
  z.object({ t: z.literal("tocha"), tokenId: id, lit: z.boolean() }),
  /** A magia que a criatura passa a segurar; `null` encerra. */
  z.object({ t: z.literal("concentrar"), tokenId: id, spell: focus.nullable() }),
  /** A resistência de Constituição que aquele dano cobrou. `of`: a linha do dano. `skip`: o mestre dispensa, e a magia continua. */
  z.object({ t: z.literal("concentrar.rolar"), tokenId: id, of: id, ...luck, skip: z.boolean().optional() }),
  z.object({ t: z.literal("ficha.salvar"), sheetId: id.optional(), data: CharacterSchema }),
  /** Um nível acima. `to`: o nível em que a pessoa viu a ficha chegar, para dois cliques não subirem dois. */
  z.object({
    t: z.literal("ficha.subir"),
    sheetId: id,
    to: z.number().int().min(2).max(TOP_LEVEL),
    /** O dado de vida sai da mesa, e vai para o diário. */
    hp: z.enum(["media", "dado"]),
    raise: z.array(ability).max(2).optional(),
    feat: z.string().trim().min(1).max(40).optional(),
    skills: z.array(skill).max(18).optional(),
    expertise: z.array(skill).max(8).optional(),
    subclass: z.string().trim().min(1).max(40).optional(),
  }),
  z.object({ t: z.literal("ficha.pv"), sheetId: id, delta: z.number().int().min(-999).max(999) }),
  z.object({ t: z.literal("ficha.apagar"), sheetId: id }),
  /** Marca o que foi gasto; negativo devolve. Relativo: dois cliques seguidos valem dois. */
  z.object({ t: z.literal("gasto"), sheetId: id, pool: z.string().min(1).max(20), by: z.number().int().min(-999).max(999) }),
  /** O mestre dá ou recolhe a Inspiração. */
  z.object({ t: z.literal("inspirar"), sheetId: id, on: z.boolean() }),
  /** Gasta um dado de vida e recupera o que ele der. */
  z.object({ t: z.literal("vida.rolar"), sheetId: id }),
  /** Mexer na própria mochila. O mestre mexe em qualquer uma. */
  z.object({ t: z.literal("item.por"), sheetId: id, items: z.array(NewItemSchema).min(1).max(20) }),
  z.object({ t: z.literal("item.mudar"), sheetId: id, itemId: id, to: ItemEditSchema }),
  z.object({ t: z.literal("item.tirar"), sheetId: id, itemId: id }),
  /** Gasta um. Poção de cura rola e cura; `forId`: dá na boca de outro. */
  z.object({ t: z.literal("item.usar"), sheetId: id, itemId: id, forId: id.optional() }),
  z.object({ t: z.literal("item.passar"), sheetId: id, itemId: id, qty: z.number().int().min(1).max(QTY_MAX), toId: id }),
  /** Tesouro do mestre, o mesmo para cada ficha. `quiet`: só quem recebe fica sabendo. */
  z.object({ t: z.literal("item.entregar"), sheetIds: z.array(id).min(1).max(20), items: z.array(NewItemSchema).max(20), gold: z.number().int().min(0).max(GOLD_MAX).optional(), quiet: z.boolean().optional() }),
  z.object({ t: z.literal("descanso"), rest: z.enum(["curto", "longo"]), sheetIds: z.array(id).min(1).max(60) }),
  z.object({ t: z.literal("morte.rolar"), sheetId: id, ...luck }),
  /** O mestre acerta a contagem: três sucessos estabilizam, três falhas matam. */
  z.object({ t: z.literal("morte.marcar"), sheetId: id, ok: z.number().int().min(0).max(3), fail: z.number().int().min(0).max(3) }),
  z.object({
    t: z.literal("rolar"),
    formula: z.string().min(2).max(40),
    label: z.string().trim().max(60).optional(),
    ...luck,
    crit: z.boolean().optional(),
    tokenId: id.optional(),
    /** Sem alvo ou com alvo fora de alcance também vale: a rolagem sai do mesmo jeito. */
    attack: z
      .object({
        part: z.enum(["golpe", "dano", "cura", "efeito"]),
        strike: z.enum(STRIKES),
        targetId: id.optional(),
        area: area.optional(),
        save: z.object({ ability: z.enum(ABILITIES), dc: z.number().int().min(1).max(40) }).optional(),
        kind: z.enum(EFFECT_KINDS).optional(),
        form: z.enum(EFFECT_FORMS).optional(),
        cast: z.boolean().optional(),
        focus: focus.optional(),
        stays: stays.optional(),
      })
      .optional(),
  }),
  /** Magia ou habilidade sem rolagem: registra no diário e encena no tabuleiro. */
  z.object({
    t: z.literal("efeito"),
    name: z.string().trim().min(1).max(60),
    kind: z.enum(EFFECT_KINDS),
    form: z.enum(EFFECT_FORMS),
    tokenId: id.optional(),
    targetId: id.optional(),
    area: area.optional(),
    save: z.object({ ability: z.enum(ABILITIES), dc: z.number().int().min(1).max(40) }).optional(),
    verb: z.enum(["lançou", "usou"]).optional(),
    focus: focus.optional(),
    stays: stays.optional(),
  }),
  /** Uma área que fica no mapa sem ninguém lançar. `from`: de onde o cone e a linha saem. */
  z.object({
    t: z.literal("area.por"),
    mapId: id,
    name: zoneName,
    kind: z.enum(EFFECT_KINDS),
    area,
    from: z.object({ x: edge, y: edge, size: z.number().int().min(0).max(4) }).optional(),
    rounds: rounds.optional(),
    hidden: z.boolean().optional(),
  }),
  /** `x` e `y`: para onde vai o meio dela, ou a ponta de onde o cone e a linha saem. */
  z.object({ t: z.literal("area.mover"), zoneId: id, x: edge, y: edge }),
  /** `rounds: null` tira o prazo. `free`: fica até alguém apagar, sem prazo e sem ninguém segurando. */
  z.object({ t: z.literal("area.editar"), zoneId: id, name: zoneName.optional(), rounds: rounds.nullable().optional(), hidden: z.boolean().optional(), free: z.literal(true).optional() }),
  z.object({ t: z.literal("area.tirar"), zoneIds: z.array(id).min(1).max(ZONES_MAX) }),
  z.object({ t: z.literal("iniciativa.rolar"), tokenIds: z.array(id).min(1).max(60) }),
  /** Reforço: entra na ordem sem mexer na rodada nem em quem está jogando. */
  z.object({ t: z.literal("iniciativa.entrar"), tokenIds: z.array(id).min(1).max(60) }),
  /** `from`: a peça que estava jogando na tela de quem clicou. Dois cliques na mesma vez passam uma só. */
  z.object({ t: z.literal("iniciativa.proximo"), from: id.optional() }),
  z.object({ t: z.literal("iniciativa.anterior") }),
  z.object({ t: z.literal("iniciativa.encerrar") }),
  /** `ids`: fichas; em resistência, também peças, e as dos monstros o site rola na hora. */
  z.object({
    t: z.literal("teste.pedir"),
    what: z.discriminatedUnion("kind", [z.object({ kind: z.literal("pericia"), skill }), z.object({ kind: z.literal("atributo"), ability }), z.object({ kind: z.literal("resistencia"), ability })]),
    ids: z.array(id).min(1).max(60),
    dc: z.number().int().min(1).max(40).optional(),
    secret: z.boolean().optional(),
    of: id.optional(),
  }),
  z.object({ t: z.literal("teste.rolar"), sheetId: id, ...luck }),
  z.object({ t: z.literal("teste.encerrar") }),
  /** Quero falar. Só o mestre abaixa a mão de outra pessoa. */
  z.object({ t: z.literal("mao"), up: z.boolean(), userId: id.optional() }),
  z.object({ t: z.literal("relogio.criar"), name: z.string().trim().min(1, "Diga o que está para acontecer.").max(40), size: z.union([z.literal(4), z.literal(6), z.literal(8)]), hidden: z.boolean().optional() }),
  z.object({ t: z.literal("relogio.editar"), clockId: id, filled: z.number().int().min(0).max(8).optional(), hidden: z.boolean().optional() }),
  z.object({ t: z.literal("relogio.apagar"), clockId: id }),
  z.object({ t: z.literal("resumo.salvar"), text: z.string().trim().max(RECAP_MAX) }),
  z.object({ t: z.literal("folha.salvar"), paperId: id.optional(), draft: DraftSchema }),
  z.object({ t: z.literal("folha.mostrar"), paperId: id, on: z.boolean() }),
  z.object({ t: z.literal("folha.apagar"), paperId: id }),
  z.object({ t: z.literal("tela.por"), cover: z.boolean().optional(), flat: z.boolean().optional(), paperId: id.nullable().optional() }),
  z.object({ t: z.literal("narrar"), text: z.string().trim().min(1).max(ALOUD_MAX) }),
  z.object({ t: z.literal("bilhete"), to: id, text: z.string().trim().min(1).max(600) }),
]);
export type Command = z.infer<typeof CommandSchema>;

/** `history`: o diário, que mora fora do estado. Só o fim da sessão pede. */
export type Ctx = { now: number; rng: Rng; newId: () => string; history?: () => LogEntry[] };
export type Outcome = { ok: true; state: RoomState; log: LogEntry[] } | { ok: false; error: string };

export function emptyRoom(tableId: string, name: string, campaign: string, master: { userId: string; name: string }): RoomState {
  return {
    schema: SCHEMA_VERSION,
    table: { id: tableId, name, campaign, openSheets: false, locked: false },
    members: { [master.userId]: { ...master, role: "mestre" } },
    maps: {},
    activeMapId: null,
    tokens: {},
    sheets: {},
    papers: {},
    turn: null,
    session: null,
    recent: [],
    trial: null,
    hands: [],
    clocks: [],
    recap: null,
    gone: [],
    zones: [],
    stage: {},
  };
}

/* ---------- o que os jogadores enxergam ---------- */

/** O mestre mostrou, e todos os quadrados que ocupa já foram revelados. */
function uncovered(state: RoomState, t: Token): boolean {
  if (t.mapId !== state.activeMapId) return false;
  if (t.kind === "personagem") return true;
  if (t.hidden) return false;
  const map = state.maps[t.mapId];
  if (!map) return false;
  for (let dy = 0; dy < t.size; dy++)
    for (let dx = 0; dx < t.size; dx++) if (inside(map, t.x + dx, t.y + dy) && map.revealed[cellOf(map, t.x + dx, t.y + dy)] !== "1") return false;
  return true;
}

/**
 * Personagem aparece sempre (o quadrado dele, não). O resto aparece se está
 * descoberto e se alguém do grupo enxerga ali. É o que decide o diário: o que um
 * viu, conta aos outros.
 */
export const tokenVisible = (state: RoomState, t: Token): boolean => uncovered(state, t) && !inPitch(state, t, "grupo");
/** O que esta pessoa vê no mapa: no escuro, cada um tem os seus olhos. */
export const tokenSeenBy = (state: RoomState, t: Token, userId: string): boolean => uncovered(state, t) && !inPitch(state, t, { userId });

/** Mímico com cara de baú: para os jogadores, objeto não rola nem entra na ordem do combate. */
export const disguised = (t: Token): boolean => t.kind !== "objeto" && isProp(t.look);
/** O que acontece com um baú de verdade não vai para o diário. Com o falso, os jogadores também não podem ler. */
const publicly = (state: RoomState, t: Token): boolean => tokenVisible(state, t) && !disguised(t);

/**
 * Os nomes de quem chega em bando: "Goblin 1", "Goblin 2"… Quem já estava lá só como "Goblin" vira o 1,
 * mas não se os jogadores já o conhecem: o nome mudar na frente deles diria que vem mais.
 */
function squadNames(state: RoomState, mapId: string, base: string, n: number): { names: string[]; first?: Token } {
  const here = Object.values(state.tokens).filter((t) => t.mapId === mapId && t.name.startsWith(base) && /^( \d+)?$/.test(t.name.slice(base.length)));
  const used = new Set(here.map((t) => t.name));
  if (n === 1 && !here.length) return { names: [base] };
  const plain = here.find((t) => t.name === base && t.kind !== "objeto");
  const first = plain && !used.has(`${base} 1`) && !tokenVisible(state, plain) ? plain : undefined;
  if (used.has(base)) used.add(`${base} 1`);
  const names: string[] = [];
  for (let i = 1; names.length < n; i++) if (!used.has(`${base} ${i}`)) names.push(`${base} ${i}`);
  return { names, ...(first ? { first } : {}) };
}

/* ---------- comandos ---------- */

const fail = (error: string): Outcome => ({ ok: false, error });
const without = <T>(rec: Record<string, T>, keys: Iterable<string>): Record<string, T> => {
  const out = { ...rec };
  for (const k of keys) delete out[k];
  return out;
};
const NO_INSPIRATION = "Essa Inspiração já foi gasta.";
/** No fim da linha do diário, para a mesa saber de onde veio a vantagem. */
const INSPIRED = " (com Inspiração)";
const uninspired = (sheets: RoomState["sheets"], id: string): RoomState["sheets"] => {
  const { inspired: _, ...sheet } = sheets[id]!;
  return { ...sheets, [id]: sheet };
};

const PLAYER_COMMANDS = new Set<Command["t"]>(["peca.mover", "peca.voltar", "iniciativa.proximo", "ficha.salvar", "ficha.subir", "ficha.pv", "ficha.apagar", "rolar", "efeito", "morte.rolar", "pv.desfazer", "bilhete", "tocha", "teste.rolar", "mao", "gasto", "vida.rolar", "concentrar", "concentrar.rolar", "area.mover", "area.editar", "area.tirar", "item.por", "item.mudar", "item.tirar", "item.usar", "item.passar"]);
/** Desfazer é para o engano de agora, não para rever a sessão. */
const RECENT_KEPT = 40;
const GONE_KEPT = 12;
/** Um erro só para tudo que o jogador não pode alcançar, para não dar pista. */
const OUT_OF_REACH = "Não dá para ir até ali.";
const HELD = "O mestre travou o movimento por enquanto.";
const NO_FIGHT = "Ninguém rolou iniciativa.";
const CLOCKS_MAX = 6;
const MAPS_MAX = 40;
const MAPS_FULL = `Limite de ${MAPS_MAX} mapas por mesa.`;
const TOKENS_FULL = `Limite de ${TOKENS_MAX} peças por mapa.`;
const NOT_IN_PACK = "Isso não está mais na mochila.";
const ZONE_GONE = "Essa área já saiu do mapa.";

export function apply(state: RoomState, userId: string, cmd: Command, ctx: Ctx): Outcome {
  const me = state.members[userId];
  if (!me) return fail("Você não está nesta mesa.");
  const gm = me.role === "mestre";
  if (!gm && !PLAYER_COMMANDS.has(cmd.t)) return fail("Só o mestre pode fazer isso.");

  const entry = (e: Pick<LogEntry, "kind" | "who" | "text"> & Partial<LogEntry>): LogEntry => ({
    id: ctx.newId(),
    at: ctx.now,
    session: state.session && !state.session.endedAt ? state.session.number : null,
    audience: "todos",
    ...e,
  });
  const done = (next: Partial<RoomState>, log: LogEntry[] = []): Outcome => {
    const after = { ...state, ...next };
    // A contagem das áreas começa e para com o combate, seja qual for o comando que mexeu nele.
    if (after.turn !== state.turn) after.zones = recount(after.zones, after.activeMapId, state.turn, after.turn);
    return { ok: true, state: after, log };
  };
  const putMap = (m: GameMap) => ({ maps: { ...state.maps, [m.id]: m } });
  const mySheet = Object.values(state.sheets).find((s) => s.ownerId === userId);
  const owns = (t: Token | undefined): boolean => t?.charId !== undefined && state.sheets[t.charId]?.ownerId === userId;
  const remember = (fresh: Change[]) => ({ recent: [...state.recent, ...fresh].slice(-RECENT_KEPT) });
  /** A ficha e o item, se esta pessoa pode mexer ali. */
  const carried = (sheetId: string, itemId: string): [Sheet, Item] | [] => {
    const sheet = state.sheets[sheetId];
    const item = sheet && (gm || sheet.ownerId === userId) ? sheet.data.items?.find((i) => i.id === itemId) : undefined;
    return sheet && item ? [sheet, item] : [];
  };
  const keep = (what: string, was: GoneThing) => ({ gone: [...state.gone, { id: ctx.newId(), what, ...was }].slice(-GONE_KEPT) });

  /** Folha recolhida ou apagada não fica aberta na tela da mesa. */
  const offStage = (paperId: string): Partial<Pick<RoomState, "stage">> => {
    const { paper, ...stage } = state.stage;
    return paper === paperId ? { stage } : {};
  };

  /** Dano ou cura numa criatura: a vida nova, a linha do diário e como voltar atrás. */
  const wound = (all: Bodies, key: LifeKey, name: string, delta: number, o: { open: boolean; tokenId?: string | undefined; of?: string | undefined; crit?: boolean | undefined }) => {
    const life = lifeOf(all, key)!;
    const before = life.now;
    const after = change(before, life.max, delta, life.mortal, o.crit);
    const line = entry({
      kind: delta < 0 ? "dano" : "cura",
      who: name,
      text: hpText(delta, before, after),
      delta,
      audience: o.open ? "todos" : "mestre",
      ...(o.tokenId ? { tokenId: o.tokenId } : {}),
      ...(o.of ? { of: o.of } : {}),
    });
    const undo: Change = { id: line.id, key, by: userId, what: `${Math.abs(delta)} de ${delta < 0 ? "dano" : "cura"} em ${name}`, open: o.open, before, after, delta, ...(o.crit ? { crit: true } : {}) };
    const next = withLife(all, key, after);
    // Quem caiu já perdeu a magia: não há teste para rolar.
    const t = o.tokenId && delta < 0 && after.hp > 0 ? next.tokens[o.tokenId] : undefined;
    return { all: t ? { ...next, tokens: { ...next.tokens, [t.id]: shaken(t, line.id, -delta) } } : next, line, undo };
  };
  /** Uma magia por vez: quem começa outra larga a que segurava. */
  const hold = (t: Token, spell: string) => {
    const old = focusOf(t);
    if (old?.spell === spell) return null;
    return { tokens: { ...state.tokens, [t.id]: withFocus(t, { spell, due: [] }) }, dropped: old?.spell ? [focusLine(t, `parou de se concentrar em ${old.spell}.`)] : [] };
  };
  /** A área que o lançamento deixa no mapa. Lançar de novo o que a pessoa já segura só muda o lugar. */
  const pin = (t: Token, cast: { area?: Fx["area"] | undefined; kind?: EffectKind | undefined; focus?: string | undefined; stays?: z.infer<typeof stays> | undefined }, again: boolean): Partial<RoomState> => {
    const { stays: how, area: aimed } = cast;
    if (!how || (!aimed && !how.around)) return {};
    const body: Body = { x: t.x, y: t.y, size: t.size };
    const spot: Spot = how.around ? { shape: "circulo", size: how.around, ...centerOf(body), from: body } : { ...aimed!, ...(isCentered(aimed!) ? {} : { from: body }) };
    const old = state.zones.find((q) => q.caster === t.id && q.mapId === t.mapId && (cast.focus ? q.focus === cast.focus : q.name === how.name && q.x === spot.x && q.y === spot.y));
    const rest = state.zones.filter((q) => q !== old);
    if (rest.filter((q) => q.mapId === t.mapId).length >= ZONES_MAX) return {};
    const clock = old && (again || !cast.focus) ? { ...(old.rounds !== undefined ? { rounds: old.rounds } : {}), ...(old.since ? { since: old.since } : {}) } : timed(t.mapId, how.rounds);
    // O que sai de quem está escondido nasce escondido: a névoa no mapa entregaria que tem alguém ali.
    const hidden = old ? old.hidden : !t.charId && !publicly(state, t);
    const zone: Zone = { ...spot, id: old?.id ?? ctx.newId(), mapId: t.mapId, name: how.name, kind: cast.kind ?? "energia", caster: t.id, ...(cast.focus ? { focus: cast.focus } : {}), ...(how.around && how.follows ? { on: t.id } : {}), ...(hidden ? { hidden: true as const } : {}), ...clock };
    return { zones: [...rest, zone] };
  };
  const timed = (mapId: string, n: number | undefined): Pick<Zone, "rounds" | "since"> => (n === undefined ? {} : { rounds: n, ...(mapId === state.activeMapId ? since(state.turn) : {}) });
  /** A área que esta pessoa pode mexer: o mestre, qualquer uma; quem joga, a que lançou. */
  const zoneOf = (zoneId: string): Zone | undefined => state.zones.find((q) => q.id === zoneId && (gm || owns(state.tokens[q.caster ?? ""])));
  /** Que o monstro se concentra, a condição já mostra; em quê, só o mestre sabe. */
  const focusLine = (t: Token, text: string): LogEntry => entry({ kind: "mesa", who: t.name, text, tokenId: t.id, audience: t.charId && publicly(state, t) ? "todos" : "mestre" });

  switch (cmd.t) {
    case "mesa.editar": {
      const { name, campaign, openSheets, locked } = cmd;
      return done({ table: { ...state.table, ...(name ? { name } : {}), ...(campaign !== undefined ? { campaign } : {}), ...(openSheets !== undefined ? { openSheets } : {}), ...(locked !== undefined ? { locked } : {}) } });
    }

    case "sessao.abrir": {
      if (state.session && !state.session.endedAt) return fail("Já tem uma sessão aberta.");
      const session: Session = { id: ctx.newId(), number: (state.session?.number ?? 0) + 1, startedAt: ctx.now, endedAt: null };
      const past = state.recap?.text.trim();
      return done({ session, recap: null }, [
        entry({ kind: "sessao", who: me.name, text: `Começou a sessão ${session.number}.`, session: session.number }),
        ...(past ? [entry({ kind: "resumo", who: "Na sessão passada", text: past, session: session.number })] : []),
      ]);
    }
    case "sessao.encerrar": {
      if (!state.session || state.session.endedAt) return fail("Nenhuma sessão aberta.");
      const { number } = state.session;
      const heroes = new Set(Object.values(state.sheets).map((s) => s.data.name));
      const recap: Recap = { session: number, text: recapOf(ctx.history?.() ?? [], number, heroes) };
      return done({ session: { ...state.session, endedAt: ctx.now }, turn: null, trial: null, hands: [], recap }, [entry({ kind: "sessao", who: me.name, text: `Terminou a sessão ${state.session.number}.` })]);
    }

    case "mapa.criar": {
      if (Object.keys(state.maps).length >= MAPS_MAX) return fail(MAPS_FULL);
      const map = blankMap(ctx.newId(), cmd.name, cmd.w, cmd.h, cmd.fill);
      return done({ ...putMap(map), ...(state.activeMapId ? {} : { activeMapId: map.id }) });
    }
    case "mapa.pronto": {
      if (Object.keys(state.maps).length >= MAPS_MAX) return fail(MAPS_FULL);
      const { maps, tokens, activeMapId, papers } = withSampleMap(state, ctx.newId, cmd.sample);
      return done({ maps, tokens, activeMapId, papers });
    }
    case "aventura.pronta": {
      if (Object.keys(state.maps).length + adventureInfo(cmd.adventure).maps.length > MAPS_MAX) return fail(MAPS_FULL);
      if (!papersFit(state, cmd.adventure)) return fail(`Não cabe: a mesa vai até ${PAPERS_MAX} folhas.`);
      const { maps, tokens, activeMapId, papers, clocks } = withAdventure(state, ctx.newId, cmd.adventure, CLOCKS_MAX);
      return done({ maps, tokens, activeMapId, papers, clocks });
    }
    case "mapa.trazer": {
      if (Object.keys(state.maps).length >= MAPS_MAX) return fail(MAPS_FULL);
      const { map, tokens, zones } = unpackMap(cmd.map, ctx.newId);
      return done({ ...putMap(map), tokens: { ...state.tokens, ...Object.fromEntries(tokens.map((t) => [t.id, t])) }, zones: [...state.zones, ...zones], ...(state.activeMapId ? {} : { activeMapId: map.id }) });
    }
    case "mapa.editar": {
      const map = state.maps[cmd.mapId];
      if (!map) return fail("Mapa não encontrado.");
      const next = resizeMap({ ...map, name: cmd.name ?? map.name }, cmd.w ?? map.w, cmd.h ?? map.h);
      // Quem ficaria fora do papel volta para a borda.
      const tokens = { ...state.tokens };
      for (const t of Object.values(tokens))
        if (t.mapId === map.id && !inside(next, t.x, t.y)) tokens[t.id] = { ...t, x: Math.min(t.x, next.w - 1), y: Math.min(t.y, next.h - 1) };
      const cut = next.w < map.w || next.h < map.h;
      return done({ ...putMap(next), tokens, ...(cut ? { zones: state.zones.map((q) => (q.mapId === map.id ? { ...q, ...shifted(next, q, 0, 0) } : q)) } : {}) });
    }
    case "mapa.clima": {
      const map = state.maps[cmd.mapId];
      if (!map) return fail("Mapa não encontrado.");
      const { weather: _, sounds: __, ...rest } = map;
      const sounds = [...new Set(cmd.sounds)];
      return done(putMap({ ...rest, ...(cmd.weather ? { weather: cmd.weather } : {}), ...(sounds.length ? { sounds } : {}) }));
    }
    case "mapa.abrir": {
      if (!state.maps[cmd.mapId]) return fail("Mapa não encontrado.");
      if (state.activeMapId === cmd.mapId) return done({});
      return done({ activeMapId: cmd.mapId, turn: null }, [entry({ kind: "mesa", who: me.name, text: "Abriu outro mapa na mesa." })]);
    }
    case "mapa.apagar": {
      if (!state.maps[cmd.mapId]) return fail("Mapa não encontrado.");
      const maps = without(state.maps, [cmd.mapId]);
      const tokens = without(state.tokens, Object.values(state.tokens).filter((t) => t.mapId === cmd.mapId).map((t) => t.id));
      const active = state.activeMapId === cmd.mapId;
      return done({ maps, tokens, zones: state.zones.filter((q) => q.mapId !== cmd.mapId), ...(active ? { activeMapId: Object.keys(maps)[0] ?? null, turn: null } : {}) });
    }
    case "mapa.pintar": {
      const map = state.maps[cmd.mapId];
      if (!map) return fail("Mapa não encontrado.");
      return done(
        putMap({
          ...map,
          terrain: cmd.terrain ? setCells(map.terrain, cmd.cells, cmd.terrain) : map.terrain,
          height: cmd.height !== undefined ? setCells(map.height, cmd.cells, String(cmd.height)) : map.height,
        }),
      );
    }
    case "nevoa": {
      const map = state.maps[cmd.mapId];
      if (!map) return fail("Mapa não encontrado.");
      return done(putMap({ ...map, revealed: setCells(map.revealed, cmd.cells, cmd.revealed ? "1" : "0") }));
    }
    case "luz": {
      const map = state.maps[cmd.mapId];
      if (!map) return fail("Mapa não encontrado.");
      const dark = setCells(map.dark ?? "0".repeat(map.w * map.h), cmd.cells, cmd.dark ? "1" : "0");
      const { dark: _, ...bright } = map;
      return done(putMap(dark.includes("1") ? { ...map, dark } : bright));
    }
    case "sala.salvar": {
      const map = state.maps[cmd.mapId];
      if (!map) return fail("Mapa não encontrado.");
      const room = { id: cmd.roomId ?? ctx.newId(), name: cmd.name, cells: [...new Set(cmd.cells)].filter((c) => c < map.w * map.h) };
      if (!room.cells.length) return fail("Marque pelo menos um quadrado.");
      const exists = map.rooms.some((r) => r.id === room.id);
      // Redesenhar a sala não perde o que está anotado nela.
      return done(putMap({ ...map, rooms: exists ? map.rooms.map((r) => (r.id === room.id ? { ...r, ...room } : r)) : [...map.rooms, room] }));
    }
    case "sala.anotar": {
      const map = state.maps[cmd.mapId];
      const was = map?.rooms.find((r) => r.id === cmd.roomId);
      if (!map || !was) return fail("Sala não encontrada.");
      const { aloud = was.aloud, notes = was.notes } = cmd;
      const room = { id: was.id, name: cmd.name ?? was.name, cells: was.cells, ...(aloud ? { aloud } : {}), ...(notes ? { notes } : {}) };
      return done(putMap({ ...map, rooms: map.rooms.map((r) => (r === was ? room : r)) }));
    }
    case "sala.apagar": {
      const map = state.maps[cmd.mapId];
      if (!map) return fail("Mapa não encontrado.");
      const at = map.rooms.findIndex((r) => r.id === cmd.roomId);
      const room = map.rooms[at];
      if (!room) return done({});
      return done({ ...putMap({ ...map, rooms: map.rooms.filter((r) => r !== room) }), ...keep(`A marcação de ${room.name} foi apagada.`, { kind: "sala", mapId: map.id, w: map.w, h: map.h, at, room }) });
    }

    case "peca.por": {
      const map = state.maps[cmd.mapId];
      if (!map || !inside(map, cmd.x, cmd.y)) return fail("Fora do mapa.");
      const crowd = Object.values(state.tokens).filter((t) => t.mapId === map.id);
      const many = cmd.what.kind === "monstro" || cmd.what.kind === "npc" ? (cmd.count ?? 1) : 1;
      if (crowd.length + many > TOKENS_MAX) return fail(TOKENS_FULL);
      // Mostrar uma emboscada sem querer não tem volta; esquecer de mostrar custa um clique.
      const hidden = cmd.hidden ?? (cmd.what.kind === "monstro" || cmd.what.kind === "npc");
      const base = { id: ctx.newId(), mapId: map.id, x: cmd.x, y: cmd.y, hidden, conditions: [], size: 1 as const };
      const w = cmd.what;
      if (w.kind === "monstro" || w.kind === "npc") {
        const kin = w.kind === "monstro" ? { kind: w.kind, look: w.monster, monster: w.monster } : { kind: w.kind, look: w.npc };
        const { name, size, hp } = w.kind === "monstro" ? monsterOf(w.monster) : { name: NPCS[w.npc], size: 1 as const, hp: 4 };
        // Clicou perto da beirada: a peça grande encosta nela em vez de sobrar para fora.
        const spots = many > 1 ? spotsFor(map, crowd, cmd.x, cmd.y, size, many) : [{ x: Math.max(0, Math.min(cmd.x, map.w - size)), y: Math.max(0, Math.min(cmd.y, map.h - size)) }];
        if (spots.length < many) return fail(spots.length ? `Aqui só ${spots.length === 1 ? "cabe 1" : `cabem ${spots.length}`}. Escolha um lugar mais aberto.` : "Aqui não cabe o bando. Clique num lugar aberto.");
        const { names, first } = squadNames(state, map.id, name, many);
        const fresh = spots.map((at, i): Token => ({ ...base, ...at, ...kin, id: i ? ctx.newId() : base.id, size, name: names[i]!, hp, maxHp: hp }));
        return done({ tokens: { ...state.tokens, ...(first ? { [first.id]: { ...first, name: `${first.name} 1` } } : {}), ...Object.fromEntries(fresh.map((t) => [t.id, t])) } });
      }
      let token: Token;
      if (w.kind === "personagem") {
        const sheet = state.sheets[w.charId];
        if (!sheet) return fail("Ficha não encontrada.");
        // Um personagem está num lugar só: pôr de novo tira o recorte de onde estava.
        const old = Object.values(state.tokens).find((t) => t.charId === sheet.id);
        token = { ...base, ...(old ? { id: old.id, conditions: old.conditions, ...(old.lit ? { lit: true } : {}), ...(old.focus ? { focus: old.focus } : {}) } : {}), hidden: false, kind: "personagem", look: "personagem", name: sheet.data.name, charId: sheet.id };
      } else {
        token = { ...base, kind: "objeto", look: w.prop, name: PROPS[w.prop] };
      }
      // A aura que andava com o personagem vai junto para o outro mapa.
      const follows = state.zones.some((q) => q.on === token.id && q.mapId !== map.id);
      return done({ tokens: { ...state.tokens, [token.id]: token }, ...(follows ? { zones: state.zones.map((q) => (q.on === token.id ? { ...q, mapId: map.id } : q)) } : {}) });
    }

    case "peca.mover": {
      const t = state.tokens[cmd.tokenId];
      const map = t && state.maps[t.mapId];
      if (!t || !map) return fail(OUT_OF_REACH);
      if (!gm) {
        if (!owns(t) || t.mapId !== state.activeMapId) return fail(OUT_OF_REACH);
        if (state.table.locked) return fail(HELD);
        const at = inside(map, cmd.x, cmd.y) ? cellOf(map, cmd.x, cmd.y) : -1;
        if (at < 0 || map.revealed[at] !== "1" || map.terrain[at] === ".") return fail(OUT_OF_REACH);
      }
      if (!inside(map, cmd.x, cmd.y)) return fail(OUT_OF_REACH);
      if (t.x === cmd.x && t.y === cmd.y) return done({});
      const at = { ...t, x: cmd.x, y: cmd.y };
      if (t.kind === "objeto") return done({ tokens: { ...state.tokens, [t.id]: at } });
      // Na escada que o mestre escondeu, quem joga pisa sem saber: ela só leva quem ele carrega.
      const under = stairUnder(state.tokens, at);
      const stair = under && (gm || !under.hidden) ? under : null;
      const exit = stair && exitOf(state.tokens, stair);
      // Outro mapa é outra cena, e a mesa vê uma de cada vez: ali a peça espera o mestre levar o grupo.
      const [spot] = exit?.mapId === map.id ? besideStair(map, Object.values(state.tokens), exit, t.size, 1, new Set([t.id])) : [];
      const moved = { ...at, ...spot };
      const next = { ...state, tokens: { ...state.tokens, [t.id]: moved } };
      const before = publicly(state, t);
      const after = publicly(next, moved);
      const meters = pacesOf(map, t, cmd);
      const far = formatMeters(meters);
      // Quem sai da névoa "aparece": o trajeto só existe para o mestre.
      const took = !stair ? "" : spot ? ` e ${wentBy(stair.look)}` : exit?.mapId !== map.id ? ` ${waitsAt(stair.look)}` : "";
      const text = before && after ? `andou ${far}${took}.` : after ? "apareceu." : before ? "sumiu de vista." : `andou ${far}.`;
      const { turn } = state;
      const walk: Walk | null = playing(turn) === t.id ? { ...(turn!.walk ?? { x: t.x, y: t.y }), meters: (turn!.walk?.meters ?? 0) + meters } : null;
      return done({ tokens: next.tokens, ...(walk ? { turn: { ...turn!, walk } } : {}) }, [
        entry({ kind: "movimento", who: t.name, text, audience: before || after ? "todos" : "mestre", tokenId: t.id, ...(before !== after ? { gm: { text: `andou ${far}${took}.` } } : {}) }),
      ]);
    }

    case "peca.voltar": {
      const { turn } = state;
      const t = state.tokens[cmd.tokenId];
      const map = t && state.maps[t.mapId];
      if (!t || !map || !turn?.walk || playing(turn) !== t.id || (!gm && !owns(t))) return fail("Não tem passo para desfazer.");
      if (!gm && state.table.locked) return fail(HELD);
      const { walk, ...fresh } = turn;
      const at = inside(map, walk.x, walk.y) ? cellOf(map, walk.x, walk.y) : -1;
      if (at < 0 || (!gm && map.revealed[at] !== "1")) return fail(OUT_OF_REACH);
      const back = { ...t, x: walk.x, y: walk.y };
      const next = { ...state, tokens: { ...state.tokens, [t.id]: back } };
      const open = publicly(state, t) && publicly(next, back);
      return done({ tokens: next.tokens, turn: fresh }, [entry({ kind: "movimento", who: t.name, text: "voltou para onde a vez começou.", audience: open ? "todos" : "mestre", tokenId: t.id })]);
    }

    case "peca.editar": {
      const t = state.tokens[cmd.tokenId];
      if (!t) return fail("Peça não encontrada.");
      const pc = t.kind === "personagem";
      // Objeto ocupa sempre um quadrado: um baú 2×2 se entregaria sozinho.
      if (cmd.look && isProp(cmd.look) && t.size > 1) return fail("Só criatura de um quadrado passa por objeto.");
      const next: Token = {
        ...t,
        ...(cmd.name && !pc ? { name: cmd.name } : {}),
        ...(cmd.look && !pc ? { look: cmd.look } : {}),
        ...(cmd.hidden !== undefined && !pc ? { hidden: cmd.hidden } : {}),
        ...(cmd.conditions ? { conditions: [...new Set(cmd.conditions)] } : {}),
      };
      // Tirou a condição: a magia e os testes que ela devia saem junto.
      return done({ tokens: { ...state.tokens, [t.id]: next.focus && !focusOf(next) ? withFocus(next, null) : next } });
    }
    case "peca.ajustar": {
      const t = state.tokens[cmd.tokenId];
      if (!t) return fail("Peça não encontrada.");
      if (t.kind !== "monstro" && t.kind !== "npc") return fail("Só monstro e gente do mestre se ajustam aqui.");
      const { ac: oldAc, attacks: oldAttacks, ...rest } = t;
      const ac = cmd.ac === undefined ? oldAc : cmd.ac === null || (t.monster && cmd.ac === monsterOf(t.monster).ac) ? undefined : cmd.ac;
      const attacks = cmd.attacks === undefined ? oldAttacks : cmd.attacks === null || asInBook(cmd.attacks, t.monster) ? undefined : cmd.attacks;
      const maxHp = cmd.maxHp ?? t.maxHp;
      // Quem está inteiro continua inteiro; quem já apanhou guarda os PV que tem, até onde cabem.
      const hp = t.hp === undefined || maxHp === undefined ? t.hp : t.hp === t.maxHp ? maxHp : Math.min(t.hp, maxHp);
      const next: Token = { ...rest, ...(hp !== undefined ? { hp } : {}), ...(maxHp !== undefined ? { maxHp } : {}), ...(ac !== undefined ? { ac } : {}), ...(attacks ? { attacks } : {}) };
      return done({ tokens: { ...state.tokens, [t.id]: next } });
    }
    case "peca.tirar": {
      const gone = new Set(cmd.tokenIds);
      const tokens = [...gone].flatMap((q) => state.tokens[q] ?? []);
      if (!tokens.length) return done({});
      const turn = dropFromTurn(state.turn, gone);
      const what = tokens.length === 1 ? `${tokens[0]!.name} saiu do mapa.` : `${tokens.length} peças saíram do mapa.`;
      const { zones, lost } = dropAuras(state, gone);
      return done({ tokens: without(state.tokens, gone), turn, zones, ...keep(what, { kind: "pecas", tokens, before: state.turn, after: turn, ...(lost.length ? { zones: lost } : {}) }) });
    }
    case "devolver": {
      const was = state.gone.find((g) => g.id === cmd.id);
      if (!was) return fail("Isso já voltou, ou saiu faz tempo.");
      const back = giveBack(state, was);
      return typeof back === "string" ? fail(back) : done({ ...back, gone: state.gone.filter((g) => g !== was) });
    }

    case "pv": {
      let all: Bodies = state;
      const log: LogEntry[] = [];
      const fresh: Change[] = [];
      for (const tokenId of new Set(cmd.tokenIds)) {
        const t = state.tokens[tokenId];
        const key = t && keyOf(t);
        if (!key || !lifeOf(all, key)) continue;
        const hit = wound(all, key, t.name, cmd.delta, { open: publicly(state, t), tokenId: t.id, of: cmd.of, crit: cmd.crit });
        all = hit.all;
        log.push(hit.line);
        fresh.push(hit.undo);
      }
      if (!log.length) return fail("Selecione uma criatura.");
      return done({ tokens: all.tokens, sheets: all.sheets, ...remember(fresh) }, log);
    }
    case "pv.desfazer": {
      const picked = state.recent.filter((c) => cmd.ids.includes(c.id) && (gm || c.by === userId));
      let all: Bodies = state;
      let recent = state.recent;
      const log: LogEntry[] = [];
      // Do mais novo para o mais velho: cada um sai de cima do anterior.
      for (const { id: gone } of picked.reverse()) {
        const at = recent.findIndex((c) => c.id === gone);
        const c = recent[at]!;
        const life = lifeOf(all, c.key);
        if (!life) continue;
        const later = recent.slice(at + 1).filter((q) => sameKey(q.key, c.key));
        const again = replay(c, later, life.now, life.max, life.mortal);
        const fixed = new Map(again?.later.map((q) => [q.id, q]));
        recent = recent.filter((q) => q.id !== gone).map((q) => fixed.get(q.id) ?? q);
        all = withLife(all, c.key, again?.now ?? shift(c, life.now, life.max, life.mortal));
        all = { ...all, tokens: relieved(all.tokens, gone) };
        const giver = c.drunk && all.sheets[c.drunk.sheetId];
        // Mochila que encheu nesse meio-tempo: a vida volta, a poção não cabe.
        if (giver) all = { ...all, sheets: packed(all.sheets, giver.id, stash(giver.data.items ?? [], [c.drunk!.item], ctx.newId) ?? giver.data.items!) };
        if (c.spent && "sheetId" in c.key) all = withSpent(all, c.key.sheetId, Object.fromEntries(Object.entries(c.spent).map(([pool, n]) => [pool, -n])));
        const t = "tokenId" in c.key ? state.tokens[c.key.tokenId] : undefined;
        log.push(entry({ kind: "mesa", who: me.name, text: `desfez ${c.what}.`, undid: gone, audience: c.open && (!t || publicly(state, t)) ? "todos" : "mestre" }));
      }
      if (!log.length) return fail("Isso já foi desfeito, ou é antigo demais.");
      return done({ tokens: all.tokens, sheets: all.sheets, recent }, log);
    }

    case "porta": {
      const t = state.tokens[cmd.tokenId];
      if (t?.kind !== "objeto" || !isDoor(t.look)) return fail("Isso não é uma porta.");
      if (cmd.open === (t.open === true)) return done({});
      const { open: _, ...shut } = t;
      // Porta secreta aberta deixa de ser secreta.
      return done({ tokens: { ...state.tokens, [t.id]: cmd.open ? { ...shut, open: true, hidden: false } : shut } });
    }

    case "escada.ligar": {
      const t = state.tokens[cmd.tokenId];
      const other = cmd.to === null ? null : state.tokens[cmd.to];
      const stairs = (q: Token | null | undefined): q is Token => q?.kind === "objeto" && isStair(q.look);
      if (!stairs(t) || (cmd.to !== null && !stairs(other))) return fail("Isso não é uma escada.");
      if (other?.id === t.id) return fail("Uma escada não leva a ela mesma.");
      const tokens = { ...state.tokens };
      // Cada uma leva a um lugar só: quem estava ligado a elas fica solto.
      for (const q of [t, other, exitOf(tokens, t), other && exitOf(tokens, other)]) {
        if (!q) continue;
        const { to: _, ...loose } = q;
        tokens[q.id] = loose;
      }
      if (other) {
        tokens[t.id] = { ...tokens[t.id]!, to: other.id };
        tokens[other.id] = { ...tokens[other.id]!, to: t.id };
      }
      return done({ tokens });
    }
    case "escada.grupo": {
      const t = state.tokens[cmd.tokenId];
      const exit = t && exitOf(state.tokens, t);
      const map = exit && state.maps[exit.mapId];
      if (!t || !exit || !map) return fail("Esta escada não leva a lugar nenhum. Ligue a outra ponta.");
      const party = Object.values(state.tokens).filter((q) => q.kind === "personagem" && q.mapId === t.mapId);
      if (!party.length) return fail("Não há personagem neste mapa.");
      const going = new Set(party.map((q) => q.id));
      if (exit.mapId !== t.mapId && Object.values(state.tokens).filter((q) => q.mapId === map.id).length + party.length > TOKENS_MAX) return fail(TOKENS_FULL);
      const spots = besideStair(map, Object.values(state.tokens), exit, 1, party.length, going);
      if (spots.length < party.length) return fail("O grupo não cabe do outro lado. Abra espaço em volta da escada.");
      const tokens = { ...state.tokens, ...Object.fromEntries(party.map((q, i) => [q.id, { ...q, ...spots[i]!, mapId: map.id }])) };
      const text = `O grupo ${wentBy(t.look)}.`;
      if (map.id === t.mapId) return done({ tokens }, [entry({ kind: "mesa", who: me.name, text, audience: map.id === state.activeMapId ? "todos" : "mestre" })]);
      // A aura que anda com alguém vai junto, e o combate fica no mapa de onde saíram, como em "Pôr na mesa".
      const zones = state.zones.map((q) => (q.on && going.has(q.on) ? { ...q, mapId: map.id } : q));
      return done({ tokens, zones, ...(t.mapId === state.activeMapId ? { activeMapId: map.id, turn: null } : {}) }, [entry({ kind: "mesa", who: me.name, text, audience: t.mapId === state.activeMapId ? "todos" : "mestre" })]);
    }

    case "tocha": {
      const t = state.tokens[cmd.tokenId];
      if (!t || (!gm && !owns(t))) return fail("Essa tocha não é sua.");
      if (t.kind === "objeto" && !isLamp(t.look)) return fail("Isso não acende.");
      if (isLit(t) === cmd.lit) return done({});
      const { lit: _, ...rest } = t;
      // Guarda só a exceção: lampião apagado, criatura com tocha.
      const next: Token = isLamp(t.look) === cmd.lit ? rest : { ...rest, lit: cmd.lit };
      const after = { ...state, tokens: { ...state.tokens, [t.id]: next } };
      if (isLamp(t.look)) return done({ tokens: after.tokens });
      const open = publicly(state, t) || publicly(after, next);
      return done({ tokens: after.tokens }, [entry({ kind: "mesa", who: t.name, text: cmd.lit ? "acendeu uma tocha." : "apagou a tocha.", tokenId: t.id, audience: open ? "todos" : "mestre" })]);
    }

    case "concentrar": {
      const t = state.tokens[cmd.tokenId];
      if (!t || t.kind === "objeto" || (!gm && !owns(t))) return fail("Essa peça não é sua.");
      const old = focusOf(t);
      if (cmd.spell === null) return done(old ? { tokens: { ...state.tokens, [t.id]: withFocus(t, null) } } : {}, old ? [focusLine(t, `parou de se concentrar${old.spell ? ` em ${old.spell}` : ""}.`)] : []);
      const next = hold(t, cmd.spell);
      if (!next) return done({});
      // Marcada à mão, sem nome: dizer qual é não começa outra, e o que o dano cobrou continua valendo.
      const tokens = old && !old.spell ? { ...state.tokens, [t.id]: withFocus(t, { ...old, spell: cmd.spell }) } : next.tokens;
      return done({ tokens }, [...next.dropped, focusLine(t, `se concentra em ${cmd.spell}.`)]);
    }
    case "concentrar.rolar": {
      const t = state.tokens[cmd.tokenId];
      if (!t || (!gm && !owns(t))) return fail("Essa peça não é sua.");
      const held = focusOf(t);
      const due = held?.due.find((d) => d.id === cmd.of);
      if (!held || !due) return fail("Esse teste já foi rolado, ou a concentração acabou.");
      const paid: Focus = { ...held, due: held.due.filter((d) => d !== due) };
      if (cmd.skip) return gm ? done({ tokens: { ...state.tokens, [t.id]: withFocus(t, paid) } }) : fail("Só o mestre dispensa o teste.");
      const sheet = t.charId ? state.sheets[t.charId] : undefined;
      if (cmd.inspired && !sheet?.inspired) return fail(NO_INSPIRATION);
      const mod = sheet ? sheetMod(sheet, { kind: "resistencia", ability: "con" }) : tokenSave(t, "con");
      const roll = rollFormula(withMod("1d20", mod), ctx.rng, cmd.advantage ?? "normal")!;
      const ok = roll.total >= due.dc;
      const name = (spell: string) => `Concentração${spell && ` em ${spell}`}, CD ${due.dc}: ${ok ? "manteve" : "perdeu"}${cmd.inspired ? INSPIRED : ""}`;
      const open = publicly(state, t);
      const secret = open && !sheet && held.spell !== "";
      return done({ tokens: { ...state.tokens, [t.id]: withFocus(t, ok ? paid : null) }, ...(cmd.inspired ? { sheets: uninspired(state.sheets, sheet!.id) } : {}) }, [
        entry({
          kind: "rolagem",
          who: t.name,
          text: name(secret ? "" : held.spell),
          roll: { ...roll, ...(cmd.advantage ? { advantage: cmd.advantage } : {}) },
          tokenId: t.id,
          audience: open ? "todos" : "mestre",
          ...(sheet ? { color: sheet.data.color } : {}),
          ...(secret ? { gm: { text: name(held.spell) } } : {}),
        }),
      ]);
    }

    case "ficha.salvar": {
      const old = cmd.sheetId ? state.sheets[cmd.sheetId] : undefined;
      if (cmd.sheetId && (!old || old.ownerId !== userId)) return fail("Essa ficha não é sua.");
      if (!cmd.sheetId && mySheet && !gm) return fail("Você já tem uma ficha nesta mesa.");
      if (!old && Object.keys(state.sheets).length >= 60) return fail("Limite de 60 fichas por mesa.");
      const maxHp = derive(cmd.data).maxHp;
      // PV de ficha existente só muda por dano e cura: o formulário pode ter sido aberto antes do golpe.
      // Quem está no chão não levanta por subir de nível.
      const hp = !old ? cmd.data.hp : old.data.hp && old.data.hp + Math.max(0, maxHp - derive(old.data).maxHp);
      // O mestre pode ter entregado algo com o montador aberto: a mochila de quem já tem ficha não vem daqui.
      const { items: brought, ...rest } = cmd.data;
      const items = old ? old.data.items : brought?.map((i) => ({ ...i, id: ctx.newId() }));
      const data: Character = { ...rest, ...(items?.length ? { items } : {}), hp: Math.min(hp, maxHp) };
      const sheet: Sheet = { id: old?.id ?? ctx.newId(), ownerId: userId, data, ...(old?.death && data.hp === 0 ? { death: old.death } : {}), ...(old?.spent ? { spent: old.spent } : {}), ...(old?.inspired ? { inspired: old.inspired } : {}) };
      const tokens = { ...state.tokens };
      for (const t of Object.values(tokens)) if (t.charId === sheet.id && t.name !== data.name) tokens[t.id] = { ...t, name: data.name };
      // Trocar de nível ou de classe muda o que há para gastar: `withSpent` ajusta.
      const { sheets } = withSpent({ tokens, sheets: { ...state.sheets, [sheet.id]: sheet } }, sheet.id, {});
      return done({ sheets, tokens }, old ? [] : [entry({ kind: "mesa", who: data.name, text: "entrou na história.", color: data.color })]);
    }
    case "ficha.subir": {
      const sheet = state.sheets[cmd.sheetId];
      if (!sheet || sheet.ownerId !== userId) return fail("Essa ficha não é sua.");
      const { data: old } = sheet;
      if (cmd.to !== old.level + 1) return fail(`${old.name} já está no nível ${old.level}.`);
      if ((cmd.raise?.length || cmd.feat) && !bumpAt(old, cmd.to)) return fail("Este nível não traz aumento de atributo.");
      const roll = cmd.hp === "dado" ? rollFormula(`1d${hitDieOf(old)}`, ctx.rng)! : undefined;
      const next = grow(old, cmd, roll?.total);
      const gain = derive(next).maxHp - derive(old).maxHp;
      // Quem está no chão não levanta por subir de nível.
      const data: Character = { ...next, hp: old.hp && Math.min(999, old.hp + Math.max(0, gain)) };
      const { sheets } = withSpent({ tokens: state.tokens, sheets: { ...state.sheets, [sheet.id]: { ...sheet, data } } }, sheet.id, {});
      const tokenId = tokenOf(state, sheet)?.id;
      const by = { who: old.name, color: old.color, ...(tokenId ? { tokenId } : {}) };
      return done({ sheets }, [
        ...(roll ? [entry({ ...by, kind: "rolagem", text: `PV do nível ${cmd.to}`, roll })] : []),
        entry({ ...by, kind: "mesa", text: `subiu para o nível ${cmd.to}: ${gain === 1 ? "1 PV" : `${gain} PV`} a mais.` }),
      ]);
    }
    case "ficha.pv": {
      const sheet = state.sheets[cmd.sheetId];
      if (!sheet || (sheet.ownerId !== userId && !gm)) return fail("Essa ficha não é sua.");
      const death = lifeOf(state, { sheetId: sheet.id })!.now.death;
      if (!gm && cmd.delta > 0 && death && deathState(death) === "morto") return fail("Cura não traz de volta quem morreu. Fale com o mestre.");
      const hit = wound(state, { sheetId: sheet.id }, sheet.data.name, cmd.delta, { open: true, tokenId: tokenOf(state, sheet)?.id });
      return done({ tokens: hit.all.tokens, sheets: hit.all.sheets, ...remember([hit.undo]) }, [hit.line]);
    }
    case "gasto": {
      const sheet = state.sheets[cmd.sheetId];
      if (!sheet || (sheet.ownerId !== userId && !gm)) return fail("Essa ficha não é sua.");
      if (!poolsOf(sheet.data).some((p) => p.id === cmd.pool)) return fail("Essa ficha não tem isso para gastar.");
      return done({ sheets: withSpent(state, sheet.id, { [cmd.pool]: cmd.by }).sheets });
    }
    case "inspirar": {
      const sheet = state.sheets[cmd.sheetId];
      if (!sheet) return fail("Ficha não encontrada.");
      if ((sheet.inspired ?? false) === cmd.on) return done({});
      const tokenId = tokenOf(state, sheet)?.id;
      return done({ sheets: cmd.on ? { ...state.sheets, [sheet.id]: { ...sheet, inspired: true } } : uninspired(state.sheets, sheet.id) }, [entry({ kind: "mesa", who: sheet.data.name, text: cmd.on ? "ganhou Inspiração." : "ficou sem a Inspiração.", color: sheet.data.color, ...(tokenId ? { tokenId } : {}) })]);
    }
    case "vida.rolar": {
      const sheet = state.sheets[cmd.sheetId];
      if (!sheet || (sheet.ownerId !== userId && !gm)) return fail("Essa ficha não é sua.");
      if (state.turn) return fail("No meio do combate não dá para descansar.");
      const key = { sheetId: sheet.id };
      const life = lifeOf(state, key)!;
      const { data } = sheet;
      if (life.now.death) return fail("Quem está no chão precisa de cura antes.");
      if (life.now.hp >= life.max) return fail("Já está com todos os PV.");
      if (!leftOf(poolsOf(data).find((p) => p.id === HIT_DICE)!, sheet.spent)) return fail("Acabaram os dados de vida. Metade volta no descanso longo.");
      const roll = rollFormula(withMod(`1d${classOf(data.cls).hitDie}`, derive(data).mods.con), ctx.rng)!;
      const tokenId = tokenOf(state, sheet)?.id;
      const line = entry({ kind: "rolagem", who: data.name, text: "Dado de vida", roll, color: data.color, ...(tokenId ? { tokenId } : {}) });
      const all = withSpent(state, sheet.id, { [HIT_DICE]: 1 });
      const gain = Math.min(life.max - life.now.hp, Math.max(0, roll.total));
      if (!gain) return done({ sheets: all.sheets }, [line]);
      const heal = wound(all, key, data.name, gain, { open: true, tokenId, of: line.id });
      // Como no teste contra a morte, quem rolou não desfaz a própria sorte.
      return done({ sheets: heal.all.sheets, ...remember([{ ...heal.undo, by: null, what: `um dado de vida de ${data.name}`, spent: { [HIT_DICE]: 1 } }]) }, [line, heal.line]);
    }

    case "item.por": {
      const sheet = state.sheets[cmd.sheetId];
      if (!sheet || (sheet.ownerId !== userId && !gm)) return fail("Essa ficha não é sua.");
      const items = stash(sheet.data.items ?? [], cmd.items, ctx.newId);
      return items ? done({ sheets: packed(state.sheets, sheet.id, items) }) : fail(PACK_FULL);
    }
    case "item.mudar": {
      const [sheet, item] = carried(cmd.sheetId, cmd.itemId);
      if (!sheet || !item) return fail(NOT_IN_PACK);
      const { charges, note, ...to } = cmd.to;
      const { charges: hadCharges, note: hadNote, ...was } = item;
      const [load, text] = [charges === undefined ? hadCharges : charges, note === undefined ? hadNote : note];
      const next: Item = { ...was, ...(to.name ? { name: to.name } : {}), ...(to.qty ? { qty: to.qty } : {}), ...(load ? { charges: load } : {}), ...(text ? { note: text } : {}) };
      return done({ sheets: packed(state.sheets, sheet.id, sheet.data.items!.map((q) => (q === item ? next : q))) });
    }
    case "item.tirar": {
      const [sheet, item] = carried(cmd.sheetId, cmd.itemId);
      if (!sheet || !item) return fail(NOT_IN_PACK);
      return done({ sheets: packed(state.sheets, sheet.id, take(sheet.data.items!, item.id, item.qty)) });
    }
    case "item.usar": {
      const [sheet, item] = carried(cmd.sheetId, cmd.itemId);
      if (!sheet || !item) return fail(NOT_IN_PACK);
      if (!item.once && !item.heal) return fail("Isso não se gasta.");
      const { data } = sheet;
      const from = tokenOf(state, sheet);
      const sheets = packed(state.sheets, sheet.id, take(data.items!, item.id, 1));
      const base = { who: data.name, color: data.color, ...(from ? { tokenId: from.id } : {}) };
      if (!item.heal) return done({ sheets }, [entry({ ...base, kind: "mesa", text: `usou ${item.name}.` })]);

      const mate = cmd.forId && cmd.forId !== sheet.id ? state.sheets[cmd.forId] : sheet;
      if (!mate) return fail("Ficha não encontrada.");
      const { id: _, ...unit } = { ...item, qty: 1 };
      const key = { sheetId: mate.id };
      const life = lifeOf(state, key)!;
      const self = mate === sheet;
      if (life.now.death && deathState(life.now.death) === "morto") return fail("Cura não traz de volta quem morreu. Fale com o mestre.");
      if (self && life.now.death) return fail("Quem está no chão não bebe sozinho. Um colega pode dar a poção.");
      if (life.now.hp >= life.max) return fail(`${self ? "Já está" : `${mate.data.name} já está`} com todos os PV.`);
      const roll = rollFormula(item.heal, ctx.rng)!;
      const at = tokenOf(state, mate);
      // Em mapas diferentes não há o que encenar.
      const fx: Fx | undefined = from && at && from.mapId === at.mapId ? { part: "cura", strike: "magia", kind: "cura", form: self ? "aura" : "toque", by: from.id, at: at.id } : undefined;
      const line = entry({ ...base, kind: "rolagem", text: self ? `bebeu ${item.name}` : `deu ${item.name} a ${mate.data.name}`, roll, ...(fx ? { fx } : {}) });
      const gain = Math.min(life.max - life.now.hp, Math.max(1, roll.total));
      const heal = wound({ tokens: state.tokens, sheets }, key, mate.data.name, gain, { open: true, tokenId: at?.id, of: line.id });
      // Quem rolou não desfaz a própria sorte. O mestre desfaz, e a poção volta para a mochila.
      return done({ tokens: heal.all.tokens, sheets: heal.all.sheets, ...remember([{ ...heal.undo, by: null, what: `${item.name} em ${mate.data.name}`, drunk: { sheetId: sheet.id, item: unit } }]) }, [line, heal.line]);
    }
    case "item.passar": {
      const [sheet, item] = carried(cmd.sheetId, cmd.itemId);
      const mate = state.sheets[cmd.toId];
      if (!sheet || !item) return fail(NOT_IN_PACK);
      if (!mate || mate === sheet) return fail("Ficha não encontrada.");
      const n = Math.min(cmd.qty, item.qty);
      const { id: _, ...unit } = { ...item, qty: n };
      const items = stash(mate.data.items ?? [], [unit], ctx.newId);
      if (!items) return fail(`A mochila de ${mate.data.name} está cheia.`);
      const sheets = packed(packed(state.sheets, sheet.id, take(sheet.data.items!, item.id, n)), mate.id, items);
      const from = tokenOf(state, sheet);
      return done({ sheets }, [entry({ kind: "tesouro", who: sheet.data.name, text: `deu ${withQty(unit)} a ${mate.data.name}.`, color: sheet.data.color, ...(from ? { tokenId: from.id } : {}) })]);
    }
    case "item.entregar": {
      const gold = cmd.gold ?? 0;
      if (!cmd.items.length && !gold) return fail("Escolha o que entregar.");
      let { sheets } = state;
      const log: LogEntry[] = [];
      for (const sheetId of new Set(cmd.sheetIds)) {
        const sheet = state.sheets[sheetId];
        if (!sheet) return fail("Ficha não encontrada.");
        const { data } = sheet;
        const items = stash(data.items ?? [], cmd.items, ctx.newId);
        if (!items) return fail(`A mochila de ${data.name} está cheia.`);
        sheets = packed(sheets, sheetId, items, Math.min(GOLD_MAX, data.gold + gold));
        const got = haul(cmd.items, gold);
        const owner = state.members[sheet.ownerId];
        const tokenId = tokenOf(state, sheet)?.id;
        // Em segredo vira bilhete: a mesa não vê, e quem recebe lê no papel dobrado.
        if (cmd.quiet && owner && owner.userId !== userId) log.push(entry({ kind: "bilhete", who: me.name, text: `${data.name} ganhou, sem ninguém ver: ${got}.`, audience: "bilhete", note: { from: userId, to: owner.userId, name: owner.name } }));
        else log.push(entry({ kind: "tesouro", who: data.name, text: `ganhou ${got}.`, color: data.color, audience: cmd.quiet ? "mestre" : "todos", ...(tokenId ? { tokenId } : {}) }));
      }
      return done({ sheets }, log);
    }
    case "descanso": {
      if (state.turn) return fail("Encerre o combate antes de descansar.");
      let all: Bodies = state;
      const log: LogEntry[] = [];
      const fresh: Change[] = [];
      for (const sheetId of new Set(cmd.sheetIds)) {
        const sheet = state.sheets[sheetId];
        if (!sheet) continue;
        const key = { sheetId };
        const { now: before, max } = lifeOf(state, key)!;
        if (before.death && deathState(before.death) === "morto") continue;
        const { data } = sheet;
        const after: Vitals = cmd.rest === "longo" ? { hp: max, temp: 0, death: null } : before;
        const spent = restored(data, sheet.spent, cmd.rest);
        all = withSpent(withLife(all, key, after), sheetId, spent);
        const gain = after.hp - before.hp;
        const tokenId = tokenOf(state, sheet)?.id;
        const line = entry({ kind: "descanso", who: data.name, text: `terminou um descanso ${cmd.rest}${gain ? ` e recuperou ${gain} PV` : ""}.`, color: data.color, ...(tokenId ? { tokenId } : {}), ...(gain ? { delta: gain } : {}) });
        log.push(line);
        fresh.push({ id: line.id, key, by: null, what: `o descanso ${cmd.rest} de ${data.name}`, open: true, before, after, rest: cmd.rest, spent });
      }
      if (!log.length) return fail("Escolha quem vai descansar. Quem morreu não descansa.");
      return done({ sheets: all.sheets, ...remember(fresh) }, log);
    }
    case "morte.rolar": {
      const sheet = state.sheets[cmd.sheetId];
      if (!sheet || (sheet.ownerId !== userId && !gm)) return fail("Essa ficha não é sua.");
      const key = { sheetId: sheet.id };
      const before = lifeOf(state, key)!.now;
      if (!before.death) return fail("Só quem está com 0 PV rola contra a morte.");
      if (!dying(before)) return fail(deathState(before.death) === "morto" ? "Quem morreu não rola mais." : "Já está estável: não precisa rolar.");
      if (cmd.inspired && !sheet.inspired) return fail(NO_INSPIRATION);
      const roll = rollFormula("1d20", ctx.rng, cmd.advantage ?? "normal")!;
      const after = deathSave(before, roll.total);
      const { data } = sheet;
      const tokenId = tokenOf(state, sheet)?.id;
      const on = { who: data.name, color: data.color, ...(tokenId ? { tokenId } : {}) };
      const good = roll.total >= 10;
      const count = !after.death ? "" : good ? `, sucesso ${after.death.ok} de 3` : `, falha ${after.death.fail} de 3`;
      const line = entry({ ...on, kind: "rolagem", text: `Teste contra a morte${count}${cmd.inspired ? INSPIRED : ""}`, roll: { ...roll, ...(cmd.advantage ? { advantage: cmd.advantage } : {}) } });
      const end = !after.death ? entry({ ...on, kind: "cura", text: "voltou a si com 1 PV.", delta: 1 }) : dying(after) ? null : fate(entry, on, after.death);
      // Quem rolou não desfaz a própria sorte.
      const undo: Change = { id: line.id, key, by: null, what: `um teste contra a morte de ${data.name}`, open: true, before, after, save: roll.total };
      const { sheets } = withLife(state, key, after);
      return done({ sheets: cmd.inspired ? uninspired(sheets, sheet.id) : sheets, ...remember([undo]) }, end ? [line, end] : [line]);
    }
    case "morte.marcar": {
      const sheet = state.sheets[cmd.sheetId];
      if (!sheet) return fail("Ficha não encontrada.");
      const key = { sheetId: sheet.id };
      const before = lifeOf(state, key)!.now;
      if (!before.death) return fail("Só vale para quem está com 0 PV.");
      const death: Death = cmd.fail >= 3 ? { ok: cmd.ok >= 3 ? 0 : cmd.ok, fail: 3 } : cmd.ok >= 3 ? { ok: 3, fail: 0 } : { ok: cmd.ok, fail: cmd.fail };
      const after = { ...before, death };
      const tokenId = tokenOf(state, sheet)?.id;
      const news = deathState(death) !== deathState(before.death) && !dying(after);
      const line = fate(entry, { who: sheet.data.name, color: sheet.data.color, ...(tokenId ? { tokenId } : {}) }, death);
      const undo: Change = { id: line.id, key, by: null, what: `“${line.text.slice(0, -1)}” de ${sheet.data.name}`, open: true, before, after };
      return done({ sheets: withLife(state, key, after).sheets, ...(news ? remember([undo]) : {}) }, news ? [line] : []);
    }
    case "ficha.apagar": {
      const sheet = state.sheets[cmd.sheetId];
      // O mestre só recolhe ficha de quem já saiu da mesa.
      const orphan = sheet && !state.members[sheet.ownerId];
      if (!sheet || (sheet.ownerId !== userId && !(gm && orphan))) return fail("Essa ficha não é sua.");
      const gone = new Set(Object.values(state.tokens).filter((t) => t.charId === sheet.id).map((t) => t.id));
      return done({ sheets: without(state.sheets, [sheet.id]), tokens: without(state.tokens, gone), turn: dropFromTurn(state.turn, gone), zones: dropAuras(state, gone).zones });
    }

    case "rolar": {
      const roll = rollFormula(cmd.formula, ctx.rng, cmd.advantage ?? "normal", cmd.crit);
      if (!roll) return fail("Não entendi essa rolagem. Tente algo como 2d6+3.");
      const { attack } = cmd;
      // O jogador ataca sempre com a própria peça: o servidor acha qual é.
      const mine = attack && !gm && mySheet ? Object.values(state.tokens).find((t) => t.charId === mySheet.id && t.mapId === state.activeMapId) : undefined;
      const token = gm && cmd.tokenId ? state.tokens[cmd.tokenId] : mine;
      const roller = gm ? (token?.charId ? state.sheets[token.charId] : undefined) : mySheet;
      if (cmd.inspired && !roller?.inspired) return fail(NO_INSPIRATION);
      const label = cmd.label || "Rolagem";
      const who = token?.name ?? (gm ? me.name : (mySheet?.data.name ?? me.name));
      const secret = token !== undefined && !publicly(state, token);

      // Alvo que não serve é ignorado sem aviso: um erro diria que ali tem algo.
      const selfOk = attack?.part === "cura" || attack?.part === "efeito";
      const aimed = attack?.targetId ? state.tokens[attack.targetId] : undefined;
      const target = token && aimed && (selfOk || aimed.id !== token.id) && aimed.mapId === token.mapId && (gm || tokenVisible(state, aimed)) ? aimed : undefined;
      const other = target && target.id !== token?.id ? target : undefined;
      const seen = other !== undefined && tokenVisible(state, other);
      const save = attack?.save ? `, resistência de ${ABILITY_NAME[attack.save.ability]}` : "";
      // Bola de fogo com centro na névoa: onde ela caiu é assunto do mestre.
      const { area } = attack ?? {};
      const map = token && state.maps[token.mapId];
      const lit = !area || !isCentered(area) || (map !== undefined && inside(map, Math.floor(area.x), Math.floor(area.y)) && map.revealed[cellOf(map, Math.floor(area.x), Math.floor(area.y))] === "1");
      const fxFor = (all: boolean): Pick<LogEntry, "fx"> =>
        token && attack
          ? {
              fx: {
                part: attack.part,
                strike: attack.strike,
                by: token.id,
                ...(target && (target.id === token.id || all || seen) ? { at: target.id } : {}),
                ...(area && (all || lit) ? { area } : {}),
                ...(attack.part === "dano" && cmd.crit ? { crit: true as const } : {}),
                ...(attack.kind ? { kind: attack.kind } : {}),
                ...(attack.form ? { form: attack.form } : {}),
                ...(attack.cast ? { cast: true as const } : {}),
              },
            }
          : {};
      const textFor = (all: boolean): string => label + save + (other && (all || seen) ? ` em ${other.name}` : "") + (cmd.inspired ? INSPIRED : "");
      const partial = !secret && ((other !== undefined && !seen) || !lit);
      const hint = other && attack?.part === "golpe" ? armorHint(state, other, roll) : attack?.save ? `CD ${attack.save.dc}` : undefined;
      const held = token && attack?.focus ? hold(token, attack.focus) : null;
      return done({ ...(held ? { tokens: held.tokens } : {}), ...(token && attack ? pin(token, attack, held === null) : {}), ...(cmd.inspired ? { sheets: uninspired(state.sheets, roller!.id) } : {}) }, [
        entry({
          kind: "rolagem",
          who,
          text: textFor(secret),
          roll: { ...roll, ...(cmd.advantage ? { advantage: cmd.advantage } : {}) },
          // Até "alguém rolou alguma coisa" diz que tem alguém ali.
          ...(secret ? { audience: "mestre" as const } : {}),
          ...(mySheet && !gm ? { color: mySheet.data.color } : {}),
          ...(token ? { tokenId: token.id } : {}),
          ...fxFor(secret),
          ...(partial ? { gm: { text: textFor(true), ...fxFor(true) } } : {}),
          ...(hint ? { hint } : {}),
          ...(attack?.save ? { save: attack.save } : {}),
        }),
        ...(held?.dropped ?? []),
      ]);
    }

    case "efeito": {
      const mine = !gm && mySheet ? Object.values(state.tokens).find((t) => t.charId === mySheet.id && t.mapId === state.activeMapId) : undefined;
      const token = gm && cmd.tokenId ? state.tokens[cmd.tokenId] : mine;
      const who = token?.name ?? (gm ? me.name : (mySheet?.data.name ?? me.name));
      const secret = token !== undefined && !publicly(state, token);
      const aimed = cmd.targetId ? state.tokens[cmd.targetId] : undefined;
      const target = token && aimed && aimed.mapId === token.mapId && (gm || tokenVisible(state, aimed)) ? aimed : undefined;
      const other = target && target.id !== token?.id ? target : undefined;
      const seen = other !== undefined && tokenVisible(state, other);
      const { area } = cmd;
      const map = token && state.maps[token.mapId];
      const lit = !area || !isCentered(area) || (map !== undefined && inside(map, Math.floor(area.x), Math.floor(area.y)) && map.revealed[cellOf(map, Math.floor(area.x), Math.floor(area.y))] === "1");
      const save = cmd.save ? `, resistência de ${ABILITY_NAME[cmd.save.ability]}` : "";
      const verb = cmd.verb ?? "usou";
      const fxFor = (all: boolean): Pick<LogEntry, "fx"> =>
        token
          ? {
              fx: {
                part: "efeito",
                strike: "magia",
                kind: cmd.kind,
                form: cmd.form,
                by: token.id,
                ...(target && (target.id === token.id || all || seen) ? { at: target.id } : {}),
                ...(area && (all || lit) ? { area } : {}),
              },
            }
          : {};
      const textFor = (all: boolean): string => `${verb} ${cmd.name}${save}${other && (all || seen) ? ` em ${other.name}` : ""}.`;
      const partial = !secret && ((other !== undefined && !seen) || !lit);
      const hint = cmd.save ? `CD ${cmd.save.dc}` : undefined;
      const held = token && cmd.focus ? hold(token, cmd.focus) : null;
      return done({ ...(held ? { tokens: held.tokens } : {}), ...(token ? pin(token, cmd, held === null) : {}) }, [
        entry({
          kind: "mesa",
          who,
          text: textFor(secret),
          ...(secret ? { audience: "mestre" as const } : {}),
          ...(mySheet && !gm ? { color: mySheet.data.color } : {}),
          ...(token ? { tokenId: token.id } : {}),
          ...fxFor(secret),
          ...(partial ? { gm: { text: textFor(true), ...fxFor(true) } } : {}),
          ...(hint ? { hint } : {}),
          ...(cmd.save ? { save: cmd.save } : {}),
        }),
        ...(held?.dropped ?? []),
      ]);
    }

    case "iniciativa.rolar":
    case "iniciativa.entrar": {
      const joining = cmd.t === "iniciativa.entrar" ? state.turn : null;
      if (cmd.t === "iniciativa.entrar" && !joining) return fail(NO_FIGHT);
      const log: LogEntry[] = [];
      const fresh: TurnEntry[] = [];
      for (const tokenId of new Set(cmd.tokenIds)) {
        const t = state.tokens[tokenId];
        if (!t || t.kind === "objeto" || t.mapId !== state.activeMapId || joining?.order.some((e) => e.tokenId === tokenId)) continue;
        const sheet = t.charId ? state.sheets[t.charId] : undefined;
        const mod = sheet ? derive(sheet.data).initiative : t.monster ? monsterOf(t.monster).dex : 0;
        const roll = rollFormula(withMod("1d20", mod), ctx.rng)!;
        fresh.push({ tokenId: t.id, init: roll.total });
        log.push(entry({ kind: "rolagem", who: t.name, text: "Iniciativa", roll, audience: publicly(state, t) ? "todos" : "mestre", tokenId: t.id, ...(sheet ? { color: sheet.data.color } : {}) }));
      }
      if (!fresh.length) return fail(joining ? "Já está todo mundo na ordem." : "Nenhuma criatura neste mapa para entrar na iniciativa.");
      // Empate: quem já estava na ordem joga antes de quem chegou.
      const order = [...(joining?.order ?? []), ...fresh].sort((a, b) => b.init - a.init);
      const now = joining?.order[joining.at];
      // Rolar tudo de novo recomeça da rodada 1; as áreas guardam o que já tinham gasto.
      const zones = joining ? state.zones : recount(state.zones, state.activeMapId, state.turn, null);
      return done({ zones, turn: { order, at: now ? order.indexOf(now) : 0, round: joining?.round ?? 1, ...(joining?.walk ? { walk: joining.walk } : {}) } }, log);
    }
    case "iniciativa.proximo": {
      const now = playing(state.turn);
      // Mestre e jogador passaram a mesma vez ao mesmo tempo, ou o combate acabou no meio: a pessoa já tem o que queria.
      if (cmd.from && cmd.from !== now) return done({});
      if (!state.turn || !now) return fail(NO_FIGHT);
      if (!gm && !owns(state.tokens[now])) return fail("Ainda não é a sua vez.");
      const { order } = state.turn;
      let { at, round } = state.turn;
      for (let i = 0; i < order.length; i++) {
        at = (at + 1) % order.length;
        if (at === 0) round++;
        if (plays(state, order[at]!)) break;
      }
      return done({ turn: { order, at, round } });
    }
    case "iniciativa.anterior": {
      if (!state.turn) return fail(NO_FIGHT);
      const { order } = state.turn;
      let { at, round } = state.turn;
      for (let i = 0; i < order.length; i++) {
        if (at === 0 && --round < 1) return fail("O combate começou nesta vez.");
        at = (at + order.length - 1) % order.length;
        if (plays(state, order[at]!)) break;
      }
      return done({ turn: { order, at, round } });
    }
    case "iniciativa.encerrar":
      if (!state.turn) return done({});
      return done({ turn: null, ...keep(`O combate terminou na rodada ${state.turn.round}.`, { kind: "combate", turn: state.turn }) });

    case "teste.pedir": {
      const { what, dc, secret, of } = cmd;
      const seats = new Map<string, TrialSeat>();
      const quick: string[] = [];
      for (const seat of cmd.ids) {
        const t = state.tokens[seat];
        const sheetId = state.sheets[seat] ? seat : t?.charId;
        if (sheetId) seats.set(sheetId, { id: sheetId });
        else if (t && t.kind !== "objeto" && what.kind === "resistencia" && !seats.has(t.id)) {
          const roll = rollFormula(withMod("1d20", tokenSave(t, what.ability)), ctx.rng)!;
          seats.set(t.id, { id: t.id, total: roll.total, ...(roll.crit ? { crit: roll.crit } : {}) });
          quick.push(`${t.name} ${roll.total}`);
        }
      }
      if (!seats.size) return fail("Escolha quem vai rolar.");
      const trial: Trial = { id: ctx.newId(), what, secret: secret ?? false, seats: [...seats.values()], ...(dc ? { dc } : {}), ...(of ? { of } : {}) };
      return done({ trial }, quick.length ? [entry({ kind: "mesa", who: trialName(what), text: `${quick.join(", ")}.`, audience: "mestre" })] : []);
    }
    case "teste.rolar": {
      const { trial } = state;
      const sheet = state.sheets[cmd.sheetId];
      const seat = trial?.seats.find((s) => s.id === cmd.sheetId);
      if (!sheet || (sheet.ownerId !== userId && !gm)) return fail("Essa ficha não é sua.");
      if (!trial || !seat) return fail("O mestre já recolheu esse teste.");
      if (seat.total !== undefined) return fail("Esse teste já foi rolado.");
      if (cmd.inspired && !sheet.inspired) return fail(NO_INSPIRATION);
      const roll = rollFormula(withMod("1d20", sheetMod(sheet, trial.what)), ctx.rng, cmd.advantage ?? "normal")!;
      const rolled: TrialSeat = { id: seat.id, total: roll.total, ...(roll.crit ? { crit: roll.crit } : {}) };
      const ok = passes(rolled, trial.dc);
      return done({ trial: { ...trial, seats: trial.seats.map((s) => (s === seat ? rolled : s)) }, ...(cmd.inspired ? { sheets: uninspired(state.sheets, sheet.id) } : {}) }, [
        entry({
          kind: "rolagem",
          who: sheet.data.name,
          text: trialName(trial.what) + (cmd.inspired ? INSPIRED : ""),
          roll: { ...roll, ...(cmd.advantage ? { advantage: cmd.advantage } : {}) },
          color: sheet.data.color,
          ...(trial.secret ? { audience: "mestre" as const } : {}),
          ...(ok === null ? {} : { hint: `CD ${trial.dc}: ${ok ? "passa" : "não passa"}` }),
        }),
      ]);
    }
    case "teste.encerrar":
      return done({ trial: null });

    case "mao": {
      const whose = cmd.userId ?? userId;
      if (whose !== userId && (!gm || cmd.up)) return fail("Só o mestre abaixa a mão dos outros.");
      const up = state.hands.includes(whose);
      if (up === cmd.up) return done({});
      return done({ hands: cmd.up ? [...state.hands, whose] : state.hands.filter((h) => h !== whose) });
    }

    case "relogio.criar": {
      if (state.clocks.length >= CLOCKS_MAX) return fail(`Limite de ${CLOCKS_MAX} relógios por mesa.`);
      return done({ clocks: [...state.clocks, { id: ctx.newId(), name: cmd.name, size: cmd.size, filled: 0, hidden: cmd.hidden ?? false }] });
    }
    case "relogio.editar": {
      const clock = state.clocks.find((c) => c.id === cmd.clockId);
      if (!clock) return fail("Relógio não encontrado.");
      const next: Clock = { ...clock, filled: Math.min(clock.size, cmd.filled ?? clock.filled), hidden: cmd.hidden ?? clock.hidden };
      const moved = next.filled !== clock.filled && !next.hidden;
      const text = next.filled === next.size ? "encheu!" : `${next.filled > clock.filled ? "avançou" : "voltou"}: ${next.filled} de ${next.size}.`;
      return done({ clocks: state.clocks.map((c) => (c === clock ? next : c)) }, moved ? [entry({ kind: "mesa", who: clock.name, text })] : []);
    }
    case "relogio.apagar": {
      const at = state.clocks.findIndex((c) => c.id === cmd.clockId);
      const clock = state.clocks[at];
      if (!clock) return done({});
      return done({ clocks: state.clocks.filter((c) => c !== clock), ...keep(`O relógio “${clock.name}” foi apagado.`, { kind: "relogio", at, clock }) });
    }

    case "area.por": {
      const map = state.maps[cmd.mapId];
      if (!map) return fail("Mapa não encontrado.");
      if (state.zones.filter((q) => q.mapId === map.id).length >= ZONES_MAX) return fail(`Limite de ${ZONES_MAX} áreas por mapa. Apague uma antes.`);
      const spot: Spot = { ...cmd.area, ...(cmd.from && !isCentered(cmd.area) ? { from: cmd.from } : {}) };
      return done({ zones: [...state.zones, { ...spot, ...shifted(map, spot, 0, 0), id: ctx.newId(), mapId: map.id, name: cmd.name, kind: cmd.kind, ...(cmd.hidden ? { hidden: true as const } : {}), ...timed(map.id, cmd.rounds) }] });
    }
    case "area.mover": {
      const zone = zoneOf(cmd.zoneId);
      const map = zone && state.maps[zone.mapId];
      if (!zone || !map) return fail(ZONE_GONE);
      if (zone.on) return fail("Essa área anda junto com a peça.");
      const at = isCentered(zone) ? zone : (zone.from ?? zone);
      const to = shifted(map, zone, Math.round(cmd.x - at.x), Math.round(cmd.y - at.y));
      return done({ zones: state.zones.map((q) => (q === zone ? { ...q, ...to } : q)) });
    }
    case "area.editar": {
      const zone = zoneOf(cmd.zoneId);
      if (!zone) return fail(ZONE_GONE);
      if (cmd.hidden !== undefined && !gm) return fail("Só o mestre pode fazer isso.");
      const { hidden, rounds: left, since: from, focus: held, ...rest } = zone;
      const clock = cmd.free || cmd.rounds === null ? {} : cmd.rounds !== undefined ? timed(zone.mapId, cmd.rounds) : { ...(left !== undefined ? { rounds: left } : {}), ...(from ? { since: from } : {}) };
      const next: Zone = { ...rest, ...(cmd.name ? { name: cmd.name } : {}), ...((cmd.hidden ?? hidden) ? { hidden: true as const } : {}), ...(held && !cmd.free ? { focus: held } : {}), ...clock };
      return done({ zones: state.zones.map((q) => (q === zone ? next : q)) });
    }
    case "area.tirar": {
      const out = state.zones.filter((q) => cmd.zoneIds.includes(q.id) && zoneOf(q.id));
      if (!out.length) return done({});
      const zones = state.zones.filter((q) => !out.includes(q));
      const what = out.length === 1 ? `${out[0]!.name} saiu do mapa.` : `${out.length} áreas saíram do mapa.`;
      // Quem joga apaga a própria magia; o papel de devolver é do mestre, para o que ele mesmo tirou.
      return done({ zones, ...(gm ? keep(what, { kind: "areas", zones: recount(out, state.activeMapId, state.turn, null) }) : {}) });
    }

    case "resumo.salvar":
      if (!state.recap) return fail("O resumo aparece quando a sessão termina.");
      return done({ recap: { ...state.recap, text: cmd.text } });

    case "folha.salvar": {
      const was = cmd.paperId ? state.papers[cmd.paperId] : undefined;
      if (cmd.paperId && !was) return fail("Essa folha já não existe.");
      if (!was && Object.keys(state.papers).length >= PAPERS_MAX) return fail(`Limite de ${PAPERS_MAX} folhas por mesa. Apague uma que já serviu.`);
      const paper: Handout = { id: was?.id ?? ctx.newId(), at: was?.at ?? ctx.now, ...cmd.draft, ...(was?.shown ? { shown: was.shown } : {}) };
      return done({ papers: { ...state.papers, [paper.id]: paper } });
    }
    case "folha.mostrar": {
      const was = state.papers[cmd.paperId];
      if (!was) return fail("Essa folha já não existe.");
      const { shown, ...rest } = was;
      if (!cmd.on) return shown ? done({ papers: { ...state.papers, [was.id]: rest }, ...offStage(was.id) }) : done({});
      return done({ papers: { ...state.papers, [was.id]: { ...rest, shown: ctx.now } } }, [entry({ kind: "folha", who: me.name, text: `mostrou “${was.title}”.`, paper: was.id })]);
    }
    case "folha.apagar": {
      const was = state.papers[cmd.paperId];
      if (!was) return done({});
      const { [was.id]: _, ...papers } = state.papers;
      return done({ papers, ...offStage(was.id), ...keep(`“${was.title}” foi apagada.`, { kind: "folha", paper: was }) });
    }
    case "tela.por": {
      const { cover = !!state.stage.cover, flat = !!state.stage.flat, paperId = state.stage.paper } = cmd;
      if (cmd.paperId && !state.papers[cmd.paperId]?.shown) return fail("Mostre a folha na mesa antes.");
      return done({ stage: { ...(cover ? { cover } : {}), ...(flat ? { flat } : {}), ...(paperId ? { paper: paperId } : {}) } });
    }
    case "narrar":
      return done({}, [entry({ kind: "narracao", who: me.name, text: cmd.text })]);
    case "bilhete": {
      const to = state.members[cmd.to];
      if (!to || to.userId === userId) return fail("Essa pessoa não está na mesa.");
      if (!gm && to.role !== "mestre") return fail("Bilhete de jogador vai só para o mestre.");
      return done({}, [entry({ kind: "bilhete", who: me.name, text: cmd.text, audience: "bilhete", note: { from: userId, to: to.userId, name: to.name } })]);
    }
  }
}

/** A ficha com outra mochila. Vazia, o campo some: ficha antiga e ficha sem nada ficam iguais. */
function packed(sheets: RoomState["sheets"], sheetId: string, items: Item[], gold?: number): RoomState["sheets"] {
  const sheet = sheets[sheetId]!;
  const { items: _, ...data } = sheet.data;
  return { ...sheets, [sheetId]: { ...sheet, data: { ...data, ...(items.length ? { items } : {}), ...(gold !== undefined ? { gold } : {}) } } };
}

/* ---------- vida ---------- */

type Bodies = Pick<RoomState, "tokens" | "sheets">;
type NewEntry = (e: Pick<LogEntry, "kind" | "who" | "text"> & Partial<LogEntry>) => LogEntry;
const sameKey = (a: LifeKey, b: LifeKey): boolean => ("sheetId" in a ? "sheetId" in b && a.sheetId === b.sheetId : "tokenId" in b && a.tokenId === b.tokenId);
const keyOf = (t: Token): LifeKey | null => (t.kind === "objeto" ? null : t.charId ? { sheetId: t.charId } : { tokenId: t.id });
const tokenOf = (state: RoomState, sheet: Sheet): Token | undefined => Object.values(state.tokens).find((t) => t.charId === sheet.id);

/** A contagem de quem está a 0 PV; `null` para quem está de pé. Mesa antiga não tem o campo: começa do zero. */
export const deathOf = (s: Sheet): Death | null => (s.data.hp > 0 ? null : (s.death ?? { ok: 0, fail: 0 }));

function lifeOf(all: Bodies, key: LifeKey): { now: Vitals; max: number; mortal: boolean } | null {
  if ("sheetId" in key) {
    const sheet = all.sheets[key.sheetId];
    return sheet ? { now: { hp: sheet.data.hp, temp: sheet.data.tempHp, death: deathOf(sheet) }, max: derive(sheet.data).maxHp, mortal: true } : null;
  }
  const t = all.tokens[key.tokenId];
  return t ? { now: { hp: t.hp ?? 0, temp: 0, death: null }, max: t.maxHp ?? 0, mortal: false } : null;
}
function withLife(all: Bodies, key: LifeKey, v: Vitals): Bodies {
  if ("tokenId" in key) return { sheets: all.sheets, tokens: { ...all.tokens, [key.tokenId]: { ...all.tokens[key.tokenId]!, hp: v.hp } } };
  const { death: _, ...sheet } = all.sheets[key.sheetId]!;
  return { tokens: all.tokens, sheets: { ...all.sheets, [sheet.id]: { ...sheet, data: { ...sheet.data, hp: v.hp, tempHp: v.temp }, ...(v.death ? { death: v.death } : {}) } } };
}
/** Soma ao que já foi gasto. Sem nada gasto, o campo sai da ficha. */
function withSpent(all: Bodies, sheetId: string, by: Spent): Bodies {
  const { spent: old, ...sheet } = all.sheets[sheetId]!;
  const spent = spend(sheet.data, old, by);
  return { tokens: all.tokens, sheets: { ...all.sheets, [sheetId]: { ...sheet, ...(Object.keys(spent).length ? { spent } : {}) } } };
}

function hpText(delta: number, before: Vitals, after: Vitals): string {
  if (delta >= 0) return `recuperou ${delta} PV${before.hp === 0 && after.hp > 0 ? " e levantou" : ""}.`;
  const text = `levou ${-delta} de dano`;
  if (after.death?.fail === 3 && before.death?.fail !== 3) return `${text} e morreu.`;
  if (before.hp > 0) return after.hp === 0 ? `${text} e caiu.` : `${text}.`;
  return after.death && after.death.fail !== before.death?.fail ? `${text} no chão: falha ${after.death.fail} de 3 contra a morte.` : `${text}.`;
}
const fate = (entry: NewEntry, on: Pick<LogEntry, "who"> & Partial<LogEntry>, d: Death): LogEntry => entry({ ...on, kind: "mesa", text: deathState(d) === "morto" ? "morreu." : "se estabilizou." });

/** O site só conta ao mestre: cobertura, magia Escudo e item mágico ele não conhece. */
function armorHint(state: RoomState, t: Token, roll: RollResult): string | undefined {
  const sheet = t.charId ? state.sheets[t.charId] : undefined;
  const ac = sheet ? derive(sheet.data).ac : acOf(t);
  if (ac === undefined) return undefined;
  const hits = roll.crit === "acerto" || (roll.crit !== "falha" && roll.total >= ac);
  return `CA ${ac}: ${hits ? "acerta" : "erra"}`;
}

function dropFromTurn(turn: Turn | null, gone: Set<string>): Turn | null {
  if (!turn || !turn.order.some((e) => gone.has(e.tokenId))) return turn;
  const order = turn.order.filter((e) => !gone.has(e.tokenId));
  if (!order.length) return null;
  const before = turn.order.slice(0, turn.at).filter((e) => !gone.has(e.tokenId)).length;
  // Saiu quem estava jogando: os passos eram dele, não de quem joga agora.
  const { walk, ...rest } = turn;
  return { ...rest, order, at: before % order.length, ...(walk && !gone.has(playing(turn)!) ? { walk } : {}) };
}
/** As auras de quem saiu saem junto. `lost`: paradas na contagem, para poderem voltar. */
function dropAuras(state: RoomState, gone: Set<string>): { zones: Zone[]; lost: Zone[] } {
  const lost = state.zones.filter((q) => q.on && gone.has(q.on));
  return { zones: lost.length ? state.zones.filter((q) => !lost.includes(q)) : state.zones, lost: recount(lost, state.activeMapId, state.turn, null) };
}

/* ---------- devolver ---------- */

/** Uma união perde os casos dentro de `Omit`; assim cada um continua com os campos dele. */
type GoneThing = Gone extends infer G ? (G extends Gone ? Omit<G, "id" | "what"> : never) : never;
const putAt = <T>(list: T[], at: number, one: T): T[] => [...list.slice(0, at), one, ...list.slice(at)];

/** Só fica na ordem quem ainda está no mapa da mesa. */
function fightWith(state: RoomState, tokens: Record<string, Token>, turn: Turn | null): Turn | null {
  return dropFromTurn(turn, new Set(turn?.order.flatMap((e) => (tokens[e.tokenId]?.mapId === state.activeMapId ? [] : e.tokenId))));
}

/** O que muda no estado, ou por que não dá mais. */
function giveBack(state: RoomState, was: Gone): Partial<RoomState> | string {
  if (was.kind === "combate") {
    if (state.turn) return "Já tem outro combate andando.";
    const turn = fightWith(state, state.tokens, was.turn);
    return turn ? { turn } : "Quem estava nesse combate já não está no mapa.";
  }
  if (was.kind === "relogio") return state.clocks.length >= CLOCKS_MAX ? `Limite de ${CLOCKS_MAX} relógios por mesa.` : { clocks: putAt(state.clocks, was.at, was.clock) };
  if (was.kind === "sala") {
    const map = state.maps[was.mapId];
    // A sala guarda a posição dos quadrados na folha: noutro tamanho, ela cairia no lugar errado.
    if (!map || map.w !== was.w || map.h !== was.h) return "O mapa dessa sala mudou. Marque de novo.";
    return { maps: { ...state.maps, [map.id]: { ...map, rooms: putAt(map.rooms, was.at, was.room) } } };
  }
  if (was.kind === "folha") return Object.keys(state.papers).length >= PAPERS_MAX ? `Limite de ${PAPERS_MAX} folhas por mesa.` : { papers: { ...state.papers, [was.paper.id]: was.paper } };
  if (was.kind === "areas") {
    const zones = zonesBack(state, state.tokens, state.turn, was.zones);
    return zones === state.zones ? "O mapa dessa área já não existe." : { zones };
  }
  const back = was.tokens.flatMap((t): Token[] => {
    const map = state.maps[t.mapId];
    const sheet = t.charId ? state.sheets[t.charId] : undefined;
    // Personagem está num lugar só: se já foi posto de novo, vale o de agora.
    if (!map || (t.charId && (!sheet || tokenOf(state, sheet)))) return [];
    return [{ ...t, x: Math.min(t.x, map.w - 1), y: Math.min(t.y, map.h - 1), ...(sheet ? { name: sheet.data.name } : {}) }];
  });
  if (!back.length) return "Não dá mais para devolver: o mapa ou a ficha mudou.";
  const tokens = { ...state.tokens, ...Object.fromEntries(back.map((t) => [t.id, t])) };
  if (back.some((t) => Object.values(tokens).filter((q) => q.mapId === t.mapId).length > TOKENS_MAX)) return TOKENS_FULL;
  // Nada andou desde então: o combate volta como estava, com a vez de quem saiu.
  if (JSON.stringify(state.turn) === JSON.stringify(was.after)) {
    const turn = fightWith(state, tokens, was.before);
    return { tokens, turn, zones: zonesBack(state, tokens, turn, was.zones) };
  }
  const { turn } = state;
  const zones = zonesBack(state, tokens, turn, was.zones);
  if (!turn || !was.after) return { tokens, zones };
  const late = was.before!.order.filter((e) => tokens[e.tokenId] && !turn.order.some((q) => q.tokenId === e.tokenId));
  const order = [...turn.order, ...late].sort((a, b) => b.init - a.init);
  return { tokens, zones, turn: { ...turn, order, at: order.indexOf(turn.order[turn.at]!) } };
}
/** As áreas que ainda têm onde ficar, contando a partir de agora o que faltava. */
function zonesBack(state: RoomState, tokens: Record<string, Token>, turn: Turn | null, was: Zone[] = []): Zone[] {
  const back = was.flatMap((q): Zone[] => {
    const host = q.on ? tokens[q.on] : undefined;
    const map = state.maps[host?.mapId ?? q.mapId];
    return !map || (q.on && !host) ? [] : [{ ...q, mapId: map.id, ...shifted(map, q, 0, 0) }];
  });
  return back.length ? [...state.zones, ...recount(back, state.activeMapId, null, turn)] : state.zones;
}

/** A peça da vez. */
const playing = (turn: Turn | null): string | null => turn?.order[turn.at]?.tokenId ?? null;
/** Monstro caído não joga. Personagem a 0 PV, sim: é na vez dele que rola contra a morte. */
const plays = (state: RoomState, e: TurnEntry): boolean => {
  const t = state.tokens[e.tokenId];
  return t !== undefined && (t.charId !== undefined || t.hp !== 0);
};

/** Quanto a peça andou, conferindo passo a passo. Caminho que não fecha não conta: fica a linha reta. */
function pacesOf(map: GameMap, t: Token, to: { x: number; y: number; via?: number[] | undefined }): number {
  let [x, y] = [t.x, t.y];
  for (const c of to.via ?? []) {
    const [nx, ny] = xyOf(map, c);
    if (!inside(map, nx, ny) || Math.max(Math.abs(nx - x), Math.abs(ny - y)) !== 1) return metersBetween(t.x, t.y, to.x, to.y);
    [x, y] = [nx, ny];
  }
  return x === to.x && y === to.y ? to.via!.length * METERS_PER_TILE : metersBetween(t.x, t.y, to.x, to.y);
}

/* ---------- membros (só o servidor chama) ---------- */

export function addMember(state: RoomState, userId: string, name: string): RoomState {
  if (state.members[userId]) return state;
  return { ...state, members: { ...state.members, [userId]: { userId, name, role: "jogador" } } };
}
export function removeMember(state: RoomState, userId: string): RoomState {
  if (!state.members[userId] || state.members[userId].role === "mestre") return state;
  return { ...state, members: without(state.members, [userId]), hands: state.hands.filter((h) => h !== userId) };
}

export const propLooks = new Set<string>(PROP_IDS);
export const isProp = (look: string): look is PropId => propLooks.has(look);
export const isNpc = (look: string): look is NpcId => (NPC_IDS as string[]).includes(look);
