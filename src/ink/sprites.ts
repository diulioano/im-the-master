/** Os recortes: cada peça é uma lista de formas desenhadas à mão. Unidade: 100 = um quadrado do mapa. */
import type { CharacterSummary } from "../../shared/character";
import { ellipse as el, hash, ink, line, pathLines, pencil, poly, rng, trace, type Line } from "./ink";
import { C } from "./colors";

export type Shape = { l: Line; fill?: string | undefined; ink?: number; gap?: number; angle?: number; color?: string; tint?: number };
/** `h` é a altura em pé; os pés ficam em (w/2, h). */
export type Sprite = { w: number; h: number; shapes: Shape[] };

const p = (d: string): Line => pathLines(d)[0] ?? [];
const f = (l: Line, fill: string, o: Partial<Shape> = {}): Shape => ({ l, fill, ...o });
const s = (l: Line, width = 2.6, color?: string): Shape => ({ l, ink: width, ...(color ? { color } : {}) });
const dot = (x: number, y: number, r = 2.2, color = C.pen as string): Shape => ({ l: el(x, y, r), fill: color, tint: 1, ink: 0 });
const eyes = (x: number, y: number, gap = 14, r = 2.4): Shape[] => [dot(x - gap / 2, y, r), dot(x + gap / 2, y, r)];
const move = (shapes: Shape[], dx: number, dy: number, k = 1): Shape[] => shapes.map((q) => ({ ...q, l: q.l.map(([x, y]) => [x * k + dx, y * k + dy] as const) }));
const mirror = (shapes: Shape[], cx: number): Shape[] => shapes.map((q) => ({ ...q, l: q.l.map(([x, y]) => [2 * cx - x, y] as const) }));

const K = {
  steel: "#9fb0c8", gold: "#f2c230", wood: "#b0713a", dark: "#6d4a2f", leaf: "#3f9b52", moss: "#7fae3c", bone: "#efe6cf", red: "#e23b3b",
  stone: "#9aa1ad", fire: "#f7922a", purple: "#7a4fd0", ice: "#9fd8ee", snow: "#e9f3fb", cloth: "#d8c7a3", black: "#4a4f66", pink: "#f0a3b1",
};
const SKINS = ["#f4c9a4", "#e3a878", "#c68454", "#8f5a38", "#f0b893"];
const HAIRS = ["#5a3a24", "#2f2a35", "#d98b2b", "#e8c75a", "#a8492a", "#8a8f9c"];

/* ---------- personagens: raça + classe + cor da ficha ---------- */

type Pose = { head: number; top: number; hem: number; half: number; foot: number; k: number };
const POSES: Record<CharacterSummary["race"], Pose> = {
  humano: { head: 40, top: 60, hem: 106, half: 19, foot: 126, k: 1 },
  elfo: { head: 38, top: 58, hem: 106, half: 16, foot: 126, k: 1.02 },
  meioelfo: { head: 39, top: 59, hem: 106, half: 17, foot: 126, k: 1 },
  meioorc: { head: 40, top: 58, hem: 106, half: 24, foot: 126, k: 1.06 },
  draconato: { head: 40, top: 60, hem: 106, half: 22, foot: 126, k: 1.05 },
  tiefling: { head: 40, top: 60, hem: 106, half: 17, foot: 126, k: 1.02 },
  anao: { head: 52, top: 70, hem: 110, half: 26, foot: 126, k: 0.86 },
  halfling: { head: 44, top: 64, hem: 107, half: 18, foot: 126, k: 0.76 },
  gnomo: { head: 46, top: 66, hem: 108, half: 18, foot: 126, k: 0.72 },
};

const sword = (x: number, y: number, len = 44): Shape[] => [f(poly(x - 3, y - 6, x - 3, y - len, x, y - len - 8, x + 3, y - len, x + 3, y - 6), K.steel, { ink: 2 }), s(line(x - 9, y - 6, x + 9, y - 6), 3.4), s(line(x, y - 6, x, y + 5), 3.6)];
const dagger = (x: number, y: number): Shape[] => sword(x, y, 20);
const staff = (x: number, y: number, top: number): Shape[] => [f(poly(x - 2.4, top, x + 2.4, top, x + 2, y + 34, x - 2, y + 34), K.wood, { ink: 2 })];
const axe = (x: number, y: number): Shape[] => [...staff(x, y - 6, y - 52), f(p(`M${x} ${y - 54} C${x + 12} ${y - 64} ${x + 24} ${y - 56} ${x + 22} ${y - 38} C${x + 14} ${y - 42} ${x + 8} ${y - 40} ${x} ${y - 34} Z`), K.steel), f(p(`M${x} ${y - 54} C${x - 10} ${y - 60} ${x - 18} ${y - 54} ${x - 17} ${y - 40} C${x - 10} ${y - 42} ${x - 6} ${y - 40} ${x} ${y - 36} Z`), K.steel)];
const mace = (x: number, y: number): Shape[] => [...staff(x, y - 20, y - 30), f(el(x, y - 36, 9), K.steel), s(line(x - 9, y - 36, x + 9, y - 36), 1.8), s(line(x, y - 46, x, y - 27), 1.8)];
const shield = (x: number, y: number, color: string): Shape[] => [f(p(`M${x - 14} ${y - 16} Q${x} ${y - 22} ${x + 14} ${y - 16} C${x + 15} ${y + 4} ${x + 8} ${y + 14} ${x} ${y + 20} C${x - 8} ${y + 14} ${x - 15} ${y + 4} ${x - 14} ${y - 16} Z`), color, { angle: 0.8 }), s(line(x, y - 17, x, y + 15), 1.8), s(line(x - 12, y - 4, x + 12, y - 4), 1.8)];
const bow = (x: number, y: number): Shape[] => [s(p(`M${x - 4} ${y - 34} C${x + 18} ${y - 22} ${x + 18} ${y + 18} ${x - 4} ${y + 30}`), 4, K.dark), s(p(`M${x - 4} ${y - 34} C${x + 18} ${y - 22} ${x + 18} ${y + 18} ${x - 4} ${y + 30}`), 1.4), s(line(x - 4, y - 34, x - 4, y + 30), 1.2)];

