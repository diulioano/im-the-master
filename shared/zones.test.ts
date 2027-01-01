import { beforeEach, describe, expect, it } from "vitest";
import spells from "./spells.gen.json";
import { cellsWithin, type Field } from "./aim";
import { draftCharacter } from "./character";
import { CommandSchema, addMember, apply, emptyRoom, type Command, type RoomState } from "./room";
import type { Spell } from "./spells";
import { viewFor } from "./view";
import { ZONES_MAX, recount, roundsOf, shifted, spellArea, stayOf, zoneCells, zoneLeft, type Zone } from "./zones";

const all = spells as unknown as Spell[];
const spell = (id: string): Spell => all.find((s) => s.id === id)!;
const field = (w: number, h: number): Field => ({ w, h, terrain: "p".repeat(w * h), height: "1".repeat(w * h) });

describe("o lugar da área", () => {
  const m = field(20, 20);
  it("em volta de alguém, o raio conta da borda da criatura e anda com ela", () => {
    const aura = { shape: "circulo" as const, size: 4.5, x: 10.5, y: 10.5, from: { x: 10, y: 10, size: 1 } };
    const one = zoneCells(m, aura);
    // 4,5 m para cada lado: três quadrados além do dela.
    expect(Math.min(...one.map((c) => c % 20))).toBe(7);
    expect(Math.max(...one.map((c) => c % 20))).toBe(13);
    expect(one.every((c) => cellsWithin(m, aura.from, 4.5).includes(c) || c === 10 * 20 + 10)).toBe(true);
    const ogre = zoneCells(m, aura, { x: 3, y: 3, size: 2 });
    expect([Math.min(...ogre.map((c) => c % 20)), Math.max(...ogre.map((c) => c % 20))]).toEqual([0, 7]);
  });
  it("cone e linha continuam saindo de onde saíram", () => {
    const gust = { shape: "linha" as const, size: 9, x: 19, y: 9.5, from: { x: 4, y: 9, size: 1 } };
    expect(zoneCells(m, gust)).toEqual([5, 6, 7, 8, 9, 10].map((x) => 9 * 20 + x));
  });
  it("posta à mão, a linha sai do ponto, sem peça nenhuma", () => {
    const wall = { shape: "linha" as const, size: 6, x: 12, y: 5.5, from: { x: 4, y: 5.5, size: 0 } };
    expect(zoneCells(m, wall)).toEqual([4, 5, 6, 7].map((x) => 5 * 20 + x));
  });
  it("riscada na diagonal, a linha começa na beira do quadrado apertado, fora do meio passo", () => {
    const from = { x: 4.1, y: 5.147, size: 0 };
    expect(CommandSchema.safeParse({ t: "area.por", mapId: "m", name: "Muralha", kind: "fogo", area: { shape: "linha", size: 9, x: 10.5, y: 7.5 }, from }).success).toBe(true);
    expect(CommandSchema.safeParse({ t: "area.mover", zoneId: "z", x: 5.1, y: 5.147 }).success).toBe(true);
    expect(zoneCells(m, { shape: "linha", size: 9, x: 10.5, y: 7.5, from })[0]).toBe(5 * 20 + 4);
  });
  it("andar não tira o meio da folha, e leva a origem junto", () => {
    expect(shifted(m, { shape: "circulo", size: 3, x: 2, y: 2 }, -5, 1)).toEqual({ x: 0, y: 3 });
    expect(shifted(m, { shape: "cone", size: 3, x: 9, y: 2, from: { x: 1, y: 2, size: 1 } }, 2, 0)).toEqual({ x: 11, y: 2, from: { x: 3, y: 2, size: 1 } });
    expect(shifted({ w: 8, h: 8 }, { shape: "quadrado", size: 4.5, x: 15.5, y: 3.5 }, 0, 0)).toEqual({ x: 7.5, y: 3.5 });
  });
});

