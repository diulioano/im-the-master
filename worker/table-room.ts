/**
 * Uma mesa. Dono único do estado: membros, mapas, peças, fichas, dados e diário.
 * O D1 guarda só o índice (quem vê a mesa na lista).
 */
import { DurableObject } from "cloudflare:workers";
import { cryptoRng } from "../shared/dice";
import { changedRows, hydrate, type Row } from "../shared/persist";
import { CommandSchema, addMember, apply, emptyRoom, removeMember, type LogEntry, type RoomState } from "../shared/room";
import { withAdventure, type AdventureId } from "../shared/adventure";
import { withEverySample } from "../shared/sample";
import { asMaster, isSticker, logFor, patchBetween, readerOf, signalFor, viewFor, type ClientMessage, type LogView, type ServerMessage, type View, type ViewOptions } from "../shared/view";
import { randomId } from "./crypto";
import type { Env } from "./env";

/** Sobrevive à hibernação junto com o socket. Papel nunca fica aqui: vem do estado. */
type Seat = { userId: string; sessionId: string; checkedAt: number; opts: ViewOptions };

const LOG_ON_OPEN = 200;
const SESSION_RECHECK_MS = 5 * 60_000;
const MAX_FRAME = 200_000;
const BURST = 40;
const PER_SECOND = 12;