export function doll(c: CharacterSummary): Sprite {
  const pose = POSES[c.race];
  const seed = rng(hash(c.name, c.race));
  const skin = c.race === "meioorc" ? "#93b07a" : c.race === "draconato" ? c.color : c.race === "tiefling" ? "#d2707a" : SKINS[Math.floor(seed() * SKINS.length)]!;
  const hair = HAIRS[Math.floor(seed() * HAIRS.length)]!;
  const { head: hy, top, hem, half, foot } = pose;
  const main = c.color;
  const R = 20;
  const left = [50 - half - 13, top + 27] as const;
  const right = [50 + half + 13, top + 25] as const;
  const back: Shape[] = [];
  const body: Shape[] = [];
  const front: Shape[] = [];
  const hat: Shape[] = [];
  const bare = c.cls === "barbaro" || c.cls === "monge";
  const metal = c.cls === "guerreiro" || c.cls === "paladino";
  const robe = c.cls === "mago" || c.cls === "bruxo" || c.cls === "feiticeiro" || c.cls === "clerigo" || c.cls === "druida";

  if (c.race === "tiefling") back.push(s(p(`M${50 + half - 4} ${hem - 8} C${84} ${hem} ${92} ${hem - 14} ${88} ${hem - 26}`), 3.6), f(poly(88, hem - 26, 82, hem - 30, 90, hem - 38, 95, hem - 28), skin, { ink: 1.8 }));
  if (c.race === "draconato") back.push(f(p(`M${50 + half - 8} ${hem - 20} C${88} ${hem - 6} ${96} ${hem + 12} ${90} ${foot} C${84} ${foot - 6} ${74} ${foot - 8} ${50 + half - 14} ${hem} Z`), skin));
  if (c.cls === "paladino" || c.cls === "patrulheiro" || c.cls === "ladino") back.push(f(p(`M${50 - half + 2} ${top + 2} C${50 - half - 14} ${top + 30} ${50 - half - 14} ${hem} ${50 - half - 8} ${hem + 10} L${50 + half + 8} ${hem + 10} C${50 + half + 14} ${hem} ${50 + half + 14} ${top + 30} ${50 + half - 2} ${top + 2} Z`), c.cls === "paladino" ? main : K.black, { angle: 1.4 }));
  if (c.cls === "patrulheiro") back.push(f(poly(68, top - 14, 77, top - 10, 66, top + 16, 58, top + 12), K.wood), s(line(72, top - 14, 78, top - 26), 1.8), s(line(76, top - 10, 84, top - 22), 1.8));

  // pernas e botas
  const boot = c.race === "halfling" ? skin : K.dark;
  body.push(f(poly(50 - 13, hem - 4, 50 - 3, hem - 4, 50 - 4, foot - 5, 50 - 13, foot - 5), robe ? main : K.black), f(poly(50 + 3, hem - 4, 50 + 13, hem - 4, 50 + 13, foot - 5, 50 + 4, foot - 5), robe ? main : K.black));
  body.push(f(p(`M34 ${foot - 1} C33 ${foot - 9} 40 ${foot - 11} 46 ${foot - 9} L47 ${foot - 1} Z`), boot), f(p(`M66 ${foot - 1} C67 ${foot - 9} 60 ${foot - 11} 54 ${foot - 9} L53 ${foot - 1} Z`), boot));
  // tronco e braços
  const sleeve = bare ? skin : metal ? K.steel : main;
  const arm = (x: number, [hx, hyy]: readonly [number, number]): Shape[] => [f(p(`M${x} ${top + 4} Q${hx} ${top + 6} ${hx - 5} ${hyy} L${hx + 5} ${hyy + 2} Q${hx + (x < 50 ? 8 : -8)} ${top + 22} ${x + (x < 50 ? 5 : -5)} ${top + 18} Z`), sleeve), f(el(hx, hyy + 2, 5.5), skin, { ink: 2.2 })];
  body.push(...arm(50 - half + 3, left), ...arm(50 + half - 3, right));
  const flare = robe ? 9 : 2;
  body.push(f(p(`M${50 - half} ${top + 2} Q50 ${top - 5} ${50 + half} ${top + 2} L${50 + half + flare} ${robe ? foot - 9 : hem} Q50 ${(robe ? foot - 9 : hem) + 5} ${50 - half - flare} ${robe ? foot - 9 : hem} Z`), bare ? skin : metal ? K.steel : main));
  if (bare) body.push(f(p(`M${50 - half - 1} ${hem - 22} L${50 + half + 1} ${hem - 22} L${50 + half + 3} ${hem} Q50 ${hem + 5} ${50 - half - 3} ${hem} Z`), main));
  body.push(s(line(50 - half + 1, hem - 22, 50 + half - 1, hem - 22), 3.4));
  if (metal) body.push(f(p(`M${50 - 11} ${top + 1} L${50 + 11} ${top + 1} L${50 + 13} ${hem + 1} Q50 ${hem + 6} ${50 - 13} ${hem + 1} Z`), main, { angle: 1.3 }));
  if (c.cls === "clerigo" || c.cls === "paladino") body.push(f(el(50, top + 14, 6), K.gold, { ink: 2 }), s(line(50, top + 5, 50, top + 23), 1.6), s(line(41, top + 14, 59, top + 14), 1.6));
  if (c.cls === "monge") body.push(s(line(50 - half + 2, top + 2, 50 + half - 6, hem - 22), 5, main), s(line(50 - half + 2, top + 2, 50 + half - 6, hem - 22), 1.6));
  if (c.cls === "barbaro") body.push(f(p(`M${50 - half - 5} ${top + 10} L${50 - half + 2} ${top - 4} L${50 + half - 2} ${top - 4} L${50 + half + 5} ${top + 10} L${50 + half - 5} ${top + 6} L${50 + 8} ${top + 13} L50 ${top + 7} L42 ${top + 13} L${50 - half + 5} ${top + 6} Z`), K.dark));

  // orelhas, rosto, cabelo
  const pointy = c.race === "elfo" ? 20 : c.race === "meioelfo" ? 12 : c.race === "gnomo" ? 15 : c.race === "tiefling" ? 12 : c.race === "meioorc" ? 11 : 0;
  if (pointy) for (const d of [-1, 1]) back.push(f(poly(50 + d * (R - 3), hy - 3, 50 + d * (R + pointy), hy - 10, 50 + d * (R - 2), hy + 7), skin));
  else if (c.race !== "draconato") for (const d of [-1, 1]) back.push(f(el(50 + d * R, hy + 1, 5, 6), skin));
  if (c.race === "draconato") {
    for (const d of [-1, 1]) back.push(f(p(`M${50 + d * 9} ${hy - 14} C${50 + d * 14} ${hy - 26} ${50 + d * 22} ${hy - 30} ${50 + d * 31} ${hy - 30} C${50 + d * 25} ${hy - 24} ${50 + d * 22} ${hy - 18} ${50 + d * 18} ${hy - 9} Z`), K.black), f(poly(50 + d * 18, hy - 2, 50 + d * 31, hy - 6, 50 + d * 25, hy + 1, 50 + d * 31, hy + 7, 50 + d * 18, hy + 9), skin));
    front.push(f(el(50, hy, R + 1, R - 1), skin), f(p(`M34 ${hy + 4} C34 ${hy - 6} 66 ${hy - 6} 66 ${hy + 4} C68 ${hy + 18} 58 ${hy + 24} 50 ${hy + 24} C42 ${hy + 24} 32 ${hy + 18} 34 ${hy + 4} Z`), skin, { angle: 0.7 }), dot(45, hy + 7, 1.6), dot(55, hy + 7, 1.6), s(p(`M38 ${hy + 14} Q50 ${hy + 21} 62 ${hy + 14}`), 2), f(poly(41, hy + 16, 45, hy + 17, 43, hy + 22), K.bone, { ink: 1.4 }), f(poly(59, hy + 16, 55, hy + 17, 57, hy + 22), K.bone, { ink: 1.4 }), ...eyes(50, hy - 5, 20));
  } else {
    front.push(f(el(50, hy, R, R - 1), skin), ...eyes(50, hy + 2, 15), s(p(`M44 ${hy + 10} Q50 ${hy + 14} 56 ${hy + 10}`), 2));
    if (c.race !== "gnomo") front.push(s(p(`M50 ${hy + 3} Q53 ${hy + 7} 49 ${hy + 7}`), 1.6));
    else front.push(f(el(50, hy + 6, 5, 4), skin, { ink: 2 }));
    const hairTop = `M${50 - R - 1} ${hy + 2} C${50 - R - 3} ${hy - 22} ${50 + R + 3} ${hy - 22} ${50 + R + 1} ${hy + 2} C${50 + 12} ${hy - 10} ${50 + 2} ${hy - 6} ${50 - 4} ${hy - 11} C${50 - 8} ${hy - 6} ${50 - 14} ${hy - 6} ${50 - R - 1} ${hy + 2} Z`;
    if (c.cls !== "monge") front.push(f(p(hairTop), hair, { gap: 2.6 }));
    if (c.race === "elfo") back.push(f(p(`M30 ${hy - 6} C24 ${hy + 20} 28 ${top + 14} 34 ${top + 16} L66 ${top + 16} C72 ${top + 14} 76 ${hy + 20} 70 ${hy - 6} Z`), hair, { angle: 1.5 }));
    if (c.race === "anao") front.push(f(p(`M31 ${hy + 4} C30 ${hy + 30} 42 ${hy + 40} 50 ${hy + 44} C58 ${hy + 40} 70 ${hy + 30} 69 ${hy + 4} C62 ${hy + 12} 56 ${hy + 9} 50 ${hy + 9} C44 ${hy + 9} 38 ${hy + 12} 31 ${hy + 4} Z`), hair, { angle: 1.4, gap: 2.6 }), s(line(44, hy + 16, 56, hy + 16), 2), s(p(`M42 ${hy + 24} Q46 ${hy + 32} 50 ${hy + 34}`), 1.6), s(p(`M58 ${hy + 24} Q54 ${hy + 32} 50 ${hy + 34}`), 1.6));
    if (c.race === "halfling") for (let i = 0; i < 6; i++) front.push(f(el(32 + i * 7.2, hy - 14 - Math.sin((i / 5) * Math.PI) * 6, 6), hair, { ink: 1.8 }));
    if (c.race === "gnomo") front.push(f(p(`M42 ${hy + 9} C34 ${hy + 8} 32 ${hy + 16} 28 ${hy + 14} C32 ${hy + 22} 44 ${hy + 18} 50 ${hy + 11} C56 ${hy + 18} 68 ${hy + 22} 72 ${hy + 14} C68 ${hy + 16} 66 ${hy + 8} 58 ${hy + 9} Z`), hair, { ink: 2 }));
    if (c.race === "meioorc") front.push(f(poly(42, hy + 13, 46, hy + 13, 43, hy + 5), K.bone, { ink: 1.6 }), f(poly(58, hy + 13, 54, hy + 13, 57, hy + 5), K.bone, { ink: 1.6 }));
    if (c.race === "tiefling") for (const d of [-1, 1]) hat.push(f(p(`M${50 + d * 8} ${hy - 15} C${50 + d * 14} ${hy - 32} ${50 + d * 30} ${hy - 32} ${50 + d * 30} ${hy - 16} C${50 + d * 24} ${hy - 24} ${50 + d * 18} ${hy - 20} ${50 + d * 17} ${hy - 10} Z`), K.black));
  }

  // o que a classe carrega
  const [lx, ly] = left;
  const [rx, ry] = right;
  switch (c.cls) {
    case "barbaro": front.push(...axe(rx, ry + 6), s(line(36, hy + 4, 43, hy + 9), 2.6, K.red), s(line(64, hy + 4, 57, hy + 9), 2.6, K.red)); break;
    case "guerreiro": front.push(...sword(rx, ry), ...shield(lx, ly, main)); hat.push(f(p(`M${50 - R - 2} ${hy} C${50 - R - 3} ${hy - 26} ${50 + R + 3} ${hy - 26} ${50 + R + 2} ${hy} L${50 + R - 4} ${hy - 3} Q50 ${hy - 11} ${50 - R + 4} ${hy - 3} Z`), K.steel), s(line(50, hy - 8, 50, hy + 4), 4), f(p(`M50 ${hy - 20} C54 ${hy - 36} 70 ${hy - 34} 74 ${hy - 20} C66 ${hy - 26} 58 ${hy - 22} 50 ${hy - 16} Z`), main)); break;
    case "paladino": front.push(...sword(rx, ry, 48), ...shield(lx, ly, K.gold)); hat.push(f(p(`M${50 - R - 1} ${hy - 4} C${50 - R} ${hy - 24} ${50 + R} ${hy - 24} ${50 + R + 1} ${hy - 4} Q50 ${hy - 14} ${50 - R - 1} ${hy - 4} Z`), K.gold)); break;
    case "clerigo": front.push(...mace(rx, ry + 6), ...shield(lx, ly, K.steel)); break;
    case "bardo": front.push(f(p(`M${rx - 26} ${ry + 14} C${rx - 40} ${ry + 10} ${rx - 40} ${ry - 8} ${rx - 24} ${ry - 8} C${rx - 16} ${ry - 8} ${rx - 14} ${ry - 4} ${rx - 10} ${ry - 6} C${rx - 6} ${ry + 6} ${rx - 14} ${ry + 16} ${rx - 26} ${ry + 14} Z`), K.wood), f(el(rx - 25, ry + 2, 4.5), K.dark, { ink: 1.6 }), s(line(rx - 12, ry - 2, rx + 14, ry - 20), 4)); hat.push(f(p(`M${50 - R - 8} ${hy - 9} C${50 - 14} ${hy - 32} ${50 + 16} ${hy - 32} ${50 + R + 10} ${hy - 13} Q50 ${hy - 6} ${50 - R - 8} ${hy - 9} Z`), main), f(p(`M62 ${hy - 20} C72 ${hy - 42} 86 ${hy - 40} 90 ${hy - 32} C80 ${hy - 30} 74 ${hy - 22} 66 ${hy - 16} Z`), K.red)); break;
    case "bruxo": front.push(f(poly(lx - 11, ly - 12, lx + 9, ly - 15, lx + 11, ly + 9, lx - 9, ly + 12), K.purple), f(el(lx, ly - 2, 6, 4), K.gold, { ink: 1.8 }), dot(lx, ly - 2, 1.8), f(el(rx + 2, ry - 12, 7), K.purple, { ink: 1.8 }), s(p(`M${rx - 4} ${ry - 22} Q${rx + 2} ${ry - 32} ${rx + 8} ${ry - 22}`), 1.8, K.purple)); hat.push(f(p(`M${50 - R - 6} ${hy + 18} C${50 - R - 12} ${hy - 26} 40 ${hy - 34} 50 ${hy - 34} C60 ${hy - 34} ${50 + R + 12} ${hy - 26} ${50 + R + 6} ${hy + 18} C${50 + R - 1} ${hy + 6} ${50 + R - 2} ${hy - 13} 50 ${hy - 14} C${50 - R + 2} ${hy - 13} ${50 - R + 1} ${hy + 6} ${50 - R - 6} ${hy + 18} Z`), main)); break;
    case "druida": front.push(...staff(rx, ry, ry - 54), f(p(`M${rx} ${ry - 54} C${rx - 14} ${ry - 58} ${rx - 12} ${ry - 72} ${rx} ${ry - 72} C${rx + 12} ${ry - 72} ${rx + 10} ${ry - 60} ${rx + 2} ${ry - 62}`), K.leaf)); for (const d of [-1, 1]) hat.push(s(p(`M${50 + d * 9} ${hy - 17} C${50 + d * 12} ${hy - 30} ${50 + d * 22} ${hy - 32} ${50 + d * 24} ${hy - 42}`), 4, K.dark), s(line(50 + d * 15, hy - 28, 50 + d * 10, hy - 38), 3.4, K.dark)); for (let i = 0; i < 5; i++) hat.push(f(el(34 + i * 8, hy - 13 - Math.sin((i / 4) * Math.PI) * 5, 5, 3.4), K.leaf, { ink: 1.7 })); break;
    case "feiticeiro": for (const [x, y] of [[lx, ly - 8], [rx, ry - 8]] as const) front.push(f(p(`M${x - 8} ${y + 4} C${x - 12} ${y - 10} ${x - 2} ${y - 12} ${x} ${y - 24} C${x + 4} ${y - 12} ${x + 12} ${y - 8} ${x + 8} ${y + 4} Q${x} ${y + 10} ${x - 8} ${y + 4} Z`), K.fire), f(el(x, y + 1, 3.6, 5), K.gold, { ink: 0 })); body.push(f(poly(50 - 15, top + 2, 50 - 22, top - 12, 50 - 5, top + 9), main), f(poly(50 + 15, top + 2, 50 + 22, top - 12, 50 + 5, top + 9), main)); break;
    case "ladino": front.push(...dagger(rx, ry), ...dagger(lx, ly), f(p(`M${50 - R + 1} ${hy + 6} Q50 ${hy + 11} ${50 + R - 1} ${hy + 6} Q${50 + R - 4} ${hy + 19} 50 ${hy + 20} Q${50 - R + 4} ${hy + 19} ${50 - R + 1} ${hy + 6} Z`), main)); hat.push(f(p(`M${50 - R - 4} ${hy + 14} C${50 - R - 8} ${hy - 22} 42 ${hy - 28} 54 ${hy - 32} C62 ${hy - 26} ${50 + R + 8} ${hy - 18} ${50 + R + 4} ${hy + 14} C${50 + R - 2} ${hy + 2} ${50 + R - 4} ${hy - 11} 50 ${hy - 12} C${50 - R + 4} ${hy - 11} ${50 - R + 2} ${hy + 2} ${50 - R - 4} ${hy + 14} Z`), K.black)); break;
    case "mago": front.push(...staff(rx, ry, ry - 46), f(poly(rx, ry - 66, rx + 4, ry - 57, rx + 13, ry - 56, rx + 6, ry - 50, rx + 8, ry - 41, rx, ry - 46, rx - 8, ry - 41, rx - 6, ry - 50, rx - 13, ry - 56, rx - 4, ry - 57), K.gold)); hat.push(f(p(`M${50 - R - 13} ${hy - 8} Q50 ${hy - 22} ${50 + R + 13} ${hy - 8} Q50 ${hy + 1} ${50 - R - 13} ${hy - 8} Z`), main), f(p(`M${50 - R + 3} ${hy - 13} C${50 - 8} ${hy - 32} 46 ${hy - 40} 62 ${hy - 50} C58 ${hy - 38} 64 ${hy - 28} ${50 + R - 3} ${hy - 13} Q50 ${hy - 7} ${50 - R + 3} ${hy - 13} Z`), main), s(p(`M${50 - R + 5} ${hy - 17} Q50 ${hy - 11} ${50 + R - 5} ${hy - 17}`), 3, K.gold)); break;
    case "monge": hat.push(s(p(`M${50 - R} ${hy - 6} Q50 ${hy - 14} ${50 + R} ${hy - 6}`), 5.5, main), s(p(`M${50 - R} ${hy - 6} Q50 ${hy - 14} ${50 + R} ${hy - 6}`), 1.6), f(poly(50 + R - 1, hy - 7, 50 + R + 16, hy - 14, 50 + R + 13, hy - 5, 50 + R + 18, hy + 3), main)); for (const [x, y] of [left, right]) front.push(s(line(x - 5, y - 2, x + 5, y + 1), 2), s(line(x - 5, y + 2, x + 5, y + 5), 2)); break;
    case "patrulheiro": front.push(...bow(rx, ry)); hat.push(f(p(`M${50 - R - 5} ${hy + 12} C${50 - R - 8} ${hy - 24} 44 ${hy - 28} 50 ${hy - 30} C56 ${hy - 28} ${50 + R + 8} ${hy - 24} ${50 + R + 5} ${hy + 12} C${50 + R - 1} ${hy + 2} ${50 + R - 3} ${hy - 11} 50 ${hy - 12} C${50 - R + 3} ${hy - 11} ${50 - R + 1} ${hy + 2} ${50 - R - 5} ${hy + 12} Z`), main)); break;
  }
  const shapes = move([...back, ...body, ...front, ...hat], 50 * (1 - pose.k) + 10, 0, pose.k).map((q) => q);
  return { w: 120, h: 126 * pose.k + 2, shapes };
}

