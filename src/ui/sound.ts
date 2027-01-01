/**
 * Sons da mesa, feitos na hora pelo navegador: nenhum arquivo para baixar.
 * Desligados até alguém pedir, e só naquele aparelho. Som nunca conta nada que a
 * tela da pessoa já não mostre: sai do mesmo que ela recebeu.
 */
import { useSyncExternalStore } from "react";
import type { EffectKind } from "../../shared/effects";
import type { Strike } from "../../shared/srd";

export type Cue = Strike | `fx:${EffectKind}` | "dados" | "acerto" | "falha" | "dano" | "cura" | "queda" | "levanta" | "morte" | "estavel" | "abre" | "fecha" | "revelar" | "sinal" | "vez" | "bilhete" | "cola" | "tique";
export type CueOptions = { /** Espera antes de tocar, em ms. */ wait?: number; /** Quando o golpe encosta, a partir do começo. */ hit?: number; /** Quantos dados. */ dice?: number };

/* ---------- escolha da pessoa ---------- */

const KEY = "mesa:sons";
const USUAL = 0.6;
const fns = new Set<() => void>();
const saved = (): number => {
  try {
    const v = Number(localStorage.getItem(KEY));
    return v > 0 && v <= 1 ? v : 0;
  } catch {
    return 0;
  }
};
/** 0 = desligado. */
let volume = saved();

export function setVolume(v: number): void {
  volume = v;
  try {
    localStorage.setItem(KEY, String(v));
  } catch {
    /* Vale só até fechar a aba. */
  }
  if (live) live.out.gain.value = v;
  if (v) wake();
  for (const fn of fns) fn();
}
export const setSound = (on: boolean): void => setVolume(on ? USUAL : 0);
export const useVolume = (): number =>
  useSyncExternalStore(
    (fn) => (fns.add(fn), () => fns.delete(fn)),
    () => volume,
  );

/* ---------- tocar ---------- */

let live: { ctx: AudioContext; out: GainNode } | null = null;
/** O áudio do aparelho, um só para os golpes e para o fundo do mapa. `start`: pode criar, porque a pessoa acabou de clicar. */
export function audio(start: boolean): AudioContext | null {
  if (!live) {
    if (!start) return null;
    const ctx = new AudioContext();
    const out = ctx.createGain();
    out.gain.value = volume;
    out.connect(ctx.destination);
    live = { ctx, out };
  }
  if (start && live.ctx.state === "suspended") void live.ctx.resume();
  return live.ctx;
}
/** O navegador só libera som depois de um clique ou tecla. */
function wake(): void {
  if (volume) audio(true);
}
if (typeof window !== "undefined") for (const type of ["pointerdown", "keydown"]) window.addEventListener(type, wake, { capture: true, passive: true });

export function play(cue: Cue, o: CueOptions = {}): void {
  // Ainda sem clique na página: melhor perder o som do que soltar todos juntos depois.
  if (!volume || live?.ctx.state !== "running") return;
  score(live.ctx, live.out, cue, live.ctx.currentTime + 0.01 + (o.wait ?? 0) / 1000, o);
}

/* ---------- instrumentos ---------- */

type Tone = { type?: OscillatorType; from: number; to?: number; ms: number; gain: number; attack?: number };
type Hiss = { from: number; to?: number; ms: number; gain: number; q?: number; type?: BiquadFilterType; attack?: number };

const noises = new WeakMap<BaseAudioContext, AudioBuffer>();
function noiseOf(ctx: BaseAudioContext): AudioBuffer {
  let b = noises.get(ctx);
  if (!b) {
    b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = b.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noises.set(ctx, b);
  }
  return b;
}

