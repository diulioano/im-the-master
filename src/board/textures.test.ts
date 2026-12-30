import { describe, expect, it } from "vitest";
import { ANIMATED_TERRAINS, FOG, TERRAINS, TERRAIN_KEYS, isAnimatedTerrain, isFlowingSide } from "../../shared/map";
import { MONSTER_IDS, NPC_IDS, NPC_RACE, PROP_IDS, RACE_IDS, RACE_LABEL } from "../../shared/srd";
import { hasArt, paintSprite, spriteOf } from "../ink/sprites";
import { ANIM_FRAMES, paintSideAnim, paintTerrainAnim, paintTerrainSide, paintTerrainTop, terrainColor, terrainFrame } from "./textures";

/** Contexto mínimo que garante coordenadas finitas em toda chamada de desenho. */
function fakeCtx() {
  let ops = 0;
  const check = (...nums: number[]) => {
    for (const n of nums) {
      if (!Number.isFinite(n)) throw new Error(`coordenada inválida: ${n}`);
    }
    ops++;
  };
  const ctx = {
    save: () => ops++,
    restore: () => ops++,
    translate: (x: number, y: number) => check(x, y),
    rotate: (a: number) => check(a),
    scale: (x: number, y: number) => check(x, y),
    beginPath: () => ops++,
    closePath: () => ops++,
    moveTo: (x: number, y: number) => check(x, y),
    lineTo: (x: number, y: number) => check(x, y),
    quadraticCurveTo: (a: number, b: number, c: number, d: number) => check(a, b, c, d),
    bezierCurveTo: (a: number, b: number, c: number, d: number, e: number, f: number) => check(a, b, c, d, e, f),
    ellipse: (x: number, y: number, rx: number, ry: number, r: number, s: number, e: number) => check(x, y, rx, ry, r, s, e),
    arc: (x: number, y: number, r: number, s: number, e: number) => check(x, y, r, s, e),
    rect: (x: number, y: number, w: number, h: number) => check(x, y, w, h),
    fillRect: (x: number, y: number, w: number, h: number) => check(x, y, w, h),
    strokeRect: (x: number, y: number, w: number, h: number) => check(x, y, w, h),
    fill: () => ops++,
    stroke: () => ops++,
    clip: () => ops++,
    setLineDash: () => ops++,
    globalAlpha: 1,
    lineWidth: 1,
    lineCap: "round",
    lineJoin: "round",
    fillStyle: "",
    strokeStyle: "",
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, ops: () => ops };
}

describe("terrenos e animações desenhadas à mão", () => {
  it("todo terreno tem chave de 1 caractere diferente da névoa e pinta topo e laterais sem NaN", () => {
    for (const t of TERRAIN_KEYS) {
      expect(t).toHaveLength(1);
      expect(t).not.toBe(FOG);
      expect(TERRAINS[t].name.length).toBeGreaterThan(0);
      expect(terrainColor(t)).toMatch(/^#[0-9a-f]{6}$/i);

      for (let v = 0; v < 5; v++) {
        const { ctx, ops } = fakeCtx();
        paintTerrainTop(ctx, t, v);
        expect(ops(), `topo ${t} v=${v}`).toBeGreaterThan(0);
      }
      for (const shade of [0, 1]) {
        const { ctx, ops } = fakeCtx();
        paintTerrainSide(ctx, t, shade);
        expect(ops(), `lateral ${t} shade=${shade}`).toBeGreaterThan(0);
      }
    }
  });

  it("todo terreno animado desenha todos os quadros (topo e cascata lateral) sem erro", () => {
    expect(ANIMATED_TERRAINS.length).toBeGreaterThanOrEqual(10);
    for (const t of ANIMATED_TERRAINS) {
      expect(isAnimatedTerrain(t)).toBe(true);
      for (let f = 0; f < ANIM_FRAMES; f++) {
        const { ctx, ops } = fakeCtx();
        paintTerrainAnim(ctx, t, f);
        expect(ops(), `anim ${t} frame=${f}`).toBeGreaterThan(0);

        if (isFlowingSide(t)) {
          const side = fakeCtx();
          paintSideAnim(side.ctx, t, f);
          expect(side.ops(), `cascata ${t} frame=${f}`).toBeGreaterThan(0);
        }
      }
      for (const tick of [0, 1, 5, 17, 59]) {
        const frame = terrainFrame(t, 7, 13, tick);
        expect(frame).toBeGreaterThanOrEqual(0);
        expect(frame).toBeLessThan(ANIM_FRAMES);
      }
    }
  });
});

describe("NPCs de todas as raças e recortes do catálogo", () => {
  it("cobre todas as raças do SRD com pelo menos dois NPCs cada", () => {
    for (const race of RACE_IDS) {
      expect(RACE_LABEL[race].length).toBeGreaterThan(0);
      const ofRace = NPC_IDS.filter((id) => NPC_RACE[id] === race);
      expect(ofRace.length, `raça ${race}`).toBeGreaterThanOrEqual(2);
    }
    for (const id of NPC_IDS) {
      expect(RACE_IDS).toContain(NPC_RACE[id]);
    }
  });

  it("todo NPC, monstro e objeto tem arte própria e pinta sem coordenadas inválidas", () => {
    for (const look of [...NPC_IDS, ...MONSTER_IDS, ...PROP_IDS]) {
      expect(hasArt(look), look).toBe(true);
      const sprite = spriteOf(look);
      expect(sprite.w, look).toBeGreaterThan(0);
      expect(sprite.h, look).toBeGreaterThan(0);
      expect(sprite.shapes.length, look).toBeGreaterThan(0);
      const { ctx, ops } = fakeCtx();
      paintSprite(ctx, sprite, { scale: 1, seed: 7 });
      expect(ops(), look).toBeGreaterThan(0);
    }
  });
});