/* ---------- monstros ---------- */

const biped = (o: { skin: string; cloth: string; w?: number; head?: number; ears?: number }): Shape[] => {
  const w = o.w ?? 16;
  const hy = o.head ?? 44;
  return [
    f(poly(40, 96, 48, 96, 47, 118, 39, 118), o.skin), f(poly(52, 96, 60, 96, 61, 118, 53, 118), o.skin),
    f(p("M34 122 C34 113 47 113 48 122 Z"), o.skin), f(p("M52 122 C53 113 66 113 66 122 Z"), o.skin),
    f(p(`M${50 - w} 66 Q50 58 ${50 + w} 66 L${50 + w + 2} 100 Q50 106 ${50 - w - 2} 100 Z`), o.cloth),
    ...(o.ears ? [-1, 1].map((d) => f(poly(50 + d * 15, hy - 4, 50 + d * (18 + o.ears!), hy - 12, 50 + d * 16, hy + 8), o.skin)) : []),
  ];
};

const MONSTER_ART: Record<string, () => Sprite> = {
  goblin: () => ({ w: 104, h: 100, shapes: move([
    ...biped({ skin: K.moss, cloth: K.wood, ears: 22, head: 44 }),
    f(p("M36 68 Q24 74 24 88 L31 90 Q34 80 40 80 Z"), K.moss), f(p("M64 68 Q78 70 80 82 L73 86 Q68 78 60 80 Z"), K.moss),
    f(p("M29 44 C29 24 71 24 71 44 C72 58 60 66 50 66 C40 66 28 58 29 44 Z"), K.moss), f(el(42, 44, 5, 6), K.gold, { ink: 2 }), f(el(58, 44, 5, 6), K.gold, { ink: 2 }), dot(43, 45, 2), dot(57, 45, 2),
    s(p("M37 55 Q50 63 63 55"), 2.4), f(poly(42, 57, 46, 58, 43, 52), K.bone, { ink: 1.4 }), f(poly(58, 57, 54, 58, 57, 52), K.bone, { ink: 1.4 }), s(line(36, 36, 45, 39), 2.6), s(line(64, 36, 55, 39), 2.6),
    f(p("M78 82 C84 62 96 58 92 44 C102 60 96 78 84 88 Z"), K.steel), s(line(74, 88, 84, 82), 4),
  ], 11, 1.6, 0.8) }),
  kobold: () => ({ w: 100, h: 92, shapes: move([
    f(p("M60 96 C80 100 94 108 98 92 C92 96 78 88 64 82 Z"), "#cf6a3a"),
    ...biped({ skin: "#cf6a3a", cloth: K.cloth, w: 13, head: 44 }),
    f(poly(38, 32, 30, 14, 45, 28), K.bone), f(poly(62, 32, 70, 14, 55, 28), K.bone),
    f(p("M32 40 C32 24 68 24 68 40 C70 50 60 52 58 62 C54 68 46 68 42 62 C40 52 30 50 32 40 Z"), "#cf6a3a"), ...eyes(50, 41, 20, 2.8), dot(47, 58, 1.3), dot(53, 58, 1.3), s(p("M42 62 Q50 60 58 62"), 1.8),
    f(p("M36 70 Q24 74 26 86 L32 87 Q34 80 40 80 Z"), "#cf6a3a"), ...dagger(27, 86), f(p("M64 70 Q76 74 74 88 L68 88 Q67 80 60 80 Z"), "#cf6a3a"),
  ], 6, -14, 0.88) }),
  orc: () => ({ w: 124, h: 128, shapes: move([
    ...biped({ skin: "#86a56b", cloth: K.dark, w: 24, head: 42 }),
    f(p("M28 66 Q12 72 12 94 L22 96 Q24 84 32 82 Z"), "#86a56b"), f(p("M72 66 Q88 70 90 90 L80 94 Q76 82 68 82 Z"), "#86a56b"),
    f(p("M24 70 L32 58 L40 62 L36 74 Z"), K.steel), f(p("M76 70 L68 58 L60 62 L64 74 Z"), K.steel),
    f(p("M30 40 C28 18 72 18 70 40 C74 58 64 66 50 66 C36 66 26 58 30 40 Z"), "#86a56b"), ...eyes(50, 40, 18, 2.6), s(line(35, 32, 46, 36), 3.4), s(line(65, 32, 54, 36), 3.4), s(p("M38 56 Q50 50 62 56"), 2.6),
    f(poly(39, 56, 45, 55, 41, 44), K.bone, { ink: 1.7 }), f(poly(61, 56, 55, 55, 59, 44), K.bone, { ink: 1.7 }), f(p("M44 22 C44 6 56 6 58 20 L54 24 L48 24 Z"), K.black),
    ...axe(88, 96),
  ], 10, 3) }),
  bandido: () => ({ w: 110, h: 126, shapes: move([
    ...biped({ skin: K.dark, cloth: "#7c6a8f", w: 18 }),
    f(p("M34 66 Q20 74 20 92 L28 93 Q30 82 38 82 Z"), "#7c6a8f"), f(p("M66 66 Q80 74 82 90 L74 92 Q70 82 62 82 Z"), "#7c6a8f"), f(el(24, 94, 5), SKINS[0]!), f(el(78, 92, 5), SKINS[0]!),
    f(el(50, 42, 19, 18), SKINS[0]!), ...eyes(50, 40, 14), f(p("M31 45 Q50 51 69 45 Q66 62 50 63 Q34 62 31 45 Z"), K.red), f(p("M28 34 C26 12 74 12 72 34 Q50 24 28 34 Z"), K.black), s(line(24, 35, 76, 35), 3.4), ...sword(79, 90, 36),
  ], 5, 3) }),
  esqueleto: () => ({ w: 110, h: 126, shapes: move([
    s(line(44, 92, 42, 118), 5, K.stone), s(line(44, 92, 42, 118), 1.8), s(line(56, 92, 58, 118), 5, K.stone), s(line(56, 92, 58, 118), 1.8), f(el(40, 120, 7, 3.4), K.bone), f(el(60, 120, 7, 3.4), K.bone),
    f(p("M36 88 Q50 82 64 88 L58 97 L42 97 Z"), K.bone), s(line(50, 60, 50, 88), 4), f(p("M34 64 Q50 58 66 64 L62 82 Q50 86 38 82 Z"), K.bone, { tint: 0.4 }), s(p("M36 69 Q50 74 64 69"), 2), s(p("M37 75 Q50 80 63 75"), 2),
    s(line(34, 65, 22, 78), 3.6), s(line(22, 78, 26, 92), 3.6), s(line(66, 65, 78, 76), 3.6), s(line(78, 76, 80, 90), 3.6),
    f(p("M30 40 C28 16 72 16 70 40 C70 48 64 50 62 58 L38 58 C36 50 30 48 30 40 Z"), K.bone), f(el(42, 40, 6, 7), K.black, { tint: 0.95 }), f(el(58, 40, 6, 7), K.black, { tint: 0.95 }), s(poly(50, 47, 47, 51, 53, 51), 1.6), s(line(44, 53, 44, 59), 1.6), s(line(50, 53, 50, 59), 1.6), s(line(56, 53, 56, 59), 1.6),
    ...sword(80, 90, 34), ...shield(24, 92, K.wood),
  ], 5, 3) }),
  zumbi: () => ({ w: 116, h: 124, shapes: move([
    ...biped({ skin: "#9db39a", cloth: "#7a8894", w: 18 }),
    f(p("M36 66 Q20 62 6 70 L8 78 Q24 74 36 80 Z"), "#9db39a"), f(p("M62 68 Q80 62 96 72 L93 80 Q78 74 62 82 Z"), "#9db39a"), s(line(4, 72, -2, 68), 2.6), s(line(5, 77, -2, 78), 2.6), s(line(95, 74, 102, 71), 2.6), s(line(94, 79, 101, 82), 2.6),
    s(poly(38, 90, 44, 100, 48, 92, 54, 102, 58, 92), 2), f(p("M30 42 C28 20 70 18 70 42 C72 58 62 64 48 63 C36 62 30 56 30 42 Z"), "#9db39a"), f(el(41, 41, 6.5, 6.5), K.snow, { ink: 2 }), dot(42, 42, 2), f(el(59, 43, 4.5, 4.5), K.snow, { ink: 2 }), dot(59, 44, 1.6), s(p("M40 54 Q48 50 58 55"), 2.4), s(line(36, 27, 46, 24), 2), s(line(39, 23, 43, 29), 1.6), s(line(56, 20, 60, 10), 2.4), s(line(50, 19, 50, 9), 2.4),
  ], 8, 2) }),
  lobo: () => ({ w: 132, h: 92, shapes: move([
    f(p("M16 50 C2 40 0 22 8 14 C10 28 20 34 30 42 Z"), K.stone, { gap: 2.6 }),
    f(poly(30, 66, 40, 66, 38, 96, 29, 96), K.stone), f(poly(76, 66, 86, 66, 86, 96, 77, 96), K.stone),
    f(p("M18 48 C26 30 74 34 90 34 L98 60 C90 76 40 78 24 70 C16 64 15 56 18 48 Z"), K.stone, { gap: 2.8 }),
    f(poly(20, 64, 31, 68, 26, 96, 17, 96), K.stone), f(poly(86, 64, 97, 60, 98, 96, 89, 96), K.stone),
    f(poly(82, 20, 86, 2, 95, 16), K.stone), f(poly(98, 16, 106, 1, 109, 19), K.stone),
    f(p("M78 26 C82 10 108 10 112 24 C122 30 130 34 128 40 C124 48 108 48 102 52 C88 56 74 44 78 26 Z"), K.stone, { gap: 2.8 }), dot(127, 36, 3.4), dot(103, 27, 2.6), s(p("M106 44 Q116 42 124 43"), 2.2), f(poly(112, 43, 117, 43, 114, 49), K.bone, { ink: 1.4 }), s(line(96, 21, 105, 24), 2.4),
  ], 2, -4) }),
  aranha: () => ({ w: 210, h: 128, shapes: move([
    ...[-1, 1].flatMap((d) => [[30, 34, 70], [38, 62, 84], [34, 88, 96], [22, 72, 104]].map(([k, x, y], i) => s(p(`M${100 + d * 22} ${70 + i * 5} Q${100 + d * (k! + 26)} ${20 + i * 14} ${100 + d * (x! + 8)} ${y! + 22}`), 5.4))),
    f(p("M60 40 C60 6 140 6 140 40 C142 72 122 86 100 86 C78 86 58 72 60 40 Z"), "#5c5570", { gap: 3 }), f(p("M100 18 L108 34 L100 50 L92 34 Z"), K.red), f(p("M76 82 C76 66 124 66 124 82 C126 102 114 110 100 110 C86 110 74 102 76 82 Z"), "#5c5570"),
    f(el(90, 86, 5), K.red, { ink: 2 }), f(el(110, 86, 5), K.red, { ink: 2 }), dot(82, 80, 2.4), dot(118, 80, 2.4), dot(100, 78, 2.2), f(poly(92, 104, 97, 106, 94, 120), K.bone), f(poly(108, 104, 103, 106, 106, 120), K.bone),
  ], 5, 0) }),
  ogro: () => ({ w: 200, h: 210, shapes: move([
    f(poly(68, 158, 92, 158, 90, 196, 66, 196), "#d3a36a"), f(poly(104, 158, 128, 158, 130, 196, 106, 196), "#d3a36a"), f(p("M56 204 C56 188 90 188 92 204 Z"), "#d3a36a"), f(p("M104 204 C106 188 140 188 140 204 Z"), "#d3a36a"),
    f(p("M46 100 Q16 104 16 142 L34 148 Q40 126 58 124 Z"), "#d3a36a"), f(el(24, 148, 11), "#d3a36a"),
    f(p("M48 98 C60 80 138 80 150 98 C164 130 156 164 134 170 Q98 178 64 170 C42 164 36 130 48 98 Z"), "#d3a36a", { gap: 4 }), f(p("M50 146 Q98 164 150 146 L146 178 L128 168 L112 184 L96 170 L80 184 L68 168 L54 178 Z"), K.dark), s(p("M92 134 Q98 138 104 134"), 2.4),
    f(p("M152 98 Q182 100 182 128 L166 136 Q160 122 144 124 Z"), "#d3a36a"),
    f(p("M66 62 C62 30 134 30 130 62 C134 92 116 100 98 100 C80 100 62 92 66 62 Z"), "#d3a36a"), f(el(63, 66, 6, 8), "#d3a36a"), f(el(133, 66, 6, 8), "#d3a36a"), ...eyes(98, 62, 24, 3.2), s(p("M78 52 Q98 60 118 52"), 5), f(el(98, 72, 9, 6), "#d3a36a", { ink: 2.4 }), s(p("M78 84 Q98 80 118 84"), 3), f(poly(82, 84, 88, 83, 84, 73), K.bone, { ink: 1.8 }), f(poly(114, 84, 108, 83, 112, 73), K.bone, { ink: 1.8 }), s(line(94, 36, 90, 24), 2.6), s(line(102, 36, 106, 24), 2.6),
    f(p("M168 136 C160 100 158 60 164 34 C170 22 188 22 192 36 C196 66 186 106 178 138 Z"), K.wood), s(line(170, 46, 180, 42), 2.4), s(line(174, 66, 186, 62), 2.4), f(el(174, 134, 11), "#d3a36a"),
  ], 0, 5) }),
  ursocoruja: () => ({ w: 200, h: 200, shapes: move([
    f(p("M60 186 C60 166 92 166 94 186 Z"), K.gold), f(p("M106 186 C108 166 140 166 140 186 Z"), K.gold),
    f(p("M44 96 C22 104 12 130 18 158 L38 162 C40 140 48 130 60 126 Z"), "#a06a3f"), f(p("M156 96 C178 104 188 130 182 158 L162 162 C160 140 152 130 140 126 Z"), "#a06a3f"), ...[18, 26, 34].map((x) => s(line(x, 160, x - 2, 172), 3)), ...[166, 174, 182].map((x) => s(line(x, 160, x + 2, 172), 3)),
    f(p("M50 98 C62 78 138 78 150 98 C164 130 160 176 130 180 Q100 186 70 180 C40 176 36 130 50 98 Z"), "#a06a3f", { gap: 3.4 }), f(p("M72 112 Q100 102 128 112 C136 140 128 166 100 170 C72 166 64 140 72 112 Z"), K.cloth), ...[124, 138, 152].flatMap((y) => [80, 94, 108].map((x) => s(p(`M${x} ${y} Q${x + 6} ${y + 6} ${x + 12} ${y}`), 1.9))),
    f(poly(62, 34, 54, 8, 84, 24), "#a06a3f"), f(poly(138, 34, 146, 8, 116, 24), "#a06a3f"), f(p("M56 56 C54 20 146 20 144 56 C146 86 126 96 100 96 C74 96 54 86 56 56 Z"), "#a06a3f", { gap: 3 }),
    f(el(80, 54, 17), K.snow), f(el(120, 54, 17), K.snow), f(el(80, 54, 9), K.gold, { ink: 2 }), f(el(120, 54, 9), K.gold, { ink: 2 }), dot(80, 54, 4), dot(120, 54, 4), f(p("M90 62 Q100 54 110 62 Q108 80 100 88 Q92 80 90 62 Z"), K.gold),
  ], 0, 10) }),
  gosma: () => ({ w: 200, h: 118, shapes: move([
    f(p("M10 108 C6 84 26 84 34 66 C42 34 66 16 98 18 C134 18 152 38 160 64 C166 82 192 86 188 108 C180 118 150 110 132 114 C104 120 90 110 66 114 C44 118 16 118 10 108 Z"), "#d8a21f", { gap: 4 }), f(el(78, 46, 12, 7), "#fff3c4", { ink: 0, tint: 0.8 }), f(el(84, 68, 9, 11), K.snow), f(el(116, 66, 7, 9), K.snow), dot(86, 70, 3.4), dot(116, 68, 2.8), s(p("M82 92 Q100 100 120 90"), 3),
    f(el(140, 88, 8, 6), "#f0c64a", { ink: 2 }), f(el(46, 92, 6, 5), "#f0c64a", { ink: 2 }), f(el(60, 72, 4), "#f0c64a", { ink: 1.8 }), s(p("M120 96 L134 100"), 3.4, K.bone), f(el(136, 101, 4), K.bone, { ink: 1.6 }),
  ], 0, 0) }),
  mimico: () => ({ w: 110, h: 96, shapes: move([
    f(p("M12 48 L98 48 L94 92 L16 92 Z"), K.wood), f(p("M20 50 L90 50 L88 62 L22 62 Z"), K.black, { tint: 0.95 }), f(p("M44 58 C44 80 30 86 34 104 C46 106 60 92 62 58 Z"), K.pink),
    f(p("M8 34 C6 4 102 0 102 30 L98 40 L12 46 Z"), K.wood), ...[18, 32, 46, 60, 74].map((x) => f(poly(x, 43 - x * 0.05, x + 12, 42 - x * 0.05, x + 6, 55), K.bone, { ink: 1.8 })), ...[24, 66, 78].map((x) => f(poly(x, 64, x + 11, 64, x + 5, 54), K.bone, { ink: 1.8 })),
    f(el(36, 22, 8), K.gold), dot(38, 23, 3), f(el(72, 20, 8), K.gold), dot(70, 21, 3), s(line(14, 78, 96, 78), 2.4),
  ], 0, -8) }),
  manticora: () => ({ w: 210, h: 160, shapes: move([
    f(p("M96 66 C70 40 40 6 12 14 C22 28 18 40 28 48 C26 58 40 64 46 74 C60 84 84 88 100 84 Z"), "#a84a3a"), s(line(94, 70, 28, 22), 2), s(line(92, 76, 40, 52), 2),
    s(p("M34 104 C6 100 2 70 22 58"), 7, "#c98a4a"), s(p("M34 104 C6 100 2 70 22 58"), 2.2), f(el(26, 54, 10), K.dark), ...[[20, 38], [32, 38], [40, 48], [12, 46]].map(([x, y]) => s(line(26, 52, x!, y!), 2.6)),
    f(poly(42, 112, 58, 112, 56, 148, 44, 148), "#c98a4a"), f(poly(116, 112, 132, 112, 132, 148, 120, 148), "#c98a4a"), f(p("M34 92 C44 74 118 76 138 84 L144 116 C120 128 60 128 42 120 C32 114 30 102 34 92 Z"), "#c98a4a", { gap: 3.4 }), f(poly(56, 116, 72, 118, 68, 148, 56, 148), "#c98a4a"), f(poly(132, 112, 148, 110, 148, 148, 136, 148), "#c98a4a"),
    f(p("M116 66 C104 30 132 14 154 18 C182 14 200 36 194 66 C196 96 172 112 154 110 C130 112 112 92 116 66 Z"), "#8a3d2c", { gap: 2.8 }), f(p("M132 60 C132 38 178 38 178 60 C180 82 168 92 155 92 C142 92 130 82 132 60 Z"), "#e8b98a"), ...eyes(155, 60, 20, 2.8), s(line(140, 50, 151, 55), 3), s(line(170, 50, 159, 55), 3), s(p("M143 76 Q155 84 167 76"), 2.4), f(poly(146, 78, 151, 80, 148, 86), K.bone, { ink: 1.4 }), f(poly(164, 78, 159, 80, 162, 86), K.bone, { ink: 1.4 }),
  ], 0, 10) }),
  dragao: () => ({ w: 230, h: 210, shapes: move([
    f(p("M92 92 C60 60 40 18 6 10 C16 34 4 46 14 62 C8 78 26 86 28 102 C44 98 52 114 66 116 C80 122 96 118 104 112 Z"), K.ice, { gap: 4 }), s(line(94, 96, 14, 18), 2.6), s(line(92, 102, 18, 64), 2.4), s(line(92, 108, 32, 100), 2.4),
    f(p("M128 90 C146 54 176 22 214 18 C200 38 214 52 202 66 C208 82 188 90 184 104 C170 102 160 112 148 112 C138 116 126 112 122 108 Z"), K.ice, { gap: 4 }), s(line(128, 94, 206, 24), 2.6), s(line(130, 102, 200, 68), 2.4),
    f(p("M60 158 C22 176 8 204 48 202 C76 202 78 192 66 190 C48 192 44 182 72 176 Z"), K.snow), f(p("M70 196 C68 176 100 176 102 196 Z"), K.snow), f(p("M122 196 C124 176 156 176 154 196 Z"), K.snow),
    f(p("M66 138 C68 100 92 92 108 92 C136 92 156 110 156 144 C158 176 138 190 112 190 C82 190 64 174 66 138 Z"), K.snow, { gap: 4 }), f(p("M92 116 Q112 104 130 116 C140 144 134 176 112 180 C90 176 82 144 92 116 Z"), K.ice), ...[128, 142, 156, 168].map((y) => s(p(`M${92 - (y - 142) * 0.02} ${y} Q112 ${y + 6} 132 ${y}`), 2)),
    f(p("M98 106 C88 84 92 70 100 60 L134 62 C134 76 134 90 128 108 Z"), K.snow), f(poly(86, 34, 66, 8, 100, 24), K.ice), f(poly(136, 34, 156, 6, 122, 22), K.ice),
    f(p("M84 44 C82 20 142 18 142 44 C146 58 136 62 136 72 C134 86 94 86 90 72 C90 62 80 58 84 44 Z"), K.snow, { gap: 3.4 }), f(el(101, 44, 6, 7), "#58b7e0", { ink: 2 }), f(el(126, 44, 6, 7), "#58b7e0", { ink: 2 }), dot(102, 45, 2.6), dot(125, 45, 2.6), s(line(92, 34, 107, 39), 3.4), s(line(135, 34, 120, 39), 3.4), dot(107, 64, 2), dot(120, 64, 2), s(p("M94 72 Q113 82 132 72"), 2.6), f(poly(99, 74, 105, 76, 101, 85), K.bone, { ink: 1.7 }), f(poly(128, 74, 122, 76, 126, 85), K.bone, { ink: 1.7 }),
    f(p("M72 148 C60 150 58 164 66 168 L78 162 Z"), K.snow), f(p("M150 148 C162 150 164 164 156 168 L144 162 Z"), K.snow),
  ], 3, 8) }),
};

