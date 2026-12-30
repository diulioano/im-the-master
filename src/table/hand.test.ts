/** De quem é a vez nesta tela, quanto a peça anda e quem joga depois. */
import { beforeEach, describe, expect, it } from "vitest";
import { draftCharacter } from "../../shared/character";
import { blankMap } from "../../shared/map";
import { CommandSchema, addMember, apply, emptyRoom, type Command, type RoomState } from "../../shared/room";
import { viewFor } from "../../shared/view";
import { handOf, nextUp, paceOf, rowsOf, speedOf } from "./hand";

const [GM, LIA, TEO] = ["mestra", "lia", "teo"];
let n = 0;
let dice: number[] = [];
let state: RoomState;
const ctx = { now: 1, rng: (sides: number) => dice.shift() ?? Math.min(sides, 7), newId: () => `id${++n}`, history: () => [] };
const act = (who: string, cmd: Command) => {
  const r = apply(state, who, CommandSchema.parse(cmd), ctx);
  if (!r.ok) throw new Error(r.error);
  state = r.state;
};
const put = (x: number, y: number, what: Extract<Command, { t: "peca.por" }>["what"], hidden = false): string => {
  const before = new Set(Object.keys(state.tokens));
  act(GM, { t: "peca.por", mapId: "m", x, y, what, hidden });
  return Object.keys(state.tokens).find((id) => !before.has(id))!;
};
const charId = (who: string) => Object.values(state.sheets).find((s) => s.ownerId === who)!.id;
const see = (who: string) => viewFor(state, who)!;
const tokenOf = (who: string, id: string) => see(who).tokens.find((t) => t.id === id)!;
const hand = (who: string, ...picked: string[]) => handOf(see(who), who === GM, picked.map((id) => tokenOf(who, id)))?.id;
const pace = (who: string, dash = false, ...picked: string[]) => {
  const p = paceOf(see(who), who === GM, picked.map((id) => tokenOf(who, id)), dash);
  return p && { id: p.token.id, speed: p.speed, left: p.left, go: p.go };
};

let lia: string;
let teo: string;
let foe: string;
beforeEach(() => {
  [n, dice] = [0, []];
  state = addMember(addMember(emptyRoom("t", "Mesa", "", { userId: GM, name: "Mestra" }), LIA, "Lia"), TEO, "Téo");
  state = { ...state, activeMapId: "m", maps: { m: { ...blankMap("m", "Folha", 20, 9, "p"), revealed: "1".repeat(180) } } };
  act(LIA, { t: "ficha.salvar", data: draftCharacter("Aurora", "elfo", "mago", "#2f6fde") });
  act(TEO, { t: "ficha.salvar", data: draftCharacter("Brom", "anao", "guerreiro", "#e23b3b") });
  lia = put(1, 4, { kind: "personagem", charId: charId(LIA) });
  teo = put(2, 6, { kind: "personagem", charId: charId(TEO) });
  foe = put(9, 4, { kind: "monstro", monster: "lobo" });
});
/** Lia, lobo, Téo. */
const fight = () => {
  dice = [20, 10, 2];
  act(GM, { t: "iniciativa.rolar", tokenIds: [lia, foe, teo] });
};
const next = () => act(GM, { t: "iniciativa.proximo" });

describe("de quem é o bilhete da vez", () => {
  it("cada jogador recebe o seu, na vez dele", () => {
    expect(hand(LIA)).toBeUndefined();
    fight();
    expect([hand(LIA), hand(TEO)]).toEqual([lia, undefined]);
    next();
    expect([hand(LIA), hand(TEO)]).toEqual([undefined, undefined]);
    next();
    expect([hand(LIA), hand(TEO)]).toEqual([undefined, teo]);
  });
  it("o mestre tem o dos monstros; o de um jogador, só escolhendo a peça", () => {
    fight();
    expect([hand(GM), hand(GM, foe), hand(GM, lia), hand(GM, lia, foe)]).toEqual([undefined, undefined, lia, undefined]);
    next();
    expect([hand(GM), hand(GM, lia)]).toEqual([foe, foe]);
  });
  it("monstro que o jogador não vê não vira bilhete nem próximo da fila", () => {
    act(GM, { t: "peca.editar", tokenId: foe, hidden: true });
    fight();
    expect(nextUp(see(LIA))?.id).toBe(teo);
    expect(nextUp(see(GM))?.id).toBe(foe);
    next();
    // A vez é de alguém escondido: dizer quem vem depois contaria onde ele está na ordem.
    expect(nextUp(see(TEO))).toBeNull();
  });
});

