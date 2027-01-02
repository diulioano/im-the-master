/** Combate com reforço, testes pedidos, luz, mão levantada, relógio e resumo. */
import { beforeEach, describe, expect, it } from "vitest";
import { derive, draftCharacter } from "./character";
import { focusLost } from "./focus";
import { DARKVISION, LAMP, PITCH, shadeFor } from "./light";
import { METERS_PER_TILE, blankMap, cellOf, setCells } from "./map";
import { CommandSchema, addMember, apply, emptyRoom, removeMember, tokenVisible, type Command, type LogEntry, type RoomState } from "./room";
import { MONSTERS, MONSTER_IDS } from "./srd";
import { MONSTER_SAVES } from "./trial";
import { logFor, viewFor } from "./view";

const [GM, LIA, TEO] = ["mestra", "lia", "teo"];
let n = 0;
let dice: number[] = [];
let log: LogEntry[] = [];
let state: RoomState;
const ctx = { now: 1000, rng: (sides: number) => dice.shift() ?? Math.min(sides, 7), newId: () => `id${++n}`, history: () => log };

const act = (who: string, cmd: Command): LogEntry[] => {
  const r = apply(state, who, CommandSchema.parse(cmd), ctx);
  if (!r.ok) throw new Error(r.error);
  state = r.state;
  log.push(...r.log);
  return r.log;
};
const refuse = (who: string, cmd: Command): string => {
  const r = apply(state, who, cmd, ctx);
  if (r.ok) throw new Error(`deveria recusar ${cmd.t}`);
  return r.error;
};
const W = 30;
const put = (x: number, y: number, what: Extract<Command, { t: "peca.por" }>["what"], hidden = false): string => {
  const before = new Set(Object.keys(state.tokens));
  act(GM, { t: "peca.por", mapId: "m", x, y, what, hidden });
  return Object.keys(state.tokens).find((id) => !before.has(id))!;
};
const sheetOf = (who: string) => Object.values(state.sheets).find((s) => s.ownerId === who)!;
const sees = (who: string, tokenId: string) => viewFor(state, who)!.tokens.some((t) => t.id === tokenId);

let lia: string;
let teo: string;
/** Folha lisa de 30×9, toda à vista. Lia é elfa, Téo é humano. */
beforeEach(() => {
  n = 0;
  dice = [];
  log = [];
  state = addMember(addMember(emptyRoom("t", "Mesa", "", { userId: GM, name: "Mestra" }), LIA, "Lia"), TEO, "Téo");
  const map = blankMap("m", "Folha", W, 9, "p");
  state = { ...state, activeMapId: "m", maps: { m: { ...map, revealed: "1".repeat(W * 9) } } };
  act(LIA, { t: "ficha.salvar", data: draftCharacter("Aurora", "elfo", "mago", "#2f6fde") });
  act(TEO, { t: "ficha.salvar", data: draftCharacter("Brom", "humano", "guerreiro", "#e23b3b") });
  lia = put(1, 4, { kind: "personagem", charId: sheetOf(LIA).id });
  teo = put(2, 4, { kind: "personagem", charId: sheetOf(TEO).id });
  log = [];
});
const darken = () => act(GM, { t: "luz", mapId: "m", cells: [...Array(W * 9).keys()], dark: true });

describe("inspiração", () => {
  const give = (who: string, on = true) => act(GM, { t: "inspirar", sheetId: sheetOf(who).id, on });
  const has = (who: string, eyes = GM) => viewFor(state, eyes)!.sheets.find((s) => s.ownerId === who)!.inspired === true;

  it("o mestre dá, a mesa toda sabe, e só cabe uma", () => {
    expect(give(LIA).map((l) => `${l.who} ${l.text}`)).toEqual(["Aurora ganhou Inspiração."]);
    expect([has(LIA), has(LIA, LIA), has(LIA, TEO), has(TEO)]).toEqual([true, true, true, false]);
    expect(give(LIA)).toEqual([]);
    expect(give(LIA, false).map((l) => l.text)).toEqual(["ficou sem a Inspiração."]);
    expect(has(LIA)).toBe(false);
    expect(refuse(LIA, { t: "inspirar", sheetId: sheetOf(LIA).id, on: true })).toMatch(/Só o mestre/);
  });
  it("sai junto com o d20, diz de onde veio, e não sai duas vezes", () => {
    give(LIA);
    const goblin = put(5, 4, { kind: "monstro", monster: "goblin" });
    dice = [4, 17];
    const roll: Command = { t: "rolar", formula: "1d20+4", label: "Ataque com Adaga", advantage: "vantagem", inspired: true, attack: { part: "golpe", strike: "estocada", targetId: goblin } };
    const [line] = act(LIA, roll);
    expect(line).toMatchObject({ text: "Ataque com Adaga em Goblin (com Inspiração)", roll: { total: 21, advantage: "vantagem" } });
    expect(has(LIA)).toBe(false);
    expect(refuse(LIA, roll)).toMatch(/já foi gasta/);
  });
  it("vale no teste pedido, na concentração e contra a morte; quem não tem é recusado", () => {
    act(GM, { t: "teste.pedir", what: { kind: "pericia", skill: "percepcao" }, ids: [sheetOf(LIA).id] });
    const ask: Command = { t: "teste.rolar", sheetId: sheetOf(LIA).id, advantage: "vantagem", inspired: true };
    expect(refuse(LIA, ask)).toMatch(/já foi gasta/);
    give(LIA);
    expect(act(LIA, ask)[0]!.text).toBe("Percepção (com Inspiração)");
    expect(has(LIA)).toBe(false);

    give(LIA);
    act(LIA, { t: "concentrar", tokenId: lia, spell: "Teia" });
    act(LIA, { t: "ficha.pv", sheetId: sheetOf(LIA).id, delta: -1 });
    const of = state.tokens[lia]!.focus!.due[0]!.id;
    expect(act(LIA, { t: "concentrar.rolar", tokenId: lia, of, inspired: true })[0]!.text).toMatch(/\(com Inspiração\)$/);
    expect(has(LIA)).toBe(false);

    give(LIA);
    act(LIA, { t: "ficha.pv", sheetId: sheetOf(LIA).id, delta: -7 });
    expect(act(LIA, { t: "morte.rolar", sheetId: sheetOf(LIA).id, inspired: true })[0]!.text).toMatch(/\(com Inspiração\)$/);
    expect(has(LIA)).toBe(false);
  });
  it("o mestre só gasta a da peça com que rola, e editar a ficha não a apaga", () => {
    give(TEO);
    expect(refuse(GM, { t: "rolar", formula: "1d20", tokenId: lia, inspired: true })).toMatch(/já foi gasta/);
    act(TEO, { t: "ficha.salvar", sheetId: sheetOf(TEO).id, data: { ...sheetOf(TEO).data, notes: "x" } });
    expect(has(TEO)).toBe(true);
    act(GM, { t: "rolar", formula: "1d20", tokenId: teo, inspired: true });
    expect(has(TEO)).toBe(false);
  });
});

