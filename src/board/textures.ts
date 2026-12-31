/** Chão e paredes: um punhado de desenhos por terreno, feitos uma vez e reaproveitados por toda a grade. */
import { hash, ellipse, ink, line, makeCanvas, pathLines, pencil, poly, rng, type Line } from "../ink/ink";
import { C } from "../ink/colors";
import { EFFECT_STYLE, type EffectKind } from "../../shared/effects";
import { isAnimatedTerrain, isFlowingSide, type Terrain } from "../../shared/map";

export const TEX = 128;
const VARIANTS = 5;
export const ANIM_FRAMES = 6;
const p = (d: string): Line => pathLines(d)[0] ?? [];

const COLORS: Record<Terrain, { top: string; side: string; tint: number }> = {
  ".": { top: C.paper, side: C.paper, tint: 0 },
  g: { top: "#74b657", side: "#a87445", tint: 0.5 },
  h: { top: "#48944c", side: "#6d5a3b", tint: 0.56 },
  t: { top: "#c79a62", side: "#9c6b3f", tint: 0.5 },
  p: { top: "#b4bbc8", side: "#8c94a5", tint: 0.5 },
  d: { top: "#aba49a", side: "#837c72", tint: 0.52 },
  r: { top: "#7f87a0", side: "#8a90a6", tint: 0.62 },
  k: { top: "#b85c46", side: "#9c4835", tint: 0.64 },
  m: { top: "#c98d50", side: "#94633a", tint: 0.55 },
  c: { top: "#c8484f", side: "#8f3238", tint: 0.6 },
  a: { top: "#4d9fdc", side: "#3a7fb8", tint: 0.55 },
  o: { top: "#2e74b5", side: "#1f5385", tint: 0.62 },
  b: { top: "#69854c", side: "#4c6137", tint: 0.56 },
  n: { top: "#cfe6f7", side: "#9dbbd6", tint: 0.42 },
  i: { top: "#8ed6ec", side: "#6cb9d4", tint: 0.6 },
  s: { top: "#eccb7a", side: "#c49c52", tint: 0.55 },
  l: { top: "#f0702c", side: "#b8452a", tint: 0.7 },
  f: { top: "#614946", side: "#453331", tint: 0.68 },
  v: { top: "#88cf38", side: "#5e9622", tint: 0.65 },
  u: { top: "#605a80", side: "#44405c", tint: 0.64 },
  e: { top: "#7768b8", side: "#56488d", tint: 0.6 },
  j: { top: "#74c7e8", side: "#4c9ec2", tint: 0.62 },
  w: { top: "#dcedfc", side: "#a6c5e8", tint: 0.42 },
  x: { top: "#353a54", side: "#22263b", tint: 0.84 },
  q: { top: "#86c45e", side: "#a87445", tint: 0.48 },
  y: { top: "#e3b843", side: "#a87445", tint: 0.58 },
  z: { top: "#8b6a4a", side: "#6b4f35", tint: 0.64 },
  F: { top: "#c98a45", side: "#8a5d38", tint: 0.5 },
  A: { top: "#93d3ea", side: "#5fb0d6", tint: 0.46 },
  M: { top: "#eceaf2", side: "#bfc0d0", tint: 0.4 },
  C: { top: "#8b8a90", side: "#5f5e66", tint: 0.55 },
  O: { top: "#b7a88c", side: "#7d6f58", tint: 0.55 },
  T: { top: "#8f8ba3", side: "#625e78", tint: 0.56 },
  E: { top: "#5d7a45", side: "#6d5a3b", tint: 0.6 },
  R: { top: "#7a6f69", side: "#6b605b", tint: 0.66 },
  V: { top: "#2f7d48", side: "#2a6b3d", tint: 0.66 },
};

/** A cor chapada do terreno, para a planta em miniatura. */
export const terrainColor = (t: Terrain): string => COLORS[t].top;

/** Quadro atual da animação para este quadrado: brisa, correnteza e nuvens correm juntas de um quadrado ao outro. */
export function terrainFrame(t: Terrain, x: number, y: number, tick: number): number {
  const mod = (n: number) => ((n % ANIM_FRAMES) + ANIM_FRAMES) % ANIM_FRAMES;
  if (t === "o") return mod(tick - x - Math.floor(y / 2));
  if (t === "h" || t === "y") return mod(tick + Math.floor((x + y) / 2));
  if (t === "w") return mod(tick - Math.floor(x / 2) + (y % 2));
  return mod(tick + (hash("af", x, y) % ANIM_FRAMES));
}

