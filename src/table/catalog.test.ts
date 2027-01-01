/** O que cada pessoa consegue achar. A busca é mais um lugar por onde um segredo do mestre poderia escapar. */
import { beforeEach, describe, expect, it } from "vitest";
import { draftCharacter } from "../../shared/character";
import { parseFormula } from "../../shared/dice";
import { blankMap } from "../../shared/map";
import { CommandSchema, addMember, apply, emptyRoom, type Command, type RoomState } from "../../shared/room";
import { MONSTER_IDS, NPC_IDS, PROP_IDS } from "../../shared/srd";
import { viewFor } from "../../shared/view";
import { bookOf, catalogOf, diceIn, openingPiles, searchPiles, type Found } from "./catalog";
import type { Rule } from "../../shared/book";
import type { BookItem } from "../../shared/items";
import items from "../../shared/items.gen.json";
import rules from "../../shared/rules.gen.json";
import spells from "../../shared/spells.gen.json";
import type { Spell } from "../../shared/spells";
import { rank } from "./search";

const [GM, LIA, TEO] = ["mestra", "lia", "teo"];
let n = 0;
let state: RoomState;
const ctx = { now: 1, rng: (sides: number) => Math.min(sides, 7), newId: () => `id${++n}`, history: () => [] };
const act = (who: string, cmd: Command) => {
  const r = apply(state, who, CommandSchema.parse(cmd), ctx);
  if (!r.ok) throw new Error(r.error);
  state = r.state;
};
const put = (x: number, y: number, what: Extract<Command, { t: "peca.por" }>["what"], hidden?: boolean): string => {
  const before = new Set(Object.keys(state.tokens));
  act(GM, { t: "peca.por", mapId: "m", x, y, what, ...(hidden === undefined ? {} : { hidden }) });
  return Object.keys(state.tokens).find((id) => !before.has(id))!;
};
const charId = (who: string) => Object.values(state.sheets).find((s) => s.ownerId === who)!.id;
const find = (who: string, picked: string[] = [], opts: { asPlayer?: boolean } = {}) => {
  const view = viewFor(state, who, opts)!;
  return catalogOf(view, { gm: who === GM && !opts.asPlayer, picked: view.tokens.filter((t) => picked.includes(t.id)), ready: who === GM, playing: false, flat: false });
};
const names = (all: Found[]) => all.map((f) => f.name);
const text = (all: Found[]) => JSON.stringify(all);
const first = (who: string, q: string, picked?: string[]) => searchPiles(find(who, picked), q)[0]?.items[0];

let wolf: string;
beforeEach(() => {
  n = 0;
  state = addMember(addMember(emptyRoom("t", "Mesa", "", { userId: GM, name: "Mestra" }), LIA, "Lia"), TEO, "Téo");
  const map = { ...blankMap("m", "Covil do dragão", 20, 9, "p"), revealed: "1".repeat(180), rooms: [{ id: "r1", name: "Sala do traidor", cells: [0, 1, 2] }] };
  state = { ...state, activeMapId: "m", maps: { m: map, outro: blankMap("outro", "Final secreto", 10, 10, "p") } };
  act(LIA, { t: "ficha.salvar", data: draftCharacter("Aurora", "elfo", "mago", "#2f6fde") });
  act(TEO, { t: "ficha.salvar", data: draftCharacter("Brom", "anao", "guerreiro", "#e23b3b") });
  put(1, 4, { kind: "personagem", charId: charId(LIA) });
  wolf = put(9, 4, { kind: "monstro", monster: "lobo" });
});