describe("peças de todo tamanho", () => {
  it("a enorme posta na beirada encosta nela em vez de sobrar para fora", () => {
    const at = (id: string) => [state.tokens[id]!.x, state.tokens[id]!.y, state.tokens[id]!.size];
    expect(at(put(W - 1, 8, { kind: "monstro", monster: "adult-red-dragon" }))).toEqual([W - 3, 6, 3]);
    expect(at(put(W - 1, 0, { kind: "monstro", monster: "ogro" }))).toEqual([W - 2, 0, 2]);
    expect(at(put(10, 3, { kind: "monstro", monster: "hydra" }))).toEqual([10, 3, 3]);
    expect(at(put(W - 1, 8, { kind: "monstro", monster: "roc" }))).toEqual([W - 4, 5, 4]);
  });
  it("lanterna e lareira iluminam e se apagam como a tocha", () => {
    darken();
    const lamp = put(12, 4, { kind: "objeto", prop: "lareira" });
    const under = () => shadeFor(state, "m", "mestre")![cellOf({ w: W }, 13, 4)];
    expect(under()).toBe("0");
    act(GM, { t: "tocha", tokenId: lamp, lit: false });
    expect(under()).not.toBe("0");
  });
});

describe("combate em andamento", () => {
  it("reforço entra pela iniciativa dele, sem mexer na rodada nem em quem joga", () => {
    const [a, b, c] = [put(5, 1, { kind: "monstro", monster: "goblin" }), put(6, 1, { kind: "monstro", monster: "zumbi" }), put(7, 1, { kind: "monstro", monster: "lobo" })];
    dice = [15, 5]; // goblin 17, zumbi 3
    act(GM, { t: "iniciativa.rolar", tokenIds: [a, b] });
    act(GM, { t: "iniciativa.proximo" });
    act(GM, { t: "iniciativa.proximo" });
    act(GM, { t: "iniciativa.proximo" });
    expect(state.turn).toMatchObject({ at: 1, round: 2 });
    dice = [8]; // lobo 10: antes do zumbi, que está jogando
    act(GM, { t: "iniciativa.entrar", tokenIds: [c, a] });
    expect(state.turn!.order.map((e) => [e.tokenId, e.init])).toEqual([[a, 17], [c, 10], [b, 3]]);
    expect(state.turn).toMatchObject({ at: 2, round: 2 });
    expect(refuse(GM, { t: "iniciativa.entrar", tokenIds: [c] })).toMatch(/Já está/);
  });
  it("no empate, quem já estava joga antes", () => {
    const [a, b] = [put(5, 1, { kind: "monstro", monster: "goblin" }), put(6, 1, { kind: "monstro", monster: "goblin" })];
    dice = [10];
    act(GM, { t: "iniciativa.rolar", tokenIds: [a] });
    dice = [10];
    act(GM, { t: "iniciativa.entrar", tokenIds: [b] });
    expect(state.turn!.order.map((e) => e.tokenId)).toEqual([a, b]);
    expect(state.turn!.at).toBe(0);
  });
  it("sem combate não há onde entrar", () => {
    expect(refuse(GM, { t: "iniciativa.entrar", tokenIds: [lia] })).toMatch(/Ninguém rolou/);
  });
  it("monstro caído perde a vez; personagem a 0 PV, não", () => {
    const foe = put(5, 1, { kind: "monstro", monster: "goblin" });
    dice = [20, 10, 2];
    act(GM, { t: "iniciativa.rolar", tokenIds: [lia, foe, teo] });
    act(GM, { t: "pv", tokenIds: [foe], delta: -50 });
    act(GM, { t: "pv", tokenIds: [teo], delta: -sheetOf(TEO).data.hp });
    act(GM, { t: "iniciativa.proximo" });
    expect(state.turn!.order[state.turn!.at]!.tokenId).toBe(teo);
    act(GM, { t: "iniciativa.proximo" });
    expect(state.turn).toMatchObject({ at: 0, round: 2 });
  });
  it("com todos no chão, passar a vez não trava", () => {
    const foe = put(5, 1, { kind: "monstro", monster: "goblin" });
    act(GM, { t: "iniciativa.rolar", tokenIds: [foe] });
    act(GM, { t: "pv", tokenIds: [foe], delta: -50 });
    act(GM, { t: "iniciativa.proximo" });
    expect(state.turn).toMatchObject({ at: 0, round: 2 });
  });
});