function detail(ctx: CanvasRenderingContext2D, t: Terrain, seed: number): void {
  const r = rng(seed);
  const at = () => 16 + r() * (TEX - 32);
  const pen = (l: Line, width = 2.2, color: string = C.pen, alpha = 0.75) => ink(ctx, l, { color, width, seed: hash(seed, l.length, Math.round(l[0]?.[0] ?? 0), Math.round(l[0]?.[1] ?? 0)), amp: 1.2, alpha });
  const v = ((seed % VARIANTS) + VARIANTS) % VARIANTS;
  switch (t) {
    case "g":
      for (let i = 0; i < (v < 3 ? 2 : 1); i++) {
        const [x, y] = [at(), at()];
        pen(line(x - 5, y - 9, x, y), 2, "#2d7a3c");
        pen(line(x, y - 13, x + 1, y), 2, "#2d7a3c");
        pen(line(x + 8, y - 8, x + 2, y), 2, "#2d7a3c");
      }
      if (v === 4) for (const [x, y] of [[40, 50], [84, 88]] as const) pencil(ctx, ellipse(x, y, 5), { color: "#f2c230", seed, tint: 1 });
      break;
    case "h":
      // Chão de mata densa com moitas de base; as folhas altas balançam na camada animada.
      for (let i = 0; i < 3; i++) {
        const [x, y] = [at(), at()];
        pencil(ctx, ellipse(x, y, 16, 10), { color: "#2d6b35", seed: hash(seed, i), gap: 3.4, tint: 0.55 });
      }
      if (v === 2) pencil(ctx, ellipse(86, 42, 4), { color: "#f2c230", seed, tint: 0.95 });
      if (v === 4) pencil(ctx, ellipse(38, 86, 4), { color: "#e86a82", seed, tint: 0.95 });
      break;
    case "t":
      for (let i = 0; i < 3; i++) pen(ellipse(at(), at(), 3 + r() * 3, 2 + r() * 2), 1.8, "#7a5130");
      if (v === 1) pen(p("M20 70 Q50 60 74 74"), 2, "#7a5130");
      break;
    case "p":
      if (v % 2) {
        pen(line(4, 64, 124, 62), 1.8, C.penSoft, 0.55);
        pen(line(v > 2 ? 44 : 74, 4, v > 2 ? 46 : 72, 63), 1.8, C.penSoft, 0.55);
        pen(line(v > 2 ? 84 : 36, 64, v > 2 ? 82 : 38, 124), 1.8, C.penSoft, 0.55);
      } else {
        pen(line(64, 4, 62, 124), 1.8, C.penSoft, 0.55);
        pen(line(4, v ? 40 : 84, 63, v ? 42 : 82), 1.8, C.penSoft, 0.55);
      }
      if (v === 2) pen(p("M84 30 L92 44 L88 56 L98 68"), 1.8);
      break;
    case "d": {
      // Paralelepípedos arredondados em fileiras alternadas, como rua de vila.
      const rows = [22, 52, 82, 110];
      rows.forEach((cy, row) => {
        const shift = (row % 2) * 18 + (v % 2) * 5;
        for (let col = 0; col < 3; col++) {
          const cx = 20 + col * 38 + (shift % 24) - 6;
          if (cx < 14 || cx > 114) continue;
          const rx = 14 + ((hash(seed, row, col) % 5) - 2);
          const ry = 10 + ((hash(seed, col, row) % 3) - 1);
          if ((row + col + v) % 4 === 0) pencil(ctx, ellipse(cx, cy, rx - 2, ry - 2), { color: "#d8d1c5", seed: hash(seed, row, col), gap: 3, tint: 0.65 });
          pen(ellipse(cx, cy, rx, ry), 1.8, "#5e584f", 0.72);
        }
      });
      if (v === 3) pencil(ctx, ellipse(64, 66, 6, 4), { color: "#5e9444", seed, tint: 0.85 });
      break;
    }
    case "r":
      for (let i = -3; i < 9; i++) pen(line(i * 18, 126, i * 18 + 50, 2), 1.8, C.pen, 0.3);
      break;
    case "k":
      // Topo de muro de tijolo: fiadas alternadas em terracota.
      for (const y of [32, 64, 96]) pen(line(3, y, 125, y + 1), 2, "#6e2c1f", 0.72);
      for (const [row, y] of [16, 48, 80, 112].entries()) {
        const off = (row % 2) * 28 + (v % 2) * 8;
        for (const x of [36 + off, 92 + off]) {
          const bx = ((x - 8) % 112) + 8;
          pen(line(bx, y - 15, bx, y + 15), 1.9, "#6e2c1f", 0.68);
        }
      }
      break;
    case "m":
      for (const y of [32, 64, 96]) pen(line(2, y, 126, y + 1), 2, "#6d4526");
      for (const [i, y] of [16, 48, 80, 112].entries()) {
        const x = 24 + ((i * 47 + v * 31) % 84);
        pen(line(x, y - 14, x, y + 14), 1.9, "#6d4526");
        pen(line(x + 8, y, x + 26, y + 1), 1.4, "#6d4526", 0.5);
      }
      break;
    case "c":
      // Tapete bordado de taverna ou salão real, com fios dourados.
      pen(poly(14, 14, 114, 14, 114, 114, 14, 114), 2.4, "#f2c230", 0.9);
      pen(poly(22, 22, 106, 22, 106, 106, 22, 106), 1.5, "#7c2026", 0.7);
      pencil(ctx, poly(64, 34, 94, 64, 64, 94, 34, 64), { color: "#e8a830", seed, gap: 4.5, tint: 0.45 });
      pen(poly(64, 34, 94, 64, 64, 94, 34, 64), 2, "#f2c230", 0.9);
      pen(poly(64, 48, 80, 64, 64, 80, 48, 64), 1.6, "#7c2026", 0.65);
      break;
    case "a":
      // Fundo suave; as ondas e brilhos vivem na camada animada.
      pencil(ctx, ellipse(42 + v * 9, 44, 24, 10), { color: "#307cc4", seed, gap: 5, angle: 0.05, tint: 0.3 });
      pencil(ctx, ellipse(82 - v * 6, 92, 22, 9), { color: "#307cc4", seed: seed + 1, gap: 5, angle: 0.05, tint: 0.28 });
      break;
    case "o":
      // Correnteza funda: faixas escuras sob a espuma animada.
      for (const y of [28, 66, 102]) pen(p(`M10 ${y} Q44 ${y - 8} 76 ${y + 3} Q100 ${y + 9} 118 ${y - 2}`), 2.4, "#184775", 0.52);
      break;
    case "b": {
      // Pântano: vitória-régia, lama e base de junco; bolhas borbulham na camada animada.
      pencil(ctx, ellipse(38 + v * 8, 82, 22, 13), { color: "#4d6636", seed, gap: 4, tint: 0.45 });
      const lx = 36 + v * 11;
      const ly = 44 + (v % 3) * 18;
      pencil(ctx, ellipse(lx, ly, 15, 11, 0.3, Math.PI * 1.92), { color: "#3f8c47", seed: seed + 2, gap: 2.8, tint: 0.78 });
      pen(ellipse(lx, ly, 15, 11, 0.3, Math.PI * 1.92), 1.9, "#27572d", 0.85);
      pen(line(lx, ly, lx + 13, ly + 2), 1.6, "#27572d", 0.85);
      if (v === 4) pencil(ctx, ellipse(lx - 2, ly - 2, 4.5), { color: "#f0a3b1", seed, tint: 0.95 });
      break;
    }
    case "n":
      if (v < 3) pen(p(`M${24 + v * 10} ${60 + v * 12} Q${50 + v * 8} ${46 + v * 12} ${78 + v * 6} ${62 + v * 10}`), 2, "#7fa8cc", 0.8);
      if (v === 3) for (let i = 0; i < 4; i++) pencil(ctx, ellipse(at(), at(), 2.4), { color: "#7fa8cc", seed, tint: 1 });
      break;
    case "i":
      pen(line(18 + v * 12, 24, 44 + v * 10, 54), 2, "#ffffff", 0.9);
      pen(line(30 + v * 12, 22, 48 + v * 10, 42), 2, "#ffffff", 0.9);
      if (v < 2) pen(p("M60 100 L76 84 L72 70 L92 58 M76 84 L96 92"), 1.8, "#2f86ad");
      break;
    case "s":
      for (let i = 0; i < 5; i++) pencil(ctx, ellipse(at(), at(), 1.8), { color: "#a87a30", seed, tint: 1 });
      if (v < 2) pen(p("M22 80 Q46 68 66 80 Q84 90 106 78"), 1.8, "#a87a30");
      break;
    case "l":
      // Crostas escuras na lava; poças douradas e bolhas pulsam na camada animada.
      pen(p(`M14 ${34 + v * 4} Q48 ${26 + v * 3} 74 ${40 + v * 2} L96 ${30 + v * 4}`), 2.4, "#8a2216", 0.65);
      pen(p(`M24 ${94 - v * 3} Q62 ${104 - v * 2} 106 ${88 - v * 3}`), 2.2, "#8a2216", 0.6);
      break;
    case "f":
      // Carvão rachado com braseiro aceso sob as chamas animadas.
      pencil(ctx, ellipse(64, 72, 34, 24), { color: "#d44b1e", seed, gap: 4.2, tint: 0.65 });
      pen(p("M22 86 L48 74 L68 92 L102 78"), 2.2, "#2b1c1c", 0.78);
      pen(p("M30 46 L54 58 L84 44"), 1.8, "#2b1c1c", 0.65);
      break;
    case "v":
      // Redemoinhos escuros no fundo do poço de ácido; bolhas borbulham por cima.
      pencil(ctx, ellipse(50 + v * 5, 58, 24, 16), { color: "#58991d", seed, gap: 4.5, tint: 0.45 });
      pen(p(`M24 ${88 - v * 4} Q64 ${74 + v * 4} 104 ${90 - v * 3}`), 2, "#3f7014", 0.55);
      break;
    case "u": {
      // Rocha do subterrâneo com rachaduras e pequenos cogumelos de base; o brilho pulsa na camada animada.
      pen(p(`M18 ${44 + v * 4} L46 ${56 + v * 2} L64 ${40 + v * 4} L96 ${52 - v * 2}`), 1.9, "#2d2945", 0.72);
      pen(p("M30 96 L58 84 L92 102"), 1.7, "#2d2945", 0.62);
      const spots = [[38, 42], [88, 86], [84, 38]] as const;
      for (const [i, [mx, my]] of spots.entries()) {
        if (i === 2 && v % 2 === 0) continue;
        pen(line(mx, my + 4, mx, my + 14), 3, "#d6d0e8", 0.9);
        pencil(ctx, p(`M${mx - 10} ${my + 6} Q${mx} ${my - 9} ${mx + 10} ${my + 6} Z`), { color: i % 2 ? "#9a7be0" : "#44c2c2", seed: hash(seed, i), gap: 2.5, tint: 0.75 });
        pen(p(`M${mx - 10} ${my + 6} Q${mx} ${my - 9} ${mx + 10} ${my + 6} Z`), 1.8, "#26213d", 0.85);
      }
      break;
    }
    case "e":
      // Laje entalhada para o círculo arcano; as runas acendem na camada animada.
      pen(poly(10, 10, 118, 10, 118, 118, 10, 118), 1.8, "#453778", 0.55);
      pen(ellipse(64, 64, 44), 1.8, "#453778", 0.58);
      pen(line(64, 14, 64, 24), 1.8, "#453778", 0.55);
      pen(line(64, 104, 64, 114), 1.8, "#453778", 0.55);
      pen(line(14, 64, 24, 64), 1.8, "#453778", 0.55);
      pen(line(104, 64, 114, 64), 1.8, "#453778", 0.55);
      break;
    case "j":
      // Facetas geométricas de cristal; os lampejos piscam na camada animada.
      pencil(ctx, poly(14, 20, 66, 12, 54, 64, 18, 56), { color: "#b6eeff", seed, gap: 3.5, tint: 0.65 });
      pencil(ctx, poly(66, 12, 114, 28, 98, 86, 54, 64), { color: "#52add4", seed: seed + 1, gap: 4, tint: 0.55 });
      pencil(ctx, poly(18, 56, 54, 64, 72, 114, 16, 106), { color: "#8cdbf5", seed: seed + 2, gap: 3.8, tint: 0.6 });
      pen(line(66, 12, 54, 64, 72, 114), 2, "#24678f", 0.78);
      pen(line(18, 56, 54, 64, 114, 28), 1.8, "#24678f", 0.72);
      pen(line(54, 64, 98, 86), 1.8, "#ffffff", 0.85);
      break;
    case "w":
      // Nuvens fofas de lápis claro; os redemoinhos deslizam na camada animada.
      pencil(ctx, ellipse(44, 54, 28, 18), { color: "#ffffff", seed, gap: 3.5, tint: 0.85 });
      pencil(ctx, ellipse(82, 74, 30, 19), { color: "#ffffff", seed: seed + 1, gap: 3.5, tint: 0.82 });
      pen(p("M20 66 Q44 76 68 64"), 1.8, "#84a8d1", 0.65);
      pen(p("M56 88 Q82 98 108 84"), 1.8, "#84a8d1", 0.65);
      break;
    case "x":
      // Abismo: borda rachada e miolo bem fundo; a bruma gira na camada animada.
      pencil(ctx, ellipse(64, 64, 42, 38), { color: "#151829", seed, gap: 3.4, tint: 0.85 });
      pen(p("M14 26 L32 34 L22 50"), 1.8, "#101221", 0.75);
      pen(p("M112 30 L94 40 L106 58"), 1.8, "#101221", 0.75);
      pen(p("M24 106 L44 96 L58 112"), 1.8, "#101221", 0.7);
      break;
    case "q":
      for (let i = 0; i < 5; i++) {
        const [x, y] = [at(), at()];
        const color = ["#e86a82", "#f2c230", "#ffffff", "#9a7be0"][(i + v) % 4]!;
        pen(line(x, y + 4, x - 1, y + 13), 2, "#2d7a3c");
        for (let k = 0; k < 4; k++) pencil(ctx, ellipse(x + Math.cos(k * 1.57) * 4.4, y + Math.sin(k * 1.57) * 4.4, 3.6), { color, seed: hash(seed, i, k), tint: 1 });
        pencil(ctx, ellipse(x, y, 2.4), { color: "#d9822b", seed: hash(seed, i), tint: 1 });
      }
      break;
    case "y":
      // Só os sulcos do arado; as espigas balançam na camada animada.
      for (const y of [22, 54, 86, 116]) pen(line(4, y, 124, y + 2), 2, "#9c742a", 0.45);
      break;
    case "z":
      pencil(ctx, ellipse(46 + v * 6, 46, 24, 13), { color: "#5a4230", seed, gap: 3.4, tint: 0.6 });
      pencil(ctx, ellipse(82 - v * 5, 92, 20, 11), { color: "#5a4230", seed: seed + 1, gap: 3.4, tint: 0.55 });
      pen(p(`M${32 + v * 6} 42 Q${44 + v * 6} 36 ${58 + v * 6} 41`), 2.2, "#ffffff", 0.7);
      if (v % 2) for (const [x, y] of [[88, 34], [100, 48], [22, 84], [34, 98]] as const) pen(ellipse(x, y, 5, 3.4), 1.8, "#4a3525", 0.7);
      break;
    case "F":
      for (let i = 0; i < 7; i++) {
        const [x, y, a] = [at(), at(), r() * 6.28];
        const [dx, dy] = [Math.cos(a) * 11, Math.sin(a) * 11];
        const leaf = p(`M${x - dx} ${y - dy} Q${x - dy * 0.8} ${y + dx * 0.8} ${x + dx} ${y + dy} Q${x + dy * 0.8} ${y - dx * 0.8} ${x - dx} ${y - dy} Z`);
        pencil(ctx, leaf, { color: ["#d8552f", "#e8a830", "#a8492a", "#c9742b"][i % 4]!, seed: hash(seed, i), gap: 2.6, tint: 0.8 });
        pen(leaf, 1.5, "#7a3a1c", 0.7);
        pen(line(x - dx * 1.4, y - dy * 1.4, x + dx * 0.6, y + dy * 0.6), 1.3, "#7a3a1c", 0.7);
      }
      break;
    case "A":
      // Dá para ver o fundo: areia clara e seixos.
      pencil(ctx, ellipse(52 + v * 6, 70, 34, 22), { color: "#eedda4", seed, gap: 4, tint: 0.5 });
      for (let i = 0; i < 4; i++) pen(ellipse(at(), at(), 4 + r() * 3, 3 + r() * 2), 1.7, "#5f7f95", 0.65);
      break;
    case "M":
      if ((v + 1) % 2) pencil(ctx, poly(4, 4, 124, 4, 124, 124, 4, 124), { color: "#b9bccf", seed, gap: 6, tint: 0.3 });
      pen(p(`M${8 + v * 12} 4 Q${30 + v * 8} 40 ${22 + v * 14} 66 Q${14 + v * 18} 94 ${50 + v * 10} 122`), 1.8, "#8f93ad", 0.6);
      pen(p(`M${26 + v * 11} 62 Q${56 + v * 6} 70 ${84 + v * 5} ${50 + v * 6}`), 1.4, "#8f93ad", 0.5);
      pen(line(98, 14, 112, 28), 2.4, "#ffffff", 0.9);
      break;
    case "C":
      pencil(ctx, ellipse(48 + v * 7, 58, 28, 16), { color: "#c9c7cc", seed, gap: 3.4, tint: 0.6 });
      for (let i = 0; i < 4; i++) pencil(ctx, ellipse(at(), at(), 3.4, 2.6), { color: "#2f2c33", seed: hash(seed, i), tint: 1 });
      if (v % 2) for (const [x, y] of [[84, 88], [36, 96]] as const) pencil(ctx, ellipse(x, y, 2.6), { color: "#f7922a", seed, tint: 1 });
      if (v === 2) pen(p("M70 100 L88 92 L104 98"), 3, "#2f2c33", 0.8);
      break;
    case "O":
      for (let i = 0; i < 4; i++) {
        const [x, y, a] = [at(), at(), r() * 3.14];
        const [dx, dy] = [Math.cos(a) * 13, Math.sin(a) * 13];
        pen(line(x - dx, y - dy, x + dx, y + dy), 6.4, C.pen, 0.7);
        pen(line(x - dx, y - dy, x + dx, y + dy), 3.6, "#f6efdc", 1);
        for (const d of [-1, 1]) pencil(ctx, ellipse(x + dx * d, y + dy * d, 4), { color: "#f6efdc", seed, tint: 1 });
      }
      if (v % 2 === 0) {
        const [x, y] = [44 + v * 10, 60];
        const head = p(`M${x - 14} ${y} C${x - 15} ${y - 19} ${x + 15} ${y - 19} ${x + 14} ${y} C${x + 13} ${y + 6} ${x + 9} ${y + 6} ${x + 8} ${y + 13} L${x - 8} ${y + 13} C${x - 9} ${y + 6} ${x - 13} ${y + 6} ${x - 14} ${y} Z`);
        pencil(ctx, head, { color: "#f6efdc", seed, gap: 2, tint: 1 });
        pen(head, 2);
        for (const d of [-6, 6]) pencil(ctx, ellipse(x + d, y, 3.8, 4.4), { color: "#2f2c33", seed, tint: 1 });
      }
      break;
    case "T": {
      const [x, y] = [[24, 24], [104, 26], [64, 64], [30, 100], [98, 98]][v] as [number, number];
      const spokes = Array.from({ length: 8 }, (_, i) => (i / 8) * 6.28 + 0.3);
      for (const a of spokes) pen(line(x, y, Math.max(4, Math.min(124, x + Math.cos(a) * 58)), Math.max(4, Math.min(124, y + Math.sin(a) * 58))), 1.8, "#ffffff", 0.9);
      for (const ring of [16, 30, 44]) {
        const web = [...spokes, spokes[0]!].map((a) => [Math.max(4, Math.min(124, x + Math.cos(a) * ring)), Math.max(4, Math.min(124, y + Math.sin(a) * ring))] as const);
        pen(web, 1.6, "#ffffff", 0.85);
      }
      if (v === 2) pencil(ctx, ellipse(92, 40, 5, 6), { color: "#2f2c33", seed, tint: 1 });
      break;
    }
    case "E":
      for (let i = 0; i < 3; i++) {
        const y = 26 + i * 36 + (v % 3) * 4;
        pen(p(`M6 ${y} C34 ${y - 26} 48 ${y + 26} 72 ${y} C92 ${y - 22} 108 ${y - 18} 122 ${y + 4}`), 4, "#5a3b2a", 0.85);
        for (const x of [20, 40, 62, 84, 106]) pen(line(x, y - 9, x + 3, y + 1, x + 9, y - 6), 2, "#3b2417", 0.85);
      }
      if (v % 2) for (const [x, y] of [[36, 44], [88, 82]] as const) pencil(ctx, ellipse(x, y, 6), { color: "#c8334f", seed, tint: 0.95 });
      break;
    case "R":
      // Topo de caverna: lajes tortas, sem fiada nenhuma.
      pen(p(`M6 ${40 + v * 5} L34 ${26 + v * 4} L58 ${46 + v * 3} L92 ${30 + v * 5} L122 ${44 + v * 2}`), 2.2, C.pen, 0.5);
      pen(line(34, 26 + v * 4, 30, 4), 2, C.pen, 0.45);
      pen(line(58, 46 + v * 3, 52, 88, 74, 122), 2, C.pen, 0.45);
      pen(line(52, 88, 14, 100), 2, C.pen, 0.45);
      pencil(ctx, poly(60, 54 + v * 3, 94, 38 + v * 4, 118, 60, 104, 108, 78, 114, 58, 88), { color: "#a59a92", seed, gap: 4.4, tint: 0.45 });
      break;
    case "V":
      for (let i = 0; i < 9; i++) {
        const [x, y] = [at(), at()];
        pen(p(`M${x - 11} ${y + 5} Q${x - 10} ${y - 8} ${x} ${y - 7} Q${x + 10} ${y - 8} ${x + 11} ${y + 5}`), 2, "#174d29", 0.8);
      }
      if (v % 2) for (const [x, y] of [[44, 38], [88, 78]] as const) pencil(ctx, ellipse(x, y, 5), { color: "#f0a3b1", seed, tint: 1 });
      break;
  }
}

