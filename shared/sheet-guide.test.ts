import { describe, expect, test } from "vitest";
import equipment from "../public/srd/equipamentos.json";
import { derive, draftCharacter } from "./character";
import {
  ADVENTURE_PACKS,
  BACKGROUNDS,
  NOTES_LIMIT,
  POINT_BUY_BUDGET,
  RACE_NAMES,
  SHIELD_COST,
  SHIELD_WEIGHT,
  WEAPON_PROPS,
  appendItemToNotes,
  armorPreview,
  assignScoresByClass,
  classProficiencySummary,
  hasArmorProficiency,
  hasNoteItem,
  hasWeaponProficiency,
  isStandardArray,
  nextPointCost,
  packNoteText,
  pointBuySpent,
  roll4d6Set,
  shieldPreview,
  standardArrayForClass,
  suggestName,
  swapStandardScore,
  weaponPreview,
} from "./sheet-guide";
import { ARMOR_IDS, CLASS_IDS, RACE_IDS, STANDARD_ARRAY, WEAPON_IDS, armorOf, weaponOf, type ArmorId, type WeaponId, type WeaponPropId } from "./srd";

const ARMOR_INDEX: Partial<Record<ArmorId, string>> = {
  couro: "leather-armor",
  courobatido: "studded-leather-armor",
  peles: "hide-armor",
  camisao: "chain-shirt",
  escamas: "scale-mail",
  peitoral: "breastplate",
  meiaarmadura: "half-plate-armor",
  aneis: "ring-mail",
  malha: "chain-mail",
  talas: "splint-armor",
  placas: "plate-armor",
};

const WEAPON_INDEX: Partial<Record<WeaponId, string>> = {
  adaga: "dagger",
  arcocurto: "shortbow",
  arcolongo: "longbow",
  besta: "crossbow-light",
  bordao: "quarterstaff",
  cimitarra: "scimitar",
  clava: "club",
  espadacurta: "shortsword",
  espadagrande: "greatsword",
  espadalonga: "longsword",
  lanca: "spear",
  maca: "mace",
  machadao: "greataxe",
  machadinha: "handaxe",
  martelo: "warhammer",
  rapieira: "rapier",
};

const PROP_MAP: Record<string, WeaponPropId> = {
  finesse: "acuidade",
  light: "leve",
  heavy: "pesada",
  "two-handed": "duasmaos",
  versatile: "versatil",
  thrown: "arremesso",
  ammunition: "municao",
  loading: "recarga",
  monk: "monge",
};

const fmtCost = (c: { quantity: number; unit: string }) => `${c.quantity.toLocaleString("pt-BR")} ${c.unit}`;

describe("metadados SRD de armaduras, armas e pacotes", () => {
  test("todas as armaduras conferem com public/srd/equipamentos.json", () => {
    for (const id of ARMOR_IDS) {
      const a = armorOf(id);
      expect(a.about.length, id).toBeGreaterThan(10);
      const idx = ARMOR_INDEX[id];
      if (!idx) continue;
      const srd = equipment.find((e) => e.index === idx);
      expect(srd, idx).toBeDefined();
      expect(a.base, id).toBe(srd!.armor_class!.base);
      expect(Boolean(a.stealthDisadv), id).toBe(Boolean(srd!.stealth_disadvantage));
      expect(a.minStr ?? 0, id).toBe(srd!.str_minimum ?? 0);
      expect(a.weight, id).toBe(srd!.weight);
      expect(a.cost, id).toBe(fmtCost(srd!.cost!));
    }
    const shield = equipment.find((e) => e.index === "shield")!;
    expect(SHIELD_WEIGHT).toBe(shield.weight);
    expect(SHIELD_COST).toBe(fmtCost(shield.cost!));
  });

  test("todas as armas conferem com public/srd/equipamentos.json", () => {
    for (const id of WEAPON_IDS) {
      const w = weaponOf(id);
      expect(w.about.length, id).toBeGreaterThan(10);
      for (const p of w.props) expect(WEAPON_PROPS[p], `${id}:${p}`).toBeDefined();
      const idx = WEAPON_INDEX[id];
      if (!idx) continue;
      const srd = equipment.find((e) => e.index === idx);
      expect(srd, idx).toBeDefined();
      expect(w.die, id).toBe(srd!.damage!.damage_dice);
      expect(w.versatileDie, id).toBe(srd!.two_handed_damage?.damage_dice);
      expect(w.weight, id).toBe(srd!.weight);
      expect(w.cost, id).toBe(fmtCost(srd!.cost!));
      const expectedProps = (srd!.properties ?? []).map((p) => PROP_MAP[p.index]).sort();
      expect([...w.props].sort(), id).toEqual(expectedProps);
    }
  });

  test("os 7 pacotes iniciais conferem com public/srd/equipamentos.json", () => {
    const srdPacks = equipment.filter((e) => e.gear_category?.index === "equipment-packs");
    expect(ADVENTURE_PACKS).toHaveLength(srdPacks.length);
    for (const pack of ADVENTURE_PACKS) {
      const srd = srdPacks.find((p) => p.index === pack.srdIndex);
      expect(srd, pack.srdIndex).toBeDefined();
      expect(pack.name).toBe(srd!.name);
      expect(pack.cost).toBe(fmtCost(srd!.cost!));
      const expectedItems = srd!.contents!.map((c) => (c.quantity > 1 ? `${c.quantity}× ${c.item.name}` : c.item.name));
      expect(pack.items).toEqual(expectedItems);
    }
  });
});

