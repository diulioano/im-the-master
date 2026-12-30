import { describe, expect, test } from "vitest";
import { CLASS_TABLES } from "./classes.gen";
import { FEATURE_TEXT } from "./classes.text";
import { SUBCLASSES, bumpsOf, countersOf, expertiseOf, featuresOf, gainsAt, magicOf } from "./classes";
import { baseFor, derive, draftCharacter, finalAbilities, pointsLeft, skillRules, skillsLeft, spendPoints } from "./character";
import { CLASS_IDS, classOf } from "./srd";

const names = (list: { name: string }[]) => list.map((f) => f.name);

describe("tabelas das classes", () => {
  test("toda característica gerada tem texto, e nenhum texto sobra", () => {
    const keys = new Set(CLASS_IDS.flatMap((c) => CLASS_TABLES[c].features.map((f) => f.key)));
    expect([...keys].filter((k) => !(k in FEATURE_TEXT))).toEqual([]);
    expect(Object.keys(FEATURE_TEXT).filter((k) => !keys.has(k))).toEqual([]);
  });

  test.each(CLASS_IDS)("%s: dado de vida e resistências batem com a base", (id) => {
    expect(CLASS_TABLES[id].hitDie).toBe(classOf(id).hitDie);
    expect([...CLASS_TABLES[id].saves].sort()).toEqual([...classOf(id).saves].sort());
  });

  test.each(CLASS_IDS)("%s: todo nível se monta, e o 20 tem mais que o 1", (cls) => {
    for (let level = 1; level <= 20; level++) {
      const c = draftCharacter("Teste", "humano", cls, "#2f6fde", level);
      expect(derive(c).maxHp).toBeGreaterThan(0);
      expect(skillsLeft(skillRules(c), c.skills)).toEqual({ own: 0, free: 0 });
    }
    expect(featuresOf({ cls, level: 20 }).length).toBeGreaterThan(featuresOf({ cls, level: 1 }).length);
  });

  test("aumentos de atributo: guerreiro e ladino têm a mais", () => {
    expect(bumpsOf({ cls: "mago", level: 20 })).toBe(5);
    expect(bumpsOf({ cls: "guerreiro", level: 20 })).toBe(7);
    expect(bumpsOf({ cls: "ladino", level: 20 })).toBe(6);
    expect(names(gainsAt({ cls: "mago", level: 4 }))).toContain("Aumento de atributo");
  });

  test("espaços de magia", () => {
    expect(magicOf({ cls: "mago", level: 5 })?.slots).toEqual([4, 3, 2, 0, 0, 0, 0, 0, 0]);
    // O bruxo tem poucos, todos do círculo mais alto.
    expect(magicOf({ cls: "bruxo", level: 5 })?.slots).toEqual([0, 0, 2, 0, 0, 0, 0, 0, 0]);
    expect(magicOf({ cls: "paladino", level: 1 })).toBeNull();
    expect(magicOf({ cls: "guerreiro", level: 20 })).toBeNull();
  });

  test("contadores", () => {
    expect(countersOf({ cls: "ladino", level: 5 })).toContainEqual({ id: "furtivo", label: "Ataque furtivo", value: "3d6" });
    expect(countersOf({ cls: "barbaro", level: 20 })).toContainEqual({ id: "furias", label: "Fúrias por dia", value: "sem limite" });
    expect(countersOf({ cls: "paladino", level: 4 })).toContainEqual({ id: "maos", label: "Cura pelas mãos", value: "20 PV por dia" });
  });

  test("subclasse de fora do SRD só tira o que era da subclasse", () => {
    const srd = featuresOf({ cls: "guerreiro", level: 10 });
    const other = featuresOf({ cls: "guerreiro", level: 10, subclass: "Mestre de Batalha" });
    expect(srd.some((f) => f.sub)).toBe(true);
    expect(names(other)).toEqual(names(srd.filter((f) => !f.sub)));
    expect(Object.keys(SUBCLASSES)).toHaveLength(12);
  });
});

describe("regras que a ficha usa das tabelas", () => {
  test("especialização dobra a proficiência", () => {
    const c = draftCharacter("Sombra", "humano", "ladino", "#2f6fde", 1);
    expect(expertiseOf(c)).toBe(2);
    const [twice, once] = [c.expertise![0]!, c.skills.find((s) => !c.expertise!.includes(s))!];
    const d = derive({ ...c, base: { for: 9, des: 9, con: 9, int: 9, sab: 9, car: 9 } });
    expect(d.skills[twice]).toMatchObject({ mod: 4, expert: true });
    expect(d.skills[once]).toMatchObject({ mod: 2, expert: false });
  });

  test("monge corre mais e bate mais forte com o nível, bárbaro também corre", () => {
    const monk = derive(draftCharacter("Lin", "humano", "monge", "#2f6fde", 11));
    expect(monk.speed).toBe(15);
    expect(monk.attacks.find((a) => a.id === "desarmado")?.damage).toMatch(/^1d8/);
    expect(derive(draftCharacter("Urg", "humano", "barbaro", "#2f6fde", 5)).speed).toBe(12);
  });

  test("bônus de raça para em 20, valor de item não encolhe", () => {
    const c = draftCharacter("Rok", "meioorc", "guerreiro", "#2f6fde", 4);
    expect(finalAbilities({ ...c, base: { ...c.base, for: 19 } }).for).toBe(20);
    expect(finalAbilities({ ...c, base: { ...c.base, for: 23 } }).for).toBe(23);
  });

  test("PV e CA acertados à mão valem no lugar da conta", () => {
    const c = draftCharacter("Rok", "humano", "guerreiro", "#2f6fde", 4);
    expect(derive({ ...c, fixed: { maxHp: 51, ac: 20 } })).toMatchObject({ maxHp: 51, ac: 20 });
  });

  test("pontos de atributo dos níveis: contam, somam no que a classe usa e param em 20", () => {
    const c = draftCharacter("Rok", "humano", "guerreiro", "#2f6fde", 8);
    expect(pointsLeft({ ...c, level: 1 })).toBe(0);
    expect(pointsLeft(c)).toBe(6);
    const base = spendPoints(c, 6);
    expect(finalAbilities({ ...c, base }).for).toBe(20);
    expect(pointsLeft({ ...c, base })).toBe(0);
    // Subindo de nível, só contam os que chegaram agora.
    const old = { ...c, base: { for: 9, des: 9, con: 9, int: 9, sab: 9, car: 9 }, level: 5 };
    expect(pointsLeft({ ...old, level: 6 }, old)).toBe(2);
  });

  test("trocar a raça mantendo os atributos finais", () => {
    const c = draftCharacter("Rok", "humano", "guerreiro", "#2f6fde", 4);
    const want = finalAbilities(c);
    const next = { ...c, race: "anao" as const, freeBonus: [] };
    expect(finalAbilities({ ...next, base: baseFor(next, want) })).toEqual(want);
  });
});