describe("a contagem em rodadas", () => {
  const order = ["a", "b", "c"].map((tokenId, i) => ({ tokenId, init: 20 - i }));
  const turn = (at: number, round: number) => ({ order, at, round });
  const web: Zone = { id: "z", mapId: "m", name: "Teia", kind: "natureza", shape: "quadrado", size: 6, x: 5, y: 5, rounds: 2, since: { round: 1, who: "b" } };
  it("uma rodada passa quando a vez volta a quem lançou", () => {
    expect([turn(1, 1), turn(2, 1), turn(0, 2), turn(1, 2), turn(0, 3), turn(1, 3), turn(2, 9)].map((t) => zoneLeft(web, t))).toEqual([2, 2, 2, 1, 1, 0, 0]);
    expect(zoneLeft(web, null)).toBe(2);
    expect(zoneLeft({ ...web, rounds: undefined } as unknown as Zone, turn(0, 5))).toBeNull();
  });
  it("combate que acaba para a conta; o que começa continua de onde ela estava", () => {
    const [still] = recount([web], "m", turn(1, 2), null);
    expect(still).toMatchObject({ rounds: 1 });
    expect(still).not.toHaveProperty("since");
    const [again] = recount([still!], "m", null, turn(0, 1));
    expect(again).toMatchObject({ rounds: 1, since: { round: 1, who: "a" } });
    // Em outro mapa ninguém está lutando.
    expect(recount([still!], "outro", null, turn(0, 1))[0]).toBe(still);
  });
  it("quem marcava a rodada saiu: o que faltava continua faltando", () => {
    const less = { order: order.filter((e) => e.tokenId !== "b"), at: 0, round: 2 };
    const [next] = recount([web], "m", turn(0, 2), less);
    expect(next).toMatchObject({ rounds: 2, since: { round: 2, who: "a" } });
  });
  it("passar a vez não regrava nada", () => {
    const list = [web, { ...web, id: "y" }];
    expect(recount(list, "m", turn(1, 1), turn(2, 1))).toBe(list);
  });
});

describe("o que cada magia deixa", () => {
  it("lê as rodadas da duração da base", () => {
    expect(["Até 1 rodada", "1 rodada", "Até 1 minuto", "1 minuto", "Até 10 minutos", "1 hora", "Instantânea"].map(roundsOf)).toEqual([1, 1, 10, 10, undefined, undefined, undefined]);
  });
  it("Teia fica, Bola de fogo e Sono não; Guardiões andam com quem lançou", () => {
    expect(stayOf(spell("web"))).toEqual({});
    expect(stayOf(spell("moonbeam"))).toEqual({ rounds: 10 });
    expect(stayOf(spell("spirit-guardians"))).toMatchObject({ around: 4.5, follows: true });
    expect(stayOf(spell("fireball"))).toBeNull();
    expect(stayOf(spell("sleep"))).toBeNull();
  });
  it("toda magia da lista existe na base, dura, e tem área ou nasce em volta de quem lança", () => {
    const staying = all.filter((s) => stayOf(s));
    expect(staying.length).toBe(44);
    for (const s of staying) {
      expect(s.duration, s.name).not.toMatch(/^Instantânea/);
      expect(Boolean(spellArea(s)) || stayOf(s)!.around !== undefined, s.name).toBe(true);
    }
  });
});

