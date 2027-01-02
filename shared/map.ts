/** Grade única do mapa. Cada camada é uma string com um caractere por tile. */
import type { Bed, Weather } from "./weather";

export const TERRAINS = {
  ".": { id: "vazio", name: "Vazio", height: 0 },
  g: { id: "grama", name: "Grama", height: 1 },
  h: { id: "mato", name: "Mato alto", height: 1 },
  t: { id: "terra", name: "Terra", height: 1 },
  p: { id: "piso", name: "Piso de pedra", height: 1 },
  d: { id: "calcada", name: "Calçamento", height: 1 },
  r: { id: "parede", name: "Parede", height: 3 },
  k: { id: "tijolo", name: "Tijolo", height: 3 },
  m: { id: "madeira", name: "Madeira", height: 1 },
  c: { id: "tapete", name: "Tapete", height: 1 },
  a: { id: "agua", name: "Água", height: 0 },
  o: { id: "correnteza", name: "Correnteza", height: 0 },
  b: { id: "pantano", name: "Pântano", height: 0 },
  n: { id: "neve", name: "Neve", height: 1 },
  i: { id: "gelo", name: "Gelo", height: 0 },
  s: { id: "areia", name: "Areia", height: 1 },
  l: { id: "lava", name: "Lava", height: 0 },
  f: { id: "fogo", name: "Chamas", height: 1 },
  v: { id: "acido", name: "Ácido", height: 0 },
  u: { id: "subterraneo", name: "Subterrâneo", height: 1 },
  e: { id: "arcano", name: "Piso arcano", height: 1 },
  j: { id: "cristal", name: "Cristal", height: 1 },
  w: { id: "nuvem", name: "Nuvens", height: 1 },
  x: { id: "abismo", name: "Abismo", height: 0 },
  // As minúsculas acabaram: daqui em diante a letra é maiúscula.
  q: { id: "flores", name: "Campo florido", height: 1 },
  y: { id: "trigal", name: "Trigal", height: 1 },
  z: { id: "lama", name: "Lama", height: 0 },
  F: { id: "folhas", name: "Folhas secas", height: 1 },
  A: { id: "raso", name: "Água rasa", height: 0 },
  M: { id: "marmore", name: "Mármore", height: 1 },
  C: { id: "cinzas", name: "Cinzas", height: 1 },
  O: { id: "ossario", name: "Ossário", height: 1 },
  T: { id: "teias", name: "Teias", height: 1 },
  E: { id: "espinheiro", name: "Espinheiro", height: 1 },
  R: { id: "rocha", name: "Rocha", height: 3 },
  V: { id: "cercaviva", name: "Cerca viva", height: 3 },
  N: { id: "conves", name: "Convés", height: 1 },
  B: { id: "tabuas", name: "Tábuas podres", height: 1 },
  K: { id: "casco", name: "Casco de navio", height: 3 },
  D: { id: "marfundo", name: "Mar fundo", height: 0 },
  U: { id: "ondas", name: "Ondas", height: 0 },
  W: { id: "redemoinho", name: "Redemoinho", height: 0 },
  G: { id: "algas", name: "Algas", height: 0 },
  P: { id: "recife", name: "Recife de coral", height: 1 },
  S: { id: "praia", name: "Areia molhada", height: 1 },
  H: { id: "cascalho", name: "Cascalho", height: 1 },
  L: { id: "limo", name: "Pedra com limo", height: 1 },
  X: { id: "moedas", name: "Moedas de ouro", height: 1 },
  // Últimas letras maiúsculas e, depois, símbolos de um caractere (sem dígitos, que o JS reordena).
  Q: { id: "xadrez", name: "Xadrez real", height: 1 },
  Y: { id: "mosaico", name: "Mosaico dourado", height: 1 },
  I: { id: "muroreal", name: "Parede de mármore", height: 3 },
  J: { id: "vitral", name: "Vitral", height: 3 },
  Z: { id: "tapetereal", name: "Tapete real", height: 1 },
  "=": { id: "parquet", name: "Parquet", height: 1 },
  "+": { id: "azulejo", name: "Azulejo", height: 1 },
  "#": { id: "grade", name: "Grade de ferro", height: 3 },
  "*": { id: "espelhodagua", name: "Espelho d'água", height: 0 },
  "~": { id: "jardim", name: "Jardim real", height: 1 },
  "^": { id: "telhado", name: "Telhado real", height: 3 },
  "@": { id: "escadaria", name: "Escadaria", height: 1 },
  // Taverna e vila
  "%": { id: "palha", name: "Palha", height: 1 },
  ":": { id: "enxaimel", name: "Parede enxaimel", height: 3 },
  "/": { id: "telhabarro", name: "Telha de barro", height: 3 },
  "_": { id: "lajota", name: "Lajota de barro", height: 1 },
  // Forja e vulcão
  "[": { id: "basalto", name: "Basalto", height: 1 },
  "]": { id: "obsidiana", name: "Obsidiana", height: 3 },
  "&": { id: "gradechao", name: "Grade metálica", height: 1 },
  "!": { id: "brasa", name: "Brasas vivas", height: 0 },
  // Templo e cripta
  "(": { id: "arenito", name: "Arenito", height: 1 },
  ")": { id: "muroarenito", name: "Muro de arenito", height: 3 },
  ";": { id: "catacumba", name: "Laje de cripta", height: 1 },
  "-": { id: "areiamovedica", name: "Areia movediça", height: 0 },
  // Casa assombrada e o que há embaixo dela
  "à": { id: "lambri", name: "Parede de lambri", height: 3 },
  "è": { id: "empoeirado", name: "Assoalho empoeirado", height: 1 },
  "ì": { id: "escorada", name: "Terra escorada", height: 3 },
  "í": { id: "barro", name: "Barro batido", height: 1 },
  "ó": { id: "turva", name: "Água turva", height: 0 },
  "ô": { id: "nevoa", name: "Névoa", height: 1 },
  // Costa em obras, charco e grutas. Os símbolos também acabaram: daqui em diante, letra com acento.
  $: { id: "entulho", name: "Entulho", height: 1 },
  ",": { id: "pantanomorto", name: "Pântano morto", height: 0 },
  "|": { id: "palicada", name: "Paliçada", height: 3 },
  "<": { id: "andaimechao", name: "Passarela de andaime", height: 1 },
  ">": { id: "sulcos", name: "Sulcos de trenó", height: 1 },
  "{": { id: "mare", name: "Areia de maré", height: 0 },
  "}": { id: "falesia", name: "Falésia", height: 3 },
  "'": { id: "eletrizado", name: "Chão eletrizado", height: 1 },
  ã: { id: "lona", name: "Lona", height: 1 },
  é: { id: "horta", name: "Horta", height: 1 },
  õ: { id: "reciferunico", name: "Recife rúnico", height: 1 },
  ú: { id: "muroruina", name: "Muro em ruínas", height: 2 },
  ç: { id: "poca", name: "Poça de chuva", height: 1 },
  â: { id: "sopromar", name: "Sopro do mar", height: 0 },
  ê: { id: "talude", name: "Talude de terra", height: 2 },
  á: { id: "gas", name: "Gás de pântano", height: 0 },
} as const;
export type Terrain = keyof typeof TERRAINS;
export const TERRAIN_KEYS = Object.keys(TERRAINS) as Terrain[];