const cache = new Map<string, HTMLCanvasElement>();
function memo(key: string, paint: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  let c = cache.get(key);
  if (!c) {
    const [canvas, ctx] = makeCanvas(TEX, TEX);
    paint(ctx);
    cache.set(key, (c = canvas));
  }
  return c;
}
const full = poly(-2, -2, TEX + 2, -2, TEX + 2, TEX + 2, -2, TEX + 2);

/** Pinta o topo estático de um quadrado de terreno (útil também para testes sem DOM). */
export function paintTerrainTop(ctx: CanvasRenderingContext2D, t: Terrain, v: number): void {
  const { top, tint } = COLORS[t];
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, TEX, TEX);
  const flatStroke = t === "a" || t === "o" || t === "i" || t === "w" || t === "A" || t === "z";
  pencil(ctx, full, { color: top, seed: hash(t, v), gap: 6, width: 4.2, tint, alpha: 0.5, angle: flatStroke ? 0.05 : -0.85 });
  detail(ctx, t, hash("d", t, v) - (hash("d", t, v) % VARIANTS) + v);
  // Quadrícula a lápis: dá para contar quadrados sem poluir.
  ctx.strokeStyle = t === "x" ? "rgb(142 156 214 / 0.34)" : "rgb(27 47 143 / 0.34)";
  ctx.lineWidth = 3.4;
  ctx.strokeRect(0, 0, TEX, TEX);
}