/* ---------- NPCs ---------- */

const villager = (skin: string, cloth: string, extra: Shape[]): Sprite => ({ w: 110, h: 122, shapes: move([
  f(p("M36 122 C36 113 48 113 49 122 Z"), K.dark), f(p("M51 122 C52 113 64 113 64 122 Z"), K.dark),
  f(p("M34 68 Q22 78 24 94 L32 94 Q33 84 40 82 Z"), cloth), f(p("M66 68 Q78 78 76 94 L68 94 Q67 84 60 82 Z"), cloth), f(el(28, 96, 5), skin), f(el(72, 96, 5), skin),
  f(p("M34 66 Q50 58 66 66 L70 114 Q50 121 30 114 Z"), cloth), f(el(50, 44, 19, 18), skin), ...eyes(50, 45, 15), s(p("M44 53 Q50 57 56 53"), 2), ...extra,
], 5, -1) });

type FolkGeom = { hy: number; top: number; hem: number; half: number; foot: number; R: number; lx: number; ly: number; rx: number; ry: number };
type FolkLayers = { back?: Shape[]; body?: Shape[]; front?: Shape[]; hat?: Shape[] };
type FolkOpts = {
  skin: string;
  cloth: string;
  hair?: string;
  robe?: boolean;
  pants?: string;
  beard?: boolean;
  braids?: boolean;
  longHair?: boolean;
  curly?: boolean;
  mustache?: boolean;
  noHair?: boolean;
  horn?: string;
  extra?: (g: FolkGeom) => FolkLayers;
};

