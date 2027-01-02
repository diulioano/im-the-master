/**
 * Luz e escuridão. O mestre pinta onde é escuro; tochas e fogueiras abrem um
 * círculo, e quem enxerga no escuro vê além dele. Medidas do SRD 5.1: tocha dá
 * luz até 6 m e penumbra até 12 m; visão no escuro vai a 18 m.
 */
import { METERS_PER_TILE, cellOf, inside, isWall, setCells, type GameMap } from "./map";
import type { RoomState, Token } from "./room";
import { isDoor, raceOf } from "./srd";

/** Por quadrado: "0" claro, "1" penumbra, "2" só quem enxerga no escuro vê, "3" breu. */
export type Shade = string;
export const PITCH = "3";
export const LAMP = { bright: 6, dim: 12 };
export const DARKVISION = 18;

/** `mestre` vê o mapa todo; `grupo` é a soma de quem joga; senão, uma pessoa. */
export type Viewer = "mestre" | "grupo" | { userId: string };
type Scene = Pick<RoomState, "maps" | "tokens" | "sheets">;
type Lampish = { look: string; lit?: boolean };

const LAMPS = new Set(["tocha", "fogueira", "lanterna", "lareira", "lampiao", "candelabro", "braseiro", "lustre", "fogao", "castical", "fornalha", "cadinho", "runa", "pira", "incensario", "fogareu", "lentefarol", "pararaios"]);
export const isLamp = (look: string): boolean => LAMPS.has(look);
/** Tocha, fogueira, lanterna, lareira, lampião, candelabro, braseiro, lustre, fogão, castiçal, fornalha, cadinho, runa, pira, incensário, fogaréu, lente de farol e para-raios nascem acesos; criatura, só se alguém acender. Vale pelo que aparece: mímico com cara de tocha também ilumina. */
export const isLit = (t: Lampish): boolean => t.lit ?? isLamp(t.look);
export const hasDark = (m: { dark?: string }): boolean => m.dark?.includes("1") ?? false;

/** Do centro ao centro: parede dois níveis acima de quem olha, ou porta fechada, tampa. */
function reaches(m: GameMap, open: (cell: number) => boolean, doors: ReadonlySet<number>, ax: number, ay: number, floor: number, bx: number, by: number): boolean {
  const [ox, oy, tx, ty] = [Math.floor(ax), Math.floor(ay), Math.floor(bx), Math.floor(by)];
  const steps = Math.ceil(Math.hypot(bx - ax, by - ay) * 4);
  for (let i = 1; i < steps; i++) {
    const x = Math.floor(ax + ((bx - ax) * i) / steps);
    const y = Math.floor(ay + ((by - ay) * i) / steps);
    if ((x === ox && y === oy) || (x === tx && y === ty)) continue;
    const c = cellOf(m, x, y);
    if (open(c) && (Number(m.height[c]) - floor >= 2 || doors.has(c))) return false;
  }
  return true;
}

function spread(m: GameMap, open: (cell: number) => boolean, doors: ReadonlySet<number>, t: Token, meters: number, mark: (cell: number, meters: number) => void): void {
  const [cx, cy] = [t.x + t.size / 2, t.y + t.size / 2];
  // Meio quadrado de folga: o círculo fica redondo e o número da regra ainda cabe.
  const r = meters / METERS_PER_TILE + 0.5;
  const floor = Number(m.height[cellOf(m, t.x, t.y)] ?? 0);
  for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(m.h - 1, Math.ceil(cy + r)); y++)
    for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(m.w - 1, Math.ceil(cx + r)); x++) {
      const far = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (far <= r && reaches(m, open, doors, cx, cy, floor, x + 0.5, y + 0.5)) mark(cellOf(m, x, y), Math.max(0, far - 0.5) * METERS_PER_TILE);
    }
}

/**
 * Porta que o mestre escondeu é porta secreta: para quem joga, a parede continua por cima dela, no
 * desenho, na altura e na luz. Sem parede de um dos lados não há o que imitar, e o vão aparece como está.
 */