describe("a vez de cada um", () => {
  const playing = () => state.turn!.order[state.turn!.at]!.tokenId;
  const cell = (x: number, y: number) => cellOf({ w: W }, x, y);
  let foe: string;
  /** Lia, goblin, Téo. */
  const fight = () => {
    foe = put(9, 4, { kind: "monstro", monster: "goblin" });
    dice = [20, 10, 2];
    act(GM, { t: "iniciativa.rolar", tokenIds: [lia, foe, teo] });
    expect(playing()).toBe(lia);
  };

  it("quem joga passa a própria vez, e só ela", () => {
    fight();
    expect(refuse(TEO, { t: "iniciativa.proximo", from: lia })).toMatch(/Ainda não/);
    expect(refuse(TEO, { t: "iniciativa.proximo" })).toMatch(/Ainda não/);
    act(LIA, { t: "iniciativa.proximo", from: lia });
    expect(playing()).toBe(foe);
    expect(refuse(LIA, { t: "iniciativa.proximo" })).toMatch(/Ainda não/);
  });
  it("mestre e jogador clicando juntos passam uma vez só", () => {
    fight();
    act(LIA, { t: "iniciativa.proximo", from: lia });
    act(GM, { t: "iniciativa.proximo", from: lia });
    act(LIA, { t: "iniciativa.proximo", from: lia });
    expect(playing()).toBe(foe);
    act(GM, { t: "iniciativa.encerrar" });
    act(GM, { t: "iniciativa.proximo", from: foe });
    expect(refuse(LIA, { t: "iniciativa.proximo" })).toMatch(/Ninguém rolou/);
  });
  it("o mestre volta uma vez passada sem querer, até a primeira", () => {
    fight();
    act(GM, { t: "pv", tokenIds: [foe], delta: -50 });
    for (let i = 0; i < 2; i++) act(GM, { t: "iniciativa.proximo" });
    expect(state.turn).toMatchObject({ at: 0, round: 2 });
    act(GM, { t: "iniciativa.anterior" });
    expect(state.turn).toMatchObject({ at: 2, round: 1 });
    act(GM, { t: "iniciativa.anterior" });
    // O goblin caiu: voltar também pula quem não joga.
    expect(state.turn).toMatchObject({ at: 0, round: 1 });
    expect(refuse(GM, { t: "iniciativa.anterior" })).toMatch(/começou/);
  });
  it("os passos se somam na vez, pelo caminho andado, e zeram quando ela passa", () => {
    fight();
    act(LIA, { t: "peca.mover", tokenId: lia, x: 1, y: 2 });
    expect(state.turn!.walk).toEqual({ x: 1, y: 4, meters: 3 });
    const via = [cell(2, 1), cell(3, 2), cell(3, 3)];
    const [line] = act(LIA, { t: "peca.mover", tokenId: lia, x: 3, y: 3, via });
    expect(line!.text).toBe("andou 4,5 m.");
    expect(state.turn!.walk).toEqual({ x: 1, y: 4, meters: 7.5 });
    // Fora da vez, ninguém gasta o passo de quem joga.
    act(TEO, { t: "peca.mover", tokenId: teo, x: 2, y: 5 });
    expect(state.turn!.walk!.meters).toBe(7.5);
    act(GM, { t: "iniciativa.entrar", tokenIds: [put(20, 4, { kind: "monstro", monster: "orc" })] });
    expect(state.turn!.walk!.meters).toBe(7.5);
    act(LIA, { t: "iniciativa.proximo" });
    expect(state.turn).not.toHaveProperty("walk");
  });
  it("caminho com buraco, ou que não chega, vale a linha reta", () => {
    fight();
    for (const via of [[], [cell(4, 4)], [cell(2, 3)], [cell(2, 3), cell(3, 4), cell(5, 4)], [3599]]) {
      const [line] = act(LIA, { t: "peca.mover", tokenId: lia, x: 4, y: 4, via });
      expect(line!.text).toBe("andou 4,5 m.");
      act(LIA, { t: "peca.mover", tokenId: lia, x: 1, y: 4 });
    }
  });
  it("voltar devolve a peça e o passo; o mestre pode por ela, o vizinho não", () => {
    fight();
    expect(refuse(LIA, { t: "peca.voltar", tokenId: lia })).toMatch(/Não tem passo/);
    act(LIA, { t: "peca.mover", tokenId: lia, x: 5, y: 4 });
    act(LIA, { t: "peca.mover", tokenId: lia, x: 5, y: 6 });
    expect(refuse(TEO, { t: "peca.voltar", tokenId: lia })).toMatch(/Não tem passo/);
    expect(refuse(LIA, { t: "peca.voltar", tokenId: teo })).toMatch(/Não tem passo/);
    const [line] = act(LIA, { t: "peca.voltar", tokenId: lia });
    expect([line!.kind, line!.audience]).toEqual(["movimento", "todos"]);
    expect(state.tokens[lia]).toMatchObject({ x: 1, y: 4 });
    expect(state.turn).not.toHaveProperty("walk");
    act(LIA, { t: "peca.mover", tokenId: lia, x: 5, y: 4 });
    act(GM, { t: "mesa.editar", locked: true });
    expect(refuse(LIA, { t: "peca.voltar", tokenId: lia })).toMatch(/travou/);
    act(GM, { t: "peca.voltar", tokenId: lia });
    expect(state.tokens[lia]).toMatchObject({ x: 1, y: 4 });
  });
  it("os passos só chegam a quem move a peça", () => {
    fight();
    act(LIA, { t: "peca.mover", tokenId: lia, x: 5, y: 4 });
    expect([LIA, GM, TEO].map((who) => viewFor(state, who)!.turn!.walk?.meters)).toEqual([6, 6, undefined]);
    act(LIA, { t: "iniciativa.proximo" });
    act(GM, { t: "peca.mover", tokenId: foe, x: 12, y: 4 });
    expect([LIA, GM, TEO].map((who) => viewFor(state, who)!.turn!.walk?.meters)).toEqual([undefined, 4.5, undefined]);
    expect(viewFor(state, GM, { asPlayer: true })!.turn).not.toHaveProperty("walk");
  });
  it("monstro escondido que volta não conta nada à mesa", () => {
    fight();
    act(GM, { t: "peca.editar", tokenId: foe, hidden: true });
    act(LIA, { t: "iniciativa.proximo" });
    act(GM, { t: "peca.mover", tokenId: foe, x: 12, y: 4 });
    const [line] = act(GM, { t: "peca.voltar", tokenId: foe });
    expect(logFor(line!, false)).toBeNull();
  });
  it("quem jogava saiu do mapa: a vez seguinte começa sem passo gasto", () => {
    fight();
    act(LIA, { t: "peca.mover", tokenId: lia, x: 5, y: 4 });
    act(GM, { t: "peca.tirar", tokenIds: [teo] });
    expect(state.turn!.walk!.meters).toBe(6);
    act(GM, { t: "peca.tirar", tokenIds: [lia] });
    expect(playing()).toBe(foe);
    expect(state.turn).not.toHaveProperty("walk");
  });
});

