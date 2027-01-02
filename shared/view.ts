/**
 * O que cada pessoa recebe. A visão é montada campo a campo, nunca copiada do
 * estado: campo novo no estado só chega ao jogador se alguém escrever aqui.
 *
 * Vazamento aceito de propósito: o tamanho da folha do mapa. Numa mesa física
 * o papel também está à vista; o que está desenhado nele, não.
 */
import { centerOf, isCentered } from "./aim";
import { derive, summaryOf, type Character, type CharacterSummary } from "./character";
import { focusOf, type FocusDue } from "./focus";
import type { Death } from "./life";
import { isLamp, isLit, shadeFor, withSecretDoors, type Shade } from "./light";
import { FOG, cellOf, inside, type GameMap, type Room } from "./map";
import type { Draft } from "./papers";
import type { Recap } from "./recap";
import type { Spent } from "./rest";
import { deathOf, disguised, isProp, tokenSeenBy, tokenVisible, type Clock, type LogEntry, type Member, type RoomState, type Stage, type Session, type Token } from "./room";
import { exitOf } from "./stairs";
import { isDoor, isStair, type ConditionId, type MonsterAttack, type MonsterId, type Size } from "./srd";
import { passes, trialName, type TrialWhat } from "./trial";
import { skyOf, type Bed, type Weather } from "./weather";
import { zoneEnd, zoneLeft, type Spot, type Zone, type ZoneEnd } from "./zones";

export type TokenView = {
  id: string;
  x: number;
  y: number;
  size: Size;
  kind: Token["kind"];
  look: string;
  name: string;
  conditions: ConditionId[];
  down: boolean;
  /** Só em personagens: o bastante para desenhar o boneco. */
  doll?: CharacterSummary;
  charId?: string;
  mine?: boolean;
  /** Personagem a 0 PV. Os testes são rolados à vista da mesa, então a contagem também é. */
  death?: Death;
  /** Porta aberta. */
  open?: true;
  /** Criatura com tocha na mão, ou lampião apagado. */
  lit?: boolean;
  /** A magia que ela segura; de monstro, só o mestre sabe. `due`: os testes que o dano cobrou, para quem rola. */
  focus?: { spell: string; due?: FocusDue[] };
  /** Só o mestre recebe. */
  hidden?: boolean;
  unseen?: boolean;
  monster?: MonsterId;
  hp?: number;
  maxHp?: number;
  /** O que o mestre mudou nesta criatura: só ele recebe. */
  ac?: number;
  attacks?: MonsterAttack[];
};
export type MapView = { id: string; name: string; w: number; h: number; terrain: string; height: string; revealed: string; rooms: Room[]; /** Só o mestre: onde ele pintou escuro. */ dark?: string; /** O que cai, e em que quadrados. */ air?: { weather: Weather; sky: string }; sounds?: Bed[] };
export type SheetView = { id: string; ownerId: string; owner: string; death?: Death; /** Tem Inspiração guardada. */ inspired?: true } & ({ full: true; data: Character; /** O que já foi gasto; sem o campo, nada. */ spent?: Spent } | { full: false; data: CharacterSummary });
export type TurnView = {
  round: number;
  order: { tokenId: string; init: number }[];
  /** null = é a vez de alguém que você não vê. */
  current: string | null;
  /** Os passos de quem joga agora: só para quem move a peça. */
  walk?: { x: number; y: number; meters: number };
};

/** Quem joga recebe só as que foram mostradas. `shown`: quando. */
export type PaperView = Draft & { id: string; shown?: number };

/** Cada tela calcula os quadrados com o mapa que tem: o que está na névoa não se pinta. */
export type ZoneView = Spot & {
  id: string;
  name: string;
  kind: Zone["kind"];
  /** Anda com esta peça. */
  on?: string;
  /** Quem joga e lançou: também move e apaga. */
  mine?: true;
  /** Rodadas que faltam. Do que não é de um personagem, só o mestre sabe. */
  left?: number;
  /** Já devia ter saído: para quem pode apagar. */
  end?: ZoneEnd;
  /** Só para quem lançou e o mestre: a magia de concentração que a mantém. */
  focus?: string;
  /** Só o mestre recebe. */
  hidden?: true;
};

