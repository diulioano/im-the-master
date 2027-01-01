/** Uma mesa aberta. A tela não sabe se do outro lado há um servidor ou a demonstração. */
import type { Command } from "../../shared/room";
import type { ClientMessage, LogView, ServerMessage, Signal, StickerId, View, ViewOptions } from "../../shared/view";
import { api, ApiError } from "./api";

export type Status = "abrindo" | "ligada" | "religando" | "fora";
export type Snapshot = {
  view: View | null;
  log: LogView[];
  online: string[];
  /** Tem uma tela da mesa aberta em algum lugar. */
  stage: boolean;
  status: Status;
  reason?: string;
  /** false quando a tela inteira chegou de uma vez: nesse caso nada se anima. */
  live: boolean;
};

export interface TableClient {
  subscribe(fn: () => void): () => void;
  snapshot(): Snapshot;
  /** Linhas novas do diário, na hora em que acontecem. */
  onLog(fn: (lines: LogView[]) => void): () => void;
  /** Alguém apontou um lugar no mapa. */
  onSignal(fn: (s: Signal) => void): () => void;
  signal(x: number, y: number): void;
  /** Alguém reagiu. */
  onSticker(fn: (userId: string, sticker: StickerId) => void): () => void;
  stick(sticker: StickerId): void;
  /** Devolve a mensagem de erro, ou null se deu certo. */
  send(cmd: Command): Promise<string | null>;
  look(opts: ViewOptions): void;
  close(): void;
}

const LOG_KEPT = 400;

export abstract class BaseTable implements TableClient {
  protected snap: Snapshot = { view: null, log: [], online: [], stage: false, status: "abrindo", live: false };
  private readonly fns = new Set<() => void>();
  private readonly logFns = new Set<(lines: LogView[]) => void>();
  private readonly signalFns = new Set<(s: Signal) => void>();
  private readonly stickerFns = new Set<(userId: string, sticker: StickerId) => void>();
  private readonly waiting = new Map<string, (error: string | null) => void>();

  subscribe = (fn: () => void): (() => void) => {
    this.fns.add(fn);
    return () => this.fns.delete(fn);
  };
  onLog(fn: (lines: LogView[]) => void): () => void {
    this.logFns.add(fn);
    return () => this.logFns.delete(fn);
  }
  onSignal(fn: (s: Signal) => void): () => void {
    this.signalFns.add(fn);
    return () => this.signalFns.delete(fn);
  }
  onSticker(fn: (userId: string, sticker: StickerId) => void): () => void {
    this.stickerFns.add(fn);
    return () => this.stickerFns.delete(fn);
  }
  snapshot = (): Snapshot => this.snap;

  protected set(next: Partial<Snapshot>): void {
    this.snap = { ...this.snap, ...next };
    for (const fn of this.fns) fn();
  }
  protected wait(cmdId: string): Promise<string | null> {
    return new Promise((ok) => this.waiting.set(cmdId, ok));
  }
  protected settle(cmdId: string | undefined, error: string | null): void {
    if (!cmdId) return;
    this.waiting.get(cmdId)?.(error);
    this.waiting.delete(cmdId);
  }
  protected settleAll(error: string): void {
    for (const id of [...this.waiting.keys()]) this.settle(id, error);
  }

  protected receive(m: ServerMessage): void {
    switch (m.t) {
      case "tudo":
        this.set({ view: m.view, log: m.log, status: "ligada", live: false });
        break;
      case "mudou": {
        const lines = m.log ?? [];
        const next: Partial<Snapshot> = {};
        if (m.patch && this.snap.view) next.view = { ...this.snap.view, ...m.patch };
        if (lines.length) next.log = [...this.snap.log, ...lines].slice(-LOG_KEPT);
        if (m.patch || lines.length) this.set({ ...next, live: true });
        if (lines.length) for (const fn of this.logFns) fn(lines);
        break;
      }
      case "presentes":
        this.set({ online: m.online, stage: m.stage });
        break;
      case "sinal":
        for (const fn of this.signalFns) fn(m.signal);
        break;
      case "figurinha":
        for (const fn of this.stickerFns) fn(m.userId, m.sticker);
        break;
      case "fora":
        this.settleAll(m.reason);
        this.set({ status: "fora", reason: m.reason });
        break;
      case "erro":
        break;
    }
    if ("cmdId" in m) this.settle(m.cmdId, m.t === "erro" ? m.error : null);
  }

  abstract send(cmd: Command): Promise<string | null>;
  abstract signal(x: number, y: number): void;
  abstract stick(sticker: StickerId): void;
  abstract look(opts: ViewOptions): void;
  abstract close(): void;
}

