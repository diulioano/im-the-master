/**
 * Regras da mesa. `apply` é puro: recebe o estado, quem age e o comando, e
 * devolve um estado novo mais o que entra no diário. O Durable Object e o modo
 * demonstração usam exatamente este arquivo.
 */
import { z } from "zod";
import { CharacterSchema, derive, type Character } from "./character";
import { rollFormula, type Rng, type RollResult } from "./dice";
import { MAX_HEIGHT, MAX_SIDE, MIN_SIDE, TERRAIN_KEYS, blankMap, cellOf, formatMeters, inside, metersBetween, resizeMap, setCells, type GameMap } from "./map";
import { ABILITIES, ABILITY_NAME, CONDITION_IDS, MONSTER_IDS, NPCS, NPC_IDS, PROPS, PROP_IDS, STRIKES, monsterOf, type Area, type ConditionId, type MonsterId, type NpcId, type PropId, type Strike } from "./srd";

export const SCHEMA_VERSION = 1;

export type Role = "mestre" | "jogador";
export type Member = { userId: string; name: string; role: Role };

/** `look` é o recorte que aparece; `monster` é o que ele é de verdade. */
export type Token = {
  id: string;
  mapId: string;
  x: number;
  y: number;
  size: 1 | 2;
  kind: "personagem" | "monstro" | "npc" | "objeto";
  look: string;
  name: string;
  hidden: boolean;
  conditions: ConditionId[];
  charId?: string;
  monster?: MonsterId;
  hp?: number;
  maxHp?: number;
};
export type Sheet = { id: string; ownerId: string; data: Character };
export type TurnEntry = { tokenId: string; init: number };
export type Turn = { order: TurnEntry[]; at: number; round: number };
export type Session = { id: string; number: number; startedAt: number; endedAt: number | null };

export type RoomState = {
  schema: number;
  table: { id: string; name: string; campaign: string; openSheets: boolean; /** Mestre segura as peças enquanto narra. */ locked: boolean };
  members: Record<string, Member>;
  maps: Record<string, GameMap>;
  activeMapId: string | null;
  tokens: Record<string, Token>;
  sheets: Record<string, Sheet>;
  turn: Turn | null;
  session: Session | null;
};

export type LogKind = "rolagem" | "dano" | "cura" | "movimento" | "narracao" | "sessao" | "mesa";
/** O que o tabuleiro encena. `x` e `y` da área em quadrados, com meio passo. */
export type Fx = { part: "golpe" | "dano"; strike: Strike; by: string; at?: string; area?: Area & { x: number; y: number } };
/** Público e nomes ficam congelados na hora: revelar algo depois não abre o passado. */
export type LogEntry = {
  id: string;
  at: number;
  session: number | null;
  kind: LogKind;
  who: string;
  text: string;
  audience: "todos" | "mestre";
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
  /** Só para o mestre: a rolagem que virou este dano. */
  of?: string;
};

const id = z.string().min(1).max(64);
const cells = z.array(z.number().int().min(0).max(MAX_SIDE * MAX_SIDE - 1)).min(1).max(MAX_SIDE * MAX_SIDE);
const side = z.number().int().min(MIN_SIDE).max(MAX_SIDE);
const coord = z.number().int().min(0).max(MAX_SIDE - 1);
const half = z.number().min(-1).max(MAX_SIDE + 1).multipleOf(0.5);
const terrain = z.enum(TERRAIN_KEYS);
const mapName = z.string().trim().min(1, "Dê um nome ao mapa.").max(60);

