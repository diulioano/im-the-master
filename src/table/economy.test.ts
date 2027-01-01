import { describe, expect, it } from "vitest";
import { luckWith } from "./ctx";
import { renewed, toggled } from "./Economy";

describe("ação, bônus e reação", () => {
  it("cada peça risca a sua, e o segundo clique desmarca", () => {
    const one = toggled(toggled({}, "orc", "reacao"), "elfa", "acao");
    expect(one).toEqual({ orc: ["reacao"], elfa: ["acao"] });
    expect(toggled(one, "orc", "reacao")["orc"]).toEqual([]);
  });
  it("a vez devolve só as de quem vai jogar; o fim do combate, as de todos", () => {
    const used = { orc: ["reacao"], elfa: ["acao", "bonus"] } as const;
    expect(renewed(used, "elfa")).toEqual({ orc: ["reacao"] });
    // A vez é de alguém que esta tela não vê.
    expect(renewed(used, null)).toBe(used);
    expect(renewed(used, undefined)).toEqual({});
  });
});

describe("como cai o d20", () => {
  it("Inspiração dá vantagem, e com desvantagem uma anula a outra sem deixar de se gastar", () => {
    expect(luckWith("normal", true)).toEqual({ advantage: "vantagem", inspired: true });
    expect(luckWith("vantagem", true)).toEqual({ advantage: "vantagem", inspired: true });
    expect(luckWith("desvantagem", true)).toEqual({ inspired: true });
    expect(luckWith("desvantagem", false)).toEqual({ advantage: "desvantagem" });
    expect(luckWith("normal", false)).toEqual({});
  });
});