const PING_MS = 25_000;
const SILENCE_MS = 12_000;
const GIVE_UP_MS = 20_000;

export class SocketTable extends BaseTable {
  private ws: WebSocket | null = null;
  private tries = 0;
  private closed = false;
  private opts: ViewOptions = {};
  /** Enviados e ainda sem resposta. Vão de novo ao reconectar; o servidor ignora repetição. */
  private readonly outbox = new Map<string, Command>();
  private pingTimer = 0;
  private deadline = 0;
  private retry = 0;
  private readonly wake = () => {
    if (document.visibilityState === "visible" && !this.closed && !this.ws) this.connect();
  };

  constructor(
    private readonly tableId: string,
    /** Liga como a tela da mesa: só olha, e só recebe o que o grupo vê. */
    private readonly stage = false,
  ) {
    super();
    document.addEventListener("visibilitychange", this.wake);
    window.addEventListener("online", this.wake);
    this.connect();
  }

  private connect(): void {
    clearTimeout(this.retry);
    void (async () => {
      try {
        // Renova o cookie antes: o navegador não conta por que um WebSocket foi recusado.
        await api.session();
        const { tables } = this.snap.view ? { tables: null } : await api.tables();
        if (tables && !tables.some((t) => t.id === this.tableId)) return this.out("Você não está nesta mesa. Peça o convite ao mestre.");
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return this.out("Sua sessão terminou. Entre de novo.");
        return this.again();
      }
      if (this.closed || this.ws) return;
      this.open();
    })();
  }

  private open(): void {
    const ws = new WebSocket(`${location.origin.replace(/^http/, "ws")}/api/tables/${this.tableId}/ws${this.stage ? "?tela" : ""}`);
    this.ws = ws;
    ws.onmessage = (e: MessageEvent<string>) => {
      clearTimeout(this.deadline);
      if (e.data === "pong") return;
      const m = JSON.parse(e.data) as ServerMessage;
      if (m.t === "tudo" && this.snap.status !== "ligada") {
        this.tries = 0;
        this.receive(m);
        if (this.opts.asPlayer || this.opts.mapId) this.post({ t: "ver", ...this.opts });
        for (const [cmdId, cmd] of this.outbox) this.post({ t: "cmd", cmdId, cmd });
        return;
      }
      if ("cmdId" in m && m.cmdId) this.outbox.delete(m.cmdId);
      if (m.t === "fora") this.closed = true;
      this.receive(m);
    };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      clearInterval(this.pingTimer);
      clearTimeout(this.deadline);
      if (!this.closed) this.again();
    };
    this.pingTimer = window.setInterval(() => {
      if (ws.readyState !== WebSocket.OPEN) return;
      ws.send("ping");
      clearTimeout(this.deadline);
      // Rede que caiu sem avisar: sem resposta, trata como queda.
      this.deadline = window.setTimeout(() => ws.close(), SILENCE_MS);
    }, PING_MS);
  }

  private again(): void {
    if (this.closed) return;
    this.set({ status: this.snap.view ? "religando" : "abrindo" });
    const wait = Math.min(12_000, 500 * 2 ** this.tries++) * (0.7 + Math.random() * 0.6);
    clearTimeout(this.retry);
    this.retry = window.setTimeout(() => this.connect(), wait);
  }
  private out(reason: string): void {
    this.closed = true;
    this.receive({ t: "fora", reason });
  }
  private post(m: ClientMessage): void {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m));
  }

  send(cmd: Command): Promise<string | null> {
    if (this.closed) return Promise.resolve(this.snap.reason ?? "A mesa foi fechada.");
    const cmdId = crypto.randomUUID();
    this.outbox.set(cmdId, cmd);
    this.post({ t: "cmd", cmdId, cmd });
    window.setTimeout(() => {
      if (this.outbox.delete(cmdId)) this.settle(cmdId, "Sem resposta da mesa. Confira a conexão e tente de novo.");
    }, GIVE_UP_MS);
    return this.wait(cmdId);
  }
  /** Sem rede, o sinal se perde de propósito: apontar com atraso só confunde. */
  signal(x: number, y: number): void {
    this.post({ t: "sinal", x, y });
  }
  stick(sticker: StickerId): void {
    this.post({ t: "figurinha", sticker });
  }
  look(opts: ViewOptions): void {
    this.opts = opts;
    this.post({ t: "ver", ...opts });
  }
  close(): void {
    this.closed = true;
    clearTimeout(this.retry);
    clearInterval(this.pingTimer);
    clearTimeout(this.deadline);
    document.removeEventListener("visibilitychange", this.wake);
    window.removeEventListener("online", this.wake);
    this.ws?.close(1000);
    this.ws = null;
  }
}
