import { beforeEach, describe, expect, it } from "vitest";
import { CharacterSchema, GOLD_MAX, draftCharacter } from "./character";
import { parseFormula } from "./dice";
import { ITEMS_MAX, ITEM_KINDS, ItemSchema, haul, holds, named, stash, take, unpack, unstash, usesUp, type BookItem, type Item, type NewItem } from "./items";
import book from "./items.gen.json";
import { blankMap } from "./map";
import { CommandSchema, addMember, apply, emptyRoom, type Command, type LogEntry, type RoomState } from "./room";
import { ADVENTURE_PACKS, USEFUL_ITEMS, packItems } from "./sheet-guide";
import { logFor, viewFor } from "./view";

const BOOK = book as unknown as BookItem[];
const [GM, LIA, TEO] = ["mestra", "lia", "teo"];
let n = 0;
let state: RoomState;
const ctx = { now: 1000, rng: (sides: number) => Math.min(sides, 3), newId: () => `id${++n}`, history: () => [] };
const act = (who: string, cmd: Command): LogEntry[] => {
  const r = apply(state, who, CommandSchema.parse(cmd), ctx);
  if (!r.ok) throw new Error(r.error);
  state = r.state;
  return r.log;
};
const refuse = (who: string, cmd: Command): string => {
  const r = apply(state, who, cmd, ctx);
  if (r.ok) throw new Error(`deveria recusar ${cmd.t}`);
  return r.error;
};
const sheetOf = (who: string) => Object.values(state.sheets).find((s) => s.ownerId === who)!;
const packOf = (who: string): Item[] => sheetOf(who).data.items ?? [];
const POTION: NewItem = { name: "Poção de cura", qty: 2, once: true, heal: "2d4+2" };
const WAND: NewItem = { name: "Varinha de teia", qty: 1, charges: { left: 7, max: 7 } };
let aurora: string;
let brom: string;

beforeEach(() => {
  n = 0;
  state = addMember(addMember(emptyRoom("t", "Mesa", "", { userId: GM, name: "Mestra" }), LIA, "Lia"), TEO, "Téo");
  state = { ...state, activeMapId: "m", maps: { m: { ...blankMap("m", "Folha", 10, 10, "p"), revealed: "1".repeat(100) } } };
  act(LIA, { t: "ficha.salvar", data: draftCharacter("Aurora", "elfo", "mago", "#2f6fde") });
  act(TEO, { t: "ficha.salvar", data: draftCharacter("Brom", "humano", "guerreiro", "#e23b3b") });
  [aurora, brom] = [sheetOf(LIA).id, sheetOf(TEO).id];
  for (const [x, charId] of [aurora, brom].entries()) act(GM, { t: "peca.por", mapId: "m", x: x + 1, y: 4, what: { kind: "personagem", charId } });
});

