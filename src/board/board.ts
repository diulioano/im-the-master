/**
 * O tabuleiro. Desenha sob demanda: sem animação, nada roda. A mesma grade
 * serve para a vista de cima e para a perspectiva; só a câmera muda.
 */
import { areaCells, areaName, bandOf, bodiesIn, cellsWithin, closedDoors, isCentered, isShot, metersApart, snapArea, wallBetween, type Band, type Body, type Point } from "../../shared/aim";
import { EFFECT_STYLE, type EffectKind } from "../../shared/effects";
import { spotsFor } from "../../shared/foes";
import { deathState, type Death } from "../../shared/life";
import { isLamp, type Shade } from "../../shared/light";
import { FOG, METERS_PER_TILE, TERRAINS, formatMeters, isAnimatedTerrain, isFlowingSide, isWall, metersBetween, type Terrain } from "../../shared/map";
import { isProp, type Fx } from "../../shared/room";
import { isDoor, isStair, type Area, type Size } from "../../shared/srd";
import type { LogView, MapView, Signal, TokenView, ZoneView } from "../../shared/view";
import { metersNear, metersTo, pathsFrom, routeTo, stopsWithin, type Paths } from "../../shared/walk";
import { shifted, zoneCells } from "../../shared/zones";
import { C } from "../ink/colors";
import { hash, ink, makeCanvas, pencil, poly, trace } from "../ink/ink";
import { doll, paintSprite, paperOf, spriteOf, type Sprite } from "../ink/sprites";
import { boxCells, enclosed, sameGround, type Shape } from "./draw";
import { LEVEL, TILE, basisOf, depth, paintOrder, pick, project, unproject, type Basis, type Camera } from "./camera";
import { DICE_MS, FLOAT_MS, HURT_MS, STILL_MS, attackerPose, dodgePose, hurtPose, isThemed, paintAreaSwing, paintFloat, paintSwing, swingTimes, type Float, type Pose, type Swing } from "./fx";
import { isCalm } from "../ui/motion";
import { byFinger } from "../ui/touch";
import type { Cue, CueOptions } from "../ui/sound";
import type { Lens } from "./weather";
import { TEX, animSideTexture, animTexture, blast, danger, gloom, scribble, sideTexture, terrainFrame, topTexture, vellum, zoneTexture } from "./textures";

/** `brush`: o lado do pincel. `shape`: o que o arrasto marca; sem ele, a pincelada. */
type Stroke = { brush: number; shape?: Shape };
export type Tool =
  | { kind: "mover" }
  /** `height`: veio do conta-gotas, diferente da altura de costume do terreno. `pick`: o próximo clique copia. */
  | ({ kind: "terreno"; terrain: Terrain; height?: number; pick?: true } & Stroke)
  | ({ kind: "altura"; height: number; pick?: true } & Stroke)
  | ({ kind: "nevoa"; mode: "sala" | "revelar" | "cobrir" } & Stroke)
  | ({ kind: "luz"; mode: "sala" | "escuro" | "claro" } & Stroke)
  | ({ kind: "laco" } & Stroke)
  | { kind: "area"; area: Area; look: EffectKind }
  /** `count`: o bando que um clique põe. */
  | { kind: "peca"; size: Size; count?: number };

/** A mira: de quem sai, até onde vai e, se `live`, o ponteiro escolhe o alvo. */
export type Aim = {
  from: string;
  live: boolean;
  at: string | null;
  reach?: number;
  range?: readonly [number, number];
  area?: Area;
  /** Rola com desvantagem além do alcance normal? */
  farHurts: boolean;
  /** Curas e bênçãos podem escolher a própria peça (e aliados no chão). */
  allowSelf?: boolean;
};

/** A peça que um clique no chão leva andando. Tudo em metros. */
export type Stroll = {
  id: string;
  /** Quanto ela ainda anda: é o que pinta o chão. */
  left: number;
  /** Já andado nesta vez e o total dela, para a etiqueta. */
  walked: number;
  speed: number;
  /** Falso = ainda não é a vez dela: marca o caminho para planejar, sem sair do lugar. */
  go: boolean;
};

export type BoardEvents = {
  aim(targetId: string): void;
  aimArea(x: number, y: number): void;
  select(ids: string[]): void;
  /** `via` são os quadrados do caminho; sem ele, a peça foi carregada em linha reta. */
  move(tokenId: string, x: number, y: number, via?: number[]): void;
  /** Uma pincelada inteira, ao soltar. */
  stroke(cells: number[]): void;
  /** O conta-gotas: copiar o que está neste quadrado. */
  pick(cell: number): void;
  place(x: number, y: number): void;
  room(roomId: string): void;
  /** Tocou na etiqueta de uma área que esta pessoa pode mexer. */
  zone(zoneId: string): void;
  /** Para onde vai o meio dela, ou a ponta de onde o cone e a linha saem. */
  zoneMove(zoneId: string, x: number, y: number): void;
  zonePlace(x: number, y: number, from?: Body): void;
  /** Alguém quer mostrar este quadrado à mesa. */
  signal(x: number, y: number): void;
  /** Som do que acabou de entrar em cena. */
  cue(cue: Cue, o?: CueOptions): void;
  frame(): void;
};
const nothing = () => undefined;
/** Para um tabuleiro que só se olha: a entrada do site e a tela da mesa. */
export const QUIET: BoardEvents = { aim: nothing, aimArea: nothing, select: nothing, move: nothing, stroke: nothing, pick: nothing, place: nothing, room: nothing, zone: nothing, zoneMove: nothing, zonePlace: nothing, signal: nothing, cue: nothing, frame: nothing };

type Rect = { x: number; y: number; w: number; h: number };
type Drag =
  | { kind: "pan"; x: number; y: number; panX: number; panY: number; moved: boolean; pointer: string; /** Soltar sem arrastar é atirar. */ aim?: true; /** Soltar sem arrastar é apontar. */ point?: true; /** Soltar sem arrastar usa a ferramenta. */ tap?: () => void }
  | { kind: "token"; id: string; x: number; y: number; sx: number; sy: number; moved: boolean; cell: number; touch: boolean; /** Soltar sem arrastar. */ tap?: () => void }
  | { kind: "stroke"; cells: Set<number>; heights: string; last: number; /** Retângulo: o canto em que se apertou. */ from: number }
  /** A área vai pela etiqueta. `x` e `y`: o ponto da folha em que ela foi pega. */
  | { kind: "zone"; id: string; sx: number; sy: number; x: number; y: number; dx: number; dy: number; moved: boolean }
  /** Cone e linha: aperta de onde saem e arrasta para onde vão. */
  | { kind: "cast"; from: Body; to: Point | null }
  /** A outra ponta da régua. */
  | { kind: "ruler" };

const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
/** Cantos do lado voltado para cada direção, da esquerda para a direita de quem olha de fora. */
const EDGES = [[1, 1, 1, 0], [0, 1, 1, 1], [0, 0, 0, 1], [1, 0, 0, 0]] as const;
const RIVAL = C.red as string;
const SPRITE_SCALE = 0.86;
const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
const ease = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const springy = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2);
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const HOP_MS = 700;
const RING_MS = 420;
const FALL_MS = 340;
/** Papel caído: baixo o bastante para não tampar o vizinho, alto o bastante para clicar. */
const FALLEN = 0.34;
/** Até aqui o alcance é pintado quadrado a quadrado; além, só o contorno. Um arco cobriria o mapa inteiro. */
const FILL_UP_TO = 9;
/** Segurar parado este tempo aponta o lugar para a mesa. */
const HOLD_MS = 520;
const SIGNAL_MS = 3600;
const FLICKERS = new Set(["fogueira", "tocha", "lareira", "lampiao", "candelabro", "braseiro", "lustre", "fogao", "castical", "fornalha", "cadinho", "runa", "pira", "incensario", "fogareu", "lentefarol", "pararaios"]);
/** Quanto de tapete sobra em volta da folha, em quadrados. */
const MAT_EDGE = 4.2;
/** Mesa sem mapa: o tapete vazio. */
const BARE = { w: 10, h: 10 };
const REST: Pose = { sx: 0, sy: 0, lift: 0, turn: 0 };
/** Passos do teclado saem juntos depois desta pausa: um por mensagem encheria o diário e a mesa. */
const STEPS_MS = 380;
/** O servidor não lê caminho maior que este. */
const LONGEST = 200;
/** O dedo cobre mais que a peça: até esta distância da borda ainda é ela. */
const FINGER = 17;
/** No celular o mapa inteiro deixa o quadrado menor que isto, e aí a vez chama a câmera para perto. */
const TOO_SMALL = 32;
/** Tamanho do quadrado de perto, bom para acertar com o dedo. */
const CLOSE = 50;
type Edge = [number, number, number, number, number];
type Hop = { x: number; y: number; at: number; ms: number; via?: (readonly [number, number])[] };
type Reach = { paths: Paths; left: number; stops: Map<number, number>; edges: Edge[] };
/** As áreas onde estão agora, e quais delas cobrem cada quadrado. */
type Zoned = { key: string; map: MapView; list: { z: ZoneView; cells: Set<number> }[]; at: Map<number, number[]> };
/** Uma ponta da régua: um quadrado ou uma criatura, que a régua acompanha. */
type End = { cell: number; id?: string };
/** A área que ainda está na ponta do lápis. */
const DRAFT = "rascunho";
type AimScene = { cells: Map<number, string>; edges: { line: Edge[]; far: boolean }[]; rings: Map<string, "pode" | "longe" | "alvo">; target: TokenView | null; point: Point | null };

const spriteCache = new Map<string, HTMLCanvasElement>();
/** Qual desenho a peça usa agora: a porta tem dois. */
export const artOf = (t: Pick<TokenView, "look" | "open" | "lit">): string => (t.open ? `${t.look}Aberta` : t.lit === false && isLamp(t.look) ? `${t.look}Apagada` : t.look);
const lookKey = (t: Pick<TokenView, "doll" | "look" | "open" | "lit">): string => (t.doll ? `${t.doll.name}|${t.doll.race}|${t.doll.cls}|${t.doll.color}` : artOf(t));
export const spriteFor = (t: Pick<TokenView, "doll" | "look" | "open" | "lit">): Sprite => (t.doll ? doll(t.doll) : spriteOf(artOf(t)));

export class Board {
  private ctx: CanvasRenderingContext2D;
  private map: MapView | null = null;
  private tokens: TokenView[] = [];
  private doors: ReadonlySet<number> = new Set();
  private gm = false;
  private tool: Tool = { kind: "mover" };
  private selected = new Set<string>();
  private turnToken: string | null = null;
  private speeds: Record<string, number> = {};

  private cam: Camera = { tilt: 1, turn: 0, zoom: 1, panX: 0, panY: 0 };
  private camMove: { from: Camera; to: Camera; at: number; ms: number } | null = null;
  private width = 1;
  private height = 1;
  private dpr = 1;
  private inset = { left: 0, right: 0, top: 0, bottom: 0 };

  private order: number[] = [];
  private orderKey = "";
  private rank: number[] = [];
  private readonly reveals = new Map<number, number>();
  private readonly hops = new Map<string, Hop>();
  private readonly pops = new Map<string, number>();
  private readonly swings = new Map<string, Swing>();
  private readonly hurts = new Map<string, { at: number; heal: boolean }>();
  private readonly falls = new Map<string, { at: number; down: boolean }>();
  private readonly stamps = new Map<string, number>();
  private floats: Float[] = [];
  /** Quando cada golpe encosta: a reação ao dano nunca chega antes. */
  private readonly impacts = new Map<string, number>();
  private readonly timers = new Set<number>();
  private signals: (Signal & { at: number; seed: number })[] = [];
  private hold = 0;
  private pointing = false;
  private turnAt = 0;
  private aim: Aim | null = null;
  private aimPoint: Point | null = null;
  private aimCells: { key: string; map: MapView; cells: number[] } | null = null;
  /** Onde a peça foi solta, até o servidor confirmar ou recusar. */
  private readonly pending = new Map<string, { x: number; y: number }>();
  /** Destinos mandados e ainda sem resposta, em ordem: no teclado dá para sair do segundo antes de o primeiro voltar. */
  private readonly flying = new Map<string, { cell: number; meters: number }[]>();
  private stroll: Stroll | null = null;
  /** De quem é o caminho marcado: largar a peça e pegar de novo não apaga o plano. */
  private strolled = "";
  private walks: { map: MapView; tokens: TokenView[]; paths: Map<string, Paths> } | null = null;
  private reached: Reach | null = null;
  /** Caminho deixado à vista: no toque, o primeiro mostra e o segundo confirma. */
  private goal = -1;
  /** Passos dados no teclado e ainda não mandados. */
  private steps: { id: string; from: number; cells: number[] } | null = null;
  private stepTimer = 0;
  private rects: { id: string; rect: Rect; prop: boolean }[] = [];
  /** Etiquetas já colocadas neste quadro: a seguinte desce em vez de cobrir. */
  private tags: Rect[] = [];
  private rings: AimScene["rings"] | null = null;
  /** Mesa, folha e terreno prontos enquanto a câmera e o mapa não mudam. */
  private ground: { canvas: HTMLCanvasElement; key: string; map: MapView; shade: Shade | null } | null = null;
  /** Quadrados de terreno animado, já na ordem de pintura. */
  private animIndex: { map: MapView; orderKey: string; cells: number[] } | null = null;
  private shade: Shade | null = null;
  private zones: ZoneView[] = [];
  private zoned: Zoned | null = null;
  /** A escolhida, com o contorno mais forte. */
  private zoneOn: string | null = null;
  /** Solta nesta tela e ainda sem resposta do servidor. */
  private readonly zonesSent = new Map<string, { dx: number; dy: number }>();
  /** Etiquetas das áreas neste quadro: é por elas que se pega. */
  private zoneTags: { id: string; rect: Rect; held: boolean }[] = [];
  private zonePoint: Point | null = null;
  /** `loose`: a segunda ponta ainda segue o ponteiro. */
  private ruler: { from: End; to: End; loose: boolean } | null = null;
  /** O arrasto mede, em vez de mover a vista. */
  private measuring = false;

