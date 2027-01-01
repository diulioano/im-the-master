/**
 * O som de fundo do mapa, feito na hora como os outros: chuva, vento, mar, fogueira e caverna.
 * Tem volume próprio e nasce desligado em cada aparelho: numa chamada de voz, o vento entra no microfone.
 */
import { useSyncExternalStore } from "react";
import type { Bed } from "../../shared/weather";
import { audio } from "./sound";

const KEY = "mesa:ambiente";
export const AMBIENCE_USUAL = 0.5;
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
let level = saved();
let want: readonly Bed[] = [];

export function setAmbience(v: number): void {
  level = v;
  try {
    localStorage.setItem(KEY, String(v));
  } catch {
    /* Vale só até fechar a aba. */
  }
  sync(true);
  for (const fn of fns) fn();
}
export const useAmbience = (): number =>
  useSyncExternalStore(
    (fn) => (fns.add(fn), () => fns.delete(fn)),
    () => level,
  );
/** O que o mapa aberto pede. */
export function setBeds(beds: readonly Bed[]): void {
  want = beds;
  sync(false);
}

/* ---------- ligar e desligar ---------- */

const FADE_S = 1.8;
/** Medido: no volume cheio o fundo fica uns 20 dB abaixo do pico de um golpe. */
const LOUD = 1.5;
/** De quanto em quanto tempo se combina o que vem: em aba escondida o navegador só acorda uma vez por segundo. */
const AHEAD_S = 2.6;
type Playing = { gain: GainNode; layer: Layer; until: number };
const playing = new Map<Bed, Playing>();
let bus: GainNode | null = null;
let timer = 0;

/** `gesture`: a pessoa acabou de clicar, e o navegador deixa começar. */
function sync(gesture: boolean): void {
  const list = level ? want : [];
  if (!list.length && !playing.size) return;
  const ctx = audio(gesture && list.length > 0);
  if (!ctx) return;
  if (!bus) {
    bus = ctx.createGain();
    bus.gain.value = level * LOUD;
    bus.connect(ctx.destination);
  }
  if (level) bus.gain.setTargetAtTime(level * LOUD, ctx.currentTime, 0.08);
  for (const [bed, p] of playing) {
    if (list.includes(bed)) continue;
    playing.delete(bed);
    p.gain.gain.setTargetAtTime(0, ctx.currentTime, FADE_S / 4);
    window.setTimeout(() => (p.layer.stop(), p.gain.disconnect()), FADE_S * 1000);
  }
  for (const bed of list) {
    if (playing.has(bed)) continue;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(1, ctx.currentTime + FADE_S);
    gain.connect(bus);
    playing.set(bed, { gain, layer: lay(ctx, gain, bed, ctx.currentTime), until: ctx.currentTime });
  }
  clearInterval(timer);
  if (!playing.size) return;
  const feed = () => {
    for (const p of playing.values()) {
      const to = ctx.currentTime + AHEAD_S;
      p.layer.more?.(Math.max(p.until, ctx.currentTime), to);
      p.until = to;
    }
  };
  feed();
  timer = window.setInterval(feed, 900);
}
if (typeof window !== "undefined") for (const type of ["pointerdown", "keydown"]) window.addEventListener(type, () => level > 0 && want.length > 0 && (!playing.size || audio(false)?.state !== "running") && sync(true), { capture: true, passive: true });

/* ---------- os fundos ---------- */

type Layer = { stop: () => void; /** Os sons soltos entre dois instantes: estalos, pingos. */ more?: (from: number, to: number) => void };

const noises = new WeakMap<BaseAudioContext, AudioBuffer>();
/** Seis segundos: mais curto, o ouvido percebe a volta. */
function noiseOf(ctx: BaseAudioContext): AudioBuffer {
  let b = noises.get(ctx);
  if (!b) {
    b = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate);
    const data = b.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noises.set(ctx, b);
  }
  return b;
}

