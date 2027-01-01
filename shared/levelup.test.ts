import { describe, expect, it } from "vitest";
import { CharacterSchema, PENCILS, derive, draftCharacter, finalAbilities, pointsLeft } from "./character";
import { bumpAt, changesOf, choosesPath, grow, newsAt, suggestRaise } from "./levelup";
import { CLASS_IDS } from "./srd";

const made = (race: Parameters<typeof draftCharacter>[1], cls: Parameters<typeof draftCharacter>[2], level: number) => draftCharacter("Aurora", race, cls, PENCILS[5], level);

describe("subir de nível", () => {
  it("na média, a ficha é a mesma que o montador faria naquele nível", () => {
    for (const cls of CLASS_IDS)
      for (let level = 1; level < 20; level++) {
        const c = made("anao", cls, level);
        const next = grow(c);
        expect(next.level).toBe(level + 1);
        expect(next.fixed, `${cls} ${level}`).toBeUndefined();
        expect(derive(next).maxHp).toBe(derive({ ...c, level: level + 1 }).maxHp);
      }
  });

  it("o dado troca a média só deste nível, com a Constituição e o bônus da raça", () => {
    const c = made("anao", "guerreiro", 3);
    const { mods } = derive(c);
    const now = derive(c).maxHp;
    // Anão: +1 por nível.
    expect(derive(grow(c, {}, 1)).maxHp).toBe(now + Math.max(1, 1 + mods.con) + 1);
    expect(derive(grow(c, {}, 10)).maxHp).toBe(now + 10 + mods.con + 1);
    // Saiu a média: não há o que guardar à mão.
    expect(grow(c, {}, 6).fixed).toBeUndefined();
  });

  it("Constituição fraca nunca tira PV, e quem rolava continua de onde estava", () => {
    const weak = { ...made("elfo", "mago", 3), base: { for: 8, des: 14, con: 3, int: 15, sab: 12, car: 10 } };
    expect(derive(grow(weak, {}, 1)).maxHp).toBe(derive(weak).maxHp + 1);
    const c = { ...made("humano", "guerreiro", 3), fixed: { maxHp: 40, ac: 19 } };
    expect(grow(c, {}, 10).fixed).toEqual({ maxHp: 40 + 10 + derive(c).mods.con, ac: 19 });
  });

  it("subir Constituição vale para todos os níveis", () => {
    const c = { ...made("humano", "guerreiro", 3), base: { for: 15, des: 12, con: 13, int: 8, sab: 10, car: 10 } };
    const con = finalAbilities(c).con;
    expect(con % 2).toBe(0);
    const flat = derive(grow(c)).maxHp;
    expect(derive(grow(c, { raise: ["con", "con"] })).maxHp).toBe(flat + 4);
  });

  it("o aumento sugerido segue a classe e não passa de 20; o talento fica no lugar dele", () => {
    const c = made("elfo", "mago", 3);
    expect(bumpAt(c, 4)).toBe(true);
    expect(bumpAt(c, 5)).toBe(false);
    expect(bumpAt(made("humano", "guerreiro", 5), 6)).toBe(true);
    expect(suggestRaise(c)).toEqual(["int", "int"]);
    const top = { ...c, base: { ...c.base, int: 20 } };
    expect(suggestRaise(top)).not.toContain("int");
    expect(finalAbilities(grow(top, { raise: ["int", "int"] })).int).toBe(finalAbilities(top).int);
    const gifted = grow(c, { raise: ["int"], feat: "Agarrador" });
    expect(gifted).toMatchObject({ feats: ["Agarrador"], base: c.base });
    // O montador não cobra de novo os dois pontos que viraram talento.
    expect(pointsLeft(gifted, c)).toBe(0);
    expect(pointsLeft(grow(c), c)).toBe(2);
    expect(CharacterSchema.safeParse(gifted).success).toBe(true);
  });

  it("conta o que mudou: espaços, contadores e o que a classe ganhou", () => {
    const c = made("elfo", "mago", 2);
    const next = grow(c);
    expect(changesOf(c, next)).toEqual(expect.arrayContaining([{ label: "Espaços de 2º círculo", from: "0", to: "2" }, { label: "Espaços de 1º círculo", from: "3", to: "4" }]));
    expect(changesOf(made("humano", "ladino", 4), grow(made("humano", "ladino", 4)))).toEqual(expect.arrayContaining([{ label: "Bônus de proficiência", from: "+2", to: "+3" }, { label: "Ataque furtivo", from: "2d6", to: "3d6" }]));
    expect(newsAt(grow(made("humano", "guerreiro", 3))).map((f) => f.name)).not.toContain("Aumento de atributo");
    expect(choosesPath(grow(made("humano", "guerreiro", 2)))).toBe(true);
    expect(choosesPath(grow(made("humano", "guerreiro", 3)))).toBe(false);
  });
});
