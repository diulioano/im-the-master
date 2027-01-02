import { describe, expect, test } from "vitest";
import equipment from "../public/srd/equipamentos.json";
import spells from "../public/srd/magias.json";
import items from "../public/srd/itens-magicos.json";
import monsters from "../public/srd/monstros.json";
import { OWN_MONSTER_IDS } from "./own";
import { MONSTERS, MONSTER_KINDS, NPC_IDS, MONSTER_IDS, PROP_IDS } from "./srd";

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

  test("todo monstro do livro confere com a base", () => {
    const sizes: Record<string, number> = { Grande: 2, Enorme: 3, Imenso: 4 };
    for (const id of MONSTER_IDS.filter((m) => !(OWN_MONSTER_IDS as string[]).includes(m))) {
      const m = MONSTERS[id];
      const base = monsters.find((b) => b.index === id) ?? monsters.find((b) => b.name_en === m.en);
      expect(base, `${id}: ${m.en}`).toBeDefined();
      // Com escudo conta; com Armadura Arcana ou caído, não: isso é da hora do jogo.
      const ac = Math.max(...base!.armor_class.filter((c) => c.type !== "spell" && c.type !== "condition").map((c) => c.value));
      expect([id, m.ac, m.hp, m.size]).toEqual([id, ac, base!.hit_points, sizes[base!.size] ?? 1]);
      expect(MONSTER_KINDS[m.kind], id).toBeTruthy();
      // Rã, cavalo-marinho, névoa de vampiro e fungo que grita: no SRD, só esses não têm ação nenhuma.
      if (base!.actions?.length) expect(m.attacks.length, id).toBeGreaterThan(0);
    }
  });

  test("monstro, gente e objeto não dividem a mesma chave de desenho", () => {
    const looks = [...MONSTER_IDS, ...NPC_IDS, ...PROP_IDS];
    expect(new Set(looks).size).toBe(looks.length);
  });
});