/** Uma escada de qualquer mapa da mesa, para ligar. `to`: a outra ponta. */
export type StairView = { id: string; mapId: string; name: string; room: string; to?: string };

/** O mestre recebe todos; quem joga, só o que falta rolar com as próprias fichas. */
export type TrialView = { id: string; what: TrialWhat; name: string; secret: boolean; dc?: number; of?: string; seats: { id: string; name: string; total?: number; crit?: "acerto" | "falha"; ok?: boolean }[] };

export type View = {
  you: { userId: string; role: Member["role"]; name: string };
  table: { id: string; name: string; campaign: string; openSheets: boolean; locked: boolean; members: Member[] };
  session: Pick<Session, "number" | "startedAt" | "endedAt"> | null;
  /** Lista de mapas: só o mestre sabe quais existem. */
  maps: { id: string; name: string; active: boolean }[];
  /** Só o mestre: aonde cada escada leva. */
  stairs: StairView[];
  map: MapView | null;
  tokens: TokenView[];
  sheets: SheetView[];
  turn: TurnView | null;
  /** Linhas do diário que esta pessoa ainda pode desfazer. */
  undo: string[];
  /** Quanto cada quadrado está escuro para esta pessoa. null = mapa claro. */
  shade: Shade | null;
  trial: TrialView | null;
  /** Quem quer falar, na ordem. */
  hands: string[];
  clocks: Clock[];
  /** Só o mestre: o resumo que abre a próxima sessão. */
  recap: Recap | null;
  /** Só o mestre: o que ele tirou da mesa e ainda pode devolver. */
  gone: { id: string; what: string }[];
  /** As áreas que ficam neste mapa. */
  zones: ZoneView[];
  /** As folhas avulsas, na ordem em que foram escritas. */
  papers: PaperView[];
  /** O que o mestre mandou para a tela da mesa. Só ele e a própria tela recebem. */
  stage: Stage | null;
};

export type ViewOptions = {
  /** O mestre segura V para ver a mesa como um jogador vê. */
  asPlayer?: boolean;
  /** Mapa que o mestre está editando, sem abrir para a mesa. */
  mapId?: string;
  /** A TV no meio da mesa. Vê o que o grupo vê, de quem quer que seja a conta aberta nela. */
  stage?: boolean;
};

/** Vê como mestre agora: nem espiando como jogador, nem na tela da mesa. */
export const asMaster = (role: Member["role"], opts: ViewOptions): boolean => role === "mestre" && !opts.asPlayer && !opts.stage;
/** De quem são os bilhetes que podem aparecer. Numa tela que outros olham, de ninguém. */
export const readerOf = (userId: string, opts: ViewOptions): string | null => (opts.asPlayer || opts.stage ? null : userId);

const airOf = (map: GameMap, seen?: string): Pick<MapView, "air" | "sounds"> => {
  const sky = map.weather && skyOf(map);
  return { ...(map.weather && sky ? { air: { weather: map.weather, sky: seen ? mask(sky, seen, "0") : sky } } : {}), ...(map.sounds ? { sounds: map.sounds } : {}) };
};

const stairsIn = (state: RoomState): StairView[] =>
  Object.values(state.tokens).flatMap((t): StairView[] => {
    const map = state.maps[t.mapId];
    if (!map || t.kind !== "objeto" || !isStair(t.look)) return [];
    const exit = exitOf(state.tokens, t);
    const cell = cellOf(map, t.x, t.y);
    return [{ id: t.id, mapId: map.id, name: t.name, room: map.rooms.find((r) => r.cells.includes(cell))?.name ?? "", ...(exit ? { to: exit.id } : {}) }];
  });

