import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TIERS, encounterOf, weightOf, xpOf } from "./encounter";
import { MONSTER_IDS, monsterOf, type MonsterId } from "./srd";

const tier = (foes: MonsterId[], levels: number[]) => TIERS[encounterOf(foes, levels)!.tier];
const many = (id: MonsterId, n: number) => Array.from({ length: n }, () => id);

describe("termômetro do encontro", () => {
  it("o XP de cada ND é o da ficha do SRD, fora cinco fichas que fogem da própria tabela", () => {
    const book = JSON.parse(readFileSync(new URL("./beasts.gen.json", import.meta.url), "utf8")) as { en: string; xp: number }[];
    const off = MONSTER_IDS.filter((id) => {
      const b = book.find((q) => q.en === monsterOf(id).en);
      return b && b.xp !== xpOf(id);
    });
    // Quatro trazem metade do XP do ND que têm, e o guinchador não ataca mas vale 10. Aqui vale o ND.
    expect(off.sort()).toEqual(["brass-dragon-wyrmling", "deep-gnome-svirfneblin", "dretch", "riding-horse", "shrieker"]);
  });

  it("o exemplo clássico: quatro goblins contra quatro de nível 1", () => {
    expect(encounterOf(many("goblin", 4), [1, 1, 1, 1])).toEqual({ foes: 4, xp: 200, counts: 400, tier: 4 });
    expect(tier(["goblin"], [1, 1, 1, 1])).toBe("Trivial");
    expect(tier(many("goblin", 2), [1, 1, 1, 1])).toBe("Fácil");
    expect(tier(many("goblin", 3), [1, 1, 1, 1])).toBe("Difícil");
  });

  it("o limite já conta: três de nível 3 e um de nível 2 somam 275, 550, 825 e 1400", () => {
    const party = [3, 3, 3, 2];
    expect(tier(["ogro"], party)).toBe("Fácil");
    expect(tier(["ogro", "goblin"], party)).toBe("Médio");
    expect(tier(["ogro", "goblin", "goblin"], party)).toBe("Difícil");
    expect(tier(["ogro", "ogro"], party)).toBe("Difícil");
    expect(tier(["ogro", "ogro", "goblin"], party)).toBe("Mortal");
  });

  it("o bando pesa, mais para uma dupla e menos para um grupo de seis", () => {
    expect([1, 2, 3, 6, 7, 10, 11, 14, 15, 40].map((n) => weightOf(n, 4))).toEqual([1, 1.5, 2, 2, 2.5, 2.5, 3, 3, 4, 4]);
    expect([1, 2, 15].map((n) => weightOf(n, 2))).toEqual([1.5, 2, 5]);
    expect([1, 2, 15].map((n) => weightOf(n, 6))).toEqual([0.5, 1, 3]);
  });

  it("sem um dos lados não há conta, e bicho sem ataque não entra no bando", () => {
    expect(encounterOf([], [3])).toBeNull();
    expect(encounterOf(["goblin"], [])).toBeNull();
    expect(encounterOf(["frog"], [1])).toBeNull();
    expect(encounterOf(["goblin", "frog"], [1, 1, 1])).toMatchObject({ foes: 1, xp: 50, counts: 50 });
  });
});
