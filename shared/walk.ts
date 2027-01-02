/**
 * Até onde uma peça vai andando, e por onde. A conta usa só o mapa e as peças da
 * tela de quem move: o número de metros não pode contar o que está escondido.
 *
 * Regras do SRD 5.1: a diagonal vale um quadrado e não corta quina de parede;
 * dá para passar por um aliado, não por um inimigo, e ninguém para em cima de
 * ninguém. Terreno difícil fica com o mestre: o site não sabe o que atrapalha.
 */
import { metersApart, type Body, type Field } from "./aim";
import { FOG, METERS_PER_TILE, TERRAINS, cellOf, inside, isHazard, isWall, xyOf, type Terrain } from "./map";
import { PROPS } from "./srd";

export type Ground = Field & { revealed: string };
/** `hidden` e `unseen` só existem na tela do mestre. */
export type Walker = Body & { id: string; kind: "personagem" | "monstro" | "npc" | "objeto"; look: string; down: boolean; hidden?: boolean; unseen?: boolean };
/** Por quadrado: passos até ele (-1 = não chega), de onde veio e se dá para parar ali. */
export type Paths = { w: number; who: Body; steps: Int16Array; prev: Int32Array; stop: Uint8Array };

const AROUND = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]] as const;
/** O que nem de raspão se atravessa. O resto da mobília se contorna ou se pula. */
const SOLID = new Set<string>(["coluna", "casa", "arvore", "pinheiro", "estante", "estatua", "poco", "fonte", "lareira", "jaula", "mastro", "coqueiro", "colunareal", "camadossel", "espelho", "relogio", "globo", "topiaria", "leao", "armadura", "balcao", "tonel", "prateleira", "fogao", "quadroavisos", "barricada", "fornalha", "cadinho", "armeria", "vagoneta", "engrenagem", "runa", "estalagmite", "sarcofago", "obelisco", "esfinge", "cacto", "espelhosol", "estatuacobra", "andaime", "guincho", "toras", "monteentulho", "torresino", "barcaca", "gaiolamadeira", "beliche", "estatuaquebrada", "estatuatormenta", "lentefarol", "portalagua", "totemosso", "cravo", "estatuabalanca", "altarsangue", "arvoremorta", "moveiscobertos"]);
/** Subir ou descer isto de uma vez não é andar: é a altura de uma parede. */
const CLIFF = 2;
const [FREE, CROWDED, SHUT, HARD] = [0, 1, 2, 3];

export function pathsFrom(m: Ground, who: Walker, all: readonly Walker[]): Paths {
  const n = m.w * m.h;
  const hero = who.kind === "personagem";
  const way = new Uint8Array(n);
  const high = (c: number): number => Number(m.height[c]);
  // Do morro ao lado daria para subir na parede. Só anda em cima dela quem já está lá.
  const wall = (c: number): boolean => {
    const t = m.terrain[c]!;
    return isWall(t) && high(c) >= TERRAINS[t as Terrain].height;
  };
  const climber = wall(cellOf(m, who.x, who.y));
  for (let c = 0; c < n; c++) {
    // Ninguém entra em lava, ácido, chamas, espinheiro, redemoinho ou abismo por causa de um clique. Quem quiser mesmo, arrasta a peça.
    if (m.terrain[c] === FOG || m.terrain[c] === "." || isHazard(m.terrain[c]!) || (hero && m.revealed[c] !== "1")) way[c] = SHUT;
    else if (wall(c) && !climber) way[c] = HARD;
  }
  const block = (b: Body, kind: number) => {
    for (let y = b.y; y < b.y + b.size; y++) for (let x = b.x; x < b.x + b.size; x++) if (inside(m, x, y)) way[cellOf(m, x, y)] = Math.max(way[cellOf(m, x, y)]!, kind);
  };
  for (const c of m.doors ?? []) if (c < n) way[c] = HARD;
  for (const t of all) {
    // Contornar o que só o mestre vê diria à mesa que ali tem alguém.
    if (t.id === who.id || (hero && (t.hidden || t.unseen))) continue;
    if (t.kind === "objeto" || (hero && t.look in PROPS)) {
      if (SOLID.has(t.look)) block(t, HARD);
    } else if (!t.down) block(t, t.kind !== "npc" && who.kind !== "npc" && (t.kind === "personagem") !== hero ? SHUT : CROWDED);
  }

  const offsets = Array.from({ length: who.size ** 2 }, (_, i) => [i % who.size, Math.floor(i / who.size)] as const);
  const passes = (x: number, y: number, dx: number, dy: number): boolean =>
    offsets.every(([ox, oy]) => {
      const [ax, ay] = [x + ox, y + oy];
      if (!inside(m, ax + dx, ay + dy)) return false;
      const [a, b] = [cellOf(m, ax, ay), cellOf(m, ax + dx, ay + dy)];
      if (way[b]! >= SHUT || Math.abs(high(a) - high(b)) >= CLIFF) return false;
      if (!dx || !dy) return true;
      const [p, q] = [cellOf(m, ax + dx, ay), cellOf(m, ax, ay + dy)];
      const corner = (c: number) => way[c] === HARD || high(c) - Math.max(high(a), high(b)) >= CLIFF;
      const gap = (c: number) => way[c] === SHUT && (m.terrain[c] === FOG || m.terrain[c] === ".");
      return !corner(p) && !corner(q) && !(gap(p) && gap(q));
    });

  const steps = new Int16Array(n).fill(-1);
  const prev = new Int32Array(n).fill(-1);
  // Entre caminhos do mesmo tamanho ganha o mais reto e o que menos esbarra em gente.
  const toll = new Int32Array(n);
  const start = cellOf(m, who.x, who.y);
  steps[start] = 0;
  for (let edge = [start], s = 1; edge.length; s++) {
    const next: number[] = [];
    for (const c of edge) {
      const [x, y] = xyOf(m, c);
      for (const [dx, dy] of AROUND) {
        if (!inside(m, x + dx, y + dy)) continue;
        const to = cellOf(m, x + dx, y + dy);
        if (steps[to] !== -1 && steps[to] !== s) continue;
        const cost = toll[c]! + (dx && dy ? 1 : 0) + (way[to] === CROWDED ? 4 : 0);
        if ((steps[to] === s && toll[to]! <= cost) || !passes(x, y, dx, dy)) continue;
        if (steps[to] === -1) next.push(to);
        [steps[to], prev[to], toll[to]] = [s, c, cost];
      }
    }
    edge = next;
  }

  const stop = new Uint8Array(n);
  for (let c = 0; c < n; c++) {
    if (steps[c]! < 1) continue;
    const [x, y] = xyOf(m, c);
    if (offsets.every(([ox, oy]) => way[cellOf(m, x + ox, y + oy)] === FREE)) stop[c] = 1;
  }
  return { w: m.w, who: { x: who.x, y: who.y, size: who.size }, steps, prev, stop };
}

