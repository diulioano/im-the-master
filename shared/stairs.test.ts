/** Escadas ligadas: uma peça passa, o grupo passa, e o que quem joga fica sabendo. */
import { beforeEach, describe, expect, it } from "vitest";
import { draftCharacter } from "./character";
import { blankMap, cellOf, setCells } from "./map";
import { MapFileSchema, mapFileOf, unpackMap } from "./map-file";
import { CommandSchema, addMember, apply, emptyRoom, type Command, type LogEntry, type RoomState } from "./room";
import { exitOf } from "./stairs";
import { viewFor } from "./view";

const [GM, LIA, TEO] = ["mestra", "lia", "teo"];
const W = 20;
let n = 0;
let state: RoomState;
const ctx = { now: 1000, rng: (sides: number) => Math.min(sides, 7), newId: () => `id${++n}`, history: () => [] };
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
const put = (mapId: string, x: number, y: number, what: Extract<Command, { t: "peca.por" }>["what"], hidden = false): string => {
  const before = new Set(Object.keys(state.tokens));
  act(GM, { t: "peca.por", mapId, x, y, what, hidden });
  return Object.keys(state.tokens).find((id) => !before.has(id))!;
};
const sheetOf = (who: string) => Object.values(state.sheets).find((s) => s.ownerId === who)!.id;
const at = (id: string) => [state.tokens[id]!.mapId, state.tokens[id]!.x, state.tokens[id]!.y];
/** Do lado da escada, e não em cima dela. */
const beside = (id: string, stair: string) => {
  const [a, b] = [state.tokens[id]!, state.tokens[stair]!];
  return a.mapId === b.mapId && Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) === 1;
};
const leadsTo = (id: string) => exitOf(state.tokens, state.tokens[id]!)?.id ?? null;

let [lia, teo, up, down] = ["", "", "", ""];
/** Uma folha com dois andares, separados por uma parede em x = 10. O de lá está coberto. */
beforeEach(() => {
  n = 0;
  state = addMember(addMember(emptyRoom("t", "Mesa", "", { userId: GM, name: "Mestra" }), LIA, "Lia"), TEO, "Téo");
  const wall = [...Array(9).keys()].map((y) => y * W + 10);
  const map = blankMap("m", "Torre", W, 9, "p");
  const near = [...Array(W * 9).keys()].filter((c) => c % W <= 10);
  state = {
    ...state,
    activeMapId: "m",
    maps: {
      m: { ...map, terrain: setCells(map.terrain, wall, "r"), height: setCells(map.height, wall, "3"), revealed: setCells(map.revealed, near, "1"), rooms: [{ id: "alto", name: "Andar de cima", cells: [...Array(W * 9).keys()].filter((c) => c % W > 10) }] },
      poro: blankMap("poro", "Porão", 12, 9, "p"),
    },
  };
  act(LIA, { t: "ficha.salvar", data: draftCharacter("Aurora", "elfo", "mago", "#2f6fde") });
  act(TEO, { t: "ficha.salvar", data: draftCharacter("Brom", "humano", "guerreiro", "#e23b3b") });
  lia = put("m", 1, 4, { kind: "personagem", charId: sheetOf(LIA) });
  teo = put("m", 1, 5, { kind: "personagem", charId: sheetOf(TEO) });
  up = put("m", 8, 4, { kind: "objeto", prop: "escadasobe" });
  down = put("m", 15, 4, { kind: "objeto", prop: "escadadesce" });
});
const link = (a = up, b: string | null = down) => act(GM, { t: "escada.ligar", tokenId: a, to: b });
const climb = (who = LIA, id = lia) => act(who, { t: "peca.mover", tokenId: id, x: 8, y: 4 });