describe("prévias ao vivo de equipamento", () => {
  test("armorPreview bate com derive().ac em todas as classes, armaduras e escudo", () => {
    for (const cls of CLASS_IDS) {
      for (const subclass of [undefined, "Outra"]) {
        const base = { ...draftCharacter("Teste", "humano", cls, "#2f6fde", 3), subclass };
        for (const armor of ARMOR_IDS) {
          for (const shield of [false, true]) {
            const p = armorPreview(base, armor, shield);
            const expected = derive({ ...base, armor, shield, fixed: undefined }).ac;
            expect(p.ac, `${cls}/${subclass ?? "SRD"}/${armor}/escudo:${shield}`).toBe(expected);
            expect(p.formula.length).toBeGreaterThan(0);
          }
        }
      }
    }
  });

  test("weaponPreview bate com derive().attacks em todas as classes e armas", () => {
    for (const cls of CLASS_IDS) {
      const c = draftCharacter("Teste", "humano", cls, "#2f6fde", 5);
      for (const weapon of WEAPON_IDS) {
        const p = weaponPreview(c, weapon);
        const derived = derive({ ...c, weapons: [weapon] }).attacks[0]!;
        expect([p.hit, p.damage], `${cls}/${weapon}`).toEqual([derived.hit, derived.damage]);
      }
    }
    for (const level of [1, 5, 11, 17]) {
      const monk = draftCharacter("Lin", "humano", "monge", "#2f6fde", level);
      const p = weaponPreview(monk, "desarmado");
      const d = derive({ ...monk, weapons: ["desarmado"] }).attacks[0]!;
      expect([p.hit, p.damage]).toEqual([d.hit, d.damage]);
      expect(p.usedReason).toBe("monge");
    }
  });

  test("proficiências especiais e avisos funcionam sem bloquear", () => {
    const lifeCleric = draftCharacter("Irina", "humano", "clerigo", "#2f6fde", 1);
    expect(hasArmorProficiency(lifeCleric, "pesada")).toEqual({ proficient: true, source: "Domínio da Vida" });
    expect(hasArmorProficiency({ ...lifeCleric, subclass: "Guerra" }, "pesada").proficient).toBe(false);

    const elfWizard = draftCharacter("Aelar", "elfo", "mago", "#2f6fde", 1);
    expect(hasWeaponProficiency(elfWizard, "arcolongo")).toEqual({ proficient: true, source: "Alto elfo" });
    expect(hasWeaponProficiency(elfWizard, "machadao").proficient).toBe(false);

    const dwarfWizard = draftCharacter("Bram", "anao", "mago", "#2f6fde", 1);
    expect(hasWeaponProficiency(dwarfWizard, "martelo")).toEqual({ proficient: true, source: "Anão da colina" });

    const halflingFighter = draftCharacter("Tobi", "halfling", "guerreiro", "#2f6fde", 1);
    expect(weaponPreview(halflingFighter, "espadagrande").warnings.some((w) => /Pequenas/.test(w))).toBe(true);
    expect(weaponPreview(halflingFighter, "espadalonga").warnings).toEqual([]);

    const barbarian = draftCharacter("Grom", "meioorc", "barbaro", "#e23b3b", 1);
    expect(armorPreview(barbarian, "placas").warnings.some((w) => /Fúria/.test(w))).toBe(true);

    const monk = draftCharacter("Lin", "humano", "monge", "#2f6fde", 1);
    expect(armorPreview(monk, "couro").warnings.some((w) => /monge/.test(w))).toBe(true);
    expect(shieldPreview(monk).warnings.some((w) => /monge/.test(w))).toBe(true);

    const greatswordFighter = { ...draftCharacter("Brom", "anao", "guerreiro", "#e23b3b", 1), weapons: ["espadagrande" as const] };
    expect(shieldPreview(greatswordFighter).warnings.some((w) => /duas mãos/.test(w))).toBe(true);

    const weakCleric = { ...draftCharacter("Clara", "humano", "clerigo", "#2f6fde", 1), base: { for: 8, des: 12, con: 14, int: 10, sab: 15, car: 13 } };
    expect(armorPreview(weakCleric, "malha").warnings.some((w) => /Força 13/.test(w))).toBe(true);
    expect(armorPreview(weakCleric, "malha").warnings.some((w) => /Furtividade/.test(w))).toBe(true);

    for (const cls of CLASS_IDS) {
      const summary = classProficiencySummary({ cls });
      expect(summary, cls).not.toMatch(/armaduras\s+todas\s+as\s+armaduras/i);
    }
  });
});

