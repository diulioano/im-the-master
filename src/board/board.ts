/**
 * O tabuleiro. Desenha sob demanda: sem animação, nada roda. A mesma grade
 * serve para a vista de cima e para a perspectiva; só a câmera muda.
 */
import { FOG, TERRAINS, formatMeters, metersBetween, type Terrain } from "../../shared/map";
import { isProp } from "../../shared/room";
import type { MapView, TokenView } from "../../shared/view";
import { C } from "../ink/colors";
import { hash, makeCanvas } from "../ink/ink";
import { EDGE, doll, paintSprite, spriteOf, type Sprite } from "../ink/sprites";
import { LEVEL, basisOf, depth, paintOrder, pick, project, unproject, type Basis, type Camera } from "./camera";
import { TEX, scribble, sideTexture, topTexture, vellum } from "./textures";

export type Tool =
  | { kind: "mover" }
  | { kind: "terreno"; terrain: Terrain; brush: number }
  | { kind: "altura"; height: number; brush: number }
  | { kind: "nevoa"; mode: "sala" | "revelar" | "cobrir"; brush: number }
  | { kind: "laco"; brush: number }
  | { kind: "peca"; size: 1 | 2 };

export type BoardEvents = {
  select(ids: string[]): void;
  move(tokenId: string, x: number, y: number): void;
  /** Uma pincelada inteira, ao soltar. */
  stroke(cells: number[]): void;
  place(x: number, y: number): void;
  room(roomId: string): void;
  frame(): void;
};

type Rect = { x: number; y: number; w: number; h: number };
type Drag =
  | { kind: "pan"; x: number; y: number; panX: number; panY: number; moved: boolean }
  | { kind: "token"; id: string; x: number; y: number; sx: number; sy: number; moved: boolean; cell: number }
  | { kind: "stroke"; cells: Set<number>; heights: string; last: number };

const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
/** Cantos do lado voltado para cada direção, da esquerda para a direita de quem olha de fora. */
const EDGES = [[1, 1, 1, 0], [0, 1, 1, 1], [0, 0, 0, 1], [1, 0, 0, 0]] as const;
const RIVAL = C.red as string;
const SPRITE_SCALE = 0.86;
const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
const ease = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const springy = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2);
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

const spriteCache = new Map<string, HTMLCanvasElement>();
const lookKey = (t: TokenView): string => (t.doll ? `${t.doll.name}|${t.doll.race}|${t.doll.cls}|${t.doll.color}` : t.look);
export const spriteFor = (t: Pick<TokenView, "doll" | "look">): Sprite => (t.doll ? doll(t.doll) : spriteOf(t.look));

export class Board {
  private ctx: CanvasRenderingContext2D;
  private map: MapView | null = null;
  private tokens: TokenView[] = [];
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
  private readonly hops = new Map<string, { x: number; y: number; at: number; ms: number }>();
  private readonly pops = new Map<string, number>();
  /** Onde a peça foi solta, até o servidor confirmar ou recusar. */
  private readonly pending = new Map<string, { x: number; y: number }>();
  private rects: { id: string; rect: Rect; prop: boolean }[] = [];
  /** Etiquetas já colocadas neste quadro: a seguinte desce em vez de cobrir. */
  private tags: Rect[] = [];
  /** Mesa, folha e terreno prontos enquanto a câmera e o mapa não mudam. */
  private ground: { canvas: HTMLCanvasElement; key: string; map: MapView } | null = null;

