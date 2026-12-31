import { describe, expect, it } from "vitest";
import { cryptoRng, parseFormula, rollFormula, type Rng } from "./dice";
import { MONSTERS, WEAPONS } from "./srd";

const seq = (...values: number[]): Rng => () => values.shift()!;

describe("dados", () => {
  it("lê fórmulas e recusa o que não é", () => {
    for (const ok of ["1d20", "d20+5", "2d6 + 3", "1d8+1d6-1", "d100"]) expect(parseFormula(ok), ok).not.toBeNull();
    for (const bad of ["", "abc", "1d7", "0d6", "99d6", "1d20+", "1d20 5", "1d20*2", "20d6+21d6"]) expect(parseFormula(bad), bad).toBeNull();
  });
  it("soma modificadores", () => expect(rollFormula("2d6+3", seq(4, 5))).toMatchObject({ total: 12, mod: 3 }));
  it("vantagem fica com o maior, desvantagem com o menor", () => {
    expect(rollFormula("1d20+2", seq(5, 17), "vantagem")).toMatchObject({ total: 19 });
    expect(rollFormula("1d20+2", seq(5, 17), "desvantagem")).toMatchObject({ total: 7 });
    expect(rollFormula("1d20", seq(3, 20), "vantagem")!.crit).toBe("acerto");
    expect(rollFormula("1d20", seq(1, 20), "desvantagem")!.crit).toBe("falha");
  });
  it("crítico dobra os dados, não o bônus", () => expect(rollFormula("1d8+3", seq(4, 6), "normal", true)).toMatchObject({ total: 13 }));
  it("sorteio cobre todas as faces e nunca sai do limite", () => {
    const seen = new Set<number>();
    for (let i = 0; i < 3000; i++) seen.add(cryptoRng(20));
    expect([...seen].sort((a, b) => a - b)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
  });
  it("armas e monstros têm dano válido", () => {
    for (const w of Object.values(WEAPONS)) expect(parseFormula(w.die)).not.toBeNull();
    // Teia e gavinha só prendem: sem dano, têm de rolar para acertar e dizer o que fazem.
    for (const m of Object.values(MONSTERS))
      for (const a of m.attacks)
        if (a.dmg) expect(parseFormula(a.dmg), `${m.name}, ${a.name}`).not.toBeNull();
        else expect([a.hit !== undefined, /^alvo (agarrado|impedido|amaldiçoado)/.test(a.type)], `${m.name}, ${a.name}`).toEqual([true, true]);
  });
});