describe("atributos, nomes, antecedentes e mochila", () => {
  test("conjunto padrão soma exatamente 27 pontos na compra", () => {
    const arr = standardArrayForClass("guerreiro");
    expect(isStandardArray(arr)).toBe(true);
    expect(pointBuySpent(arr)).toBe(POINT_BUY_BUDGET);
    expect(pointBuySpent({ for: 7, des: 10, con: 10, int: 10, sab: 10, car: 10 })).toBeNull();
    expect(nextPointCost(8)).toBe(1);
    expect(nextPointCost(12)).toBe(1);
    expect(nextPointCost(13)).toBe(2);
    expect(nextPointCost(14)).toBe(2);
    expect(nextPointCost(15)).toBeNull();
  });

  test("troca automática no conjunto padrão preserva os seis valores", () => {
    const arr = standardArrayForClass("mago");
    const swapped = swapStandardScore(arr, "for", 15);
    expect(swapped.for).toBe(15);
    expect(swapped.int).toBe(8);
    expect(isStandardArray(swapped)).toBe(true);
    expect([...Object.values(swapped)].sort((a, b) => b - a)).toEqual([...STANDARD_ARRAY]);
  });

  test("rolagem 4d6 descarta o menor dado e atribui pela classe", () => {
    let i = 0;
    const seq = [1, 4, 5, 6, 2, 2, 3, 4, 6, 6, 6, 1, 3, 3, 3, 3, 1, 2, 4, 5, 2, 5, 5, 6];
    const set = roll4d6Set(() => seq[i++ % seq.length]!);
    expect(set).toHaveLength(6);
    expect(set[0]!.total).toBe(18);
    expect(set[0]!.dice[set[0]!.droppedIndex]).toBe(1);
    for (let k = 1; k < 6; k++) expect(set[k - 1]!.total).toBeGreaterThanOrEqual(set[k]!.total);
    const assigned = assignScoresByClass("mago", set.map((s) => s.total));
    expect(assigned.int).toBe(18);
  });

  test("sugestões de nome cobrem todas as raças e evitam repetir o atual", () => {
    for (const race of RACE_IDS) {
      expect(RACE_NAMES[race].length).toBeGreaterThanOrEqual(8);
      const first = suggestName(race, "", () => 1);
      const second = suggestName(race, first, () => 1);
      expect(second).not.toBe(first);
    }
    expect(BACKGROUNDS.length).toBe(9);
  });

  test("appendItemToNotes adiciona sem duplicar e respeita o limite", () => {
    const line = packNoteText(ADVENTURE_PACKS[0]!);
    const once = appendItemToNotes("", line);
    expect(once).toBe(`- ${line}`);
    expect(hasNoteItem(once, ADVENTURE_PACKS[0]!.name)).toBe(true);
    expect(appendItemToNotes(once, line)).toBe(once);
    const full = "a".repeat(NOTES_LIMIT - 2);
    expect(appendItemToNotes(full, "Corda")).toBe(full);
  });
});