export function viewFor(state: RoomState, viewerId: string, opts: ViewOptions = {}): View | null {
  const me = state.members[viewerId];
  if (!me) return null;
  const gm = asMaster(me.role, opts);
  /** Vê pelos olhos do grupo todo, e não pelos de um personagem. */
  const party = me.role === "mestre" || opts.stage === true;
  // A tela da mesa não é de ninguém: a ficha e a vida de quem entrou nela não aparecem por isso.
  const userId = opts.stage ? "" : viewerId;
  const mapId = gm && opts.mapId && state.maps[opts.mapId] ? opts.mapId : state.activeMapId;
  const map = mapId ? state.maps[mapId] : undefined;
  const walled = map && (gm ? map : withSecretDoors(map, Object.values(state.tokens)));

  const tokens: TokenView[] = [];
  for (const t of Object.values(state.tokens)) {
    if (t.mapId !== mapId) continue;
    // O mestre pensa no grupo; cada jogador só recebe o que os próprios olhos alcançam.
    const seen = party ? tokenVisible(state, t) : tokenSeenBy(state, t, userId);
    if (!gm && !seen) continue;
    const sheet = t.charId ? state.sheets[t.charId] : undefined;
    const view: TokenView = {
      id: t.id,
      x: t.x,
      y: t.y,
      size: t.size,
      // Para o jogador, um mímico com cara de baú é um baú.
      kind: gm || t.kind === "personagem" ? t.kind : isProp(t.look) ? "objeto" : t.kind,
      look: t.look,
      name: t.name,
      // Baú não fica envenenado nem cai: o falso não pode mostrar que fica.
      conditions: !gm && disguised(t) ? [] : [...t.conditions],
      down: (gm || !disguised(t)) && (sheet ? sheet.data.hp === 0 : t.hp === 0),
    };
    // Mímico com cara de porta nunca abre: o campo só existe na porta de verdade.
    if (t.open && t.kind === "objeto" && isDoor(t.look)) view.open = true;
    if (isLamp(t.look) ? !isLit(t) : isLit(t) && (gm || !disguised(t))) view.lit = isLit(t);
    if (sheet) {
      const death = deathOf(sheet);
      if (death) view.death = death;
      view.doll = summaryOf(sheet.data);
      view.charId = sheet.id;
      view.mine = sheet.ownerId === userId;
      if (gm || view.mine || state.table.openSheets) {
        view.hp = sheet.data.hp;
        view.maxHp = derive(sheet.data).maxHp;
      }
    }
    const focus = focusOf(t);
    const due = focus?.due.length && (gm || view.mine) ? { due: focus.due } : null;
    if (focus && (gm || sheet) && (focus.spell || due)) view.focus = { spell: focus.spell, ...due };
    if (gm) {
      view.hidden = t.hidden;
      view.unseen = !seen;
      if (t.monster) view.monster = t.monster;
      if (t.hp !== undefined) view.hp = t.hp;
      if (t.maxHp !== undefined) view.maxHp = t.maxHp;
      if (t.ac !== undefined) view.ac = t.ac;
      if (t.attacks) view.attacks = t.attacks;
    }
    tokens.push(view);
  }

  const sheets = Object.values(state.sheets).map((s): SheetView => {
    const death = deathOf(s);
    const head = { id: s.id, ownerId: s.ownerId, owner: state.members[s.ownerId]?.name ?? "fora da mesa", ...(death ? { death } : {}), ...(s.inspired ? { inspired: s.inspired } : {}) };
    return gm || s.ownerId === userId || state.table.openSheets ? { ...head, full: true, data: s.data, ...(s.spent ? { spent: s.spent } : {}) } : { ...head, full: false, data: summaryOf(s.data) };
  });

  let turn: TurnView | null = null;
  if (state.turn && mapId === state.activeMapId) {
    const canSee = (tokenId: string) => {
      const t = state.tokens[tokenId];
      return gm || (t !== undefined && (party ? tokenVisible(state, t) : tokenSeenBy(state, t, userId)) && !disguised(t));
    };
    const current = state.turn.order[state.turn.at]!.tokenId;
    const { walk } = state.turn;
    const mine = tokens.some((t) => t.id === current && t.mine);
    turn = {
      round: state.turn.round,
      order: state.turn.order.filter((e) => canSee(e.tokenId)).map((e) => ({ tokenId: e.tokenId, init: e.init })),
      current: canSee(current) ? current : null,
      ...(walk && (gm || mine) ? { walk: { x: walk.x, y: walk.y, meters: walk.meters } } : {}),
    };
  }

  return {
    you: { userId, role: opts.stage ? "jogador" : me.role, name: me.name },
    table: {
      id: state.table.id,
      name: state.table.name,
      campaign: state.table.campaign,
      openSheets: state.table.openSheets,
      locked: state.table.locked,
      members: Object.values(state.members).map((m) => ({ userId: m.userId, name: m.name, role: m.role })),
    },
    session: state.session ? { number: state.session.number, startedAt: state.session.startedAt, endedAt: state.session.endedAt } : null,
    maps: gm ? Object.values(state.maps).map((m) => ({ id: m.id, name: m.name, active: m.id === state.activeMapId })) : [],
    stairs: gm ? stairsIn(state) : [],
    map: map && walled
      ? gm
        ? { id: map.id, name: map.name, w: map.w, h: map.h, terrain: map.terrain, height: map.height, revealed: map.revealed, rooms: map.rooms, ...(map.dark ? { dark: map.dark } : {}), ...airOf(map) }
        : {
            id: map.id,
            // O nome do mapa pode entregar a surpresa ("Covil do dragão").
            name: "",
            w: map.w,
            h: map.h,
            terrain: mask(walled.terrain, map.revealed, FOG),
            height: mask(walled.height, map.revealed, "0"),
            revealed: map.revealed,
            rooms: [],
            // Debaixo da névoa nem a neve aparece: ela diria o que é céu aberto.
            ...airOf(walled, map.revealed),
          }
      : null,
    tokens,
    sheets,
    turn,
    undo: opts.asPlayer || opts.stage ? [] : state.recent.filter((c) => gm || c.by === userId).map((c) => c.id),
    shade: map ? shadeFor(state, map.id, gm ? "mestre" : party ? "grupo" : { userId }) : null,
    trial: trialFor(state, gm, userId),
    hands: [...state.hands],
    clocks: state.clocks.filter((c) => gm || !c.hidden).map((c) => ({ id: c.id, name: c.name, size: c.size, filled: c.filled, hidden: c.hidden })),
    recap: gm && state.recap ? { session: state.recap.session, text: state.recap.text } : null,
    gone: gm ? state.gone.map((g) => ({ id: g.id, what: g.what })) : [],
    zones: state.zones.flatMap((z) => (z.mapId === mapId ? (zoneFor(state, z, gm, userId, tokens) ?? []) : [])),
    papers: Object.values(state.papers)
      .filter((p) => gm || p.shown !== undefined)
      .sort((a, b) => a.at - b.at || a.title.localeCompare(b.title, "pt-BR"))
      .map((p) => ({ id: p.id, title: p.title, text: p.text, look: p.look, ...(p.art ? { art: p.art } : {}), ...(p.shown ? { shown: p.shown } : {}) })),
    stage: gm || opts.stage ? { ...(state.stage.cover ? { cover: true } : {}), ...(state.stage.flat ? { flat: true } : {}), ...(state.stage.paper ? { paper: state.stage.paper } : {}) } : null,
  };
}