describe("pedir teste", () => {
  const ask = (o: Partial<Extract<Command, { t: "teste.pedir" }>> = {}) => act(GM, { t: "teste.pedir", what: { kind: "pericia", skill: "percepcao" }, ids: [sheetOf(LIA).id, sheetOf(TEO).id], ...o });

  it("cada um recebe o seu, rola uma vez, e o mestre junta tudo", () => {
    ask({ dc: 12 });
    expect(viewFor(state, LIA)!.trial!.seats).toEqual([{ id: sheetOf(LIA).id, name: "Aurora" }]);
    expect(JSON.stringify(viewFor(state, LIA)!.trial)).not.toContain("12");
    expect(refuse(LIA, { t: "teste.rolar", sheetId: sheetOf(TEO).id })).toMatch(/não é sua/);
    dice = [15];
    const [line] = act(LIA, { t: "teste.rolar", sheetId: sheetOf(LIA).id });
    expect(line).toMatchObject({ who: "Aurora", text: "Percepção", audience: "todos" });
    expect(logFor(line!, false)).not.toHaveProperty("hint");
    expect(logFor(line!, true)!.hint).toBe("CD 12: passa");
    expect(viewFor(state, LIA)!.trial).toBeNull();
    expect(viewFor(state, GM)!.trial!.seats.map((s) => s.ok)).toEqual([true, undefined]);
    expect(refuse(LIA, { t: "teste.rolar", sheetId: sheetOf(LIA).id })).toMatch(/já foi rolado/);
  });
  it("teste escondido: quem rolou não recebe o número", () => {
    ask({ secret: true });
    const [line] = act(TEO, { t: "teste.rolar", sheetId: sheetOf(TEO).id });
    expect(logFor(line!, false, TEO)).toBeNull();
    expect(viewFor(state, GM)!.trial!.seats[1]!.total).toBe(line!.roll!.total);
  });
  it("na resistência o monstro rola na hora, só para o mestre", () => {
    const foe = put(5, 4, { kind: "monstro", monster: "dragao" }, true);
    dice = [10];
    const lines = ask({ what: { kind: "resistencia", ability: "con" }, ids: [foe, lia], dc: 17, of: "rolagem" });
    expect(viewFor(state, GM)!.trial).toMatchObject({ of: "rolagem", seats: [{ id: foe, total: 17, ok: true }, { id: sheetOf(LIA).id }] });
    expect(lines.map((l) => logFor(l, false))).toEqual([null]);
    expect(JSON.stringify(viewFor(state, LIA)!.trial)).not.toContain(foe);
  });
  it("perícia não chama monstro, e recolhido não rola mais", () => {
    const foe = put(5, 4, { kind: "monstro", monster: "goblin" });
    expect(refuse(GM, { t: "teste.pedir", what: { kind: "pericia", skill: "percepcao" }, ids: [foe] })).toMatch(/Escolha/);
    ask();
    act(GM, { t: "teste.encerrar" });
    expect(refuse(LIA, { t: "teste.rolar", sheetId: sheetOf(LIA).id })).toMatch(/recolheu/);
  });
  it("a Destreza da tabela de resistências confere com a do bestiário", () => {
    // Quem tem proficiência na resistência soma mais que o modificador. Os da base trazem a conta pronta.
    for (const m of MONSTER_IDS) expect([m, MONSTER_SAVES[m].des]).toEqual([m, m === "dragao" ? 3 : (MONSTERS[m].saves?.[1] ?? MONSTERS[m].dex)]);
    expect(MONSTER_IDS.filter((m) => MONSTER_SAVES[m].des < MONSTERS[m].dex)).toEqual([]);
    expect([MONSTERS.assassin.dex, MONSTER_SAVES.assassin.des]).toEqual([3, 6]);
  });
});

