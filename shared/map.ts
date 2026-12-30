/** Grade única do mapa. Cada camada é uma string com um caractere por tile. */

export const TERRAINS = {
  ".": { id: "vazio", name: "Vazio", height: 0 },
  g: { id: "grama", name: "Grama", height: 1 },
  t: { id: "terra", name: "Terra", height: 1 },
  p: { id: "piso", name: "Piso de pedra", height: 1 },
  r: { id: "parede", name: "Parede", height: 3 },
  m: { id: "madeira", name: "Madeira", height: 1 },
  a: { id: "agua", name: "Água", height: 0 },
  n: { id: "neve", name: "Neve", height: 1 },
  i: { id: "gelo", name: "Gelo", height: 0 },
  s: { id: "areia", name: "Areia", height: 1 },
  l: { id: "lava", name: "Lava", height: 0 },
} as const;
export type Terrain = keyof typeof TERRAINS;
export const TERRAIN_KEYS = Object.keys(TERRAINS) as Terrain[];

export const MAX_SIDE = 60;
export const MIN_SIDE = 6;
export const MAX_HEIGHT = 6;
/** Terreno que o jogador vê onde a névoa ainda cobre. */
export const FOG = "?";
export const METERS_PER_TILE = 1.5;

export type Room = { id: string; name: string; cells: number[] };
export type GameMap = {
  id: string;
  name: string;
  w: number;
  h: number;
  terrain: string;
  height: string;
  /** "1" = os jogadores já viram. */
  revealed: string;
  /** "1" = sem luz própria. Sem o campo, o mapa inteiro é claro. */
  dark?: string;
  rooms: Room[];
};

export const cellOf = (m: { w: number }, x: number, y: number): number => y * m.w + x;
export const xyOf = (m: { w: number }, cell: number): [number, number] => [cell % m.w, Math.floor(cell / m.w)];
export const inside = (m: { w: number; h: number }, x: number, y: number): boolean => x >= 0 && y >= 0 && x < m.w && y < m.h;

export function blankMap(id: string, name: string, w: number, h: number, fill: Terrain): GameMap {
  const n = w * h;
  return { id, name, w, h, terrain: fill.repeat(n), height: String(TERRAINS[fill].height).repeat(n), revealed: "0".repeat(n), rooms: [] };
}

export function setCells(layer: string, cells: Iterable<number>, value: string): string {
  const out = layer.split("");
  for (const c of cells) if (c >= 0 && c < out.length) out[c] = value;
  return out.join("");
}

/** Muda o tamanho mantendo o canto de cima à esquerda. */
export function resizeMap(m: GameMap, w: number, h: number): GameMap {
  const grow = (layer: string, fill: string) => {
    let out = "";
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out += x < m.w && y < m.h ? layer[cellOf(m, x, y)]! : fill;
    return out;
  };
  return {
    ...m,
    w,
    h,
    terrain: grow(m.terrain, "."),
    height: grow(m.height, "0"),
    revealed: grow(m.revealed, "0"),
    ...(m.dark ? { dark: grow(m.dark, "0") } : {}),
    rooms: m.rooms
      .map((r) => ({
        ...r,
        cells: r.cells.flatMap((c) => {
          const [x, y] = xyOf(m, c);
          return x < w && y < h ? [y * w + x] : [];
        }),
      }))
      .filter((r) => r.cells.length > 0),
  };
}

/** Regra do 5e simplificada: cada quadrado vale 1,5 m, diagonal incluída. */
export const metersBetween = (ax: number, ay: number, bx: number, by: number): number => Math.max(Math.abs(ax - bx), Math.abs(ay - by)) * METERS_PER_TILE;

export const formatMeters = (m: number): string => `${String(m).replace(".", ",")} m`;

export const roomRevealed = (m: GameMap | { revealed: string }, r: Room): boolean => r.cells.every((c) => m.revealed[c] === "1");

/** Salas ainda cobertas dos dois lados de uma porta: as que têm o quadrado dela ou um vizinho de lado. */
export function roomsAtDoor(m: { w: number; h: number; revealed: string; rooms: Room[] }, x: number, y: number): Room[] {
  const near = new Set([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].flatMap(([dx, dy]) => (inside(m, x + dx!, y + dy!) ? [cellOf(m, x + dx!, y + dy!)] : [])));
  return m.rooms.filter((r) => !roomRevealed(m, r) && r.cells.some((c) => near.has(c)));
}

/** Cobrir uma sala não cobre a porta que ela divide com outra sala já revelada. */
export function cellsToCover(m: { revealed: string; rooms: Room[] }, room: Room): number[] {
  const keep = new Set(m.rooms.filter((r) => r.id !== room.id && roomRevealed(m, r)).flatMap((r) => r.cells));
  return room.cells.filter((c) => !keep.has(c));
}
