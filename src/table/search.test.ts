/** A busca precisa achar o que a pessoa quis dizer, não o que ela escreveu certinho. */
import { describe, expect, it } from "vitest";
import { COMBAT_RULES, CONDITION_RULES, SKILL_RULES } from "../../shared/rules";
import { ABILITIES, ABILITY_NAME, CONDITIONS, CONDITION_IDS, MONSTERS, MONSTER_IDS, SKILLS, SKILL_IDS } from "../../shared/srd";
import { pieces, plain, rank, score } from "./search";

const ALL = [
  ...SKILL_IDS.map((s) => ({ name: SKILLS[s].name, words: SKILL_RULES[s].words })),
  ...ABILITIES.map((a) => ({ name: `Resistência de ${ABILITY_NAME[a]}`, words: "saving throw salvamento" })),
  ...ABILITIES.map((a) => ({ name: `Teste de ${ABILITY_NAME[a]}`, words: "" })),
  ...MONSTER_IDS.map((m) => ({ name: MONSTERS[m].name, words: "" })),
  ...CONDITION_IDS.map((c) => ({ name: CONDITIONS[c], words: CONDITION_RULES[c].words })),
  ...COMBAT_RULES,
];
const first = (q: string) => rank(q, ALL, 5)[0]?.name;

describe("achar pelo nome", () => {
  it.each([
    ["perc", "Percepção"],
    ["PERCEPCAO", "Percepção"],
    ["furt", "Furtividade"],
    ["res des", "Resistência de Destreza"],
    ["resistência de força", "Resistência de Força"],
    ["teste de car", "Teste de Carisma"],
    ["lidar", "Lidar com animais"],
    ["caido", "Caído"],
    ["coruja", "Coruja"],
    ["urso coruja", "Urso-coruja"],
    ["oportunidade", "Ataque de oportunidade"],
    ["0 pv", "A 0 PV"],
  ])("“%s” é %s", (q, name) => expect(first(q)).toBe(name));

  it.each([
    ["stealth", "Furtividade"],
    ["prone", "Caído"],
    ["dodge", "Esquivar"],
    ["poção", "Usar um objeto"],
  ])("também por outro nome: “%s” é %s", (q, name) => expect(first(q)).toBe(name));

  it.each([
    ["goblim", "Goblin"],
    ["percpeção", "Percepção"],
    ["esqeleto", "Esqueleto"],
    ["intuicção", "Intuição"],
  ])("perdoa uma letra: “%s” é %s", (q, name) => expect(first(q)).toBe(name));

  it("o parecido só entra quando nada casou direito", () => {
    expect(rank("caid", ALL, 9).map((x) => x.name)).toEqual(["Caído"]);
    expect(rank("cor", ALL, 9).map((x) => x.name)).not.toContain("Medicina");
  });
  it("não inventa quando nada casa", () => {
    expect(rank("xilofone", ALL, 5)).toEqual([]);
    expect(rank("", ALL, 5)).toEqual([]);
    expect(rank("  - ", ALL, 5)).toEqual([]);
  });
  it("toda palavra digitada conta", () => {
    expect(score("resistência xilofone", "Resistência de Força")).toBe(0);
    expect(score("de", "Resistência de Força")).toBeGreaterThan(0);
  });
  it("o nome vale mais que o apelido", () => {
    expect(rank("magia", [{ name: "Arcanismo", words: "magia" }, { name: "Magia" }], 5).map((x) => x.name)).toEqual(["Magia", "Arcanismo"]);
  });
});

describe("grifar o que casou", () => {
  const marked = (q: string, name: string) => pieces(q, name).map((p) => (p.hit ? `[${p.text}]` : p.text)).join("");
  it("com acento no lugar certo", () => {
    expect(marked("percepc", "Percepção")).toBe("[Percepç]ão");
    expect(marked("res des", "Resistência de Destreza")).toBe("[Res]istência de [Des]treza");
    expect(marked("coruja", "Urso-coruja")).toBe("Urso-[coruja]");
    expect(marked("stealth", "Furtividade")).toBe("Furtividade");
  });
  it("não se perde com nome estranho", () => {
    expect(plain("Çãé🐉")).toBe("cae🐉");
    expect(marked("ze", "Zé 🐉")).toBe("[Zé] 🐉");
    expect(marked("", "Zé")).toBe("Zé");
  });
});

describe("as regras curtas", () => {
  it("cabem num bilhete", () => {
    for (const r of [...Object.values(CONDITION_RULES), ...COMBAT_RULES]) {
      expect(r.text.length, r.text).toBeLessThan(230);
      expect(r.text).toMatch(/[.?]$/);
    }
  });
});