describe("passar pela escada", () => {
  it("quem para nela aparece ao lado da outra, e volta do mesmo jeito", () => {
    climb();
    expect(at(lia)).toEqual(["m", 8, 4]);
    act(GM, { t: "peca.mover", tokenId: lia, x: 1, y: 4 });
    link();
    expect(climb().map((l) => l.text)).toEqual(["andou 10,5 m e subiu a escada."]);
    expect(beside(lia, down)).toBe(true);
    expect(act(GM, { t: "peca.mover", tokenId: lia, x: 15, y: 4 }).map((l) => l.text)).toEqual(["andou 1,5 m e desceu a escada."]);
    expect(beside(lia, up)).toBe(true);
  });
  it("só parar conta: passar por cima e mover a mobília não levam ninguém", () => {
    link();
    act(LIA, { t: "peca.mover", tokenId: lia, x: 9, y: 4, via: [2, 3, 4, 5, 6, 7, 8, 9].map((x) => cellOf({ w: W }, x, 4)) });
    expect(at(lia)).toEqual(["m", 9, 4]);
    const chest = put("m", 2, 2, { kind: "objeto", prop: "bau" });
    act(GM, { t: "peca.mover", tokenId: chest, x: 8, y: 4 });
    expect(at(chest)).toEqual(["m", 8, 4]);
  });
  it("ninguém chega em cima de ninguém, e criatura grande só passa se couber", () => {
    link();
    climb();
    climb(TEO, teo);
    expect(beside(teo, down)).toBe(true);
    expect(at(teo)).not.toEqual(at(lia));
    const ogre = put("m", 3, 1, { kind: "monstro", monster: "ogro" });
    act(GM, { t: "peca.mover", tokenId: ogre, x: 7, y: 3 });
    const o = state.tokens[ogre]!;
    expect(o.x).toBeGreaterThan(10);
    const taken = new Set([lia, teo, down].map((id) => cellOf({ w: W }, state.tokens[id]!.x, state.tokens[id]!.y)));
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) expect(taken.has(cellOf({ w: W }, o.x + dx, o.y + dy))).toBe(false);
  });
  it("sem lugar do outro lado, fica na escada", () => {
    link();
    const m = state.maps.m!;
    const around = [...Array(W * 9).keys()].filter((c) => c % W > 10 && c !== cellOf(m, 15, 4));
    state = { ...state, maps: { ...state.maps, m: { ...m, terrain: setCells(m.terrain, around, "r"), height: setCells(m.height, around, "3") } } };
    expect(climb().map((l) => l.text)).toEqual(["andou 10,5 m."]);
    expect(at(lia)).toEqual(["m", 8, 4]);
  });
  it("na escada escondida quem joga pisa sem saber; o mestre passa por ela", () => {
    link();
    act(GM, { t: "peca.editar", tokenId: up, hidden: true });
    expect(climb().map((l) => l.text)).toEqual(["andou 10,5 m."]);
    expect(at(lia)).toEqual(["m", 8, 4]);
    act(GM, { t: "peca.mover", tokenId: teo, x: 8, y: 3 });
    act(GM, { t: "peca.mover", tokenId: lia, x: 7, y: 4 });
    act(GM, { t: "peca.mover", tokenId: teo, x: 8, y: 4 });
    expect(beside(teo, down)).toBe(true);
  });
  it("no combate a vez continua, conta os metros e dá para voltar atrás", () => {
    link();
    act(GM, { t: "iniciativa.rolar", tokenIds: [lia, teo] });
    const turn = state.turn!.order[state.turn!.at]!.tokenId;
    const who = turn === lia ? LIA : TEO;
    const from = at(turn);
    climb(who, turn);
    expect(state.turn!.walk!.meters).toBeGreaterThan(0);
    expect(beside(turn, down)).toBe(true);
    act(who, { t: "peca.voltar", tokenId: turn });
    expect(at(turn)).toEqual(from);
  });
});