/** Os quadrados do caminho, do primeiro passo ao destino. `null` = andando não chega. */
export function routeTo(p: Paths, cell: number): number[] | null {
  if ((p.steps[cell] ?? -1) < 1) return null;
  const out: number[] = [];
  for (let c = cell; p.steps[c]! > 0; c = p.prev[c]!) out.push(c);
  return out.reverse();
}

/**
 * Onde dá para parar gastando até `meters`. A chave é o quadrado pintado; o
 * valor, o canto da peça para quem clica nele: criatura grande ocupa quatro.
 */
export function stopsWithin(p: Paths, meters: number): Map<number, number> {
  const far = Math.floor(meters / METERS_PER_TILE + 1e-6);
  const { who } = p;
  const goals: number[] = [];
  for (let c = 0; c < p.stop.length; c++) if (p.stop[c] && p.steps[c]! <= far) goals.push(c);
  goals.sort((a, b) => p.steps[a]! - p.steps[b]!);
  const out = new Map<number, number>();
  for (const c of goals)
    for (let oy = 0; oy < who.size; oy++)
      for (let ox = 0; ox < who.size; ox++) {
        const [x, y] = [(c % p.w) + ox, Math.floor(c / p.w) + oy];
        const own = x >= who.x && y >= who.y && x < who.x + who.size && y < who.y + who.size;
        const at = y * p.w + x;
        if (!own && !out.has(at)) out.set(at, c);
      }
  return out;
}

/** Metros a pé até parar ali ou, se ali tem uma criatura, até encostar nela. `null` = andando não chega. */
export function metersNear(p: Paths, goal: Body, creature: boolean): number | null {
  const want = creature ? METERS_PER_TILE : 0;
  const apart = (c: number) => metersApart({ x: c % p.w, y: Math.floor(c / p.w), size: p.who.size }, goal);
  if (apart(p.who.y * p.w + p.who.x) <= want) return 0;
  let best = Infinity;
  for (let c = 0; c < p.stop.length; c++) if (p.stop[c] && p.steps[c]! < best && apart(c) <= want) best = p.steps[c]!;
  return best === Infinity ? null : best * METERS_PER_TILE;
}

export const metersTo = (p: Paths, cell: number): number => Math.max(0, p.steps[cell] ?? 0) * METERS_PER_TILE;

/** Deslocamento a pé, em metros, do texto do bestiário: "9 m, voo 15 m" anda 9. Quem só voa ou nada vale pelo que faz: "voo 12 m" anda 12. */
export const onFoot = (speed: string): number => Number(/\d+(?:,\d+)?/.exec(speed)?.[0].replace(",", ".") ?? 0);
