/** Mapas prontos para testar o editor. Lugares inventados aqui, sem nada de livro oficial. */
import { cellOf, isWall, type GameMap, type Room } from "./map";
import type { RoomState, Token } from "./room";
import { NPCS, PROPS, monsterOf, type MonsterId, type NpcId, type PropId } from "./srd";

type Rect = readonly [x0: number, y0: number, x1: number, y1: number];
type Sample = {
  name: string;
  /** Uma frase para quem escolhe. */
  about: string;
  rows: string[];
  /** Altura de cada letra; sem ela, 1. */
  heights: Record<string, string>;
  /** Sobe ou desce um pedaço. Sem as letras, vale para tudo que não é parede. */
  raised: [...Rect, height: number, only?: string][];
  /** `false` no fim: a luz começa apagada. */
  props: [PropId, number, number, false?][];
  /** Com um objeto no fim, a criatura começa à vista, disfarçada dele. */
  foes: [MonsterId, number, number, PropId?][];
  folk: [NpcId, number, number][];
  /** A primeira começa revelada. */
  rooms: [string, Rect[]][];
  /** Nome da sala com tudo o que sobrou, mais as paredes que se veem dali. */
  rest?: string;
  /** Salas cobertas de céu, onde a luz do dia não entra, e os terrenos que escurecem nelas. */
  dark: { rooms: string[]; terrain: string };
};

const drawing = (text: string): string[] => text.trim().split("\n");

const MINE: Sample = {
  name: "Mina do Uivo",
  about: "Uma mina na neve, com um acampamento na porta e um lago no fundo.",
  rows: drawing(`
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
nnnnnnnnnnnnnnnnnnnnrrrrrrrr`),
  heights: { n: "1", i: "0", t: "1", p: "1", r: "3", m: "1", a: "0" },
  // Morros na neve e um degrau no salão.
  raised: [
    [0, 0, 4, 2, 3], [0, 3, 2, 3, 2], [5, 0, 5, 1, 2], [10, 0, 14, 2, 2],
    [0, 15, 5, 17, 2], [0, 17, 2, 17, 3], [8, 15, 12, 17, 2], [23, 1, 26, 1, 2],
  ],
  props: [
    ["pinheiro", 1, 1], ["pinheiro", 3, 0], ["pinheiro", 0, 4], ["pinheiro", 6, 1], ["pinheiro", 9, 2], ["pinheiro", 12, 1], ["pinheiro", 11, 5],
    ["pinheiro", 1, 13], ["pinheiro", 4, 14], ["pinheiro", 0, 16], ["pinheiro", 9, 16], ["pinheiro", 12, 15], ["pinheiro", 15, 17],
    ["pedra", 13, 5], ["pedra", 6, 12], ["arbusto", 3, 4], ["arbusto", 9, 13],
    ["tenda", 3, 6], ["fogueira", 5, 7], ["placa", 8, 7], ["barril", 2, 7],
    ["tocha", 16, 8], ["mesa", 17, 2], ["barril", 19, 1], ["porta", 20, 3], ["altar", 24, 1], ["cristal", 22, 1], ["cristal", 26, 4],
    ["cristal", 21, 12], ["cristal", 24, 16], ["coluna", 20, 13], ["pedra", 22, 16],
  ],
  foes: [["goblin", 16, 3], ["goblin", 18, 4], ["kobold", 19, 2], ["lobo", 17, 10], ["mimico", 25, 2, "bau"], ["ogro", 22, 13], ["orc", 23, 8]],
  folk: [["anciao", 6, 6]],
  rooms: [
    ["Acampamento", [[0, 0, 13, 4], [0, 5, 13, 7], [0, 8, 13, 9], [0, 10, 11, 17]]],
    ["Boca da mina", [[14, 7, 19, 10], [12, 10, 18, 17]]],
    ["Refeitório", [[14, 0, 20, 7]]],
    ["Capela soterrada", [[20, 0, 27, 6]]],
    ["Lago fundo", [[19, 10, 27, 17]]],
  ],
  dark: { rooms: ["Boca da mina", "Refeitório", "Capela soterrada", "Lago fundo"], terrain: "prma" },
};