describe("concentração", () => {
  const cast = (spell: string, who = LIA) => act(who, { t: "efeito", name: spell, kind: "natureza", form: "area", verb: "lançou", focus: spell, ...(who === GM ? { tokenId: lia } : {}) });
  const focus = (who: string, tokenId = lia) => viewFor(state, who)!.tokens.find((t) => t.id === tokenId)!.focus;
  const hurt = (tokenId: string, delta: number) => act(GM, { t: "pv", tokenIds: [tokenId], delta })[0]!.id;
  /** Com vida de sobra: aqui ninguém quer cair antes da hora. */
  const sturdy = () => (state = { ...state, sheets: { ...state.sheets, [sheetOf(LIA).id]: { ...sheetOf(LIA), data: { ...sheetOf(LIA).data, tempHp: 200 } } } });

  it("lançar marca a magia, e lançar outra larga a primeira à vista de todos", () => {
    expect(cast("Teia").map((l) => l.text)).toEqual(["lançou Teia."]);
    expect(focus(TEO)).toEqual({ spell: "Teia" });
    expect(state.tokens[lia]!.conditions).toEqual(["concentrando"]);
    // A mesma magia, de novo: o dano da esfera rola a cada rodada sem recomeçar nada.
    expect(cast("Teia")).toHaveLength(1);
    const lines = act(LIA, { t: "rolar", formula: "2d6", label: "Dano de Esfera", attack: { part: "dano", strike: "magia", focus: "Esfera flamejante" } });
    expect(lines.at(-1)).toMatchObject({ who: "Aurora", text: "parou de se concentrar em Teia.", audience: "todos" });
    expect(focus(LIA)).toEqual({ spell: "Esfera flamejante" });
  });
  it("cada golpe cobra um teste: CD 10, ou metade do dano se for mais", () => {
    sturdy();
    expect(hurt(lia, -5) && focus(GM)).toBeUndefined();
    cast("Teia");
    const [a, b] = [hurt(lia, -5), hurt(lia, -31)];
    act(GM, { t: "pv", tokenIds: [lia], delta: 3 });
    expect(focus(LIA)).toEqual({ spell: "Teia", due: [{ id: a, dc: 10 }, { id: b, dc: 15 }] });
    expect(focus(GM)).toEqual(focus(LIA));
    // O colega sabe da magia. O teste é assunto de quem rola.
    expect(focus(TEO)).toEqual({ spell: "Teia" });
  });
  it("passou, a magia fica; falhou, ela acaba", () => {
    sturdy();
    cast("Teia");
    const [a, b] = [hurt(lia, -5), hurt(lia, -60)];
    dice = [15];
    expect(act(LIA, { t: "concentrar.rolar", tokenId: lia, of: a })[0]!.text).toBe("Concentração em Teia, CD 10: manteve");
    expect(focus(LIA)!.due).toEqual([{ id: b, dc: 30 }]);
    expect(refuse(LIA, { t: "concentrar.rolar", tokenId: lia, of: a })).toMatch(/já foi rolado/);
    dice = [20];
    // 20 natural não salva resistência: vale a soma.
    expect(act(GM, { t: "concentrar.rolar", tokenId: lia, of: b })[0]!.text).toBe("Concentração em Teia, CD 30: perdeu");
    expect(state.tokens[lia]).not.toHaveProperty("focus");
    expect(state.tokens[lia]!.conditions).toEqual([]);
  });
  it("dano desfeito leva o teste junto", () => {
    sturdy();
    cast("Teia");
    const [a, b] = [hurt(lia, -5), hurt(lia, -8)];
    act(GM, { t: "pv.desfazer", ids: [a] });
    expect(focus(LIA)!.due).toEqual([{ id: b, dc: 10 }]);
  });
  it("quem joga e anota o próprio dano também deve o teste; quem cai, não", () => {
    cast("Teia");
    act(LIA, { t: "ficha.pv", sheetId: sheetOf(LIA).id, delta: -1 });
    expect(focus(LIA)!.due).toHaveLength(1);
    act(LIA, { t: "ficha.pv", sheetId: sheetOf(LIA).id, delta: -90 });
    expect(focus(LIA)!.due).toHaveLength(1);
    const t = viewFor(state, LIA)!.tokens.find((q) => q.id === lia)!;
    expect(focusLost(t)).toBe("caiu");
    expect(focusLost({ down: false, conditions: ["concentrando", "paralisado"] })).toBe("paralisado");
    expect(focusLost({ down: true, conditions: [] })).toBeNull();
  });
  it("de monstro, a mesa vê que ele se concentra, não em quê", () => {
    const orc = put(5, 4, { kind: "monstro", monster: "orc" });
    act(GM, { t: "peca.editar", tokenId: orc, conditions: ["concentrando"] });
    const a = hurt(orc, -1);
    // Marcada à mão: falta o nome, mas o dano cobra do mesmo jeito.
    expect(focus(GM, orc)).toEqual({ spell: "", due: [{ id: a, dc: 10 }] });
    const [named] = act(GM, { t: "concentrar", tokenId: orc, spell: "Escuridão" });
    expect(logFor(named!, false)).toBeNull();
    expect(focus(GM, orc)).toEqual({ spell: "Escuridão", due: [{ id: a, dc: 10 }] });
    const b = hurt(orc, -2);
    dice = [1];
    const [roll] = act(GM, { t: "concentrar.rolar", tokenId: orc, of: b });
    expect(logFor(roll!, false)!.text).toBe("Concentração, CD 10: perdeu");
    expect(logFor(roll!, true)!.text).toBe("Concentração em Escuridão, CD 10: perdeu");
    act(GM, { t: "concentrar", tokenId: orc, spell: "Escuridão" });
    expect(viewFor(state, LIA)!.tokens.find((t) => t.id === orc)).toMatchObject({ conditions: ["concentrando"] });
    expect(JSON.stringify(viewFor(state, LIA))).not.toContain("Escuridão");
  });
  it("só o dono e o mestre mexem, e só o mestre dispensa o teste", () => {
    sturdy();
    cast("Teia");
    const a = hurt(lia, -5);
    for (const cmd of [{ t: "concentrar", tokenId: lia, spell: null }, { t: "concentrar.rolar", tokenId: lia, of: a }] as const) expect(refuse(TEO, cmd)).toMatch(/não é sua/);
    act(LIA, { t: "concentrar", tokenId: lia, spell: "Teia" });
    expect(focus(LIA)!.due).toHaveLength(1);
    expect(refuse(LIA, { t: "concentrar.rolar", tokenId: lia, of: a, skip: true })).toMatch(/Só o mestre/);
    expect(act(GM, { t: "concentrar.rolar", tokenId: lia, of: a, skip: true })).toEqual([]);
    expect(focus(LIA)).toEqual({ spell: "Teia" });
    expect(act(LIA, { t: "concentrar", tokenId: lia, spell: null })[0]).toMatchObject({ text: "parou de se concentrar em Teia.", audience: "todos" });
    expect(act(LIA, { t: "concentrar", tokenId: lia, spell: null })).toEqual([]);
  });
  it("tirar a condição leva a magia; pôr a peça de novo, não", () => {
    cast("Teia");
    act(GM, { t: "peca.por", mapId: "m", x: 9, y: 4, what: { kind: "personagem", charId: sheetOf(LIA).id } });
    expect(focus(LIA)).toEqual({ spell: "Teia" });
    act(GM, { t: "peca.editar", tokenId: lia, conditions: ["concentrando", "caido"] });
    expect(focus(LIA)).toEqual({ spell: "Teia" });
    act(GM, { t: "peca.editar", tokenId: lia, conditions: ["caido"] });
    expect(state.tokens[lia]).not.toHaveProperty("focus");
  });
});