describe("quem joga depois", () => {
  it("pula o monstro caído, não o personagem no chão", () => {
    fight();
    expect(nextUp(see(LIA))?.id).toBe(foe);
    act(GM, { t: "pv", tokenIds: [foe, teo], delta: -99 });
    expect(nextUp(see(LIA))?.id).toBe(teo);
  });
  it("sozinho na ordem não tem próximo", () => {
    act(GM, { t: "iniciativa.rolar", tokenIds: [lia] });
    expect(nextUp(see(LIA))).toBeNull();
  });
});

describe("quanto anda", () => {
  it("na vez, o que falta; a disparada dobra", () => {
    fight();
    expect(pace(LIA)).toEqual({ id: lia, speed: 9, left: 9, go: true });
    act(LIA, { t: "peca.mover", tokenId: lia, x: 5, y: 4 });
    expect(pace(LIA)).toMatchObject({ left: 3 });
    expect(pace(LIA, true)).toMatchObject({ speed: 18, left: 12 });
    act(LIA, { t: "peca.mover", tokenId: lia, x: 12, y: 4 });
    // Passou do limite: o site avisa em vermelho, e não pinta mais chão.
    expect(pace(LIA)).toMatchObject({ left: 0 });
  });
  it("fora da vez dá para marcar o caminho, sem andar", () => {
    fight();
    expect(pace(TEO)).toBeNull();
    expect(pace(TEO, true, teo)).toEqual({ id: teo, speed: 7.5, left: 7.5, go: false });
    // A peça do vizinho não é dele para planejar.
    expect(pace(TEO, false, lia)).toBeNull();
  });
  it("sem combate, quem joga anda com a peça que escolheu", () => {
    expect(pace(LIA)).toBeNull();
    expect(pace(LIA, false, lia)).toMatchObject({ id: lia, go: true });
    expect(pace(GM, false, foe)).toBeNull();
  });
  it("movimento travado prende o jogador, não o mestre", () => {
    fight();
    act(GM, { t: "mesa.editar", locked: true });
    expect(pace(LIA)).toBeNull();
    next();
    expect(pace(GM)).toEqual({ id: foe, speed: 12, left: 12, go: true });
  });
  it("com outra peça na mão, o clique do mestre no chão não move a da vez", () => {
    fight();
    next();
    expect(pace(GM, false, teo)).toBeNull();
    expect(pace(GM, false, foe)).toMatchObject({ id: foe });
  });
  it("no chão ninguém anda", () => {
    fight();
    act(GM, { t: "pv", tokenIds: [lia], delta: -99 });
    expect(hand(LIA)).toBe(lia);
    expect(pace(LIA)).toBeNull();
  });
  it("o deslocamento de outro jogador só aparece para quem vê a ficha dele", () => {
    expect(speedOf(see(LIA), tokenOf(LIA, teo))).toBeUndefined();
    expect(speedOf(see(GM), tokenOf(GM, teo))).toBe(7.5);
  });
});

describe("com o que ataca", () => {
  it("as armas da ficha, e o ataque de magia para quem conjura", () => {
    const rows = rowsOf(see(LIA), tokenOf(LIA, lia));
    expect(rows.at(-1)).toMatchObject({ name: "Magia", strike: "magia", tokenId: lia, damage: "" });
    expect(rowsOf(see(TEO), tokenOf(TEO, teo)).some((r) => r.name === "Magia")).toBe(false);
  });
  it("o monstro que a mesa vê não entrega o que sabe fazer", () => {
    expect(rowsOf(see(GM), tokenOf(GM, foe)).map((r) => r.name)).toEqual(["Mordida"]);
    expect(rowsOf(see(LIA), tokenOf(LIA, foe))).toEqual([]);
  });
});