/**
 * Quem joga vê a área que um personagem lançou, a que anda com uma peça à vista e a que nasce em
 * lugar revelado. A que está na névoa diria que ali tem algo.
 */
function zoneFor(state: RoomState, z: Zone, gm: boolean, userId: string, seen: TokenView[]): ZoneView | null {
  const caster = z.caster ? state.tokens[z.caster] : undefined;
  const sheet = caster?.charId ? state.sheets[caster.charId] : undefined;
  const mine = sheet?.ownerId === userId;
  if (!gm) {
    const map = state.maps[z.mapId]!;
    const at = !isCentered(z) && z.from ? centerOf(z.from) : z;
    const [x, y] = [Math.min(map.w - 1, Math.floor(at.x)), Math.min(map.h - 1, Math.floor(at.y))];
    if (z.hidden || (z.on ? !seen.some((t) => t.id === z.on && t.kind !== "objeto") : !sheet && map.revealed[cellOf(map, x, y)] !== "1")) return null;
  }
  const left = gm || sheet ? zoneLeft(z, z.mapId === state.activeMapId ? state.turn : null) : null;
  const end = gm || mine ? zoneEnd(state, z) : null;
  return {
    id: z.id,
    name: z.name,
    kind: z.kind,
    shape: z.shape,
    size: z.size,
    x: z.x,
    y: z.y,
    ...(z.from ? { from: { x: z.from.x, y: z.from.y, size: z.from.size } } : {}),
    ...(z.on ? { on: z.on } : {}),
    ...(mine ? { mine: true } : {}),
    ...(left !== null ? { left } : {}),
    ...(end ? { end } : {}),
    ...(z.focus && (gm || mine) ? { focus: z.focus } : {}),
    ...(gm && z.hidden ? { hidden: true } : {}),
  };
}