describe("a mochila", () => {
  it("o igual soma, o que tem carga ou anotação fica separado, e o último leva a linha", () => {
    act(LIA, { t: "item.por", sheetId: aurora, items: [POTION, WAND] });
    act(LIA, { t: "item.por", sheetId: aurora, items: [POTION, WAND, { ...POTION, note: "da tia" }] });
    expect(packOf(LIA).map((i) => [i.name, i.qty])).toEqual([["Poção de cura", 4], ["Varinha de teia", 1], ["Varinha de teia", 1], ["Poção de cura", 2]]);
    const first = packOf(LIA)[0]!;
    expect(take(packOf(LIA), first.id, 3)[0]!.qty).toBe(1);
    expect(take(packOf(LIA), first.id, 4).some((i) => i.id === first.id)).toBe(false);
  });
  it("tem limite, e a mochila cheia não perde nada", () => {
    const many = Array.from({ length: ITEMS_MAX }, (_, i) => ({ name: `Item ${i}`, qty: 1 }));
    expect(stash([], many, ctx.newId)).toHaveLength(ITEMS_MAX);
    expect(stash([], [...many, { name: "Gota d'água", qty: 1 }], ctx.newId)).toBeNull();
    for (let i = 0; i < ITEMS_MAX; i += 20) act(LIA, { t: "item.por", sheetId: aurora, items: many.slice(i, i + 20) });
    act(TEO, { t: "item.por", sheetId: brom, items: [POTION] });
    expect(refuse(TEO, { t: "item.passar", sheetId: brom, itemId: packOf(TEO)[0]!.id, qty: 1, toId: aurora })).toMatch(/cheia/);
    expect(packOf(TEO)[0]!.qty).toBe(2);
  });
  it("só o dono e o mestre mexem", () => {
    act(LIA, { t: "item.por", sheetId: aurora, items: [WAND] });
    const itemId = packOf(LIA)[0]!.id;
    const tries: Command[] = [
      { t: "item.por", sheetId: aurora, items: [POTION] },
      { t: "item.mudar", sheetId: aurora, itemId, to: { qty: 9 } },
      { t: "item.tirar", sheetId: aurora, itemId },
      { t: "item.usar", sheetId: aurora, itemId },
      { t: "item.passar", sheetId: aurora, itemId, qty: 1, toId: brom },
    ];
    for (const cmd of tries) refuse(TEO, cmd);
    act(GM, { t: "item.mudar", sheetId: aurora, itemId, to: { charges: { left: 3, max: 7 }, note: "emprestada" } });
    expect(packOf(LIA)[0]).toMatchObject({ qty: 1, charges: { left: 3, max: 7 }, note: "emprestada" });
    act(LIA, { t: "item.mudar", sheetId: aurora, itemId, to: { note: null, charges: null } });
    expect(packOf(LIA)[0]).toEqual({ id: itemId, name: "Varinha de teia", qty: 1 });
    act(LIA, { t: "item.tirar", sheetId: aurora, itemId });
    expect("items" in sheetOf(LIA).data).toBe(false);
  });
  it("quem não pode ler a ficha não vê a mochila", () => {
    act(LIA, { t: "item.por", sheetId: aurora, items: [WAND] });
    expect(JSON.stringify(viewFor(state, TEO))).not.toContain("Varinha");
    expect(JSON.stringify(viewFor(state, LIA))).toContain("Varinha");
  });
  it("o montador aberto não desfaz o que o mestre entregou nesse meio-tempo", () => {
    const draft = sheetOf(LIA).data;
    act(GM, { t: "item.entregar", sheetIds: [aurora], items: [WAND] });
    act(LIA, { t: "ficha.salvar", sheetId: aurora, data: { ...draft, notes: "x" } });
    expect(packOf(LIA).map((i) => i.name)).toEqual(["Varinha de teia"]);
  });
  it("a ficha trazida de outra mesa chega com a mochila, com códigos novos", () => {
    const data = { ...draftCharacter("Nova", "anao", "clerigo", "#43a047"), items: [{ id: "velho", ...POTION }, { id: "velho", ...WAND }] };
    act(GM, { t: "ficha.salvar", data });
    const ids = packOf(GM).map((i) => i.id);
    expect(new Set(ids).size).toBe(2);
    expect(ids).not.toContain("velho");
  });
});