/** Base de NPC para qualquer raça do SRD: mantém a silhueta e traços de `doll`, com roupas e objetos do ofício. */
function folk(race: CharacterSummary["race"], o: FolkOpts): Sprite {
  const pose = POSES[race];
  const { head: hy, top, hem, half, foot } = pose;
  const R = 20;
  const [lx, ly] = [50 - half - 12, top + 27];
  const [rx, ry] = [50 + half + 12, top + 25];
  const back: Shape[] = [];
  const body: Shape[] = [];
  const front: Shape[] = [];
  const hat: Shape[] = [];
  const { skin, cloth } = o;
  const hair = o.hair ?? HAIRS[0]!;
  const horn = o.horn ?? K.black;

  if (race === "tiefling") back.push(s(p(`M${50 + half - 4} ${hem - 8} C84 ${hem} 92 ${hem - 14} 88 ${hem - 26}`), 3.6), f(poly(88, hem - 26, 82, hem - 30, 90, hem - 38, 95, hem - 28), skin, { ink: 1.8 }));
  if (race === "draconato") back.push(f(p(`M${50 + half - 8} ${hem - 20} C88 ${hem - 6} 96 ${hem + 12} 90 ${foot} C84 ${foot - 6} 74 ${foot - 8} ${50 + half - 14} ${hem} Z`), skin));

  const boot = race === "halfling" ? skin : K.dark;
  const legColor = o.robe ? cloth : (o.pants ?? K.black);
  body.push(
    f(poly(37, hem - 4, 47, hem - 4, 46, foot - 5, 37, foot - 5), legColor),
    f(poly(53, hem - 4, 63, hem - 4, 63, foot - 5, 54, foot - 5), legColor),
    f(p(`M34 ${foot - 1} C33 ${foot - 9} 40 ${foot - 11} 46 ${foot - 9} L47 ${foot - 1} Z`), boot),
    f(p(`M66 ${foot - 1} C67 ${foot - 9} 60 ${foot - 11} 54 ${foot - 9} L53 ${foot - 1} Z`), boot),
  );
  const arm = (x: number, hx: number, hyy: number): Shape[] => [
    f(p(`M${x} ${top + 4} Q${hx} ${top + 6} ${hx - 5} ${hyy} L${hx + 5} ${hyy + 2} Q${hx + (x < 50 ? 8 : -8)} ${top + 22} ${x + (x < 50 ? 5 : -5)} ${top + 18} Z`), cloth),
    f(el(hx, hyy + 2, 5.5), skin, { ink: 2.2 }),
  ];
  body.push(...arm(50 - half + 3, lx, ly), ...arm(50 + half - 3, rx, ry));
  const flare = o.robe ? 9 : 3;
  const bottom = o.robe ? foot - 8 : hem;
  body.push(
    f(p(`M${50 - half} ${top + 2} Q50 ${top - 5} ${50 + half} ${top + 2} L${50 + half + flare} ${bottom} Q50 ${bottom + 5} ${50 - half - flare} ${bottom} Z`), cloth),
    s(line(50 - half + 1, hem - 20, 50 + half - 1, hem - 20), 3),
  );

  const pointy = race === "elfo" ? 20 : race === "meioelfo" ? 12 : race === "gnomo" ? 15 : race === "tiefling" ? 12 : race === "meioorc" ? 11 : 0;
  if (pointy) for (const d of [-1, 1]) back.push(f(poly(50 + d * (R - 3), hy - 3, 50 + d * (R + pointy), hy - 10, 50 + d * (R - 2), hy + 7), skin));
  else if (race !== "draconato") for (const d of [-1, 1]) back.push(f(el(50 + d * R, hy + 1, 5, 6), skin));

  if (race === "draconato") {
    for (const d of [-1, 1]) {
      back.push(
        f(p(`M${50 + d * 9} ${hy - 14} C${50 + d * 14} ${hy - 26} ${50 + d * 22} ${hy - 30} ${50 + d * 30} ${hy - 30} C${50 + d * 24} ${hy - 24} ${50 + d * 21} ${hy - 18} ${50 + d * 18} ${hy - 9} Z`), horn),
        f(poly(50 + d * 18, hy - 2, 50 + d * 30, hy - 6, 50 + d * 24, hy + 1, 50 + d * 30, hy + 7, 50 + d * 18, hy + 9), skin),
      );
    }
    front.push(
      f(el(50, hy, R + 1, R - 1), skin),
      f(p(`M34 ${hy + 4} C34 ${hy - 6} 66 ${hy - 6} 66 ${hy + 4} C68 ${hy + 18} 58 ${hy + 24} 50 ${hy + 24} C42 ${hy + 24} 32 ${hy + 18} 34 ${hy + 4} Z`), skin, { angle: 0.7 }),
      dot(45, hy + 7, 1.6), dot(55, hy + 7, 1.6), s(p(`M38 ${hy + 14} Q50 ${hy + 21} 62 ${hy + 14}`), 2),
      f(poly(41, hy + 16, 45, hy + 17, 43, hy + 22), K.bone, { ink: 1.4 }),
      f(poly(59, hy + 16, 55, hy + 17, 57, hy + 22), K.bone, { ink: 1.4 }),
      ...eyes(50, hy - 5, 20),
    );
  } else {
    front.push(f(el(50, hy, R, R - 1), skin), ...eyes(50, hy + 2, 15), s(p(`M44 ${hy + 10} Q50 ${hy + 14} 56 ${hy + 10}`), 2));
    if (race === "gnomo") front.push(f(el(50, hy + 6, 5, 4), skin, { ink: 2 }));
    else front.push(s(p(`M50 ${hy + 3} Q53 ${hy + 7} 49 ${hy + 7}`), 1.6));
    const hairTop = `M${50 - R - 1} ${hy + 2} C${50 - R - 3} ${hy - 22} ${50 + R + 3} ${hy - 22} ${50 + R + 1} ${hy + 2} C${50 + 12} ${hy - 10} ${50 + 2} ${hy - 6} ${50 - 4} ${hy - 11} C${50 - 8} ${hy - 6} ${50 - 14} ${hy - 6} ${50 - R - 1} ${hy + 2} Z`;
    if (!o.noHair) front.push(f(p(hairTop), hair, { gap: 2.6 }));
    if (o.longHair || race === "elfo") back.push(f(p(`M30 ${hy - 6} C24 ${hy + 20} 28 ${top + 14} 34 ${top + 16} L66 ${top + 16} C72 ${top + 14} 76 ${hy + 20} 70 ${hy - 6} Z`), hair, { angle: 1.5 }));
    if (o.beard) {
      front.push(
        f(p(`M31 ${hy + 4} C30 ${hy + 30} 42 ${hy + 40} 50 ${hy + 44} C58 ${hy + 40} 70 ${hy + 30} 69 ${hy + 4} C62 ${hy + 12} 56 ${hy + 9} 50 ${hy + 9} C44 ${hy + 9} 38 ${hy + 12} 31 ${hy + 4} Z`), hair, { angle: 1.4, gap: 2.6 }),
        s(line(44, hy + 16, 56, hy + 16), 2), s(p(`M42 ${hy + 24} Q46 ${hy + 32} 50 ${hy + 34}`), 1.6), s(p(`M58 ${hy + 24} Q54 ${hy + 32} 50 ${hy + 34}`), 1.6),
      );
    }
    if (o.braids) {
      for (const d of [-1, 1]) {
        front.push(
          f(p(`M${50 + d * 17} ${hy + 4} C${50 + d * 24} ${hy + 18} ${50 + d * 24} ${hy + 34} ${50 + d * 18} ${hy + 40} C${50 + d * 13} ${hy + 34} ${50 + d * 13} ${hy + 18} ${50 + d * 15} ${hy + 4} Z`), hair, { gap: 2.4 }),
          s(line(50 + d * 14, hy + 26, 50 + d * 22, hy + 26), 3, K.gold),
        );
      }
    }
    if (o.curly || race === "halfling") for (let i = 0; i < 6; i++) front.push(f(el(32 + i * 7.2, hy - 14 - Math.sin((i / 5) * Math.PI) * 6, 6), hair, { ink: 1.8 }));
    if (o.mustache) front.push(f(p(`M42 ${hy + 9} C34 ${hy + 8} 32 ${hy + 16} 28 ${hy + 14} C32 ${hy + 22} 44 ${hy + 18} 50 ${hy + 11} C56 ${hy + 18} 68 ${hy + 22} 72 ${hy + 14} C68 ${hy + 16} 66 ${hy + 8} 58 ${hy + 9} Z`), hair, { ink: 2 }));
    if (race === "meioorc") front.push(f(poly(42, hy + 13, 46, hy + 13, 43, hy + 5), K.bone, { ink: 1.6 }), f(poly(58, hy + 13, 54, hy + 13, 57, hy + 5), K.bone, { ink: 1.6 }));
    if (race === "tiefling") for (const d of [-1, 1]) hat.push(f(p(`M${50 + d * 8} ${hy - 15} C${50 + d * 14} ${hy - 32} ${50 + d * 29} ${hy - 32} ${50 + d * 29} ${hy - 16} C${50 + d * 23} ${hy - 24} ${50 + d * 18} ${hy - 20} ${50 + d * 17} ${hy - 10} Z`), horn));
  }

  const add = o.extra?.({ hy, top, hem, half, foot, R, lx, ly, rx, ry });
  if (add?.back) back.push(...add.back);
  if (add?.body) body.push(...add.body);
  if (add?.front) front.push(...add.front);
  if (add?.hat) hat.push(...add.hat);

  const shapes = move([...back, ...body, ...front, ...hat], 50 * (1 - pose.k) + 10, 0, pose.k);
  return { w: 120, h: 126 * pose.k + 2, shapes };
}

const lantern = (x: number, y: number): Shape[] => [
  s(line(x, y, x, y + 6), 2.4),
  f(poly(x - 7, y + 6, x + 7, y + 6, x + 9, y + 21, x - 9, y + 21), K.gold, { tint: 0.75 }),
  f(el(x, y + 14, 3.6, 5), K.fire, { ink: 0, tint: 0.9 }),
  s(line(x - 9, y + 6, x + 9, y + 6), 3, K.dark),
  s(line(x - 10, y + 21, x + 10, y + 21), 3, K.dark),
];

const scroll = (x: number, y: number): Shape[] => [
  f(poly(x - 5, y - 16, x + 10, y - 12, x + 6, y + 8, x - 9, y + 4), K.bone, { ink: 2 }),
  s(line(x - 4, y - 8, x + 5, y - 6), 1.4),
  s(line(x - 5, y - 2, x + 4, y), 1.4),
  f(el(x + 2, y + 3, 3.5), K.red, { ink: 1.5 }),
];