function trialFor(state: RoomState, gm: boolean, userId: string): TrialView | null {
  const { trial } = state;
  if (!trial) return null;
  const head = { id: trial.id, what: trial.what, name: trialName(trial.what), secret: trial.secret };
  if (!gm) {
    const mine = trial.seats.filter((s) => s.total === undefined && state.sheets[s.id]?.ownerId === userId);
    return mine.length ? { ...head, seats: mine.map((s) => ({ id: s.id, name: state.sheets[s.id]!.data.name })) } : null;
  }
  const seats = trial.seats.flatMap((s): TrialView["seats"] => {
    const name = state.sheets[s.id]?.data.name ?? state.tokens[s.id]?.name;
    const ok = passes(s, trial.dc);
    return name ? [{ id: s.id, name, ...(s.total === undefined ? {} : { total: s.total }), ...(s.crit ? { crit: s.crit } : {}), ...(ok === null ? {} : { ok }) }] : [];
  });
  return { ...head, ...(trial.dc ? { dc: trial.dc } : {}), ...(trial.of ? { of: trial.of } : {}), seats };
}

function mask(layer: string, revealed: string, cover: string): string {
  let out = "";
  for (let i = 0; i < layer.length; i++) out += revealed[i] === "1" ? layer[i] : cover;
  return out;
}

export type LogView = Omit<LogEntry, "gm" | "audience"> & { secret?: boolean };

/**
 * Campo a campo, como a visão: o que for novo no diário só chega ao jogador se for escrito aqui.
 * `userId` só abre bilhete. Quem espia como jogador passa `null`: bilhete dos outros não se mostra na tela.
 */
export function logFor(entry: LogEntry, gm: boolean, userId: string | null = null): LogView | null {
  const { note } = entry;
  const party = note !== undefined && userId !== null && (note.from === userId || note.to === userId);
  if (entry.audience !== "todos" && !(entry.audience === "mestre" && gm) && !(entry.audience === "bilhete" && party)) return null;
  const { id, at, session, kind, who, text, roll, color, tokenId, delta, fx, undid, paper } = entry;
  const open: LogView = { id, at, session, kind, who, text, ...(roll ? { roll } : {}), ...(color ? { color } : {}), ...(tokenId ? { tokenId } : {}), ...(delta ? { delta } : {}), ...(fx ? { fx } : {}), ...(undid ? { undid } : {}), ...(note && party ? { note } : {}), ...(paper ? { paper } : {}) };
  if (!gm) return open;
  const { gm: own, hint, save, of } = entry;
  return { ...open, ...(own ?? {}), ...(hint ? { hint } : {}), ...(save ? { save } : {}), ...(of ? { of } : {}), ...(entry.audience === "mestre" || own ? { secret: true } : {}) };
}

