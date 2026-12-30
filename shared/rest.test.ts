import { beforeEach, describe, expect, it, test } from "vitest";
import { derive, draftCharacter, type Character } from "./character";
import { featuresOf } from "./classes";
import { HIT_DICE, leftOf, poolsOf, restored, spend } from "./rest";
import { CommandSchema, addMember, apply, emptyRoom, type Command, type LogEntry, type RoomState } from "./room";
import { CLASS_IDS, RACE_IDS, raceOf, type ClassId } from "./srd";
import { logFor, viewFor } from "./view";

const make = (cls: ClassId, level: number, more: Partial<Character> = {}): Character => ({ ...draftCharacter("Alguém", "humano", cls, "#2f6fde", level), ...more });
const usesOf = (c: Character) => Object.fromEntries(poolsOf(c).filter((p) => p.kind !== "vida").map((p) => [p.name, p.max]));
/** Gasta tudo, descansa e diz o que ainda falta. */
const after = (c: Character, rest: "curto" | "longo") => {
  const all = Object.fromEntries(poolsOf(c).map((p) => [p.id, p.max]));
  return spend(c, all, restored(c, all, rest));
};

describe("o que cada um gasta", () => {
  test.each(CLASS_IDS)("%s: todo poder contado já apareceu nas características, naquele nível", (cls) => {
    for (let level = 1; level <= 20; level++) {
      const c = make(cls, level);
      const known = [...raceOf(c.race).traits, ...featuresOf(c)].map((f) => f.name);
      for (const p of poolsOf(c)) {
        expect(p.max).toBeGreaterThan(0);
        // "Arcana mística, 6º círculo" e "Pontos de feitiçaria" detalham a característica.
        const name = p.id === "feiticaria" ? "Fonte de magia" : p.name.split(",")[0]!;
        if (p.kind === "poder") expect(known, `${cls} ${level}`).toContain(name);
      }
      expect(new Set(poolsOf(c).map((p) => p.id)).size).toBe(poolsOf(c).length);
    }
  });

  test("subclasse de fora do SRD não ganha os poderes da que o site conhece", () => {
    expect(usesOf(make("bruxo", 14))).toHaveProperty("Lançar no inferno");
    expect(usesOf(make("bruxo", 14, { subclass: "A Lâmina Maldita" }))).not.toHaveProperty("Lançar no inferno");
    expect(usesOf(make("druida", 2, { subclass: "Lua" }))).toEqual({ "1º círculo": 3, "Forma selvagem": 2 });
  });

  test("números que dependem do atributo", () => {
    const base = { for: 9, des: 9, con: 9, int: 9, sab: 9, car: 7 };
    expect(usesOf(make("bardo", 1, { base }))["Inspiração de bardo"]).toBe(1);
    expect(usesOf(make("bardo", 1, { base: { ...base, car: 15 } }))["Inspiração de bardo"]).toBe(3);
    // 1 + CAR negativo: não sobra nenhum uso, e a linha não aparece.
    expect(usesOf(make("paladino", 1, { base }))).toEqual({ "Cura pelas mãos": 5 });
  });

  test("sem limite não tem o que contar", () => {
    expect(usesOf(make("barbaro", 19))).toEqual({ "Fúria": 6 });
    expect(usesOf(make("barbaro", 20))).toEqual({});
    expect(usesOf(make("druida", 20))).not.toHaveProperty("Forma selvagem");
  });

  test("raças", () => {
    const uses = (race: (typeof RACE_IDS)[number], level: number) => Object.keys(usesOf(make("ladino", level, { race })));
    expect(uses("draconato", 1)).toEqual(["Sopro"]);
    expect(uses("tiefling", 2)).toEqual([]);
    expect(uses("tiefling", 5)).toEqual(["Repreensão infernal", "Escuridão"]);
  });
});

