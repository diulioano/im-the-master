import { describe, expect, it } from "vitest";
import { boxCells, enclosed, sameGround } from "./draw";

const sheet = (...rows: string[]) => ({ w: rows[0]!.length, h: rows.length, terrain: rows.join(""), height: "1".repeat(rows.join("").length) });
/** Os quadrados marcados, desenhados: dá para ler o erro. */
const show = (m: { w: number; h: number }, cells: number[]) => Array.from({ length: m.h }, (_, y) => Array.from({ length: m.w }, (_, x) => (cells.includes(y * m.w + x) ? "#" : ".")).join(""));

describe("marcar quadrados", () => {
  const blank = sheet("......", "......", "......", "......");
  it("o retângulo vai de um canto ao outro, puxado para qualquer lado", () => {
    expect(show(blank, boxCells(blank, 7, 22))).toEqual(["......", ".####.", ".####.", ".####."]);
    for (const [a, b] of [[22, 7], [10, 19], [19, 10]]) expect(boxCells(blank, a!, b!)).toEqual(boxCells(blank, 7, 22));
    expect(boxCells(blank, 8, 8)).toEqual([8]);
  });
  it("o contorno deixa o miolo, e estreito é uma parede reta", () => {
    expect(show(blank, boxCells(blank, 7, 22, true))).toEqual(["......", ".####.", ".#..#.", ".####."]);
    expect(show(blank, boxCells(blank, 1, 4, true))).toEqual([".####.", "......", "......", "......"]);
  });
  it("o balde para onde o terreno ou a altura muda, e não passa pela quina", () => {
    const m = sheet("ggpp", "gpgg", "ppgg");
    expect(show(m, sameGround(m, 0))).toEqual(["##..", "#...", "...."]);
    const step = { ...m, terrain: "gggggggggggg", height: "110011001100" };
    expect(show(step, sameGround(step, 0))).toEqual(["##..", "##..", "##.."]);
  });
  it("a sala vai até as paredes, com elas e com a porta, e não entra na do lado", () => {
    const m = sheet("rrrrrrr", "rppprpr", "rpaprpr", "rpppppr", "rrrrrrr");
    const door = new Set([3 * 7 + 4]);
    expect(show(m, enclosed(m, 8, door))).toEqual(["#####..", "#####..", "#####..", "#####..", "#####.."]);
    expect(show(m, enclosed(m, 8, new Set()))).toEqual(Array(5).fill("#######"));
    expect(enclosed(m, 3 * 7 + 4, door)).toEqual([3 * 7 + 4]);
    expect(enclosed(m, 0, door)).toContain(6);
  });
});
