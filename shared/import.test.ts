import { describe, expect, test } from "vitest";
import { CharacterSchema, derive, draftCharacter } from "./character";
import { fileName, fromFields, fromJson, fromText, toFile, type ImportResult, type SheetField } from "./import";

const RED = "#e23b3b" as const;
const fields = (o: Record<string, string | boolean>): SheetField[] => Object.entries(o).map(([name, value]) => ({ name, value }));
function good(r: ImportResult) {
  if (!r.ok) throw new Error(r.error);
  // Tudo que sai daqui tem de caber no servidor.
  expect(CharacterSchema.safeParse({ ...r.character, name: r.character.name || "?" }).success).toBe(true);
  return { ...r, c: r.character, d: derive(r.character) };
}

describe("PDF oficial da 5ª edição", () => {
  const sheet = {
    CharacterName: "Brenna Pedraferro",
    ClassLevel: "Clérigo 3",
    Background: "Acólita",
    "Race ": "Anã da colina",
    STR: "14", STRmod: "+2", DEX: "8", "DEXmod ": "-1", CON: "15", CONmod: "+2",
    INT: "10", INTmod: "0", WIS: "17", WISmod: "+3", CHA: "12", CHamod: "+1",
    ProfBonus: "+2", AC: "18", HPMax: "27", HPCurrent: "19",
    "Wpn Name": "Mace", "Wpn1 AtkBonus": "+4", "Wpn1 Damage": "1d6+2",
    GP: "37", SP: "4", Equipment: "Cota de malha, Escudo, Símbolo sagrado",
    "Check Box 28": true, "Check Box 29": true, "Check Box 32": true, "Check Box 37": true, "Check Box 23": false,
  };

  test("lê tudo sem pedir conferência", () => {
    const { c, d, check, read } = good(fromFields(fields(sheet), RED));
    expect(c).toMatchObject({ name: "Brenna Pedraferro", race: "anao", cls: "clerigo", level: 3, background: "Acólita", armor: "malha", shield: true, weapons: ["maca"], gold: 37, hp: 19 });
    expect(d.abilities).toEqual({ for: 14, des: 8, con: 15, int: 10, sab: 17, car: 12 });
    expect(d).toMatchObject({ maxHp: 27, ac: 18 });
    expect([...c.skills].sort()).toEqual(["historia", "intuicao", "medicina", "religiao"]);
    expect(c.fixed).toBeUndefined();
    expect(c.notes).toContain("Símbolo sagrado");
    expect(c.notes).toContain("4 PPr (prata)");
    // Domínio não tem campo próprio nessa ficha: é a única coisa a confirmar.
    expect(check).toEqual(["A ficha não diz domínio. Deixei Vida, do SRD."]);
    expect(read).toContain("perícias");
  });

  test("entende quem escreveu o modificador no lugar do valor", () => {
    const swapped = { ...sheet, STR: "+2", STRmod: "14", DEX: "-1", "DEXmod ": "8", CON: "+2", CONmod: "15", INT: "0", INTmod: "10", WIS: "+3", WISmod: "17", CHA: "+1", CHamod: "12" };
    expect(good(fromFields(fields(swapped), RED)).d.abilities).toEqual({ for: 14, des: 8, con: 15, int: 10, sab: 17, car: 12 });
  });

  test("PV e CA diferentes da conta ficam os da ficha, com aviso", () => {
    const { c, d, check } = good(fromFields(fields({ ...sheet, HPMax: "31", HPCurrent: "31", AC: "19" }), RED));
    expect(c.fixed).toEqual({ maxHp: 31, ac: 19 });
    expect(d).toMatchObject({ maxHp: 31, ac: 19 });
    expect(check.join(" ")).toMatch(/PV máximo 31.*dá 27|CA 19.*dá 18/);
  });

  test("formulário em branco com zeros e exemplos não é personagem", () => {
    expect(fromFields(fields({ STR: "10", DEX: "10", AC: "10", GP: "0", "Spells 1014": "spell" }), RED).ok).toBe(false);
    expect(good(fromFields(fields({ ...sheet, "Spells 1014": "spell", "Spells 1015": "Bênção", "Spells 1016": "Bênção" }), RED)).c.notes).toMatch(/Magias: Bênção(\n|$)/);
  });

  test("formulário em branco pede o texto", () => {
    const r = fromFields(fields({ CharacterName: "", ClassLevel: " ", "Check Box 23": false }), RED);
    expect(r).toMatchObject({ ok: false });
    expect(!r.ok && r.error).toContain("vazios");
  });
});

