import { describe, expect, it } from "vitest";
import { ArmSchema, CharacterSchema, DAMAGE_TYPES, derive, draftCharacter, type Arm } from "./character";
import { addUp, parseFormula } from "./dice";
import { EFFECT_STYLE, guessEffectKind } from "./effects";
import { fromJson, fromText, toFile } from "./import";
import { WEAPON_IDS } from "./srd";

/** Guerreiro de nível 1: FOR +2, DES +2, proficiência +2 (ver `draftCharacter`). */
const brom = draftCharacter("Brom", "humano", "guerreiro", "#e23b3b");
const { mods, proficiency } = derive(brom);
const line = (arm: Arm) => derive({ ...brom, arms: [arm], weapons: [] }).attacks[0]!;

describe("armas próprias", () => {
  it("bônus entra no acerto e no dano, e vira o nome quando não há outro", () => {
    const plain = derive({ ...brom, weapons: ["espadalonga"] }).attacks[0]!;
    const magic = line({ base: "espadalonga", bonus: 2 });
    expect(magic).toMatchObject({ name: "Espada longa +2", hit: plain.hit + 2, damage: addUp([plain.damage], 2), reach: plain.reach, strike: plain.strike });
    expect(magic.magic).toBeUndefined();
  });
  it("dano extra soma na mesma fórmula e diz o tipo", () => {
    const ice = line({ base: "espadalonga", name: "Espada do Gelo", bonus: 1, extra: { dice: "1d6", type: "frio" } });
    expect(ice).toMatchObject({ name: "Espada do Gelo", damage: `1d8+1d6+${mods.for + 1}`, type: "cortante e frio", magic: "frio", strike: "corte" });
  });
  it("ataque inventado: outro dado, outro tipo, outro atributo e ajuste só no acerto", () => {
    const claw = line({ base: "desarmado", name: "Garra de sombra", die: "2d4", type: "necrótico", ability: "car", hit: -2 });
    expect(claw).toMatchObject({ hit: mods.car + proficiency - 2, damage: addUp(["2d4"], mods.car), type: "necrótico", magic: "necrótico", reach: 1.5 });
  });
  it("vêm antes das comuns, e a ficha antiga continua valendo", () => {
    expect(derive({ ...brom, arms: [{ base: "adaga", bonus: 1 }], weapons: ["maca"] }).attacks.map((a) => a.name)).toEqual(["Adaga +1", "Maça"]);
    expect(CharacterSchema.parse(brom)).toEqual(brom);
  });
  it("nenhuma combinação passa do que a rolagem aceita", () => {
    for (const base of WEAPON_IDS) {
      const all = line({ base, bonus: 3, hit: 10, die: "10d10+10d10", extra: { dice: "10d12+10d12", type: "energia" } });
      expect(parseFormula(all.damage), all.damage).not.toBeNull();
    }
  });
  it("recusa o que não é dado", () => {
    for (const dice of ["fogo", "1d7", "", "1d6; 2", "99999999999999"]) expect(ArmSchema.safeParse({ base: "adaga", extra: { dice, type: "fogo" } }).success, dice).toBe(false);
    expect(ArmSchema.safeParse({ base: "adaga", bonus: 9 }).success).toBe(false);
    // Dois punhados de 21 dados passariam do que a mesa rola de uma vez.
    expect(ArmSchema.safeParse({ base: "adaga", die: "21d6" }).success).toBe(false);
  });
  it("viaja no arquivo da ficha, e a ficha de fora com +1 no acerto e no dano chega mágica", () => {
    const arms: Arm[] = [{ base: "espadalonga", name: "Espada do Gelo", bonus: 1, extra: { dice: "1d6", type: "frio" } }];
    const back = fromJson(toFile({ ...brom, arms }), "#e23b3b");
    expect(back.ok && back.character.arms).toEqual(arms);

    const sheet = (weapon: string) => fromText(`Nome: Lyra\nRaça: Humana\nClasse: Guerreira 1\nForça: 16\nDestreza: 14\nConstituição: 14\nInteligência: 10\nSabedoria: 10\nCarisma: 10\nAtaques:\n${weapon}`, "#e23b3b");
    const magic = sheet("Espada longa +1 de Neve +6 (1d8+4)");
    expect(magic.ok && [magic.character.weapons, magic.character.arms?.[0]]).toMatchObject([[], { base: "espadalonga", bonus: 1 }]);
    // +2 só no acerto é estilo de luta: fica a comum, com o aviso.
    const style = sheet("Arco longo +6 (1d8+2)");
    expect(style.ok && [style.character.weapons, style.character.arms, style.check.join(" ")]).toEqual([["arcolongo"], undefined, expect.stringContaining("acerte em Equipamento")]);
  });
  it("cada tipo de dano mágico tem a sua cor de golpe", () => {
    const kinds = DAMAGE_TYPES.slice(3).map((t) => guessEffectKind(t));
    expect(new Set(kinds).size).toBe(kinds.length);
    for (const k of kinds) expect(EFFECT_STYLE[k]).toBeDefined();
  });
});