/** Paredes inteiras: bloqueiam o passo, o alcance pintado e o posicionamento automático. */
const WALLS = new Set<string>(["r", "k", "R", "V", "K", "I", "J", "#", "^", ":", "/", "]", ")", "|", "}", "ú", "à", "ì"]);
export const isWall = (t: string): boolean => WALLS.has(t);

/** Perigos que ninguém pisa por engano num clique (quem quiser mesmo, arrasta a peça). */
const HAZARDS = new Set<string>(["l", "v", "f", "x", "E", "W", "!", "-", "'", "â", "ô"]);
export const isHazard = (t: string): boolean => HAZARDS.has(t);

/** Terrenos vivos que ganham traços animados no tabuleiro (respeitando o modo calmo). */
export const ANIMATED_TERRAINS: readonly Terrain[] = ["a", "o", "b", "l", "f", "v", "h", "u", "e", "j", "w", "x", "y", "A", "D", "U", "W", "G", "X", "Y", "J", "*", "&", "!", "-", "'", "õ", "ç", "â", "á", "ó", "ô"];
const ANIMATED = new Set<string>(ANIMATED_TERRAINS);
export const isAnimatedTerrain = (t: string): t is Terrain => ANIMATED.has(t);

/** Líquidos que escorrem como cachoeira ou cascata quando erguidos acima do vizinho. */
const FLOWING = new Set<string>(["a", "o", "l", "v", "A", "D", "U", "W", "G", "*", "â", "ó"]);
export const isFlowingSide = (t: string): t is Terrain => FLOWING.has(t);

export const MAX_SIDE = 60;
export const MIN_SIDE = 6;
export const MAX_HEIGHT = 6;
/** Peças por mapa. */
export const TOKENS_MAX = 300;
/** Terreno que o jogador vê onde a névoa ainda cobre. */
export const FOG = "?";
export const METERS_PER_TILE = 1.5;

/** `aloud`: o que o mestre lê para a mesa. `notes`: o que só ele sabe. Nada disto sai da visão do mestre. */
export type Room = { id: string; name: string; cells: number[]; aloud?: string; notes?: string };
/** O mesmo tanto que cabe numa fala do mestre no diário. */
export const ALOUD_MAX = 600;
export const ROOM_NOTES_MAX = 2000;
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
  weather?: Weather;
  sounds?: Bed[];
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
