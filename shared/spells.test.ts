import { describe, expect, test } from "vitest";
import { CharacterSchema, draftCharacter, type Character } from "./character";
import { parseFormula } from "./dice";
import data from "./spells.gen.json";
import { allowance, castPools, choosable, chosenCount, grantedTo, maxCircle, rollsOf, roomLeft, spellsOf, STARTERS, suggestSpells, type Spell } from "./spells";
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

  test("a sugestão existe, é da classe e enche a conta sem passar", () => {
    for (const cls of CLASS_IDS) {
      for (const id of STARTERS[cls] ?? []) expect(spell(id), `${cls} ${id}`).toBeDefined();
      for (const level of [1, 2, 3, 5]) {
        const c = hero(cls, level);
        const ids = suggestSpells(all, c, new Set());
        const offered = new Set(choosable(all, c).map((s) => s.id));
        expect(ids.filter((id) => !offered.has(id)), `${cls} ${level}`).toEqual([]);
        expect(new Set(ids).size).toBe(ids.length);
        expect(roomLeft(all, c, new Set(ids)), `${cls} ${level}`).toEqual({ cantrips: 0, spells: 0 });
        const have = chosenCount(ids.map(spell), c);
        expect(have.cantrips).toBeLessThanOrEqual(allowance(c).cantrips);
        expect(have.spells).toBeLessThanOrEqual(allowance(c).spells);
      }
    }
  });

  test("a sugestão completa o que falta e não mexe no que já foi escolhido", () => {
    const c = hero("mago", 1);
    const picked = new Set(["alarm", "consertar", "mending"]);
    const more = suggestSpells(all, c, picked);
    expect(more.some((id) => picked.has(id))).toBe(false);
    expect(roomLeft(all, c, new Set([...picked, ...more]))).toEqual({ cantrips: 0, spells: 0 });
    expect(suggestSpells(all, c, new Set([...picked, ...more]))).toEqual([]);
    // O que a subclasse já dá não ocupa lugar na sugestão.
    const cleric = hero("clerigo", 1);
    expect(suggestSpells(all, cleric, new Set()).some((id) => grantedTo(spell(id), cleric))).toBe(false);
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