export function topTexture(t: Terrain, x: number, y: number): HTMLCanvasElement {
  const v = hash("top", x, y) % VARIANTS;
  return memo(`top${t}${v}`, (ctx) => paintTerrainTop(ctx, t, v));
}

/** Pinta uma face lateral estática de um terreno (`shade` 0 = claro, 1 = sombra). */
export function paintTerrainSide(ctx: CanvasRenderingContext2D, t: Terrain, shade: number): void {
  const { side } = COLORS[t];
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, TEX, TEX);
  const vertical = t === "a" || t === "o" || t === "l" || t === "v" || t === "x" || t === "A";
  pencil(ctx, full, { color: side, seed: hash("side", t), gap: 7, width: 5, tint: 0.62, alpha: 0.6, angle: vertical ? 1.57 : 1.45 });
  if (t === "r" || t === "p" || t === "u" || t === "e" || t === "M") {
    ink(ctx, line(0, 64, TEX, 63), { color: C.pen, width: 3, seed: 3, alpha: 0.5 });
    ink(ctx, line(shade ? 40 : 80, 0, shade ? 41 : 79, 63), { color: C.pen, width: 3, seed: 4, alpha: 0.5 });
    ink(ctx, line(shade ? 90 : 30, 64, shade ? 89 : 31, TEX), { color: C.pen, width: 3, seed: 5, alpha: 0.5 });
  } else if (t === "k") {
    for (const y of [32, 64, 96]) ink(ctx, line(0, y, TEX, y + 0.5), { color: "#5e2217", width: 2.8, seed: y, alpha: 0.65 });
    for (const [row, y] of [0, 32, 64, 96].entries()) {
      const off = ((row + shade) % 2) * 32;
      for (const x of [32 + off, 96 + off]) ink(ctx, line(x % TEX, y, x % TEX, y + 32), { color: "#5e2217", width: 2.6, seed: row * 17 + x, alpha: 0.6 });
    }
  } else if (t === "d") {
    ink(ctx, line(0, 34, TEX, 35), { color: "#5e584f", width: 2.6, seed: 8, alpha: 0.58 });
    for (const x of [32, 68, 102]) ink(ctx, line(x, 2, x, 34), { color: "#5e584f", width: 2.2, seed: x, alpha: 0.52 });
  } else if (t === "m") {
    for (const y of [42, 86]) ink(ctx, line(0, y, TEX, y + 1), { color: "#5e3b1f", width: 2.6, seed: y, alpha: 0.55 });
  } else if (t === "c") {
    ink(ctx, line(0, 22, TEX, 22), { color: "#f2c230", width: 3.4, seed: 12, alpha: 0.85 });
  } else if (t === "j") {
    ink(ctx, line(18, 0, 56, TEX), { color: "#ffffff", width: 2.6, seed: 14, alpha: 0.72 });
    ink(ctx, line(78, 0, 106, TEX), { color: "#24678f", width: 2.4, seed: 15, alpha: 0.6 });
  } else if (t === "R") {
    ink(ctx, line(0, 38, 44, 52, 70, 30, TEX, 46), { color: C.pen, width: 3, seed: 21, alpha: 0.5 });
    ink(ctx, line(44, 52, 36, 92, 62, TEX), { color: C.pen, width: 2.8, seed: 22, alpha: 0.45 });
    ink(ctx, line(shade ? 88 : 98, 38, shade ? 80 : 104, 84, TEX, 100), { color: C.pen, width: 2.8, seed: 23, alpha: 0.45 });
  } else if (t === "V") {
    for (const [x, y] of [[22, 24], [66, 16], [104, 34], [38, 62], [86, 70], [18, 98], [62, 106], [108, 104]] as const) ink(ctx, p(`M${x - 13} ${y + 6} Q${x} ${y - 14} ${x + 13} ${y + 6}`), { color: "#174d29", width: 2.6, seed: x + y, alpha: 0.7 });
  } else if (t === "a" || t === "o" || t === "A") {
    for (const x of [28, 64, 98]) ink(ctx, line(x, 0, x + 2, TEX), { color: "#ffffff", width: 2.4, seed: x, alpha: 0.45 });
  } else if (t === "l") {
    for (const x of [34, 84]) ink(ctx, line(x, 0, x - 2, TEX), { color: "#ffd23e", width: 3, seed: x, alpha: 0.62 });
  } else if (t === "v") {
    for (const x of [38, 86]) ink(ctx, line(x, 0, x + 1, TEX), { color: "#d9ff6b", width: 2.8, seed: x, alpha: 0.6 });
  }
  if (shade) {
    ctx.fillStyle = "rgb(27 47 143 / 0.2)";
    ctx.fillRect(0, 0, TEX, TEX);
  }
}