/** Serve ao vivo e em `OfflineAudioContext`, para dar para medir. */
export function lay(ctx: BaseAudioContext, out: AudioNode, bed: Bed, t0: number): Layer {
  const running: AudioScheduledSourceNode[] = [];
  /** Chiado contínuo passado por um filtro. */
  const wash = (type: BiquadFilterType, freq: number, q: number, gain: number): { f: BiquadFilterNode; g: GainNode } => {
    const src = ctx.createBufferSource();
    src.buffer = noiseOf(ctx);
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(f).connect(g).connect(out);
    src.start(t0, Math.random() * 5);
    running.push(src);
    return { f, g };
  };
  /** Vai e vem devagar. Dois com períodos que não batem parecem acaso. */
  const drift = (param: AudioParam, seconds: number, by: number): void => {
    const osc = ctx.createOscillator();
    osc.frequency.value = 1 / seconds;
    const g = ctx.createGain();
    g.gain.value = by;
    osc.connect(g).connect(param);
    osc.start(t0);
    running.push(osc);
  };
  const burst = (at: number, ms: number, gain: number, freq: number, q: number, to: AudioNode = out): void => {
    const src = ctx.createBufferSource();
    src.buffer = noiseOf(ctx);
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + ms / 1000);
    src.connect(f).connect(g).connect(to);
    src.start(at, Math.random() * 5);
    src.stop(at + ms / 1000 + 0.02);
  };
  /** Acasos espalhados no tempo, em média `rate` por segundo. */
  const scatter = (rate: number, fn: (at: number) => void) => (from: number, to: number) => {
    for (let at = from - Math.log(1 - Math.random()) / rate; at < to; at -= Math.log(1 - Math.random()) / rate) fn(at);
  };
  const stop = () => {
    for (const s of running) s.stop();
  };

  switch (bed) {
    case "chuva": {
      const near = wash("highpass", 1400, 0.4, 0.05);
      drift(near.g.gain, 11, 0.012);
      wash("lowpass", 420, 0.3, 0.07);
      return { stop, more: scatter(9, (at) => burst(at, 18 + Math.random() * 30, 0.05 + Math.random() * 0.09, 1800 + Math.random() * 3200, 5)) };
    }
    case "vento": {
      const low = wash("bandpass", 380, 1.1, 0.2);
      drift(low.f.frequency, 13, 170);
      drift(low.f.frequency, 5.3, 60);
      drift(low.g.gain, 8.7, 0.11);
      // O assobio na fresta, quase sempre calado.
      const thin = wash("bandpass", 1050, 9, 0.05);
      drift(thin.f.frequency, 9.1, 260);
      drift(thin.g.gain, 17, 0.05);
      return { stop };
    }
    case "mar": {
      const body = wash("lowpass", 360, 0.4, 0.2);
      drift(body.g.gain, 9.5, 0.12);
      drift(body.f.frequency, 9.5, 150);
      const foam = wash("bandpass", 2100, 0.5, 0.045);
      drift(foam.g.gain, 9.5, 0.035);
      drift(foam.g.gain, 14.3, 0.012);
      return { stop };
    }
    case "fogueira": {
      const bed = wash("lowpass", 210, 0.5, 0.17);
      drift(bed.g.gain, 2.9, 0.04);
      wash("bandpass", 900, 0.6, 0.016);
      const small = scatter(7, (at) => burst(at, 6 + Math.random() * 14, 0.08 + Math.random() * 0.2, 1500 + Math.random() * 3000, 1.4));
      const big = scatter(0.55, (at) => (burst(at, 34, 0.5, 900 + Math.random() * 700, 1.1), burst(at + 0.05 + Math.random() * 0.05, 18, 0.3, 2200, 1.4)));
      return { stop, more: (a, b) => (small(a, b), big(a, b)) };
    }
    case "caverna": {
      const air = wash("lowpass", 130, 0.9, 0.34);
      drift(air.g.gain, 12.7, 0.12);
      wash("bandpass", 520, 1.4, 0.014);
      // O pingo volta das paredes, cada vez mais longe.
      const wet = ctx.createGain();
      const echo = ctx.createDelay(1);
      echo.delayTime.value = 0.31;
      const back = ctx.createGain();
      back.gain.value = 0.46;
      const dull = ctx.createBiquadFilter();
      dull.type = "lowpass";
      dull.frequency.value = 1700;
      wet.connect(out);
      wet.connect(echo);
      echo.connect(dull).connect(back).connect(echo);
      back.connect(out);
      const drop = (at: number) => {
        const from = 760 + Math.random() * 700;
        const osc = ctx.createOscillator();
        osc.frequency.setValueAtTime(from, at);
        osc.frequency.exponentialRampToValueAtTime(from * 1.7, at + 0.05);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(0.1 + Math.random() * 0.1, at + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.13);
        osc.connect(g).connect(wet);
        osc.start(at);
        osc.stop(at + 0.15);
      };
      return { stop, more: scatter(0.4, drop) };
    }
  }
}
