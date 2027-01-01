/** A tela da mesa: o que a TV recebe, e o controle do mestre. */
import { beforeEach, describe, expect, it } from "vitest";
import { draftCharacter } from "./character";
import type { Draft } from "./papers";
import { changedRows, hydrate } from "./persist";
import { addMember, apply, emptyRoom, type Command, type LogEntry, type RoomState } from "./room";
import { withEverySample } from "./sample";
import { logFor, patchBetween, readerOf, signalFor, viewFor } from "./view";

const [GM, LIA, TEO] = ["gm", "lia", "teo"];
const TV = { stage: true };
let n = 0;
const ctx = { now: 1, rng: (max: number) => max, newId: () => `i${++n}` };
const run = (s: RoomState, who: string, cmd: Command): { state: RoomState; log: LogEntry[] } => {
  const r = apply(s, who, cmd, ctx);
  if (!r.ok) throw new Error(r.error);
  return r;
};
const draft: Draft = { title: "Procura-se", text: "Cem peças de ouro pelo barão.", look: "cartaz" };
let base: RoomState;
let paperId: string;
beforeEach(() => {
  n = 0;
  base = withEverySample(emptyRoom("t", "Mesa", "", { userId: GM, name: "Nina" }), ctx.newId);
  base = addMember(addMember(base, LIA, "Lia"), TEO, "Téo");
  base = run(base, LIA, { t: "ficha.salvar", data: { ...draftCharacter("Aurora", "elfo", "mago", "#2f6fde", 1), notes: "Devo dinheiro ao barão." } }).state;
  const [hero] = Object.values(base.sheets);
  base = run(base, GM, { t: "peca.por", mapId: base.activeMapId!, x: 8, y: 7, what: { kind: "personagem", charId: hero!.id } }).state;
  base = run(base, GM, { t: "folha.salvar", draft }).state;
  paperId = Object.keys(base.papers)[0]!;
});

describe("o que a TV recebe", () => {
  it("é a mesma coisa, seja de quem for a conta aberta nela", () => {
    const { you: _, ...fromGm } = viewFor(base, GM, TV)!;
    for (const who of [LIA, TEO]) {
      const { you, ...fromPlayer } = viewFor(base, who, TV)!;
      expect(fromPlayer).toEqual(fromGm);
      expect(you).toMatchObject({ userId: "", role: "jogador" });
    }
  });

  it("não traz nada do mestre, nem a ficha de ninguém", () => {
    const sent = JSON.stringify(viewFor(base, GM, TV));
    for (const word of ["Goblin", "Ogro", "Capela", "Mina do Uivo", "mimico", "ouro pelo", "Devo dinheiro", "maxHp"]) expect(sent).not.toContain(word);
    for (const t of Object.values(base.tokens)) if (t.hidden) expect(sent).not.toContain(`"${t.id}"`);
    const own = JSON.stringify(viewFor(base, LIA, TV));
    expect(own).not.toContain("Devo dinheiro");
    expect(own).not.toContain("maxHp");
  });

  it("mostra a vida quando a mesa joga de fichas abertas", () => {
    const open = run(base, GM, { t: "mesa.editar", openSheets: true }).state;
    expect(viewFor(open, GM, TV)!.tokens.find((t) => t.name === "Aurora")).toHaveProperty("maxHp");
  });

  it("vê pelos olhos do grupo: o que só um alcança no breu também está lá", () => {
    const dark = run(base, GM, { t: "luz", mapId: base.activeMapId!, cells: [...base.maps[base.activeMapId!]!.terrain].map((_, i) => i), dark: true }).state;
    expect(viewFor(dark, TEO, TV)!.shade).toEqual(viewFor(dark, GM, { asPlayer: true })!.shade);
  });

  it("não recebe bilhete, nem o que mandaram a quem abriu a tela", () => {
    const [line] = run(base, GM, { t: "bilhete", to: LIA, text: "Você ouve passos." }).log;
    expect(logFor(line!, false, readerOf(LIA, {}))).not.toBeNull();
    expect(logFor(line!, false, readerOf(LIA, TV))).toBeNull();
  });

  it("recebe o sinal no mapa como quem joga recebe", () => {
    const at = { x: 8, y: 7 };
    expect(signalFor(base, at, { userId: GM, opts: {} }, { userId: GM, opts: TV })).not.toBeNull();
    const fog = base.maps[base.activeMapId!]!.revealed.indexOf("0");
    const { w } = base.maps[base.activeMapId!]!;
    expect(signalFor(base, { x: fog % w, y: Math.floor(fog / w) }, { userId: GM, opts: {} }, { userId: GM, opts: TV })).toBeNull();
  });

  it("fica no mapa aberto, mesmo com o mestre preparando outro", () => {
    const other = Object.keys(base.maps).find((id) => id !== base.activeMapId)!;
    expect(viewFor(base, GM, { ...TV, mapId: other })!.map!.id).toBe(base.activeMapId);
  });
});

describe("o controle do mestre", () => {
  const stage = (s: RoomState, who = GM, opts = {}) => viewFor(s, who, opts)!.stage;

  it("cobre e descobre, deita e levanta, uma coisa sem mexer na outra", () => {
    let s = run(base, GM, { t: "tela.por", cover: true }).state;
    s = run(s, GM, { t: "tela.por", flat: true }).state;
    expect(stage(s)).toEqual({ cover: true, flat: true });
    expect(stage(s, LIA, TV)).toEqual({ cover: true, flat: true });
    expect(stage(run(s, GM, { t: "tela.por", cover: false }).state)).toEqual({ flat: true });
  });

  it("não chega à tela de quem joga, nem vai para o diário", () => {
    const { state, log } = run(base, GM, { t: "tela.por", cover: true });
    expect(log).toEqual([]);
    expect(patchBetween(viewFor(base, LIA)!, viewFor(state, LIA)!)).toBeNull();
  });

  it("só abre folha que já está na mesa, e ela sai da tela quando o mestre recolhe ou apaga", () => {
    expect(apply(base, GM, { t: "tela.por", paperId }, ctx)).toMatchObject({ ok: false });
    const shown = run(run(base, GM, { t: "folha.mostrar", paperId, on: true }).state, GM, { t: "tela.por", paperId, cover: true }).state;
    expect(stage(shown)).toEqual({ paper: paperId, cover: true });
    expect(stage(run(shown, GM, { t: "tela.por", paperId: null }).state)).toEqual({ cover: true });
    expect(stage(run(shown, GM, { t: "folha.mostrar", paperId, on: false }).state)).toEqual({ cover: true });
    expect(stage(run(shown, GM, { t: "folha.apagar", paperId }).state)).toEqual({ cover: true });
  });

  it("é só dele", () => {
    expect(apply(base, LIA, { t: "tela.por", cover: true }, ctx)).toMatchObject({ ok: false });
  });

  it("vai e volta do banco, e mesa antiga abre descoberta", () => {
    const s = run(base, GM, { t: "tela.por", cover: true }).state;
    const rows = changedRows(null, s).put;
    expect(hydrate(rows)!.stage).toEqual({ cover: true });
    expect(hydrate(rows.filter((r) => r.id !== "stage"))!.stage).toEqual({});
  });
});