const NPC_ART: Record<string, () => Sprite> = {
  aldeao: () => villager(SKINS[1]!, "#7fa3c9", [f(p("M22 36 Q50 26 78 36 Q50 42 22 36 Z"), K.gold), f(p("M35 34 C36 18 64 18 65 34 Q50 38 35 34 Z"), K.gold), ...staff(76, 92, 40), s(line(70, 40, 70, 28), 2.4), s(line(76, 42, 76, 26), 2.4), s(line(82, 40, 82, 28), 2.4), s(line(70, 40, 82, 40), 2.4)]),
  taverneira: () => villager(SKINS[2]!, "#c65b5b", [f(p("M40 76 L60 76 L64 112 Q50 116 36 112 Z"), K.snow), f(p("M30 46 C28 20 72 20 70 46 C64 34 58 36 50 32 C42 36 36 34 30 46 Z"), HAIRS[0]!), f(el(50, 21, 9), HAIRS[0]!), f(p("M64 82 L82 82 L80 100 L66 100 Z"), K.wood), f(p("M62 82 C62 74 84 74 84 82 Z"), K.snow), s(p("M82 86 Q90 90 81 96"), 2.6)]),
  guarda: () => villager(SKINS[0]!, "#8a97b5", [f(p("M38 68 L62 68 L64 112 Q50 116 36 112 Z"), "#3f6fb0"), f(p("M29 42 C26 16 74 16 71 42 L64 36 Q50 30 36 36 Z"), K.steel), s(line(26, 40, 74, 40), 3), ...staff(76, 92, 22), f(poly(70, 24, 76, 4, 82, 24), K.steel), ...shield(27, 92, "#3f6fb0")]),
  anciao: () => villager(SKINS[4]!, "#8f7bb5", [f(p("M27 60 C22 16 78 16 73 60 C68 44 64 32 50 32 C36 32 32 44 27 60 Z"), "#6f5d96"), f(p("M36 40 C38 32 46 34 50 32 C54 34 62 32 64 40 Q50 34 36 40 Z"), K.snow), s(line(38, 50, 42, 51), 1.4), s(line(58, 51, 62, 50), 1.4), ...staff(76, 92, 54), f(p("M76 54 C68 52 68 42 76 42 C84 42 84 50 80 52"), K.wood)]),
  mercador: () => folk("humano", {
    skin: SKINS[3]!, cloth: "#d49a48", hair: HAIRS[1]!, pants: K.dark,
    extra: ({ hy, top, hem, half, lx, ly, rx, ry }) => ({
      back: [f(p(`M${50 - half - 8} ${top - 6} C${50 - half - 14} ${top + 18} ${50 + half + 14} ${top + 18} ${50 + half + 8} ${top - 6} Z`), K.dark)],
      body: [f(p(`M40 ${top + 2} L60 ${top + 2} L62 ${hem - 4} Q50 ${hem} 38 ${hem - 4} Z`), "#8a3c3c"), f(el(50, top + 12, 4.5), K.gold, { ink: 1.8 })],
      front: [
        // Bolsa de moedas gorda na esquerda e cajado de viagem na direita.
        f(p(`M${lx - 9} ${ly + 10} C${lx - 13} ${ly + 24} ${lx + 11} ${ly + 24} ${lx + 9} ${ly + 10} L${lx + 4} ${ly + 2} L${lx - 4} ${ly + 2} Z`), K.gold),
        s(line(lx - 5, ly + 4, lx + 5, ly + 4), 2.2, K.dark),
        ...staff(rx + 2, ry, ry - 34),
      ],
      hat: [f(p(`M27 ${hy - 10} C26 ${hy - 28} 74 ${hy - 28} 73 ${hy - 10} Q50 ${hy - 4} 27 ${hy - 10} Z`), "#8a3c3c"), f(p(`M64 ${hy - 16} C74 ${hy - 32} 84 ${hy - 30} 86 ${hy - 22} C78 ${hy - 22} 72 ${hy - 16} 66 ${hy - 12} Z`), K.gold)],
    }),
  }),
  nobre: () => folk("humano", {
    skin: SKINS[0]!, cloth: "#9e384b", hair: HAIRS[3]!, robe: true,
    extra: ({ hy, top, hem, half, lx, ly, rx, ry }) => ({
      back: [f(p(`M${50 - half} ${top} C${50 - half - 14} ${top + 32} ${50 - half - 12} ${hem + 8} ${50 - half - 6} ${hem + 14} L${50 + half + 6} ${hem + 14} C${50 + half + 12} ${hem + 8} ${50 + half + 14} ${top + 32} ${50 + half} ${top} Z`), "#6b2333")],
      body: [
        f(p(`M34 ${top + 2} Q50 ${top + 14} 66 ${top + 2} L62 ${top + 14} Q50 ${top + 22} 38 ${top + 14} Z`), K.snow, { ink: 2 }),
        s(line(50, top + 16, 50, hem + 10), 3.4, K.gold),
      ],
      front: [
        ...scroll(rx + 2, ry - 4),
        f(poly(lx - 4, ly - 10, lx + 4, ly - 10, lx + 2, ly + 4, lx - 2, ly + 4), K.gold, { ink: 2 }),
        f(el(lx, ly - 13, 6, 4), K.gold, { ink: 2 }),
      ],
      hat: [f(poly(33, hy - 12, 37, hy - 26, 44, hy - 16, 50, hy - 29, 56, hy - 16, 63, hy - 26, 67, hy - 12), K.gold, { ink: 2 })],
    }),
  }),
  ferreiro: () => folk("anao", {
    skin: SKINS[4]!, cloth: "#6d7485", hair: HAIRS[4]!, beard: true, pants: K.dark,
    extra: ({ top, hem, lx, ly, rx, ry }) => ({
      body: [f(p(`M34 ${top + 4} L66 ${top + 4} L69 ${hem + 6} Q50 ${hem + 11} 31 ${hem + 6} Z`), K.dark, { angle: 1.4 }), s(line(38, top + 4, 38, top + 18), 2.4), s(line(62, top + 4, 62, top + 18), 2.4)],
      front: [
        // Martelo de forja na direita e ferradura incandescente na tenaz esquerda.
        ...staff(rx + 2, ry - 12, ry - 26),
        f(poly(rx - 9, ry - 36, rx + 13, ry - 36, rx + 13, ry - 21, rx - 9, ry - 21), K.steel),
        s(line(lx, ly + 4, lx - 3, ly - 18), 2.6, K.black),
        f(p(`M${lx - 10} ${ly - 16} C${lx - 12} ${ly - 30} ${lx + 6} ${ly - 30} ${lx + 4} ${ly - 16}`), K.fire, { ink: 2.2 }),
      ],
    }),
  }),
  mineira: () => folk("anao", {
    skin: SKINS[1]!, cloth: "#7f6344", hair: HAIRS[0]!, braids: true, pants: K.black,
    extra: ({ hy, R, lx, ly, rx, ry }) => ({
      front: [
        // Picareta apoiada no ombro direito e lampião aceso na esquerda.
        ...staff(rx + 2, ry - 8, ry - 40),
        f(p(`M${rx - 14} ${ry - 34} Q${rx + 2} ${ry - 48} ${rx + 18} ${ry - 32} Q${rx + 2} ${ry - 39} ${rx - 14} ${ry - 34} Z`), K.steel),
        ...lantern(lx - 1, ly + 2),
      ],
      hat: [
        f(p(`M${50 - R - 2} ${hy - 4} C${50 - R - 2} ${hy - 26} ${50 + R + 2} ${hy - 26} ${50 + R + 2} ${hy - 4} Q50 ${hy - 11} ${50 - R - 2} ${hy - 4} Z`), K.steel),
        f(poly(46, hy - 22, 54, hy - 22, 54, hy - 12, 46, hy - 12), K.snow, { ink: 1.8 }),
        f(p(`M50 ${hy - 22} C45 ${hy - 28} 50 ${hy - 34} 50 ${hy - 36} C53 ${hy - 31} 56 ${hy - 26} 50 ${hy - 22} Z`), K.fire, { ink: 1.6 }),
      ],
    }),
  }),
  sabio: () => folk("elfo", {
    skin: SKINS[0]!, cloth: "#3b5699", hair: "#d8dee9", robe: true, longHair: true,
    extra: ({ hy, top, hem, lx, ly, rx, ry }) => ({
      body: [f(poly(43, top + 1, 57, top + 1, 59, hem + 10, 41, hem + 10), K.gold, { tint: 0.72 }), s(line(50, top + 4, 50, hem + 8), 1.8, "#3b5699")],
      front: [
        // Livro aberto na esquerda e pena branca na direita.
        f(poly(lx - 13, ly - 10, lx, ly - 6, lx, ly + 11, lx - 13, ly + 7), K.bone, { ink: 2 }),
        f(poly(lx, ly - 6, lx + 13, ly - 10, lx + 13, ly + 7, lx, ly + 11), K.bone, { ink: 2 }),
        s(line(lx, ly - 6, lx, ly + 11), 2),
        f(p(`M${rx} ${ry + 4} C${rx - 4} ${ry - 14} ${rx + 8} ${ry - 26} ${rx + 14} ${ry - 32} C${rx + 12} ${ry - 16} ${rx + 6} ${ry - 6} ${rx} ${ry + 4} Z`), K.snow, { ink: 1.8 }),
      ],
      hat: [s(p(`M34 ${hy - 10} Q50 ${hy - 18} 66 ${hy - 10}`), 2.8, K.gold), f(el(50, hy - 14, 3.5), "#6fc3e6", { ink: 1.5 })],
    }),
  }),
  batedora: () => folk("elfo", {
    skin: SKINS[1]!, cloth: "#3e7d4f", hair: HAIRS[2]!, longHair: true, pants: K.dark,
    extra: ({ top, half, lx, ly, rx, ry }) => ({
      back: [
        f(poly(65, top - 12, 74, top - 8, 63, top + 16, 55, top + 12), K.wood),
        s(line(69, top - 12, 75, top - 24), 1.8), s(line(73, top - 8, 80, top - 20), 1.8),
      ],
      body: [
        f(p(`M${50 - half - 2} ${top + 2} Q50 ${top + 14} ${50 + half + 2} ${top + 2} L${50 + half + 5} ${top + 18} Q50 ${top + 25} ${50 - half - 5} ${top + 18} Z`), "#2c5e3a"),
        f(el(50, top + 12, 4), K.gold, { ink: 1.6 }),
      ],
      front: [
        // Luneta de latão na direita e mapa enrolado na esquerda.
        f(poly(rx - 3, ry - 4, rx + 13, ry - 20, rx + 18, ry - 15, rx + 2, ry + 1), K.gold, { ink: 2 }),
        ...scroll(lx - 1, ly),
      ],
    }),
  }),
  cozinheiro: () => folk("halfling", {
    skin: SKINS[4]!, cloth: "#e8d9b8", hair: HAIRS[0]!, curly: true, pants: "#6a7b99",
    extra: ({ hy, top, hem, lx, ly, rx, ry }) => ({
      body: [
        f(p(`M37 ${top + 8} L63 ${top + 8} L67 ${hem + 2} Q50 ${hem + 7} 33 ${hem + 2} Z`), K.snow),
        s(line(44, top + 10, 44, hem + 2), 1.6, "#c65b5b"), s(line(56, top + 10, 56, hem + 2), 1.6, "#c65b5b"),
      ],
      front: [
        // Frigideira fumegante na direita e colher de pau na esquerda.
        s(line(rx - 2, ry + 2, rx + 10, ry - 6), 3.4, K.black),
        f(el(rx + 15, ry - 10, 10, 6), K.black, { tint: 0.85 }),
        s(p(`M${rx + 12} ${ry - 18} Q${rx + 8} ${ry - 26} ${rx + 14} ${ry - 32}`), 1.8, K.stone),
        s(line(lx, ly + 4, lx - 4, ly - 18), 3, K.wood),
        f(el(lx - 5, ly - 22, 5, 6), K.wood, { ink: 2 }),
      ],
      hat: [f(p(`M30 ${hy - 12} C22 ${hy - 30} 38 ${hy - 42} 50 ${hy - 38} C62 ${hy - 42} 78 ${hy - 30} 70 ${hy - 12} Q50 ${hy - 8} 30 ${hy - 12} Z`), K.snow)],
    }),
  }),
  mensageira: () => folk("halfling", {
    skin: SKINS[2]!, cloth: "#cf6846", hair: HAIRS[1]!, curly: true, pants: K.dark,
    extra: ({ hy, top, hem, half, lx, ly, rx, ry }) => ({
      body: [
        s(line(50 - half + 2, top + 2, 50 + half - 2, hem - 6), 4.6, K.wood),
        f(poly(50 + half - 8, hem - 14, 50 + half + 8, hem - 14, 50 + half + 6, hem + 2, 50 + half - 10, hem + 2), K.dark),
      ],
      front: [
        // Carta selada erguida na direita e cornetinha de correio na esquerda.
        f(poly(rx - 4, ry - 18, rx + 14, ry - 18, rx + 14, ry - 4, rx - 4, ry - 4), K.snow, { ink: 2 }),
        s(line(rx - 4, ry - 18, rx + 5, ry - 10, rx + 14, ry - 18), 1.6),
        f(el(rx + 5, ry - 10, 2.8), K.red, { ink: 1.2 }),
        f(poly(lx + 4, ly - 2, lx - 12, ly - 10, lx - 12, ly + 4, lx + 4, ly + 1), K.gold, { ink: 2 }),
      ],
      hat: [f(p(`M29 ${hy - 10} C30 ${hy - 26} 70 ${hy - 26} 71 ${hy - 10} Q50 ${hy - 5} 29 ${hy - 10} Z`), "#3e7d4f"), f(p(`M62 ${hy - 16} C72 ${hy - 30} 82 ${hy - 28} 84 ${hy - 20} Z`), K.gold)],
    }),
  }),
  capitao: () => folk("draconato", {
    skin: "#c98a3e", cloth: K.steel, horn: K.dark, pants: "#783034",
    extra: ({ top, hem, half, lx, ly, rx, ry }) => ({
      back: [f(p(`M${50 - half} ${top + 2} C${50 - half - 14} ${top + 30} ${50 - half - 12} ${hem + 6} ${50 - half - 6} ${hem + 12} L${50 + half + 6} ${hem + 12} C${50 + half + 12} ${hem + 6} ${50 + half + 14} ${top + 30} ${50 + half} ${top + 2} Z`), "#9e3438")],
      body: [
        f(poly(40, top + 2, 60, top + 2, 62, hem, 38, hem), "#9e3438", { angle: 1.3 }),
        f(el(50, top + 16, 6), K.gold, { ink: 1.8 }),
        f(el(50 - half + 2, top + 6, 9, 6), K.gold, { ink: 2 }),
        f(el(50 + half - 2, top + 6, 9, 6), K.gold, { ink: 2 }),
      ],
      front: [
        // Alabarda de guarda real na direita e escudo brasão na esquerda.
        ...staff(rx + 2, ry - 4, ry - 54),
        f(poly(rx + 2, ry - 66, rx + 7, ry - 50, rx - 3, ry - 50), K.steel),
        f(p(`M${rx + 2} ${ry - 50} C${rx + 14} ${ry - 54} ${rx + 18} ${ry - 38} ${rx + 12} ${ry - 28} Q${rx + 6} ${ry - 36} ${rx + 2} ${ry - 34} Z`), K.steel),
        ...shield(lx, ly + 2, "#9e3438"),
      ],
    }),
  }),
  sacerdotisa: () => folk("draconato", {
    skin: "#6ca6cf", cloth: K.snow, horn: K.ice, robe: true,
    extra: ({ top, hem, lx, ly, rx, ry }) => ({
      body: [
        f(poly(42, top + 2, 58, top + 2, 60, hem + 12, 40, hem + 12), K.gold, { tint: 0.72 }),
        f(el(50, top + 16, 7), K.gold, { ink: 2 }),
        s(line(50, top + 7, 50, top + 25), 1.6), s(line(41, top + 16, 59, top + 16), 1.6),
      ],
      front: [
        // Incensário fumegante na direita e pergaminho sagrado na esquerda.
        s(line(rx + 2, ry + 2, rx + 2, ry + 16), 2),
        f(el(rx + 2, ry + 20, 7, 6), K.gold),
        s(p(`M${rx + 2} ${ry + 12} Q${rx - 5} ${ry + 2} ${rx + 4} ${ry - 8}`), 1.8, K.stone),
        ...scroll(lx - 1, ly),
      ],
    }),
  }),
  engenhoqueiro: () => folk("gnomo", {
    skin: SKINS[0]!, cloth: "#5f8c8f", hair: "#cfd4de", mustache: true, pants: K.dark,
    extra: ({ hy, top, hem, lx, ly, rx, ry }) => ({
      body: [
        f(p(`M36 ${top + 6} L64 ${top + 6} L66 ${hem} Q50 ${hem + 5} 34 ${hem} Z`), K.wood, { angle: 1.4 }),
        s(line(40, hem - 14, 60, hem - 14), 2.4, K.gold),
      ],
      front: [
        // Chave inglesa na direita e engrenagem dourada na esquerda.
        s(line(rx + 1, ry + 4, rx + 1, ry - 22), 4.6, K.steel),
        s(line(rx + 1, ry + 4, rx + 1, ry - 22), 1.8),
        f(p(`M${rx - 7} ${ry - 32} C${rx - 9} ${ry - 20} ${rx + 11} ${ry - 20} ${rx + 9} ${ry - 32} L${rx + 4} ${ry - 24} L${rx - 2} ${ry - 24} Z`), K.steel),
        f(el(lx - 2, ly - 4, 10), K.gold), f(el(lx - 2, ly - 4, 4), C.paper, { ink: 1.8 }),
      ],
      hat: [
        // Óculos de latão apoiados na testa.
        s(line(32, hy - 11, 68, hy - 11), 3.4, K.dark),
        f(el(41, hy - 11, 7), K.gold), f(el(41, hy - 11, 4.2), K.ice, { ink: 1.5 }),
        f(el(59, hy - 11, 7), K.gold), f(el(59, hy - 11, 4.2), K.ice, { ink: 1.5 }),
      ],
    }),
  }),
  alquimista: () => folk("gnomo", {
    skin: SKINS[4]!, cloth: "#dfd8c5", hair: "#9b59a6", robe: true,
    extra: ({ hy, top, hem, lx, ly, rx, ry }) => ({
      body: [
        f(el(43, hem - 14, 5, 4), "#67c74a", { ink: 0, tint: 0.7 }),
        f(el(57, hem - 6, 4.5, 3.5), K.purple, { ink: 0, tint: 0.7 }),
        s(line(50, top + 4, 50, hem + 8), 1.8),
      ],
      front: [
        // Óculos redondos + frasco verde borbulhante e poção rosa.
        s(el(42.5, hy + 2, 6), 1.8), s(el(57.5, hy + 2, 6), 1.8), s(line(48.5, hy + 2, 51.5, hy + 2), 1.6),
        f(el(rx + 3, ry - 6, 8.5), "#67c74a"), f(poly(rx, ry - 18, rx + 6, ry - 18, rx + 6, ry - 12, rx, ry - 12), K.ice, { ink: 1.8 }),
        f(el(rx + 3, ry - 23, 3), "#b5f279", { ink: 1.2 }),
        f(el(lx - 2, ly - 4, 7), K.pink), f(poly(lx - 4, ly - 14, lx, ly - 14, lx, ly - 9, lx - 4, ly - 9), K.ice, { ink: 1.6 }),
      ],
    }),
  }),
  menestrel: () => folk("meioelfo", {
    skin: SKINS[1]!, cloth: "#3b8c94", hair: HAIRS[2]!, pants: "#593b6b",
    extra: ({ hy, top, hem, lx, ly, rx, ry }) => ({
      body: [f(poly(43, top + 2, 57, top + 2, 55, hem - 10, 45, hem - 10), K.gold, { tint: 0.75 })],
      front: [
        // Alaúde atravessado na frente.
        f(p(`M${rx - 26} ${ry + 12} C${rx - 39} ${ry + 8} ${rx - 39} ${ry - 8} ${rx - 24} ${ry - 8} C${rx - 16} ${ry - 8} ${rx - 14} ${ry - 4} ${rx - 10} ${ry - 6} C${rx - 6} ${ry + 6} ${rx - 14} ${ry + 15} ${rx - 26} ${ry + 12} Z`), K.wood),
        f(el(rx - 25, ry + 1, 4.2), K.dark, { ink: 1.5 }),
        s(line(rx - 12, ry - 2, rx + 12, ry - 20), 3.8),
        s(p(`M${lx - 4} ${ly - 14} Q${lx} ${ly - 22} ${lx + 6} ${ly - 16}`), 2, K.purple),
      ],
      hat: [
        f(p(`M25 ${hy - 9} C34 ${hy - 28} 68 ${hy - 28} 76 ${hy - 12} Q50 ${hy - 5} 25 ${hy - 9} Z`), "#593b6b"),
        f(p(`M60 ${hy - 19} C70 ${hy - 36} 82 ${hy - 34} 86 ${hy - 26} C77 ${hy - 25} 71 ${hy - 18} 64 ${hy - 14} Z`), K.gold),
      ],
    }),
  }),
  diplomata: () => folk("meioelfo", {
    skin: SKINS[2]!, cloth: "#2e7a64", hair: HAIRS[1]!, robe: true, longHair: true,
    extra: ({ hy, top, hem, half, lx, ly, rx, ry }) => ({
      back: [f(p(`M${50 - half} ${top + 2} C${50 - half - 12} ${top + 30} ${50 - half - 10} ${hem + 8} ${50 - half - 4} ${hem + 12} L${50 + half + 4} ${hem + 12} C${50 + half + 10} ${hem + 8} ${50 + half + 12} ${top + 30} ${50 + half} ${top + 2} Z`), "#1f5446")],
      body: [f(el(50, top + 10, 5), K.gold, { ink: 1.8 }), s(line(38, top + 14, 62, top + 14), 2, K.gold)],
      front: [
        // Tratado selado na direita e leque dourado na esquerda.
        ...scroll(rx + 2, ry - 4),
        f(p(`M${lx} ${ly + 2} L${lx - 14} ${ly - 10} Q${lx - 2} ${ly - 20} ${lx + 10} ${ly - 10} Z`), K.gold, { ink: 1.8 }),
        s(line(lx, ly + 2, lx - 6, ly - 13), 1.4), s(line(lx, ly + 2, lx + 2, ly - 13), 1.4),
      ],
      hat: [f(el(62, hy - 14, 5, 4), K.gold, { ink: 1.6 })],
    }),
  }),
  estalajadeiro: () => folk("meioorc", {
    skin: "#93b07a", cloth: "#b87a46", hair: HAIRS[1]!, pants: K.dark,
    extra: ({ top, hem, lx, ly, rx, ry }) => ({
      body: [f(p(`M34 ${top + 8} L66 ${top + 8} L69 ${hem + 4} Q50 ${hem + 10} 31 ${hem + 4} Z`), K.snow)],
      front: [
        // Barrilzinho no ombro direito e caneca espumando na esquerda.
        f(p(`M${rx - 12} ${ry - 34} Q${rx + 2} ${ry - 40} ${rx + 14} ${ry - 34} C${rx + 19} ${ry - 22} ${rx + 19} ${ry - 10} ${rx + 14} ${ry - 2} Q${rx + 2} ${ry + 3} ${rx - 12} ${ry - 2} C${rx - 16} ${ry - 12} ${rx - 16} ${ry - 24} ${rx - 12} ${ry - 34} Z`), K.wood),
        s(p(`M${rx - 14} ${ry - 24} Q${rx + 1} ${ry - 20} ${rx + 16} ${ry - 24}`), 2.4),
        s(p(`M${rx - 14} ${ry - 10} Q${rx + 1} ${ry - 6} ${rx + 16} ${ry - 10}`), 2.4),
        f(poly(lx - 8, ly - 10, lx + 8, ly - 10, lx + 6, ly + 6, lx - 6, ly + 6), K.wood, { ink: 2 }),
        f(p(`M${lx - 9} ${ly - 10} C${lx - 9} ${ly - 17} ${lx + 9} ${ly - 17} ${lx + 9} ${ly - 10} Z`), K.snow, { ink: 1.8 }),
      ],
    }),
  }),
  capataz: () => folk("meioorc", {
    skin: "#86a56b", cloth: "#6d4a2f", hair: HAIRS[0]!, pants: K.black,
    extra: ({ hy, top, hem, lx, ly, rx, ry }) => ({
      body: [
        f(poly(43, hem - 25, 57, hem - 25, 57, hem - 17, 43, hem - 17), K.gold, { ink: 1.8 }),
        s(line(36, top + 6, 46, hem - 20), 2.4, K.dark), s(line(64, top + 6, 54, hem - 20), 2.4, K.dark),
      ],
      front: [
        // Trança lateral + malho de obra na direita e lampião na esquerda.
        f(p(`M66 ${hy + 2} C73 ${hy + 16} 72 ${hy + 32} 66 ${hy + 38} C61 ${hy + 32} 62 ${hy + 16} 63 ${hy + 2} Z`), HAIRS[0]!, { gap: 2.4 }),
        ...staff(rx + 1, ry - 6, ry - 26),
        f(poly(rx - 9, ry - 38, rx + 11, ry - 38, rx + 11, ry - 22, rx - 9, ry - 22), K.wood),
        ...lantern(lx - 1, ly + 2),
      ],
    }),
  }),
  cartomante: () => folk("tiefling", {
    skin: "#c7748b", cloth: "#6c489c", hair: HAIRS[1]!, robe: true, horn: K.black,
    extra: ({ hy, top, hem, lx, ly, rx, ry }) => ({
      body: [
        f(p(`M32 ${top + 4} Q50 ${top + 22} 68 ${top + 4} L65 ${top + 22} Q50 ${top + 32} 35 ${top + 22} Z`), "#945cc2"),
        f(el(50, top + 20, 3.5), K.gold, { ink: 1.4 }),
        s(line(42, hem - 8, 58, hem - 8), 2, K.gold),
      ],
      front: [
        // Leque de três cartas de tarô na direita e bola de cristal luminosa na esquerda.
        f(poly(rx - 8, ry - 18, rx + 2, ry - 20, rx + 4, ry - 2, rx - 6, ry), K.purple, { ink: 1.8 }),
        f(poly(rx, ry - 22, rx + 10, ry - 20, rx + 8, ry - 2, rx - 2, ry - 4), K.gold, { ink: 1.8 }),
        f(poly(rx + 8, ry - 18, rx + 18, ry - 14, rx + 12, ry + 2, rx + 2, ry - 2), K.purple, { ink: 1.8 }),
        f(el(lx - 1, ly - 8, 10), "#a8d8f5"), f(el(lx - 4, ly - 11, 3.2), K.snow, { ink: 0, tint: 0.9 }),
      ],
      hat: [s(p(`M31 ${hy - 11} Q50 ${hy - 17} 69 ${hy - 11}`), 3, K.gold), f(el(50, hy - 14, 3.4), K.red, { ink: 1.4 })],
    }),
  }),
  comerciante: () => folk("tiefling", {
    skin: "#d2707a", cloth: "#286b7a", hair: HAIRS[1]!, pants: K.black, horn: K.black,
    extra: ({ hy, top, hem, lx, ly, rx, ry }) => ({
      body: [
        f(poly(42, top + 2, 58, top + 2, 58, hem - 6, 42, hem - 6), K.gold, { tint: 0.72 }),
        s(line(50, top + 4, 50, hem - 8), 2, "#286b7a"),
      ],
      front: [
        // Argola dourada no chifre, balança de ouro na direita e caixinha de raridades na esquerda.
        s(el(72, hy - 22, 4), 2.4, K.gold),
        s(line(rx + 2, ry + 2, rx + 2, ry - 18), 2.6, K.gold),
        s(line(rx - 9, ry - 16, rx + 13, ry - 16), 2.6, K.gold),
        f(p(`M${rx - 13} ${ry - 8} Q${rx - 9} ${ry - 2} ${rx - 5} ${ry - 8} Z`), K.gold, { ink: 1.5 }),
        f(p(`M${rx + 9} ${ry - 8} Q${rx + 13} ${ry - 2} ${rx + 17} ${ry - 8} Z`), K.gold, { ink: 1.5 }),
        f(poly(lx - 10, ly - 10, lx + 8, ly - 10, lx + 8, ly + 4, lx - 10, ly + 4), K.wood, { ink: 2 }),
        s(line(lx - 10, ly - 4, lx + 8, ly - 4), 2, K.gold),
      ],
    }),
  }),
};