/* ---------- "olha aqui" ---------- */

/** Um sinal no mapa: aparece, some e não fica gravado em lugar nenhum. */
export type Signal = { x: number; y: number; who: string; color: string | null };

export function signalFor(state: RoomState, at: { x: number; y: number }, from: { userId: string; opts: ViewOptions }, to: { userId: string; opts: ViewOptions }): Signal | null {
  const [me, you] = [state.members[from.userId], state.members[to.userId]];
  if (!me || !you) return null;
  const [mine, yours] = [asMaster(me.role, from.opts), asMaster(you.role, to.opts)];
  const mapOf = (gm: boolean, opts: ViewOptions) => (gm && opts.mapId && state.maps[opts.mapId] ? opts.mapId : state.activeMapId);
  const mapId = mapOf(mine, from.opts);
  const map = mapId ? state.maps[mapId] : undefined;
  if (!map || mapOf(yours, to.opts) !== mapId || !inside(map, at.x, at.y)) return null;
  // O mestre apontando para a névoa diria que ali tem algo. Quem joga não sabe o que há lá, então pode.
  if (mine && !yours && map.revealed[cellOf(map, at.x, at.y)] !== "1") return null;
  const hero = me.role === "jogador" ? Object.values(state.sheets).find((s) => s.ownerId === me.userId)?.data : undefined;
  return { x: at.x, y: at.y, who: hero?.name ?? me.name, color: hero?.color ?? null };
}

/* ---------- figurinhas ---------- */

/** Uma reação: gruda no papel da pessoa, some e não vai para o diário. */
export const STICKERS = { risada: "Rindo", joia: "Boa!", coracao: "Amei", susto: "Susto", choro: "Chorando", raiva: "Raiva", ideia: "Ideia", caveira: "Morri" } as const;
export type StickerId = keyof typeof STICKERS;
export const STICKER_IDS = Object.keys(STICKERS) as StickerId[];
export const isSticker = (v: unknown): v is StickerId => typeof v === "string" && Object.hasOwn(STICKERS, v);

/* ---------- transmissão ---------- */

export type Patch = { [K in keyof View]?: View[K] };

/** Só as seções que mudaram para esta pessoa. null = nada mudou, nada é enviado. */
export function patchBetween(prev: View, next: View): Patch | null {
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(next) as (keyof View)[]) {
    if (prev[key] !== next[key] && JSON.stringify(prev[key]) !== JSON.stringify(next[key])) out[key] = next[key];
  }
  return Object.keys(out).length ? (out as Patch) : null;
}

export type ServerMessage =
  | { t: "tudo"; view: View; log: LogView[]; cmdId?: string }
  | { t: "mudou"; patch?: Patch; log?: LogView[]; cmdId?: string }
  | { t: "erro"; error: string; cmdId?: string }
  /** `stage`: tem uma tela da mesa aberta em algum lugar. Ela não conta como gente. */
  | { t: "presentes"; online: string[]; stage: boolean }
  | { t: "sinal"; signal: Signal }
  | { t: "figurinha"; userId: string; sticker: StickerId }
  | { t: "fora"; reason: string };

export type ClientMessage = { t: "cmd"; cmdId: string; cmd: unknown } | { t: "ver"; asPlayer?: boolean; mapId?: string } | { t: "sinal"; x: number; y: number } | { t: "figurinha"; sticker: StickerId };