export const CommandSchema = z.discriminatedUnion("t", [
  z.object({ t: z.literal("mesa.editar"), name: z.string().trim().min(1, "A mesa precisa de um nome.").max(60).optional(), campaign: z.string().trim().max(120).optional(), openSheets: z.boolean().optional(), locked: z.boolean().optional() }),
  z.object({ t: z.literal("sessao.abrir") }),
  z.object({ t: z.literal("sessao.encerrar") }),
  z.object({ t: z.literal("mapa.criar"), name: mapName, w: side, h: side, fill: terrain }),
  z.object({ t: z.literal("mapa.editar"), mapId: id, name: mapName.optional(), w: side.optional(), h: side.optional() }),
  z.object({ t: z.literal("mapa.abrir"), mapId: id }),
  z.object({ t: z.literal("mapa.apagar"), mapId: id }),
  z.object({ t: z.literal("mapa.pintar"), mapId: id, cells, terrain: terrain.optional(), height: z.number().int().min(0).max(MAX_HEIGHT).optional() }),
  z.object({ t: z.literal("nevoa"), mapId: id, cells, revealed: z.boolean() }),
  z.object({ t: z.literal("sala.salvar"), mapId: id, roomId: id.optional(), name: z.string().trim().min(1, "Dê um nome à sala.").max(40), cells }),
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
  }),
  z.object({ t: z.literal("peca.mover"), tokenId: id, x: coord, y: coord }),
  z.object({
    t: z.literal("peca.editar"),
    tokenId: id,
    name: z.string().trim().min(1, "A peça precisa de um nome.").max(40).optional(),
    look: z.enum([...MONSTER_IDS, ...NPC_IDS, ...PROP_IDS]).optional(),
    hidden: z.boolean().optional(),
    conditions: z.array(z.enum(CONDITION_IDS)).max(CONDITION_IDS.length).optional(),
  }),
  z.object({ t: z.literal("peca.tirar"), tokenIds: z.array(id).min(1).max(100) }),
  /** Negativo = dano, positivo = cura. `of`: a rolagem de onde veio. */
  z.object({ t: z.literal("pv"), tokenIds: z.array(id).min(1).max(50), delta: z.number().int().min(-999).max(999), of: id.optional() }),
  z.object({ t: z.literal("ficha.salvar"), sheetId: id.optional(), data: CharacterSchema }),
  z.object({ t: z.literal("ficha.pv"), sheetId: id, delta: z.number().int().min(-999).max(999) }),
  z.object({ t: z.literal("ficha.apagar"), sheetId: id }),
  z.object({
    t: z.literal("rolar"),
    formula: z.string().min(2).max(40),
    label: z.string().trim().max(60).optional(),
    advantage: z.enum(["vantagem", "desvantagem"]).optional(),
    crit: z.boolean().optional(),
    tokenId: id.optional(),
    /** Sem alvo ou com alvo fora de alcance também vale: a rolagem sai do mesmo jeito. */
    attack: z
      .object({
        part: z.enum(["golpe", "dano"]),
        strike: z.enum(STRIKES),
        targetId: id.optional(),
        area: z.object({ shape: z.enum(["cone", "linha", "circulo"]), size: z.number().min(1.5).max(36), x: half, y: half }).optional(),
        save: z.object({ ability: z.enum(ABILITIES), dc: z.number().int().min(1).max(40) }).optional(),
      })
      .optional(),
  }),
  z.object({ t: z.literal("iniciativa.rolar"), tokenIds: z.array(id).min(1).max(60) }),
  z.object({ t: z.literal("iniciativa.proximo") }),
  z.object({ t: z.literal("iniciativa.encerrar") }),
  z.object({ t: z.literal("narrar"), text: z.string().trim().min(1).max(600) }),
]);
export type Command = z.infer<typeof CommandSchema>;

export type Ctx = { now: number; rng: Rng; newId: () => string };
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
    turn: null,
    session: null,
  };
}

/* ---------- o que os jogadores enxergam ---------- */

/**
 * Personagem aparece sempre (o quadrado dele, não). O resto aparece se o mestre
 * mostrou e se todos os quadrados que ocupa já foram revelados.
 */