/* ---------- objetos ---------- */

const PROP_ART: Record<string, () => Sprite> = {
  pinheiro: () => ({ w: 110, h: 168, shapes: [f(poly(49, 140, 61, 140, 63, 165, 47, 165), K.wood), f(p("M55 74 L98 142 Q78 136 70 146 Q55 138 42 146 Q30 136 12 142 Z"), "#2f8060", { gap: 3.4, angle: 1.1 }), f(p("M55 40 L88 104 Q74 98 66 108 Q55 100 45 108 Q36 98 22 104 Z"), "#2f8060", { gap: 3.4, angle: 1.1 }), f(p("M55 5 L78 64 Q66 60 55 68 Q44 60 32 64 Z"), "#2f8060", { gap: 3.4, angle: 1.1 }), f(p("M55 5 L67 36 Q60 32 55 40 Q50 32 43 36 Z"), K.snow, { ink: 2, tint: 0.95 }), f(p("M24 100 Q34 92 42 98 Q36 104 24 104 Z"), K.snow, { ink: 1.8, tint: 0.95 }), f(p("M74 132 Q84 126 96 141 Q84 140 74 138 Z"), K.snow, { ink: 1.8, tint: 0.95 })] }),
  arvore: () => ({ w: 130, h: 160, shapes: [f(p("M56 154 C60 130 58 110 54 98 L76 98 C72 116 74 136 80 155 Q68 160 56 154 Z"), K.wood), f(p("M22 84 C4 78 8 48 28 46 C28 18 62 6 76 20 C100 10 122 32 112 54 C130 66 118 94 98 92 C88 110 60 108 52 96 C40 104 22 98 22 84 Z"), K.leaf, { gap: 4 }), s(p("M40 62 Q48 54 56 62"), 2.2), s(p("M76 46 Q84 38 92 46"), 2.2), s(p("M66 80 Q74 72 82 80"), 2.2)] }),
  pedra: () => ({ w: 104, h: 70, shapes: [f(p("M10 64 C6 44 22 24 44 18 C62 6 88 20 92 42 C100 52 96 66 88 66 Q50 70 10 64 Z"), K.stone, { gap: 4 }), s(p("M44 20 C42 34 52 40 48 54"), 2), s(p("M70 24 C76 34 70 42 78 50"), 1.8)] }),
  arbusto: () => ({ w: 104, h: 66, shapes: [f(p("M10 62 C0 46 14 32 26 34 C28 14 52 8 60 22 C78 12 94 28 86 42 C100 46 98 64 88 63 Q50 68 10 62 Z"), K.moss, { gap: 3.4 }), ...[[34, 42], [58, 34], [72, 50]].map(([x, y]) => f(el(x!, y!, 4), K.red, { ink: 1.7 }))] }),
  mesa: () => ({ w: 116, h: 78, shapes: [f(poly(18, 38, 27, 38, 27, 75, 19, 75), K.dark), f(poly(89, 38, 98, 38, 97, 75, 89, 75), K.dark), f(p("M8 30 L108 30 L104 44 L12 44 Z"), K.wood), f(p("M50 30 L52 14 L66 14 L68 30 Z"), K.cloth), s(p("M66 17 Q75 21 67 27"), 2.2), f(el(32, 27, 11, 4), K.steel, { ink: 2 }), f(el(32, 23, 6, 4), K.red, { ink: 1.8 })] }),
  bau: () => ({ w: 100, h: 74, shapes: [f(p("M12 34 L88 34 L86 71 L14 71 Z"), K.wood), f(p("M10 35 C8 6 92 6 90 35 Z"), K.wood, { angle: 0.6 }), s(line(30, 12, 28, 71), 3.4), s(line(70, 12, 72, 71), 3.4), f(poly(43, 28, 57, 28, 57, 46, 43, 46), K.gold), dot(50, 36, 2.6)] }),
  barril: () => ({ w: 78, h: 88, shapes: [f(p("M16 12 Q39 4 62 12 C72 34 72 58 62 82 Q39 89 16 82 C6 58 6 34 16 12 Z"), K.wood, { angle: 1.5 }), s(p("M11 28 Q39 36 67 28"), 3.4), s(p("M11 64 Q39 72 67 64"), 3.4), f(el(39, 13, 22, 6), K.dark, { ink: 2.2 })] }),
  fogueira: () => ({ w: 104, h: 90, shapes: [f(p("M30 78 C16 58 34 50 38 30 C46 38 46 44 50 14 C66 28 60 42 68 46 C70 40 72 38 74 32 C86 54 86 66 72 80 Z"), K.fire), f(p("M42 78 C34 62 46 58 50 42 C58 54 66 62 60 78 Z"), K.gold, { ink: 1.8 }), f(p("M14 72 L24 68 L88 82 L84 90 Z"), K.wood), f(p("M90 72 L80 68 L16 82 L20 90 Z"), K.wood)] }),
  tocha: () => ({ w: 60, h: 118, shapes: [f(poly(26, 50, 35, 50, 33, 114, 28, 114), K.wood), f(poly(21, 46, 40, 46, 37, 58, 24, 58), K.dark), f(p("M20 46 C8 30 26 26 30 6 C38 20 52 28 41 46 Q30 52 20 46 Z"), K.fire), f(p("M26 46 C22 36 30 34 31 24 C38 34 38 40 35 46 Z"), K.gold, { ink: 1.5 })] }),
  /** Sem chama e com um fio de fumaça. Como a porta aberta, não estão em PROPS: é o mestre que apaga. */
  fogueiraApagada: () => ({ w: 104, h: 90, shapes: [s(p("M50 60 C42 48 60 42 50 30 C42 20 56 14 52 4"), 2.2), f(p("M34 78 Q52 58 70 78 Z"), K.dark), f(p("M14 72 L24 68 L88 82 L84 90 Z"), K.wood), f(p("M90 72 L80 68 L16 82 L20 90 Z"), K.wood)] }),
  tochaApagada: () => ({ w: 60, h: 118, shapes: [s(p("M31 40 C22 30 40 24 31 12 C27 6 34 4 32 0"), 2), f(poly(26, 50, 35, 50, 33, 114, 28, 114), K.wood), f(poly(21, 44, 40, 44, 37, 58, 24, 58), K.black)] }),
  porta: () => ({ w: 100, h: 126, shapes: [f(p("M8 122 L8 48 C8 -2 92 -2 92 48 L92 122 L80 122 L80 50 C80 14 20 14 20 50 L20 122 Z"), K.stone), f(p("M20 122 L20 50 C20 14 80 14 80 50 L80 122 Z"), K.wood, { angle: 1.5 }), s(line(40, 24, 40, 122), 2), s(line(60, 24, 60, 122), 2), s(line(20, 58, 80, 58), 4), s(line(20, 98, 80, 98), 4), f(el(70, 78, 4.5), K.gold, { ink: 2 })] }),
  /** Mesmo batente; a folha gira para quem olha. Não está em PROPS: ninguém escolhe, a porta é que abre. */
  portaAberta: () => ({ w: 100, h: 132, shapes: [f(p("M20 122 L20 50 C20 14 80 14 80 50 L80 122 Z"), K.black, { tint: 0.92, gap: 2.4 }), f(p("M8 122 L8 48 C8 -2 92 -2 92 48 L92 122 L80 122 L80 50 C80 14 20 14 20 50 L20 122 Z"), K.stone), f(p("M80 122 L80 46 Q70 28 57 34 L55 131 Z"), K.wood, { angle: 1.3 }), s(line(68, 34, 68, 126), 2), s(line(56, 60, 80, 62), 3.6), s(line(55, 106, 80, 100), 3.6), f(el(60, 82, 4), K.gold, { ink: 2 })] }),
  coluna: () => ({ w: 78, h: 136, shapes: [f(poly(10, 120, 68, 120, 70, 133, 8, 133), K.stone), f(p("M18 120 L20 30 L40 26 L46 36 L58 32 L60 120 Z"), K.stone, { angle: 1.5 }), s(line(31, 34, 30, 118), 1.9), s(line(46, 40, 47, 118), 1.9), f(p("M12 34 L16 18 L36 20 L42 30 L40 38 L14 40 Z"), K.stone)] }),
  altar: () => ({ w: 116, h: 88, shapes: [f(poly(22, 42, 94, 42, 98, 85, 18, 85), K.stone), f(poly(10, 28, 106, 28, 102, 43, 14, 43), K.stone), f(p("M42 28 L74 28 L78 62 L66 56 L58 66 L50 56 L38 62 Z"), K.purple), f(poly(20, 28, 20, 10, 28, 10, 28, 28), K.snow), f(p("M24 10 C18 4 24 0 24 -2 C28 2 30 6 24 10 Z"), K.fire, { ink: 1.6 }), f(poly(88, 28, 88, 14, 96, 14, 96, 28), K.snow), f(p("M92 14 C86 8 92 4 92 2 C96 6 98 10 92 14 Z"), K.fire, { ink: 1.6 })] }),
  cristal: () => ({ w: 92, h: 112, shapes: [f(poly(12, 104, 6, 70, 18, 52, 32, 72, 32, 106), K.ice), f(poly(58, 106, 60, 64, 76, 44, 88, 66, 82, 104), K.ice), f(poly(28, 108, 24, 40, 46, 5, 66, 38, 62, 108), "#6fc3e6"), s(line(46, 6, 44, 107), 1.8), s(line(24, 41, 45, 50), 1.6), s(line(45, 50, 66, 39), 1.6)] }),
  tenda: () => ({ w: 150, h: 116, shapes: [f(p("M75 10 L142 112 Q75 118 8 112 Z"), K.cloth, { gap: 4 }), f(p("M75 12 L98 113 L52 113 Z"), K.black, { tint: 0.85 }), f(p("M75 12 L56 113 L36 112 Z"), "#c4ab7a"), s(line(75, 12, 66, 1), 3), s(line(75, 12, 84, 0), 3), s(poly(112, 82, 122, 80, 124, 92, 114, 93), 2)] }),
  placa: () => ({ w: 90, h: 104, shapes: [f(poly(40, 20, 49, 20, 50, 101, 39, 101), K.wood), f(p("M10 22 L68 20 L82 34 L68 48 L10 46 Z"), K.wood), s(line(20, 30, 58, 29), 2.2), s(line(20, 38, 48, 37), 2.2)] }),
  casa: () => ({ w: 180, h: 170, shapes: [f(poly(26, 84, 154, 84, 152, 165, 28, 165), K.cloth), f(p("M90 12 L172 88 L158 96 L90 38 L22 96 L8 88 Z"), "#c4573c"), f(poly(90, 38, 152, 90, 28, 90), K.cloth), f(poly(76, 116, 106, 116, 106, 165, 76, 165), K.wood), dot(100, 142, 2.6), f(poly(38, 106, 62, 106, 62, 130, 38, 130), K.gold), s(line(50, 106, 50, 130), 2), s(line(38, 118, 62, 118), 2), f(poly(120, 106, 144, 106, 144, 130, 120, 130), K.gold), s(line(132, 106, 132, 130), 2), s(line(120, 118, 144, 118), 2), f(poly(126, 24, 144, 24, 144, 62, 126, 46), K.stone)] }),
};

