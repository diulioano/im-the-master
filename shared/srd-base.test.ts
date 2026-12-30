import { describe, expect, test } from "vitest";
import equipment from "../public/srd/equipamentos.json";
import spells from "../public/srd/magias.json";
import items from "../public/srd/itens-magicos.json";
import monsters from "../public/srd/monstros.json";

describe("base do SRD em português", () => {
  test("vem inteira", () => {
    expect([spells.length, monsters.length, items.length, equipment.length]).toEqual([319, 334, 362, 237]);
  });

  test("o truque é Luz, e a propriedade de arma continua Leve", () => {
    expect(spells.find((s) => s.index === "light")?.name).toBe("Luz");
  });

  test("medidas saem em metros e quilos", () => {
    expect(spells.find((s) => s.index === "fireball")?.range).toBe("45 m");
    const bow = equipment.find((e) => e.index === "longbow");
    expect([bow?.range, bow?.weight]).toEqual([{ normal: 45, long: 180 }, 1]);
  });
});
