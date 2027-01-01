import { describe, expect, it } from "vitest";
import { PAPERS_MAX, type Draft } from "./papers";
import { changedRows, hydrate } from "./persist";
import { recapOf } from "./recap";
import { CommandSchema, apply, emptyRoom, type Command, type LogEntry, type RoomState } from "./room";
import { LEAVES } from "./sample.text";
import { withEverySample } from "./sample";
import { logFor, patchBetween, viewFor } from "./view";

const [GM, LIA] = ["g", "lia"];
let n = 0;
const ctx = { now: 1_000, rng: () => 0.5, newId: () => `id${++n}` };
const run = (s: RoomState, who: string, cmd: Command, now = 1_000) => {
  const out = apply(s, who, cmd, { ...ctx, now });
  if (!out.ok) throw new Error(out.error);
  return out;
};
const refuse = (s: RoomState, who: string, cmd: Command): string => {
  const out = apply(s, who, cmd, ctx);
  return out.ok ? "" : out.error;
};
const base: RoomState = { ...emptyRoom("t", "Mesa", "", { userId: GM, name: "Nina" }), members: { [GM]: { userId: GM, name: "Nina", role: "mestre" }, [LIA]: { userId: LIA, name: "Lia", role: "jogador" } } };
const draft: Draft = { title: "Carta do barão", text: "Queime depois de ler.", look: "carta" };
const write = (s: RoomState, d = draft): [RoomState, string] => {
  const { state } = run(s, GM, { t: "folha.salvar", draft: d });
  return [state, Object.keys(state.papers).at(-1)!];
};

describe("folhas avulsas", () => {
  it("escrita, só o mestre sabe; mostrada, todos leem; recolhida, some de novo", () => {
    const [s, paperId] = write(base);
    expect(viewFor(s, GM)!.papers).toEqual([{ id: paperId, ...draft }]);
    for (const view of [viewFor(s, LIA)!, viewFor(s, GM, { asPlayer: true })!]) expect(JSON.stringify(view)).not.toMatch(/barão|Queime/);
    expect(patchBetween(viewFor(base, LIA)!, viewFor(s, LIA)!)).toBeNull();

    const { state: open, log } = run(s, GM, { t: "folha.mostrar", paperId, on: true }, 5_000);
    expect(viewFor(open, LIA)!.papers).toEqual([{ id: paperId, ...draft, shown: 5_000 }]);
    expect(log).toHaveLength(1);
    expect(logFor(log[0]!, false, LIA)).toMatchObject({ kind: "folha", who: "Nina", text: "mostrou “Carta do barão”.", paper: paperId });
    // O texto mora na folha: corrigir um erro corrige para quem reler.
    expect(JSON.stringify(log)).not.toContain("Queime");

    const back = run(open, GM, { t: "folha.mostrar", paperId, on: false });
    expect(back.log).toEqual([]);
    expect(viewFor(back.state, LIA)!.papers).toEqual([]);
  });
  it("mudar mantém à vista o que já estava, e mostrar de novo avisa de novo", () => {
    const [s, paperId] = write(base);
    const open = run(s, GM, { t: "folha.mostrar", paperId, on: true }, 5_000).state;
    const fixed = run(open, GM, { t: "folha.salvar", paperId, draft: { ...draft, text: "Não queime." } }, 6_000).state;
    expect(viewFor(fixed, LIA)!.papers[0]).toMatchObject({ text: "Não queime.", shown: 5_000 });
    const again = run(fixed, GM, { t: "folha.mostrar", paperId, on: true }, 9_000);
    expect([again.log.length, viewFor(again.state, LIA)!.papers[0]!.shown]).toEqual([1, 9_000]);
  });
  it("apagada por engano, volta do jeito que estava", () => {
    const [s, paperId] = write(base);
    const open = run(s, GM, { t: "folha.mostrar", paperId, on: true }).state;
    const gone = run(open, GM, { t: "folha.apagar", paperId }).state;
    expect(gone.papers).toEqual({});
    expect(viewFor(gone, GM)!.gone.at(-1)!.what).toBe("“Carta do barão” foi apagada.");
    expect(run(gone, GM, { t: "devolver", id: gone.gone.at(-1)!.id }).state.papers).toEqual(open.papers);
  });
  it("só o mestre escreve, e a mesa não junta folhas sem fim", () => {
    const [s, paperId] = write(base);
    for (const cmd of [{ t: "folha.salvar", draft }, { t: "folha.mostrar", paperId, on: true }, { t: "folha.apagar", paperId }] as Command[]) expect(refuse(s, LIA, cmd)).toMatch(/mestre/);
    let full = base;
    for (let i = 0; i < PAPERS_MAX; i++) [full] = write(full, { ...draft, title: `Folha ${i}` });
    expect(refuse(full, GM, { t: "folha.salvar", draft })).toMatch(/Limite/);
    const [id] = Object.keys(full.papers);
    expect(refuse(full, GM, { t: "folha.salvar", paperId: id!, draft })).toBe("");
    expect(refuse(base, GM, { t: "folha.mostrar", paperId: "nada", on: true })).toMatch(/já não existe/);
  });
  it("sem título, em branco ou com desenho que não existe, não passa; espaço no começo fica", () => {
    const parse = (d: object) => CommandSchema.safeParse({ t: "folha.salvar", draft: { ...draft, ...d } });
    expect(parse({ title: " " }).success).toBe(false);
    expect(parse({ text: " \n " }).success).toBe(false);
    expect(parse({ art: "constructor" }).success).toBe(false);
    expect(parse({ art: "goblin" }).success).toBe(true);
    expect(parse({ text: "   recuado\n\n" })).toMatchObject({ data: { draft: { text: "   recuado" } } });
  });
  it("vai e volta do banco, uma linha por folha, e mesa antiga abre sem nenhuma", () => {
    const [one] = write(base);
    const [two] = write(one, { ...draft, title: "Outra" });
    expect(hydrate(changedRows(null, two).put)).toEqual(two);
    expect(changedRows(one, two).put.filter((r) => r.kind === "papers")).toHaveLength(1);
    expect(hydrate(changedRows(null, base).put)!.papers).toEqual({});
  });
  it("as dos mapas prontos passam na mesma conferência e não se repetem", () => {
    for (const d of Object.values(LEAVES).flat()) expect(CommandSchema.safeParse({ t: "folha.salvar", draft: d }).success, d.title).toBe(true);
    const once = withEverySample(base, ctx.newId);
    expect(Object.keys(once.papers)).toHaveLength(Object.values(LEAVES).flat().length);
    expect(Object.keys(withEverySample(once, ctx.newId).papers)).toHaveLength(Object.keys(once.papers).length);
    expect(viewFor(once, LIA)!.papers).toEqual([]);
  });
  it("o resumo da sessão diz o que ficou com o grupo", () => {
    const line = (text: string): LogEntry => ({ id: text, at: 1, session: 1, kind: "folha", who: "Nina", text, audience: "todos", paper: "p" });
    expect(recapOf([line("mostrou “Carta do barão”."), line("mostrou “Mapa”."), line("mostrou “Mapa”.")], 1, new Set())).toBe("Nas mãos do grupo: “Carta do barão” e “Mapa”.");
  });
});
