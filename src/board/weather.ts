/**
 * O clima por cima do mapa, numa folha transparente só dele: a neve cai sem redesenhar o tabuleiro.
 * Cada floco é uma conta do relógio, e não um estado: câmera que gira leva a neve junto.
 */
import type { MapView } from "../../shared/view";
import type { Weather } from "../../shared/weather";
import { project, type Basis } from "./camera";

/** Por onde o tabuleiro está olhando agora. `floor`: a altura de um quadrado. */
export type Lens = { b: Basis; map: MapView; width: number; height: number; floor: (cell: number) => number };

/** `per`: quantos por quadrado a céu aberto. `ms`: quanto dura a queda. `from`: de que altura, em níveis acima do chão. */
type Kind = { per: number; most: number; ms: readonly [number, number]; from: number; /** Parte da vida parado no chão. */ rest: number };
export const KINDS: Record<Weather, Kind> = {
  neve: { per: 0.5, most: 200, ms: [3600, 6200], from: 8, rest: 0.14 },
  chuva: { per: 0.55, most: 240, ms: [520, 760], from: 10, rest: 0.34 },
  folhas: { per: 0.1, most: 36, ms: [5200, 8600], from: 6, rest: 0.22 },
  polen: { per: 0.22, most: 90, ms: [5200, 9800], from: 3, rest: 0 },
  brasas: { per: 0.22, most: 90, ms: [1900, 3800], from: 6, rest: 0 },
};
export const manyOf = (weather: Weather, cells: number): number => Math.min(KINDS[weather].most, Math.ceil(KINDS[weather].per * cells));

type Flake = { cell: number; x: number; y: number; at: number; ms: number; seed: number };

/** Trinta quadros por segundo bastam para neve, e a bateria agradece. */
const FRAME_MS = 31;
const LEAVES = ["#d98324", "#b5502f", "#e0a92e", "#8d9440"];
const PEN = "27 47 143";