describe("luz e escuridão", () => {
  const shade = (who: string, x: number, y: number) => viewFor(state, who)!.shade![cellOf({ w: W }, x, y)];
  const tiles = (m: number) => m / METERS_PER_TILE;

  it("mapa claro não tem sombreado nem custo", () => {
    expect(viewFor(state, LIA)!.shade).toBeNull();
    darken();
    act(GM, { t: "luz", mapId: "m", cells: [...Array(W * 9).keys()], dark: false });
    expect(state.maps["m"]).not.toHaveProperty("dark");
  });
  it("tocha dá 6 m de luz e 12 m de penumbra; a elfa vê 18 m, o humano nada", () => {
    darken();
    const at = (who: string) => Array.from({ length: W - 2 }, (_, i) => shade(who, 2 + i, 4)).join("");
    expect(at(TEO)).toMatch(/^3+$/);
    expect(at(LIA)).toBe("2".repeat(tiles(DARKVISION)) + "3".repeat(W - 2 - tiles(DARKVISION)));
    act(TEO, { t: "tocha", tokenId: teo, lit: true });
    const [lit, dim] = [tiles(LAMP.bright), tiles(LAMP.dim)];
    expect(at(TEO)).toBe("0".repeat(lit + 1) + "1".repeat(dim - lit) + "3".repeat(W - 2 - dim - 1));
    // Na penumbra, quem enxerga no escuro vê como se fosse claro.
    expect(shade(LIA, 9, 4)).toBe("0");
    act(TEO, { t: "peca.mover", tokenId: teo, x: 20, y: 4 });
    expect(shade(TEO, 20, 4)).toBe("0");
    expect(shade(TEO, 3, 4)).toBe(PITCH);
  });
  it("quem está no breu não chega nem na visão, nem na ordem, nem no diário", () => {
    const [near, far] = [put(8, 4, { kind: "monstro", monster: "goblin" }), put(25, 4, { kind: "monstro", monster: "orc" })];
    darken();
    expect([sees(LIA, near), sees(TEO, near), sees(LIA, far), sees(TEO, far)]).toEqual([true, false, false, false]);
    expect(viewFor(state, GM)!.tokens.find((t) => t.id === far)!.unseen).toBe(true);
    const lines = act(GM, { t: "iniciativa.rolar", tokenIds: [lia, teo, near, far] });
    expect(viewFor(state, TEO)!.turn!.order.map((e) => e.tokenId)).not.toContain(near);
    expect(lines.filter((l) => l.audience === "mestre").map((l) => l.who)).toEqual(["Orc"]);
    expect(JSON.stringify([viewFor(state, LIA), viewFor(state, TEO)])).not.toContain(far);
    const [step] = act(GM, { t: "peca.mover", tokenId: far, x: 24, y: 4 });
    expect(step!.audience).toBe("mestre");
    // Mas os amigos nunca somem.
    act(LIA, { t: "peca.mover", tokenId: lia, x: 29, y: 8 });
    expect(sees(TEO, lia)).toBe(true);
  });
  it("porta secreta segura a luz de quem joga como a parede em volta, e deixa passar quando abre", () => {
    const column = [...Array(9).keys()].map((y) => y * W + 5);
    const m = state.maps.m!;
    state = { ...state, maps: { m: { ...m, terrain: setCells(m.terrain, column.filter((c) => c !== 4 * W + 5), "r"), height: setCells(m.height, column.filter((c) => c !== 4 * W + 5), "3") } } };
    darken();
    put(3, 4, { kind: "objeto", prop: "tocha" });
    const door = put(5, 4, { kind: "objeto", prop: "porta" }, true);
    const at = (who: string, x: number) => viewFor(state, who)!.shade![cellOf({ w: W }, x, 4)];
    expect(viewFor(state, TEO)!.map!.terrain[cellOf({ w: W }, 5, 4)]).toBe("r");
    expect([at(TEO, 4), at(TEO, 7)]).toEqual(["0", PITCH]);
    act(GM, { t: "porta", tokenId: door, open: true });
    expect([at(TEO, 4), at(TEO, 7)]).toEqual(["0", "0"]);
  });
  it("parede e porta fechada seguram a luz", () => {
    act(GM, { t: "mapa.pintar", mapId: "m", cells: Array.from({ length: 9 }, (_, y) => y * W + 5).filter((c) => c !== 4 * W + 5), terrain: "r", height: 3 });
    const door = put(5, 4, { kind: "objeto", prop: "porta" });
    darken();
    act(TEO, { t: "tocha", tokenId: teo, lit: true });
    expect([shade(TEO, 5, 4), shade(TEO, 5, 3), shade(TEO, 6, 4)]).toEqual(["0", "0", PITCH]);
    act(GM, { t: "porta", tokenId: door, open: true });
    expect([shade(TEO, 6, 4), shade(TEO, 7, 1)]).toEqual(["0", PITCH]);
  });
  it("o que está coberto não muda o sombreado de quem joga", () => {
    darken();
    const cover = Array.from({ length: 9 * 10 }, (_, i) => cellOf({ w: W }, 10 + (i % 10), Math.floor(i / 10)));
    act(GM, { t: "nevoa", mapId: "m", cells: cover, revealed: false });
    const before = viewFor(state, TEO)!.shade;
    put(10, 4, { kind: "objeto", prop: "tocha" });
    act(GM, { t: "mapa.pintar", mapId: "m", cells: [cover[0]!, cover[1]!], terrain: "r", height: 3 });
    expect(viewFor(state, TEO)!.shade).toBe(before);
    // Nem goblin escondido de tocha na mão.
    const spy = put(4, 4, { kind: "monstro", monster: "goblin" }, true);
    act(GM, { t: "tocha", tokenId: spy, lit: true });
    expect(viewFor(state, TEO)!.shade).toBe(before);
    expect(viewFor(state, GM)!.shade).not.toBe(before);
  });
  it("ninguém sabe que o mapa tem escuridão antes de ver o primeiro canto escuro", () => {
    const far = [cellOf({ w: W }, 28, 4), cellOf({ w: W }, 29, 4)];
    act(GM, { t: "nevoa", mapId: "m", cells: far, revealed: false });
    act(GM, { t: "luz", mapId: "m", cells: far, dark: true });
    expect(viewFor(state, TEO)!.shade).toBeNull();
    expect(viewFor(state, GM)!.shade).not.toBeNull();
    act(GM, { t: "nevoa", mapId: "m", cells: [far[0]!], revealed: true });
    expect(shade(TEO, 28, 4)).toBe(PITCH);
  });
  it("cada um acende só a própria tocha; a do mapa é do mestre", () => {
    const [lamp, chest] = [put(8, 4, { kind: "objeto", prop: "tocha" }), put(9, 4, { kind: "objeto", prop: "bau" })];
    expect(refuse(LIA, { t: "tocha", tokenId: teo, lit: true })).toMatch(/não é sua/);
    expect(refuse(LIA, { t: "tocha", tokenId: lamp, lit: false })).toMatch(/não é sua/);
    expect(refuse(GM, { t: "tocha", tokenId: chest, lit: true })).toMatch(/não acende/);
    darken();
    act(GM, { t: "tocha", tokenId: lamp, lit: false });
    expect(shade(TEO, 8, 4)).toBe(PITCH);
    act(GM, { t: "tocha", tokenId: lamp, lit: true });
    expect(state.tokens[lamp]).not.toHaveProperty("lit");
    expect(shade(TEO, 8, 4)).toBe("0");
  });
  it("aumentar a folha leva o escuro junto", () => {
    darken();
    act(GM, { t: "mapa.editar", mapId: "m", w: W + 2, h: 10 });
    const { dark, w, h } = state.maps["m"]!;
    expect(dark).toHaveLength(w * h);
    expect(dark![w - 1]).toBe("0");
    expect(dark![W - 1]).toBe("1");
  });
  it("mapa cheio, com vinte tochas, ainda responde rápido", () => {
    const big = blankMap("m", "Grande", 60, 60, "p");
    state = { ...state, maps: { m: { ...big, revealed: "1".repeat(3600), dark: "1".repeat(3600) } } };
    for (let i = 0; i < 20; i++) put((i * 7) % 60, (i * 11) % 60, { kind: "objeto", prop: "tocha" });
    const start = performance.now();
    for (let i = 0; i < 10; i++) shadeFor({ ...state }, "m", "grupo");
    expect((performance.now() - start) / 10).toBeLessThan(60);
  });
});