/** `shade` 0 = lado claro, 1 = lado na sombra. */
export function sideTexture(t: Terrain, shade: number): HTMLCanvasElement {
  return memo(`side${t}${shade}`, (ctx) => paintTerrainSide(ctx, t, shade));
}

/**
 * Camada transparente de animação desenhada à mão por terreno (6 quadros em loop).
 * Os traços ficam recolhidos dentro do quadrado para não borrar a linha da grade.
 */
export function paintTerrainAnim(ctx: CanvasRenderingContext2D, t: Terrain, frame: number): void {
  const f = ((frame % ANIM_FRAMES) + ANIM_FRAMES) % ANIM_FRAMES;
  const phase = (f / ANIM_FRAMES) * Math.PI * 2;
  const pen = (l: Line, width: number, color: string, alpha = 0.88, id = 1) =>
    ink(ctx, l, { color, width, seed: hash("ta", t, f, id), amp: 0.9, alpha });

  switch (t) {
    case "y": {
      // Fileiras de espigas curvando com o vento.
      for (const [row, y] of [40, 78, 116].entries())
        for (let i = 0; i < 6; i++) {
          const x = 14 + i * 20 + (row % 2) * 6;
          const lean = Math.sin(phase + i * 0.5 + row) * 4 + 2;
          pen(p(`M${x} ${y} Q${x} ${y - 14} ${x + lean} ${y - 24}`), 2, "#9c742a", 0.9, row * 10 + i);
          pencil(ctx, ellipse(x + lean, y - 27, 3.4, 6.4), { color: "#d9972b", seed: hash("trigo", row, i), gap: 2, tint: 1 });
        }
      return;
    }
    case "A": {
      const shift = Math.sin(phase) * 7;
      pen(p(`M${22 + shift} 34 Q${36 + shift} 27 ${50 + shift} 34 Q${64 + shift} 41 ${78 + shift} 33`), 2.4, "#ffffff", 0.9, 1);
      pen(p(`M${46 - shift} 94 Q${60 - shift} 87 ${74 - shift} 94 Q${88 - shift} 101 ${102 - shift} 93`), 2.4, "#ffffff", 0.9, 2);
      const ripple = 5 + (f / ANIM_FRAMES) * 13;
      pen(ellipse(88, 58, ripple, ripple * 0.6), 1.8, "#3f8fb8", 0.8 - f * 0.11, 3);
      return;
    }
    case "a": {
      // Ondinhas suaves deslizando e dois brilhos d'água alternando.
      const shift = Math.sin(phase) * 9;
      const bob = Math.cos(phase) * 3.5;
      pen(p(`M${20 + shift} ${38 + bob} Q${34 + shift} ${30 + bob} ${48 + shift} ${38 + bob} Q${62 + shift} ${46 + bob} ${76 + shift} ${37 + bob}`), 2.6, "#1f5fa8", 0.82, 1);
      pen(p(`M${48 - shift} ${86 - bob} Q${62 - shift} ${78 - bob} ${76 - shift} ${86 - bob} Q${90 - shift} ${94 - bob} ${104 - shift} ${85 - bob}`), 2.6, "#ffffff", 0.9, 2);
      const sx = f < 3 ? 92 : 30;
      const sy = f < 3 ? 42 : 90;
      const glint = 4 + Math.sin(phase * 2) * 2.5;
      pen(line(sx - glint, sy, sx + glint, sy), 2.2, "#ffffff", 0.92, 3);
      pen(line(sx, sy - glint, sx, sy + glint), 2.2, "#ffffff", 0.92, 4);
      return;
    }
    case "o": {
      // Correnteza viva: cristas de espuma correndo em onda através do quadrado.
      const drift = (f / ANIM_FRAMES) * 36;
      for (let i = 0; i < 3; i++) {
        const y = 26 + i * 36;
        const x = 10 + ((drift + i * 16) % 44);
        pen(p(`M${x} ${y} Q${x + 14} ${y - 10} ${x + 28} ${y} Q${x + 42} ${y + 9} ${x + 56} ${y - 3}`), 3.2, "#ffffff", 0.92, i + 1);
        pen(p(`M${x + 8} ${y + 7} Q${x + 24} ${y - 1} ${x + 40} ${y + 7}`), 2.2, "#8fd6f7", 0.78, i + 10);
      }
      const dx = 18 + ((f * 19) % 88);
      pencil(ctx, ellipse(dx, 50 + (f % 2) * 26, 4, 3), { color: "#ffffff", seed: hash("od", f), tint: 0.95, gap: 2 });
      return;
    }
    case "b": {
      // Bolhas lentas de gás do pântano crescendo e estourando em anel.
      const step = f;
      if (step < 4) {
        const r = 4 + step * 3.2;
        pencil(ctx, ellipse(78, 66, r), { color: "#b6cf78", seed: hash("bb", f), tint: 0.85, gap: 2.5 });
        pen(ellipse(78, 66, r), 2, "#354a24", 0.85, 1);
        pen(line(78 - r * 0.4, 66 - r * 0.3, 78 - r * 0.1, 66 - r * 0.5), 1.8, "#ffffff", 0.75, 2);
      } else {
        const ring = 14 + (step - 4) * 7;
        pen(ellipse(78, 66, ring, ring * 0.72), 2, "#b6cf78", 0.75 - (step - 4) * 0.25, 3);
      }
      const step2 = (f + 3) % ANIM_FRAMES;
      if (step2 < 4) {
        const r = 3 + step2 * 2.4;
        pencil(ctx, ellipse(34, 88, r), { color: "#a8c26b", seed: hash("bb2", f), tint: 0.8, gap: 2.5 });
        pen(ellipse(34, 88, r), 1.8, "#354a24", 0.8, 4);
      }
      // Junco balançando na brisa.
      const sway = Math.sin(phase) * 5;
      pen(p(`M96 108 Q${94 + sway * 0.5} 92 ${96 + sway} 78`), 2.2, "#355e2b", 0.85, 5);
      pen(p(`M104 108 Q${106 + sway * 0.5} 94 ${109 + sway} 82`), 2, "#355e2b", 0.85, 6);
      return;
    }
    case "l": {
      // Poças de magma pulsando, bolha estourando e faíscas subindo.
      const pulse = Math.sin(phase) * 3.5;
      const rx1 = 17 + pulse;
      const ry1 = 11 + pulse * 0.6;
      pencil(ctx, ellipse(44, 48, rx1, ry1), { color: "#ffd23e", seed: hash("la", f), tint: 0.92, gap: 3 });
      pen(ellipse(44, 48, rx1 + 2, ry1 + 1.5), 2.2, "#a3271c", 0.88, 1);
      const bStep = (f + 2) % ANIM_FRAMES;
      if (bStep < 4) {
        const r = 5 + bStep * 2.4;
        pencil(ctx, ellipse(86, 86, r, r * 0.72), { color: "#fff1a1", seed: hash("lb", f), tint: 0.95, gap: 2.5 });
        pen(ellipse(86, 86, r + 1.2, r * 0.72 + 1), 2, "#a3271c", 0.85, 2);
      } else {
        pen(ellipse(86, 86, 15 + (bStep - 4) * 5, 11 + (bStep - 4) * 3.5), 2.2, "#ffd23e", 0.72, 3);
      }
      const sy = 74 - f * 8;
      pencil(ctx, ellipse(66 + Math.sin(phase) * 6, sy, 3), { color: "#fff5b8", seed: hash("ls", f), tint: 1, gap: 2 });
      return;
    }
    case "f": {
      // Labaredas desenhadas à mão dançando em alturas alternadas com brasas subindo.
      const flames = [
        { x: 38, y: 84, w: 16, h: 38 + Math.sin(phase) * 10, lean: Math.cos(phase) * 6 },
        { x: 66, y: 94, w: 20, h: 48 + Math.sin(phase + 2.1) * 11, lean: Math.cos(phase + 1.8) * 7 },
        { x: 92, y: 80, w: 15, h: 34 + Math.sin(phase + 4.2) * 9, lean: Math.cos(phase + 3.6) * 6 },
      ];
      flames.forEach((fl, i) => {
        const tipX = fl.x + fl.lean;
        const tipY = fl.y - fl.h;
        const outer = p(`M${fl.x - fl.w} ${fl.y} C${fl.x - fl.w * 1.1} ${fl.y - fl.h * 0.45} ${tipX - 6} ${tipY + 10} ${tipX} ${tipY} C${tipX + 8} ${tipY + 12} ${fl.x + fl.w * 1.1} ${fl.y - fl.h * 0.42} ${fl.x + fl.w} ${fl.y} Q${fl.x} ${fl.y + 8} ${fl.x - fl.w} ${fl.y} Z`);
        pencil(ctx, outer, { color: "#f7922a", seed: hash("fo", f, i), tint: 0.9, gap: 2.8 });
        pen(outer, 2.2, "#a3271c", 0.85, i + 1);
        const inner = p(`M${fl.x - fl.w * 0.5} ${fl.y - 2} Q${tipX} ${tipY + fl.h * 0.35} ${fl.x + fl.w * 0.5} ${fl.y - 2} Z`);
        pencil(ctx, inner, { color: "#ffe14a", seed: hash("fi", f, i), tint: 0.95, gap: 2.2 });
      });
      for (let i = 0; i < 2; i++) {
        const ex = 36 + i * 44 + Math.sin(phase + i * 2) * 10;
        const ey = 36 - ((f * 5 + i * 11) % 24);
        pencil(ctx, ellipse(ex, ey, 3.2), { color: "#ffe14a", seed: hash("fe", f, i), tint: 1, gap: 2 });
      }
      return;
    }
    case "v": {
      // Bolhas tóxicas fervendo e filetes de vapor ácido.
      const bubbles = [
        { x: 42, y: 50, shift: 0, max: 13 },
        { x: 84, y: 78, shift: 2, max: 11 },
        { x: 56, y: 92, shift: 4, max: 9 },
      ];
      bubbles.forEach((b, i) => {
        const step = (f + b.shift) % ANIM_FRAMES;
        if (step < 4) {
          const r = 3.5 + (step / 3) * (b.max - 3.5);
          pencil(ctx, ellipse(b.x, b.y, r), { color: "#d9ff6b", seed: hash("vb", f, i), tint: 0.92, gap: 2.4 });
          pen(ellipse(b.x, b.y, r), 2, "#3f6e12", 0.88, i + 1);
        } else {
          const ring = b.max + (step - 3) * 4;
          pen(ellipse(b.x, b.y, ring, ring * 0.78), 2, "#e8ff96", 0.85 - (step - 4) * 0.3, i + 10);
        }
      });
      const fx = 68 + Math.sin(phase) * 7;
      pen(p(`M${fx} 48 Q${fx - 8} 34 ${fx + 4} 22`), 2.2, "#e8ff96", 0.78, 20);
      return;
    }
    case "h": {
      // Folhas e hastes de mato alto inclinadas pela brisa.
      const lean = Math.sin(phase) * 9;
      const tufts = [[30, 48], [86, 44], [58, 76], [34, 102], [92, 98]] as const;
      tufts.forEach(([x, y], i) => {
        const k = i % 2 ? 1 : 0.85;
        pen(p(`M${x - 7} ${y} Q${x - 9 + lean * 0.5} ${y - 12} ${x - 10 + lean * k} ${y - 22}`), 2.4, "#24632c", 0.88, i * 3 + 1);
        pen(p(`M${x} ${y + 2} Q${x + lean * 0.5} ${y - 15} ${x + 1 + lean * k} ${y - 28}`), 2.6, "#1f5426", 0.9, i * 3 + 2);
        pen(p(`M${x + 8} ${y} Q${x + 10 + lean * 0.5} ${y - 11} ${x + 12 + lean * k} ${y - 20}`), 2.3, "#78c252", 0.85, i * 3 + 3);
      });
      return;
    }
    case "u": {
      // Bioluminescência respirando nos cogumelos e esporos flutuantes no subterrâneo.
      const glow = 0.48 + (Math.sin(phase) * 0.5 + 0.5) * 0.45;
      ctx.save();
      ctx.globalAlpha = glow;
      pencil(ctx, ellipse(38, 42, 16, 11), { color: "#68f0e8", seed: hash("ug1", f), tint: 0.72, gap: 3.5 });
      pencil(ctx, ellipse(88, 86, 15, 10), { color: "#c59cff", seed: hash("ug2", f), tint: 0.72, gap: 3.5 });
      ctx.restore();
      for (let i = 0; i < 3; i++) {
        const sx = 32 + i * 30 + Math.sin(phase + i * 2.1) * 7;
        const sy = 96 - ((f * 10 + i * 22) % 68);
        pencil(ctx, ellipse(sx, sy, 3.2), { color: i % 2 ? "#d7b8ff" : "#8cf7f0", seed: hash("us", f, i), tint: 0.95, gap: 2 });
      }
      return;
    }
    case "e": {
      // Runas arcanas pulsando em ouro e ciano com estrelinhas cintilantes.
      const pulse = 0.55 + (Math.sin(phase) * 0.5 + 0.5) * 0.42;
      ctx.save();
      ctx.globalAlpha = pulse;
      pen(ellipse(64, 64, 34), 2.6, "#ffe14a", 0.92, 1);
      // Estrela geométrica girando levemente no miolo.
      const rot = phase / 6;
      const pts: number[] = [];
      for (let i = 0; i < 6; i++) {
        const a = rot + (i * Math.PI) / 3;
        pts.push(64 + Math.cos(a) * 28, 64 + Math.sin(a) * 28);
      }
      pen(poly(pts[0]!, pts[1]!, pts[4]!, pts[5]!, pts[8]!, pts[9]!), 2.2, "#8fe8ff", 0.88, 2);
      pen(poly(pts[2]!, pts[3]!, pts[6]!, pts[7]!, pts[10]!, pts[11]!), 2.2, "#ffe14a", 0.88, 3);
      ctx.restore();
      const idx = f % 4;
      const corners = [[26, 26], [102, 26], [102, 102], [26, 102]] as const;
      const [gx, gy] = corners[idx]!;
      pen(line(gx - 6, gy, gx + 6, gy), 2.2, "#ffffff", 0.95, 4);
      pen(line(gx, gy - 6, gx, gy + 6), 2.2, "#ffffff", 0.95, 5);
      return;
    }
    case "j": {
      // Lampejos prismáticos e estrelinhas correndo pelas arestas do cristal.
      const sweep = 24 + f * 14;
      pen(line(sweep, 22, sweep + 18, 42), 3, "#ffffff", 0.92, 1);
      pen(line(sweep + 10, 20, sweep + 22, 34), 2, "#e0f9ff", 0.82, 2);
      const stars = [[34, 38], [86, 46], [62, 92], [96, 84], [40, 86], [72, 32]] as const;
      const [sx, sy] = stars[f]!;
      pen(line(sx - 8, sy, sx + 8, sy), 2.4, "#ffffff", 0.95, 3);
      pen(line(sx, sy - 8, sx, sy + 8), 2.4, "#ffffff", 0.95, 4);
      pen(line(sx - 4, sy - 4, sx + 4, sy + 4), 1.6, "#b8f2ff", 0.85, 5);
      return;
    }
    case "w": {
      // Curls suaves de nuvem deslizando devagar.
      const dx = Math.sin(phase) * 10;
      const dy = Math.cos(phase) * 3;
      pencil(ctx, ellipse(60 + dx, 42 + dy, 20, 11), { color: "#ffffff", seed: hash("wc1", f), tint: 0.9, gap: 3 });
      pen(p(`M${26 + dx} ${44 + dy} Q${44 + dx} ${30 + dy} ${66 + dx} ${40 + dy} Q${84 + dx} ${48 + dy} ${96 + dx} ${36 + dy}`), 2.2, "#7aa4d4", 0.72, 1);
      pen(p(`M${22 - dx * 0.8} ${94 - dy} Q${48 - dx * 0.8} ${82 - dy} ${74 - dx * 0.8} ${94 - dy}`), 2.2, "#ffffff", 0.92, 2);
      return;
    }
    case "x": {
      // Espirais lentas de bruma sombria subindo do abismo.
      const a0 = phase;
      pen(ellipse(64, 64, 28, 22, a0, a0 + 2.3), 2.6, "#7b6ca8", 0.72, 1);
      pen(ellipse(64, 64, 17, 13, a0 + Math.PI, a0 + Math.PI + 2.1), 2.2, "#9a8cc7", 0.65, 2);
      pen(ellipse(64, 64, 37, 30, -a0 + 0.6, -a0 + 2.2), 2, "#564a80", 0.55, 3);
      return;
    }
    default:
      return;
  }
}