describe("o que o jogador acha", () => {
  it("ataques, perícias e resistências dele, já com a conta feita", () => {
    const perc = first(LIA, "perc")!;
    expect(perc).toMatchObject({ name: "Percepção", kind: "perícia", act: { do: "rolar", label: "Percepção" } });
    expect(first(LIA, "adaga")).toMatchObject({ kind: "ataque", act: { do: "atacar" } });
    expect(first(LIA, "res des")).toMatchObject({ name: "Resistência de Destreza", act: { do: "rolar", label: "Resistência de Destreza" } });
    for (const f of find(LIA)) if (f.act?.do === "rolar") expect(parseFormula(f.act.formula), f.name).not.toBeNull();
  });
  it("nada do que está escondido: nem monstro, nem sala, nem nome de mapa", () => {
    const all = text(find(LIA));
    for (const secret of ["Lobo", "Sala do traidor", "Covil do dragão", "Final secreto", "Pôr no mapa", "Pedir o teste"]) expect(all).not.toContain(secret);
    expect(find(LIA).some((f) => ["por", "sala", "mapa", "pedir", "condicao", "ferramenta"].includes(f.act?.do ?? ""))).toBe(false);
  });
  it("o monstro à vista aparece, sem vida nem CA", () => {
    act(GM, { t: "peca.editar", tokenId: wolf, hidden: false });
    const f = first(LIA, "lobo")!;
    expect(f).toMatchObject({ name: "Lobo", kind: "no mapa", act: { do: "peca", tokenId: wolf } });
    expect(f.text).toBeUndefined();
    expect(f.value).toBeUndefined();
  });
  it("mímico com cara de baú não aparece como criatura", () => {
    const m = put(5, 5, { kind: "monstro", monster: "mimico" }, false);
    act(GM, { t: "peca.editar", tokenId: m, look: "bau", name: "Baú" });
    expect(find(LIA).some((f) => f.id === `peca:${m}`)).toBe(false);
    expect(find(GM).some((f) => f.id === `peca:${m}`)).toBe(true);
  });
  it("a ficha de outro jogador não vira ataque nem perícia dele", () => {
    expect(names(find(LIA)).filter((x) => x === "Percepção")).toHaveLength(1);
    expect(text(find(LIA))).not.toContain("Brom");
  });
});

describe("o que o mestre acha", () => {
  it("tudo o que pode pôr no mapa", () => {
    const all = find(GM);
    const put = all.flatMap((f) => (f.act?.do === "por" ? [f.act.what] : []));
    expect(put).toHaveLength(MONSTER_IDS.length + NPC_IDS.length + PROP_IDS.length);
    // "Urso" sozinho só traz urso; quem quer a coruja escreve mais um pouco.
    expect(rank("urso", all, 4).every((f) => f.name.startsWith("Urso"))).toBe(true);
    expect(first(GM, "urso coruja")).toMatchObject({ name: "Urso-coruja", act: { do: "por", what: { kind: "monstro", monster: "urso" } } });
    expect(first(GM, "tiefling")).toMatchObject({ kind: "gente", act: { do: "por", what: { kind: "npc" } } });
    expect(first(GM, "draconato")).toMatchObject({ kind: "gente", act: { do: "por", what: { kind: "npc" } } });
    expect(first(GM, "ferreiro")).toMatchObject({ name: "Ferreiro anão", act: { do: "por", what: { kind: "npc", npc: "ferreiro" } } });
  });
  it("sala, mapa e peça escondida", () => {
    expect(first(GM, "traidor")).toMatchObject({ act: { do: "sala", roomId: "r1" }, verb: "Cobrir" });
    expect(first(GM, "secreto")).toMatchObject({ act: { do: "mapa", mapId: "outro" } });
    expect(first(GM, "lobo")).toMatchObject({ kind: "no mapa", text: "CA 13, 11 de 11 PV, escondido dos jogadores." });
  });
  it("condição vai para quem está escolhido; sem ninguém, é só para ler", () => {
    expect(first(GM, "caido")?.act).toBeUndefined();
    expect(first(GM, "caido", [wolf])).toMatchObject({ verb: "Pôr em Lobo", act: { do: "condicao", condition: "caido" } });
    act(GM, { t: "peca.editar", tokenId: wolf, conditions: ["caido"] });
    expect(first(GM, "caido", [wolf])?.verb).toBe("Tirar de Lobo");
  });
  it("os ataques da peça escolhida, seja monstro ou personagem", () => {
    expect(first(GM, "mordida")).toBeUndefined();
    expect(first(GM, "mordida", [wolf])).toMatchObject({ kind: "ataque de Lobo", act: { do: "atacar", row: { tokenId: wolf } } });
    const aurora = Object.values(state.tokens).find((t) => t.name === "Aurora")!.id;
    expect(first(GM, "adaga", [aurora])?.kind).toBe("ataque de Aurora");
  });
  it("espiando como jogador, só o que o jogador acharia", () => {
    const all = text(find(GM, [], { asPlayer: true }));
    for (const secret of ["Lobo", "Sala do traidor", "Final secreto", "Pôr no mapa"]) expect(all).not.toContain(secret);
  });
  it("nada na busca apaga nem encerra", () => {
    for (const who of [GM, LIA]) for (const f of find(who, [wolf])) expect(`${f.name} ${f.verb ?? ""}`).not.toMatch(/apagar|encerrar|tirar do mapa/i);
  });
});