describe("mão levantada e relógio", () => {
  it("fila na ordem; só o mestre abaixa a dos outros", () => {
    act(TEO, { t: "mao", up: true });
    act(LIA, { t: "mao", up: true });
    expect(viewFor(state, LIA)!.hands).toEqual([TEO, LIA]);
    expect(refuse(LIA, { t: "mao", up: false, userId: TEO })).toMatch(/Só o mestre/);
    expect(refuse(GM, { t: "mao", up: true, userId: TEO })).toMatch(/Só o mestre/);
    act(GM, { t: "mao", up: false, userId: TEO });
    expect(state.hands).toEqual([LIA]);
    expect(removeMember(state, LIA).hands).toEqual([]);
  });
  it("relógio à vista avisa a mesa; o secreto, ninguém", () => {
    act(GM, { t: "relogio.criar", name: "O gelo está cedendo", size: 4 });
    act(GM, { t: "relogio.criar", name: "O ogro acorda", size: 6, hidden: true });
    const [ice, ogre] = state.clocks;
    expect(act(GM, { t: "relogio.editar", clockId: ice!.id, filled: 1 })[0]).toMatchObject({ who: "O gelo está cedendo", text: "avançou: 1 de 4." });
    expect(act(GM, { t: "relogio.editar", clockId: ice!.id, filled: 8 })[0]!.text).toBe("encheu!");
    expect(state.clocks[0]!.filled).toBe(4);
    expect(act(GM, { t: "relogio.editar", clockId: ogre!.id, filled: 3 })).toEqual([]);
    expect(JSON.stringify(viewFor(state, LIA))).not.toContain("ogro");
    act(GM, { t: "relogio.editar", clockId: ogre!.id, hidden: false });
    expect(viewFor(state, LIA)!.clocks[1]).toMatchObject({ name: "O ogro acorda", filled: 3 });
  });
});