/** Cascata animada nas laterais de água, correnteza, lava ou ácido quando erguidos. */
export function paintSideAnim(ctx: CanvasRenderingContext2D, t: Terrain, frame: number): void {
  if (!isFlowingSide(t)) return;
  const f = ((frame % ANIM_FRAMES) + ANIM_FRAMES) % ANIM_FRAMES;
  const shift = (f / ANIM_FRAMES) * 32;
  const [main, light] =
    t === "l" ? ["#ffd23e", "#fff4b0"] : t === "v" ? ["#d9ff6b", "#eefca6"] : t === "o" ? ["#ffffff", "#9be2ff"] : ["#ffffff", "#b8e4ff"];
  const cols = [24, 54, 84, 108];
  cols.forEach((x, i) => {
    for (let k = -1; k < 4; k++) {
      const y0 = k * 32 + ((shift + i * 9) % 32);
      const y1 = y0 + (t === "l" ? 15 : 20);
      if (y1 < 4 || y0 > TEX - 4) continue;
      ink(ctx, line(x, Math.max(4, y0), x + (i % 2 ? 1.5 : -1.5), Math.min(TEX - 4, y1)), {
        color: i % 2 ? light : main,
        width: t === "o" ? 3.8 : 3,
        seed: hash("sa", t, f, i, k),
        amp: 0.9,
        alpha: 0.82,
      });
    }
  });
}