describe("na mesa", () => {
  let n = 0;
  const ctx = { now: 1000, rng: () => 10, newId: () => `id${++n}` };
  const GM = "mestra";
  const LIA = "lia";
  const TEO = "teo";
  const run = (s: RoomState, who: string, cmd: Command): RoomState => {
    const r = apply(s, who, CommandSchema.parse(cmd), ctx);
    if (!r.ok) throw new Error(r.error);
    return r.state;
  };
  const refuse = (s: RoomState, who: string, cmd: Command): string => {
    const r = apply(s, who, cmd, ctx);
    if (r.ok) throw new Error(`deveria recusar ${cmd.t}`);
    return r.error;
  };
  let base: RoomState;
  let m: string;
  const at = (s: RoomState, name: string) => Object.values(s.tokens).find((t) => t.name === name)!;
  const put = (s: RoomState, x: number, y: number, monster: "goblin" | "ogro", hidden = false) => run(s, GM, { t: "peca.por", mapId: m, x, y, what: { kind: "monstro", monster }, hidden });
  beforeEach(() => {
    n = 0;
    base = addMember(addMember(emptyRoom("t1", "Mesa", "", { userId: GM, name: "Mestra" }), LIA, "Lia"), TEO, "Téo");
    base = run(base, GM, { t: "mapa.criar", name: "Campo", w: 20, h: 20, fill: "g" });
    m = base.activeMapId!;
    // A metade direita fica na névoa.
    base = run(base, GM, { t: "nevoa", mapId: m, cells: Array.from({ length: 400 }, (_, i) => i).filter((i) => i % 20 < 10), revealed: true });
    base = run(base, LIA, { t: "ficha.salvar", data: draftCharacter("Aurora", "elfo", "mago", "#2f6fde") });
    base = run(base, TEO, { t: "ficha.salvar", data: draftCharacter("Brom", "anao", "guerreiro", "#e23b3b") });
    for (const [i, s] of Object.values(base.sheets).entries()) base = run(base, GM, { t: "peca.por", mapId: m, x: 3 + i, y: 3, what: { kind: "personagem", charId: s.id } });
  });
  const web = (x: number, y: number, more: object = {}): Command => ({ t: "efeito", name: "Teia", kind: "natureza", form: "area", verb: "lançou", focus: "Teia", area: { shape: "quadrado", size: 6, x, y }, stays: { name: "Teia" }, ...more }) as Command;
  const seen = (s: RoomState, who: string, opts = {}) => viewFor(s, who, opts)!.zones;

  it("lançar deixa a área, e todos veem; só quem lançou e o mestre mexem", () => {
    const s = run(base, LIA, web(6, 6));
    expect(seen(s, TEO)).toEqual([{ id: s.zones[0]!.id, name: "Teia", kind: "natureza", shape: "quadrado", size: 6, x: 6, y: 6 }]);
    expect(seen(s, LIA)[0]).toMatchObject({ mine: true, focus: "Teia" });
    const { id } = s.zones[0]!;
    expect(refuse(s, TEO, { t: "area.mover", zoneId: id, x: 7, y: 7 })).toMatch(/já saiu/);
    expect(run(s, TEO, { t: "area.tirar", zoneIds: [id] }).zones).toHaveLength(1);
    expect(run(s, LIA, { t: "area.mover", zoneId: id, x: 8, y: 7 }).zones[0]).toMatchObject({ x: 8, y: 7 });
    expect(run(s, LIA, { t: "area.tirar", zoneIds: [id] })).toMatchObject({ zones: [], gone: [] });
    expect(refuse(s, LIA, { t: "area.editar", zoneId: id, hidden: true })).toMatch(/Só o mestre/);
  });

  it("lançar de novo a que a pessoa segura só muda o lugar; outra de concentração deixa a primeira vencida", () => {
    let s = run(base, GM, { t: "iniciativa.rolar", tokenIds: [at(base, "Aurora").id, at(base, "Brom").id] });
    s = run(s, LIA, web(6, 6, { stays: { name: "Teia", rounds: 10 } }));
    const { id } = s.zones[0]!;
    for (let i = 0; i < 4; i++) s = run(s, GM, { t: "iniciativa.proximo" });
    expect(seen(s, TEO)[0]).toMatchObject({ left: 8 });
    s = run(s, LIA, web(7, 7, { stays: { name: "Teia", rounds: 10 } }));
    expect(s.zones).toHaveLength(1);
    expect(seen(s, LIA)[0]).toMatchObject({ id, x: 7, left: 8 });
    s = run(s, LIA, { t: "concentrar", tokenId: at(s, "Aurora").id, spell: "Névoa" });
    expect(seen(s, LIA)[0]).toMatchObject({ end: "foco" });
    expect(seen(s, GM)[0]).toMatchObject({ end: "foco" });
    expect(seen(s, TEO)[0]).not.toHaveProperty("end");
    // "Deixar no mapa": a mesa decidiu que ela fica.
    s = run(s, LIA, { t: "area.editar", zoneId: id, free: true });
    expect(seen(s, LIA)[0]).not.toHaveProperty("end");
    expect(seen(s, LIA)[0]).not.toHaveProperty("left");
  });

  it("acabou o tempo: avisa quem pode apagar e não apaga sozinha", () => {
    let s = run(base, GM, { t: "iniciativa.rolar", tokenIds: [at(base, "Aurora").id, at(base, "Brom").id] });
    s = run(s, GM, { t: "area.por", mapId: m, name: "Óleo em chamas", kind: "fogo", area: { shape: "circulo", size: 3, x: 6, y: 6 }, rounds: 1 });
    expect(seen(s, GM)[0]).toMatchObject({ left: 1 });
    // O que não veio de um personagem não conta aos jogadores quanto dura.
    expect(seen(s, LIA)[0]).not.toHaveProperty("left");
    for (let i = 0; i < 2; i++) s = run(s, GM, { t: "iniciativa.proximo" });
    expect(seen(s, GM)[0]).toMatchObject({ left: 0, end: "tempo" });
    expect(seen(s, LIA)[0]).not.toHaveProperty("end");
    s = run(s, GM, { t: "area.editar", zoneId: s.zones[0]!.id, rounds: 3 });
    expect(seen(s, GM)[0]).toMatchObject({ left: 3 });
  });

  it("o que nasce na névoa, escondido ou de quem está escondido não chega ao jogador", () => {
    let s = put(put(base, 6, 6, "ogro", true), 8, 2, "goblin");
    s = run(s, GM, { t: "area.por", mapId: m, name: "Lava", kind: "fogo", area: { shape: "circulo", size: 3, x: 15, y: 15 } });
    s = run(s, GM, { t: "area.por", mapId: m, name: "Gás", kind: "veneno", area: { shape: "circulo", size: 3, x: 5, y: 8 }, hidden: true });
    s = run(s, GM, web(5, 5, { tokenId: at(s, "Ogro").id }));
    expect(s.zones.find((z) => z.name === "Teia")).toMatchObject({ hidden: true });
    expect(seen(s, LIA)).toEqual([]);
    expect(seen(s, GM, { asPlayer: true })).toEqual([]);
    expect(seen(s, GM)).toHaveLength(3);
    s = run(s, GM, { t: "efeito", name: "Guardiões", kind: "radiante", form: "onda", tokenId: at(s, "Goblin").id, stays: { name: "Guardiões", around: 4.5, follows: true } });
    const aura = seen(s, LIA);
    expect(aura).toHaveLength(1);
    expect(aura[0]).toMatchObject({ name: "Guardiões", on: at(s, "Goblin").id });
    // A peça entra na névoa e leva a aura junto.
    s = run(s, GM, { t: "peca.mover", tokenId: at(s, "Goblin").id, x: 15, y: 2 });
    expect(seen(s, LIA)).toEqual([]);
  });

  it("a magia do personagem com o meio na névoa aparece para o grupo, que só pinta o que já viu", () => {
    const s = run(base, LIA, web(11, 6));
    expect(seen(s, TEO)).toHaveLength(1);
  });

  it("aura não se arrasta, sai com a peça e volta com ela", () => {
    let s = run(base, LIA, { t: "efeito", name: "Guardiões", kind: "radiante", form: "onda", stays: { name: "Guardiões", around: 4.5, follows: true, rounds: 10 } });
    const { id } = s.zones[0]!;
    expect(refuse(s, LIA, { t: "area.mover", zoneId: id, x: 5, y: 5 })).toMatch(/junto com a peça/);
    const before = s.zones;
    s = run(s, GM, { t: "peca.tirar", tokenIds: [at(s, "Aurora").id] });
    expect(s.zones).toEqual([]);
    s = run(s, GM, { t: "devolver", id: s.gone.at(-1)!.id });
    expect(s.zones).toEqual(before);
    s = run(s, GM, { t: "mapa.criar", name: "Outro", w: 10, h: 10, fill: "g" });
    const other = Object.keys(s.maps).find((k) => k !== m)!;
    s = run(s, GM, { t: "peca.por", mapId: other, x: 1, y: 1, what: { kind: "personagem", charId: at(s, "Aurora").charId! } });
    expect(s.zones[0]!.mapId).toBe(other);
    expect(run(s, GM, { t: "mapa.apagar", mapId: other }).zones).toEqual([]);
  });

  it("o que o mestre apaga por engano volta, contando o que faltava", () => {
    let s = run(base, GM, { t: "iniciativa.rolar", tokenIds: [at(base, "Aurora").id, at(base, "Brom").id] });
    s = run(s, GM, { t: "area.por", mapId: m, name: "Lava", kind: "fogo", area: { shape: "circulo", size: 3, x: 6, y: 6 }, rounds: 5 });
    for (let i = 0; i < 2; i++) s = run(s, GM, { t: "iniciativa.proximo" });
    s = run(s, GM, { t: "area.tirar", zoneIds: [s.zones[0]!.id] });
    expect(s.gone.at(-1)).toMatchObject({ what: "Lava saiu do mapa." });
    for (let i = 0; i < 6; i++) s = run(s, GM, { t: "iniciativa.proximo" });
    s = run(s, GM, { t: "devolver", id: s.gone.at(-1)!.id });
    expect(seen(s, GM)[0]).toMatchObject({ left: 4 });
    s = run(s, GM, { t: "iniciativa.encerrar" });
    expect(s.zones[0]).toMatchObject({ rounds: 4 });
    expect(s.zones[0]).not.toHaveProperty("since");
    s = run(s, GM, { t: "devolver", id: s.gone.at(-1)!.id });
    expect(seen(s, GM)[0]).toMatchObject({ left: 4 });
  });

  it("papel menor traz a área para dentro, e o limite por mapa avisa", () => {
    let s = run(base, GM, { t: "area.por", mapId: m, name: "Lava", kind: "fogo", area: { shape: "circulo", size: 3, x: 18, y: 18 } });
    s = run(s, GM, { t: "mapa.editar", mapId: m, w: 10, h: 12 });
    expect(s.zones[0]).toMatchObject({ x: 10, y: 12 });
    for (let i = 1; i < ZONES_MAX; i++) s = run(s, GM, { t: "area.por", mapId: m, name: "Lava", kind: "fogo", area: { shape: "circulo", size: 3, x: 3, y: 3 } });
    expect(refuse(s, GM, { t: "area.por", mapId: m, name: "Lava", kind: "fogo", area: { shape: "circulo", size: 3, x: 3, y: 3 } })).toMatch(/Limite/);
    // A magia sai do mesmo jeito: o que não cabe é só o desenho.
    expect(run(s, LIA, web(3, 3)).zones).toHaveLength(ZONES_MAX);
  });
});
