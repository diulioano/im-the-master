/** De quem é a vez nesta tela, quanto a peça anda e quem joga depois. */
import { beforeEach, describe, expect, it } from "vitest";
import { draftCharacter } from "../../shared/character";
import { blankMap } from "../../shared/map";
import { CommandSchema, addMember, apply, emptyRoom, type Command, type RoomState } from "../../shared/room";
import { logFor, viewFor, type LogView } from "../../shared/view";
import { callOf } from "./bell";
import { handOf, inDark, momentOf, nextUp, paceOf, rowsOf, speedOf } from "./hand";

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

describe("quem fica fora do combate por estar no breu", () => {
  const dark = () => act(GM, { t: "luz", mapId: "m", cells: Array.from({ length: 180 }, (_, c) => c), dark: true });
  const names = (who: string) => inDark(see(who)).map((t) => t.name);

  it("o mestre já mostrou e ninguém do grupo enxerga até lá", () => {
    const far = put(18, 4, { kind: "monstro", monster: "goblin" });
    expect(names(GM)).toEqual([]);
    dark();
    // O lobo está ao alcance da visão no escuro da elfa; o goblin, não.
    expect(names(GM)).toEqual(["Goblin"]);
    act(GM, { t: "peca.mover", tokenId: far, x: 8, y: 4 });
    expect(names(GM)).toEqual([]);
  });
  it("escondido, coberto pela névoa e caído não contam: nesses o mestre não mostrou ninguém", () => {
    dark();
    put(18, 1, { kind: "monstro", monster: "goblin" }, true);
    put(16, 1, { kind: "monstro", monster: "orc" });
    const down = put(18, 7, { kind: "monstro", monster: "kobold" });
    expect(names(GM)).toEqual(["Orc", "Kobold"]);
    act(GM, { t: "pv", tokenIds: [down], delta: -99 });
    act(GM, { t: "nevoa", mapId: "m", cells: [20 + 16], revealed: false });
    expect(names(GM)).toEqual([]);
  });
  it("jogador não fica sabendo", () => {
    put(18, 4, { kind: "monstro", monster: "goblin" });
    dark();
    expect([names(LIA), names(TEO)]).toEqual([[], []]);
  });
});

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

describe("quem está fora agora", () => {
  it("joga pela mão do mestre, sem ele precisar escolher a peça", () => {
    fight();
    const now = (online: string[]) => handOf(see(GM), true, [], online)?.id;
    expect(now([GM, LIA, TEO])).toBeUndefined();
    expect(now([GM, TEO])).toBe(lia);
    expect(paceOf(see(GM), true, [], false, [GM, TEO])?.go).toBe(true);
  });
  it("não muda nada para os outros jogadores", () => {
    fight();
    expect(handOf(see(TEO), false, [], [GM, TEO])).toBeNull();
  });
});

describe("o que chama cada pessoa quando ela está em outra janela", () => {
  const call = (who: string, letter?: LogView) => callOf(see(who), letter)?.text ?? null;
  const keyOf = (who: string) => callOf(see(who), undefined)?.key;

  it("fora do combate e sem ninguém esperando, nada", () => {
    expect([call(GM), call(LIA)]).toEqual([null, null]);
    expect(momentOf(see(LIA))).toBe("");
  });
  it("a vez chama quem joga, e quem vem depois já se prepara", () => {
    fight();
    expect([call(LIA), call(TEO), call(GM)]).toEqual(["É a sua vez!", null, null]);
    next();
    expect([call(LIA), call(TEO), call(GM)]).toEqual([null, "Você é o próximo", "Vez de Lobo"]);
  });
  it("cada vez é um chamado novo, mesmo sendo a mesma pessoa", () => {
    fight();
    const first = keyOf(LIA);
    next(), next(), next();
    expect(call(LIA)).toBe("É a sua vez!");
    expect(keyOf(LIA)).not.toBe(first);
  });
  it("vez de quem está escondido não chama ninguém nem entrega quem é", () => {
    act(GM, { t: "peca.editar", tokenId: foe, hidden: true });
    fight();
    next();
    expect([call(LIA), call(TEO)]).toEqual([null, null]);
  });
  it("o teste pedido passa na frente da vez, e o mestre sabe quando todos rolaram", () => {
    fight();
    act(GM, { t: "teste.pedir", what: { kind: "pericia", skill: "percepcao" }, ids: [charId(LIA), charId(TEO)], secret: false });
    expect([call(LIA), call(TEO), call(GM)]).toEqual(["Role: Percepção", "Role: Percepção", null]);
    act(LIA, { t: "teste.rolar", sheetId: charId(LIA) });
    expect([call(LIA), call(GM)]).toEqual(["É a sua vez!", null]);
    act(TEO, { t: "teste.rolar", sheetId: charId(TEO) });
    expect(call(GM)).toBe("Todos rolaram: Percepção");
  });
  it("o dano em quem se concentra chama o dono, e mais ninguém", () => {
    act(LIA, { t: "concentrar", tokenId: lia, spell: "Teia" });
    expect(call(LIA)).toBeNull();
    act(GM, { t: "pv", tokenIds: [lia], delta: -3 });
    expect([call(LIA), call(TEO), call(GM)]).toEqual(["Role a concentração", null, null]);
    const due = tokenOf(LIA, lia).focus!.due![0]!.id;
    act(LIA, { t: "concentrar.rolar", tokenId: lia, of: due });
    expect(call(LIA)).toBeNull();
  });
  it("mão levantada chama o mestre, na ordem da fila", () => {
    act(TEO, { t: "mao", up: true });
    act(LIA, { t: "mao", up: true });
    expect([call(GM), call(LIA)]).toEqual(["Téo quer falar", null]);
  });
  it("bilhete diz de quem é, nunca o que está escrito", () => {
    const r = apply(state, GM, { t: "bilhete", to: LIA, text: "O guarda mente." }, ctx);
    if (!r.ok) throw new Error(r.error);
    const line = logFor(r.log[0]!, false, LIA)!;
    expect(call(LIA, line)).toBe("Bilhete de Mestra");
    fight();
    expect(call(LIA, line)).toBe("É a sua vez!");
  });
});
