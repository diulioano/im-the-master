/** Monstros em bando, com número, e a criatura que o mestre mexeu. */
import { beforeEach, describe, expect, it } from "vitest";
import { draftCharacter } from "./character";
import { FoeAttackSchema, acOf, asInBook, attacksOf, spotsFor } from "./foes";
import { blankMap, cellOf, setCells, type GameMap } from "./map";
import { CommandSchema, TOKENS_MAX, addMember, apply, emptyRoom, type Command, type RoomState } from "./room";
import { MONSTER_IDS, monsterOf } from "./srd";
import { logFor, viewFor } from "./view";

const [GM, LIA] = ["mestra", "lia"];
let n = 0;
let state: RoomState;
const ctx = { now: 1000, rng: (sides: number) => Math.min(sides, 7), newId: () => `id${++n}` };
const act = (cmd: Command, who = GM) => {
  const r = apply(state, who, CommandSchema.parse(cmd), ctx);
  if (!r.ok) throw new Error(r.error);
  state = r.state;
  return r.log;
};
const refuse = (cmd: Command): string => {
  const r = apply(state, GM, cmd, ctx);
  if (r.ok) throw new Error(`deveria recusar ${cmd.t}`);
  return r.error;
};
const goblins = (x: number, y: number, count?: number, hidden?: boolean) => act({ t: "peca.por", mapId: "m", x, y, what: { kind: "monstro", monster: "goblin" }, ...(count ? { count } : {}), ...(hidden === undefined ? {} : { hidden }) });
const names = () => Object.values(state.tokens).map((t) => t.name);
const named = (name: string) => Object.values(state.tokens).find((t) => t.name === name)!;

beforeEach(() => {
  n = 0;
  state = addMember(emptyRoom("t", "Mesa", "", { userId: GM, name: "Mestra" }), LIA, "Lia");
  state = { ...state, activeMapId: "m", maps: { m: { ...blankMap("m", "Folha", 20, 9, "p"), revealed: "1".repeat(180) } } };
});

describe("bando", () => {
  it("um só fica sem número; o segundo faz do primeiro o 1", () => {
    goblins(1, 1);
    expect(names()).toEqual(["Goblin"]);
    goblins(3, 1);
    goblins(5, 1);
    expect(names().sort()).toEqual(["Goblin 1", "Goblin 2", "Goblin 3"]);
  });

  it("quem os jogadores já conhecem não muda de nome na frente deles", () => {
    goblins(1, 1, undefined, false);
    goblins(3, 1, 2);
    expect(names().sort()).toEqual(["Goblin", "Goblin 2", "Goblin 3"]);
  });

  it("vários de uma vez, cada um no seu quadrado, e o número que vagou é usado de novo", () => {
    goblins(5, 4, 6);
    const spots = Object.values(state.tokens).map((t) => `${t.x},${t.y}`);
    expect(new Set(spots).size).toBe(6);
    expect(names()).toEqual([1, 2, 3, 4, 5, 6].map((i) => `Goblin ${i}`));
    act({ t: "peca.tirar", tokenIds: [named("Goblin 2").id] });
    goblins(12, 4, 2);
    expect(names().sort()).toEqual([1, 2, 3, 4, 5, 6, 7].map((i) => `Goblin ${i}`));
  });

  it("Lobo atroz e o Goblin com nome próprio não entram na conta", () => {
    act({ t: "peca.por", mapId: "m", x: 1, y: 1, what: { kind: "monstro", monster: "goblin" } });
    act({ t: "peca.editar", tokenId: named("Goblin").id, name: "Goblin chefe" });
    goblins(4, 4);
    expect(names().sort()).toEqual(["Goblin", "Goblin chefe"]);
  });

  it("não atravessa parede nem porta fechada, não sobe muro e não para na lava", () => {
    // Uma cela de 3×3, com a porta fechada à direita e um quadrado de lava dentro.
    const m: GameMap = blankMap("m", "Cela", 9, 9, "p");
    const ring = [...Array(25).keys()].map((i) => cellOf(m, 2 + (i % 5), 2 + Math.floor(i / 5))).filter((c) => [2, 6].includes(c % 9) || [2, 6].includes(Math.floor(c / 9)));
    const door = cellOf(m, 6, 4);
    const wall = ring.filter((c) => c !== door);
    m.terrain = setCells(setCells(m.terrain, wall, "#"), [cellOf(m, 3, 3)], "l");
    m.height = setCells(m.height, wall, "3");
    const shut = { x: 6, y: 4, size: 1, kind: "objeto", look: "porta" };
    expect(spotsFor(m, [shut], 4, 4, 1, 12)).toHaveLength(8);
    // Aberta, os quatro que sobram saem por ela.
    expect(spotsFor(m, [{ ...shut, open: true }], 4, 4, 1, 12)).toHaveLength(12);
    // Quem clica na lava quer na lava. Dentro da parede, não cabe ninguém.
    expect(spotsFor(m, [shut], 3, 3, 1, 12)).toHaveLength(9);
    expect(spotsFor(m, [], 2, 2, 1, 3)).toEqual([]);
    // Peça grande precisa de quatro quadrados livres.
    expect(spotsFor(m, [shut], 4, 4, 2, 12)).toHaveLength(1);
  });

  it("se não cabe, avisa quantos cabem e não põe nenhum", () => {
    const m = state.maps.m!;
    act({ t: "mapa.pintar", mapId: "m", cells: [...Array(180).keys()].filter((c) => c % m.w > 1), terrain: "#" });
    act({ t: "mapa.pintar", mapId: "m", cells: [...Array(180).keys()].filter((c) => Math.floor(c / m.w) > 1), terrain: "#" });
    expect(refuse({ t: "peca.por", mapId: "m", x: 0, y: 0, what: { kind: "monstro", monster: "goblin" }, count: 6 })).toBe("Aqui só cabem 4. Escolha um lugar mais aberto.");
    expect(names()).toEqual([]);
  });

  it("o bando conta para o limite de peças do mapa", () => {
    const one = { id: "x", mapId: "m", x: 0, y: 0, size: 1 as const, kind: "objeto" as const, look: "bau", name: "Baú", hidden: false, conditions: [] };
    state = { ...state, tokens: Object.fromEntries(Array.from({ length: TOKENS_MAX - 2 }, (_, i) => [`x${i}`, { ...one, id: `x${i}` }])) };
    expect(refuse({ t: "peca.por", mapId: "m", x: 9, y: 4, what: { kind: "npc", npc: "guarda" }, count: 3 })).toMatch(/Limite/);
  });
});