describe("ligar", () => {
  it("vale dos dois lados, e cada escada leva a um lugar só", () => {
    link();
    expect([leadsTo(up), leadsTo(down)]).toEqual([down, up]);
    const third = put("m", 3, 7, { kind: "objeto", prop: "caracol" });
    link(third, down);
    expect([leadsTo(up), leadsTo(down), leadsTo(third)]).toEqual([null, third, down]);
    expect(state.tokens[up]!.to).toBeUndefined();
    link(third, null);
    expect([leadsTo(down), leadsTo(third)]).toEqual([null, null]);
    climb();
    expect(at(lia)).toEqual(["m", 8, 4]);
  });
  it("recusa o que não é escada, e quem joga não liga", () => {
    const chest = put("m", 2, 2, { kind: "objeto", prop: "bau" });
    expect(refuse(GM, { t: "escada.ligar", tokenId: up, to: chest })).toMatch(/não é uma escada/);
    expect(refuse(GM, { t: "escada.ligar", tokenId: up, to: up })).toMatch(/a ela mesma/);
    expect(refuse(LIA, { t: "escada.ligar", tokenId: up, to: down })).toMatch(/Só o mestre/);
    expect(refuse(LIA, { t: "escada.grupo", tokenId: up })).toMatch(/Só o mestre/);
  });
  it("apagada, solta a outra; devolvida, liga de novo", () => {
    link();
    act(GM, { t: "peca.tirar", tokenIds: [down] });
    expect(leadsTo(up)).toBe(null);
    climb();
    expect(at(lia)).toEqual(["m", 8, 4]);
    act(GM, { t: "devolver", id: state.gone.at(-1)!.id });
    expect(leadsTo(up)).toBe(down);
  });
  it("só o mestre sabe aonde ela leva", () => {
    link();
    expect(viewFor(state, GM)!.stairs).toEqual([{ id: up, mapId: "m", name: "Escada que sobe", room: "", to: down }, { id: down, mapId: "m", name: "Escada que desce", room: "Andar de cima", to: up }]);
    for (const view of [viewFor(state, LIA)!, viewFor(state, GM, { asPlayer: true })!, viewFor(state, GM, { stage: true })!]) {
      expect(view.stairs).toEqual([]);
      expect(JSON.stringify(view)).not.toContain(`"${down}"`);
    }
  });
  it("vai no arquivo do mapa, e a que sai em outro mapa chega solta", () => {
    link();
    const spiral = put("m", 3, 7, { kind: "objeto", prop: "caracol" });
    link(spiral, put("poro", 5, 4, { kind: "objeto", prop: "caracol" }));
    const file = MapFileSchema.parse(JSON.parse(JSON.stringify(mapFileOf(viewFor(state, GM)!))));
    const { tokens } = unpackMap(file, ctx.newId);
    const all = Object.fromEntries(tokens.map((t) => [t.id, t]));
    const by = (look: string) => tokens.find((t) => t.look === look)!;
    expect(exitOf(all, by("escadasobe"))?.id).toBe(by("escadadesce").id);
    expect(by("caracol").to).toBeUndefined();
  });
});

describe("levar o grupo", () => {
  it("no mesmo mapa, todos passam, de onde estiverem", () => {
    link();
    expect(act(GM, { t: "escada.grupo", tokenId: up }).map((l) => [l.text, l.audience])).toEqual([["O grupo subiu a escada.", "todos"]]);
    expect(at(lia)).not.toEqual(at(teo));
    for (const id of [lia, teo]) expect(state.tokens[id]!.x).toBeGreaterThan(10);
    expect(state.activeMapId).toBe("m");
  });
  it("quem para na escada de outro mapa espera; o mestre leva todos, e a mesa vai junto", () => {
    const far = put("poro", 5, 4, { kind: "objeto", prop: "escadasobe" });
    link(up, far);
    expect(climb().map((l) => l.text)).toEqual(["andou 10,5 m até a escada."]);
    expect(at(lia)).toEqual(["m", 8, 4]);
    act(GM, { t: "escada.grupo", tokenId: up });
    expect(state.activeMapId).toBe("poro");
    for (const id of [lia, teo]) expect(beside(id, far)).toBe(true);
    expect(viewFor(state, TEO)!.tokens.map((t) => t.id).sort()).toEqual([lia, teo].sort());
  });
  it("sem ligação, sem gente ou sem lugar, diz por quê", () => {
    expect(refuse(GM, { t: "escada.grupo", tokenId: up })).toMatch(/Ligue a outra ponta/);
    link();
    act(GM, { t: "peca.tirar", tokenIds: [lia, teo] });
    expect(refuse(GM, { t: "escada.grupo", tokenId: up })).toMatch(/Não há personagem/);
  });
});