export function withSecretDoors(map: GameMap, tokens: readonly Token[]): GameMap {
  let { terrain, height, dark } = map;
  for (const t of tokens) {
    if (t.mapId !== map.id || !t.hidden || t.kind !== "objeto" || !isDoor(t.look) || !inside(map, t.x, t.y)) continue;
    const beside = [[-1, 0], [1, 0], [0, -1], [0, 1]].flatMap(([dx, dy]) => (inside(map, t.x + dx!, t.y + dy!) ? [cellOf(map, t.x + dx!, t.y + dy!)] : []));
    const wall = beside.find((c) => isWall(map.terrain[c]!));
    if (wall === undefined) continue;
    const at = [cellOf(map, t.x, t.y)];
    terrain = setCells(terrain, at, map.terrain[wall]!);
    height = setCells(height, at, map.height[wall]!);
    if (dark) dark = setCells(dark, at, map.dark![wall]!);
  }
  return { ...map, terrain, height, ...(dark ? { dark } : {}) };
}

const cache = new WeakMap<object, Map<string, Shade>>();

/**
 * O sombreado do mapa para alguém; `null` se nada nele é escuro. Quem joga não
 * recebe pista do que está coberto: lampião e parede debaixo da névoa não contam.
 */
export function shadeFor(state: Scene, mapId: string, viewer: Viewer): Shade | null {
  const drawn = state.maps[mapId];
  if (!drawn || !hasDark(drawn)) return null;
  const key = `${mapId}|${typeof viewer === "string" ? viewer : `@${viewer.userId}`}`;
  let mine = cache.get(state);
  if (!mine) cache.set(state, (mine = new Map()));
  const known = mine.get(key);
  if (known !== undefined) return known;

  const gm = viewer === "mestre";
  const map = gm ? drawn : withSecretDoors(drawn, Object.values(state.tokens));
  const open = (c: number): boolean => gm || map.revealed[c] === "1";
  const here = Object.values(state.tokens).filter((t) => t.mapId === mapId && inside(map, t.x, t.y));
  // Antes de ver o primeiro canto escuro, ninguém sabe que este mapa tem escuridão.
  if (!gm && ![...map.dark!].some((d, c) => d === "1" && open(c))) return null;
  const shown = here.filter((t) => t.kind === "personagem" || gm || (!t.hidden && open(cellOf(map, t.x, t.y))));
  const doors = new Set(shown.filter((t) => t.kind === "objeto" && isDoor(t.look) && !t.open).map((t) => cellOf(map, t.x, t.y)));

  const light = new Uint8Array(map.w * map.h);
  for (const t of shown) if (isLit(t)) spread(map, open, doors, t, LAMP.dim, (c, m) => (light[c] = Math.max(light[c]!, m <= LAMP.bright ? 2 : 1)));
  const sharp = new Uint8Array(map.w * map.h);
  for (const t of here) {
    const sheet = t.charId ? state.sheets[t.charId] : undefined;
    if (!sheet || !raceOf(sheet.data.race).darkvision || (typeof viewer !== "string" && sheet.ownerId !== viewer.userId)) continue;
    spread(map, open, doors, t, DARKVISION, (c) => (sharp[c] = 1));
  }

  let out = "";
  for (let c = 0; c < light.length; c++) {
    if (map.dark![c] !== "1" || !open(c) || light[c] === 2) out += "0";
    else if (light[c] === 1) out += sharp[c] && !gm ? "0" : "1";
    else out += sharp[c] ? "2" : PITCH;
  }
  mine.set(key, out);
  return out;
}

/** Peça inteira no breu para esta pessoa. Personagem nunca some: a mesa sabe onde estão os amigos. */
export function inPitch(state: Scene, t: Token, viewer: Viewer): boolean {
  if (t.kind === "personagem") return false;
  const map = state.maps[t.mapId];
  const shade = shadeFor(state, t.mapId, viewer);
  if (!map || !shade) return false;
  for (let y = t.y; y < t.y + t.size; y++) for (let x = t.x; x < t.x + t.size; x++) if (inside(map, x, y) && shade[cellOf(map, x, y)] !== PITCH) return false;
  return true;
}