export function tokenVisible(state: RoomState, t: Token): boolean {
  if (t.mapId !== state.activeMapId) return false;
  if (t.kind === "personagem") return true;
  if (t.hidden) return false;
  const map = state.maps[t.mapId];
  if (!map) return false;
  for (let dy = 0; dy < t.size; dy++)
    for (let dx = 0; dx < t.size; dx++) if (inside(map, t.x + dx, t.y + dy) && map.revealed[cellOf(map, t.x + dx, t.y + dy)] !== "1") return false;
  return true;
}

/** Mímico com cara de baú: para os jogadores, objeto não rola nem entra na ordem do combate. */
export const disguised = (t: Token): boolean => t.kind !== "objeto" && isProp(t.look);
/** O que acontece com um baú de verdade não vai para o diário. Com o falso, os jogadores também não podem ler. */
const publicly = (state: RoomState, t: Token): boolean => tokenVisible(state, t) && !disguised(t);

export function numberedName(state: RoomState, mapId: string, base: string): string {
  const used = new Set(Object.values(state.tokens).filter((t) => t.mapId === mapId).map((t) => t.name));
  if (!used.has(base)) return base;
  for (let i = 2; ; i++) if (!used.has(`${base} ${i}`)) return `${base} ${i}`;
}

/* ---------- comandos ---------- */

