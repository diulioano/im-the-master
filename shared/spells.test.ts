import { describe, expect, test } from "vitest";
import { CharacterSchema, draftCharacter, type Character } from "./character";
import { parseFormula } from "./dice";
import data from "./spells.gen.json";
import { allowance, castPools, choosable, maxCircle, rollsOf, spellsOf, type Spell } from "./spells";
import { CLASS_IDS } from "./srd";

const all = data as unknown as Spell[];
const spell = (id: string) => all.find((s) => s.id === id)!;
const hero = (cls: Character["cls"], level: number) => draftCharacter("Lia", "humano", cls, "#2f6fde", level);

describe("magias da ficha", () => {
  test("a lista da classe para no maior círculo que ela conjura", () => {
    const list = choosable(all, hero("mago", 5));
    expect(maxCircle(hero("mago", 5))).toBe(3);
    expect(list.map((s) => s.id)).toEqual(expect.arrayContaining(["fire-bolt", "fireball"]));
    expect(list.some((s) => s.level > 3 || !s.classes.includes("mago"))).toBe(false);
  });

  test("quem não conjura não tem o que escolher", () => {
    expect(choosable(all, hero("barbaro", 20))).toEqual([]);
    expect(choosable(all, hero("paladino", 1))).toEqual([]);
  });

  test("de graça só na subclasse do SRD; a do bruxo entra na lista dele", () => {
    const life = hero("clerigo", 3);
    expect(spellsOf(all, life).map((s) => s.id).sort()).toEqual(["bless", "cure-wounds", "lesser-restoration", "spiritual-weapon"]);
    expect(spellsOf(all, { ...life, subclass: "Guerra" })).toEqual([]);
    expect(spellsOf(all, hero("bruxo", 5))).toEqual([]);
    expect(choosable(all, hero("bruxo", 5)).map((s) => s.id)).toContain("fireball");
  });

  test("bruxo alto escolhe arcana e gasta a dela", () => {
    const c = hero("bruxo", 13);
    expect(maxCircle(c)).toBe(7);
    expect(castPools(c, undefined, spell("finger-of-death")).map((p) => p.pool.id)).toEqual(["arcana7"]);
  });

  test("quantas cabem: conhecidas pela tabela, preparadas por nível e atributo", () => {
    expect(allowance(hero("feiticeiro", 1))).toEqual({ cantrips: 4, spells: 2, how: "conhece" });
    const c = hero("clerigo", 4);
    expect(allowance(c).how).toBe("prepara");
    expect(allowance(c).spells).toBeGreaterThan(4);
  });

  test("o dano sobe com o círculo, o truque com o nível, e o MOD é de quem conjura", () => {
    expect(rollsOf(spell("fireball"), hero("mago", 9), 5).damage).toBe("10d6");
    expect(rollsOf(spell("fire-bolt"), hero("mago", 11), 0).damage).toBe("3d10");
    expect(rollsOf(spell("cure-wounds"), hero("clerigo", 1), 1).heal).toMatch(/^1d8\+\d$/);
  });

  test("toda fórmula que a ficha oferece é uma que a mesa rola", () => {
    for (const cls of CLASS_IDS)
      for (const level of [1, 5, 11, 17, 20]) {
        const c = hero(cls, level);
        for (const s of all)
          for (let circle = s.level; circle <= 9; circle++) {
            const { damage, heal } = rollsOf(s, c, circle);
            for (const f of [damage, heal]) if (f) expect(parseFormula(f), `${s.id} ${circle}: ${f}`).not.toBeNull();
          }
      }
  });

  test("a ficha guarda as escolhidas", () => {
    expect(CharacterSchema.parse({ ...hero("mago", 1), spells: ["fireball"] }).spells).toEqual(["fireball"]);
  });
});
