import { describe, expect, it } from "vitest";
import { change, deathSave, deathState, replay, shift, type Step, type Vitals } from "./life";

const at = (hp: number, ok?: number, fail = 0): Vitals => ({ hp, temp: 0, death: ok === undefined ? null : { ok, fail } });
const hit = (v: Vitals, n: number, crit = false) => change(v, 20, -n, true, crit);

describe("cair e morrer (SRD 5.1)", () => {
  it("cair abre a contagem; sobra igual ao PV máximo mata na hora", () => {
    expect(hit(at(5), 5)).toEqual(at(0, 0));
    expect(hit(at(5), 24)).toEqual(at(0, 0));
    expect(deathState(hit(at(5), 25).death!)).toBe("morto");
  });
  it("dano no chão é uma falha, crítico são duas, e um PV máximo inteiro mata", () => {
    expect(hit(at(0, 1), 3)).toEqual(at(0, 1, 1));
    expect(hit(at(0, 1), 3, true)).toEqual(at(0, 1, 2));
    expect(hit(at(0, 0, 2), 3, true)).toEqual(at(0, 0, 3));
    expect(hit(at(0, 0), 20)).toEqual(at(0, 0, 3));
  });
  it("quem estava estável volta a correr perigo, do zero", () => expect(hit(at(0, 3), 1)).toEqual(at(0, 0, 1)));
  it("PV temporário que segura o golpe inteiro não conta falha", () => {
    expect(change({ hp: 0, temp: 5, death: { ok: 0, fail: 1 } }, 20, -4, true)).toEqual({ hp: 0, temp: 1, death: { ok: 0, fail: 1 } });
    expect(change({ hp: 0, temp: 5, death: { ok: 0, fail: 1 } }, 20, -6, true).death!.fail).toBe(2);
  });
  it("qualquer cura levanta e zera", () => expect(change(at(0, 2, 2), 20, 1, true)).toEqual(at(1)));
  it("monstro a zero só cai", () => expect(change(at(5), 20, -500, false)).toEqual(at(0)));

  it("d20: 10 é sucesso, 9 é falha, 1 vale duas, 20 levanta com 1 PV", () => {
    expect(deathSave(at(0, 0), 10)).toEqual(at(0, 1));
    expect(deathSave(at(0, 0), 9)).toEqual(at(0, 0, 1));
    expect(deathSave(at(0, 1, 1), 1)).toEqual(at(0, 1, 3));
    expect(deathSave(at(0, 1, 2), 20)).toEqual(at(1));
    expect(deathSave(at(0, 2, 2), 15)).toEqual(at(0, 3));
  });
  it("estável ou morto não rola", () => {
    expect(deathSave(at(0, 3), 1)).toEqual(at(0, 3));
    expect(deathSave(at(0, 0, 3), 20)).toEqual(at(0, 0, 3));
  });
});

describe("desfazer", () => {
  const steps = (from: Vitals, max: number, mortal: boolean, ...acts: Omit<Step, "before" | "after">[]): Step[] => {
    let v = from;
    return acts.map((a) => {
      const before = v;
      v = a.delta !== undefined ? change(v, max, a.delta, mortal, a.crit) : deathSave(v, a.save!);
      return { ...a, before, after: v };
    });
  };
  it("o último volta exatamente ao que era, mesmo com o corte em zero", () => {
    const [s] = steps(at(5), 20, true, { delta: -12 });
    expect(replay(s!, [], s!.after, 20, true)!.now).toEqual(at(5));
  });
  it("tirar o primeiro golpe faz o segundo valer inteiro", () => {
    const [a, b] = steps(at(10), 20, false, { delta: -8 }, { delta: -8 });
    expect(b!.after.hp).toBe(0);
    const r = replay(a!, [b!], b!.after, 20, false)!;
    expect(r.now.hp).toBe(2);
    // E o que ficou também continua desfazendo certo.
    expect(replay(r.later[0]!, [], r.now, 20, false)!.now.hp).toBe(10);
  });
  it("tirar o golpe que derrubou leva junto o teste rolado depois", () => {
    const [a, b] = steps(at(5), 20, true, { delta: -5 }, { save: 3 });
    expect(replay(a!, [b!], b!.after, 20, true)!.now).toEqual(at(5));
  });
  it("vida mexida por fora: devolve só a diferença, sem passar dos limites", () => {
    const [a] = steps(at(10), 20, true, { delta: -8 });
    expect(replay(a!, [], at(9), 20, true)).toBeNull();
    expect(shift(a!, at(9), 20, true)).toEqual(at(17));
    expect(shift(a!, at(15), 20, true)).toEqual(at(20));
  });
});