const fail = (error: string): Outcome => ({ ok: false, error });
const without = <T>(rec: Record<string, T>, keys: Iterable<string>): Record<string, T> => {
  const out = { ...rec };
  for (const k of keys) delete out[k];
  return out;
};
const PLAYER_COMMANDS = new Set<Command["t"]>(["peca.mover", "ficha.salvar", "ficha.pv", "ficha.apagar", "rolar"]);
/** Um erro só para tudo que o jogador não pode alcançar, para não dar pista. */
const OUT_OF_REACH = "Não dá para ir até ali.";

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
  const done = (next: Partial<RoomState>, log: LogEntry[] = []): Outcome => ({ ok: true, state: { ...state, ...next }, log });
  const putMap = (m: GameMap) => ({ maps: { ...state.maps, [m.id]: m } });
  const mySheet = Object.values(state.sheets).find((s) => s.ownerId === userId);

  switch (cmd.t) {
    case "mesa.editar": {
      const { name, campaign, openSheets, locked } = cmd;
      return done({ table: { ...state.table, ...(name ? { name } : {}), ...(campaign !== undefined ? { campaign } : {}), ...(openSheets !== undefined ? { openSheets } : {}), ...(locked !== undefined ? { locked } : {}) } });
    }

    case "sessao.abrir": {
      if (state.session && !state.session.endedAt) return fail("Já tem uma sessão aberta.");
      const session: Session = { id: ctx.newId(), number: (state.session?.number ?? 0) + 1, startedAt: ctx.now, endedAt: null };
      return done({ session }, [entry({ kind: "sessao", who: me.name, text: `Começou a sessão ${session.number}.`, session: session.number })]);
    }
    case "sessao.encerrar": {
      if (!state.session || state.session.endedAt) return fail("Nenhuma sessão aberta.");
      return done({ session: { ...state.session, endedAt: ctx.now }, turn: null }, [entry({ kind: "sessao", who: me.name, text: `Terminou a sessão ${state.session.number}.` })]);
    }

    case "mapa.criar": {
      if (Object.keys(state.maps).length >= 40) return fail("Limite de 40 mapas por mesa.");
      const map = blankMap(ctx.newId(), cmd.name, cmd.w, cmd.h, cmd.fill);
      return done({ ...putMap(map), ...(state.activeMapId ? {} : { activeMapId: map.id }) });
    }
    case "mapa.editar": {
      const map = state.maps[cmd.mapId];
      if (!map) return fail("Mapa não encontrado.");
      const next = resizeMap({ ...map, name: cmd.name ?? map.name }, cmd.w ?? map.w, cmd.h ?? map.h);
      // Quem ficaria fora do papel volta para a borda.
      const tokens = { ...state.tokens };
      for (const t of Object.values(tokens))
        if (t.mapId === map.id && !inside(next, t.x, t.y)) tokens[t.id] = { ...t, x: Math.min(t.x, next.w - 1), y: Math.min(t.y, next.h - 1) };
      return done({ ...putMap(next), tokens });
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
      return done({ maps, tokens, ...(active ? { activeMapId: Object.keys(maps)[0] ?? null, turn: null } : {}) });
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
    case "sala.salvar": {
      const map = state.maps[cmd.mapId];
      if (!map) return fail("Mapa não encontrado.");
      const room = { id: cmd.roomId ?? ctx.newId(), name: cmd.name, cells: [...new Set(cmd.cells)].filter((c) => c < map.w * map.h) };
      if (!room.cells.length) return fail("Marque pelo menos um quadrado.");
      const exists = map.rooms.some((r) => r.id === room.id);
      return done(putMap({ ...map, rooms: exists ? map.rooms.map((r) => (r.id === room.id ? room : r)) : [...map.rooms, room] }));
    }
    case "sala.apagar": {
      const map = state.maps[cmd.mapId];
      if (!map) return fail("Mapa não encontrado.");
      return done(putMap({ ...map, rooms: map.rooms.filter((r) => r.id !== cmd.roomId) }));
    }

    case "peca.por": {
      const map = state.maps[cmd.mapId];
      if (!map || !inside(map, cmd.x, cmd.y)) return fail("Fora do mapa.");
      if (Object.values(state.tokens).filter((t) => t.mapId === map.id).length >= 300) return fail("Limite de 300 peças por mapa.");
      // Mostrar uma emboscada sem querer não tem volta; esquecer de mostrar custa um clique.
      const hidden = cmd.hidden ?? (cmd.what.kind === "monstro" || cmd.what.kind === "npc");
      const base = { id: ctx.newId(), mapId: map.id, x: cmd.x, y: cmd.y, hidden, conditions: [], size: 1 as const };
      const w = cmd.what;
      let token: Token;
      if (w.kind === "personagem") {
        const sheet = state.sheets[w.charId];
        if (!sheet) return fail("Ficha não encontrada.");
        // Um personagem está num lugar só: pôr de novo tira o recorte de onde estava.
        const old = Object.values(state.tokens).find((t) => t.charId === sheet.id);
        token = { ...base, ...(old ? { id: old.id, conditions: old.conditions } : {}), hidden: false, kind: "personagem", look: "personagem", name: sheet.data.name, charId: sheet.id };
      } else if (w.kind === "monstro") {
        const m = monsterOf(w.monster);
        token = { ...base, size: m.size, kind: "monstro", look: w.monster, monster: w.monster, name: numberedName(state, map.id, m.name), hp: m.hp, maxHp: m.hp };
      } else if (w.kind === "npc") {
        token = { ...base, kind: "npc", look: w.npc, name: numberedName(state, map.id, NPCS[w.npc]), hp: 4, maxHp: 4 };
      } else {
        token = { ...base, kind: "objeto", look: w.prop, name: PROPS[w.prop] };
      }
      return done({ tokens: { ...state.tokens, [token.id]: token } });
    }

    case "peca.mover": {
      const t = state.tokens[cmd.tokenId];
      const map = t && state.maps[t.mapId];
      if (!t || !map) return fail(OUT_OF_REACH);
      if (!gm) {
        const mine = t.charId !== undefined && state.sheets[t.charId]?.ownerId === userId;
        if (!mine || t.mapId !== state.activeMapId) return fail(OUT_OF_REACH);
        if (state.table.locked) return fail("O mestre travou o movimento por enquanto.");
        const at = inside(map, cmd.x, cmd.y) ? cellOf(map, cmd.x, cmd.y) : -1;
        if (at < 0 || map.revealed[at] !== "1" || map.terrain[at] === ".") return fail(OUT_OF_REACH);
      }
      if (!inside(map, cmd.x, cmd.y)) return fail(OUT_OF_REACH);
      if (t.x === cmd.x && t.y === cmd.y) return done({});
      const moved = { ...t, x: cmd.x, y: cmd.y };
      const next = { ...state, tokens: { ...state.tokens, [t.id]: moved } };
      if (t.kind === "objeto") return done({ tokens: next.tokens });
      const before = publicly(state, t);
      const after = publicly(next, moved);
      const far = formatMeters(metersBetween(t.x, t.y, cmd.x, cmd.y));
      // Quem sai da névoa "aparece": o trajeto só existe para o mestre.
      const text = before && after ? `andou ${far}.` : after ? "apareceu." : before ? "sumiu de vista." : `andou ${far}.`;
      return done({ tokens: next.tokens }, [
        entry({ kind: "movimento", who: t.name, text, audience: before || after ? "todos" : "mestre", tokenId: t.id, ...(before !== after ? { gm: { text: `andou ${far}.` } } : {}) }),
      ]);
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
      return done({ tokens: { ...state.tokens, [t.id]: next } });
    }
    case "peca.tirar": {
      const gone = new Set(cmd.tokenIds);
      return done({ tokens: without(state.tokens, gone), turn: dropFromTurn(state.turn, gone) });
    }

    case "pv": {
      const tokens = { ...state.tokens };
      const sheets = { ...state.sheets };
      const log: LogEntry[] = [];
      for (const tokenId of new Set(cmd.tokenIds)) {
        const t = tokens[tokenId];
        if (!t || t.kind === "objeto") continue;
        const sheet = t.charId ? sheets[t.charId] : undefined;
        let left: number;
        if (sheet) {
          const data = changeHp(sheet.data, cmd.delta);
          sheets[sheet.id] = { ...sheet, data };
          left = data.hp;
        } else {
          left = Math.max(0, Math.min(t.maxHp ?? 0, (t.hp ?? 0) + cmd.delta));
          tokens[t.id] = { ...t, hp: left };
        }
        log.push(hpEntry(entry, t.name, cmd.delta, left, publicly(state, t), t.id, cmd.of));
      }
      if (!log.length) return fail("Selecione uma criatura.");
      return done({ tokens, sheets }, log);
    }

    case "ficha.salvar": {
      const old = cmd.sheetId ? state.sheets[cmd.sheetId] : undefined;
      if (cmd.sheetId && (!old || old.ownerId !== userId)) return fail("Essa ficha não é sua.");
      if (!cmd.sheetId && mySheet && !gm) return fail("Você já tem uma ficha nesta mesa.");
      if (!old && Object.keys(state.sheets).length >= 60) return fail("Limite de 60 fichas por mesa.");
      const maxHp = derive(cmd.data).maxHp;
      // PV de ficha existente só muda por dano e cura: o formulário pode ter sido aberto antes do golpe.
      const hp = old ? old.data.hp + Math.max(0, maxHp - derive(old.data).maxHp) : cmd.data.hp;
      const data = { ...cmd.data, hp: Math.min(hp, maxHp) };
      const sheet: Sheet = { id: old?.id ?? ctx.newId(), ownerId: userId, data };
      const tokens = { ...state.tokens };
      for (const t of Object.values(tokens)) if (t.charId === sheet.id && t.name !== data.name) tokens[t.id] = { ...t, name: data.name };
      return done({ sheets: { ...state.sheets, [sheet.id]: sheet }, tokens }, old ? [] : [entry({ kind: "mesa", who: data.name, text: "entrou na história.", color: data.color })]);
    }
    case "ficha.pv": {
      const sheet = state.sheets[cmd.sheetId];
      if (!sheet || (sheet.ownerId !== userId && !gm)) return fail("Essa ficha não é sua.");
      const data = changeHp(sheet.data, cmd.delta);
      return done({ sheets: { ...state.sheets, [sheet.id]: { ...sheet, data } } }, [hpEntry(entry, data.name, cmd.delta, data.hp, true, Object.values(state.tokens).find((t) => t.charId === sheet.id)?.id)]);
    }
    case "ficha.apagar": {
      const sheet = state.sheets[cmd.sheetId];
      // O mestre só recolhe ficha de quem já saiu da mesa.
      const orphan = sheet && !state.members[sheet.ownerId];
      if (!sheet || (sheet.ownerId !== userId && !(gm && orphan))) return fail("Essa ficha não é sua.");
      const gone = Object.values(state.tokens).filter((t) => t.charId === sheet.id).map((t) => t.id);
      return done({ sheets: without(state.sheets, [sheet.id]), tokens: without(state.tokens, gone), turn: dropFromTurn(state.turn, new Set(gone)) });
    }

    case "rolar": {
      const roll = rollFormula(cmd.formula, ctx.rng, cmd.advantage ?? "normal", cmd.crit);
      if (!roll) return fail("Não entendi essa rolagem. Tente algo como 2d6+3.");
      const { attack } = cmd;
      // O jogador ataca sempre com a própria peça: o servidor acha qual é.
      const mine = attack && !gm && mySheet ? Object.values(state.tokens).find((t) => t.charId === mySheet.id && t.mapId === state.activeMapId) : undefined;
      const token = gm && cmd.tokenId ? state.tokens[cmd.tokenId] : mine;
      const label = cmd.label || "Rolagem";
      const who = token?.name ?? (gm ? me.name : (mySheet?.data.name ?? me.name));
      const secret = token !== undefined && !publicly(state, token);

      // Alvo que não serve é ignorado sem aviso: um erro diria que ali tem algo.
      const aimed = attack?.targetId ? state.tokens[attack.targetId] : undefined;
      const target = token && aimed && aimed.id !== token.id && aimed.mapId === token.mapId && (gm || tokenVisible(state, aimed)) ? aimed : undefined;
      const seen = target !== undefined && tokenVisible(state, target);
      const save = attack?.area && attack.save ? `, resistência de ${ABILITY_NAME[attack.save.ability]}` : "";
      // Bola de fogo com centro na névoa: onde ela caiu é assunto do mestre.
      const { area } = attack ?? {};
      const map = token && state.maps[token.mapId];
      const lit = !area || area.shape !== "circulo" || (map !== undefined && inside(map, Math.floor(area.x), Math.floor(area.y)) && map.revealed[cellOf(map, Math.floor(area.x), Math.floor(area.y))] === "1");
      const fxFor = (all: boolean): Pick<LogEntry, "fx"> =>
        token && attack ? { fx: { part: attack.part, strike: attack.strike, by: token.id, ...(target && (all || seen) ? { at: target.id } : {}), ...(area && (all || lit) ? { area } : {}) } } : {};
      const textFor = (all: boolean): string => label + save + (target && (all || seen) ? ` em ${target.name}` : "");
      const partial = !secret && ((target && !seen) || !lit);
      const hint = target && attack?.part === "golpe" ? armorHint(state, target, roll) : area && attack?.save ? `CD ${attack.save.dc}` : undefined;
      return done({}, [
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
        }),
      ]);
    }

    case "iniciativa.rolar": {
      const log: LogEntry[] = [];
      const order: TurnEntry[] = [];
      for (const tokenId of new Set(cmd.tokenIds)) {
        const t = state.tokens[tokenId];
        if (!t || t.kind === "objeto" || t.mapId !== state.activeMapId) continue;
        const sheet = t.charId ? state.sheets[t.charId] : undefined;
        const mod = sheet ? derive(sheet.data).initiative : t.monster ? monsterOf(t.monster).dex : 0;
        const roll = rollFormula(`1d20${mod < 0 ? mod : `+${mod}`}`, ctx.rng)!;
        order.push({ tokenId: t.id, init: roll.total });
        log.push(entry({ kind: "rolagem", who: t.name, text: "Iniciativa", roll, audience: tokenVisible(state, t) && !disguised(t) ? "todos" : "mestre", tokenId: t.id, ...(sheet ? { color: sheet.data.color } : {}) }));
      }
      if (!order.length) return fail("Nenhuma criatura neste mapa para entrar na iniciativa.");
      order.sort((a, b) => b.init - a.init);
      return done({ turn: { order, at: 0, round: 1 } }, log);
    }
    case "iniciativa.proximo": {
      if (!state.turn) return fail("Ninguém rolou iniciativa.");
      const at = (state.turn.at + 1) % state.turn.order.length;
      return done({ turn: { ...state.turn, at, round: state.turn.round + (at === 0 ? 1 : 0) } });
    }
    case "iniciativa.encerrar":
      return done({ turn: null });

    case "narrar":
      return done({}, [entry({ kind: "narracao", who: me.name, text: cmd.text })]);
  }
}