/** Partido ao meio no recife: a popa ficou em cima da pedra, seca; a proa afundou mais para o lado. */
const WRECK: Sample = {
  name: "Naufrágio da Andorinha",
  about: "Um navio partido ao meio no recife, com praia, cabine do capitão, porão alagado e paiol.",
  rows: drawing(`
DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD
DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD
DDDDDDDDDDDDDDDDDDDDDDDRDDDDDDDDDDDDDDDDDD
DDDDDDDUUDDDDDDDDDDDDDRRRDDDDDRDDDDDDDDDDD
DDDDDDUPPUDDDDaaaaDDDaRRaDDDaRRaDDDDDDDDDD
DDDDaGPPPUaaaaaaaaaaaaaaaaaaaaaaaaDDDDDDDD
DDDaPPPGPUUUUUUUUUUUUUaaaaWWaaaaaaaaDDDDDD
DDaPGPPPUaaKKKKKKKKKKKaaaaWWaaaaaaaaaDDDDD
DDaPPPPGaaKNNNKNNNNNNNBaaaaaaaaaaaaaaaDDDD
DaaGPPPPaKNNNNKNNNNNNBaGaaaaaaaaaaaaaaaDDD
aaAPPGPPaKNccNKNNNNNBNaGAAaaaaaaaaaaaaaaDD
RRAaPPPPaKNccNNNNNNNNBBAAAKKKKKKKKKKaaaaaD
RLLUAPPGPKNccNKNNNNNNBBAAANBNNNKNNNNKaaaaD
LLLSUAPPPKNNNNKNNNNBBAABAAANNNNKNNNNKKKaaD
LLSSUAAAAAKNNNKNNNNNBGAABAAABNNKNNNNKXXKaa
ssSSUUAAAAAKKKKKKBKKaGAABAGAABNNNNNNNXXXKa
sssSSSUUAAAAAAAAAmAAAaAGAAAAABNKNNNNKXXKaa
ssssssSSSUUAAAAAAmAAAaGaAGGABNNKNNNNKKKaaD
sssssssssSSSSSUUAAAAAAaaGaABNNNKNNNNKaaaaD
ssssHHssssssSSSSSUUAAAAAaaaKKKKKKKKKaaaaDD
ggsHHHHsssssssSSSSUUAAAAAaaaPPaaaGGaaaaDDD
gggsHHHssssssssSSSUUAAAAAaGPPPGaaaPGaaDDDD
ggggsssssssssssSSSUUAAAAaaaPPPPGaaaaDDDDDD
gggggssssssssSSSSUUAAAAaaaaaaPPGaaDDDDDDDD
ggggggssssssSSSUUAAAAaaaaaaaaaaDDDDDDDDDDD
gggggggssssSSSUUAAAAaaaaaaDDDDDDDDDDDDDDDD`),
  heights: { D: "0", a: "0", A: "0", U: "0", W: "0", G: "0", K: "3", R: "4", L: "2" },
  raised: [
    [10, 8, 21, 14, 2], [22, 8, 22, 8, 2], [17, 15, 17, 15, 2], [21, 13, 21, 14, 0],
    [9, 7, 14, 15, 4, "K"], [22, 2, 24, 4, 5, "R"], [0, 22, 3, 25, 2],
  ],
  props: [
    ["coqueiro", 2, 24], ["coqueiro", 5, 25], ["coqueiro", 1, 21], ["coqueiro", 0, 18], ["coqueiro", 8, 25],
    ["tenda", 4, 22], ["fogueira", 6, 22], ["tronco", 7, 23], ["caixote", 8, 20], ["barril", 9, 20], ["placa", 11, 18],
    ["bote", 14, 19], ["redepesca", 11, 21], ["corda", 13, 20], ["garrafa", 16, 21], ["destrocos", 14, 23], ["baleia", 10, 24], ["ancora", 5, 16],
    ["coral", 5, 6], ["coral", 7, 5], ["coral", 4, 9], ["coral", 6, 12], ["concha", 6, 8], ["alga", 7, 6], ["alga", 7, 12],
    ["mastro", 17, 11], ["canhao", 16, 8], ["canhao", 19, 8], ["canhao", 16, 14], ["balas", 17, 8], ["balas", 17, 14], ["bandeira", 15, 9],
    ["leme", 15, 12], ["escotilha", 19, 12], ["sino", 20, 9], ["corda", 18, 14], ["restos", 18, 9],
    ["porta", 14, 11], ["cartas", 11, 11], ["cadeira", 11, 10], ["cama", 11, 8], ["estante", 13, 8], ["bauaberto", 10, 13], ["lampiao", 13, 13],
    ["mastrocaido", 23, 11], ["destrocos", 22, 14], ["barril", 24, 15], ["alga", 23, 9], ["alga", 22, 17],
    ["caixote", 29, 12], ["caixote", 30, 12], ["escada", 30, 13], ["anfora", 28, 12], ["barril", 30, 17], ["barril", 29, 18], ["anfora", 30, 18],
    ["porta", 31, 15], ["rededormir", 32, 12], ["rededormir", 34, 12], ["rededormir", 32, 18], ["rededormir", 34, 18],
    ["mesa", 33, 14], ["cadeira", 34, 14], ["lampiao", 35, 17, false], ["restos", 33, 17],
    ["porta", 36, 15], ["tesouro", 39, 15], ["bau", 37, 16], ["figuradeproa", 40, 15],
    ["destrocos", 28, 9], ["barril", 33, 9], ["coral", 28, 21], ["concha", 29, 22], ["alga", 33, 20], ["alga", 30, 21],
  ],
  foes: [
    ["giant-crab", 3, 14], ["giant-crab", 15, 22], ["harpy", 23, 3], ["reef-shark", 12, 5], ["reef-shark", 24, 8], ["giant-octopus", 24, 20],
    ["zumbi", 16, 10], ["zumbi", 18, 13], ["esqueleto", 20, 11, "restos"], ["specter", 12, 12],
    ["sahuagin", 24, 13], ["sahuagin", 23, 16], ["merrow", 26, 15],
    ["ghoul", 33, 16], ["ghoul", 34, 15], ["esqueleto", 35, 13, "restos"], ["mimico", 37, 14, "bauaberto"],
  ],
  folk: [["capitao", 7, 21]],
  rooms: [
    ["Praia", [[0, 11, 3, 12], [0, 13, 5, 14], [0, 15, 8, 16], [0, 17, 13, 17], [16, 16, 18, 17], [0, 18, 20, 19], [0, 20, 22, 22], [0, 23, 20, 25]]],
    ["Recife", [[3, 3, 9, 6], [3, 7, 8, 10], [4, 11, 8, 14]]],
    ["Convés da popa", [[14, 7, 22, 15]]],
    ["Cabine do capitão", [[9, 7, 14, 15]]],
    ["Rombo no casco", [[22, 9, 25, 19], [21, 13, 21, 19]]],
    ["Porão alagado", [[26, 11, 31, 19]]],
    ["Alojamento", [[31, 11, 36, 19]]],
    ["Paiol", [[36, 13, 40, 17]]],
  ],
  rest: "Mar aberto",
  dark: { rooms: ["Cabine do capitão", "Porão alagado", "Alojamento", "Paiol"], terrain: "NBcAGX" },
};