export class Falling {
  private readonly ctx: CanvasRenderingContext2D;
  private raf = 0;
  private last = 0;
  private cells: number[] = [];
  private flakes: Flake[] = [];
  private readonly born = performance.now();

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly weather: Weather,
    private readonly lens: () => Lens | null,
  ) {
    this.ctx = canvas.getContext("2d")!;
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      if (now - this.last < FRAME_MS) return;
      this.last = now;
      this.paint(now);
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop(): void {
    cancelAnimationFrame(this.raf);
  }

  /** Mapa novo ou névoa que abriu. Quem já caía termina de cair. */
  over(sky: string): void {
    this.cells = [...sky].flatMap((c, i) => (c === "1" ? [i] : []));
    const many = manyOf(this.weather, this.cells.length);
    const now = performance.now();
    while (this.flakes.length < many) this.flakes.push(this.drop(now, true, null));
    this.flakes.length = many;
  }

  /** `midway`: já no meio da queda, para o céu não começar vazio. */
  private drop(now: number, midway: boolean, lens: Lens | null): Flake {
    const [least, most] = KINDS[this.weather].ms;
    const ms = least + Math.random() * (most - least);
    let cell = 0;
    // Com o mapa ampliado, quase tudo cairia fora da tela: umas tentativas bastam para cair aqui.
    for (let i = 0; i < 5; i++) {
      cell = this.cells[Math.floor(Math.random() * this.cells.length)] ?? 0;
      if (!lens) break;
      const [sx, sy] = project(lens.b, (cell % lens.map.w) + 0.5, Math.floor(cell / lens.map.w) + 0.5);
      if (sx > -40 && sy > -40 && sx < lens.width + 40 && sy < lens.height + lens.b.up * 2) break;
    }
    return { cell, x: Math.random(), y: Math.random(), at: now - (midway ? Math.random() * ms : 0), ms, seed: Math.random() };
  }

  private paint(now: number): void {
    const { ctx, canvas } = this;
    const lens = this.lens();
    if (!lens || document.hidden) return;
    // Um ponto e meio por pixel: ninguém conta os pixels de um floco.
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const [w, h] = [Math.round(lens.width * dpr), Math.round(lens.height * dpr)];
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, lens.width, lens.height);
    const kind = KINDS[this.weather];
    const size = Math.max(0.55, Math.min(1.5, lens.b.size / 52));
    ctx.lineCap = "round";
    const fade = Math.min(1, (now - this.born) / 900);
    for (let i = 0; i < this.flakes.length; i++) {
      let f = this.flakes[i]!;
      if (now - f.at > f.ms || f.cell >= lens.map.w * lens.map.h) this.flakes[i] = f = this.drop(now, false, lens);
      const t = Math.max(0, (now - f.at) / f.ms);
      const fall = kind.rest ? Math.min(1, t / (1 - kind.rest)) : t;
      const down = kind.rest ? Math.max(0, (t - 1 + kind.rest) / kind.rest) : 0;
      this.one(lens, f, t, fall, down, size, fade, kind.from);
    }
    ctx.globalAlpha = 1;
  }

  /** `t`: a vida inteira, de 0 a 1. `fall`: a queda. `down`: o tempo já no chão. */
  private one({ b, map, floor }: Lens, f: Flake, t: number, fall: number, down: number, size: number, fade: number, from: number): void {
    const { ctx } = this;
    const ground = floor(f.cell);
    const [x, y] = [(f.cell % map.w) + f.x, Math.floor(f.cell / map.w) + f.y];
    const turn = f.seed * Math.PI * 2;
    switch (this.weather) {
      case "neve": {
        const high = (1 - fall) * from;
        const sway = Math.sin(t * 9 + turn) * 0.28 * (1 - down);
        const [sx, sy] = project(b, x + sway + high * 0.06, y + sway * 0.4, ground + high);
        const r = (1.5 + f.seed * 1.7) * size * (1 + high * 0.04);
        ctx.globalAlpha = fade * Math.min(1, t * 8) * (1 - down) * 0.95;
        // Floco branco some no papel: o contorno a lápis é o que o desenha.
        ctx.fillStyle = "#fff";
        ctx.strokeStyle = `rgb(${PEN} / 0.5)`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        return;
      }
      case "chuva": {
        if (fall < 1) {
          const high = (1 - fall) * from;
          const [sx, sy] = project(b, x + high * 0.09, y, ground + high);
          const [ex, ey] = project(b, x + (high + 1.9) * 0.09, y, ground + high + 1.9);
          ctx.globalAlpha = fade * (0.4 + f.seed * 0.35);
          ctx.strokeStyle = `rgb(${PEN})`;
          ctx.lineWidth = 1.15 * size;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(ex, ey);
          ctx.stroke();
          return;
        }
        const [sx, sy] = project(b, x, y, ground);
        const r = (1 + down * 4.5) * size;
        ctx.globalAlpha = fade * (1 - down) * 0.5;
        ctx.strokeStyle = `rgb(${PEN})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(sx, sy, r, r * Math.max(0.35, 1 - b.up / b.size / 1.3), 0, 0, Math.PI * 2);
        ctx.stroke();
        return;
      }
      case "folhas": {
        const high = (1 - fall) * from;
        const sway = Math.sin(fall * 11 + turn) * 0.75 * (1 - fall * 0.5);
        const [sx, sy] = project(b, x + sway + high * 0.5, y + Math.cos(fall * 7 + turn) * 0.3, ground + high);
        const r = (5.2 + f.seed * 2.6) * size;
        ctx.save();
        ctx.globalAlpha = fade * Math.min(1, t * 6) * (1 - down ** 3) * 0.95;
        ctx.translate(sx, sy);
        ctx.rotate(turn + fall * (f.seed > 0.5 ? 9 : -9));
        // De lado a folha afina: é o que faz parecer que ela gira no ar.
        ctx.scale(1, 0.35 + 0.55 * Math.abs(Math.cos(fall * 8 + turn)));
        ctx.fillStyle = LEAVES[Math.floor(f.seed * LEAVES.length)]!;
        ctx.strokeStyle = `rgb(${PEN} / 0.55)`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-r, 0);
        ctx.quadraticCurveTo(0, -r * 0.85, r, 0);
        ctx.quadraticCurveTo(0, r * 0.85, -r, 0);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-r * 1.35, 0);
        ctx.lineTo(r * 0.5, 0);
        ctx.stroke();
        ctx.restore();
        return;
      }
      case "polen": {
        const [sx, sy] = project(b, x + Math.sin(t * 5 + turn) * 0.8, y + Math.cos(t * 4 + turn * 2) * 0.8, ground + 0.7 + f.seed * from + Math.sin(t * 6 + turn) * 0.5);
        const r = (1.9 + f.seed * 1.9) * size;
        ctx.globalAlpha = fade * Math.sin(Math.PI * t) * (0.8 + 0.2 * Math.sin(t * 30 + turn));
        ctx.fillStyle = "#ffe14a";
        ctx.strokeStyle = "rgb(168 112 0 / 0.75)";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        return;
      }
      case "brasas": {
        const high = t * from;
        const [sx, sy] = project(b, x + Math.sin(t * 7 + turn) * 0.35 * t, y, ground + high);
        const r = (2 + f.seed * 2) * size * (1 - t * 0.5);
        ctx.globalAlpha = fade * Math.min(1, t * 8) * (1 - t) * (0.75 + 0.25 * Math.sin(t * 60 + turn));
        ctx.fillStyle = t < 0.45 ? "#ffb02e" : "#e8502a";
        ctx.strokeStyle = "rgb(120 30 10 / 0.6)";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  }
}