/** Serve ao vivo e em `OfflineAudioContext`, para dar para medir. */
export function score(ctx: BaseAudioContext, out: AudioNode, cue: Cue, t0: number, o: CueOptions = {}): void {
  const envelope = (t: number, ms: number, gain: number, attack: number): GainNode => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack / 1000);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    g.connect(out);
    return g;
  };
  /** Instantes em ms a partir de `t0`. */
  const tone = (at: number, { type = "sine", from, to = from, ms, gain, attack = 4 }: Tone): void => {
    const t = t0 + at / 1000;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + ms / 1000);
    osc.connect(envelope(t, ms, gain, attack));
    osc.start(t);
    osc.stop(t + ms / 1000 + 0.02);
  };
  const hiss = (at: number, { from, to = from, ms, gain, q = 1, type = "bandpass", attack = 4 }: Hiss): void => {
    const t = t0 + at / 1000;
    const src = ctx.createBufferSource();
    src.buffer = noiseOf(ctx);
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + ms / 1000);
    src.connect(f).connect(envelope(t, ms, gain, attack));
    src.start(t, Math.random() * 0.8);
    src.stop(t + ms / 1000 + 0.02);
  };
  const thud = (at: number, gain = 0.6, from = 150): void => {
    tone(at, { from, to: 48, ms: 170, gain });
    hiss(at, { type: "lowpass", from: 900, to: 200, ms: 60, gain: gain * 0.6 });
  };
  const tap = (at: number, gain: number, pitch = 1): void => {
    hiss(at, { from: 2600 * pitch, ms: 22, gain, q: 1.6, attack: 1 });
    tone(at, { type: "triangle", from: 980 * pitch, to: 520 * pitch, ms: 34, gain: gain * 0.5, attack: 1 });
  };
  const bells = (at: number, notes: readonly number[], step: number, ms: number, gain: number, type: OscillatorType = "sine"): void => notes.forEach((n, i) => tone(at + i * step, { type, from: n, ms, gain }));
  const hit = o.hit ?? 200;

  switch (cue) {
    case "dados": {
      const n = Math.min(5, o.dice ?? 1);
      // Os tempos são os da animação `throw`: bate a 68% e assenta a 100% de 820 ms.
      for (let i = 0; i < n; i++) {
        const pitch = 0.85 + Math.random() * 0.35;
        tap(60 + i * 38, 0.3, pitch * 1.1);
        tap(558 + i * 45, 1.3 / Math.sqrt(n), pitch);
        tap(700 + i * 45, 0.5 / Math.sqrt(n), pitch * 1.05);
        tap(800 + i * 45, 0.7 / Math.sqrt(n), pitch * 0.95);
      }
      return;
    }
    case "corte":
      hiss(hit - 110, { from: 900, to: 4600, ms: 150, gain: 0.5, q: 1.3, attack: 70 });
      hiss(hit, { type: "highpass", from: 3200, ms: 70, gain: 0.2 });
      return thud(hit, 0.28, 220);
    case "estocada":
      hiss(hit - 80, { from: 1800, to: 5600, ms: 100, gain: 0.42, q: 1.8, attack: 60 });
      return tone(hit, { type: "triangle", from: 520, to: 150, ms: 70, gain: 0.34 });
    case "impacto":
      hiss(hit - 120, { from: 400, to: 1200, ms: 140, gain: 0.3, attack: 90 });
      return thud(hit, 0.7);
    case "mordida":
      tap(hit - 10, 0.6, 0.55);
      tap(hit + 60, 0.7, 0.42);
      return thud(hit + 60, 0.25, 180);
    case "garra":
      for (let i = 0; i < 3; i++) hiss(hit - 70 + i * 48, { from: 1500, to: 4800, ms: 95, gain: 1, q: 1.4, attack: 30 });
      return;
    case "flecha":
      tone(150, { type: "triangle", from: 460, to: 170, ms: 130, gain: 0.4, attack: 1 });
      hiss(150, { from: 3400, to: 1500, ms: Math.max(80, hit - 150), gain: 0.16, q: 2, attack: 20 });
      tap(hit, 0.45, 0.5);
      return thud(hit, 0.3, 200);
    case "arremesso":
      hiss(150, { from: 700, to: 1700, ms: Math.max(80, hit - 150), gain: 0.3, attack: 40 });
      tap(hit, 0.4, 0.6);
      return thud(hit, 0.35, 190);
    case "magia":
      bells(70, [784, 988, 1175, 1568], 42, 190, 0.15);
      hiss(hit, { from: 5200, to: 900, ms: 260, gain: 0.26, q: 0.8 });
      return tone(hit, { from: 700, to: 180, ms: 240, gain: 0.3 });
    case "sopro":
      hiss(100, { type: "lowpass", from: 500, to: 2600, ms: 1000, gain: 1.1, q: 0.7, attack: 160 });
      return hiss(160, { from: 1100, to: 420, ms: 900, gain: 0.7, attack: 200 });
    case "acerto":
      return bells(0, [523, 659, 784, 1047], 75, 320, 0.24, "triangle");
    case "falha":
      return bells(0, [311, 262, 196], 130, 240, 0.26, "triangle");
    case "dano":
      thud(0, 0.55, 170);
      return hiss(0, { from: 1700, to: 600, ms: 80, gain: 0.22 });
    case "cura":
      return bells(0, [523, 784, 1047], 80, 420, 0.16);
    case "queda":
      hiss(0, { from: 1500, to: 320, ms: 210, gain: 0.22, attack: 60 });
      thud(200, 0.6, 120);
      return tap(300, 0.16, 0.5);
    case "levanta":
      return bells(0, [392, 523, 659], 90, 260, 0.18, "triangle");
    case "morte":
      for (const [n, gain] of [[110, 0.42], [165, 0.2], [277, 0.12]] as const) tone(0, { from: n, ms: 1900, gain, attack: 8 });
      return;
    case "estavel":
      return bells(0, [330, 415, 494], 60, 700, 0.15);
    case "abre":
      // Madeira que range: três puxões tortos, cada um mais agudo.
      for (const [at, from, to] of [[0, 92, 128], [150, 104, 156], [310, 120, 188]] as const) tone(at, { type: "sawtooth", from, to, ms: 150, gain: 0.085, attack: 40 });
      return thud(470, 0.3, 130);
    case "fecha":
      tone(0, { type: "sawtooth", from: 150, to: 96, ms: 140, gain: 0.08, attack: 30 });
      thud(150, 0.65, 140);
      return tap(165, 0.3, 0.45);
    case "revelar":
      // Lápis no papel.
      for (let i = 0; i < 6; i++) hiss(i * 88, { from: i % 2 ? 2300 : 3100, ms: 78, gain: 0.5, q: 1.2, attack: 24 });
      return;
    case "sinal":
      tone(0, { from: 880, ms: 110, gain: 0.3 });
      return tone(120, { from: 1175, ms: 200, gain: 0.3 });
    case "vez":
      tone(0, { from: 659, ms: 520, gain: 0.3 });
      tone(0, { from: 1318, ms: 300, gain: 0.08 });
      return tone(170, { from: 988, ms: 760, gain: 0.3 });
    case "cola":
      hiss(0, { from: 1400, to: 3600, ms: 60, gain: 0.3, attack: 8 });
      return tap(70, 0.4, 0.8);
    case "tique":
      tap(0, 0.5, 1.4);
      return tap(240, 0.42, 1.1);
    case "bilhete":
      for (const at of [0, 70, 165]) hiss(at, { from: 5200, to: 2800, ms: 60, gain: 0.17, attack: 10 });
      return tone(210, { from: 784, ms: 320, gain: 0.2 });
    case "fx:fogo":
      hiss(80, { type: "lowpass", from: 420, to: 2400, ms: 540, gain: 0.9, q: 0.8, attack: 90 });
      hiss(hit, { from: 1800, to: 520, ms: 340, gain: 0.65, q: 0.9, attack: 20 });
      return thud(hit, 0.42, 170);
    case "fx:gelo":
      bells(70, [1568, 2093, 2637], 36, 220, 0.13);
      hiss(hit, { type: "highpass", from: 3600, to: 1800, ms: 260, gain: 0.28, attack: 10 });
      return bells(hit, [2349, 1760], 45, 240, 0.14, "triangle");
    case "fx:raio":
      hiss(Math.max(40, hit - 90), { type: "highpass", from: 4200, to: 1200, ms: 160, gain: 0.55, attack: 5 });
      tone(hit, { type: "sawtooth", from: 920, to: 180, ms: 180, gain: 0.18, attack: 2 });
      return hiss(hit + 35, { from: 2800, to: 600, ms: 210, gain: 0.45, q: 1.4 });
    case "fx:trovao":
      thud(hit, 0.85, 130);
      tone(hit, { from: 110, to: 42, ms: 460, gain: 0.45, attack: 6 });
      return hiss(hit, { type: "lowpass", from: 950, to: 180, ms: 420, gain: 0.65, attack: 14 });
    case "fx:acido":
      for (let i = 0; i < 4; i++) tone(hit + i * 52, { from: 380 + i * 95, to: 620 + i * 80, ms: 70, gain: 0.14, attack: 8 });
      return hiss(hit, { from: 3600, to: 1600, ms: 380, gain: 0.34, q: 1.8, attack: 20 });
    case "fx:veneno":
      hiss(80, { from: 900, to: 420, ms: 480, gain: 0.5, q: 1.3, attack: 110 });
      return tone(hit, { type: "triangle", from: 260, to: 145, ms: 320, gain: 0.22, attack: 30 });
    case "fx:radiante":
      bells(40, [523, 659, 784, 1047, 1319], 45, 420, 0.14);
      return tone(hit, { type: "triangle", from: 880, to: 1319, ms: 360, gain: 0.16, attack: 25 });
    case "fx:necrotico":
      tone(40, { type: "sawtooth", from: 196, to: 98, ms: 460, gain: 0.12, attack: 55 });
      hiss(hit, { from: 1100, to: 280, ms: 360, gain: 0.32, q: 1.1, attack: 40 });
      return tone(hit, { from: 147, to: 73, ms: 380, gain: 0.28, attack: 20 });
    case "fx:psiquico":
      tone(40, { from: 587, to: 622, ms: 340, gain: 0.16, attack: 30 });
      tone(110, { from: 554, to: 440, ms: 360, gain: 0.15, attack: 35 });
      return bells(hit, [932, 831, 698], 55, 280, 0.12);
    case "fx:energia":
      bells(60, [784, 988, 1175, 1568], 38, 200, 0.15);
      hiss(hit, { from: 4800, to: 900, ms: 240, gain: 0.25, q: 0.9 });
      return tone(hit, { from: 680, to: 190, ms: 230, gain: 0.28 });
    case "fx:cura":
      bells(30, [523, 659, 784, 1047], 68, 440, 0.15);
      return bells(140, [1047, 1319], 85, 420, 0.1);
    case "fx:escudo":
      tone(40, { type: "triangle", from: 440, to: 880, ms: 260, gain: 0.22, attack: 12 });
      return bells(hit, [880, 1175, 1760], 35, 340, 0.14);
    case "fx:natureza":
      hiss(50, { from: 1800, to: 900, ms: 360, gain: 0.36, q: 1.5, attack: 60 });
      thud(hit, 0.34, 155);
      return bells(hit, [392, 494, 587], 60, 300, 0.14, "triangle");
    case "fx:portal":
      hiss(40, { from: 600, to: 3200, ms: 420, gain: 0.34, q: 1.8, attack: 90 });
      return bells(90, [440, 659, 988, 1319], 55, 360, 0.13);
    case "fx:ilusao":
      bells(40, [1047, 1245, 1568, 1865], 50, 320, 0.12);
      return hiss(80, { from: 4200, to: 2200, ms: 300, gain: 0.16, q: 2.2, attack: 40 });
    case "fx:visao":
      tone(40, { from: 1175, to: 1760, ms: 240, gain: 0.18, attack: 10 });
      return bells(160, [1760, 2349], 90, 360, 0.12);
    case "fx:mutacao":
      tone(40, { type: "triangle", from: 294, to: 784, ms: 360, gain: 0.2, attack: 30 });
      return bells(hit, [587, 784, 1175], 55, 280, 0.13);
    case "fx:furia":
      thud(30, 0.72, 145);
      hiss(50, { from: 500, to: 2200, ms: 300, gain: 0.48, q: 0.9, attack: 50 });
      return tone(90, { type: "sawtooth", from: 130, to: 240, ms: 280, gain: 0.15, attack: 35 });
    case "fx:musica":
      bells(20, [523, 659, 784, 988, 1047], 62, 380, 0.15, "triangle");
      return bells(120, [784, 1047], 80, 360, 0.11);
  }
}