export function animTexture(t: Terrain, frame: number): HTMLCanvasElement {
  const f = ((frame % ANIM_FRAMES) + ANIM_FRAMES) % ANIM_FRAMES;
  return memo(`anim${t}${f}`, (ctx) => paintTerrainAnim(ctx, t, f));
}

export function animSideTexture(t: Terrain, frame: number): HTMLCanvasElement {
  const f = ((frame % ANIM_FRAMES) + ANIM_FRAMES) % ANIM_FRAMES;
  return memo(`animSide${t}${f}`, (ctx) => paintSideAnim(ctx, t, f));
}

/** Amostra pronta para o botão de terreno: junta a base com o primeiro quadro da animação. */
export function previewTexture(t: Terrain): HTMLCanvasElement {
  return memo(`prev${t}`, (ctx) => {
    ctx.drawImage(topTexture(t, 1, 1), 0, 0);
    if (isAnimatedTerrain(t)) ctx.drawImage(animTexture(t, 0), 0, 0);
  });
}

/** Papel vegetal: só o mestre vê, por cima do que os jogadores ainda não viram. */
export const vellum = (): HTMLCanvasElement =>
  memo("vellum", (ctx) => {
    ctx.fillStyle = "rgb(236 241 250 / 0.5)";
    ctx.fillRect(0, 0, TEX, TEX);
    ctx.strokeStyle = "rgb(74 88 128 / 0.42)";
    ctx.lineWidth = 3;
    for (let i = -TEX; i < TEX; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, TEX);
      ctx.lineTo(i + TEX, 0);
      ctx.stroke();
    }
  });

const GLOOM = { "1": { fill: "rgb(24 34 92 / 0.2)", line: "rgb(24 34 92 / 0.3)", gap: 20 }, "2": { fill: "rgb(38 46 88 / 0.5)", line: "rgb(16 22 62 / 0.45)", gap: 14 }, "3": { fill: "rgb(13 17 44 / 0.9)", line: "rgb(74 88 148 / 0.34)", gap: 17 } };
/** Escuro a lápis, em camadas: penumbra é um risco leve, breu é a folha quase toda preenchida. */
export const gloom = (level: "1" | "2" | "3", v: number): HTMLCanvasElement =>
  memo(`gloom${level}${v % 3}`, (ctx) => {
    const { fill, line: color, gap } = GLOOM[level];
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, TEX, TEX);
    for (let i = -TEX; i < TEX; i += gap) ink(ctx, line(i, TEX + 4, i + TEX + 8, -4), { color, width: 5, seed: hash(level, v % 3, i), amp: 1.6 });
  });