describe("ajuste de uma criatura", () => {
  const MAUL = { name: "Martelada", hit: 7, dmg: "2d8+4", type: "concussão", strike: "impacto" as const };

  it("todos os ataques do bestiário passam no molde, sem mudar nada", () => {
    for (const id of MONSTER_IDS) {
      const { attacks } = monsterOf(id);
      const read = attacks.map((a) => FoeAttackSchema.parse(a));
      expect(asInBook(read as typeof attacks, id), id).toBe(true);
    }
  });

  it("muda PV, CA e ataques só dela, e volta ao livro", () => {
    goblins(5, 4, 2);
    const [a, b] = [named("Goblin 1").id, named("Goblin 2").id];
    act({ t: "peca.ajustar", tokenId: a, maxHp: 30, ac: 18, attacks: [MAUL] });
    expect(state.tokens[a]).toMatchObject({ hp: 30, maxHp: 30, ac: 18, attacks: [MAUL] });
    expect(acOf(state.tokens[b]!)).toBe(monsterOf("goblin").ac);
    expect(attacksOf(state.tokens[b]!)).toBe(monsterOf("goblin").attacks);
    act({ t: "peca.ajustar", tokenId: a, maxHp: 7, ac: null, attacks: null });
    expect(state.tokens[a]).toEqual({ ...state.tokens[b], id: a, name: "Goblin 1", x: 5, y: 4 });
  });

  it("salvar com o que o livro já diz não guarda cópia", () => {
    goblins(5, 4);
    const { id } = named("Goblin");
    act({ t: "peca.ajustar", tokenId: id, maxHp: 7, ac: 15, attacks: monsterOf("goblin").attacks.map((a) => ({ ...a })) });
    expect(state.tokens[id]).not.toHaveProperty("ac");
    expect(state.tokens[id]).not.toHaveProperty("attacks");
  });

  it("quem já apanhou guarda os PV que tem, até onde cabem", () => {
    goblins(5, 4);
    const { id } = named("Goblin");
    act({ t: "pv", tokenIds: [id], delta: -3 });
    act({ t: "peca.ajustar", tokenId: id, maxHp: 20 });
    expect(state.tokens[id]).toMatchObject({ hp: 4, maxHp: 20 });
    act({ t: "peca.ajustar", tokenId: id, maxHp: 2 });
    expect(state.tokens[id]).toMatchObject({ hp: 2, maxHp: 2 });
  });

  it("a dica do mestre usa a CA nova, e gente ganha CA e ataque", () => {
    goblins(5, 4, undefined, false);
    act({ t: "peca.por", mapId: "m", x: 9, y: 4, what: { kind: "npc", npc: "guarda" } });
    const { id } = named("Goblin");
    const swing = () => logFor(act({ t: "rolar", formula: "1d20+5", label: "Ataque com Adaga", tokenId: named("Guarda").id, attack: { part: "golpe", strike: "corte", targetId: id } })[0]!, true)?.hint;
    expect(swing()).toBe("CA 15: erra");
    act({ t: "peca.ajustar", tokenId: id, ac: 11 });
    expect(swing()).toBe("CA 11: acerta");
    act({ t: "peca.ajustar", tokenId: named("Guarda").id, maxHp: 11, ac: 16, attacks: [MAUL] });
    expect(acOf(named("Guarda"))).toBe(16);
  });

  it("os jogadores não recebem nada do ajuste, e só criatura do mestre se ajusta", () => {
    goblins(5, 4, undefined, false);
    const { id } = named("Goblin");
    const before = JSON.stringify(viewFor(state, LIA));
    act({ t: "peca.ajustar", tokenId: id, maxHp: 77, ac: 19, attacks: [MAUL] });
    expect(JSON.stringify(viewFor(state, LIA))).toBe(before);
    expect(viewFor(state, GM)!.tokens[0]).toMatchObject({ maxHp: 77, ac: 19, attacks: [MAUL] });
    act({ t: "ficha.salvar", data: draftCharacter("Aurora", "elfo", "mago", "#2f6fde") }, LIA);
    act({ t: "peca.por", mapId: "m", x: 1, y: 1, what: { kind: "personagem", charId: Object.keys(state.sheets)[0]! } });
    expect(refuse({ t: "peca.ajustar", tokenId: named("Aurora").id, ac: 12 })).toMatch(/Só monstro/);
  });

  it("dano que não se lê não passa", () => {
    for (const dmg of ["2d7", "muito", "1d6;"]) expect(FoeAttackSchema.safeParse({ ...MAUL, dmg }).success, dmg).toBe(false);
    expect(FoeAttackSchema.safeParse({ ...MAUL, dmg: "" }).success).toBe(true);
  });
});
