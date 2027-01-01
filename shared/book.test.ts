import { describe, expect, it } from "vitest";
import beastFile from "./beasts.gen.json";
import { monsterIn, topicsOf, type Beast, type Rule } from "./book";
import ruleFile from "./rules.gen.json";
import { MONSTER_IDS, monsterOf } from "./srd";

const beasts = beastFile as unknown as Beast[];
const rules = ruleFile as Rule[];

describe("as fichas inteiras", () => {
  it("todo monstro da mesa tem a sua, com os mesmos números", () => {
    expect(beasts.map(monsterIn).filter(Boolean).sort()).toEqual([...MONSTER_IDS].sort());
    for (const b of beasts) {
      const m = monsterOf(monsterIn(b)!);
      expect(b.ac.startsWith(String(m.ac)), b.en).toBe(true);
      expect(b.hp.startsWith(`${m.hp} (`), b.en).toBe(true);
      expect(b.scores, b.en).toHaveLength(6);
      expect(b.facts.find(([k]) => k === "Desafio")![1], b.en).toContain(`${m.cr} (`);
    }
  });
  it("diz quantas vezes e quando recarrega", () => {
    const dragon = beasts.find((b) => b.en === "Adult Red Dragon")!;
    expect(dragon.traits!.map(([n]) => n)).toContain("Resistência lendária (3/dia)");
    expect(dragon.actions!.map(([n]) => n)).toContain("Sopro de fogo (recarga 5–6)");
  });
  it("nada ficou sem traduzir nem vazio", () => {
    for (const b of beasts) expect(JSON.stringify(b), b.en).not.toMatch(/undefined|null|NaN|\[object/);
  });
});

describe("as regras", () => {
  it("cada título abre só o seu pedaço, com o que está debaixo dele", () => {
    const attack = rules.find((r) => r.name === "Realizando um ataque")!;
    const grab = topicsOf(attack).find((t) => t.name === "Agarrar")!;
    expect(grab.text).toMatch(/agarr/i);
    expect(grab.text).not.toContain("####");
    const melee = topicsOf(attack).find((t) => t.name === "Ataques corpo a corpo")!;
    expect(melee.text).toContain("#### Agarrar");
    expect(melee.text).not.toContain("### Ataques à distância");
  });
  it("nenhum texto começa pelo próprio título, e o nome de seção não se repete", () => {
    for (const r of rules) expect(r.text.startsWith("#") && r.text.includes(`# ${r.name}\n`), r.name).toBe(false);
    expect(new Set(rules.map((r) => r.name)).size).toBe(rules.length);
  });
});
