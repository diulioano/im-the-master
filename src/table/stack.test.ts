import { describe, expect, it } from "vitest";
import { onTop, type Slab } from "./stack";

const slab = (h: number, keep = false): Slab => ({ h, keep });

describe("monte de avisos", () => {
  it("cabendo, ficam todos à vista", () => {
    expect(onTop([], 200)).toEqual([]);
    expect(onTop([slab(80), slab(100)], 200)).toEqual([true, true]);
  });
  it("o primeiro aparece mesmo quando é maior que o lugar", () => {
    expect(onTop([slab(500)], 200)).toEqual([true]);
    expect(onTop([slab(500), slab(60)], 200)).toEqual([true, false]);
  });
  it("o que não coube fecha a fila: um pequeno não passa na frente", () => {
    expect(onTop([slab(80), slab(125), slab(220), slab(40)], 260)).toEqual([true, true, false, false]);
  });
  it("o que some sozinho fica à vista e não tira o lugar de quem espera", () => {
    expect(onTop([slab(80), slab(100), slab(100), slab(50, true), slab(80)], 260)).toEqual([true, true, false, true, false]);
    expect(onTop([slab(76, true), slab(75), slab(142), slab(80)], 244)).toEqual([true, true, true, false]);
  });
  it("o primeiro da fila aparece mesmo com um passageiro na frente", () => {
    expect(onTop([slab(50, true), slab(500), slab(60)], 200)).toEqual([true, true, false]);
  });
  it("não esconde um só para pôr no lugar uma beirada do mesmo tamanho", () => {
    expect(onTop([slab(100), slab(110)], 200)).toEqual([true, true]);
    expect(onTop([slab(100), slab(160)], 200)).toEqual([true, false]);
  });
});