  private marks = new Set<number>();
  private hover = -1;
  private hoverToken: string | null = null;
  private drag: Drag | null = null;
  private space = false;
  private raf = 0;
  private boil = 0;
  private readonly boilTimer: number;
  private readonly calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  private readonly observer: ResizeObserver;
  private readonly stop = new AbortController();
  private fitted = false;
  /** Enquadra a folha inteira ou só o que já foi descoberto. */
  private frame: "folha" | "visto" = "folha";
  /** A câmera se ajusta sozinha até alguém arrastar ou dar zoom. */
  private auto = true;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly on: BoardEvents,
  ) {
    this.ctx = canvas.getContext("2d")!;
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.listen();
    this.boilTimer = window.setInterval(() => {
      if (this.calm || (!this.turnToken && !this.selected.size)) return;
      this.boil = (this.boil + 1) % 3;
      this.redraw();
    }, 260);
    void document.fonts.ready.then(() => this.redraw());
  }

  destroy(): void {
    this.stop.abort();
    this.observer.disconnect();
    clearInterval(this.boilTimer);
    cancelAnimationFrame(this.raf);
  }

  /* ---------- entrada de dados ---------- */

  setScene(map: MapView | null, tokens: TokenView[], gm: boolean, animate: boolean): void {
    const now = performance.now();
    const prev = this.map;
    const same = prev && map && prev.id === map.id && prev.w === map.w && prev.h === map.h;
    const known = new Map(this.tokens.map((t) => [t.id, t]));
    if (!animate) for (const m of [this.reveals, this.hops, this.pops]) m.clear();
    let grown = false;
    if (map && !same) {
      this.reveals.clear();
      this.hops.clear();
      this.pops.clear();
      this.pending.clear();
      if (animate && !this.calm) this.drawIn([...map.terrain].flatMap((t, i) => (t === FOG || t === "." ? [] : [i])), map, now, 900);
    } else if (map && prev && animate && !this.calm) {
      const fresh: number[] = [];
      for (let i = 0; i < map.terrain.length; i++) if (prev.terrain[i] === FOG && map.terrain[i] !== FOG) fresh.push(i);
      if (fresh.length) this.drawIn(fresh, map, now, 1300, tokens);
      grown = fresh.length > 0;
    }
    for (const t of tokens) {
      const old = known.get(t.id);
      if (!old && animate && !this.calm) this.pops.set(t.id, Math.max(now, map ? (this.reveals.get(t.y * map.w + t.x) ?? now) + 380 : now));
      const held = this.pending.get(t.id);
      if (held && held.x === t.x && held.y === t.y) this.pending.delete(t.id);
      else if (old && same && animate && (old.x !== t.x || old.y !== t.y) && !this.calm) {
        this.pending.delete(t.id);
        this.hops.set(t.id, { x: old.x, y: old.y, at: now, ms: 260 + 45 * Math.max(Math.abs(old.x - t.x), Math.abs(old.y - t.y)) });
      }
    }
    this.map = map;
    this.tokens = tokens;
    this.gm = gm;
    if (map && !same) {
      this.fitted = false;
      this.fit(false);
    } else if (grown && this.auto && this.frame === "visto") this.glide(this.fitTo(this.camMove?.to ?? this.cam), 1100);
    this.redraw();
  }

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

  setTool(tool: Tool): void {
    this.tool = tool;
    this.canvas.style.cursor = tool.kind === "mover" ? "grab" : "crosshair";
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
    this.turnToken = tokenId;
    this.redraw();
  }
  setSpeeds(speeds: Record<string, number>): void {
    this.speeds = speeds;
  }
  /** O servidor recusou: a peça volta para onde estava. */
  release(tokenId: string): void {
    const held = this.pending.get(tokenId);
    this.pending.delete(tokenId);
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
    this.glide(this.fitTo({ ...(this.camMove?.to ?? this.cam), tilt: flat ? 0 : 1, turn: Math.round((this.camMove?.to ?? this.cam).turn) }), 850);
  }
  rotate(by: 1 | -1): void {
    const to = this.camMove?.to ?? this.cam;
    const next = { ...to, turn: Math.round(to.turn) + by };
    this.glide(this.auto ? this.fitTo(next) : next, 600);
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
  fit(animated = true): void {
    if (!this.map || this.width < 10) return;
    const to = this.fitTo(this.camMove?.to ?? this.cam);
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
    return this.drag?.kind === "token" && this.drag.moved;
  }
  /** Onde a peça está na tela, para prender o balão nela. */
  rectOf(tokenId: string): Rect | null {
    return this.rects.find((r) => r.id === tokenId)?.rect ?? null;
  }

  /* ---------- ponteiro ---------- */

  private listen(): void {
    const c = this.canvas;
    const opt = { signal: this.stop.signal };
    const at = (e: PointerEvent | WheelEvent): [number, number] => {
      const r = c.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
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
      const pan = () => {
        this.camMove = null;
        this.drag = { kind: "pan", x: sx, y: sy, panX: this.cam.panX, panY: this.cam.panY, moved: false };
      };
      if (e.button !== 0 || this.space) return pan();
      const cell = this.cellAt(sx, sy);
      switch (this.tool.kind) {
        case "mover": {
          const token = this.tokenAt(sx, sy);
          if (!token) return pan();
          if (e.shiftKey && this.gm) {
            const ids = new Set(this.selected);
            if (!ids.delete(token.id)) ids.add(token.id);
            this.on.select([...ids]);
            return;
          }
          if (!this.selected.has(token.id)) this.on.select([token.id]);
          if (this.gm || token.mine) this.drag = { kind: "token", id: token.id, x: sx, y: sy, sx, sy, moved: false, cell };
          return;
        }
        case "peca":
          if (cell >= 0 && this.map) this.on.place(cell % this.map.w, Math.floor(cell / this.map.w));
          return;
        default:
          if (this.tool.kind === "nevoa" && this.tool.mode === "sala") {
            const room = this.roomAt(cell);
            if (room) this.on.room(room.id);
            return;
          }
          if (cell < 0 || !this.map) return pan();
          // O alvo usa o relevo do começo da pincelada, senão ele foge do cursor.
          this.drag = { kind: "stroke", cells: new Set(this.brushCells(cell)), heights: this.map.height, last: cell };
          this.redraw();
      }
    }, opt);
    c.addEventListener("pointermove", (e) => {
      const [sx, sy] = at(e);
      const d = this.drag;
      if (d?.kind === "pan") {
        if (Math.hypot(sx - d.x, sy - d.y) > 4) [d.moved, this.auto] = [true, false];
        this.cam = { ...this.cam, panX: d.panX + sx - d.x, panY: d.panY + sy - d.y };
      } else if (d?.kind === "token") {
        if (Math.hypot(sx - d.sx, sy - d.sy) > 5) d.moved = true;
        [d.x, d.y, d.cell] = [sx, sy, this.cellAt(sx, sy)];
      } else if (d?.kind === "stroke" && this.map) {
        const cell = this.cellAt(sx, sy, d.heights);
        if (cell >= 0) {
          // Liga os pontos: arrastar rápido não deixa buraco.
          const [ax, ay, bx, by] = [d.last % this.map.w, Math.floor(d.last / this.map.w), cell % this.map.w, Math.floor(cell / this.map.w)];
          const steps = Math.max(Math.abs(ax - bx), Math.abs(ay - by), 1);
          for (let i = 0; i <= steps; i++) for (const k of this.brushCells(Math.round(mix(ay, by, i / steps)) * this.map.w + Math.round(mix(ax, bx, i / steps)))) d.cells.add(k);
          d.last = cell;
        }
        this.hover = cell;
      } else {
        const cell = this.cellAt(sx, sy);
        const token = this.tool.kind === "mover" ? (this.tokenAt(sx, sy)?.id ?? null) : null;
        if (cell === this.hover && token === this.hoverToken) return;
        this.hover = cell;
        this.hoverToken = token;
        if (this.tool.kind === "mover") c.style.cursor = token ? "pointer" : "grab";
      }
      this.redraw();
    }, opt);
    const up = () => {
      const d = this.drag;
      this.drag = null;
      if (d?.kind === "pan" && !d.moved && this.tool.kind === "mover") this.on.select([]);
      if (d?.kind === "stroke") this.on.stroke([...d.cells]);
      if (d?.kind === "token" && d.moved && this.map) {
        const t = this.tokens.find((q) => q.id === d.id);
        const [x, y] = [d.cell % this.map.w, Math.floor(d.cell / this.map.w)];
        if (t && d.cell >= 0 && (x !== t.x || y !== t.y)) {
          this.pending.set(t.id, { x, y });
          this.on.move(t.id, x, y);
        }
      }
      this.redraw();
    };
    c.addEventListener("pointerup", up, opt);
    c.addEventListener("pointercancel", () => ((this.drag = null), this.redraw()), opt);
    c.addEventListener("pointerleave", () => {
      if (this.drag) return;
      this.hover = -1;
      this.hoverToken = null;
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

  private basis(): Basis {
    return basisOf(this.cam, this.map ?? { w: 1, h: 1 }, this.width, this.height);
  }
  private cellAt(sx: number, sy: number, heights = this.map?.height): number {
    const map = this.map;
    if (!map || !heights) return -1;
    return pick(this.basis(), map, (c) => (map.terrain[c] === "." || map.terrain[c] === FOG ? 0 : Number(heights[c])), sx, sy, 6);
  }
  private tokenAt(sx: number, sy: number): TokenView | null {
    for (let i = this.rects.length - 1; i >= 0; i--) {
      const { id, rect: r, prop } = this.rects[i]!;
      if (prop && !this.gm) continue;
      if (sx > r.x + r.w * 0.12 && sx < r.x + r.w * 0.88 && sy > r.y + r.h * 0.05 && sy < r.y + r.h) return this.tokens.find((t) => t.id === id) ?? null;
    }
    return null;
  }
  private roomAt(cell: number) {
    const hits = this.map?.rooms.filter((r) => r.cells.includes(cell)) ?? [];
    return hits.sort((a, b) => a.cells.length - b.cells.length)[0];
  }
  private brushCells(cell: number): number[] {
    const map = this.map!;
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
    const map = this.map;
    if (!map) this.paintBackdrop(b, null);
    else {
      const key = `${map.id}|${map.w}|${map.h}|${b.sin.toFixed(3)}|${b.cos.toFixed(3)}`;
      if (key !== this.orderKey) {
        this.order = paintOrder(b, map);
        this.orderKey = key;
        this.rank = [];
        this.order.forEach((c, i) => (this.rank[c] = i));
      }
      for (const [c, at] of this.reveals) if (now - at > 760) this.reveals.delete(c);
      for (const [id, h] of this.hops) if (now - h.at > h.ms) this.hops.delete(id);
      for (const [id, at] of this.pops) if (now - at > 520) this.pops.delete(id);
      busy ||= this.reveals.size + this.hops.size + this.pops.size > 0;

      const standing = this.placeTokens(b, map, now);
      const all = this.order.flatMap((c) => standing.get(c) ?? []);
      const marks = this.markedCells(map);
      const facing = DIRS.map(([dx, dy]) => depth(b, dx, dy) > 0.02);
      const behind = DIRS.map(([dx, dy]) => depth(b, dx, dy) < -0.02);
      const flat = this.cam.tilt < 0.25;
      const cell = (c: number) => this.paintCell(b, map, c, now, facing, behind, marks.get(c));
      const dragging = this.drag?.kind === "token" || this.tool.kind === "peca";
      const still = !this.camMove && this.drag?.kind !== "pan" && !this.reveals.size && this.tool.kind !== "altura" && (!marks.size || dragging);
      if (still) {
        this.paintGround(b, map, () => this.order.forEach((c) => this.paintCell(b, map, c, now, facing, behind, undefined)));
        for (const [c, color] of marks) if (c < map.terrain.length) this.paintMark(b, c % map.w, Math.floor(c / map.w), this.groundAt(map, c), color);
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
      this.paintDrag(b, map);
      for (const s of all) this.paintTag(s);
      if (this.tool.kind === "nevoa" || this.tool.kind === "laco") this.paintRoomNames(b, map);
    }
    this.on.frame();
    if (busy) this.redraw();
  }

  private paintBackdrop(b: Basis, map: MapView | null): void {
    this.ctx.fillStyle = C.mat;
    this.ctx.fillRect(0, 0, this.width, this.height);
    this.paintMat(b);
    if (map) this.paintSheet(b, map);
  }

  /** Com a câmera parada, o terreno é uma imagem só; mexer uma peça não redesenha o mundo. */
  private paintGround(b: Basis, map: MapView, cells: () => void): void {
    const { ctx, dpr } = this;
    const key = [this.canvas.width, this.canvas.height, this.gm, b.ox, b.oy, b.ux, b.uy, b.vx, b.vy].join("|");
    if (this.ground?.key !== key || this.ground.map !== map) {
      const canvas = this.ground?.canvas ?? document.createElement("canvas");
      canvas.width = this.canvas.width;
      canvas.height = this.canvas.height;
      this.ctx = canvas.getContext("2d")!;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.paintBackdrop(b, map);
      cells();
      this.ctx = ctx;
      this.ground = { canvas, key, map };
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.ground.canvas, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
        if (Math.abs(px - s.rect.x - s.rect.w / 2) > s.rect.w / 2 + pad + b.size * 0.75 || py - b.size * 0.5 > s.rect.y + s.rect.h + pad) continue;
        front.push(c);
        covered ||= h > s.z;
      }
    if (!covered) return;
    const { ctx } = this;
    ctx.save();
    ctx.beginPath();
    ctx.rect(s.rect.x - pad, s.rect.y - pad, s.rect.w + pad * 2, s.rect.h + pad * 2);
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

  private paintMat(b: Basis): void {
    const { ctx } = this;
    const map = this.map ?? { w: 10, h: 10 };
    const reach = 40;
    ctx.strokeStyle = C.matLine;
    for (const major of [false, true]) {
      ctx.globalAlpha = major ? 0.34 : 0.13;
      ctx.lineWidth = major ? 1.4 : 1;
      ctx.beginPath();
      for (let i = -reach; i <= Math.max(map.w, map.h) + reach; i++) {
        if ((i % 5 === 0) !== major) continue;
        ctx.moveTo(...project(b, i, -reach));
        ctx.lineTo(...project(b, i, map.h + reach));
        ctx.moveTo(...project(b, -reach, i));
        ctx.lineTo(...project(b, map.w + reach, i));
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  private paintSheet(b: Basis, map: MapView): void {
    const { ctx } = this;
    ctx.save();
    ctx.translate(0, 7);
    ctx.fillStyle = "rgb(4 40 36 / 0.45)";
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
    if (tool.kind === "mover" || tool.kind === "peca") {
      const cell = drag?.kind === "token" && drag.moved ? drag.cell : tool.kind === "peca" ? this.hover : -1;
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
    if (tool.kind === "laco") for (const c of this.marks) out.set(c, marker);
    if (drag?.kind === "stroke") for (const c of drag.cells) out.set(c, marker);
    else if (this.hover >= 0) for (const c of this.brushCells(this.hover)) out.set(c, marker);
    return out;
  }

  private paintCell(b: Basis, map: MapView, c: number, now: number, facing: boolean[], behind: boolean[], mark: string | undefined): void {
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

    ctx.save();
    if (p < 1) ctx.globalAlpha = clamp((p - 0.15) / 0.4);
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
    if (mark) this.paintMark(b, x, y, h, mark);
    if (this.tool.kind === "altura" && b.size > 26) {
      const [lx, ly] = project(b, x + 0.5, y + 0.5, h);
      this.label(String(map.height[c]), lx, ly, Math.min(17, b.size * 0.3), C.pen, "center");
    }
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
    this.ctx.fillStyle = color;
    this.quad(b, x, y, x + 1, y + 1, z);
    this.ctx.fill();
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
      const k = hop ? ease(clamp((now - hop.at) / hop.ms)) : 1;
      let x = hop ? mix(hop.x, goal.x, k) : goal.x;
      let y = hop ? mix(hop.y, goal.y, k) : goal.y;
      let lift = hop ? Math.sin(k * Math.PI) * 0.45 : 0;
      const dragged = this.drag?.kind === "token" && this.drag.moved && this.drag.id === t.id ? this.drag : null;
      if (dragged) {
        const at = unproject(b, dragged.x, dragged.y, this.groundAt(map, dragged.cell));
        [x, y, lift] = [clamp(at[0], 0, map.w) - t.size / 2, clamp(at[1], 0, map.h) - t.size / 2, 0.3];
      }
      // A peça pinta depois do quadrado mais próximo que ela ocupa (origem ou destino).
      let anchor = -1;
      let best = -Infinity;
      let ground = 0;
      const spots = hop ? [[hop.x, hop.y], [goal.x, goal.y]] : [[Math.round(x), Math.round(y)]];
      for (const [px, py] of spots)
        for (let dy = 0; dy < t.size; dy++)
          for (let dx = 0; dx < t.size; dx++) {
            const [cx, cy] = [px! + dx, py! + dy];
            if (cx < 0 || cy < 0 || cx >= map.w || cy >= map.h) continue;
            const c = cy * map.w + cx;
            ground = Math.max(ground, this.groundAt(map, c));
            const d = depth(b, cx + 0.5, cy + 0.5);
            if (d > best) [best, anchor] = [d, c];
          }
      if (anchor < 0) anchor = this.order.at(-1) ?? 0;
      const pop = this.pops.get(t.id);
      const placed: Placed = { t, anchor, x: x + t.size / 2, y: y + t.size / 2, z: ground, lift, stand: pop === undefined ? 1 : springy((now - pop) / 520), prop: isProp(t.look), rect: { x: 0, y: 0, w: 0, h: 0 } };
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

    if (ghost === 1) {
      const r = b.size * 0.36 * t.size;
      const squash = Math.abs(b.vy * b.cos + b.uy * b.sin) / b.size;
      const active = this.turnToken === t.id;
      const picked = this.selected.has(t.id);
      ctx.fillStyle = "rgb(20 34 100 / 0.2)";
      ctx.beginPath();
      ctx.ellipse(gx + b.size * 0.1 * tilt, gy + b.size * 0.04, r * (s.prop ? 0.8 : 1.08), r * squash * (s.prop ? 0.7 : 1.08), 0, 0, 7);
      ctx.fill();
      if (picked || active) {
        ctx.strokeStyle = C.marker;
        ctx.lineWidth = b.size * 0.16;
        ctx.beginPath();
        ctx.ellipse(gx, gy, r * 1.28, r * 1.28 * squash, 0, 0, 7);
        ctx.stroke();
        ctx.strokeStyle = C.pen;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(gx, gy, r * 1.52, r * 1.52 * squash, 0.02, 0, 7);
        ctx.stroke();
      }
      if (!s.prop) {
        ctx.fillStyle = C.paper;
        ctx.strokeStyle = C.pen;
        ctx.lineWidth = Math.max(1, b.size * 0.03);
        ctx.beginPath();
        ctx.ellipse(gx, gy - s.lift * b.up, r, r * squash, 0, 0, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = t.doll?.color ?? (t.kind === "npc" ? "#f2c230" : RIVAL);
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        ctx.ellipse(gx, gy - s.lift * b.up, r * 0.82, r * squash * 0.82, 0, 0, 7);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      s.rect = rect;
      this.rects.push({ id: t.id, rect, prop: s.prop });
    }
    const alive = (this.turnToken === t.id || this.selected.has(t.id)) && !this.calm;
    const image = this.spriteImage(t, sprite, alive ? this.boil : 0, k);
    const e = EDGE * k;
    ctx.globalAlpha = ghost * (this.gm && (t.hidden || t.unseen) && !s.prop ? 0.62 : 1) * (this.drag?.kind === "token" && this.drag.moved && this.drag.id === t.id ? 0.92 : 1);
    ctx.drawImage(image, rect.x - e, rect.y - e * s.stand, w + e * 2, h + e * 2 * s.stand);
    ctx.globalAlpha = 1;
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

  private spriteImage(t: TokenView, sprite: Sprite, frame: number, k: number): HTMLCanvasElement {
    // Degraus de meia oitava: redesenha poucas vezes ao dar zoom e nunca borra.
    const scale = 2 ** (Math.ceil(Math.log2(Math.max(0.2, k * this.dpr)) * 2) / 2);
    const key = `${lookKey(t)}|${frame}|${scale}|${t.down ? 1 : 0}`;
    let image = spriteCache.get(key);
    if (!image) {
      const [canvas, ctx] = makeCanvas((sprite.w + EDGE * 2) * scale, (sprite.h + EDGE * 2) * scale);
      paintSprite(ctx, sprite, { scale, seed: hash(lookKey(t), frame), down: t.down });
      if (spriteCache.size > 700) spriteCache.clear();
      spriteCache.set(key, (image = canvas));
    }
    return image;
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

  private paintTag(s: Placed): void {
    const { t, rect } = s;
    if (rect.w === 0 || (this.dragging && this.drag?.kind === "token" && this.drag.id === t.id)) return;
    const looked = this.hoverToken === t.id || this.selected.has(t.id);
    const always = t.kind === "personagem" && this.cam.zoom > 0.5;
    if (!looked && (!always || s.prop)) {
      if (t.conditions.length) this.paintConditions(s);
      return;
    }
    const { ctx } = this;
    const name = t.name + (this.gm && t.hidden ? " (escondido)" : "");
    ctx.font = "600 13px 'Shantell Sans Variable', sans-serif";
    const w = ctx.measureText(name).width + 14;
    const deep = t.hp !== undefined && t.maxHp ? 32 : 23;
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
    if (t.conditions.length) this.paintConditions(s);
  }

  private paintConditions(s: Placed): void {
    const { ctx } = this;
    s.t.conditions.slice(0, 4).forEach((c, i) => {
      const [x, y] = [s.rect.x + s.rect.w - 2, s.rect.y + 6 + i * 17];
      ctx.fillStyle = C.marker;
      ctx.strokeStyle = C.pen;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(x, y, 24, 15, 2);
      ctx.fill();
      ctx.stroke();
      this.label(c.slice(0, 3), x + 12, y + 8, 11, C.pen, "center");
    });
  }

  private paintDrag(b: Basis, map: MapView): void {
    const d = this.drag;
    if (d?.kind !== "token" || !d.moved || d.cell < 0) return;
    const t = this.tokens.find((q) => q.id === d.id);
    if (!t) return;
    const { ctx } = this;
    const [x, y] = [d.cell % map.w, Math.floor(d.cell / map.w)];
    const half = t.size / 2;
    const from = project(b, t.x + half, t.y + half, this.groundAt(map, t.y * map.w + t.x));
    const to = project(b, x + half, y + half, this.groundAt(map, d.cell));
    ctx.strokeStyle = C.pen;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([9, 7]);
    ctx.beginPath();
    ctx.moveTo(...from);
    ctx.lineTo(...to);
    ctx.stroke();
    ctx.setLineDash([]);
    const far = metersBetween(t.x, t.y, x, y);
    const speed = this.speeds[t.id];
    const text = formatMeters(far) + (speed ? ` de ${formatMeters(speed)}` : "");
    ctx.font = "700 15px 'Shantell Sans Variable', sans-serif";
    const w = ctx.measureText(text).width + 18;
    const [cx, cy] = [d.x, d.y + 26];
    ctx.fillStyle = C.paper;
    ctx.strokeStyle = speed && far > speed ? C.red : C.pen;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, cy, w, 26, 4);
    ctx.fill();
    ctx.stroke();
    this.label(text, cx, cy + 14, 15, speed && far > speed ? C.red : C.pen, "center", 700);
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

type Placed = { t: TokenView; anchor: number; x: number; y: number; z: number; lift: number; stand: number; prop: boolean; rect: Rect };

/** Altura natural de cada terreno, para o pincel já deixar a parede em pé. */
export const naturalHeight = (t: Terrain): number => TERRAINS[t].height;