describe("a gaveta", () => {
  it("cada linha tem um nome só dela", () => {
    for (const who of [GM, LIA, TEO]) {
      const ids = find(who).map((f) => f.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
  it("abre no que costuma vir: o último usado e, para quem joga, o que dá para fazer na vez", () => {
    const all = find(LIA);
    const [next] = openingPiles(all, [], false);
    expect(names(next!.items).slice(-6)).toEqual(["Disparada", "Esquivar", "Desengajar", "Ajudar", "Esconder-se", "Preparar uma ação"]);
    const again = openingPiles(all, ["regra:Esquivar", "sumiu"], false);
    expect(again.map((p) => p.title)).toEqual(["Usado há pouco", "Dá para fazer na sua vez"]);
    expect(names(again[0]!.items)).toEqual(["Esquivar"]);
    expect(names(again[1]!.items)).not.toContain("Esquivar");
  });
  it("para o mestre, as salas ainda cobertas", () => {
    expect(names(openingPiles(find(GM), [], true)[0]!.items)).not.toContain("Sala do traidor");
    act(GM, { t: "nevoa", mapId: "m", cells: [0, 1, 2], revealed: false });
    expect(names(openingPiles(find(GM), [], true)[0]!.items)).toContain("Sala do traidor");
  });
  it("dados escritos viram uma rolagem; número solto, não", () => {
    expect(diceIn("2d6 + 3")).toMatchObject({ act: { do: "rolar", formula: "2d6+3" } });
    expect(diceIn("d20")).not.toBeNull();
    for (const q of ["12", "druida", "2d", "", "0 pv"]) expect(diceIn(q), q).toBeNull();
    expect(searchPiles(find(LIA), "1d8")[0]?.items[0]?.id).toBe("dados");
  });
});

describe("o livro", () => {
  const shelf = { spells: spells as unknown as Spell[], items: items as unknown as BookItem[], rules: rules as Rule[] };
  const book = { [GM]: bookOf({ ...shelf, gm: true }), [LIA]: bookOf({ ...shelf, gm: false }) };
  const search = (who: string, q: string) => searchPiles(find(who), q, undefined, book[who]);
  const top = (who: string, q: string) => search(who, q).find((p) => p.title === "No livro")?.items[0];

  it("acha magia, item e pedaço de regra pelo nome, em português ou em inglês", () => {
    expect(top(LIA, "bola de fogo")).toMatchObject({ name: "Bola de fogo", kind: "magia", value: "3º", act: { do: "ler" } });
    expect(top(LIA, "fireball")?.name).toBe("Bola de fogo");
    expect(top(LIA, "manto de protec")).toMatchObject({ kind: "item mágico", act: { do: "ler", page: { of: "item" } } });
    expect(top(LIA, "agarrar")).toMatchObject({ name: "Agarrar", kind: "Realizando um ataque", act: { do: "ler", page: { of: "regra", name: "Realizando um ataque" } } });
    expect(top(LIA, "sufoc")?.name).toBe("Sufocamento");
  });
  it("a ficha inteira do monstro é só do mestre, na busca e na peça", () => {
    expect(top(GM, "ogro")).toMatchObject({ kind: "ficha de monstro", act: { do: "ler", page: { of: "monstro", id: "ogro" } } });
    expect(JSON.stringify(book[LIA])).not.toContain('"monstro"');
    expect(find(GM).find((f) => f.id === `peca:${wolf}`)?.page).toEqual({ of: "monstro", id: "lobo" });
    expect(find(LIA).some((f) => f.page)).toBe(false);
  });
  it("o que é da mesa vem antes, e um parecido não passa na frente de quem tem o nome certo", () => {
    expect(search(LIA, "furtividade")[0]!.items[0]).toMatchObject({ name: "Furtividade", kind: "perícia" });
    const web = search(LIA, "teia");
    expect(web[0]).toMatchObject({ title: "No livro" });
    expect(web[0]!.items[0]!.name).toBe("Teia");
    expect(web[1]!.items.map((f) => f.name)).toContain("Impedido");
  });
  it("cada página tem um endereço só", () => {
    expect(new Set(book[GM]!.map((f) => f.id)).size).toBe(book[GM]!.length);
  });
});