describe("o que cada descanso devolve", () => {
  test("curto: bruxo recupera os espaços, mago não", () => {
    expect(after(make("bruxo", 5), "curto")).toEqual({ [HIT_DICE]: 5 });
    expect(after(make("mago", 5), "curto")).toEqual({ e1: 4, e2: 3, e3: 2, recuperacao: 1, [HIT_DICE]: 5 });
  });
  test("curto: monge, guerreiro e clérigo voltam inteiros; o indomável espera a noite", () => {
    expect(after(make("monge", 5), "curto")).toEqual({ [HIT_DICE]: 5 });
    expect(after(make("guerreiro", 9), "curto")).toEqual({ indomavel: 1, [HIT_DICE]: 9 });
    expect(after(make("clerigo", 1), "curto")).toEqual({ e1: 2, [HIT_DICE]: 1 });
  });
  test("a inspiração do bardo passa a voltar no curto no nível 5", () => {
    expect(after(make("bardo", 4), "curto")).toHaveProperty("inspiracao");
    expect(after(make("bardo", 5), "curto")).not.toHaveProperty("inspiracao");
  });
  test("feiticeiro no 20 recupera quatro pontos no curto", () => {
    expect(after(make("feiticeiro", 19), "curto").feiticaria).toBe(19);
    expect(after(make("feiticeiro", 20), "curto").feiticaria).toBe(16);
  });
  test.each(CLASS_IDS)("longo: %s volta com tudo, menos metade dos dados de vida", (cls) => {
    expect(after(make(cls, 1), "longo")).toEqual({});
    expect(after(make(cls, 7), "longo")).toEqual({ [HIT_DICE]: 4 });
  });
});

/* ---------- na mesa ---------- */

const [GM, LIA, TEO] = ["mestra", "lia", "teo"];
let n = 0;
let dice: number[] = [];
let state: RoomState;
const ctx = { now: 1000, rng: (sides: number) => dice.shift() ?? Math.min(sides, 7), newId: () => `id${++n}` };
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
const hp = (who: string) => sheetOf(who).data.hp;
const left = (who: string, id: string) => leftOf(poolsOf(sheetOf(who).data).find((p) => p.id === id)!, sheetOf(who).spent);
const use = (who: string, pool: string, by = 1) => act(who, { t: "gasto", sheetId: sheetOf(who).id, pool, by });
const hurt = (who: string, delta: number) => act(GM, { t: "ficha.pv", sheetId: sheetOf(who).id, delta });
const rest = (kind: "curto" | "longo", ...who: string[]) => act(GM, { t: "descanso", rest: kind, sheetIds: who.map((w) => sheetOf(w).id) });

/** Aurora, maga 5. Brom, guerreiro 5. */
beforeEach(() => {
  n = 0;
  dice = [];
  state = addMember(addMember(emptyRoom("t", "Mesa", "", { userId: GM, name: "Mestra" }), LIA, "Lia"), TEO, "Téo");
  act(LIA, { t: "ficha.salvar", data: draftCharacter("Aurora", "elfo", "mago", "#2f6fde", 5) });
  act(TEO, { t: "ficha.salvar", data: draftCharacter("Brom", "anao", "guerreiro", "#e23b3b", 5) });
});

describe("marcar o gasto", () => {
  it("conta para os dois lados e não passa do que a ficha tem", () => {
    use(LIA, "e1");
    use(LIA, "e1");
    expect(left(LIA, "e1")).toBe(2);
    use(LIA, "e1", 50);
    expect(left(LIA, "e1")).toBe(0);
    use(LIA, "e1", -50);
    expect(sheetOf(LIA)).not.toHaveProperty("spent");
  });
  it("só na própria ficha; o mestre, em qualquer uma", () => {
    const cmd: Command = { t: "gasto", sheetId: sheetOf(TEO).id, pool: "surtos", by: 1 };
    expect(refuse(LIA, cmd)).toMatch(/não é sua/);
    act(GM, cmd);
    expect(left(TEO, "surtos")).toBe(0);
    expect(refuse(TEO, { ...cmd, pool: "ki" })).toMatch(/não tem isso/);
  });
  it("editar a ficha não devolve nem inventa gasto", () => {
    use(LIA, "e3", 2);
    const { id, data } = sheetOf(LIA);
    act(LIA, { t: "ficha.salvar", sheetId: id, data: { ...data, notes: "x" } });
    expect(left(LIA, "e3")).toBe(0);
    // Voltou ao nível 4: o 3º círculo some, e o gasto dele também.
    act(LIA, { t: "ficha.salvar", sheetId: id, data: { ...data, level: 4 } });
    expect(sheetOf(LIA)).not.toHaveProperty("spent");
  });
  it("com as fichas fechadas, os colegas não veem o que foi gasto", () => {
    use(LIA, "e1");
    const seen = (who: string) => viewFor(state, who)!.sheets.find((s) => s.ownerId === LIA)!;
    expect(seen(LIA)).toMatchObject({ spent: { e1: 1 } });
    expect(seen(GM)).toMatchObject({ spent: { e1: 1 } });
    expect(seen(TEO)).not.toHaveProperty("spent");
  });
});

