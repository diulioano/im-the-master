import { describe, expect, it } from "vitest";
import { areaCells, bandOf, bodiesIn, cellsWithin, closedDoors, isShot, metersApart, snapArea, wallBetween, type Field } from "./aim";
import { MONSTERS, reachOf, weaponOf } from "./srd";

const field = (w: number, h: number, walls: number[] = []): Field => ({
  w,
  h,
  terrain: Array.from({ length: w * h }, (_, i) => (walls.includes(i) ? "r" : "p")).join(""),
  height: Array.from({ length: w * h }, (_, i) => (walls.includes(i) ? "3" : "1")).join(""),
});
const at = (x: number, y: number, size = 1) => ({ x, y, size });
/** Quantos quadrados por coluna, da origem para longe. */
const perColumn = (cells: number[], w: number): number[] => {
  const out: number[] = [];
  for (const c of cells) out[c % w] = (out[c % w] ?? 0) + 1;
  return [...out].flatMap((n) => (n ? [n] : []));
};

describe("alcance", () => {
  it("criatura grande mede do quadrado mais próximo", () => {
    expect(metersApart(at(0, 0, 2), at(2, 1))).toBe(1.5);
    expect(metersApart(at(2, 1), at(0, 0, 2))).toBe(1.5);
    expect(metersApart(at(0, 0), at(3, 3))).toBe(4.5);
    expect(metersApart(at(4, 4), at(4, 4))).toBe(0);
  });
  it("arco: normal, longo e fora; adaga vira arremesso", () => {
    const bow = { reach: 0, range: weaponOf("arcocurto").range! };
    expect([24, 25.5, 96, 97.5].map((m) => bandOf(bow, m))).toEqual(["perto", "longe", "longe", "fora"]);
    const dagger = { reach: 1.5, range: weaponOf("adaga").range! };
    expect([1.5, 3].map((m) => isShot(dagger, m))).toEqual([false, true]);
    expect(bandOf({ reach: 1.5 }, 3)).toBe("fora");
    expect(bandOf({}, 90)).toBe("perto");
  });
  it("números do SRD 5.1: mordida do dragão 3 m, arcos sem corpo a corpo", () => {
    expect(MONSTERS.dragao.attacks.map((k) => ("area" in k ? k.area : reachOf(k)))).toEqual([3, 1.5, { shape: "cone", size: 9 }]);
    expect(MONSTERS.goblin.attacks.map(reachOf)).toEqual([1.5, 0]);
  });
  it("alcance de 1,5 m em volta: 8 quadrados para um, 12 para grande", () => {
    expect(cellsWithin({ w: 10, h: 10 }, at(4, 4), 1.5)).toHaveLength(8);
    expect(cellsWithin({ w: 10, h: 10 }, at(4, 4, 2), 1.5)).toHaveLength(12);
    expect(cellsWithin({ w: 10, h: 10 }, at(0, 0), 1.5)).toHaveLength(3);
  });
  it("parede no caminho avisa; de lado não", () => {
    const m = field(9, 9, [4 * 9 + 4]);
    expect(wallBetween(m, at(1, 4), at(7, 4))).toBe(true);
    expect(wallBetween(m, at(1, 6), at(7, 6))).toBe(false);
    expect(wallBetween({ ...m, terrain: m.terrain.replace("r", "?") }, at(1, 4), at(7, 4))).toBe(false);
  });
});

describe("porta fechada", () => {
  const door = { x: 4, y: 4, kind: "objeto", look: "porta" };
  const m = field(9, 9);
  it("tampa como parede; aberta, não", () => {
    expect(wallBetween({ ...m, doors: closedDoors(m, [door]) }, at(1, 4), at(7, 4))).toBe(true);
    expect(wallBetween({ ...m, doors: closedDoors(m, [{ ...door, open: true }]) }, at(1, 4), at(7, 4))).toBe(false);
    // Quem está no vão da porta não está atrás dela.
    expect(wallBetween({ ...m, doors: closedDoors(m, [door]) }, at(1, 4), at(4, 4))).toBe(false);
  });
  it("segura o sopro, e a porta que é mímico só conta para quem a vê como objeto", () => {
    const cells = (doors: Set<number>) => areaCells({ ...m, doors }, { shape: "linha", size: 9 }, at(1, 4), { x: 8, y: 4.5 });
    expect(cells(closedDoors(m, [door]))).toEqual([38, 39]);
    expect(cells(closedDoors(m, [{ ...door, kind: "monstro" }]))).toHaveLength(6);
  });
});

describe("áreas", () => {
  const w = 20;
  const m = field(w, 20);
  it("cone de 9 m alarga com a distância e começa na borda da peça", () => {
    expect(perColumn(areaCells(m, { shape: "cone", size: 9 }, at(4, 9), { x: 19, y: 9.5 }), w)).toEqual([1, 1, 3, 3, 5, 5]);
    const big = areaCells(m, { shape: "cone", size: 9 }, at(3, 9, 2), { x: 19, y: 10 });
    expect(Math.min(...big.map((c) => c % w))).toBe(5);
    expect(Math.max(...big.map((c) => c % w))).toBe(10);
  });
  it("linha tem um quadrado de largura e nunca pega quem atacou", () => {
    const cells = areaCells(m, { shape: "linha", size: 9 }, at(4, 9), { x: 19, y: 9.5 });
    expect(cells).toEqual([5, 6, 7, 8, 9, 10].map((x) => 9 * w + x));
  });
  it("círculo de 6 m em volta de um canto é simétrico", () => {
    const cells = areaCells(m, { shape: "circulo", size: 6 }, at(0, 0), { x: 10, y: 10 });
    const cols = perColumn(cells, w);
    expect(cols).toHaveLength(8);
    expect(cols).toEqual([...cols].reverse());
  });
  it("quadrado cai na quadrícula: 6 m são 4 por 4, 4,5 m são 3 por 3 com o meio num quadrado", () => {
    const web = { shape: "quadrado" as const, size: 6 };
    const wave = { shape: "quadrado" as const, size: 4.5 };
    expect(snapArea(web, 10.3, 9.8)).toEqual({ x: 10, y: 10 });
    expect(snapArea(wave, 10.3, 9.8)).toEqual({ x: 10.5, y: 9.5 });
    expect(perColumn(areaCells(m, web, at(0, 0), { x: 10, y: 10 }), w)).toEqual([4, 4, 4, 4]);
    const three = areaCells(m, wave, at(0, 0), { x: 10.5, y: 9.5 });
    expect(perColumn(three, w)).toEqual([3, 3, 3]);
    expect(three).toContain(9 * w + 10);
  });
  it("parede segura a área: quem está atrás não é atingido", () => {
    const walls = [8, 9, 10].map((y) => y * w + 7);
    const cells = areaCells(field(w, 20, walls), { shape: "cone", size: 9 }, at(4, 9), { x: 19, y: 9.5 });
    expect(cells).toEqual([9 * w + 5, 9 * w + 6]);
    expect(bodiesIn(m, cells, [at(6, 9), at(9, 9), at(5, 10, 2)])).toEqual([at(6, 9)]);
  });
});
