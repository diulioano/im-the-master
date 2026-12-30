/**
 * Câmera ortográfica. `tilt` 0 olha de cima (2D), 1 é o tabuleiro em
 * perspectiva; tudo entre os dois é válido, e por isso a troca de vista é
 * animada. `turn` são quartos de volta.
 */
export type Camera = { tilt: number; turn: number; zoom: number; panX: number; panY: number };
export type Grid = { w: number; h: number };
export type Basis = {
  /** Deslocamento na tela de um passo em x, em y e em altura. */
  ux: number; uy: number; vx: number; vy: number; up: number;
  ox: number; oy: number;
  sin: number; cos: number;
  size: number;
};

export const TILE = 64;
/** Altura de um nível, em tiles. */
export const LEVEL = 0.27;
const YAW = Math.PI / 4;
const ELEVATION = (37 * Math.PI) / 180;

export function basisOf(cam: Camera, grid: Grid, width: number, height: number): Basis {
  const size = TILE * cam.zoom;
  const yaw = YAW * cam.tilt + (Math.PI / 2) * cam.turn;
  const elevation = Math.PI / 2 - (Math.PI / 2 - ELEVATION) * cam.tilt;
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  const squash = Math.sin(elevation);
  const ux = cos * size;
  const uy = sin * size * squash;
  const vx = -sin * size;
  const vy = cos * size * squash;
  return {
    ux, uy, vx, vy, sin, cos, size,
    up: Math.cos(elevation) * size,
    ox: width / 2 + cam.panX - (ux * grid.w + vx * grid.h) / 2,
    oy: height / 2 + cam.panY - (uy * grid.w + vy * grid.h) / 2,
  };
}

/** Mundo → tela. `z` em níveis de altura. */
export const project = (b: Basis, x: number, y: number, z = 0): [number, number] => [b.ox + x * b.ux + y * b.vx, b.oy + x * b.uy + y * b.vy - z * LEVEL * b.up];

/** Tela → mundo, no plano da altura `z`. */
export function unproject(b: Basis, sx: number, sy: number, z = 0): [number, number] {
  const px = sx - b.ox;
  const py = sy - b.oy + z * LEVEL * b.up;
  const det = b.ux * b.vy - b.vx * b.uy;
  return [(px * b.vy - py * b.vx) / det, (py * b.ux - px * b.uy) / det];
}

/** Quanto maior, mais perto de quem olha. */
export const depth = (b: Basis, x: number, y: number): number => x * b.sin + y * b.cos;

/** Quadrado sob o cursor, contando o relevo: do nível mais alto para o mais baixo, o primeiro que acerta. */
export function pick(b: Basis, grid: Grid, heightAt: (cell: number) => number, sx: number, sy: number, top: number): number {
  for (let z = top; z >= 0; z--) {
    const [x, y] = unproject(b, sx, sy, z);
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    if (cx < 0 || cy < 0 || cx >= grid.w || cy >= grid.h) continue;
    const cell = cy * grid.w + cx;
    if (heightAt(cell) >= z) return cell;
  }
  return -1;
}

/** Ordem de pintura: do fundo para a frente. */
export function paintOrder(b: Basis, grid: Grid): number[] {
  const cells = Array.from({ length: grid.w * grid.h }, (_, i) => i);
  const key = cells.map((c) => depth(b, (c % grid.w) + 0.5, Math.floor(c / grid.w) + 0.5));
  return cells.sort((p, q) => key[p]! - key[q]! || p - q);
}
