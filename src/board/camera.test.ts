import { describe, expect, it } from "vitest";
import { basisOf, depth, paintOrder, pick, project, unproject, type Camera } from "./camera";

const grid = { w: 14, h: 9 };
const cams: Camera[] = [0, 0.4, 1].flatMap((tilt) => [0, 1, 2, 3].map((turn) => ({ tilt, turn, zoom: 0.8, panX: 13, panY: -40 })));

describe("câmera", () => {
  it("ir e voltar dá no mesmo ponto, em qualquer vista e giro", () => {
    for (const cam of cams) {
      const b = basisOf(cam, grid, 900, 600);
      for (const [x, y, z] of [[0, 0, 0], [3.5, 2.25, 2], [13.9, 8.9, 6]] as const) {
        const [ux, uy] = unproject(b, ...project(b, x, y, z), z);
        expect(ux).toBeCloseTo(x, 6);
        expect(uy).toBeCloseTo(y, 6);
      }
    }
  });
  it("clicar no centro de um topo visível acerta aquele quadrado, com relevo qualquer", () => {
    let seed = 7;
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const cam of cams) {
      const b = basisOf(cam, grid, 900, 600);
      const heights = Array.from({ length: grid.w * grid.h }, () => Math.floor(next() * 5));
      let visible = 0;
      for (let c = 0; c < heights.length; c++) {
        const [sx, sy] = project(b, (c % grid.w) + 0.5, Math.floor(c / grid.w) + 0.5, heights[c]);
        const hit = pick(b, grid, (i) => heights[i]!, sx, sy, 6);
        if (hit === c) visible++;
        // Se outro quadrado foi atingido, ele tem de estar mais alto e na frente.
        else {
          expect(heights[hit]!).toBeGreaterThan(heights[c]!);
          expect(depth(b, hit % grid.w, Math.floor(hit / grid.w))).toBeGreaterThan(depth(b, c % grid.w, Math.floor(c / grid.w)));
        }
      }
      expect(visible).toBeGreaterThan(heights.length * 0.6);
      if (cam.tilt === 0) expect(visible).toBe(heights.length);
    }
  });
  it("pinta do fundo para a frente", () => {
    for (const cam of cams) {
      const b = basisOf(cam, grid, 900, 600);
      const keys = paintOrder(b, grid).map((c) => depth(b, (c % grid.w) + 0.5, Math.floor(c / grid.w) + 0.5));
      for (let i = 1; i < keys.length; i++) expect(keys[i]!).toBeGreaterThanOrEqual(keys[i - 1]! - 1e-9);
    }
  });
});