export class TableRoom extends DurableObject<Env> {
  private state: RoomState | null = null;
  private readonly buckets = new Map<string, { tokens: number; at: number }>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    void ctx.blockConcurrencyWhile(async () => {
      ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS entity (kind TEXT NOT NULL, id TEXT NOT NULL, json TEXT NOT NULL, PRIMARY KEY (kind, id));
        CREATE TABLE IF NOT EXISTS log (seq INTEGER PRIMARY KEY AUTOINCREMENT, json TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS seen (cmd_id TEXT PRIMARY KEY, at INTEGER NOT NULL);
      `);
      this.state = hydrate(ctx.storage.sql.exec<Row>("SELECT kind, id, json FROM entity").toArray());
    });
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  /* ---------- chamado pelo Worker, que já conferiu o login ---------- */

  create(tableId: string, name: string, campaign: string, master: { userId: string; name: string }, start: boolean | AdventureId): void {
    if (this.state) return;
    const empty = emptyRoom(tableId, name, campaign, master);
    const newId = () => randomId("");
    this.commit(typeof start === "string" ? withAdventure(empty, newId, start) : start ? withEverySample(empty, newId) : empty, []);
  }

  roleOf(userId: string): "mestre" | "jogador" | null {
    return this.state?.members[userId]?.role ?? null;
  }

  join(userId: string, name: string): boolean {
    if (!this.state) return false;
    if (!this.state.members[userId]) this.commit(addMember(this.state, userId, name), []);
    return true;
  }

  leave(userId: string): boolean {
    if (!this.state || !this.state.members[userId] || this.state.members[userId].role === "mestre") return false;
    this.commit(removeMember(this.state, userId), []);
    return true;
  }

  async destroy(): Promise<void> {
    for (const ws of this.ctx.getWebSockets()) this.kick(ws, "O mestre apagou esta mesa.");
    this.state = null;
    await this.ctx.storage.deleteAll();
  }

  override async fetch(request: Request): Promise<Response> {
    const userId = request.headers.get("X-User-Id") ?? "";
    const sessionId = request.headers.get("X-Session-Id") ?? "";
    const name = decodeURIComponent(request.headers.get("X-User-Name") ?? "");
    const member = this.state?.members[userId];
    if (!this.state || !member) return new Response("Fora da mesa", { status: 403 });
    if (name && name !== member.name) this.commit({ ...this.state, members: { ...this.state.members, [userId]: { ...member, name } } }, []);

    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server, [userId]);
    // Já nasce como tela: se pedisse depois, a primeira mensagem levaria à TV a visão inteira do mestre.
    const opts: ViewOptions = new URL(request.url).searchParams.has("tela") ? { stage: true } : {};
    server.serializeAttachment({ userId, sessionId, checkedAt: Date.now(), opts } satisfies Seat);
    this.sendAll(server);
    this.announce();
    return new Response(null, { status: 101, webSocket: client });
  }

  /* ---------- socket ---------- */

  override async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    if (typeof raw !== "string" || raw.length > MAX_FRAME) return this.send(ws, { t: "erro", error: "Mensagem inválida." });
    let msg: ClientMessage;
    try {
      msg = JSON.parse(raw) as ClientMessage;
    } catch {
      return this.send(ws, { t: "erro", error: "Mensagem inválida." });
    }

    let seat = ws.deserializeAttachment() as Seat;
    if (Date.now() - seat.checkedAt > SESSION_RECHECK_MS) {
      const live = await this.env.DB.prepare("SELECT 1 AS ok FROM sessions WHERE id = ?1 AND revoked_at IS NULL AND expires_at > ?2").bind(seat.sessionId, Date.now()).first();
      if (!live) return this.kick(ws, "Sua sessão terminou. Entre de novo.");
      seat = { ...(ws.deserializeAttachment() as Seat), checkedAt: Date.now() };
      ws.serializeAttachment(seat);
    }

    // Daqui para baixo não há await: ler, aplicar e gravar acontecem de uma vez.
    const state = this.state;
    if (!state?.members[seat.userId]) return this.kick(ws, "Você não está mais nesta mesa.");

    if (seat.opts.stage) return this.send(ws, { t: "erro", error: "A tela da mesa só mostra.", ...(msg.t === "cmd" ? { cmdId: msg.cmdId } : {}) });

    if (msg.t === "ver") {
      const opts: ViewOptions = { ...(msg.asPlayer === true ? { asPlayer: true } : {}), ...(typeof msg.mapId === "string" ? { mapId: msg.mapId } : {}) };
      ws.serializeAttachment({ ...seat, opts } satisfies Seat);
      return this.sendAll(ws);
    }
    if (msg.t === "sinal") {
      const at = { x: msg.x, y: msg.y };
      if (!Number.isInteger(at.x) || !Number.isInteger(at.y) || !this.takeToken(seat.userId)) return;
      for (const other of this.ctx.getWebSockets()) {
        const signal = signalFor(state, at, seat, other.deserializeAttachment() as Seat);
        if (signal) this.send(other, { t: "sinal", signal });
      }
      return;
    }
    if (msg.t === "figurinha") {
      if (!isSticker(msg.sticker) || !this.takeToken(seat.userId)) return;
      for (const other of this.ctx.getWebSockets()) this.send(other, { t: "figurinha", userId: seat.userId, sticker: msg.sticker });
      return;
    }
    if (msg.t !== "cmd" || typeof msg.cmdId !== "string" || msg.cmdId.length > 64) return this.send(ws, { t: "erro", error: "Mensagem inválida." });

    const cmdId = msg.cmdId;
    const dedupe = `${seat.userId}:${cmdId}`;
    if (!this.takeToken(seat.userId)) return this.send(ws, { t: "erro", error: "Devagar! Muitas ações por segundo.", cmdId });
    // Reenvio depois de uma queda: o comando já valeu, só confirma.
    if (this.ctx.storage.sql.exec("SELECT 1 FROM seen WHERE cmd_id = ?", dedupe).toArray().length) return this.send(ws, { t: "mudou", cmdId });

    const parsed = CommandSchema.safeParse(msg.cmd);
    if (!parsed.success) return this.send(ws, { t: "erro", error: parsed.error.issues[0]?.message ?? "Comando inválido.", cmdId });
    const result = apply(state, seat.userId, parsed.data, { now: Date.now(), rng: cryptoRng, newId: () => randomId(""), history: () => this.sessionLog() });
    if (!result.ok) return this.send(ws, { t: "erro", error: result.error, cmdId });
    this.commit(result.state, result.log, { ws, cmdId, dedupe });

    if (parsed.data.t === "mesa.editar" || parsed.data.t === "sessao.abrir") {
      const { id, name, campaign } = result.state.table;
      this.ctx.waitUntil(this.env.DB.prepare("UPDATE tables SET name = ?1, campaign = ?2, updated_at = ?3 WHERE id = ?4").bind(name, campaign, Date.now(), id).run());
    }
  }

  override webSocketClose(ws: WebSocket, code: number): void {
    // 1005/1006 não podem ser devolvidos no close.
    try {
      ws.close(code === 1005 || code === 1006 ? 1000 : code);
    } catch {
      /* já fechado */
    }
    this.announce(ws);
  }
  override webSocketError(ws: WebSocket): void {
    this.announce(ws);
  }

  /* ---------- gravar e transmitir ---------- */

  private commit(next: RoomState, log: LogEntry[], from?: { ws: WebSocket; cmdId: string; dedupe: string }): void {
    const prev = this.state;
    const sql = this.ctx.storage.sql;
    this.ctx.storage.transactionSync(() => {
      const { put, del } = changedRows(prev, next);
      for (const r of put) sql.exec("INSERT OR REPLACE INTO entity (kind, id, json) VALUES (?, ?, ?)", r.kind, r.id, r.json);
      for (const r of del) sql.exec("DELETE FROM entity WHERE kind = ? AND id = ?", r.kind, r.id);
      for (const e of log) sql.exec("INSERT INTO log (json) VALUES (?)", JSON.stringify(e));
      if (from) {
        const now = Date.now();
        sql.exec("INSERT INTO seen (cmd_id, at) VALUES (?, ?)", from.dedupe, now);
        if (Math.random() < 0.02) sql.exec("DELETE FROM seen WHERE at < ?", now - 3_600_000);
      }
    });
    this.state = next;

    const views = new Map<string, { prev: View | null; next: View | null }>();
    for (const ws of this.ctx.getWebSockets()) {
      const { userId, opts } = ws.deserializeAttachment() as Seat;
      const key = JSON.stringify([userId, opts]);
      let pair = views.get(key);
      if (!pair) views.set(key, (pair = { prev: prev && viewFor(prev, userId, opts), next: viewFor(next, userId, opts) }));
      if (!pair.next) {
        this.kick(ws, "Você não está mais nesta mesa.");
        continue;
      }
      const patch = pair.prev ? patchBetween(pair.prev, pair.next) : pair.next;
      const lines = this.visibleLog(log, pair.next, opts);
      const cmdId = from?.ws === ws ? from.cmdId : undefined;
      if (!patch && !lines.length && !cmdId) continue;
      this.send(ws, { t: "mudou", ...(patch ? { patch } : {}), ...(lines.length ? { log: lines } : {}), ...(cmdId ? { cmdId } : {}) });
    }
  }

  /** O diário da sessão aberta, para o resumo. */
  private sessionLog(): LogEntry[] {
    const number = this.state?.session?.number ?? -1;
    return this.ctx.storage.sql
      .exec<{ json: string }>("SELECT json FROM log WHERE json_extract(json, '$.session') = ? ORDER BY seq", number)
      .toArray()
      .map((r) => JSON.parse(r.json) as LogEntry);
  }

  private visibleLog(entries: LogEntry[], view: View, opts: ViewOptions): LogView[] {
    const gm = asMaster(view.you.role, opts);
    return entries.map((e) => logFor(e, gm, readerOf(view.you.userId, opts))).filter((e) => e !== null);
  }

  private sendAll(ws: WebSocket): void {
    const { userId, opts } = ws.deserializeAttachment() as Seat;
    const view = this.state && viewFor(this.state, userId, opts);
    if (!view) return this.kick(ws, "Você não está nesta mesa.");
    const entries = this.ctx.storage.sql
      .exec<{ json: string }>("SELECT json FROM log ORDER BY seq DESC LIMIT ?", LOG_ON_OPEN)
      .toArray()
      .reverse()
      .map((r) => JSON.parse(r.json) as LogEntry);
    this.send(ws, { t: "tudo", view, log: this.visibleLog(entries, view, opts) });
  }

  private announce(leaving?: WebSocket): void {
    const sockets = this.ctx.getWebSockets().filter((ws) => ws !== leaving && ws.readyState === WebSocket.OPEN);
    const seats = sockets.map((ws) => ws.deserializeAttachment() as Seat);
    const online = [...new Set(seats.filter((s) => !s.opts.stage).map((s) => s.userId))];
    for (const ws of sockets) this.send(ws, { t: "presentes", online, stage: seats.some((s) => s.opts.stage) });
  }

  private send(ws: WebSocket, msg: ServerMessage): void {
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      /* o cliente reconecta e recebe tudo de novo */
    }
  }

  private kick(ws: WebSocket, reason: string): void {
    this.send(ws, { t: "fora", reason });
    try {
      ws.close(4003, "fora");
    } catch {
      /* já fechado */
    }
  }

  private takeToken(userId: string): boolean {
    const now = Date.now();
    const b = this.buckets.get(userId) ?? { tokens: BURST, at: now };
    b.tokens = Math.min(BURST, b.tokens + ((now - b.at) / 1000) * PER_SECOND);
    b.at = now;
    this.buckets.set(userId, b);
    if (b.tokens < 1) return false;
    b.tokens -= 1;
    return true;
  }
}