const SAMPLES = { mina: MINE, naufragio: WRECK };
export type SampleId = keyof typeof SAMPLES;
export const SAMPLE_IDS = Object.keys(SAMPLES) as [SampleId, ...SampleId[]];
export const sampleInfo = (id: SampleId) => {
  const { name, about, rows, rooms, rest } = SAMPLES[id];
  return { name, about, w: rows[0]!.length, h: rows.length, rooms: rooms.length + (rest ? 1 : 0) };
};

/** Põe um mapa pronto na mesa, com salas, luz e peças. Só vira o mapa aberto se não havia nenhum. */
export function withSampleMap(state: RoomState, newId: () => string, id: SampleId = "mina"): RoomState {
  const sample = SAMPLES[id];
  const mapId = newId();
  const terrain = sample.rows.join("");
  const { w, h } = sampleInfo(id);
  const rect = ([x0, y0, x1, y1]: Rect): number[] => {
    const out: number[] = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push(cellOf({ w }, x, y));
    return out;
  };
  const height = [...terrain].map((c) => sample.heights[c] ?? "1");
  for (const [x0, y0, x1, y1, level, only] of sample.raised) for (const c of rect([x0, y0, x1, y1])) if (only ? only.includes(terrain[c]!) : !isWall(terrain[c]!)) height[c] = String(level);

  const rooms = sample.rooms.map(([name, rects]): Room => ({ id: newId(), name, cells: [...new Set(rects.flatMap(rect))] }));
  const cellsOf = (names: string[]) => new Set(rooms.filter((r) => names.includes(r.name)).flatMap((r) => r.cells));
  if (sample.rest) {
    const taken = new Set(rooms.flatMap((r) => r.cells));
    const free = new Set([...terrain].flatMap((_, c) => (taken.has(c) ? [] : [c])));
    const seen = [...taken].filter((c) => {
      const [x, y] = [c % w, Math.floor(c / w)];
      return isWall(terrain[c]!) && rect([Math.max(0, x - 1), Math.max(0, y - 1), Math.min(w - 1, x + 1), Math.min(h - 1, y + 1)]).some((n) => free.has(n));
    });
    rooms.push({ id: newId(), name: sample.rest, cells: [...free, ...seen].sort((a, b) => a - b) });
  }
  const open = new Set(rooms[0]!.cells);
  const inner = cellsOf(sample.dark.rooms);
  const dark = [...terrain].map((t, c) => (inner.has(c) && sample.dark.terrain.includes(t) ? "1" : "0")).join("");
  const map: GameMap = { id: mapId, name: sample.name, w, h, terrain, height: height.join(""), revealed: [...terrain].map((_, c) => (open.has(c) ? "1" : "0")).join(""), dark, rooms };

  const tokens: Record<string, Token> = { ...state.tokens };
  const add = (t: Omit<Token, "id" | "mapId" | "conditions">) => {
    const id = newId();
    tokens[id] = { id, mapId, conditions: [], ...t };
  };
  for (const [prop, x, y, lit] of sample.props) add({ x, y, size: 1, kind: "objeto", look: prop, name: PROPS[prop], hidden: false, ...(lit === false ? { lit } : {}) });
  const count = new Map<string, number>();
  for (const [monster, x, y, look] of sample.foes) {
    const m = monsterOf(monster);
    const n = (count.get(monster) ?? 0) + (look ? 0 : 1);
    count.set(monster, n);
    add({ x, y, size: m.size, kind: "monstro", look: look ?? monster, monster, name: look ? PROPS[look] : n > 1 ? `${m.name} ${n}` : m.name, hidden: !look, hp: m.hp, maxHp: m.hp });
  }
  for (const [npc, x, y] of sample.folk) add({ x, y, size: 1, kind: "npc", look: npc, name: NPCS[npc], hidden: false, hp: 4, maxHp: 4 });
  return { ...state, maps: { ...state.maps, [mapId]: map }, activeMapId: state.activeMapId ?? mapId, tokens };
}

/** Mesa nova que pediu exemplo: a mina aberta e o resto esperando na lista de mapas. */
export const withEverySample = (state: RoomState, newId: () => string): RoomState => SAMPLE_IDS.reduce((s, id) => withSampleMap(s, newId, id), state);