function hpEntry(entry: (e: Pick<LogEntry, "kind" | "who" | "text"> & Partial<LogEntry>) => LogEntry, who: string, delta: number, left: number, visible: boolean, tokenId?: string, of?: string): LogEntry {
  const hurt = delta < 0;
  const text = hurt ? `levou ${-delta} de dano${left === 0 ? " e caiu." : "."}` : `recuperou ${delta} PV.`;
  return entry({ kind: hurt ? "dano" : "cura", who, text, delta, audience: visible ? "todos" : "mestre", ...(tokenId ? { tokenId } : {}), ...(of ? { of } : {}) });
}

/** O site só conta ao mestre: cobertura, magia Escudo e item mágico ele não conhece. */
function armorHint(state: RoomState, t: Token, roll: RollResult): string | undefined {
  const sheet = t.charId ? state.sheets[t.charId] : undefined;
  const ac = sheet ? derive(sheet.data).ac : t.monster ? monsterOf(t.monster).ac : undefined;
  if (ac === undefined) return undefined;
  const hits = roll.crit === "acerto" || (roll.crit !== "falha" && roll.total >= ac);
  return `CA ${ac}: ${hits ? "acerta" : "erra"}`;
}

/** Dano come primeiro os PV temporários, como manda o 5e. */
export function changeHp(c: Character, delta: number): Character {
  if (delta >= 0) return { ...c, hp: Math.min(derive(c).maxHp, c.hp + delta) };
  const absorbed = Math.min(c.tempHp, -delta);
  return { ...c, tempHp: c.tempHp - absorbed, hp: Math.max(0, c.hp + delta + absorbed) };
}

function dropFromTurn(turn: Turn | null, gone: Set<string>): Turn | null {
  if (!turn || !turn.order.some((e) => gone.has(e.tokenId))) return turn;
  const order = turn.order.filter((e) => !gone.has(e.tokenId));
  if (!order.length) return null;
  const before = turn.order.slice(0, turn.at).filter((e) => !gone.has(e.tokenId)).length;
  return { ...turn, order, at: before % order.length };
}

/* ---------- membros (só o servidor chama) ---------- */

export function addMember(state: RoomState, userId: string, name: string): RoomState {
  if (state.members[userId]) return state;
  return { ...state, members: { ...state.members, [userId]: { userId, name, role: "jogador" } } };
}
export function removeMember(state: RoomState, userId: string): RoomState {
  if (!state.members[userId] || state.members[userId].role === "mestre") return state;
  return { ...state, members: without(state.members, [userId]) };
}

export const propLooks = new Set<string>(PROP_IDS);
export const isProp = (look: string): look is PropId => propLooks.has(look);
export const isNpc = (look: string): look is NpcId => (NPC_IDS as string[]).includes(look);
