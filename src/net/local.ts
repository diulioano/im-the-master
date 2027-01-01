/**
 * A mesma mesa rodando no navegador, para a demonstração. Cada pessoa recebe a
 * própria visão, em JSON, como receberia do servidor: nada atravessa por fora.
 */
import { cryptoRng } from "../../shared/dice";
import { named } from "../../shared/items";
import { CommandSchema, addMember, apply, emptyRoom, type Command, type LogEntry, type RoomState } from "../../shared/room";
import { withEverySample } from "../../shared/sample";
import { draftCharacter } from "../../shared/character";
import { asMaster, logFor, patchBetween, readerOf, signalFor, viewFor, type ServerMessage, type Signal, type StickerId, type ViewOptions } from "../../shared/view";
import { BaseTable } from "./table";

export type Cast = { id: string; name: string; label: string };
export const CAST: Cast[] = [
  { id: "nina", name: "Nina", label: "mestre" },
  { id: "lia", name: "Lia", label: "joga de Aurora" },
  { id: "teo", name: "Téo", label: "joga de Brom" },
];

export class LocalRoom {
  state: RoomState;
  log: LogEntry[] = [];
  private readonly seats = new Set<LocalTable>();

  constructor() {
    const newId = () => crypto.randomUUID();
    const [gm, ...players] = CAST;
    this.state = withEverySample(emptyRoom("demo", "Quinta à noite", "A mina do Uivo", { userId: gm!.id, name: gm!.name }), newId);
    for (const p of players) this.state = addMember(this.state, p.id, p.name);
    this.run("nina", { t: "sessao.abrir" });
    this.run("lia", {
      t: "ficha.salvar",
      data: {
        ...draftCharacter("Aurora", "elfo", "mago", "#2f6fde", 3),
        spells: ["fire-bolt", "ray-of-frost", "mage-hand", "magic-missile", "shield", "burning-hands", "misty-step", "flaming-sphere", "web"],
        items: [named("Poção de cura", 2), named("Tocha", 5), named("Corda de cânhamo (15 m)"), { ...named("Varinha de mísseis mágicos"), charges: { left: 5, max: 7 }, note: "Achada na primeira noite. Falta uma lasca na ponta." }].map((i, n) => ({ ...i, id: `m${n}` })),
        notes: "Procurando o irmão, que desceu na mina há três dias.",
      },
    });
    this.run("teo", { t: "ficha.salvar", data: { ...draftCharacter("Brom", "anao", "guerreiro", "#e23b3b", 3), items: [{ ...named("Poção de cura"), id: "m0" }, { ...named("Pé de cabra"), id: "m1" }] } });
    const at = [[8, 7], [9, 8]] as const;
    Object.values(this.state.sheets).forEach((s, i) => this.run("nina", { t: "peca.por", mapId: this.state.activeMapId!, x: at[i]![0], y: at[i]![1], what: { kind: "personagem", charId: s.id } }));
    this.run("nina", { t: "narrar", text: "A neve engoliu a trilha. Lá na frente, a boca da mina respira um ar morno que não devia existir." });
    this.run("teo", { t: "rolar", formula: "1d20+2", label: "Percepção" });
  }

  run(userId: string, raw: Command): string | null {
    const parsed = CommandSchema.safeParse(JSON.parse(JSON.stringify(raw)));
    if (!parsed.success) return parsed.error.issues[0]?.message ?? "Comando inválido.";
    const prev = this.state;
    const r = apply(prev, userId, parsed.data, { now: Date.now(), rng: cryptoRng, newId: () => crypto.randomUUID(), history: () => this.log });
    if (!r.ok) return r.error;
    this.state = r.state;
    this.log.push(...r.log);
    for (const s of this.seats) s.changed(prev, r.state, r.log);
    return null;
  }
  signal(from: LocalTable, at: { x: number; y: number }): void {
    for (const s of this.seats) s.signalled(signalFor(this.state, at, from.seat, s.seat));
  }
  stick(userId: string, sticker: StickerId): void {
    for (const s of this.seats) s.stuck(userId, sticker);
  }
  sit(seat: LocalTable): () => void {
    this.seats.add(seat);
    return () => this.seats.delete(seat);
  }
}

export class LocalTable extends BaseTable {
  private readonly leave: () => void;

  constructor(
    private readonly room: LocalRoom,
    private readonly userId: string,
    private opts: ViewOptions = {},
  ) {
    super();
    this.leave = room.sit(this);
    this.all();
    this.wire({ t: "presentes", online: CAST.map((c) => c.id), stage: false });
  }

  private wire(m: ServerMessage): void {
    this.receive(JSON.parse(JSON.stringify(m)) as ServerMessage);
  }
  private lines(entries: LogEntry[]) {
    const gm = asMaster(this.room.state.members[this.userId]?.role ?? "jogador", this.opts);
    return entries.map((e) => logFor(e, gm, readerOf(this.userId, this.opts))).filter((e) => e !== null);
  }
  get seat(): { userId: string; opts: ViewOptions } {
    return { userId: this.userId, opts: this.opts };
  }
  signalled(signal: Signal | null): void {
    if (signal) this.wire({ t: "sinal", signal });
  }
  stuck(userId: string, sticker: StickerId): void {
    this.wire({ t: "figurinha", userId, sticker });
  }
  private all(): void {
    const view = viewFor(this.room.state, this.userId, this.opts);
    if (view) this.wire({ t: "tudo", view, log: this.lines(this.room.log) });
  }
  changed(prev: RoomState, next: RoomState, log: LogEntry[]): void {
    const [a, b] = [viewFor(prev, this.userId, this.opts), viewFor(next, this.userId, this.opts)];
    const patch = a && b && patchBetween(a, b);
    const lines = this.lines(log);
    if (patch || lines.length) this.wire({ t: "mudou", ...(patch ? { patch } : {}), ...(lines.length ? { log: lines } : {}) });
  }

  send(cmd: Command): Promise<string | null> {
    return Promise.resolve(this.room.run(this.userId, cmd));
  }
  signal(x: number, y: number): void {
    this.room.signal(this, { x, y });
  }
  stick(sticker: StickerId): void {
    this.room.stick(this.userId, sticker);
  }
  look(opts: ViewOptions): void {
    this.opts = opts;
    this.all();
  }
  close(): void {
    this.leave();
  }
}