/** Rabisco na beira do desconhecido: o desenho continua, só não foi feito ainda. */
export const scribble = (v: number): HTMLCanvasElement =>
  memo(`scribble${v % 3}`, (ctx) => {
    const r = rng(hash("scribble", v % 3));
    let d = "M8 40";
    for (let i = 0; i < 9; i++) d += ` Q${18 + i * 11} ${r() * 30} ${14 + i * 12} ${44 + r() * 50}`;
    ink(ctx, p(d), { color: C.graphite, width: 2.6, seed: v, alpha: 0.5 });
  });

/** Quadrado que uma área vai atingir: riscado de lápis vermelho, com o chão ainda à vista. */
export const danger = (): HTMLCanvasElement =>
  memo("danger", (ctx) => {
    ctx.fillStyle = "rgb(216 38 47 / 0.2)";
    ctx.fillRect(0, 0, TEX, TEX);
    for (let i = -TEX; i < TEX; i += 26) ink(ctx, line(i, TEX + 4, i + TEX + 8, -4), { color: C.red, width: 7, seed: i + 200, alpha: 0.72, amp: 1.6 });
  });

/** A área acontecendo: rabisco cheio na cor e no traço da magia. Três desenhos para tremer. */
export const blast = (color: string, v: number, kind?: EffectKind): HTMLCanvasElement =>
  memo(`blast${kind ?? ""}${color}${v % 3}`, (ctx) => {
    const style = kind ? EFFECT_STYLE[kind] : null;
    const main = style?.color ?? color;
    const accent = style?.accent ?? C.paper;
    const dark = style?.dark ?? C.pen;
    ctx.globalAlpha = 0.92;
    pencil(ctx, full, { color: C.paper, seed: v + 1, gap: 6, width: 8, tint: 0.52, alpha: 0.9, angle: 0.4 + v });
    pencil(ctx, full, { color: main, seed: hash(main, v), gap: 9, width: 7.5, tint: 0.42, alpha: 0.92, angle: -0.7 + (v % 3) * 0.5 });
    const r = rng(hash("blast", kind ?? color, v));
    const draw = (l: Line, stroke: string, width = 4, alpha = 0.75) => ink(ctx, l, { color: stroke, width, seed: hash(v, l.length, Math.round(l[0]?.[0] ?? 0)), alpha });

    switch (kind) {
      case "fogo":
        for (let i = 0; i < 3; i++) {
          const [x, y] = [22 + r() * 76, 46 + r() * 58];
          pencil(ctx, p(`M${x} ${y} Q${x - 14} ${y - 20} ${x + 2} ${y - 38} Q${x + 16} ${y - 18} ${x} ${y} Z`), { color: accent, seed: v + i, tint: 0.85, gap: 3 });
          draw(p(`M${x} ${y} Q${x - 14} ${y - 20} ${x + 2} ${y - 38} Q${x + 16} ${y - 18} ${x} ${y}`), dark, 3.4, 0.8);
        }
        return;
      case "gelo":
        for (let i = 0; i < 2; i++) {
          const [x, y] = [34 + i * 54 + (r() - 0.5) * 16, 40 + r() * 48];
          for (let a = 0; a < 3; a++) {
            const ang = (a * Math.PI) / 3 + v * 0.2;
            draw(line(x - Math.cos(ang) * 20, y - Math.sin(ang) * 20, x + Math.cos(ang) * 20, y + Math.sin(ang) * 20), C.paper, 5, 0.95);
            draw(line(x - Math.cos(ang) * 18, y - Math.sin(ang) * 18, x + Math.cos(ang) * 18, y + Math.sin(ang) * 18), dark, 2.4, 0.8);
          }
        }
        return;
      case "raio":
        for (let i = 0; i < 2; i++) {
          const y0 = 26 + i * 54;
          const bolt = line(10, y0, 38, y0 + (r() - 0.5) * 26, 66, y0 - 16 + r() * 32, 96, y0 + (r() - 0.5) * 28, 118, y0);
          draw(bolt, C.paper, 7, 0.95);
          draw(bolt, accent, 3.4, 0.95);
        }
        return;
      case "trovao":
        for (let i = 1; i <= 2; i++) {
          const rad = 22 + i * 19 + (v % 3) * 4;
          draw(ellipse(64, 64, rad, rad, -0.4 + i, 2.4 + i), C.paper, 6, 0.85);
          draw(ellipse(64, 64, rad, rad, -0.4 + i, 2.4 + i), dark, 3, 0.78);
        }
        return;
      case "acido":
      case "veneno":
        for (let i = 0; i < 4; i++) {
          const [x, y, rad] = [24 + r() * 80, 24 + r() * 80, 8 + r() * 11];
          pencil(ctx, ellipse(x, y, rad), { color: accent, seed: v + i, tint: 0.7, gap: 3 });
          draw(ellipse(x, y, rad), dark, 2.8, 0.75);
        }
        return;
      case "radiante":
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + v * 0.25;
          draw(line(64 + Math.cos(a) * 14, 64 + Math.sin(a) * 14, 64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50), C.paper, 6, 0.9);
          draw(line(64 + Math.cos(a) * 14, 64 + Math.sin(a) * 14, 64 + Math.cos(a) * 48, 64 + Math.sin(a) * 48), dark, 2.6, 0.72);
        }
        return;
      case "necrotico":
        for (let i = 0; i < 3; i++) {
          const [x, y] = [18 + r() * 76, 26 + r() * 76];
          draw(p(`M${x} ${y + 18} Q${x + 12} ${y - 20} ${x + 32} ${y - 8} Q${x + 16} ${y + 6} ${x + 38} ${y + 16}`), dark, 4.4, 0.85);
        }
        return;
      case "psiquico":
      case "ilusao":
        for (let i = 0; i < 2; i++) {
          const [x, y] = [36 + i * 52, 42 + i * 40];
          draw(ellipse(x, y, 22, 14, 0, Math.PI * 1.6), C.paper, 5.5, 0.85);
          draw(ellipse(x, y, 16, 10, 0.8, Math.PI * 2.2), dark, 2.8, 0.78);
        }
        return;
      case "cura":
        for (let i = 0; i < 3; i++) {
          const [x, y] = [26 + r() * 76, 26 + r() * 76];
          draw(line(x - 11, y, x + 11, y), C.paper, 7, 0.95);
          draw(line(x, y - 11, x, y + 11), C.paper, 7, 0.95);
          draw(line(x - 9, y, x + 9, y), dark, 3.2, 0.9);
          draw(line(x, y - 9, x, y + 9), dark, 3.2, 0.9);
        }
        return;
      case "natureza":
        for (let i = 0; i < 3; i++) {
          const y = 24 + i * 38;
          draw(p(`M10 ${y} Q42 ${y - 20} 66 ${y} Q92 ${y + 20} 118 ${y - 4}`), dark, 3.6, 0.82);
          pencil(ctx, ellipse(44 + i * 16, y - 8, 9, 5), { color: accent, seed: v + i, tint: 0.85, gap: 2.5 });
        }
        return;
      case "escudo":
      case "portal":
      case "visao":
        draw(ellipse(64, 64, 42), C.paper, 6, 0.85);
        draw(ellipse(64, 64, 42), dark, 2.8, 0.78);
        draw(ellipse(64, 64, 24), accent, 2.8, 0.82);
        return;
      default:
        for (let i = 0; i < 3; i++) {
          const [x, y] = [18 + r() * 80, 26 + r() * 76];
          draw(p(`M${x} ${y} Q${x + 14} ${y - 24} ${x + 24} ${y - 2} Q${x + 32} ${y + 18} ${x + 44} ${y - 6}`), dark, 4, 0.65);
        }
    }
  });