const ART: Record<string, () => Sprite> = { ...MONSTER_ART, urso: MONSTER_ART.ursocoruja!, ...NPC_ART, ...PROP_ART };
export const hasArt = (look: string): boolean => look in ART;
export const spriteOf = (look: string): Sprite => (ART[look] ?? PROP_ART.pedra!)();

/* ---------- pintura ---------- */

export type PaintOptions = { scale: number; seed: number; /** Beira de papel branco, em unidades do desenho. */ edge?: number; flip?: boolean; down?: boolean };
export const EDGE = 6;

/** Recorta: beira de papel, lápis de cor por dentro, caneta por cima. O canvas já deve ter espaço para a beira. */
export function paintSprite(ctx: CanvasRenderingContext2D, sprite: Sprite, o: PaintOptions): void {
  const edge = o.edge ?? EDGE;
  const shapes = o.flip ? mirror(sprite.shapes, sprite.w / 2) : sprite.shapes;
  ctx.save();
  ctx.scale(o.scale, o.scale);
  ctx.translate(edge, edge);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  if (edge > 0) {
    for (const [width, color] of [[edge * 2 + 1.6, "#a9b4c9"], [edge * 2, C.paper]] as const) {
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (const q of shapes) trace(ctx, q.l);
      ctx.stroke();
      ctx.fill();
    }
  }
  shapes.forEach((q, i) => {
    const seed = hash(o.seed, i);
    if (q.fill) {
      ctx.fillStyle = C.paper;
      ctx.beginPath();
      trace(ctx, q.l);
      ctx.fill();
      pencil(ctx, q.l, { color: q.fill, seed, gap: q.gap ?? 3, ...(q.angle !== undefined ? { angle: q.angle } : {}), tint: q.tint ?? 0.5 });
    }
    const width = q.ink ?? 2.6;
    if (width > 0) ink(ctx, q.l, { color: q.color ?? C.pen, width, seed, amp: 0.7 });
  });
  if (o.down) {
    const a = { color: C.red as string, width: 7, amp: 1.6 };
    ink(ctx, line(sprite.w * 0.18, sprite.h * 0.2, sprite.w * 0.82, sprite.h * 0.86), { ...a, seed: 1 });
    ink(ctx, line(sprite.w * 0.82, sprite.h * 0.2, sprite.w * 0.18, sprite.h * 0.86), { ...a, seed: 2 });
  }
  ctx.restore();
}
