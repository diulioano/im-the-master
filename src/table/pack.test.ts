import { describe, expect, it } from "vitest";
import spells from "../../shared/spells.gen.json";
import items from "../../shared/items.gen.json";
import type { LogView } from "../../shared/view";
import { blocksOf } from "./Book";
import { giftsTo } from "./hand";

const line = (who: string, text: string, kind: LogView["kind"] = "tesouro"): LogView => ({ id: text, at: 0, session: null, kind, who, text });

describe("o aviso de que chegou algo", () => {
  it("vale para o que o mestre entrega e para o que um colega passa, e só para quem recebe", () => {
    const log = [line("Aurora", "ganhou 50 PO."), line("Brom", "deu Corda a Aurora."), line("Aurora", "deu Tocha a Brom."), line("Aurora", "bebeu Poção de cura", "rolagem")];
    expect(giftsTo(log, "Aurora").map((l) => l.text)).toEqual(["ganhou 50 PO.", "deu Corda a Aurora."]);
    expect(giftsTo(log, "Brom").map((l) => l.text)).toEqual(["deu Tocha a Brom."]);
  });
});

describe("o texto do livro em blocos", () => {
  it("junta tabela e lista, e separa título, nota e parágrafo", () => {
    expect(blocksOf(["### Dano", "Um parágrafo.", "- um", "- dois", "| d6 | Cor |", "|---|:-:|", "| 1 | Azul |", "* De uma carta", "1.  Primeiro"])).toEqual([
      { kind: "h", text: "Dano", level: 3 },
      { kind: "p", text: "Um parágrafo." },
      { kind: "ul", items: ["um", "dois"] },
      { kind: "table", rows: [["d6", "Cor"], ["1", "Azul"]] },
      { kind: "nota", text: "* De uma carta" },
      { kind: "ol", items: ["Primeiro"] },
    ]);
  });
  it("nenhuma marca sobra à mostra nas magias e nos itens", () => {
    for (const { name, text } of [...spells, ...items] as { name: string; text: string[] }[])
      for (const b of blocksOf(text)) {
        if (b.kind === "table") expect(new Set(b.rows.map((r) => r.length)).size, name).toBe(1);
        else if (b.kind === "p") expect(b.text, name).not.toMatch(/^[#|>]/);
      }
  });
});