describe("na sessão passada", () => {
  it("conta quem caiu, o maior golpe e os naturais, sem o que era segredo", () => {
    const [foe, spy] = [put(5, 4, { kind: "monstro", monster: "goblin" }), put(9, 4, { kind: "monstro", monster: "orc" }, true)];
    act(GM, { t: "sessao.abrir" });
    act(GM, { t: "narrar", text: "A neve engoliu a trilha." });
    // 20 na iniciativa não é façanha.
    dice = [20];
    act(GM, { t: "iniciativa.rolar", tokenIds: [lia] });
    dice = [20];
    act(TEO, { t: "rolar", formula: "1d20+5", label: "Ataque com Espada longa" });
    const [hit] = act(TEO, { t: "rolar", formula: "1d8+3", label: "Dano de Espada longa", attack: { part: "dano", strike: "corte", targetId: foe } });
    act(GM, { t: "pv", tokenIds: [foe], delta: -25, of: hit!.id });
    act(GM, { t: "pv", tokenIds: [spy], delta: -40 });
    const [oops] = act(GM, { t: "pv", tokenIds: [lia], delta: -30 });
    act(GM, { t: "pv.desfazer", ids: [oops!.id] });
    act(GM, { t: "pv", tokenIds: [teo], delta: -sheetOf(TEO).data.hp });
    dice = [1];
    act(LIA, { t: "rolar", formula: "1d20", label: "Furtividade" });
    act(GM, { t: "narrar", text: "O chão tremeu." });
    act(GM, { t: "sessao.encerrar" });
    expect(state.recap!.text.split("\n")).toEqual([
      "A neve engoliu a trilha.",
      "Foi derrotado: Goblin.",
      "Foi ao chão: Brom.",
      "Maior golpe: Brom tirou 25 de Goblin com Espada longa.",
      "20 natural: Brom.",
      "1 natural: Aurora.",
      "O chão tremeu.",
    ]);
    expect(state.recap!.text).not.toMatch(/Orc|30/);
  });
  it("só o mestre lê e corrige; a próxima sessão abre com ele", () => {
    expect(refuse(GM, { t: "resumo.salvar", text: "x" })).toMatch(/quando a sessão termina/);
    act(GM, { t: "sessao.abrir" });
    act(GM, { t: "sessao.encerrar" });
    expect(state.recap).toEqual({ session: 1, text: "" });
    act(GM, { t: "resumo.salvar", text: "O gelo cedeu." });
    expect(viewFor(state, LIA)!.recap).toBeNull();
    expect(viewFor(state, GM)!.recap!.text).toBe("O gelo cedeu.");
    const lines = act(GM, { t: "sessao.abrir" });
    expect(lines.map((l) => [l.kind, l.text, l.session])).toEqual([["sessao", "Começou a sessão 2.", 2], ["resumo", "O gelo cedeu.", 2]]);
    expect(state.recap).toBeNull();
  });
});

it("visível para o grupo é visível para alguém dele", () => {
  darken();
  const ids = [3, 9, 14, 20, 28].map((x) => put(x, 2, { kind: "monstro", monster: "goblin" }));
  state = { ...state, maps: { m: { ...state.maps["m"]!, revealed: setCells(state.maps["m"]!.revealed, [2 * W + 9], "0") } } };
  for (const id of ids) expect(tokenVisible(state, state.tokens[id]!)).toBe(sees(LIA, id) || sees(TEO, id));
});

describe("subir de nível na mesa", () => {
  beforeEach(() => {
    for (const who of [LIA, TEO]) act(who, { t: "ficha.salvar", sheetId: sheetOf(who).id, data: { ...sheetOf(who).data, level: 3 } });
  });
  it("sobe um por vez, na média, e a vida acompanha; dois cliques não sobem dois", () => {
    const before = sheetOf(LIA);
    act(GM, { t: "ficha.pv", sheetId: before.id, delta: -3 });
    const hurt = sheetOf(LIA).data.hp;
    const log = act(LIA, { t: "ficha.subir", sheetId: before.id, to: 4, hp: "media", raise: ["int", "int"] });
    const now = sheetOf(LIA);
    const gain = derive(now.data).maxHp - derive(before.data).maxHp;
    expect(now.data).toMatchObject({ level: 4, hp: hurt + gain, base: { int: before.data.base.int + 2 } });
    expect(log.map((l) => l.text)).toEqual([`subiu para o nível 4: ${gain} PV a mais.`]);
    expect(refuse(LIA, { t: "ficha.subir", sheetId: before.id, to: 4, hp: "media" })).toMatch(/já está no nível 4/);
    expect(refuse(LIA, { t: "ficha.subir", sheetId: before.id, to: 5, hp: "media", raise: ["int"] })).toMatch(/não traz aumento/);
  });
  it("o dado sai da mesa e fica no diário; quem está no chão continua no chão", () => {
    const { id } = sheetOf(TEO);
    act(GM, { t: "ficha.pv", sheetId: id, delta: -500 });
    dice = [10];
    const max = derive(sheetOf(TEO).data).maxHp;
    const log = act(TEO, { t: "ficha.subir", sheetId: id, to: 4, hp: "dado", feat: "Agarrador" });
    expect(log[0]).toMatchObject({ kind: "rolagem", text: "PV do nível 4", roll: { total: 10 } });
    expect(sheetOf(TEO).data).toMatchObject({ level: 4, hp: 0, feats: ["Agarrador"] });
    expect(derive(sheetOf(TEO).data).maxHp).toBe(max + 10 + derive(sheetOf(TEO).data).mods.con);
  });
  it("só quem é dono sobe a própria ficha", () => {
    for (const who of [GM, TEO]) expect(refuse(who, { t: "ficha.subir", sheetId: sheetOf(LIA).id, to: 4, hp: "media" })).toMatch(/não é sua/);
  });
});