describe("usar, passar e entregar", () => {
  const hurt = (who: string, by: number) => act(GM, { t: "ficha.pv", sheetId: sheetOf(who).id, delta: -by });
  it("a poção rola, cura e gasta uma; o mestre desfaz e ela volta", () => {
    act(LIA, { t: "item.por", sheetId: aurora, items: [POTION] });
    const drink: Command = { t: "item.usar", sheetId: aurora, itemId: packOf(LIA)[0]!.id };
    expect(refuse(LIA, drink)).toMatch(/todos os PV/);
    hurt(LIA, 5);
    const hp = sheetOf(LIA).data.hp;
    const [roll, heal] = act(LIA, drink);
    expect(roll).toMatchObject({ text: "bebeu Poção de cura", roll: { total: 8 }, fx: { part: "cura", form: "aura" } });
    expect(heal).toMatchObject({ kind: "cura", delta: 5, of: roll!.id });
    expect(sheetOf(LIA).data.hp).toBe(hp + 5);
    expect(packOf(LIA)[0]!.qty).toBe(1);
    expect(refuse(LIA, { t: "pv.desfazer", ids: [heal!.id] })).toMatch(/já foi desfeito/);
    act(GM, { t: "pv.desfazer", ids: [heal!.id] });
    expect([sheetOf(LIA).data.hp, packOf(LIA)[0]!.qty]).toEqual([hp, 2]);
  });
  it("quem caiu não bebe sozinho, mas o colega dá; quem morreu não volta", () => {
    act(LIA, { t: "item.por", sheetId: aurora, items: [POTION] });
    act(TEO, { t: "item.por", sheetId: brom, items: [POTION] });
    hurt(TEO, sheetOf(TEO).data.hp);
    expect(refuse(TEO, { t: "item.usar", sheetId: brom, itemId: packOf(TEO)[0]!.id })).toMatch(/não bebe sozinho/);
    const [line] = act(LIA, { t: "item.usar", sheetId: aurora, itemId: packOf(LIA)[0]!.id, forId: brom });
    expect(line).toMatchObject({ who: "Aurora", text: "deu Poção de cura a Brom", fx: { form: "toque" } });
    expect(sheetOf(TEO).data.hp).toBe(8);
    hurt(TEO, 8);
    act(GM, { t: "morte.marcar", sheetId: brom, ok: 0, fail: 3 });
    expect(refuse(LIA, { t: "item.usar", sheetId: aurora, itemId: packOf(LIA)[0]!.id, forId: brom })).toMatch(/quem morreu/);
    expect(packOf(LIA)[0]!.qty).toBe(1);
  });
  it("tocha gasta sem rolar, corda não se gasta", () => {
    act(LIA, { t: "item.por", sheetId: aurora, items: [{ name: "Tocha", qty: 1, once: true }, { name: "Corda", qty: 1 }] });
    const [torch, rope] = packOf(LIA);
    expect(act(LIA, { t: "item.usar", sheetId: aurora, itemId: torch!.id })[0]).toMatchObject({ who: "Aurora", text: "usou Tocha." });
    expect(refuse(LIA, { t: "item.usar", sheetId: aurora, itemId: rope!.id })).toMatch(/não se gasta/);
    expect(packOf(LIA)).toEqual([rope]);
  });
  it("passar adiante leva a carga e a anotação", () => {
    act(LIA, { t: "item.por", sheetId: aurora, items: [{ ...WAND, charges: { left: 2, max: 7 } }, POTION] });
    const [wand, potion] = packOf(LIA);
    act(LIA, { t: "item.passar", sheetId: aurora, itemId: wand!.id, qty: 1, toId: brom });
    expect(act(LIA, { t: "item.passar", sheetId: aurora, itemId: potion!.id, qty: 1, toId: brom })[0]).toMatchObject({ kind: "tesouro", text: "deu Poção de cura a Brom." });
    expect(packOf(TEO).map(({ id: _, ...i }) => i)).toEqual([{ ...WAND, charges: { left: 2, max: 7 } }, { ...POTION, qty: 1 }]);
    expect(packOf(LIA)).toEqual([{ ...potion, qty: 1 }]);
    expect(refuse(LIA, { t: "item.passar", sheetId: aurora, itemId: potion!.id, qty: 1, toId: aurora })).toMatch(/não encontrada/);
  });
  it("o tesouro cai na mochila de cada um e a mesa lê", () => {
    const gold = sheetOf(TEO).data.gold;
    const lines = act(GM, { t: "item.entregar", sheetIds: [aurora, brom], items: [POTION], gold: 50 });
    expect(lines.map((l) => [l.kind, l.who, l.text])).toEqual([["tesouro", "Aurora", "ganhou Poção de cura (2) e 50 PO."], ["tesouro", "Brom", "ganhou Poção de cura (2) e 50 PO."]]);
    expect([packOf(LIA).length, sheetOf(TEO).data.gold]).toEqual([1, gold + 50]);
    act(GM, { t: "item.entregar", sheetIds: [brom], items: [], gold: GOLD_MAX });
    expect(sheetOf(TEO).data.gold).toBe(GOLD_MAX);
    expect(refuse(GM, { t: "item.entregar", sheetIds: [brom], items: [] })).toMatch(/Escolha/);
    expect(refuse(LIA, { t: "item.entregar", sheetIds: [aurora], items: [POTION] })).toMatch(/Só o mestre/);
  });
  it("em segredo, só quem recebe lê", () => {
    const [line] = act(GM, { t: "item.entregar", sheetIds: [aurora], items: [{ name: "Chave de osso", qty: 1 }], quiet: true });
    expect(logFor(line!, false, LIA)?.text).toContain("Chave de osso");
    expect(logFor(line!, true, GM)?.text).toContain("Chave de osso");
    expect(logFor(line!, false, TEO)).toBeNull();
    expect(JSON.stringify(viewFor(state, TEO))).not.toContain("Chave");
  });
});