describe("dados de vida", () => {
  it("rola o dado da classe com CON, cura e gasta", () => {
    const max = hp(TEO);
    hurt(TEO, -20);
    dice = [6];
    const { con } = derive(sheetOf(TEO).data).mods;
    const [roll, heal] = act(TEO, { t: "vida.rolar", sheetId: sheetOf(TEO).id });
    expect(roll).toMatchObject({ kind: "rolagem", text: "Dado de vida", roll: { total: 6 + con } });
    expect(heal).toMatchObject({ kind: "cura", delta: 6 + con, of: roll!.id });
    expect([hp(TEO), left(TEO, HIT_DICE)]).toEqual([max - 20 + 6 + con, 4]);
  });
  it("não passa do máximo, e quem está inteiro, no chão ou sem dado não rola", () => {
    const id = sheetOf(LIA).id;
    const max = hp(LIA);
    expect(refuse(LIA, { t: "vida.rolar", sheetId: id })).toMatch(/todos os PV/);
    hurt(LIA, -1);
    expect(act(LIA, { t: "vida.rolar", sheetId: id })[1]!.delta).toBe(1);
    expect(hp(LIA)).toBe(max);
    hurt(LIA, -2);
    use(LIA, HIT_DICE, 9);
    expect(refuse(LIA, { t: "vida.rolar", sheetId: id })).toMatch(/Acabaram/);
    hurt(LIA, -max);
    expect(refuse(LIA, { t: "vida.rolar", sheetId: id })).toMatch(/no chão/);
  });
  it("CON negativa: nunca machuca, mas o dado foi", () => {
    const { id, data } = sheetOf(LIA);
    act(LIA, { t: "ficha.salvar", sheetId: id, data: { ...data, base: { ...data.base, con: 3 } } });
    hurt(LIA, -4);
    const was = hp(LIA);
    dice = [1];
    expect(act(LIA, { t: "vida.rolar", sheetId: id })).toHaveLength(1);
    expect([hp(LIA), left(LIA, HIT_DICE)]).toEqual([was, 4]);
  });
  it("só o mestre desfaz, e o dado volta junto", () => {
    hurt(TEO, -20);
    const was = hp(TEO);
    const [, heal] = act(TEO, { t: "vida.rolar", sheetId: sheetOf(TEO).id });
    expect(refuse(TEO, { t: "pv.desfazer", ids: [heal!.id] })).toBeTruthy();
    act(GM, { t: "pv.desfazer", ids: [heal!.id] });
    expect([hp(TEO), left(TEO, HIT_DICE)]).toEqual([was, 5]);
  });
});