test("PDF do D&D Beyond: magias por círculo, especialização e multiclasse", () => {
  const { c, d, check } = good(
    fromFields(
      [
        ...fields({
          CharacterName: "Tamsin", "CLASS  LEVEL": "Rogue 4 / Fighter 1", RACE: "Lightfoot Halfling", BACKGROUND: "Criminal",
          STR: "8", STRmod: "-1", DEX: "18", DEXmod: "+4", CON: "14", CONmod: "+2", INT: "12", INTmod: "+1", WIS: "10", WISmod: "+0", CHA: "14", CHamod: "+2",
          StealthProf: "E", StealthBonus: "+10", AcrobaticsProf: "P", DeceptionProf: "P", PerceptionProf: "", MaxHP: "39", CurrentHP: "--", AC: "15",
          "Wpn Name": "Dagger", "Wpn1 AtkBonus": "+7", "Wpn1 Damage": "1d4+4 Piercing", "Eq Name0": "Leather Armor", "Eq Qty0": "1", "Eq Name1": "Torch", "Eq Qty1": "10",
        }),
        { name: "spellHeader0", value: "=== CANTRIPS ===" },
        { name: "spellName0", value: "Mage Hand" },
        { name: "spellHeader1", value: "=== 1st LEVEL ===" },
        // O nome do campo se repete na página seguinte.
        { name: "spellName0", value: "Shield" },
      ],
      RED,
    ),
  );
  expect(c).toMatchObject({ race: "halfling", cls: "ladino", level: 5, armor: "couro", weapons: ["adaga"], expertise: ["furtividade"], fixed: { maxHp: 39 } });
  expect(d.skills.furtividade.mod).toBe(10);
  expect(c.skills).not.toContain("percepcao");
  expect(check.join(" ")).toContain("multiclasse");
  expect(c.notes).toContain("Truques: Mage Hand\n1º círculo: Shield");
  expect(c.notes).toContain("Torch (10)");
});

test("ficha brasileira de campos numerados", () => {
  const blank = Object.fromEntries(Array.from({ length: 70 }, (_, i) => [`Campo de Texto ${i + 100}`, ""]));
  const { c, d } = good(
    fromFields(fields({ ...blank, "Campo de Texto 0": "Iara", "Campo de Texto 8": "Druida 2", "Campo de Texto 13": "Meio-elfa", "Campo de Texto 27": "10", "Campo de Texto 30": "14", "Campo de Texto 32": "13", "Campo de Texto 35": "12", "Campo de Texto 36": "17", "Campo de Texto 38": "10", "Caixa de Seleção 18": true, "Caixa de Seleção 19": true }), RED),
  );
  expect(c).toMatchObject({ name: "Iara", race: "meioelfo", cls: "druida", level: 2 });
  expect(d.abilities).toEqual({ for: 10, des: 14, con: 13, int: 12, sab: 17, car: 10 });
  expect(c.skills).toEqual(["natureza", "percepcao"]);
});

describe("texto colado", () => {
  test("frase corrida, sem rótulo em tudo", () => {
    const { c, d } = good(fromText("Thorin Escudo de Carvalho\nAnão guerreiro de nível 4, campeão\nFOR 17 (+3) DES 12 (+1) CON 16 (+3) INT 10 SAB 13 CAR 8\nPV 40/44  CA 18\nPerícias: Atletismo, Percepção, Intimidação e História\nArmas: Machado grande +5 1d12+3, Machadinha +5 1d6+3\nEquipamento: Cota de malha, escudo, 10 tochas\nOuro: 35", RED));
    expect(c).toMatchObject({ name: "Thorin Escudo de Carvalho", race: "anao", cls: "guerreiro", level: 4, hp: 40, gold: 35, armor: "malha", shield: true, weapons: ["machadao", "machadinha"] });
    expect(d).toMatchObject({ maxHp: 44, ac: 18, abilities: { for: 17, des: 12, con: 16, int: 10, sab: 13, car: 8 } });
  });

  test("um rótulo por linha, com o que o site não tem indo para conferência", () => {
    const { c, check } = good(fromText("Nome: Lyra\nRaça: Elfa da floresta\nClasse: Patrulheira 5\nSubclasse: Mestre das Feras\nForça: 10\nDestreza: 18 (+4)\nConstituição: 14\nInteligência: 12\nSabedoria: 16\nCarisma: 8\nPV máximo: 47\nPV atual: 30\nCA: 16\nArmadura: couro batido\nAtaques:\nArco longo +9 (1d8+4)\nGlaive +3 (1d10)", RED));
    expect(c).toMatchObject({ race: "elfo", cls: "patrulheiro", subclass: "Mestre das Feras", hp: 30, armor: "courobatido", weapons: ["arcolongo"], fixed: { maxHp: 47 } });
    const said = check.join("\n");
    for (const part of ["Elfa da floresta", "Mestre das Feras", "Glaive +3 1d10", "PV máximo 47", "Arco longo: na ficha o ataque é +9"]) expect(said).toContain(part);
  });

  test("raça e classe que não existem aqui são ditas, não engolidas", () => {
    const { c, check } = good(fromText("Kael\nTabaxi Artífice 3\nfor des con int sab car\n8 16 14 17 12 10", RED));
    expect(c).toMatchObject({ name: "Kael", level: 3 });
    expect(check.join(" ")).toContain("Artífice");
    expect(derive(c).abilities).toEqual({ for: 8, des: 16, con: 14, int: 17, sab: 12, car: 10 });
  });

  test("palavras comuns não viram atributo", () => {
    const { d, check } = good(fromText("Nome: Bento\nClasse: Bardo 2\nAnotações: vou com 3 amigos para o bar, for 1 ou 2 dias", RED));
    expect(d.abilities.for).toBeGreaterThan(1);
    expect(check.join(" ")).toContain("atributos");
  });

  test.each(["", "oi tudo bem", "0".repeat(5000), "::::\n====\t\t", "Lista de compras: pão, leite, 3 ovos"])("recusa o que não é ficha: %.12s", (t) => {
    expect(fromText(t, RED).ok).toBe(false);
  });
});