describe("o que o livro tem", () => {
  const find = (name: string) => BOOK.find((b) => b.name === name)!;
  it("cada entrada cabe na mochila, com nome único", () => {
    expect(BOOK.length).toBeGreaterThan(550);
    expect(new Set(BOOK.map((b) => b.name)).size).toBe(BOOK.length);
    for (const b of BOOK) {
      expect(ITEM_KINDS, b.name).toContain(b.kind);
      for (const i of unpack(b, 2)) expect(ItemSchema.safeParse({ id: "x", ...i }).success, b.name).toBe(true);
    }
  });
  it("as quatro poções de cura sabem o que rolam, e as varinhas quantas cargas têm", () => {
    const heals = BOOK.filter((b) => b.heal);
    expect(heals.map((b) => b.heal)).toEqual(["2d4+2", "4d4+4", "8d4+8", "10d4+20"]);
    for (const b of heals) {
      expect(parseFormula(b.heal!)).not.toBeNull();
      expect(named(b.name)).toEqual(unpack(b)[0]);
    }
    expect(unpack(find("Varinha de bolas de fogo"))[0]!.charges).toEqual({ left: 7, max: 7 });
    expect(unpack(find("Kit de curandeiro"))[0]!.charges).toEqual({ left: 10, max: 10 });
  });
  it("flecha vem de vinte, pacote vem aberto, e tudo que ele traz existe no livro", () => {
    expect(unpack(find("Flecha"), 2)[0]).toEqual({ name: "Flecha", qty: 40, once: true });
    for (const b of BOOK.filter((q) => q.pack)) for (const [name] of b.pack!) expect(find(name), name).toBeDefined();
    expect(ADVENTURE_PACKS.every((p) => find(p.name)?.pack)).toBe(true);
    for (const p of ADVENTURE_PACKS) expect(packItems(p), p.name).toEqual(unpack(find(p.name)));
    for (const u of USEFUL_ITEMS) expect(find(u.gives.name), u.name).toBeDefined();
    expect(packItems(ADVENTURE_PACKS[0]!)).toContainEqual({ name: "Tocha", qty: 10, once: true });
  });
  it("no montador, tirar o pacote devolve só o que ele trouxe", () => {
    const torches = packItems(ADVENTURE_PACKS[0]!);
    const pack = stash(stash([], [named("Tocha", 5)], ctx.newId)!, torches, ctx.newId)!;
    expect(holds(pack, torches)).toBe(true);
    const back = unstash(pack, torches);
    expect(back.map((i) => [i.name, i.qty])).toEqual([["Tocha", 5]]);
    expect(holds(back, torches)).toBe(false);
  });
  it("o que se gasta e o que fica", () => {
    for (const name of ["Tocha", "Poção de voo", "Pergaminho de magia (3º círculo)", "Munição +1", "Óleo de afiar", "Rações (1 dia)"]) expect(usesUp(find(name)), name).toBe(true);
    for (const name of ["Corda de cânhamo (15 m)", "Anel de proteção", "Estojo para mapas ou pergaminhos", "Espada longa"]) expect(usesUp(find(name)), name).toBe(false);
  });
  it("a frase do que se ganhou", () => {
    expect(haul([POTION, { name: "Corda", qty: 1 }], 1500)).toBe("Poção de cura (2), Corda e 1.500 PO");
    expect(haul([], 5)).toBe("5 PO");
  });
  it("ficha com mochila continua cabendo no que o servidor aceita", () => {
    const c = { ...draftCharacter("x", "humano", "bardo", "#43a047"), items: [{ id: "a", ...POTION }] };
    expect(CharacterSchema.parse(c)).toEqual(c);
  });
});