describe("descanso", () => {
  it("curto devolve o que é dele e não mexe nos PV", () => {
    use(TEO, "surtos");
    use(LIA, "e1");
    hurt(TEO, -9);
    const was = hp(TEO);
    const lines = rest("curto", LIA, TEO);
    expect(lines.map((l) => [l.kind, l.who, l.text])).toEqual([["descanso", "Aurora", "terminou um descanso curto."], ["descanso", "Brom", "terminou um descanso curto."]]);
    expect([hp(TEO), left(TEO, "surtos"), left(LIA, "e1")]).toEqual([was, 1, 3]);
  });
  it("longo enche os PV, acaba com os temporários e devolve metade dos dados de vida", () => {
    const { id, data } = sheetOf(LIA);
    act(LIA, { t: "ficha.salvar", sheetId: id, data: { ...data, tempHp: 5 } });
    hurt(LIA, -12);
    use(LIA, "e3", 2);
    use(LIA, HIT_DICE, 4);
    const [line] = rest("longo", LIA);
    expect(line).toMatchObject({ text: "terminou um descanso longo e recuperou 7 PV.", delta: 7 });
    expect(sheetOf(LIA)).toMatchObject({ data: { hp: derive(data).maxHp, tempHp: 0 }, spent: { [HIT_DICE]: 2 } });
    expect(Object.keys(sheetOf(LIA).spent!)).toEqual([HIT_DICE]);
  });
  it("é do mestre, não acontece no meio do combate e não levanta quem morreu", () => {
    const sheetIds = [sheetOf(TEO).id];
    expect(refuse(TEO, { t: "descanso", rest: "longo", sheetIds })).toMatch(/Só o mestre/);
    hurt(TEO, -hp(TEO));
    act(GM, { t: "morte.marcar", sheetId: sheetIds[0]!, ok: 0, fail: 3 });
    expect(refuse(GM, { t: "descanso", rest: "longo", sheetIds })).toMatch(/morreu/);
    expect(rest("longo", LIA, TEO).map((l) => l.who)).toEqual(["Aurora"]);
    state = { ...state, turn: { order: [{ tokenId: "x", init: 1 }], at: 0, round: 1 } };
    expect(refuse(GM, { t: "descanso", rest: "curto", sheetIds: [sheetOf(LIA).id] })).toMatch(/combate/);
    expect(refuse(LIA, { t: "vida.rolar", sheetId: sheetOf(LIA).id })).toMatch(/combate/);
  });
  it("quem está no chão levanta se o mestre mandar descansar", () => {
    hurt(TEO, -hp(TEO));
    rest("longo", TEO);
    expect(sheetOf(TEO)).not.toHaveProperty("death");
    expect(hp(TEO)).toBe(derive(sheetOf(TEO).data).maxHp);
  });

  it("desfazer devolve PV, temporários e gastos, mesmo com golpe e gasto depois", () => {
    const { id, data } = sheetOf(LIA);
    act(LIA, { t: "ficha.salvar", sheetId: id, data: { ...data, tempHp: 5 } });
    hurt(LIA, -2);
    use(LIA, "e2", 2);
    use(LIA, HIT_DICE, 5);
    const before = sheetOf(LIA);
    const [line] = rest("longo", LIA);
    const rested = state;
    act(GM, { t: "pv.desfazer", ids: [line!.id] });
    expect(sheetOf(LIA)).toEqual(before);

    state = rested;
    hurt(LIA, -4);
    use(LIA, "e2");
    act(GM, { t: "pv.desfazer", ids: [line!.id] });
    // 3 temporários e o resto nos PV, como se a noite não tivesse passado.
    expect(sheetOf(LIA).data).toMatchObject({ hp: before.data.hp - 1, tempHp: 0 });
    expect(left(LIA, "e2")).toBe(0);
  });
  it("desfazer um golpe de antes não estraga a noite de sono", () => {
    const [hit] = hurt(LIA, -5);
    rest("longo", LIA);
    act(GM, { t: "pv.desfazer", ids: [hit!.id] });
    expect(hp(LIA)).toBe(derive(sheetOf(LIA).data).maxHp);
    // E uma cura de antes também não.
    hurt(LIA, -9);
    const [heal] = hurt(LIA, 3);
    rest("longo", LIA);
    act(GM, { t: "pv.desfazer", ids: [heal!.id] });
    expect(hp(LIA)).toBe(derive(sheetOf(LIA).data).maxHp);
  });
  it("desfazer o curto deixa em paz os dados de vida rolados depois", () => {
    hurt(TEO, -20);
    use(TEO, "folego");
    const [line] = rest("curto", TEO);
    act(TEO, { t: "vida.rolar", sheetId: sheetOf(TEO).id });
    const was = hp(TEO);
    act(GM, { t: "pv.desfazer", ids: [line!.id] });
    expect([hp(TEO), left(TEO, "folego"), left(TEO, HIT_DICE)]).toEqual([was, 0, 4]);
  });
  it("a mesa toda lê a linha, sem saber o que cada um tinha gasto", () => {
    use(LIA, "e3");
    const [line] = rest("longo", LIA);
    expect(logFor(line!, false, TEO)).toMatchObject({ who: "Aurora", text: "terminou um descanso longo." });
    expect(JSON.stringify(logFor(line!, true, GM))).not.toContain("e3");
  });
});
