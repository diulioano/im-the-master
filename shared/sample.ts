/** Mapa pronto para testar o editor. Lugar inventado aqui, sem nada de livro oficial. */
import { cellOf, type GameMap, type Room } from "./map";
import type { RoomState, Token } from "./room";
import { MONSTERS, NPCS, PROPS, monsterOf, type MonsterId, type NpcId, type PropId } from "./srd";

const TERRAIN = `
nnnnnnnnnnnnnnnrrrrrrrrrrrrr
nnnnnnnnnnnnnnrrpppprrpppppr
nnnnnnnnnnnnnnrpppppprpppppr
nnnnnnnnnnnnnnrpppppmmpppppr
nnnnnnninnnnnnrpppppprpppppr
nnnnnnniinnnnnrrprrrrrrprrrr
nnntttnniinnnnnrprrrrrrprrrr
nntttttnniinnnrrprrrrrrprrrr
ttttttttttmmttttpppppppprrrr
ttttttttttmmttttpppppppprrrr
nnttttnnnnniinrrrprrrrprrrrr
nnnttnnnnnnniinrrprrrpppprrr
nnnnnnnnnnnnniinrprrpppaaapr
nnnnnnnnnnnnnniirprrpppaaaar
nnnnnnnnnnnnnnniipprppaaaaar
nnnnnnnnnnnnnnnniirrpppaaapr
nnnnnnnnnnnnnnnnnnnrrpppprrr
nnnnnnnnnnnnnnnnnnnnrrrrrrrr`
  .trim()
  .split("\n");

const W = 28;
const H = TERRAIN.length;
const HEIGHTS: Record<string, string> = { n: "1", i: "0", t: "1", p: "1", r: "3", m: "1", a: "0" };
/** Morros na neve e um degrau no salão. */
const RAISED: [number, number, number, number, number][] = [
  [0, 0, 4, 2, 3],
  [0, 3, 2, 3, 2],
  [5, 0, 5, 1, 2],
  [10, 0, 14, 2, 2],
  [0, 15, 5, 17, 2],
  [0, 17, 2, 17, 3],
  [8, 15, 12, 17, 2],
  [23, 1, 26, 1, 2],
];

const rect = (x0: number, y0: number, x1: number, y1: number): number[] => {
  const out: number[] = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push(cellOf({ w: W }, x, y));
  return out;
};

const PROP_AT: [PropId, number, number][] = [
  ["pinheiro", 1, 1], ["pinheiro", 3, 0], ["pinheiro", 0, 4], ["pinheiro", 6, 1], ["pinheiro", 9, 2], ["pinheiro", 12, 1], ["pinheiro", 11, 5],
  ["pinheiro", 1, 13], ["pinheiro", 4, 14], ["pinheiro", 0, 16], ["pinheiro", 9, 16], ["pinheiro", 12, 15], ["pinheiro", 15, 17],
  ["pedra", 13, 5], ["pedra", 6, 12], ["arbusto", 3, 4], ["arbusto", 9, 13],
  ["tenda", 3, 6], ["fogueira", 5, 7], ["placa", 8, 7], ["barril", 2, 7],
  ["tocha", 16, 8], ["mesa", 17, 2], ["barril", 19, 1], ["porta", 20, 3], ["altar", 24, 1], ["cristal", 22, 1], ["cristal", 26, 4],
  ["cristal", 21, 12], ["cristal", 24, 16], ["coluna", 20, 13], ["pedra", 22, 16],
];
const FOES: [MonsterId, number, number, PropId?][] = [
  ["goblin", 16, 3], ["goblin", 18, 4], ["kobold", 19, 2], ["lobo", 17, 10], ["mimico", 25, 2, "bau"], ["ogro", 22, 13], ["orc", 23, 8],
];
const FOLK: [NpcId, number, number][] = [["anciao", 6, 6]];

const ROOMS: [string, number[]][] = [
  ["Acampamento", [...rect(0, 0, 13, 4), ...rect(0, 5, 13, 7), ...rect(0, 8, 13, 9), ...rect(0, 10, 11, 17)]],
  ["Boca da mina", [...rect(14, 7, 19, 10), ...rect(12, 10, 18, 17)]],
  ["Refeitório", rect(14, 0, 20, 7)],
  ["Capela soterrada", rect(20, 0, 27, 6)],
  ["Lago fundo", [...rect(19, 10, 27, 17)]],
];

export function withSampleMap(state: RoomState, newId: () => string): RoomState {
  const mapId = newId();
  const terrain = TERRAIN.join("");
  const height = [...terrain].map((c) => HEIGHTS[c] ?? "1");
  for (const [x0, y0, x1, y1, h] of RAISED) for (const c of rect(x0, y0, x1, y1)) if (terrain[c] !== "r") height[c] = String(h);
  const rooms = ROOMS.map(([name, cells]): Room => ({ id: newId(), name, cells: [...new Set(cells)] }));
  const open = new Set(rooms[0]!.cells);
  // Dentro da rocha é escuro; a neve lá fora, não.
  const inner = new Set(rooms.slice(1).flatMap((r) => r.cells));
  const dark = [...terrain].map((c, i) => (inner.has(i) && "prma".includes(c) ? "1" : "0")).join("");
  const map: GameMap = { id: mapId, name: "Mina do Uivo", w: W, h: H, terrain, height: height.join(""), revealed: [...terrain].map((_, i) => (open.has(i) ? "1" : "0")).join(""), dark, rooms };

  const tokens: Record<string, Token> = { ...state.tokens };
  const add = (t: Omit<Token, "id" | "mapId" | "conditions">) => {
    const id = newId();
    tokens[id] = { id, mapId, conditions: [], ...t };
  };
  for (const [prop, x, y] of PROP_AT) add({ x, y, size: 1, kind: "objeto", look: prop, name: PROPS[prop], hidden: false });
  const seen = new Map<string, number>();
  for (const [monster, x, y, look] of FOES) {
    const m = monsterOf(monster);
    const n = (seen.get(monster) ?? 0) + 1;
    seen.set(monster, n);
    add({ x, y, size: m.size, kind: "monstro", look: look ?? monster, monster, name: look ? PROPS[look] : n > 1 ? `${MONSTERS[monster].name} ${n}` : MONSTERS[monster].name, hidden: !look, hp: m.hp, maxHp: m.hp });
  }
  for (const [npc, x, y] of FOLK) add({ x, y, size: 1, kind: "npc", look: npc, name: NPCS[npc], hidden: false, hp: 4, maxHp: 4 });
  return { ...state, maps: { ...state.maps, [mapId]: map }, activeMapId: state.activeMapId ?? mapId, tokens };
}