  private marks = new Set<number>();
  private hover = -1;
  /** Onde o ponteiro estava por último, na tela. */
  private last: [number, number] = [-1, -1];
  private hoverToken: string | null = null;
  private drag: Drag | null = null;
  private space = false;
  private raf = 0;
  private tick = 0;
  private boil = 0;
  private readonly boilTimer: number;
  private calm = isCalm();
  private readonly observer: ResizeObserver;
  private readonly stop = new AbortController();
  private fitted = false;
  /** Enquadra a folha inteira ou só o que já foi descoberto. */
  private frame: "folha" | "visto" = "folha";
  /** A câmera se ajusta sozinha até alguém arrastar ou dar zoom. */
  private auto = true;
  /** Em tela pequena, a peça da vez em volta da qual a câmera se ajusta. */
  private visiting: string | null = null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly on: BoardEvents,
  ) {
    this.ctx = canvas.getContext("2d")!;
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.listen();
    this.boilTimer = window.setInterval(() => {
      if (this.calm || document.hidden || (!this.turnToken && !this.selected.size && !this.animIndex?.cells.length)) return;
      this.tick = (this.tick + 1) % 60;
      this.boil = this.tick % 3;
      this.redraw();
    }, 240);
    void document.fonts.ready.then(() => this.redraw());
  }

  destroy(): void {
    this.stop.abort();
    this.observer.disconnect();
    clearInterval(this.boilTimer);
    clearTimeout(this.hold);
    this.flush();
    for (const t of this.timers) clearTimeout(t);
    cancelAnimationFrame(this.raf);
  }

  /** Por onde a tela está olhando, para o clima cair no lugar certo sem redesenhar o mapa. */
  lens(): Lens | null {
    const { map } = this;
    return map && this.width ? { b: this.basis(), map, width: this.width, height: this.height, floor: (c) => this.groundAt(map, c) } : null;
  }

  /** Menos movimento: os números e o resultado continuam, o resto fica parado. */
  setCalm(calm: boolean): void {
    this.calm = calm;
    this.redraw();
  }
  private later(ms: number, fn: () => void): void {
    const t = window.setTimeout(() => (this.timers.delete(t), fn()), ms);
    this.timers.add(t);
  }

  /* ---------- golpes ---------- */

  /** Linhas novas do diário viram cena. Só as que chegam agora: o que já passou não se repete. */
  play(lines: LogView[]): void {
    // Aba escondida não acumula: voltar para a mesa não pode soltar dez golpes de uma vez.
    if (document.hidden) return;
    let hit = 0;
    const rolled = !this.calm && lines.some((l) => l.roll);
    for (const l of lines) {
      const { fx } = l;
      if (fx && (fx.part === "golpe" || fx.part === "cura" || fx.part === "efeito" || fx.area || fx.cast)) {
        const wait = this.calm || !l.roll ? 0 : DICE_MS;
        this.later(wait, () => this.swing(fx, l.roll?.crit ?? null));
      } else if (l.delta && l.tokenId) {
        // O 20 natural contra a morte chega junto com a rolagem: só levanta quando o dado para.
        if (rolled) this.impacts.set(l.tokenId, performance.now() + DICE_MS);
        this.hurt(l.tokenId, l.delta, hit++ * 60);
      }
    }
  }

  private swing(fx: Fx, crit: Swing["crit"]): void {
    const { map } = this;
    const by = this.tokens.find((t) => t.id === fx.by);
    if (!map || !by) return;
    const to = this.tokens.find((t) => t.id === fx.at);
    const now = performance.now();
    const kind = fx.kind;
    const form = fx.form;
    const color = kind ? EFFECT_STYLE[kind].color : (by.doll?.color ?? (fx.strike === "sopro" ? "#6cc4e6" : "#7a4fd0"));
    let area: Swing["area"] = null;
    if (fx.area) {
      const { x, y } = fx.area;
      const origin: readonly [number, number] = [by.x + by.size / 2, by.y + by.size / 2];
      const from = isCentered(fx.area) ? [x, y] : origin;
      const cells = areaCells(this.field(map), fx.area, by, { x, y }).filter((c) => this.gm || map.revealed[c] === "1");
      const dist = cells.map((c) => Math.hypot((c % map.w) + 0.5 - from[0]!, Math.floor(c / map.w) + 0.5 - from[1]!));
      area = { cells: new Map(cells.map((c, i) => [c, dist[i]!])), far: Math.max(1, ...dist), shape: fx.area.shape, from: origin, to: [x, y] };
    }
    const squares = to ? metersApart(by, to) / 1.5 : 3;
    const times = swingTimes(fx.strike, squares, area !== null, form);
    this.swings.set(by.id, { by: by.id, to: to?.id ?? null, strike: fx.strike, ...(kind ? { kind } : {}), ...(form ? { form } : {}), at: now, ...times, ms: this.calm ? STILL_MS : times.ms, crit, color, seed: hash(by.id, Math.floor(now)), area });
    if (to && to.id !== by.id) this.impacts.set(to.id, now + times.impact);
    this.on.cue(kind && isThemed(fx) ? `fx:${kind}` : fx.strike, { hit: times.impact });
    if (crit) this.on.cue(crit, { wait: times.impact + 60 });
    if (this.calm) this.later(STILL_MS + 20, () => this.redraw());
    else if (crit === "acerto")
      this.later(times.impact, () => this.canvas.animate([{ transform: "none" }, { transform: "translate(5px,-3px)" }, { transform: "translate(-5px,2px)" }, { transform: "translate(3px,2px)" }, { transform: "none" }], { duration: 240 }));
    this.redraw();
  }

  private hurt(id: string, delta: number, wait: number): void {
    const now = performance.now();
    const at = this.calm ? now : Math.max(now + wait, this.impacts.get(id) ?? 0);
    const heal = delta > 0;
    this.hurts.set(id, { at, heal });
    this.on.cue(heal ? "cura" : "dano", { wait: at - now });
    const max = this.tokens.find((t) => t.id === id)?.maxHp;
    this.floats.push({ id, text: heal ? `+${delta}` : `−${-delta}`, color: heal ? "#2f8a45" : C.red, at, heavy: -delta >= Math.max(10, (max ?? 40) / 2), seed: hash(id, this.floats.length, Math.floor(now)) });
    if (this.calm) this.later(FLOAT_MS + 20, () => this.redraw());
    this.redraw();
  }

  /* ---------- "olha aqui" ---------- */

  /** Devolve se o lugar está à vista. Fora da tela, uma seta na borda diz para que lado é. */
  signal(s: Signal): boolean {
    const now = performance.now();
    this.signals = [...this.signals.filter((q) => q.who !== s.who && now - q.at < SIGNAL_MS), { ...s, at: now, seed: hash(s.who, Math.floor(now)) }];
    this.later(SIGNAL_MS + 20, () => this.redraw());
    this.redraw();
    const spot = this.spotOf(s);
    return spot !== null && !this.outside(spot);
  }
  /** Aponta o quadrado debaixo do ponteiro. `false` se ele não está no mapa. */
  signalHover(): boolean {
    if (this.hover < 0 || !this.map) return false;
    this.on.signal(this.hover % this.map.w, Math.floor(this.hover / this.map.w));
    return true;
  }
  /** O próximo clique aponta em vez de escolher. */
  setPointing(on: boolean): void {
    this.pointing = on;
    this.dress();
  }
  /** A régua na mão: arrastar mede. Largar apaga o que estava riscado. */
  setMeasuring(on: boolean): void {
    this.measuring = on;
    this.ruler = null;
    this.dress();
    this.redraw();
  }
  /** Com a tecla apertada, mede de onde o ponteiro estava até onde ele for. Soltou, some. */
  measureHere(on: boolean): void {
    const end = on && !this.drag ? this.endAt(...this.last) : null;
    if (end) this.ruler = { from: end, to: end, loose: true };
    else if (!on && !this.measuring) this.ruler = null;
    this.redraw();
  }
  /** Leva a vista até um quadrado, sem mexer no zoom. */
  lookAt(x: number, y: number): void {
    const { map } = this;
    if (!map) return;
    const cam = this.camMove?.to ?? this.cam;
    const [px, py] = project(basisOf(cam, map, this.width, this.height), x + 0.5, y + 0.5, this.groundAt(map, y * map.w + x));
    const v = this.pane();
    this.auto = false;
    this.glide({ ...cam, panX: cam.panX + v.x + v.w / 2 - px, panY: cam.panY + v.y + v.h / 2 - py }, 600);
  }
  /** O pedaço da tela que nenhum papel cobre. */
  private pane(): Rect {
    const { left, right, top, bottom } = this.inset;
    return { x: left, y: top, w: Math.max(40, this.width - left - right), h: Math.max(40, this.height - top - bottom) };
  }
  private outside([x, y]: readonly [number, number]): boolean {
    const v = this.pane();
    return x < v.x || y < v.y || x > v.x + v.w || y > v.y + v.h;
  }
  private spotOf(s: Signal, b = this.basis()): [number, number] | null {
    const { map } = this;
    return map && s.x < map.w && s.y < map.h ? project(b, s.x + 0.5, s.y + 0.5, this.groundAt(map, s.y * map.w + s.x)) : null;
  }

  private paintSignals(b: Basis, now: number): void {
    const { ctx } = this;
    const v = this.pane();
    for (const s of this.signals) {
      const spot = this.spotOf(s, b);
      const t = now - s.at;
      if (!spot || t > SIGNAL_MS) continue;
      const color = s.color ?? C.marker;
      ctx.save();
      ctx.globalAlpha = this.calm ? 1 : clamp((SIGNAL_MS - t) / 380);
      if (this.outside(spot)) {
        const mid = [v.x + v.w / 2, v.y + v.h / 2] as const;
        const [dx, dy] = [spot[0] - mid[0], spot[1] - mid[1]];
        const k = Math.min((v.w / 2 - 26) / Math.max(1, Math.abs(dx)), (v.h / 2 - 34) / Math.max(1, Math.abs(dy)));
        const [ex, ey] = [mid[0] + dx * k, mid[1] + dy * k];
        const push = this.calm ? 0 : Math.abs(Math.sin(t / 210)) * 8;
        const len = Math.hypot(dx, dy) || 1;
        this.paintArrow(ex - (dx / len) * push, ey - (dy / len) * push, Math.atan2(dy, dx) - Math.PI / 2, color, s.seed);
        this.note([s.who], ex - (dx / len) * 70, ey - (dy / len) * 58 - 14, C.pen);
      } else {
        const squash = Math.abs(b.vy * b.cos + b.uy * b.sin) / b.size;
        for (let i = 0; i < 3; i++) {
          const k = this.calm ? (i + 1) / 3 : ((t / 1100 + i / 3) % 1);
          ctx.globalAlpha = (this.calm ? 1 : clamp((SIGNAL_MS - t) / 380)) * (1 - k * 0.8);
          for (const [tint, width] of [[C.paper, 7], [s.color ?? C.pen, 3.4]] as const) {
            ctx.strokeStyle = tint;
            ctx.lineWidth = width;
            ctx.beginPath();
            ctx.ellipse(...spot, b.size * (0.2 + k * 0.95), b.size * (0.2 + k * 0.95) * squash, 0, 0, 7);
            ctx.stroke();
          }
        }
        ctx.globalAlpha = this.calm ? 1 : clamp((SIGNAL_MS - t) / 380);
        const drop = this.calm ? 0 : t < 240 ? (1 - ease(t / 240)) * 90 : Math.abs(Math.sin((t - 240) / 230)) * 11 * clamp(1 - (t - 240) / 2600);
        this.paintArrow(spot[0], spot[1] - 5 - drop, 0, color, s.seed);
        this.note([s.who], spot[0], spot[1] + b.size * 0.3 + 6, C.pen);
      }
      ctx.restore();
    }
  }
  /** Seta de canetão com a ponta em (x, y). `turn` 0 aponta para baixo. */
  private paintArrow(x: number, y: number, turn: number, color: string, seed: number): void {
    const { ctx } = this;
    const shape = poly(-9, -58, 10, -56, 9, -26, 23, -27, 0, 0, -22, -25, -8, -26);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.lineJoin = "round";
    ctx.beginPath();
    trace(ctx, shape);
    ctx.closePath();
    ctx.strokeStyle = C.paper;
    ctx.lineWidth = 11;
    ctx.stroke();
    ctx.fillStyle = C.paper;
    ctx.fill();
    pencil(ctx, shape, { color, seed, gap: 2.6, tint: 0.85 });
    ink(ctx, shape, { color: C.pen, width: 2.8, seed, amp: 0.8 });
    ctx.restore();
  }

  /* ---------- mira ---------- */

  /** O mapa como esta pessoa o vê, com as portas fechadas no caminho. */
  private field = (map: MapView) => ({ w: map.w, h: map.h, terrain: map.terrain, height: map.height, doors: this.doors });
  private dress(): void {
    this.canvas.style.cursor = this.pointing || this.measuring || this.aim?.live || this.tool.kind !== "mover" ? "crosshair" : "grab";
  }

  setAim(aim: Aim | null): void {
    if (!aim?.live || aim.from !== this.aim?.from || aim.area !== this.aim.area) this.aimPoint = null;
    this.aim = aim;
    this.dress();
    this.redraw();
  }

  private areaPoint(sx: number, sy: number, area = this.aim?.area): Point | null {
    const { map } = this;
    if (!map || !area) return null;
    const [x, y] = this.groundPoint(map, sx, sy);
    return snapArea(area, clamp(x, 0, map.w - 0.01), clamp(y, 0, map.h - 0.01));
  }
  /** O ponto da folha debaixo do ponteiro, no relevo de onde ele está. */
  private groundPoint(map: MapView, sx: number, sy: number): readonly [number, number] {
    const cell = this.cellAt(sx, sy);
    return unproject(this.basis(), sx, sy, cell < 0 ? 0 : this.groundAt(map, cell));
  }

  /** Soltou sem arrastar. No toque não há prévia antes do dedo: a área pede um segundo toque. */
  private shoot(sx: number, sy: number, pointer: string): void {
    const { aim } = this;
    if (!aim) return;
    if (!aim.area) {
      const t = this.tokenAt(sx, sy, true) ?? (pointer === "touch" ? this.nearest(sx, sy, true) : null);
      if (t && (aim.allowSelf || t.id !== aim.from)) this.on.aim(t.id);
      return;
    }
    const at = this.areaPoint(sx, sy);
    if (!at) return;
    const armed = this.aimPoint;
    this.aimPoint = at;
    if (pointer === "mouse" || (armed && Math.hypot(armed.x - at.x, armed.y - at.y) <= 1.5)) this.on.aimArea(at.x, at.y);
    else this.redraw();
  }

  /** O que a mira pinta neste quadro: chão, contornos e quem dá para atingir. */
  private aimScene(map: MapView): AimScene | null {
    const { aim } = this;
    const from = aim && this.tokens.find((t) => t.id === aim.from);
    if (!aim || !from) return null;
    const scene: AimScene = { cells: new Map(), edges: [], rings: new Map(), target: null, point: null };
    if (aim.area) {
      const to = aim.live ? this.aimPoint : null;
      if (!to) {
        // Sem direção ainda, mostra até onde chega. Círculo e quadrado nascem onde a pessoa quiser.
        if (!isCentered(aim.area)) for (const c of cellsWithin(map, from, aim.area.size)) if (map.terrain[c] !== FOG && map.terrain[c] !== "." && !isWall(map.terrain[c]!)) scene.cells.set(c, "rgb(255 225 74 / 0.42)");
        return scene;
      }
      const key = `${from.x},${from.y},${to.x},${to.y},${aim.area.shape},${aim.area.size},${[...this.doors].join()}`;
      if (this.aimCells?.key !== key || this.aimCells.map !== map) this.aimCells = { key, map, cells: areaCells(this.field(map), aim.area, from, to) };
      for (const c of this.aimCells.cells) scene.cells.set(c, "risco");
      for (const t of bodiesIn(map, new Set(this.aimCells.cells), this.tokens)) if (!isProp(t.look)) scene.rings.set(t.id, "alvo");
      scene.point = to;
      return scene;
    }
    const near = Math.max(aim.reach ?? 0, aim.range?.[0] ?? 0);
    const painted = near <= FILL_UP_TO ? near : (aim.reach ?? 0);
    if (painted) for (const c of cellsWithin(map, from, painted)) if (map.terrain[c] !== FOG && map.terrain[c] !== "." && !isWall(map.terrain[c]!)) scene.cells.set(c, "rgb(255 225 74 / 0.42)");
    const own = Array.from({ length: from.size ** 2 }, (_, i) => (from.y + Math.floor(i / from.size)) * map.w + from.x + (i % from.size));
    for (const [i, m] of [aim.range?.[0], aim.range?.[1]].entries()) if (m) scene.edges.push({ line: this.outline(map, new Set([...own, ...cellsWithin(map, from, m)])), far: i === 1 });
    for (const t of this.tokens) {
      if ((!aim.allowSelf && (t.id === from.id || t.down)) || isProp(t.look)) continue;
      const band = bandOf(aim, metersApart(from, t));
      if (band !== "fora") scene.rings.set(t.id, band === "perto" ? "pode" : "longe");
    }
    scene.target = this.tokens.find((t) => (aim.allowSelf || t.id !== from.id) && t.id === (aim.live ? (this.hoverToken ?? aim.at) : aim.at)) ?? null;
    if (scene.target) scene.rings.set(scene.target.id, "alvo");
    return scene;
  }

  private outline(map: MapView, cells: Set<number>): Edge[] {
    const out: Edge[] = [];
    for (const c of cells) {
      const [x, y] = [c % map.w, Math.floor(c / map.w)];
      DIRS.forEach(([dx, dy], i) => {
        const [nx, ny] = [x + dx, y + dy];
        // A beira do mapa não é a beira do alcance. Os quadrados da própria peça também não.
        if (nx < 0 || ny < 0 || nx >= map.w || ny >= map.h || cells.has(ny * map.w + nx)) return;
        if (Math.abs(nx - x) + Math.abs(ny - y) !== 1) return;
        const [x0, y0, x1, y1] = EDGES[i]!;
        out.push([x + x0, y + y0, x + x1, y + y1, this.groundAt(map, c)]);
      });
    }
    return out;
  }

  /* ---------- entrada de dados ---------- */

  setScene(map: MapView | null, tokens: TokenView[], gm: boolean, animate: boolean): void {
    const now = performance.now();
    const prev = this.map;
    const same = prev && map && prev.id === map.id && prev.w === map.w && prev.h === map.h;
    const known = new Map(this.tokens.map((t) => [t.id, t]));
    if (!animate) for (const m of [this.reveals, this.hops, this.pops, this.swings, this.hurts, this.falls, this.stamps, this.impacts]) m.clear();
    if (!animate) this.floats = [];
    if (animate && same && prev !== map && [...map.revealed].some((r, i) => r === "1" && prev.revealed[i] !== "1")) this.on.cue("revelar");
    let grown = false;
    if (map && !same) {
      this.reveals.clear();
      this.hops.clear();
      this.pops.clear();
      this.pending.clear();
      this.flying.clear();
      [this.steps, this.goal, this.ruler] = [null, -1, null];
      if (animate && !this.calm) this.drawIn([...map.terrain].flatMap((t, i) => (t === FOG || t === "." ? [] : [i])), map, now, 900);
    } else if (map && prev && animate && !this.calm) {
      const fresh: number[] = [];
      for (let i = 0; i < map.terrain.length; i++) if (prev.terrain[i] === FOG && map.terrain[i] !== FOG) fresh.push(i);
      if (fresh.length) this.drawIn(fresh, map, now, 1300, tokens);
      grown = fresh.length > 0;
    }
    for (const t of tokens) {
      const old = known.get(t.id);
      const lands = Math.max(now, this.impacts.get(t.id) ?? 0) + (t.down ? 170 : 0);
      if (old && animate) {
        if (old.down !== t.down) this.on.cue(t.down ? "queda" : "levanta", { wait: this.calm ? 0 : lands - now });
        if (old.open !== t.open) this.on.cue(t.open ? "abre" : "fecha");
        const [was, is] = [old, t].map((q) => (q.death ? deathState(q.death) : null));
        if (was !== is && is && is !== "caido") this.on.cue(is === "morto" ? "morte" : "estavel", { wait: DICE_MS });
      }
      if (old && animate && !this.calm) {
        if (old.down !== t.down) this.falls.set(t.id, { at: lands, down: t.down });
        for (const c of t.conditions) if (!old.conditions.includes(c)) this.stamps.set(`${t.id}|${c}`, now);
        // O baú que mostra os dentes: recorte novo, entra em pé de novo.
        if (old.look !== t.look || old.open !== t.open) this.pops.set(t.id, now);
      }
      if (!old && animate && !this.calm) this.pops.set(t.id, Math.max(now, map ? (this.reveals.get(t.y * map.w + t.x) ?? now) + 380 : now));
      if (!old || !map || !prev || !same || (old.x === t.x && old.y === t.y)) continue;
      if (this.goal >= 0 && this.stroll?.id === t.id) this.goal = -1;
      if (this.landed(t.id, t.y * map.w + t.x)) continue;
      const sent = this.pending.get(t.id);
      this.drop(t.id);
      if (this.byStairs(prev, old, t, sent)) {
        // Anda até o degrau e aparece do outro lado. Deslizar até lá atravessaria a casa inteira.
        const walking = this.hops.get(t.id);
        this.hops.delete(t.id);
        if (animate && !this.calm && walking?.via) this.hops.set(t.id, { ...walking, ms: walking.ms + 110, via: [...walking.via, [t.x, t.y]] });
        else if (animate && !this.calm) this.pops.set(t.id, now);
        if (t.mine && !gm) this.later(animate && walking ? Math.max(0, walking.at + walking.ms - now) : 0, () => this.focus(t.id));
        continue;
      }
      if (animate && !this.calm) this.hops.set(t.id, this.hopFrom(prev, old, t, now));
    }
    this.map = map;
    this.tokens = tokens;
    this.doors = map ? closedDoors(map, tokens) : new Set();
    this.gm = gm;
    if (map && !same) {
      this.fitted = false;
      this.fit(false);
    } else if (grown && this.auto && this.frame === "visto") this.glide(this.home(this.camMove?.to ?? this.cam), 1100);
    this.redraw();
  }

  /** A resposta de um movimento desta tela: a peça já está lá, ou até mais adiante. */
  private landed(id: string, cell: number): boolean {
    const sent = this.flying.get(id);
    const i = sent?.findIndex((f) => f.cell === cell) ?? -1;
    if (!sent || i < 0) return false;
    sent.splice(0, i + 1);
    if (!sent.length) {
      this.flying.delete(id);
      if (this.steps?.id !== id) this.pending.delete(id);
    }
    return true;
  }
  private drop(id: string): void {
    this.pending.delete(id);
    this.flying.delete(id);
    if (this.steps?.id === id) this.steps = null;
  }
  /**
   * Veio por uma escada: não há caminho até lá, e ela saiu daqui pisando numa (`sent`), chegou ao lado de
   * outra ou caiu na névoa, onde quem joga não vê a escada da chegada. Dois quadrados de folga: o grupo chega junto.
   */
  private byStairs(map: MapView, from: TokenView, to: TokenView, sent: { x: number; y: number } | undefined): boolean {
    const goal = to.y * map.w + to.x;
    if (isProp(from.look) || Math.max(Math.abs(from.x - to.x), Math.abs(from.y - to.y)) < 2) return false;
    const stairs = this.tokens.filter((q) => q.kind === "objeto" && isStair(q.look));
    return (map.terrain[goal] === FOG || stairs.some((q) => (q.x === sent?.x && q.y === sent.y) || metersApart(q, to) <= 2 * METERS_PER_TILE)) && !routeTo(this.pathsOf(map, from), goal);
  }
  /** A peça de outra pessoa anda pelo caminho que esta tela enxerga; sem caminho, vai reto, como quem foi carregada. */
  private hopFrom(map: MapView, from: TokenView, to: TokenView, at: number): Hop {
    const far = Math.max(Math.abs(from.x - to.x), Math.abs(from.y - to.y));
    const route = far > 1 && !isProp(from.look) ? routeTo(this.pathsOf(map, from), to.y * map.w + to.x) : null;
    return route && route.length <= far * 2 + 3 ? this.along(map, from, route, at) : { x: from.x, y: from.y, at, ms: Math.min(HOP_MS, 190 + 85 * far) };
  }
  private along = (map: MapView, { x, y }: { x: number; y: number }, route: readonly number[], at: number): Hop => ({
    x,
    y,
    at,
    ms: Math.min(1500, 150 + 95 * route.length),
    via: [[x, y], ...route.map((c) => [c % map.w, Math.floor(c / map.w)] as const)],
  });

  /** O mundo é desenhado a partir de quem está mais perto do que apareceu. */
  private drawIn(cells: number[], map: MapView, now: number, spread: number, tokens: TokenView[] = []): void {
    const heroes = tokens.filter((t) => t.kind === "personagem");
    const xy = (c: number) => [c % map.w, Math.floor(c / map.w)] as const;
    const from = heroes.length ? heroes.map((t) => [t.x, t.y] as const) : [[map.w / 2, map.h / 2] as const];
    const dist = cells.map((c) => Math.min(...from.map(([x, y]) => Math.hypot(xy(c)[0] - x, xy(c)[1] - y))));
    const near = Math.min(...dist);
    const span = Math.max(1, Math.max(...dist) - near);
    cells.forEach((c, i) => this.reveals.set(c, now + ((dist[i]! - near) / span) * Math.min(spread, span * 90) + (hash(c) % 60)));
  }

  /** Quanto cada quadrado está escuro para quem olha. */
  setShade(shade: Shade | null): void {
    this.shade = shade;
    this.redraw();
  }
  setZones(zones: ZoneView[], on: string | null): void {
    if (zones !== this.zones) this.zonesSent.clear();
    [this.zones, this.zoneOn] = [zones, on];
    this.redraw();
  }
  /** O servidor recusou: a área volta para onde estava. */
  releaseZone(id: string): void {
    this.zonesSent.delete(id);
    this.redraw();
  }
  setTool(tool: Tool): void {
    this.tool = tool;
    if (tool.kind !== "area") this.zonePoint = null;
    this.dress();
    this.redraw();
  }
  /** Quadrados já marcados para uma sala que ainda não foi salva. */
  setMarks(cells: Iterable<number>): void {
    this.marks = new Set(cells);
    this.redraw();
  }
  setSelection(ids: string[]): void {
    this.selected = new Set(ids);
    this.redraw();
  }
  setTurn(tokenId: string | null): void {
    if (tokenId !== this.turnToken) this.turnAt = performance.now();
    this.turnToken = tokenId;
    this.redraw();
  }
  setSpeeds(speeds: Record<string, number>): void {
    this.speeds = speeds;
  }
  /** Quem anda com um clique, e até onde. */
  setStroll(stroll: Stroll | null): void {
    if (stroll && this.strolled !== stroll.id) [this.strolled, this.goal] = [stroll.id, -1];
    this.stroll = stroll;
    this.redraw();
  }
  /** O servidor recusou: a peça volta para onde estava. */
  release(tokenId: string): void {
    const held = this.pending.get(tokenId);
    this.drop(tokenId);
    if (held && !this.calm) this.hops.set(tokenId, { ...held, at: performance.now(), ms: 260 });
    this.redraw();
  }
  setInset(inset: Board["inset"]): void {
    this.inset = inset;
    if (this.auto) this.fit(false);
  }

  /* ---------- câmera ---------- */

  get flat(): boolean {
    return (this.camMove?.to ?? this.cam).tilt === 0;
  }
  setFlat(flat: boolean): void {
    this.glide(this.home({ ...(this.camMove?.to ?? this.cam), tilt: flat ? 0 : 1, turn: Math.round((this.camMove?.to ?? this.cam).turn) }), 850);
  }
  rotate(by: 1 | -1): void {
    const to = this.camMove?.to ?? this.cam;
    const next = { ...to, turn: Math.round(to.turn) + by };
    this.glide(this.auto ? this.home(next) : next, 600);
  }
  zoomBy(k: number, sx = this.width / 2, sy = this.height / 2): void {
    const c = this.camMove ? this.camMove.to : this.cam;
    const zoom = clamp(c.zoom * k, 0.25, 2.6);
    const r = zoom / c.zoom;
    const next = { ...c, zoom, panX: (c.panX + this.width / 2 - sx) * r + sx - this.width / 2, panY: (c.panY + this.height / 2 - sy) * r + sy - this.height / 2 };
    this.auto = false;
    this.camMove = null;
    this.cam = next;
    this.redraw();
  }
  /** Enquadra o mapa, mesmo que a câmera esteja acompanhando alguém. */
  whole(): void {
    this.visiting = null;
    this.fit();
  }
  /** Traz uma peça para o meio, perto o bastante para acertar com o dedo. */
  focus(tokenId: string): void {
    const to = this.closeTo(tokenId, this.camMove?.to ?? this.cam);
    if (!to) return;
    this.auto = false;
    this.glide(to, 550);
  }
  /**
   * Na vez de alguém em tela pequena a câmera chega perto da peça, e no fim volta
   * ao mapa. Quem já arrastou ou deu zoom escolheu a própria vista: não mexe.
   */
  visit(tokenId: string | null): void {
    if (!tokenId) {
      if (!this.visiting) return;
      this.visiting = null;
      if (this.auto) this.fit();
      return;
    }
    if (!this.auto || !this.map || TILE * this.fitTo(this.cam).zoom >= TOO_SMALL) return;
    this.visiting = tokenId;
    this.fit();
  }
  private closeTo(tokenId: string, cam: Camera): Camera | null {
    const { map } = this;
    const t = this.tokens.find((q) => q.id === tokenId);
    if (!map || !t) return null;
    const at = this.pending.get(tokenId) ?? t;
    const next = { ...cam, zoom: Math.max(cam.zoom, CLOSE / TILE), panX: 0, panY: 0 };
    const [px, py] = project(basisOf(next, map, this.width, this.height), at.x + t.size / 2, at.y + t.size / 2, this.groundAt(map, at.y * map.w + at.x));
    const v = this.pane();
    return { ...next, panX: v.x + v.w / 2 - px, panY: v.y + v.h / 2 - py };
  }
  private home(cam: Camera): Camera {
    return (this.visiting && this.closeTo(this.visiting, { ...cam, zoom: 0 })) || this.fitTo(cam);
  }
  fit(animated = true): void {
    if (!this.map || this.width < 10) return;
    const to = this.home(this.camMove?.to ?? this.cam);
    this.fitted = true;
    this.auto = true;
    if (animated) this.glide(to, 500);
    else {
      this.camMove = null;
      this.cam = to;
      this.redraw();
    }
  }
  setFrame(frame: Board["frame"]): void {
    if (this.frame === frame) return;
    this.frame = frame;
    if (this.fitted) this.fit(false);
  }
  private fitTo(cam: Camera): Camera {
    const map = this.map;
    if (!map) return cam;
    const b = basisOf({ ...cam, zoom: 1, panX: 0, panY: 0 }, map, 0, 0);
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    const add = (x: number, y: number, z: number) => {
      const [px, py] = project(b, x, y, z);
      [x0, y0, x1, y1] = [Math.min(x0, px), Math.min(y0, py), Math.max(x1, px), Math.max(y1, py)];
    };
    if (this.frame === "visto")
      for (let c = 0; c < map.terrain.length; c++) {
        if (map.revealed[c] !== "1") continue;
        const [x, y] = [c % map.w, Math.floor(c / map.w)];
        for (const [dx, dy] of [[-0.6, -0.6], [1.6, -0.6], [-0.6, 1.6], [1.6, 1.6]] as const) add(x + dx, y + dy, 1);
      }
    if (x0 === Infinity) for (const x of [-0.7, map.w + 0.7]) for (const y of [-0.7, map.h + 0.7]) for (const z of [0, 3]) add(x, y, z);
    const { left, right, top, bottom } = this.inset;
    const zoom = clamp(Math.min((this.width - left - right) / (x1 - x0), (this.height - top - bottom) / (y1 - y0)), 0.25, 1.25);
    return { ...cam, zoom, panX: (left - right) / 2 - ((x0 + x1) / 2) * zoom, panY: (top - bottom) / 2 - ((y0 + y1) / 2) * zoom };
  }
  private glide(to: Camera, ms: number): void {
    if (this.calm) {
      this.cam = to;
      this.camMove = null;
    } else this.camMove = { from: { ...this.cam }, to, at: performance.now(), ms };
    this.redraw();
  }

  get dragging(): boolean {
    return (this.drag?.kind === "token" || this.drag?.kind === "zone") && this.drag.moved;
  }
  /** Onde a peça, ou a etiqueta da área, está na tela: é onde o balão se prende. */
  rectOf(id: string): Rect | null {
    return (this.rects.find((r) => r.id === id) ?? this.zoneTags.find((r) => r.id === id))?.rect ?? null;
  }

  /* ---------- ponteiro ---------- */

  private listen(): void {
    const c = this.canvas;
    const opt = { signal: this.stop.signal };
    const at = (e: PointerEvent | WheelEvent): [number, number] => {
      const r = c.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const fingers = new Map<number, [number, number]>();
    let pinch: { far: number; x: number; y: number; cam: Camera } | null = null;
    const spread = () => {
      const [p, q] = [...fingers.values()];
      return { far: Math.max(20, Math.hypot(p![0] - q![0], p![1] - q![1])), x: (p![0] + q![0]) / 2, y: (p![1] + q![1]) / 2 };
    };
    /** O gesto acabou ou virou outro: o que estava na mão volta para o lugar. */
    const letGo = () => {
      clearTimeout(this.hold);
      this.drag = null;
      this.redraw();
    };
    c.addEventListener("contextmenu", (e) => e.preventDefault(), opt);
    c.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this.zoomBy(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0014)), ...at(e));
      },
      { ...opt, passive: false },
    );
    c.addEventListener("pointerdown", (e) => {
      const [sx, sy] = at(e);
      c.setPointerCapture(e.pointerId);
      clearTimeout(this.hold);
      const touch = e.pointerType === "touch";
      if (touch) {
        fingers.set(e.pointerId, [sx, sy]);
        // Com dois dedos o gesto é da câmera: o que o primeiro tinha começado não vale.
        if (fingers.size > 1) {
          letGo();
          this.camMove = null;
          if (fingers.size === 2) pinch = { ...spread(), cam: { ...this.cam } };
          return;
        }
      }
      const pan = (extra: { aim?: true; point?: true; tap?: () => void } = {}) => {
        this.camMove = null;
        this.drag = { kind: "pan", x: sx, y: sy, panX: this.cam.panX, panY: this.cam.panY, moved: false, pointer: e.pointerType, ...extra };
      };
      if (e.button !== 0 || this.space) return pan();
      if (this.pointing) return pan({ point: true });
      if (this.measuring) {
        const end = this.endAt(sx, sy);
        if (!end) return pan();
        // O primeiro toque marcou uma ponta: este marca a outra.
        this.ruler = this.ruler?.loose ? { ...this.ruler, to: end, loose: false } : { from: end, to: end, loose: false };
        this.drag = { kind: "ruler" };
        this.redraw();
        return;
      }
      if (this.aim?.live) return pan({ aim: true });
      const zone = this.tool.kind === "mover" || this.tool.kind === "area" ? this.zoneAt(sx, sy, touch) : null;
      if (zone && this.map) {
        const [x, y] = this.groundPoint(this.map, sx, sy);
        this.drag = { kind: "zone", id: zone.id, sx, sy, x, y, dx: 0, dy: 0, moved: false };
        return;
      }
      const cell = this.cellAt(sx, sy);
      // No toque a ferramenta age ao soltar: o dedo também arrasta o mapa e abre a pinça.
      const use = (go: () => void) => (touch ? pan({ tap: go }) : go());
      switch (this.tool.kind) {
        case "mover": {
          const token = this.tokenAt(sx, sy) ?? (touch && !this.stopAt(cell) ? this.nearest(sx, sy) : null);
          // Peça que a pessoa pode arrastar não conta: pensar com ela na mão, sendo do mestre e escondida, mostraria o lugar à mesa.
          if (cell >= 0 && !(token && (this.gm || token.mine))) this.hold = window.setTimeout(() => this.held(cell), HOLD_MS);
          if (!token) return pan();
          if (e.shiftKey && this.gm) {
            const ids = new Set(this.selected);
            if (!ids.delete(token.id)) ids.add(token.id);
            this.on.select([...ids]);
            return;
          }
          const choose = () => void (this.selected.has(token.id) || this.on.select([token.id]));
          const mine = this.gm || token.mine === true;
          // O dedo pousado pode ser o começo de uma pinça ou de arrastar o mapa: só escolhe quando ele sai.
          if (touch && !mine) return pan({ tap: choose });
          if (!touch) choose();
          if (mine) this.drag = { kind: "token", id: token.id, x: sx, y: sy, sx, sy, moved: false, cell, touch, ...(touch ? { tap: choose } : {}) };
          return;
        }
        case "peca":
          use(() => cell >= 0 && this.map && this.on.place(cell % this.map.w, Math.floor(cell / this.map.w)));
          return;
        case "area": {
          const { area } = this.tool;
          if (cell < 0 || !this.map) return pan();
          if (isCentered(area)) {
            const p = this.areaPoint(sx, sy, area);
            return use(() => p && this.on.zonePlace(p.x, p.y));
          }
          // Apertou numa criatura: sai da borda dela, como quando é ela quem lança.
          const t = this.tokenAt(sx, sy, false);
          this.drag = { kind: "cast", from: t ? { x: t.x, y: t.y, size: t.size } : { x: cell % this.map.w, y: Math.floor(cell / this.map.w), size: 0 }, to: null };
          this.redraw();
          return;
        }
        default:
          if ((this.tool.kind === "nevoa" || this.tool.kind === "luz") && this.tool.mode === "sala") {
            const room = this.roomAt(cell);
            use(() => room && this.on.room(room.id));
            return;
          }
          if (cell < 0 || !this.map) return pan();
          if ((this.tool.kind === "terreno" || this.tool.kind === "altura") && (e.altKey || this.tool.pick)) return this.on.pick(cell);
          // O alvo usa o relevo do começo da pincelada, senão ele foge do cursor.
          this.drag = { kind: "stroke", cells: new Set(this.brushCells(cell)), heights: this.map.height, last: cell, from: cell };
          this.redraw();
      }
    }, opt);
    c.addEventListener("pointermove", (e) => {
      const [sx, sy] = at(e);
      const d = this.drag;
      this.last = [sx, sy];
      if (fingers.has(e.pointerId)) {
        fingers.set(e.pointerId, [sx, sy]);
        if (pinch && fingers.size === 2) {
          const { cam } = pinch;
          const now = spread();
          const zoom = clamp((cam.zoom * now.far) / pinch.far, 0.25, 2.6);
          const [w, h] = [this.width / 2, this.height / 2];
          // O pedaço de papel que estava entre os dedos continua entre eles.
          this.cam = { ...cam, zoom, panX: ((cam.panX + w - pinch.x) * zoom) / cam.zoom + now.x - w, panY: ((cam.panY + h - pinch.y) * zoom) / cam.zoom + now.y - h };
          this.auto = false;
          return this.redraw();
        }
        // Dedo sem nada na mão não passeia por cima: não existe "quase clicar".
        if (!d) return;
      }
      if (d?.kind === "pan") {
        if (!d.moved) {
          // O dedo treme mais que o mouse.
          if (Math.hypot(sx - d.x, sy - d.y) <= (d.pointer === "touch" ? 9 : 4)) return;
          clearTimeout(this.hold);
          // Conta a partir daqui: senão o mapa pula essa folga de uma vez.
          [d.x, d.y, d.moved, this.auto] = [sx, sy, true, false];
        }
        this.cam = { ...this.cam, panX: d.panX + sx - d.x, panY: d.panY + sy - d.y };
      } else if (d?.kind === "token") {
        if (Math.hypot(sx - d.sx, sy - d.sy) > (e.pointerType === "touch" ? 9 : 5)) d.moved = true;
        if (d.moved) clearTimeout(this.hold);
        [d.x, d.y, d.cell] = [sx, sy, this.landing(sx, sy, d.id)];
      } else if (d?.kind === "zone" && this.map) {
        if (Math.hypot(sx - d.sx, sy - d.sy) > (e.pointerType === "touch" ? 9 : 5)) d.moved = true;
        const z = this.zones.find((q) => q.id === d.id);
        if (!d.moved || !z || !this.canDrag(z)) return;
        const [x, y] = this.groundPoint(this.map, sx, sy);
        [d.dx, d.dy] = [Math.round(x - d.x), Math.round(y - d.y)];
      } else if (d?.kind === "cast" && this.map && this.tool.kind === "area") {
        d.to = this.areaPoint(sx, sy, this.tool.area);
      } else if (d?.kind === "ruler" && this.ruler) {
        this.ruler.to = this.endAt(sx, sy) ?? this.ruler.to;
      } else if (d?.kind === "stroke" && this.map) {
        const cell = this.cellAt(sx, sy, d.heights);
        const shape = ("shape" in this.tool && this.tool.shape) || "pincel";
        if (cell >= 0 && shape !== "pincel") {
          if (shape !== "balde") d.cells = new Set(boxCells(this.map, d.from, cell, shape === "moldura"));
          d.last = cell;
        } else if (cell >= 0) {
          // Liga os pontos: arrastar rápido não deixa buraco.
          const [ax, ay, bx, by] = [d.last % this.map.w, Math.floor(d.last / this.map.w), cell % this.map.w, Math.floor(cell / this.map.w)];
          const steps = Math.max(Math.abs(ax - bx), Math.abs(ay - by), 1);
          for (let i = 0; i <= steps; i++) for (const k of this.brushCells(Math.round(mix(ay, by, i / steps)) * this.map.w + Math.round(mix(ax, bx, i / steps)))) d.cells.add(k);
          d.last = cell;
        }
        this.hover = cell;
      } else {
        const cell = this.tool.kind === "mover" && !this.aim ? this.footAt(sx, sy) : this.cellAt(sx, sy);
        const live = this.aim?.live === true;
        if (this.ruler?.loose) {
          this.ruler.to = this.endAt(sx, sy) ?? this.ruler.to;
          this.redraw();
        }
        const zone = !live && !this.pointing && (this.tool.kind === "mover" || this.tool.kind === "area") ? this.zoneAt(sx, sy) : null;
        const token = this.tool.kind === "mover" && !zone ? (this.tokenAt(sx, sy, live)?.id ?? null) : null;
        const point = live ? this.areaPoint(sx, sy) : this.tool.kind === "area" && !zone && cell >= 0 ? this.areaPoint(sx, sy, this.tool.area) : null;
        const was = live ? this.aimPoint : this.zonePoint;
        if (this.tool.kind === "mover" || this.tool.kind === "area") c.style.cursor = zone ? (this.canDrag(zone) ? "move" : "pointer") : this.tool.kind === "area" ? "crosshair" : c.style.cursor;
        if (cell === this.hover && token === this.hoverToken && point?.x === was?.x && point?.y === was?.y) return;
        this.hover = cell;
        this.hoverToken = token;
        if (live) this.aimPoint = point;
        else this.zonePoint = point;
        if (zone) return this.redraw();
        if (live || this.pointing) c.style.cursor = "crosshair";
        else if (this.tool.kind === "mover") c.style.cursor = token || (this.stroll?.go && this.stopAt(cell)) ? "pointer" : "grab";
      }
      this.redraw();
    }, opt);
    const up = (e: PointerEvent) => {
      fingers.delete(e.pointerId);
      if (fingers.size < 2) pinch = null;
      const d = this.drag;
      this.drag = null;
      clearTimeout(this.hold);
      if (d?.kind === "pan" && d.tap) {
        if (!d.moved) d.tap();
      } else if (d?.kind === "pan" && d.point) {
        const cell = d.moved ? -1 : this.cellAt(...at(e));
        if (cell >= 0 && this.map) this.on.signal(cell % this.map.w, Math.floor(cell / this.map.w));
      } else if (d?.kind === "pan" && d.aim) {
        if (!d.moved) this.shoot(...at(e), d.pointer);
      } else if (d?.kind === "pan" && !d.moved && this.tool.kind === "mover") {
        if (e.button !== 0 || !this.walkTo(this.footAt(...at(e)), d.pointer)) this.on.select([]);
      }
      if (d?.kind === "stroke") this.on.stroke([...d.cells]);
      // Soltou onde apertou: foi um clique, e a outra ponta vem no próximo.
      if (d?.kind === "ruler" && this.ruler && this.ruler.from.cell === this.ruler.to.cell) this.ruler.loose = true;
      if (d?.kind === "zone") {
        const z = this.zones.find((q) => q.id === d.id);
        if (!d.moved) this.on.zone(d.id);
        else if (z && this.map && (d.dx || d.dy)) {
          this.zonesSent.set(z.id, { dx: d.dx, dy: d.dy });
          const to = { ...z, ...shifted(this.map, z, d.dx, d.dy) };
          const at = isCentered(to) ? to : (to.from ?? to);
          this.on.zoneMove(z.id, at.x, at.y);
        }
      }
      if (d?.kind === "cast" && this.map && this.tool.kind === "area") {
        const from = this.castFrom(d);
        if (from && d.to) this.on.zonePlace(d.to.x, d.to.y, from);
      }
      if (d?.kind === "token" && !d.moved) d.tap?.();
      if (d?.kind === "token" && d.moved && this.map) {
        const t = this.tokens.find((q) => q.id === d.id);
        const [x, y] = [d.cell % this.map.w, Math.floor(d.cell / this.map.w)];
        if (t && d.cell >= 0 && (x !== t.x || y !== t.y)) {
          this.flush();
          this.pending.set(t.id, { x, y });
          this.send(t.id, d.cell, this.routeBy(this.map, t, d.cell) ?? undefined);
        }
      }
      this.redraw();
    };
    c.addEventListener("pointerup", up, opt);
    c.addEventListener("pointercancel", (e) => (fingers.delete(e.pointerId), (pinch = null), letGo()), opt);
    c.addEventListener("pointerleave", () => {
      if (this.drag) return;
      this.hover = -1;
      this.hoverToken = null;
      this.zonePoint = null;
      this.redraw();
    }, opt);
    const key = (down: boolean) => (e: KeyboardEvent) => {
      if (e.code === "Space" && !(e.target instanceof HTMLElement && e.target.closest("input,textarea,select,button,[contenteditable]"))) {
        this.space = down;
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", key(true), opt);
    window.addEventListener("keyup", key(false), opt);
  }

  /* ---------- andar ---------- */

  /** Os caminhos de uma peça, guardados até o mapa ou alguma peça mudar. */
  private pathsOf(map: MapView, t: TokenView, at: { x: number; y: number } = t): Paths {
    const key = `${t.id}|${at.x}|${at.y}`;
    if (this.walks?.map !== map || this.walks.tokens !== this.tokens || this.walks.paths.size > 30) this.walks = { map, tokens: this.tokens, paths: new Map() };
    const known = this.walks.paths.get(key) ?? pathsFrom({ ...this.field(map), revealed: map.revealed }, { ...t, x: at.x, y: at.y }, this.tokens);
    this.walks.paths.set(key, known);
    return known;
  }
  /** Por onde a peça que está na mão iria a pé. `null` = parede no caminho, ou é mobília. */
  private routeBy(map: MapView, t: TokenView, cell: number): number[] | null {
    return isProp(t.look) ? null : routeTo(this.pathsOf(map, t), cell);
  }
  /** O chão pintado agora. Some enquanto a peça anda, enquanto alguém mira e com outra ferramenta na mão. */
  private reach(): (Reach & { t: TokenView }) | null {
    const { map, stroll } = this;
    const t = stroll && this.tokens.find((q) => q.id === stroll.id);
    if (!map || !t || this.aim || this.pointing || this.tool.kind !== "mover" || this.pending.has(t.id) || this.hops.has(t.id) || this.dragging) return null;
    const paths = this.pathsOf(map, t);
    const left = Math.max(0, stroll.left);
    if (this.reached?.paths !== paths || this.reached.left !== left) {
      const stops = stopsWithin(paths, left);
      const own = Array.from({ length: t.size ** 2 }, (_, i) => (t.y + Math.floor(i / t.size)) * map.w + t.x + (i % t.size));
      this.reached = { paths, left, stops, edges: this.outline(map, new Set([...own, ...stops.keys()])) };
    }
    return { ...this.reached, t };
  }
  private stopAt = (cell: number): boolean => this.reach()?.stops.has(cell) ?? false;

  /** Clique no chão pintado. Devolve se era com a peça: fora dele, quem clicou quis largar a seleção. */
  private walkTo(cell: number, pointer: string): boolean {
    const { map, stroll } = this;
    const reach = this.reach();
    const goal = reach?.stops.get(cell);
    const shown = this.goal;
    this.goal = goal ?? -1;
    if (!map || !stroll || !reach || goal === undefined) return false;
    this.redraw();
    if (!stroll.go || (pointer === "touch" && shown !== goal)) return true;
    this.goal = -1;
    const route = routeTo(reach.paths, goal)!;
    if (!this.calm) this.hops.set(reach.t.id, this.along(map, reach.t, route, performance.now()));
    this.pending.set(reach.t.id, { x: goal % map.w, y: Math.floor(goal / map.w) });
    this.send(reach.t.id, goal, route);
    return true;
  }

  /**
   * Um passo pelo teclado, no sentido da folha como ela está na tela. Vai mais
   * longe que o deslocamento, com a etiqueta em vermelho; parede ele respeita.
   */
  step(id: string, right: number, down: number): boolean {
    const { map } = this;
    const t = this.tokens.find((q) => q.id === id);
    if (!map || !t || this.drag) return false;
    if (this.steps && this.steps.id !== id) this.flush();
    let [dx, dy] = [right, down];
    for (let i = ((Math.round((this.camMove?.to ?? this.cam).turn) % 4) + 4) % 4; i > 0; i--) [dx, dy] = [dy, -dx];
    const at = this.pending.get(id) ?? { x: t.x, y: t.y };
    const [x, y] = [at.x + dx, at.y + dy];
    if (x < 0 || y < 0 || x + t.size > map.w || y + t.size > map.h) return false;
    const to = y * map.w + x;
    if (!isProp(t.look) && this.pathsOf(map, t, at).steps[to] !== 1) return false;
    const steps = (this.steps ??= { id, from: at.y * map.w + at.x, cells: [] });
    // Voltar para o quadrado de onde acabou de sair desfaz o passo, em vez de cobrar outro.
    if (to === (steps.cells.at(-2) ?? steps.from) && steps.cells.length) steps.cells.pop();
    else steps.cells.push(to);
    this.goal = -1;
    this.pending.set(id, { x, y });
    if (!this.calm) this.hops.set(id, { ...at, at: performance.now(), ms: 130 });
    clearTimeout(this.stepTimer);
    this.stepTimer = window.setTimeout(() => this.flush(), STEPS_MS);
    if (steps.cells.length >= LONGEST) this.flush();
    this.redraw();
    return true;
  }
  /** Manda já os passos do teclado que estavam juntando. */
  flush(): void {
    clearTimeout(this.stepTimer);
    const { steps } = this;
    this.steps = null;
    if (!steps) return;
    const to = steps.cells.at(-1);
    if (to !== undefined) this.send(steps.id, to, steps.cells);
    else if (!this.flying.has(steps.id)) this.pending.delete(steps.id);
    this.redraw();
  }
  private send(id: string, to: number, via?: number[]): void {
    const { map } = this;
    if (!map) return;
    const kept = via && via.length <= LONGEST ? via : undefined;
    const sent = { cell: to, meters: (kept?.length ?? 0) * METERS_PER_TILE };
    this.flying.set(id, [...(this.flying.get(id) ?? []), sent]);
    // Foi e voltou antes de a resposta chegar: a mesa não muda, e sem isto a peça ficaria "a caminho" para sempre.
    this.later(4000, () => this.flying.get(id)?.includes(sent) && (this.drop(id), this.redraw()));
    this.on.move(id, to % map.w, Math.floor(to / map.w), kept);
  }

  private held(cell: number): void {
    const { map, drag } = this;
    if (!map || !drag) return;
    // Já apontou: soltar aqui não limpa a seleção.
    if (drag.kind === "pan") drag.moved = true;
    this.on.signal(cell % map.w, Math.floor(cell / map.w));
  }

  private basis(): Basis {
    return basisOf(this.cam, this.map ?? BARE, this.width, this.height);
  }
  private cellAt(sx: number, sy: number, heights = this.map?.height): number {
    const map = this.map;
    if (!map || !heights) return -1;
    return pick(this.basis(), map, (c) => (map.terrain[c] === "." || map.terrain[c] === FOG ? 0 : Number(heights[c])), sx, sy, 6);
  }
  /** Onde se pisa ali. Escada é alta: quem aponta os degraus quer o quadrado dela, e não a parede de trás. */
  private footAt(sx: number, sy: number): number {
    const t = this.map && this.tokenAt(sx, sy, true);
    return t?.kind === "objeto" && isStair(t.look) ? t.y * this.map!.w + t.x : this.cellAt(sx, sy);
  }
  private endAt(sx: number, sy: number): End | null {
    const id = this.tokenAt(sx, sy, false)?.id;
    const cell = this.cellAt(sx, sy);
    return cell < 0 ? null : { cell, ...(id ? { id } : {}) };
  }
  private tokenAt(sx: number, sy: number, props = this.gm): TokenView | null {
    for (let i = this.rects.length - 1; i >= 0; i--) {
      const { id, rect: r, prop } = this.rects[i]!;
      if (prop && !props) continue;
      if (sx > r.x + r.w * 0.12 && sx < r.x + r.w * 0.88 && sy > r.y + r.h * 0.05 && sy < r.y + r.h) return this.tokens.find((t) => t.id === id) ?? null;
    }
    return null;
  }
  /** Quadrado em que a peça solta aqui fica. A grande fica centrada no ponteiro, como ela aparece na mão. */
  private landing(sx: number, sy: number, id: string): number {
    const { map } = this;
    const held = this.tokens.find((t) => t.id === id);
    const cell = held?.kind === "objeto" ? this.cellAt(sx, sy) : this.footAt(sx, sy);
    const size = held?.size ?? 1;
    if (!map || cell < 0 || size === 1) return cell;
    const [x, y] = unproject(this.basis(), sx, sy, this.groundAt(map, cell));
    return clamp(Math.round(y - size / 2), 0, map.h - size) * map.w + clamp(Math.round(x - size / 2), 0, map.w - size);
  }
  /** Peça que o dedo quase acertou. */
  private nearest(sx: number, sy: number, props = this.gm): TokenView | null {
    let [best, near] = [null as string | null, FINGER];
    for (const { id, rect: r, prop } of this.rects) {
      if (prop && !props) continue;
      const far = Math.hypot(Math.max(r.x - sx, 0, sx - r.x - r.w), Math.max(r.y - sy, 0, sy - r.y - r.h));
      if (far < near) [best, near] = [id, far];
    }
    return this.tokens.find((t) => t.id === best) ?? null;
  }
  /** A área cuja etiqueta está debaixo do ponteiro, se esta pessoa pode mexer nela. */
  private zoneAt(sx: number, sy: number, finger = false): ZoneView | null {
    const pad = finger ? 10 : 2;
    const tag = this.zoneTags.findLast(({ rect: r, held }) => held && sx > r.x - pad && sx < r.x + r.w + pad && sy > r.y - pad && sy < r.y + r.h + pad);
    return this.zones.find((z) => z.id === tag?.id) ?? null;
  }
  private canDrag = (z: ZoneView): boolean => !z.on && (this.gm || z.mine === true);
  /** De onde o cone e a linha saem: da borda da criatura, ou do começo do quadrado em que se apertou. */
  private castFrom(d: Extract<Drag, { kind: "cast" }>): Body | null {
    const { from, to } = d;
    if (!to || from.size) return to && Math.hypot(to.x - from.x - from.size / 2, to.y - from.y - from.size / 2) > from.size / 2 ? from : null;
    const [mx, my] = [from.x + 0.5, from.y + 0.5];
    const [dx, dy] = [to.x - mx, to.y - my];
    const far = Math.max(Math.abs(dx), Math.abs(dy));
    // O quadrado apertado entra inteiro: a linha começa na beira de trás dele.
    return far < 0.5 ? null : { x: Number((mx - (dx / far) * 0.5).toFixed(3)), y: Number((my - (dy / far) * 0.5).toFixed(3)), size: 0 };
  }
  private roomAt(cell: number) {
    const hits = this.map?.rooms.filter((r) => r.cells.includes(cell)) ?? [];
    return hits.sort((a, b) => a.cells.length - b.cells.length)[0];
  }
  /** Onde cada um do bando vai ficar, pela mesma conta que o servidor faz. */
  private squad: { map: MapView; tokens: TokenView[]; key: string; cells: number[] } | null = null;
  private squadAt(cell: number, size: number, count: number): number[] {
    const map = this.map!;
    const was = this.squad;
    const key = `${cell}|${size}|${count}`;
    if (was?.map === map && was.tokens === this.tokens && was.key === key) return was.cells;
    const spots = spotsFor(map, this.tokens, cell % map.w, Math.floor(cell / map.w), size, count);
    const cells = spots.flatMap((s) => Array.from({ length: size * size }, (_, i) => (s.y + Math.floor(i / size)) * map.w + s.x + (i % size)));
    this.squad = { map, tokens: this.tokens, key, cells };
    return cells;
  }
  /** O balde de debaixo do ponteiro: muda só quando ele troca de quadrado ou o mapa muda. */
  private poured: { map: MapView; tokens: TokenView[]; cell: number; room: boolean; cells: number[] } | null = null;
  private brushCells(cell: number): number[] {
    const map = this.map!;
    if ("shape" in this.tool && this.tool.shape) {
      if (this.tool.shape !== "balde") return [cell];
      // Terreno e altura enchem a mancha; o resto pensa em sala.
      const room = this.tool.kind !== "terreno" && this.tool.kind !== "altura";
      const was = this.poured;
      if (was?.map === map && was.tokens === this.tokens && was.cell === cell && was.room === room) return was.cells;
      const doors = () => new Set(this.tokens.flatMap((t) => (isDoor(t.look) && t.kind === "objeto" ? [t.y * map.w + t.x] : [])));
      const cells = room ? enclosed(map, cell, doors()) : sameGround(map, cell);
      this.poured = { map, tokens: this.tokens, cell, room, cells };
      return cells;
    }
    const n = "brush" in this.tool ? this.tool.brush : 1;
    const [cx, cy] = [cell % map.w, Math.floor(cell / map.w)];
    const from = -Math.floor((n - 1) / 2);
    const out: number[] = [];
    for (let dy = from; dy < from + n; dy++) for (let dx = from; dx < from + n; dx++) if (cx + dx >= 0 && cy + dy >= 0 && cx + dx < map.w && cy + dy < map.h) out.push((cy + dy) * map.w + cx + dx);
    return out;
  }

  /* ---------- pintura ---------- */

  redraw(): void {
    if (!this.raf) this.raf = requestAnimationFrame(() => ((this.raf = 0), this.paint(performance.now())));
  }
  private resize(): void {
    const r = this.canvas.getBoundingClientRect();
    // Saindo da tela o canvas encolhe a zero antes de ser desmontado.
    if (!r.width || !r.height) return;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    [this.width, this.height] = [r.width, r.height];
    this.canvas.width = Math.round(r.width * this.dpr);
    this.canvas.height = Math.round(r.height * this.dpr);
    if (this.auto) this.fit(false);
    this.paint(performance.now());
  }

  private paint(now: number): void {
    const { ctx, dpr } = this;
    let busy = false;
    if (this.camMove) {
      const { from, to, at, ms } = this.camMove;
      const t = ease(clamp((now - at) / ms));
      this.cam = { tilt: mix(from.tilt, to.tilt, t), turn: mix(from.turn, to.turn, t), zoom: mix(from.zoom, to.zoom, t), panX: mix(from.panX, to.panX, t), panY: mix(from.panY, to.panY, t) };
      if (now - at >= ms) this.camMove = null;
      else busy = true;
    }
    const b = this.basis();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.rects = [];
    this.tags = [];
    this.zoneTags = [];
    const map = this.map;
    if (!map) {
      this.animIndex = null;
      this.paintBackdrop(b, null);
    } else {
      const key = `${map.id}|${map.w}|${map.h}|${b.sin.toFixed(3)}|${b.cos.toFixed(3)}`;
      if (key !== this.orderKey) {
        this.order = paintOrder(b, map);
        this.orderKey = key;
        this.rank = [];
        this.order.forEach((c, i) => (this.rank[c] = i));
      }
      if (this.animIndex?.map !== map || this.animIndex.orderKey !== this.orderKey) {
        this.animIndex = { map, orderKey: this.orderKey, cells: this.order.filter((c) => isAnimatedTerrain(map.terrain[c]!)) };
      }
      for (const [c, at] of this.reveals) if (now - at > 760) this.reveals.delete(c);
      for (const [id, h] of this.hops) if (now - h.at > h.ms) this.hops.delete(id);
      for (const [id, at] of this.pops) if (now - at > 520) this.pops.delete(id);
      for (const [id, s] of this.swings) if (now - s.at > s.ms) this.swings.delete(id);
      for (const [id, h] of this.hurts) if (now - h.at > HURT_MS) this.hurts.delete(id);
      for (const [id, f] of this.falls) if (now - f.at > FALL_MS) this.falls.delete(id);
      for (const [id, at] of this.stamps) if (now - at > 260) this.stamps.delete(id);
      for (const [id, at] of this.impacts) if (now > at) this.impacts.delete(id);
      this.floats = this.floats.filter((f) => now - f.at <= FLOAT_MS);
      this.signals = this.signals.filter((s) => now - s.at <= SIGNAL_MS);
      busy ||= this.reveals.size + this.hops.size + this.pops.size > 0;
      busy ||= !this.calm && (this.swings.size + this.hurts.size + this.falls.size + this.stamps.size + this.floats.length + this.signals.length > 0 || (this.turnToken !== null && now - this.turnAt < RING_MS));

      const zones = this.placeZones(map);
      const standing = this.placeTokens(b, map, now);
      const all = this.order.flatMap((c) => standing.get(c) ?? []);
      const marks = this.markedCells(map);
      const scene = this.aimScene(map);
      this.rings = scene?.rings ?? null;
      const reach = this.reach();
      const steps = [...(reach?.stops.keys() ?? [])].filter((c) => !this.isCovered(b, map, c)).map((c) => [c, "passo"] as [number, string]);
      const onGround = new Map([...steps, ...(scene?.cells ?? []), ...this.blastCells(now)]);
      for (const s of all) this.posePlaced(b, map, s, now);
      const facing = DIRS.map(([dx, dy]) => depth(b, dx, dy) > 0.02);
      const behind = DIRS.map(([dx, dy]) => depth(b, dx, dy) < -0.02);
      const flat = this.cam.tilt < 0.25;
      // Repintar a frente de uma peça repinta também o que está marcado ali.
      const cell = (c: number) => this.paintCell(b, map, c, now, facing, behind, marks.get(c) ?? onGround.get(c));
      const dragging = this.drag?.kind === "token" || this.tool.kind === "peca" || this.tool.kind === "area";
      const still = !this.camMove && this.drag?.kind !== "pan" && !this.reveals.size && this.tool.kind !== "altura" && (!marks.size || dragging);
      if (still) {
        this.paintGround(b, map, zones, () => this.order.forEach((c) => this.paintCell(b, map, c, now, facing, behind, undefined, false)));
        if (this.animIndex.cells.length) this.paintAnimated(b, map, now, facing, behind, flat);
        for (const [c, color] of [...onGround, ...marks]) if (c < map.terrain.length) this.paintMark(b, c % map.w, Math.floor(c / map.w), this.groundAt(map, c), color);
        if (reach) this.paintReach(b, map, reach);
        for (const s of all) {
          this.paintToken(b, s, now);
          if (!flat) this.paintInFront(b, map, s, cell);
        }
      } else {
        this.paintBackdrop(b, map);
        for (const c of this.order) {
          cell(c);
          if (!flat) for (const s of standing.get(c) ?? []) this.paintToken(b, s, now);
        }
        if (flat) for (const s of all) this.paintToken(b, s, now);
      }
      for (const s of all) if (!s.prop && this.isBuried(b, map, s)) this.paintToken(b, s, now, 0.38);
      if (scene) for (const e of scene.edges) this.paintOutline(b, e.line, e.far);
      this.paintSwings(b, all, now);
      this.paintDrag(b, map);
      if (reach && !still) this.paintReach(b, map, reach);
      for (const q of zones.list) this.paintZoneTag(b, map, q);
      for (const s of all) this.paintTag(s, now);
      this.paintSteps(b, map, reach, all);
      if (scene) this.paintAim(b, map, scene, all);
      const scale = clamp(b.size / 62, 0.62, 1.1);
      const spots: [number, number][] = [];
      for (const f of this.floats) {
        const s = all.find((q) => q.t.id === f.id);
        if (!s || now < f.at) continue;
        const above = this.floats.filter((q) => q.id === f.id && q.at > f.at).length;
        let x = s.rect.x + s.rect.w / 2;
        const y = s.rect.y + 6 - above * 36 * scale;
        while (spots.some(([px, py]) => Math.abs(px - x) < 60 * scale && Math.abs(py - y) < 40 * scale)) x += 64 * scale;
        spots.push([x, y]);
        paintFloat(ctx, f, now, x, y, scale, this.calm);
      }
      if (this.tool.kind === "nevoa" || this.tool.kind === "luz" || this.tool.kind === "laco") this.paintRoomNames(b, map);
      this.paintRuler(b, map);
      this.paintSpan(b, map);
      this.paintSignals(b, now);
    }
    this.on.frame();
    if (busy) this.redraw();
  }

  private paintBackdrop(b: Basis, map: MapView | null): void {
    this.ctx.fillStyle = C.desk;
    this.ctx.fillRect(0, 0, this.width, this.height);
    this.paintDesk(b);
    this.paintMat(b);
    if (map) this.paintSheet(b, map);
  }

  /** Com a câmera parada, o terreno é uma imagem só; mexer uma peça não redesenha o mundo. */
  private paintGround(b: Basis, map: MapView, zones: Zoned, cells: () => void): void {
    const { ctx, dpr } = this;
    const key = [this.canvas.width, this.canvas.height, this.gm, b.ox, b.oy, b.ux, b.uy, b.vx, b.vy, zones.key].join("|");
    if (this.ground?.key !== key || this.ground.map !== map || this.ground.shade !== this.shade) {
      const canvas = this.ground?.canvas ?? document.createElement("canvas");
      canvas.width = this.canvas.width;
      canvas.height = this.canvas.height;
      this.ctx = canvas.getContext("2d")!;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.paintBackdrop(b, map);
      cells();
      this.ctx = ctx;
      this.ground = { canvas, key, map, shade: this.shade };
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.ground.canvas, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /**
   * Atualiza só os quadrados vivos por cima do chão em cache, preservando o
   * recorte 3D de paredes e degraus que estejam na frente deles.
   */
  private paintAnimated(b: Basis, map: MapView, now: number, facing: boolean[], behind: boolean[], flat: boolean): void {
    const { ctx } = this;
    const cells = this.animIndex?.cells ?? [];
    const far = b.size * 1.6;
    const paint = (c: number) => this.paintCell(b, map, c, now, facing, behind, undefined, true);
    for (const c of cells) {
      const [x, y] = [c % map.w, Math.floor(c / map.w)];
      const [sx, sy] = project(b, x + 0.5, y + 0.5);
      if (sx < -far || sy < -far || sx > this.width + far || sy > this.height + far + b.up * 2) continue;
      if (flat) {
        paint(c);
        continue;
      }
      const h = this.groundAt(map, c);
      let minH = h;
      for (let i = 0; i < 4; i++) {
        if (!facing[i]) continue;
        const [nx, ny] = [x + DIRS[i]![0], y + DIRS[i]![1]];
        const low = nx < 0 || ny < 0 || nx >= map.w || ny >= map.h ? 0 : this.groundAt(map, ny * map.w + nx);
        if (low < minH) minH = low;
      }
      let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
      for (const z of minH < h ? [h, minH] : [h])
        for (const [cx, cy] of [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]] as const) {
          const [px, py] = project(b, cx, cy, z);
          if (px < x0) x0 = px;
          if (py < y0) y0 = py;
          if (px > x1) x1 = px;
          if (py > y1) y1 = py;
        }
      const pad = 4;
      const box = { x: x0 - pad, y: y0 - pad, w: x1 - x0 + pad * 2, h: y1 - y0 + pad * 2 };
      const front: number[] = [];
      for (let ny = Math.max(0, y - 5); ny <= Math.min(map.h - 1, y + 5); ny++)
        for (let nx = Math.max(0, x - 5); nx <= Math.min(map.w - 1, x + 5); nx++) {
          const n = ny * map.w + nx;
          if (this.rank[n]! <= this.rank[c]!) continue;
          // Quem também se mexe é repintado logo depois, na própria vez. Sem isto, mar aberto custa cinco vezes mais.
          if (isAnimatedTerrain(map.terrain[n]!)) continue;
          const nh = this.groundAt(map, n);
          if (nh <= minH && (Math.abs(nx - x) > 1 || Math.abs(ny - y) > 1)) continue;
          const [px, py] = project(b, nx + 0.5, ny + 0.5, nh);
          if (px + b.size * 0.85 < box.x || px - b.size * 0.85 > box.x + box.w || py - b.size * 0.7 > box.y + box.h || py + b.size * 0.7 + nh * LEVEL * b.up < box.y) continue;
          front.push(n);
        }
      paint(c);
      if (front.length) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(box.x, box.y, box.w, box.h);
        ctx.clip();
        front.sort((p, q) => this.rank[p]! - this.rank[q]!).forEach(paint);
        ctx.restore();
      }
    }
  }

  /** Repinta, só dentro da silhueta da peça, o relevo que fica entre ela e quem olha. */
  private paintInFront(b: Basis, map: MapView, s: Placed, cell: (c: number) => void): void {
    const reach = 5 + s.t.size;
    const pad = b.size * 0.3;
    const [cx, cy] = [Math.floor(s.x), Math.floor(s.y)];
    const front: number[] = [];
    let covered = false;
    for (let y = Math.max(0, cy - reach); y <= Math.min(map.h - 1, cy + reach); y++)
      for (let x = Math.max(0, cx - reach); x <= Math.min(map.w - 1, cx + reach); x++) {
        const c = y * map.w + x;
        if (this.rank[c]! <= this.rank[s.anchor]!) continue;
        const h = this.groundAt(map, c);
        const [px, py] = project(b, x + 0.5, y + 0.5, h);
        // Só o que encosta na silhueta: ao lado ou abaixo dela não muda nada.
        if (Math.abs(px - s.box.x - s.box.w / 2) > s.box.w / 2 + pad + b.size * 0.75 || py - b.size * 0.5 > s.box.y + s.box.h + pad) continue;
        front.push(c);
        covered ||= h > s.z;
      }
    if (!covered) return;
    const { ctx } = this;
    ctx.save();
    ctx.beginPath();
    ctx.rect(s.box.x - pad, s.box.y - pad, s.box.w + pad * 2, s.box.h + pad * 2);
    ctx.clip();
    front.sort((p, q) => this.rank[p]! - this.rank[q]!).forEach(cell);
    ctx.restore();
  }

  private quad(b: Basis, x0: number, y0: number, x1: number, y1: number, z = 0): void {
    const { ctx } = this;
    ctx.beginPath();
    ctx.moveTo(...project(b, x0, y0, z));
    ctx.lineTo(...project(b, x1, y0, z));
    ctx.lineTo(...project(b, x1, y1, z));
    ctx.lineTo(...project(b, x0, y1, z));
    ctx.closePath();
  }

  /** A escrivaninha: veios e emendas de tábua, no mesmo plano do mapa. */
  private paintDesk(b: Basis): void {
    const { ctx } = this;
    const map = this.map ?? BARE;
    const reach = 44;
    const [x0, x1] = [-reach, map.w + reach];
    ctx.lineCap = "round";
    for (let i = 0, y = -reach; y < map.h + reach; i++, y += 0.62) {
      const h = hash("veio", i);
      const seam = i % 9 === 0;
      ctx.strokeStyle = seam ? C.deskDark : h % 3 ? C.deskDark : C.deskLight;
      ctx.globalAlpha = seam ? 0.75 : 0.16 + (h % 100) / 420;
      ctx.lineWidth = Math.max(0.7, (b.size / 64) * (seam ? 2.6 : 0.9 + (h % 5) * 0.42));
      ctx.beginPath();
      // Cada veio começa e acaba num lugar, como risco de lápis; a emenda atravessa a mesa.
      const from = seam ? x0 : x0 + (h % 37);
      const to = seam ? x1 : x1 - ((h >> 6) % 41);
      for (let x = from; x <= to; x += 4) {
        const sway = seam ? 0 : Math.sin(x * 0.13 + (h % 60)) * 0.2 + Math.sin(x * 0.041 + i) * 0.16;
        const [px, py] = project(b, x, y + sway);
        if (x === from) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /** Retângulo de cantos redondos deitado no plano. */
  private plate(b: Basis, x0: number, y0: number, x1: number, y1: number, r: number): void {
    const { ctx } = this;
    const to = (x: number, y: number) => ctx.lineTo(...project(b, x, y));
    const round = (cx: number, cy: number, x: number, y: number) => ctx.quadraticCurveTo(...project(b, cx, cy), ...project(b, x, y));
    ctx.beginPath();
    ctx.moveTo(...project(b, x0 + r, y0));
    to(x1 - r, y0);
    round(x1, y0, x1, y0 + r);
    to(x1, y1 - r);
    round(x1, y1, x1 - r, y1);
    to(x0 + r, y1);
    round(x0, y1, x0, y1 - r);
    to(x0, y0 + r);
    round(x0, y0, x0 + r, y0);
    ctx.closePath();
  }

  /** Letra impressa no tapete: deita junto com ele. */
  private printed(b: Basis, text: string, x: number, y: number, size: number, align: CanvasTextAlign = "center"): void {
    const { ctx } = this;
    const [px, py] = project(b, x, y);
    ctx.save();
    ctx.transform(b.ux / 64, b.uy / 64, b.vx / 64, b.vy / 64, px, py);
    ctx.font = `400 ${size * 64}px "Londrina Solid", sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  /** Tapete de corte: borracha verde, régua fina a cada quadrado, forte a cada cinco, números na beira. */
  private paintMat(b: Basis): void {
    const { ctx } = this;
    const map = this.map ?? BARE;
    const m = MAT_EDGE;
    const [x1, y1] = [map.w + m, map.h + m];
    const thick = Math.max(2, b.size * 0.09);
    for (const [dy, color] of [[thick * 2.6, "rgb(45 22 10 / 0.5)"], [thick, C.matDark], [0, C.mat]] as const) {
      ctx.save();
      ctx.translate(0, dy);
      ctx.fillStyle = color;
      this.plate(b, -m, -m, x1, y1, 1.1);
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    this.plate(b, -m, -m, x1, y1, 1.1);
    ctx.clip();
    ctx.strokeStyle = C.matLine;
    const [gx, gy] = [Math.floor(m) - 1, Math.floor(m) - 1];
    for (const major of [false, true]) {
      ctx.globalAlpha = major ? 0.42 : 0.16;
      ctx.lineWidth = major ? 1.5 : 1;
      ctx.beginPath();
      for (let i = -gx; i <= map.w + gx; i++) {
        if ((i % 5 === 0) !== major) continue;
        ctx.moveTo(...project(b, i, -gy));
        ctx.lineTo(...project(b, i, map.h + gy));
      }
      for (let i = -gy; i <= map.h + gy; i++) {
        if ((i % 5 === 0) !== major) continue;
        ctx.moveTo(...project(b, -gx, i));
        ctx.lineTo(...project(b, map.w + gx, i));
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = Math.max(1.2, b.size / 34);
    this.quad(b, -gx, -gy, map.w + gx, map.h + gy);
    ctx.stroke();
    ctx.fillStyle = C.matLine;
    const [ex, ey] = [gx + (m - gx) / 2, gy + (m - gy) / 2];
    for (let i = 0; i <= map.w; i += 5) this.printed(b, String(i), i, map.h + ey, 0.72);
    for (let i = 0; i < map.h; i += 5) this.printed(b, String(i), -ex, i, 0.72);
    this.printed(b, "I'm the Master", map.w + gx, -ey, 0.78, "right");
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  private paintSheet(b: Basis, map: MapView): void {
    const { ctx } = this;
    ctx.save();
    ctx.translate(0, 7);
    ctx.fillStyle = "rgb(4 40 36 / 0.5)";
    this.quad(b, -0.62, -0.62, map.w + 0.62, map.h + 0.62);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = C.paper;
    this.quad(b, -0.6, -0.6, map.w + 0.6, map.h + 0.6);
    ctx.fill();
    ctx.strokeStyle = C.grid;
    ctx.lineWidth = Math.max(0.6, b.size / 64);
    ctx.beginPath();
    for (let x = 0; x <= map.w; x++) {
      ctx.moveTo(...project(b, x, -0.6));
      ctx.lineTo(...project(b, x, map.h + 0.6));
    }
    for (let y = 0; y <= map.h; y++) {
      ctx.moveTo(...project(b, -0.6, y));
      ctx.lineTo(...project(b, map.w + 0.6, y));
    }
    ctx.stroke();
    // Fita adesiva nos cantos.
    for (const [x, y, dx, dy] of [[-0.6, -0.6, 1, 1], [map.w + 0.6, -0.6, -1, 1], [-0.6, map.h + 0.6, 1, -1], [map.w + 0.6, map.h + 0.6, -1, -1]] as const) {
      ctx.fillStyle = "rgb(255 225 74 / 0.72)";
      ctx.beginPath();
      ctx.moveTo(...project(b, x + dx * 1.25, y - dy * 0.35));
      ctx.lineTo(...project(b, x + dx * 1.7, y + dy * 0.1));
      ctx.lineTo(...project(b, x + dx * 0.1, y + dy * 1.7));
      ctx.lineTo(...project(b, x - dx * 0.35, y + dy * 1.25));
      ctx.closePath();
      ctx.fill();
    }
  }

  /** Quadrados destacados pela ferramenta: cor e força. */
  private markedCells(map: MapView): Map<number, string> {
    const out = new Map<number, string>();
    const { tool, drag } = this;
    const marker = "rgb(255 225 74 / 0.62)";
    if (tool.kind === "area") {
      // Cone e linha começam num quadrado; círculo e quadrado já aparecem inteiros debaixo do ponteiro.
      const from = drag?.kind === "cast" ? drag.from : null;
      if (!isCentered(tool.area) && (from ? !drag || (drag.kind === "cast" && !drag.to) : this.hover >= 0)) out.set(from ? Math.floor(from.y) * map.w + Math.floor(from.x) : this.hover, marker);
      return out;
    }
    if (tool.kind === "mover" || tool.kind === "peca") {
      const cell = drag?.kind === "token" && drag.moved ? drag.cell : tool.kind === "peca" ? this.hover : -1;
      if (tool.kind === "peca" && tool.count && cell >= 0) {
        for (const c of this.squadAt(cell, tool.size, tool.count)) out.set(c, marker);
        return out;
      }
      const size = tool.kind === "peca" ? tool.size : (this.tokens.find((t) => drag?.kind === "token" && t.id === drag.id)?.size ?? 1);
      if (cell >= 0) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if ((cell % map.w) + x < map.w) out.set(cell + y * map.w + x, marker);
      return out;
    }
    if (tool.kind === "nevoa" && tool.mode === "sala") {
      for (const r of map.rooms) for (const c of r.cells) if (map.revealed[c] !== "1") out.set(c, "rgb(27 47 143 / 0.1)");
      const room = this.roomAt(this.hover);
      if (room) for (const c of room.cells) out.set(c, marker);
      return out;
    }
    if (tool.kind === "luz" && tool.mode === "sala") {
      for (const c of this.roomAt(this.hover)?.cells ?? []) out.set(c, marker);
      return out;
    }
    if (tool.kind === "laco") for (const c of this.marks) out.set(c, marker);
    if (drag?.kind === "stroke") for (const c of drag.cells) out.set(c, marker);
    else if (this.hover >= 0) for (const c of this.brushCells(this.hover)) out.set(c, marker);
    return out;
  }

  private paintCell(b: Basis, map: MapView, c: number, now: number, facing: boolean[], behind: boolean[], mark: string | undefined, withAnim = true): void {
    const { ctx, dpr } = this;
    const x = c % map.w;
    const y = Math.floor(c / map.w);
    const kind = map.terrain[c]!;
    const [sx, sy] = project(b, x + 0.5, y + 0.5);
    const far = b.size * 1.6;
    if (sx < -far || sy < -far || sx > this.width + far || sy > this.height + far + b.up * 2) return;

    const start = this.reveals.get(c);
    const p = start === undefined ? 1 : clamp((now - start) / 760);
    if (kind === FOG || kind === "." || p <= 0) {
      if (kind === FOG && this.nearDrawn(map, x, y, now)) this.paintTexture(b, scribble(hash(c) % 3), x, y, 0);
      if (kind === ".") this.paintZones(b, map, c, 0);
      if (mark) this.paintMark(b, x, y, 0, mark);
      return;
    }
    const t = kind as Terrain;
    const rise = p < 1 ? springy((p - 0.3) / 0.7) : 1;
    const h = Number(map.height[c]) * rise;
    const heightOf = (dx: number, dy: number): number => {
      const [nx, ny] = [x + dx, y + dy];
      if (nx < 0 || ny < 0 || nx >= map.w || ny >= map.h) return 0;
      const n = ny * map.w + nx;
      if (map.terrain[n] === FOG || map.terrain[n] === "." || this.reveals.has(n)) return 0;
      return Number(map.height[n]);
    };

    const level = this.shade?.[c];
    const dark = level === "1" || level === "2" || level === "3" ? gloom(level, hash(c)) : null;
    const frame = withAnim && isAnimatedTerrain(t) ? (this.calm ? 0 : terrainFrame(t, x, y, this.tick)) : -1;
    ctx.save();
    if (p < 1) ctx.globalAlpha = clamp((p - 0.15) / 0.4);
    /** O mestre precisa ler o mapa: para ele o escuro é só um aviso. */
    const alpha = ctx.globalAlpha;
    const shadow = (paint: () => void) => {
      if (this.gm) ctx.globalAlpha = alpha * 0.5;
      paint();
      ctx.globalAlpha = alpha;
    };
    const sideFlow = frame >= 0 && isFlowingSide(t) ? animSideTexture(t, frame) : null;
    for (let i = 0; i < 4; i++) {
      if (!facing[i]) continue;
      const [dx, dy] = DIRS[i]!;
      const low = heightOf(dx, dy);
      if (h <= low + 0.01) continue;
      const [x0, y0, x1, y1] = EDGES[i]!;
      const from = project(b, x + x0, y + y0, h);
      const to = project(b, x + x1, y + y1, h);
      const [l, r] = from[0] <= to[0] ? [from, to] : [to, from];
      const tall = (h - low) * LEVEL;
      const tex = sideTexture(t, (l[1] < r[1] ? 1 : 0) as number);
      for (let done = 0; done < tall; done++) {
        const part = Math.min(1, tall - done);
        ctx.setTransform((dpr * (r[0] - l[0])) / TEX, (dpr * (r[1] - l[1])) / TEX, 0, (dpr * b.up) / TEX, dpr * l[0], dpr * (l[1] + done * b.up));
        ctx.drawImage(tex, 0, 0, TEX, part * TEX, -0.6, -0.6, TEX + 1.2, part * TEX + 1.2);
        if (sideFlow) ctx.drawImage(sideFlow, 0, 0, TEX, part * TEX, -0.6, -0.6, TEX + 1.2, part * TEX + 1.2);
        if (dark) shadow(() => ctx.drawImage(dark, 0, 0, TEX, part * TEX, -0.6, -0.6, TEX + 1.2, part * TEX + 1.2));
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const drop = tall * b.up;
      this.penLine(l[0], l[1] + drop, r[0], r[1] + drop, c * 7 + i, 0.55);
      const corner = i === 0 || i === 2 ? [heightOf(0, 1), heightOf(0, -1)] : [heightOf(1, 0), heightOf(-1, 0)];
      if (corner.some((n) => n !== h)) {
        this.penLine(l[0], l[1], l[0], l[1] + drop, c * 11 + i, 0.6);
        this.penLine(r[0], r[1], r[0], r[1] + drop, c * 13 + i, 0.6);
      }
    }
    this.paintTexture(b, topTexture(t, x, y), x, y, h);
    if (frame >= 0) this.paintTexture(b, animTexture(t, frame), x, y, h);
    if (dark) shadow(() => this.paintTexture(b, dark, x, y, h));
    if (this.gm && map.revealed[c] !== "1") this.paintTexture(b, vellum(), x, y, h);
    ctx.restore();

    for (let i = 0; i < 4; i++) {
      const [dx, dy] = DIRS[i]!;
      const n = x + dx < 0 || y + dy < 0 || x + dx >= map.w || y + dy >= map.h ? -1 : (y + dy) * map.w + x + dx;
      const other = n < 0 ? "." : map.terrain[n];
      const nh = heightOf(dx, dy);
      const step = h > nh + 0.01;
      const border = other !== t && nh === h && (behind[i] || other === "." || other === FOG);
      const [x0, y0, x1, y1] = EDGES[i]!;
      if (step || border || p < 0.6) this.penLine(...project(b, x + x0, y + y0, h), ...project(b, x + x1, y + y1, h), c * 5 + i, step ? 1 : 0.6, p < 1 ? clamp(p / 0.45) : 1);
    }
    if (p >= 1) this.paintZones(b, map, c, h);
    if (mark) this.paintMark(b, x, y, h, mark);
    if (this.tool.kind === "altura" && b.size > 26) {
      const [lx, ly] = project(b, x + 0.5, y + 0.5, h);
      this.label(String(map.height[c]), lx, ly, Math.min(17, b.size * 0.3), C.pen, "center");
    }
  }

  /* ---------- áreas que ficam ---------- */

  /** Onde cada área está agora: a que vai na mão, a que acabou de ser solta, a que anda com alguém. */
  private placeZones(map: MapView): Zoned {
    const { drag, tool } = this;
    const host = (id: string): Body | undefined => {
      const t = this.tokens.find((q) => q.id === id);
      const held = drag?.kind === "token" && drag.moved && drag.id === id && drag.cell >= 0;
      const at = held ? { x: drag.cell % map.w, y: Math.floor(drag.cell / map.w) } : (this.pending.get(id) ?? t);
      return t && at && { x: at.x, y: at.y, size: t.size };
    };
    const list = this.zones.map((z) => {
      const by = drag?.kind === "zone" && drag.id === z.id ? drag : this.zonesSent.get(z.id);
      return by ? { ...z, ...shifted(map, z, by.dx, by.dy) } : z;
    });
    if (tool.kind === "area") {
      const from = drag?.kind === "cast" ? this.castFrom(drag) : null;
      const at = drag?.kind === "cast" ? drag.to : isCentered(tool.area) && !drag ? this.zonePoint : null;
      if (at && (from || isCentered(tool.area))) list.push({ ...tool.area, ...at, ...(from ? { from } : {}), id: DRAFT, name: "", kind: tool.look });
    }
    const key = list.length ? JSON.stringify([this.zoneOn, [...this.doors], list.map((z) => [z.shape, z.size, z.x, z.y, z.from, z.kind, z.hidden, z.on && host(z.on)])]) : "";
    if (this.zoned?.key !== key || this.zoned.map !== map) {
      const cells = list.map((z) => ({ z, cells: new Set(zoneCells(this.field(map), z, z.on ? host(z.on) : undefined)) }));
      const at = new Map<number, number[]>();
      cells.forEach((q, i) => q.cells.forEach((c) => at.set(c, [...(at.get(c) ?? []), i])));
      this.zoned = { key, map, list: cells, at };
    } else this.zoned = { ...this.zoned, list: this.zoned.list.map((q, i) => ({ ...q, z: list[i]! })) };
    return this.zoned;
  }

  /** As áreas que cobrem este quadrado: o risco de lápis e, na beira, o contorno um pouco para dentro. */
  private paintZones(b: Basis, map: MapView, c: number, h: number): void {
    const here = this.zoned?.at.get(c);
    if (!here) return;
    const { ctx } = this;
    const [x, y] = [c % map.w, Math.floor(c / map.w)];
    for (const i of here) {
      const { z, cells } = this.zoned!.list[i]!;
      this.paintTexture(b, zoneTexture(z.kind), x, y, h);
      const inside = (dx: number, dy: number) => x + dx >= 0 && x + dx < map.w && cells.has((y + dy) * map.w + x + dx);
      const strong = z.id === this.zoneOn || z.id === DRAFT;
      const gap = 0.07;
      DIRS.forEach(([dx, dy], side) => {
        if (inside(dx, dy)) return;
        // De uma ponta à outra do lado. Na quina para fora recua; na quina para dentro, avança até encontrar a outra linha.
        const end = (s: 1 | -1): [number, number] => {
          const [tx, ty] = [-dy * s, dx * s];
          const pull = !inside(tx, ty) ? 0.5 - gap : inside(tx + dx, ty + dy) ? 0.5 + gap : 0.5;
          return project(b, x + 0.5 + dx * (0.5 - gap) + tx * pull, y + 0.5 + dy * (0.5 - gap) + ty * pull, h);
        };
        const [p, q] = [end(-1), end(1)];
        const sway = ((hash(c, side) % 100) / 50 - 1) * Math.min(1.6, b.size * 0.03);
        ctx.beginPath();
        ctx.moveTo(...p);
        ctx.quadraticCurveTo((p[0] + q[0]) / 2 + sway, (p[1] + q[1]) / 2 + sway, ...q);
        const wide = clamp(b.size * 0.055, 1.8, 3.6) * (strong ? 1.5 : 1);
        ctx.lineCap = "butt";
        ctx.strokeStyle = C.paper;
        ctx.globalAlpha = strong ? 1 : 0.8;
        ctx.lineWidth = wide + 3.2;
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.lineCap = "round";
        ctx.strokeStyle = EFFECT_STYLE[z.kind].dark;
        ctx.lineWidth = wide;
        // Tracejada: só o mestre está vendo.
        if (z.hidden) ctx.setLineDash([b.size * 0.14, b.size * 0.16]);
        ctx.stroke();
        ctx.setLineDash([]);
      });
    }
  }

  /** O nome, na ponta de cima da área, e quantas rodadas faltam. É também a alça para arrastar. */
  private paintZoneTag(b: Basis, map: MapView, { z, cells }: Zoned["list"][number]): void {
    if (z.id === DRAFT) return;
    let [top, sum, n] = [Infinity, 0, 0];
    for (const c of cells) {
      if (map.terrain[c] === FOG) continue;
      const [px, py] = project(b, (c % map.w) + 0.5, Math.floor(c / map.w) + 0.5, this.groundAt(map, c));
      [top, sum, n] = [Math.min(top, py), sum + px, n + 1];
    }
    if (!n) return;
    const { ctx } = this;
    const style = EFFECT_STYLE[z.kind];
    const name = z.name + (z.hidden ? " (escondida)" : "");
    const left = z.end ? "acabou" : z.left !== undefined ? String(z.left) : "";
    ctx.font = "700 13px 'Shantell Sans Variable', sans-serif";
    const wide = ctx.measureText(name).width + 26;
    const more = left ? ctx.measureText(left).width + 13 : 0;
    const [w, h] = [wide + more, 22];
    const v = this.pane();
    // Área maior que a tela: a etiqueta fica na beira, ao alcance da mão.
    const x = clamp(sum / n - w / 2, v.x + 4, Math.max(v.x + 4, v.x + v.w - w - 4));
    let y = clamp(top - b.size * 0.34 - h, v.y + 4, Math.max(v.y + 4, v.y + v.h - h - 4));
    // Duas áreas no mesmo lugar: uma etiqueta embaixo da outra.
    while (this.tags.some((o) => x < o.x + o.w && x + w > o.x && y < o.y + o.h && y + h > o.y) && y < v.y + v.h) y += h + 2;
    const on = z.id === this.zoneOn;
    this.tags.push({ x, y, w, h });
    this.zoneTags.push({ id: z.id, rect: { x, y, w, h }, held: this.gm || z.mine === true });
    ctx.fillStyle = on ? C.marker : C.paper;
    ctx.strokeStyle = z.end ? C.red : style.dark;
    ctx.lineWidth = on ? 2.2 : 1.6;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = style.color;
    ctx.beginPath();
    ctx.ellipse(x + 11, y + h / 2, 4.6, 4.6, 0, 0, 7);
    ctx.fill();
    this.label(name, x + 20, y + h / 2 + 0.5, 13, C.pen, "left", 700);
    if (!left) return;
    ctx.fillStyle = z.end ? C.red : style.dark;
    ctx.beginPath();
    ctx.roundRect(x + w - more, y, more, h, [0, 3, 3, 0]);
    ctx.fill();
    this.label(left, x + w - more / 2, y + h / 2 + 0.5, 13, C.paper, "center", 700);
  }

  private nearDrawn(map: MapView, x: number, y: number, now: number): boolean {
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const [nx, ny] = [x + dx, y + dy];
        if (nx < 0 || ny < 0 || nx >= map.w || ny >= map.h) continue;
        const n = ny * map.w + nx;
        if (map.terrain[n] !== FOG && now >= (this.reveals.get(n) ?? 0)) return true;
      }
    return false;
  }

  /** Um quadrado de textura vira losango por transformação afim. A sobra de 1 px fecha as frestas. */
  private paintTexture(b: Basis, tex: HTMLCanvasElement, x: number, y: number, z: number): void {
    const { ctx, dpr } = this;
    const [ox, oy] = project(b, x, y, z);
    ctx.setTransform((dpr * b.ux) / TEX, (dpr * b.uy) / TEX, (dpr * b.vx) / TEX, (dpr * b.vy) / TEX, dpr * ox, dpr * oy);
    ctx.drawImage(tex, -0.8, -0.8, TEX + 1.6, TEX + 1.6);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  private paintMark(b: Basis, x: number, y: number, z: number, color: string): void {
    if (color === "risco") return this.paintTexture(b, danger(), x, y, z);
    if (color === "passo") return this.paintFoothold(b, x, y, z);
    if (color.startsWith("*")) {
      const [, tint, frame, alpha, kind] = color.split("|");
      this.ctx.globalAlpha = Number(alpha);
      this.paintTexture(b, blast(tint!, Number(frame), (kind || undefined) as EffectKind | undefined), x, y, z);
      this.ctx.globalAlpha = 1;
      return;
    }
    this.ctx.fillStyle = color;
    this.quad(b, x, y, x + 1, y + 1, z);
    this.ctx.fill();
  }

  /** Um quadrado onde dá para parar: o branco de borracha e um ponto de lápis. A mira é amarela, isto não. */
  private paintFoothold(b: Basis, x: number, y: number, z: number): void {
    const { ctx } = this;
    ctx.fillStyle = "rgb(251 252 255 / 0.3)";
    this.quad(b, x, y, x + 1, y + 1, z);
    ctx.fill();
    const squash = Math.abs(b.vy * b.cos + b.uy * b.sin) / b.size;
    const r = Math.max(1.4, b.size * 0.062);
    ctx.fillStyle = C.pen;
    ctx.beginPath();
    ctx.ellipse(...project(b, x + 0.5, y + 0.5, z), r, r * Math.max(0.6, squash), 0, 0, 7);
    ctx.fill();
  }

  private penLine(x0: number, y0: number, x1: number, y1: number, seed: number, weight: number, progress = 1): void {
    const { ctx } = this;
    const amp = Math.min(1.5, Math.hypot(x1 - x0, y1 - y0) * 0.022);
    const j = (k: number) => ((hash(seed, k) % 1000) / 500 - 1) * amp;
    ctx.strokeStyle = C.pen;
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(0.7, (weight * this.cam.zoom * 2.1) * (0.85 + (hash(seed) % 30) / 100));
    const [ex, ey] = [mix(x0, x1, progress), mix(y0, y1, progress)];
    ctx.beginPath();
    ctx.moveTo(x0 + j(1), y0 + j(2));
    ctx.quadraticCurveTo((x0 + ex) / 2 + j(3) * 1.6, (y0 + ey) / 2 + j(4) * 1.6, ex + j(5), ey + j(6));
    ctx.stroke();
  }

  /* ---------- peças ---------- */

  private placeTokens(b: Basis, map: MapView, now: number): Map<number, Placed[]> {
    const out = new Map<number, Placed[]>();
    for (const t of this.tokens) {
      const held = this.pending.get(t.id);
      const goal = held ?? t;
      const hop = this.hops.get(t.id);
      const way: readonly (readonly [number, number])[] = !hop ? [[goal.x, goal.y]] : (hop.via ?? [[hop.x, hop.y], [goal.x, goal.y]]);
      const steps = !hop ? 0 : hop.via ? hop.via.length - 1 : Math.max(Math.abs(hop.x - goal.x), Math.abs(hop.y - goal.y));
      const run = hop ? clamp((now - hop.at) / hop.ms) : 1;
      const k = steps > 1 ? run : ease(run);
      const leg = Math.min(way.length - 2, Math.floor(k * (way.length - 1)));
      const [here, next] = [way[Math.max(0, leg)]!, way.at(leg + 1)!];
      const part = hop ? k * (way.length - 1) - leg : 1;
      let [x, y] = [mix(here[0], next[0], part), mix(here[1], next[1], part)];
      // Um pulinho por quadrado, até sete: mais que isso vira zumbido.
      let lift = !hop ? 0 : steps > 1 ? Math.abs(Math.sin(k * Math.PI * Math.min(7, steps))) * 0.26 : Math.sin(k * Math.PI) * 0.4;
      const dragged = this.drag?.kind === "token" && this.drag.moved && this.drag.id === t.id ? this.drag : null;
      if (dragged) {
        const at = unproject(b, dragged.x, dragged.y, this.groundAt(map, dragged.cell));
        [x, y, lift] = [clamp(at[0], 0, map.w) - t.size / 2, clamp(at[1], 0, map.h) - t.size / 2, 0.3];
      }
      // A peça pinta depois do quadrado mais próximo que ela ocupa (origem ou destino).
      let anchor = -1;
      let best = -Infinity;
      const spots = hop && !dragged ? [here, next] : [[Math.round(x), Math.round(y)] as const];
      const heights = spots.map(([px, py]) => {
        let top = 0;
        for (let dy = 0; dy < t.size; dy++)
          for (let dx = 0; dx < t.size; dx++) {
            const [cx, cy] = [px + dx, py + dy];
            if (cx < 0 || cy < 0 || cx >= map.w || cy >= map.h) continue;
            const c = cy * map.w + cx;
            top = Math.max(top, this.groundAt(map, c));
            const d = depth(b, cx + 0.5, cy + 0.5);
            if (d > best) [best, anchor] = [d, c];
          }
        return top;
      });
      if (anchor < 0) anchor = this.order.at(-1) ?? 0;
      // Sobe e desce o degrau durante o passo, não de uma vez no fim dele.
      const ground = mix(heights[0]!, heights.at(-1)!, part);
      const pop = this.pops.get(t.id);
      const placed: Placed = { t, anchor, x: x + t.size / 2, y: y + t.size / 2, z: ground, lift, stand: (pop === undefined ? 1 : springy((now - pop) / 520)) * this.standing(t, now), prop: isProp(t.look), pose: REST, rect: { x: 0, y: 0, w: 0, h: 0 }, box: { x: 0, y: 0, w: 0, h: 0 } };
      const list = out.get(anchor);
      if (list) list.push(placed);
      else out.set(anchor, [placed]);
    }
    // Várias peças no mesmo quadrado se abrem em leque.
    for (const list of out.values()) {
      list.sort((p, q) => Number(q.prop) - Number(p.prop) || depth(b, p.x, p.y) - depth(b, q.x, q.y));
      const crowd = list.filter((s) => !s.prop && s.t.size === 1);
      if (crowd.length > 1) crowd.forEach((s, i) => ((s.x += (i / (crowd.length - 1) - 0.5) * 0.5 * b.cos), (s.y -= (i / (crowd.length - 1) - 0.5) * 0.5 * b.sin)));
    }
    return out;
  }

  /** Quem cai a zero vira papel no chão; de cima não muda nada, só entra o X. */
  private standing(t: TokenView, now: number): number {
    const low = mix(1, FALLEN, clamp(this.cam.tilt));
    const fall = this.falls.get(t.id);
    if (!fall) return t.down ? low : 1;
    const k = clamp((now - fall.at) / FALL_MS);
    if (!fall.down) return mix(low, 1, springy(k));
    return k < 0.7 ? mix(1, low, (k / 0.7) ** 2) : low + Math.sin(((k - 0.7) / 0.3) * Math.PI) * 0.1 * (1 - low);
  }

  /** Para onde a peça se inclina agora. Só a pintura muda: clique, balão e etiqueta ficam onde estavam. */
  private posePlaced(b: Basis, map: MapView, s: Placed, now: number): void {
    if (this.calm) return;
    const { id } = s.t;
    const poses: Pose[] = [];
    for (const w of this.swings.values()) {
      if (w.by !== id && !(w.to === id && w.crit === "falha" && !s.prop)) continue;
      const toward = this.towards(b, map, w);
      const p = w.by === id ? attackerPose(w, now, toward) : dodgePose(w, now, toward);
      if (p) poses.push(p);
    }
    const hurt = this.hurts.get(id);
    const p = hurt && hurtPose(now - hurt.at, hurt.heal);
    if (p) poses.push(p);
    if (poses.length) s.pose = poses.reduce((a, q) => ({ sx: a.sx + q.sx, sy: a.sy + q.sy, lift: a.lift + q.lift, turn: a.turn + q.turn }));
  }
  /** Direção do golpe na tela. Sem alvo, para o lado de quem olha. */
  private towards(b: Basis, map: MapView, w: Swing): [number, number] {
    const by = this.tokens.find((t) => t.id === w.by);
    const to = this.tokens.find((t) => t.id === w.to);
    let [dx, dy] = [0.75, 0.4];
    if (by && w.area) {
      let [x, y] = [0, 0];
      for (const c of w.area.cells.keys()) [x, y] = [x + (c % map.w) + 0.5, y + Math.floor(c / map.w) + 0.5];
      const n = Math.max(1, w.area.cells.size);
      const [ax, ay] = [x / n - by.x - by.size / 2, y / n - by.y - by.size / 2];
      if (w.area.cells.size) [dx, dy] = [ax * b.ux + ay * b.vx, ax * b.uy + ay * b.vy];
    } else if (by && to) {
      const [ax, ay] = [to.x + to.size / 2 - by.x - by.size / 2, to.y + to.size / 2 - by.y - by.size / 2];
      [dx, dy] = [ax * b.ux + ay * b.vx, ax * b.uy + ay * b.vy];
    }
    const len = Math.hypot(dx, dy);
    return len < 0.01 ? [0.88, 0.47] : [dx / len, dy / len];
  }

  /** A área se espalha a partir da origem e some no mesmo sentido. */
  private blastCells(now: number): [number, string][] {
    const out: [number, string][] = [];
    for (const s of this.swings.values()) {
      if (!s.area) continue;
      const t = now - s.at;
      for (const [c, d] of s.area.cells) {
        const start = s.impact + (d / s.area.far) * 340;
        const alpha = this.calm ? 0.85 : Math.min(clamp((t - start) / 110), 1 - clamp((t - start - 480) / 260)) * 0.92;
        if (alpha > 0.02) out.push([c, `*|${s.color}|${(Math.floor(t / 90) + c) % 3}|${alpha.toFixed(2)}|${s.kind ?? ""}`]);
      }
    }
    return out;
  }

  private paintSwings(b: Basis, all: Placed[], now: number): void {
    const map = this.map;
    if (!map) return;
    const squash = Math.max(0.45, Math.abs(b.vy * b.cos + b.uy * b.sin) / b.size);
    for (const w of this.swings.values()) {
      const by = all.find((s) => s.t.id === w.by);
      if (w.area) {
        const points: [number, number, number][] = [];
        for (const [c, dist] of w.area.cells) {
          const [x, y] = [c % map.w, Math.floor(c / map.w)];
          const [px, py] = project(b, x + 0.5, y + 0.5, this.groundAt(map, c));
          points.push([px, py, dist]);
        }
        const from = by ? bodyOf(by.rect) : project(b, w.area.from[0], w.area.from[1], 1);
        const tc = Math.min(map.h - 1, Math.max(0, Math.floor(w.area.to[1]))) * map.w + Math.min(map.w - 1, Math.max(0, Math.floor(w.area.to[0])));
        const to = project(b, w.area.to[0], w.area.to[1], this.groundAt(map, tc));
        paintAreaSwing(this.ctx, w, now, { from, to, points, tile: b.size, squash }, this.calm);
        continue;
      }
      if (!by) continue;
      const to = all.find((s) => s.t.id === w.to);
      const from = bodyOf(by.rect);
      const [ux, uy] = this.towards(b, map, w);
      const centered = w.form === "aura" || w.form === "onda";
      const reach = b.size * (w.form === "toque" ? 0.95 : w.strike === "flecha" || w.strike === "arremesso" || w.strike === "magia" ? 3 : 0.95);
      const ref = to ?? by;
      const size = to || centered ? clamp(Math.max(ref.rect.w, ref.rect.h) * 0.62, 34, 150) : b.size * 0.6;
      const dest: [number, number] = to ? bodyOf(to.rect) : centered ? from : [from[0] + ux * reach, from[1] + uy * reach];
      paintSwing(this.ctx, w, now, { from, to: dest, size, squash }, this.calm);
    }
  }

  private paintOutline(b: Basis, edges: Edge[], far: boolean): void {
    const { ctx } = this;
    ctx.beginPath();
    for (const [x0, y0, x1, y1, z] of edges) {
      ctx.moveTo(...project(b, x0, y0, z));
      ctx.lineTo(...project(b, x1, y1, z));
    }
    ctx.lineCap = "round";
    ctx.strokeStyle = C.paper;
    ctx.globalAlpha = far ? 0.55 : 0.9;
    ctx.lineWidth = far ? 4 : 6;
    ctx.stroke();
    ctx.strokeStyle = far ? C.penSoft : C.pen;
    ctx.lineWidth = far ? 1.6 : 2.6;
    ctx.setLineDash(far ? [3, 8] : [10, 7]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  /** Da peça ao alvo: a linha, a distância e o que atrapalha. Avisa, não proíbe. */
  private paintAim(b: Basis, map: MapView, scene: AimScene, all: Placed[]): void {
    const { ctx, aim } = this;
    const from = aim && all.find((s) => s.t.id === aim.from);
    if (!aim || !from) return;
    const start = bodyOf(from.rect);
    if (aim.area) {
      if (!scene.point) return;
      const names = all.filter((s) => scene.rings.has(s.t.id)).map((s) => s.t.name);
      const who = names.length ? `pega ${names.length}: ${names.slice(0, 3).join(", ")}${names.length > 3 ? "…" : ""}` : "ninguém na área";
      const [x, y] = project(b, scene.point.x, scene.point.y, 1);
      return this.note([areaName(aim.area), who], x, y + 22, C.red);
    }
    const to = scene.target && all.find((s) => s.t.id === scene.target!.id);
    if (!to && (!aim.live || this.hover < 0)) return;
    const spot = { x: this.hover % map.w, y: Math.floor(this.hover / map.w), size: 1 };
    const body = to ? to.t : spot;
    const meters = metersApart(from.t, body);
    const band: Band = bandOf(aim, meters);
    const wall = wallBetween(map, from.t, body);
    const door = !wall && wallBetween(this.field(map), from.t, body);
    const end = to ? bodyOf(to.rect) : project(b, spot.x + 0.5, spot.y + 0.5, this.groundAt(map, this.hover));
    const bad = band === "fora" || wall || door;
    const shot = isShot(aim, meters) || (aim.reach === undefined && !aim.range);
    const self = to?.t.id === from.t.id;
    if (!self) {
      const [mx, my] = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2 - (shot ? Math.min(110, Math.hypot(end[0] - start[0], end[1] - start[1]) * 0.42) : 0)];
      for (const [color, width] of [[C.paper, 6], [bad ? C.red : C.pen, 2.6]] as const) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.setLineDash([10, 7]);
        ctx.beginPath();
        ctx.moveTo(...start);
        ctx.quadraticCurveTo(mx, my, ...end);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    const lines = [self ? `${to!.t.name} (em si)` : to ? `${to.t.name} · ${formatMeters(meters)}` : formatMeters(meters)];
    if (!self && band === "fora") lines.push(`fora do alcance (${formatMeters(aim.range?.[1] ?? aim.reach ?? 0)})`);
    if (!self && band === "longe") lines.push(aim.farHurts ? "longe: com desvantagem" : "longe");
    if (!self && (wall || door)) lines.push(wall ? "parede no caminho" : "porta fechada no caminho");
    // Só o que esta pessoa vê: um goblin escondido ao lado não pode se anunciar aqui.
    if (!self && to && shot && aim.range && band !== "fora" && this.tokens.some((t) => !t.down && !isProp(t.look) && (t.kind === "monstro") !== (from.t.kind === "monstro") && t.kind !== "npc" && metersApart(from.t, t) <= 1.5)) lines.push("inimigo colado: cabe desvantagem");
    this.note(lines, to ? to.rect.x + to.rect.w / 2 : end[0], to ? to.rect.y + to.rect.h + 8 : end[1] + 18, !self && bad ? C.red : C.pen);
  }

  private note(lines: string[], cx: number, top: number, color: string): void {
    const { ctx } = this;
    ctx.font = "700 15px 'Shantell Sans Variable', sans-serif";
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 20;
    const h = lines.length * 19 + 9;
    const x = clamp(cx - w / 2, 6, Math.max(6, this.width - w - 6));
    const y = clamp(top, 6, Math.max(6, this.height - h - 6));
    ctx.fillStyle = C.paper;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 4);
    ctx.fill();
    ctx.stroke();
    lines.forEach((l, i) => this.label(l, x + w / 2, y + 14.5 + i * 19, i ? 14 : 15, color, "center", i ? 600 : 700));
  }

  private groundAt(map: MapView, c: number): number {
    return c < 0 || map.terrain[c] === FOG || map.terrain[c] === "." ? 0 : Number(map.height[c]);
  }

  private paintToken(b: Basis, s: Placed, now: number, ghost = 1): void {
    const { ctx } = this;
    const { t } = s;
    if (s.stand <= 0) return;
    const sprite = spriteFor(t);
    const tilt = clamp(this.cam.tilt);
    const [gx, gy] = project(b, s.x, s.y, s.z);
    const fy = gy - s.lift * b.up;
    const unit = (b.size / 100) * SPRITE_SCALE;
    // Em pé na perspectiva; deitado dentro do quadrado na vista de cima.
    const lying = ((b.size * t.size) / Math.max(sprite.w, sprite.h)) * (s.prop ? 1 : 0.84);
    const k = mix(lying, unit, tilt);
    const w = sprite.w * k;
    const h = sprite.h * k * s.stand;
    const bottom = mix(fy + h / 2, fy + b.size * 0.05, tilt);
    const rect = { x: gx - w / 2, y: bottom - h, w, h };
    const { pose } = s;
    const [px, py] = [pose.sx * b.size, pose.sy * b.size];
    const up = s.lift * b.up + pose.lift * b.up;
    const cx = gx + px;
    const cy = gy + py;

    if (ghost === 1) {
      const r = b.size * 0.36 * t.size;
      const squash = Math.abs(b.vy * b.cos + b.uy * b.sin) / b.size;
      const active = this.turnToken === t.id;
      const picked = this.selected.has(t.id);
      ctx.fillStyle = "rgb(20 34 100 / 0.2)";
      ctx.beginPath();
      ctx.ellipse(cx + b.size * 0.1 * tilt, cy + b.size * 0.04, r * (s.prop ? 0.8 : 1.08), r * squash * (s.prop ? 0.7 : 1.08), 0, 0, 7);
      ctx.fill();
      if (picked || active) {
        // O anel de quem joga agora é desenhado na hora em que a vez chega.
        const drawn = active && !picked && !this.calm ? clamp((now - this.turnAt) / RING_MS) : 1;
        ctx.strokeStyle = C.marker;
        ctx.lineWidth = b.size * 0.16;
        ctx.beginPath();
        ctx.ellipse(gx, gy, r * 1.28, r * 1.28 * squash, 0, -1.6, -1.6 + 6.4 * drawn);
        ctx.stroke();
        ctx.strokeStyle = C.pen;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(gx, gy, r * 1.52, r * 1.52 * squash, 0.02, -1.2, -1.2 + 6.4 * drawn);
        ctx.stroke();
      }
      const ring = this.rings?.get(t.id);
      if (ring) this.paintRing(gx, gy, r, squash, ring);
      if (!s.prop) {
        ctx.fillStyle = C.paper;
        ctx.strokeStyle = C.pen;
        ctx.lineWidth = Math.max(1, b.size * 0.03);
        ctx.beginPath();
        ctx.ellipse(cx, cy - up, r, r * squash, 0, 0, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = t.doll?.color ?? (t.kind === "npc" ? "#f2c230" : RIVAL);
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        ctx.ellipse(cx, cy - up, r * 0.82, r * squash * 0.82, 0, 0, 7);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      s.rect = rect;
      const lean = Math.abs(Math.sin(pose.turn)) * h;
      s.box = { x: rect.x + px - lean, y: rect.y + py - pose.lift * b.up - lean * 0.3, w: w + lean * 2, h: h + lean * 0.6 };
      this.rects.push({ id: t.id, rect, prop: s.prop });
    }
    // O fogo treme de carona no relógio da peça da vez: sozinho ele não acorda o tabuleiro.
    const alive = (this.turnToken === t.id || this.selected.has(t.id) || (FLICKERS.has(t.look) && t.lit !== false)) && !this.calm;
    const fall = this.falls.get(t.id);
    const crossed = fall ? (fall.down ? now - fall.at > FALL_MS * 0.6 : false) : t.down;
    const image = this.spriteImage(t, sprite, alive ? this.boil : 0, k, crossed);
    const paper = paperOf(sprite);
    const [ox, oy, pw, ph] = [paper.x * k, paper.y * k * s.stand, paper.w * k, paper.h * k * s.stand];
    ctx.globalAlpha = ghost * (this.gm && (t.hidden || t.unseen) && !s.prop ? 0.62 : 1) * (this.drag?.kind === "token" && this.drag.moved && this.drag.id === t.id ? 0.92 : 1);
    if (pose === REST) ctx.drawImage(image, rect.x - ox, rect.y - oy, pw, ph);
    else {
      ctx.save();
      ctx.translate(cx, bottom + py - pose.lift * b.up);
      ctx.rotate(pose.turn);
      ctx.drawImage(image, -w / 2 - ox, -h - oy, pw, ph);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (ghost === 1 && t.lit && !isLamp(t.look) && !t.down) this.paintTorch(gx + w * 0.47, bottom - h * 0.32, k * 0.64);
    if (ghost === 1 && this.turnToken === t.id) {
      const bob = this.calm ? 0 : Math.sin(now / 180) * 3;
      const [ax, ay] = [gx, rect.y - 14 - bob];
      ctx.fillStyle = C.marker;
      ctx.strokeStyle = C.pen;
      ctx.lineWidth = 2;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(ax - 10, ay - 12);
      ctx.lineTo(ax + 10, ay - 12);
      ctx.lineTo(ax, ay + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  /** Tocha na mão: diz de quem é a luz sem abrir a ficha. */
  private paintTorch(x: number, y: number, k: number): void {
    const sprite = spriteOf("tocha");
    const image = this.spriteImage({ look: "tocha" }, sprite, 0, k, false);
    const paper = paperOf(sprite);
    this.ctx.drawImage(image, x - (sprite.w / 2 + paper.x) * k, y - (sprite.h * 0.62 + paper.y) * k, paper.w * k, paper.h * k);
  }

  private paintRing(x: number, y: number, r: number, squash: number, kind: "pode" | "longe" | "alvo"): void {
    const { ctx } = this;
    const target = kind === "alvo";
    const ring = (k: number) => {
      ctx.beginPath();
      ctx.ellipse(x, y, r * k, r * k * squash, 0, 0, 7);
      ctx.stroke();
    };
    ctx.globalAlpha = kind === "longe" ? 0.5 : 1;
    ctx.strokeStyle = C.paper;
    ctx.lineWidth = target ? 9 : 6;
    ring(1.36);
    ctx.strokeStyle = C.red;
    ctx.lineWidth = target ? 4.5 : 2.4;
    if (!target) ctx.setLineDash([7, 6]);
    ring(1.36);
    ctx.setLineDash([]);
    if (target) {
      ctx.lineCap = "round";
      ctx.beginPath();
      for (const [dx, dy] of DIRS) {
        ctx.moveTo(x + dx * r * 1.2, y + dy * r * 1.2 * squash);
        ctx.lineTo(x + dx * r * 1.75, y + dy * r * 1.75 * squash);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  private spriteImage(t: Pick<TokenView, "doll" | "look" | "open" | "lit">, sprite: Sprite, frame: number, k: number, down: boolean): HTMLCanvasElement {
    // Degraus de meia oitava: redesenha poucas vezes ao dar zoom e nunca borra.
    const scale = 2 ** (Math.ceil(Math.log2(Math.max(0.2, k * this.dpr)) * 2) / 2);
    const key = `${lookKey(t)}|${frame}|${scale}|${down ? 1 : 0}`;
    let image = spriteCache.get(key);
    if (!image) {
      const paper = paperOf(sprite);
      const [canvas, ctx] = makeCanvas(paper.w * scale, paper.h * scale);
      paintSprite(ctx, sprite, { scale, seed: hash(lookKey(t), frame), down });
      if (spriteCache.size > 700) spriteCache.clear();
      spriteCache.set(key, (image = canvas));
    }
    return image;
  }

  /** O meio deste quadrado está atrás de uma parede para quem olha? */
  private isCovered(b: Basis, map: MapView, c: number): boolean {
    if (this.cam.tilt < 0.5) return false;
    const squash = (b.vy * b.cos + b.uy * b.sin) / b.size;
    const [x, y, z] = [(c % map.w) + 0.5, Math.floor(c / map.w) + 0.5, this.groundAt(map, c)];
    for (let i = 1; i <= 2; i++) {
      const [cx, cy] = [Math.floor(x + b.sin * i), Math.floor(y + b.cos * i)];
      if (cx < 0 || cy < 0 || cx >= map.w || cy >= map.h) return false;
      if ((this.groundAt(map, cy * map.w + cx) - z) * LEVEL * b.up > (i - 0.5) * b.size * squash) return true;
    }
    return false;
  }
  /** Tem bloco alto entre a peça e quem olha? */
  private isBuried(b: Basis, map: MapView, s: Placed): boolean {
    if (this.cam.tilt < 0.5) return false;
    const squash = (b.vy * b.cos + b.uy * b.sin) / b.size;
    for (let i = 1; i <= 3; i++) {
      const [cx, cy] = [Math.floor(s.x + b.sin * i), Math.floor(s.y + b.cos * i)];
      if (cx < 0 || cy < 0 || cx >= map.w || cy >= map.h) return false;
      const over = (this.groundAt(map, cy * map.w + cx) - s.z) * LEVEL * b.up;
      if (over > (i - 0.4) * b.size * squash) return true;
    }
    return false;
  }

  private paintTag(s: Placed, now: number): void {
    const { t, rect } = s;
    // O alvo da mira já tem etiqueta, com a distância.
    if (rect.w === 0 || (this.aim && !this.aim.area && this.rings?.get(t.id) === "alvo") || (this.dragging && this.drag?.kind === "token" && this.drag.id === t.id)) return;
    const looked = this.hoverToken === t.id || this.selected.has(t.id);
    const always = t.kind === "personagem" && this.cam.zoom > 0.5;
    if (!looked && (!always || s.prop)) {
      if (t.conditions.length) this.paintConditions(s, now);
      return;
    }
    const { ctx } = this;
    const name = t.name + (this.gm && t.hidden ? " (escondido)" : "");
    ctx.font = "600 13px 'Shantell Sans Variable', sans-serif";
    const w = ctx.measureText(name).width + 14;
    const bar = t.hp !== undefined && t.maxHp ? 32 : 23;
    const deep = bar + (t.death ? 17 : 0);
    // Embaixo, em cima ou ao lado: o primeiro lugar que não tampa outra peça.
    const mid = rect.x + rect.w / 2;
    const side = rect.w / 2 + w / 2 + 8;
    const level = rect.y + rect.h * 0.55 - deep / 2;
    const spots = [[mid, rect.y + rect.h + 7], [mid - side, level], [mid + side, level], [mid, rect.y - deep - 5]] as const;
    const blocked = ([x, top]: readonly [number, number]): number => {
      const hits = (o: Rect) => x - w / 2 < o.x + o.w && x + w / 2 > o.x && top < o.y + o.h && top + deep > o.y;
      return this.tags.filter(hits).length * 2 + this.rects.filter((r) => !r.prop && r.id !== t.id && hits(r.rect)).length;
    };
    const [cx, y] = spots.reduce((best, s) => (blocked(s) < blocked(best) ? s : best));
    this.tags.push({ x: cx - w / 2, y, w, h: deep });
    ctx.fillStyle = C.paper;
    ctx.strokeStyle = C.pen;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, y, w, 20, 3);
    ctx.fill();
    ctx.stroke();
    this.label(name, cx, y + 10.5, 13, C.pen, "center");
    if (t.death) this.paintDeath(t.death, cx, y + bar - 1);
    if (t.hp !== undefined && t.maxHp) {
      const full = Math.max(46, w - 8);
      ctx.fillStyle = C.paper;
      ctx.beginPath();
      ctx.roundRect(cx - full / 2, y + 22, full, 7, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = t.hp / t.maxHp > 0.5 ? "#3f9b52" : t.hp / t.maxHp > 0.25 ? "#f08a24" : C.red;
      ctx.fillRect(cx - full / 2 + 1.5, y + 23.5, (full - 3) * clamp(t.hp / t.maxHp), 4);
    }
    if (t.conditions.length) this.paintConditions(s, now);
  }

  /** A contagem de quem está no chão, à vista de toda a mesa. */
  private paintDeath(d: Death, cx: number, top: number): void {
    const { ctx } = this;
    const state = deathState(d);
    const color = state === "morto" ? C.red : state === "estavel" ? "#2f7d40" : C.pen;
    ctx.fillStyle = state === "morto" ? C.red : C.paper;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(cx - 41, top, 82, 16, 3);
    ctx.fill();
    ctx.stroke();
    if (state !== "caido") return this.label(state === "morto" ? "morreu" : "estável", cx, top + 8.5, 12, state === "morto" ? C.paper : color, "center", 700);
    for (let i = 0; i < 6; i++) {
      const good = i < 3;
      const on = good ? i < d.ok : i - 3 < d.fail;
      const tint = good ? "#3f9b52" : (C.red as string);
      const x = cx - 32 + i * 11 + (good ? 0 : 9);
      ctx.strokeStyle = tint;
      ctx.beginPath();
      if (good) ctx.arc(x, top + 8, 3.7, 0, 7);
      else {
        // Falha é um xis: quem não distingue verde de vermelho lê do mesmo jeito.
        ctx.moveTo(x - 3.4, top + 4.6);
        ctx.lineTo(x + 3.4, top + 11.4);
        ctx.moveTo(x + 3.4, top + 4.6);
        ctx.lineTo(x - 3.4, top + 11.4);
      }
      ctx.lineWidth = on ? 2.6 : 1.1;
      ctx.globalAlpha = on ? 1 : 0.45;
      ctx.stroke();
      if (on && good) {
        ctx.fillStyle = tint;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  private paintConditions(s: Placed, now: number): void {
    const { ctx } = this;
    const looked = this.hoverToken === s.t.id || this.selected.has(s.t.id);
    s.t.conditions.slice(0, 4).forEach((c, i) => {
      const focus = c === "concentrando";
      // O nome da magia só quando alguém olha: no mapa cheio, a estrela basta.
      const spell = focus && looked ? (s.t.focus?.spell ?? "") : "";
      ctx.font = "600 11px 'Shantell Sans Variable', sans-serif";
      const wide = spell ? ctx.measureText(spell).width + 24 : 24;
      // A etiqueta nova é colada: chega grande e torta, e assenta.
      const at = this.stamps.get(`${s.t.id}|${c}`);
      const k = at === undefined ? 1 : clamp((now - at) / 260);
      ctx.save();
      ctx.translate(s.rect.x + s.rect.w + 10, s.rect.y + 13.5 + i * 17);
      ctx.scale(mix(2.2, 1, k * k), mix(2.2, 1, k * k));
      ctx.rotate((1 - k) * -0.5);
      ctx.globalAlpha = clamp(k * 2.5);
      ctx.fillStyle = focus ? "#e6dbfb" : C.marker;
      ctx.strokeStyle = C.pen;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-12, -7.5, wide, 15, 2);
      ctx.fill();
      ctx.stroke();
      if (focus) this.paintStar(0, 0, 5.6);
      if (spell) this.label(spell, 8, 0.5, 11, C.pen, "left");
      else if (!focus) this.label(c.slice(0, 3), 0, 0.5, 11, C.pen, "center");
      ctx.restore();
    });
  }

  /** O selo de quem segura uma magia: a mesma estrela do botão de magias. */
  private paintStar(x: number, y: number, r: number): void {
    const { ctx } = this;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      const d = i % 2 ? r * 0.42 : r;
      ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    ctx.closePath();
    ctx.fillStyle = "#7a4fd0";
    ctx.fill();
  }

  private paintDrag(b: Basis, map: MapView): void {
    const d = this.drag;
    if (d?.kind !== "token" || !d.moved || d.cell < 0) return;
    const t = this.tokens.find((q) => q.id === d.id);
    if (!t) return;
    const [x, y] = [d.cell % map.w, Math.floor(d.cell / map.w)];
    const route = this.routeBy(map, t, d.cell);
    const own = t.x === x && t.y === y;
    this.paintRoute(b, map, t, route ?? [d.cell]);
    const lines = this.measure(t, own ? 0 : route ? route.length * METERS_PER_TILE : metersBetween(t.x, t.y, x, y));
    if (!route && !own && !isProp(t.look)) lines.text.push("andando não chega");
    // Embaixo do dedo ninguém lê: no toque a conta vai por cima da peça.
    const top = d.touch ? (this.rectOf(t.id)?.y ?? d.y) - lines.text.length * 19 - 22 : d.y + 26;
    this.note(lines.text, d.x, top, lines.far || lines.text.length > 1 ? C.red : C.pen);
  }

  /** "4,5 m de 9 m", somando o que a peça já andou nesta vez. */
  private measure(t: TokenView, meters: number): { text: string[]; far: boolean } {
    const { stroll } = this;
    const turn = stroll?.id === t.id ? stroll : null;
    const speed = turn?.speed ?? this.speeds[t.id];
    const all = meters + (turn ? turn.walked + (this.flying.get(t.id) ?? []).reduce((sum, f) => sum + f.meters, 0) : 0);
    return { text: [formatMeters(all) + (speed ? ` de ${formatMeters(speed)}` : "")], far: speed !== undefined && all > speed };
  }

  /* ---------- régua ---------- */

  /**
   * Um risco entre dois pontos, com um tracinho por quadrado. Com criatura numa das pontas, diz
   * também quanto ela andaria: a linha reta atravessa parede, e as pernas não.
   */
  private paintRuler(b: Basis, map: MapView): void {
    const { ctx, ruler } = this;
    if (!ruler) return;
    const end = ({ cell, id }: End) => {
      const t = id ? this.tokens.find((q) => q.id === id) : undefined;
      const body: Body = t ? { x: t.x, y: t.y, size: t.size } : { x: cell % map.w, y: Math.floor(cell / map.w), size: 1 };
      const mid = body.size / 2;
      return { t, body, x: body.x + mid, y: body.y + mid, z: this.groundAt(map, clamp(Math.floor(body.y + mid), 0, map.h - 1) * map.w + clamp(Math.floor(body.x + mid), 0, map.w - 1)) };
    };
    const [p, q] = [end(ruler.from), end(ruler.to)];
    for (const { body, z } of [p, q]) for (let i = 0; i < body.size ** 2; i++) this.paintMark(b, body.x + (i % body.size), body.y + Math.floor(i / body.size), z, "rgb(255 225 74 / 0.62)");
    const long = Math.max(Math.abs(q.x - p.x), Math.abs(q.y - p.y));
    const [ax, ay] = project(b, p.x, p.y, p.z);
    const [zx, zy] = project(b, q.x, q.y, q.z);
    const len = Math.hypot(zx - ax, zy - ay);
    const meters = metersApart(p.body, q.body);
    if (len > 1) {
      const [nx, ny] = [-(zy - ay) / len, (zx - ax) / len];
      const tick = clamp(b.size * 0.15, 4, 9);
      ctx.lineCap = "round";
      for (const [color, wide] of [[C.paper, 3.6], [C.red, 0]] as const) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.6 + wide;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(zx, zy);
        for (let k = p.body.size / 2; k <= long - q.body.size / 2 + 1e-6; k++) {
          const [x, y] = [ax + ((zx - ax) * k) / long, ay + ((zy - ay) * k) / long];
          ctx.moveTo(x - nx * tick, y - ny * tick);
          ctx.lineTo(x + nx * tick, y + ny * tick);
        }
        ctx.stroke();
      }
    }
    const text = [ruler.loose && this.measuring && !meters ? `${byFinger() ? "toque" : "clique"} na outra ponta` : formatMeters(meters)];
    const walker = p.t ?? q.t;
    if (walker && meters) text.push(...this.onFoot(map, walker, walker === p.t ? q : p, meters));
    if (meters && wallBetween(this.field(map), p.body, q.body)) text.push("parede no caminho");
    // Do lado de lá da ponta, para o número não tampar o que se mede.
    this.note(text, zx + (len ? ((zx - ax) / len) * b.size * 0.5 : 0), zy < ay ? zy - text.length * 19 - 18 - b.size * 0.3 : zy + b.size * 0.45, C.pen);
  }
  /** Quantos quadrados tem o retângulo que está sendo puxado. */
  private paintSpan(b: Basis, map: MapView): void {
    const { drag: d, tool } = this;
    if (d?.kind !== "stroke" || !("shape" in tool) || (tool.shape !== "caixa" && tool.shape !== "moldura") || d.last === d.from) return;
    const side = (a: number, z: number) => Math.abs(a - z) + 1;
    const [x, y] = [d.last % map.w, Math.floor(d.last / map.w)];
    const [sx, sy] = project(b, x + 0.5, y + 0.5, this.groundAt(map, d.last));
    this.note([`${side(x, d.from % map.w)} × ${side(y, Math.floor(d.from / map.w))}`], sx, sy + b.size * 0.45, C.pen);
  }
  /** "Ogro chega em 2 vezes, 15 m a pé." Só diz em quantas vezes quando esta tela sabe o deslocamento. */
  private onFoot(map: MapView, who: TokenView, goal: { t: TokenView | undefined; body: Body }, straight: number): string[] {
    if (who.down) return [];
    const walk = metersNear(this.pathsOf(map, who), goal.body, goal.t !== undefined);
    if (walk === null) return [`${who.name} não chega a pé`];
    const steps = walk + (goal.t ? METERS_PER_TILE : 0) === straight ? "" : `, ${formatMeters(walk)} a pé`;
    const speed = this.gm || who.mine ? this.speeds[who.id] : undefined;
    if (!speed) return steps ? [who.name + steps] : [];
    return [`${who.name} ${walk <= speed ? "chega numa vez" : walk <= speed * 2 ? "só chega com Disparada" : `chega em ${Math.ceil(walk / speed)} vezes`}${steps}`];
  }

  /** O caminho tracejado até o xis, como em mapa do tesouro. */
  private paintRoute(b: Basis, map: MapView, from: { x: number; y: number; size: number }, route: readonly number[]): void {
    const { ctx } = this;
    const half = from.size / 2;
    const spot = (x: number, y: number) => project(b, x + half, y + half, this.groundAt(map, y * map.w + x));
    const line = [spot(from.x, from.y), ...route.map((c) => spot(c % map.w, Math.floor(c / map.w)))];
    const end = line.at(-1)!;
    const arm = clamp(b.size * 0.17, 5, 13);
    const squash = Math.max(0.6, Math.abs(b.vy * b.cos + b.uy * b.sin) / b.size);
    ctx.lineCap = ctx.lineJoin = "round";
    for (const [color, wide] of [[C.paper, 3.4], [C.pen, 0]] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.8 + wide;
      ctx.setLineDash(wide ? [] : [8, 7]);
      ctx.beginPath();
      line.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
    ctx.setLineDash([]);
    for (const [color, wide] of [[C.paper, 4.4], [C.red, 0]] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = clamp(b.size * 0.075, 3, 5) + wide;
      ctx.beginPath();
      for (const side of [-1, 1]) {
        ctx.moveTo(end[0] - arm, end[1] - arm * side * squash);
        ctx.lineTo(end[0] + arm, end[1] + arm * side * squash);
      }
      ctx.stroke();
    }
  }

  /** O quadrado debaixo do mouse, ou o que ficou marcado. */
  private aimed(reach: Reach): number {
    const over = this.hoverToken === null && this.drag === null ? reach.stops.get(this.hover) : undefined;
    const goal = over ?? this.goal;
    return goal >= 0 && reach.paths.stop[goal] && metersTo(reach.paths, goal) <= reach.left ? goal : -1;
  }
  private paintReach(b: Basis, map: MapView, reach: Reach & { t: TokenView }): void {
    if (reach.stops.size) this.paintOutline(b, reach.edges, true);
    const goal = this.aimed(reach);
    if (goal >= 0) this.paintRoute(b, map, reach.t, routeTo(reach.paths, goal)!);
  }
  /** Quantos metros: do caminho apontado ou dos passos que o teclado está juntando. */
  private paintSteps(b: Basis, map: MapView, reach: (Reach & { t: TokenView }) | null, all: Placed[]): void {
    const walker = this.steps && all.find((s) => s.t.id === this.steps!.id);
    if (walker && !walker.prop) {
      const { text, far } = this.measure(walker.t, this.steps!.cells.length * METERS_PER_TILE);
      return this.note(text, walker.rect.x + walker.rect.w / 2, walker.rect.y + walker.rect.h + 34, far ? C.red : C.pen);
    }
    const goal = reach ? this.aimed(reach) : -1;
    if (!reach || goal < 0) return;
    const { text } = this.measure(reach.t, metersTo(reach.paths, goal));
    if (this.goal === goal) text.push(this.stroll!.go ? `${byFinger() ? "toque de novo" : "clique"} para ir` : "marcado para a sua vez");
    const half = reach.t.size / 2;
    const [x, y] = project(b, (goal % map.w) + half, Math.floor(goal / map.w) + half, this.groundAt(map, goal));
    this.note(text, x, y + clamp(b.size * 0.3, 14, 30), C.pen);
  }

  private paintRoomNames(b: Basis, map: MapView): void {
    for (const r of map.rooms) {
      const [x, y] = r.cells.reduce(([ax, ay], c) => [ax + (c % map.w), ay + Math.floor(c / map.w)], [0, 0]);
      const [sx, sy] = project(b, x / r.cells.length + 0.5, y / r.cells.length + 0.5, 1);
      const { ctx } = this;
      ctx.font = "700 15px 'Shantell Sans Variable', sans-serif";
      const w = ctx.measureText(r.name).width + 20;
      const open = r.cells.every((c) => map.revealed[c] === "1");
      ctx.fillStyle = open ? C.marker : C.paper;
      ctx.strokeStyle = C.pen;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(sx - w / 2, sy - 14, w, 28, 3);
      ctx.fill();
      ctx.stroke();
      this.label(r.name, sx, sy + 1, 15, C.pen, "center", 700);
    }
  }

  private label(text: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign, weight = 600): void {
    const { ctx } = this;
    ctx.font = `${weight} ${size}px 'Shantell Sans Variable', sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }
}

/** `rect` é a peça parada (clique, balão, etiqueta); `box` é onde ela está pintada agora. */
type Placed = { t: TokenView; anchor: number; x: number; y: number; z: number; lift: number; stand: number; prop: boolean; pose: Pose; rect: Rect; box: Rect };
const bodyOf = (r: Rect): [number, number] => [r.x + r.w / 2, r.y + r.h * 0.52];

/** Altura natural de cada terreno, para o pincel já deixar a parede em pé. */
export const naturalHeight = (t: Terrain): number => TERRAINS[t].height;