describe("arquivos", () => {
  test("o que o site baixa volta igual", () => {
    const c = { ...draftCharacter("Áurea d'Água", "elfo", "mago", "#7a4fd0", 7), background: "Sábia", subclass: "Ilusão", notes: "Deve 3 favores." };
    expect(good(fromJson(toFile(c), RED)).character).toEqual(c);
    expect(good(fromText(toFile(c), RED)).character).toEqual(c);
    expect(fileName(c)).toBe("aurea-d-agua.ficha.json");
  });

  test("ficha daqui adulterada não entra", () => {
    const c = { ...draftCharacter("X", "elfo", "mago", RED), level: 99 };
    expect(fromJson(toFile(c), RED).ok).toBe(false);
  });

  test("Foundry VTT", () => {
    const actor = {
      name: "Morga", type: "character",
      system: {
        abilities: { str: { value: 18 }, dex: { value: 12 }, con: { value: 16 }, int: { value: 8 }, wis: { value: 10 }, cha: { value: 9 } },
        attributes: { hp: { value: 20, max: null, temp: 5 }, ac: { flat: null, calc: "default" } },
        skills: { ath: { value: 1 }, prc: { value: 2 }, ste: { value: 0 } },
        currency: { gp: 12, sp: 3 },
        details: { biography: { value: "<p>Desertora.</p><script>alert(1)</script>" } },
      },
      items: [
        { type: "race", name: "Half-Orc" },
        { type: "class", name: "Barbarian", system: { levels: 3, hd: { denomination: "d12" }, advancement: [{ type: "HitPoints", value: { 1: "max", 2: "avg", 3: 9 } }] } },
        { type: "subclass", name: "Path of the Totem Warrior" },
        { type: "weapon", name: "Greataxe", system: { equipped: true } },
        { type: "weapon", name: "Javelin", system: { quantity: 4 } },
        { type: "spell", name: "Speak with Animals", system: { level: 1 } },
      ],
    };
    const { c, d, from } = good(fromJson(JSON.stringify(actor), RED));
    expect(from).toBe("Foundry VTT");
    expect(c).toMatchObject({ name: "Morga", race: "meioorc", cls: "barbaro", level: 3, subclass: "Path of the Totem Warrior", weapons: ["machadao"], gold: 12, hp: 20, tempHp: 5, expertise: ["percepcao"] });
    expect(d.maxHp).toBe(12 + 7 + 9 + 9);
    expect(c.notes).toContain("Desertora.");
    expect(c.notes).not.toContain("<");
  });

  test.each(["{", "[]", "{}", '{"system":{"abilities":{}},"type":"npc"}', '{"kind":"im-the-master/ficha"}', '{"system":{"abilities":{"str":{"value":1e999}}}}'])("JSON estranho não derruba: %s", (raw) => {
    expect(fromJson(raw, RED).ok).toBe(false);
  });
});

describe("entrada torta", () => {
  test.each(["(((", "C++ [mestre]", "*", "\\"])("classe com símbolo não derruba: %s", (cls) => {
    expect(fromText(`Nome: Zé\nRaça: Elfo\nClasse: ${cls}`, RED).ok).toBe(true);
  });

  test("dado de dois dígitos não vira bônus de ataque", () => {
    const { c } = good(fromText("Nome: Zé\nClasse: Mago 3\nArmas: Adaga +10d6", RED));
    expect(c.weapons).toEqual(["adaga"]);
  });

  // Com repetição solta nas buscas, qualquer uma destas passava de um minuto.
  test.each([" ", "\t", "\n", " \n", "0", "1 ", "+ ", "for ", "pv ", "a:", "===a", "<", "("])("60 mil caracteres de %j não prendem a leitura", (unit) => {
    const flood = unit.repeat(60_000 / unit.length);
    const start = performance.now();
    fromText(`Nome: Zé\nClasse: Mago\n${flood}x`, RED);
    for (const name of ["STR", "HPCurrent", "Equipment", "Ataques", "Pericias", "FeaturesTraits1"]) fromFields([{ name: "CharacterName", value: "Zé" }, { name: "ClassLevel", value: "Wizard 3" }, { name, value: `${flood}x` }], RED);
    fromJson(JSON.stringify({ name: "Zé", system: { abilities: { str: { value: 10 } }, details: { biography: { value: flood } } }, items: [{ type: "class", name: "Wizard" }] }), RED);
    expect(performance.now() - start).toBeLessThan(3000);
  });
});
