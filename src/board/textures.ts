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
  N: { top: "#b7a183", side: "#82694c", tint: 0.52 },
  B: { top: "#94826a", side: "#6b573f", tint: 0.6 },
  K: { top: "#7d4a35", side: "#8a5237", tint: 0.68 },
  D: { top: "#22579f", side: "#1a4580", tint: 0.74 },
  U: { top: "#a5dcea", side: "#6fbcd6", tint: 0.46 },
  W: { top: "#2f7fb8", side: "#23628f", tint: 0.66 },
  G: { top: "#3f9c94", side: "#2f7a74", tint: 0.56 },
  P: { top: "#eab49b", side: "#b9765f", tint: 0.5 },
  S: { top: "#cda86a", side: "#9c7a45", tint: 0.58 },
  H: { top: "#c3bbaa", side: "#8f8675", tint: 0.5 },
  L: { top: "#8f9f86", side: "#6f7c6c", tint: 0.56 },
  X: { top: "#efbf35", side: "#b0801f", tint: 0.66 },
  Q: { top: "#ebe7df", side: "#c4c2cf", tint: 0.36 },
  Y: { top: "#e8ca76", side: "#bf9748", tint: 0.54 },
  I: { top: "#eeeae0", side: "#dcd6c8", tint: 0.4 },
  J: { top: "#8d96ad", side: "#cbd3e0", tint: 0.52 },
  Z: { top: "#6e3f99", side: "#4e2a70", tint: 0.64 },
  "=": { top: "#c6894b", side: "#8f5b2d", tint: 0.55 },
  "+": { top: "#f2f6ff", side: "#c4d2eb", tint: 0.32 },
  "#": { top: "#b5bcc9", side: "#cfd4df", tint: 0.42 },
  "*": { top: "#60c4cf", side: "#3a94a6", tint: 0.5 },
  "~": { top: "#63ab58", side: "#9e988d", tint: 0.5 },
  "^": { top: "#3b5b8c", side: "#6b7794", tint: 0.68 },
  "@": { top: "#e8e2d6", side: "#c4bdb0", tint: 0.42 },
  // Taverna e vila
  "%": { top: "#e3c064", side: "#b5903c", tint: 0.56 },
  ":": { top: "#e6dcc8", side: "#efe6d4", tint: 0.44 },
  "/": { top: "#c95b3c", side: "#9e4129", tint: 0.66 },
  "_": { top: "#c7744c", side: "#965134", tint: 0.56 },
  // Forja e vulcão
  "[": { top: "#535869", side: "#3e4354", tint: 0.68 },
  "]": { top: "#2c2840", side: "#211d33", tint: 0.82 },
  "&": { top: "#4c4854", side: "#36333d", tint: 0.72 },
  "!": { top: "#543531", side: "#3b2320", tint: 0.74 },
  // Templo e cripta
  "(": { top: "#dfb574", side: "#b88c4f", tint: 0.52 },
  ")": { top: "#cfa05e", side: "#c49452", tint: 0.58 },
  ";": { top: "#6f7487", side: "#4e5366", tint: 0.62 },
  "-": { top: "#d9b062", side: "#a8803c", tint: 0.62 },
  // Costa em obras, charco e grutas
  $: { top: "#a9a59d", side: "#837e76", tint: 0.5 },
  ",": { top: "#5b6250", side: "#434a3c", tint: 0.64 },
  "|": { top: "#a8743f", side: "#9a6835", tint: 0.6 },
  "<": { top: "#dbb277", side: "#a87f4b", tint: 0.46 },
  ">": { top: "#9c7a52", side: "#735637", tint: 0.58 },
  "{": { top: "#cdb98a", side: "#9f8a5c", tint: 0.56 },
  "}": { top: "#8c949c", side: "#77808a", tint: 0.6 },
  "'": { top: "#4d5578", side: "#383f5d", tint: 0.66 },
  ã: { top: "#eadfc4", side: "#c2b18a", tint: 0.48 },
  é: { top: "#85603d", side: "#654629", tint: 0.6 },
  õ: { top: "#4e7f96", side: "#3a6177", tint: 0.62 },
  ú: { top: "#a3a79a", side: "#8d9285", tint: 0.52 },
  ç: { top: "#a7adb0", side: "#868b8e", tint: 0.5 },
  â: { top: "#2b6c9c", side: "#1f5278", tint: 0.7 },
  ê: { top: "#a98a55", side: "#8a6a3c", tint: 0.58 },
  á: { top: "#75804a", side: "#565f35", tint: 0.58 },
  // Casa assombrada e o que há embaixo dela
  "à": { top: "#7a4a33", side: "#8a5038", tint: 0.66 },
  "è": { top: "#a89a8c", side: "#75675c", tint: 0.5 },
  "ì": { top: "#6b5238", side: "#7a5c3d", tint: 0.66 },
  "í": { top: "#b48f66", side: "#8a6844", tint: 0.5 },
  "ó": { top: "#5f7f72", side: "#4b685e", tint: 0.64 },
  "ô": { top: "#cfd6e2", side: "#b3bccd", tint: 0.4 },
};

/** Água de todo tipo: o lápis corre deitado no topo e escorre em pé na lateral. */
const WATER = new Set<Terrain>(["a", "o", "A", "D", "U", "W", "G", "*", "â", "ó"]);

/** A cor chapada do terreno, para a planta em miniatura. */
export const terrainColor = (t: Terrain): string => COLORS[t].top;

/** Quadro atual da animação para este quadrado: brisa, correnteza e nuvens correm juntas de um quadrado ao outro. */
export function terrainFrame(t: Terrain, x: number, y: number, tick: number): number {
  const mod = (n: number) => ((n % ANIM_FRAMES) + ANIM_FRAMES) % ANIM_FRAMES;
  if (t === "o") return mod(tick - x - Math.floor(y / 2));
  if (t === "h" || t === "y") return mod(tick + Math.floor((x + y) / 2));
  if (t === "w") return mod(tick - Math.floor(x / 2) + (y % 2));
  // Ondas do mar e algas vão juntas: cada quadrado por si pareceria chuva.
  if (t === "D" || t === "U" || t === "G" || t === "*" || t === "ó" || t === "ô") return mod(tick + Math.floor((x + 2 * y) / 3));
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
    case "N":
      // Tábuas estreitas calafetadas com piche, presas por pares de cavilhas.
      for (const y of [25, 51, 77, 103]) pen(line(2, y, 126, y + 1), 2.6, "#4d3a27", 0.7);
      for (const [i, y] of [12, 38, 64, 90, 115].entries()) {
        const x = 18 + ((i * 41 + v * 29) % 92);
        pen(line(x, y - 11, x, y + 11), 2, "#4d3a27", 0.65);
        for (const d of [-6, 7]) pencil(ctx, ellipse(x + d, y, 2), { color: "#3a2a1c", seed: hash(seed, i, d), tint: 0.9 });
        if ((i + v) % 3 === 0) pen(line(x + 16, y + 2, x + 34, y + 1), 1.4, "#4d3a27", 0.45);
      }
      break;
    case "B": {
      for (const y of [32, 64, 96]) pen(line(2, y, 126, y + 1), 2.4, "#43331f", 0.7);
      // O rombo segue as tábuas: comprido, com as pontas lascadas.
      const [x, y] = [30 + v * 8, [36, 66, 34, 68, 66][v]!];
      const hole = poly(x - 18, y, x - 6, y + 8, x - 20, y + 16, x - 8, y + 27, x + 34, y + 28, x + 44, y + 19, x + 32, y + 12, x + 46, y + 3, x + 30, y - 2);
      pencil(ctx, hole, { color: "#231d2b", seed, gap: 2.4, tint: 0.92 });
      pen(hole, 2.4, "#1b1622", 0.9);
      pen(line(x - 2, y + 14, x + 26, y + 13), 3, "#6b573f", 0.9);
      const low = y > 50;
      pen(p(`M${70 - v * 6} ${low ? 14 : 112} L${84 - v * 6} ${low ? 20 : 106} L${98 - v * 6} ${low ? 13 : 113} L${112 - v * 4} ${low ? 19 : 108}`), 1.9, "#43331f", 0.75);
      for (const [nx, ny] of [[14, 16], [112, 48], [16, 112]] as const) pencil(ctx, ellipse(nx, ny, 2.4), { color: "#8a4a2a", seed: nx, tint: 1 });
      if (v % 2) pencil(ctx, ellipse(104, low ? 38 : 84, 10, 6), { color: "#5e9444", seed, gap: 2.6, tint: 0.7 });
      break;
    }
    case "K":
      // A borda do casco vista de cima: duas pranchas grossas e as cavernas atravessadas.
      for (const y of [42, 86]) pen(line(2, y, 126, y + 1), 2.8, "#3d1c12", 0.75);
      for (const x of [22 + (v % 2) * 10, 88 - (v % 2) * 10]) {
        pencil(ctx, poly(x, 6, x + 15, 6, x + 15, 122, x, 122), { color: "#4a2417", seed: hash(seed, x), gap: 3, tint: 0.5 });
        pen(poly(x, 6, x + 15, 6, x + 15, 122, x, 122), 2, "#3d1c12", 0.75);
        for (const y of [22, 64, 106]) pencil(ctx, ellipse(x + 7.5, y, 3), { color: "#aeb6c4", seed: y, tint: 1 });
      }
      break;
    case "D":
      // Fundo que não se vê: só manchas escuras. A ondulação vive na camada animada.
      pencil(ctx, ellipse(40 + v * 10, 42, 32, 14), { color: "#143a74", seed, gap: 4, angle: 0.05, tint: 0.55 });
      pencil(ctx, ellipse(86 - v * 8, 94, 30, 13), { color: "#143a74", seed: seed + 1, gap: 4, angle: 0.05, tint: 0.5 });
      break;
    case "U":
      // Renda de espuma que a onda deixa para trás.
      for (const [i, [x, y]] of ([[30, 34], [78, 28], [54, 66], [100, 72], [26, 98], [80, 104]] as const).entries()) pen(ellipse(x + (v - 2) * 4, y, 13 + ((i + v) % 3) * 4, 8 + ((i + v) % 2) * 3), 2.2, "#ffffff", 0.85);
      break;
    case "W":
      pencil(ctx, ellipse(64, 64, 46, 40), { color: "#1b568c", seed, gap: 3.6, tint: 0.55 });
      pencil(ctx, ellipse(64, 64, 26, 22), { color: "#143a74", seed: seed + 1, gap: 3, tint: 0.7 });
      pencil(ctx, ellipse(64, 64, 9, 7.6), { color: "#0c1d3d", seed: seed + 2, gap: 2, tint: 0.95 });
      break;
    case "G":
      // Tufos presos no fundo; as fitas ondulam na camada animada.
      for (const [i, [x, y]] of ([[34, 54], [92, 60], [58, 108]] as const).entries()) pencil(ctx, ellipse(x, y, 19, 9), { color: "#1f6b52", seed: hash(seed, i), gap: 3, tint: 0.6 });
      if (v === 1) pencil(ctx, ellipse(100, 24, 5, 3.6), { color: "#f2c230", seed, tint: 0.9 });
      break;
    case "P":
      for (let i = 0; i < 4; i++) {
        const [x, y] = [[34, 36], [92, 32], [38, 94], [90, 92]][i]!.map((n) => n + r() * 18 - 9);
        const color = ["#ef6f6c", "#f7922a", "#9a5fd0", "#e86a9a", "#44b8b0"][(i + v) % 5]!;
        if ((i + v) % 3 === 0) {
          // Coral-cérebro: bola com sulcos.
          pencil(ctx, ellipse(x!, y!, 17, 14), { color, seed: hash(seed, i), gap: 2.6, tint: 0.8 });
          pen(ellipse(x!, y!, 17, 14), 2, C.pen, 0.65);
          for (const d of [-6, 1, 8]) pen(p(`M${x! - 11} ${y! + d} Q${x! - 5} ${y! + d - 6} ${x!} ${y! + d} Q${x! + 6} ${y! + d + 5} ${x! + 11} ${y! + d - 1}`), 1.6, C.pen, 0.5);
        } else if ((i + v) % 3 === 1) {
          // Galhos em leque.
          for (const [a, len] of [[-2.5, 17], [-2, 21], [-1.55, 23], [-1.1, 20], [-0.6, 16]] as const) {
            const [tx, ty] = [x! + Math.cos(a) * len, y! + 12 + Math.sin(a) * len];
            pen(line(x!, y! + 12, tx, ty), 6, C.pen, 0.6);
            pen(line(x!, y! + 12, tx, ty), 4, color, 1);
            pencil(ctx, ellipse(tx, ty, 3.8), { color, seed: hash(seed, i), tint: 1 });
          }
        } else for (const [dx, dy, q] of [[-9, 2, 7], [4, -6, 8.5], [10, 8, 6.4], [-3, 13, 5]] as const) {
          // Tubos, com a boca escura.
          pencil(ctx, ellipse(x! + dx, y! + dy, q), { color, seed: hash(seed, i, q), gap: 2.4, tint: 0.85 });
          pen(ellipse(x! + dx, y! + dy, q), 1.8, C.pen, 0.65);
          pencil(ctx, ellipse(x! + dx, y! + dy, q * 0.42), { color: "#5a2a3c", seed, tint: 0.95 });
        }
      }
      for (let i = 0; i < 3; i++) pencil(ctx, ellipse(at(), at(), 2.2), { color: "#a8492a", seed: hash(seed, i), tint: 0.9 });
      break;
    case "S": {
      for (const y of [26, 104]) pen(p(`M12 ${y + v} Q38 ${y - 9 + v} 62 ${y + v} Q88 ${y + 9 - v} 116 ${y - 3}`), 1.9, "#8a6530", 0.65);
      for (let i = 0; i < 4; i++) pencil(ctx, ellipse(at(), at(), 1.8), { color: "#8a6530", seed: hash(seed, i), tint: 1 });
      const [x, y] = [40 + v * 12, 64];
      if (v === 0 || v === 3) {
        // Concha em leque.
        const shell = p(`M${x} ${y + 12} L${x - 14} ${y - 3} Q${x - 12} ${y - 14} ${x} ${y - 14} Q${x + 12} ${y - 14} ${x + 14} ${y - 3} Z`);
        pencil(ctx, shell, { color: v ? "#f0a3b1" : "#fbf3e4", seed, gap: 2.4, tint: 0.95 });
        pen(shell, 2, "#8a4a3a", 0.85);
        for (const d of [-7, 0, 7]) pen(line(x, y + 10, x + d, y - 11), 1.5, "#8a4a3a", 0.7);
      } else if (v === 1) {
        const star = Array.from({ length: 11 }, (_, i) => [x + Math.cos(i * 0.6283 - 1.57) * (i % 2 ? 6.5 : 17), y + Math.sin(i * 0.6283 - 1.57) * (i % 2 ? 6.5 : 17)] as const);
        pencil(ctx, star, { color: "#ef6f4c", seed, gap: 2.4, tint: 0.9 });
        pen(star, 2, "#8a3420", 0.85);
        for (let i = 0; i < 5; i++) pencil(ctx, ellipse(x + Math.cos(i * 1.2566 - 1.57) * 8, y + Math.sin(i * 1.2566 - 1.57) * 8, 1.6), { color: "#fbe3c4", seed, tint: 1 });
      }
      break;
    }
    case "H":
      for (let i = 0; i < 16; i++) {
        // Um seixo por casa de uma grade frouxa: soltos na sorte, amontoam num canto.
        const [x, y] = [16 + (i % 4) * 29 + (Math.floor(i / 4) % 2) * 9 + r() * 10 - 5, 18 + Math.floor(i / 4) * 30 + r() * 12 - 6];
        const [rx, ry] = [8 + r() * 6, 6 + r() * 4];
        pencil(ctx, ellipse(x, y, rx, ry), { color: ["#8f97a6", "#ddd6c8", "#a08c74", "#737b8c"][(i + v) % 4]!, seed: hash(seed, i), gap: 2.6, tint: 0.75 });
        pen(ellipse(x, y, rx, ry), 1.8, "#4f4a42", 0.75);
      }
      break;
    case "L":
      pen(line(4, 62 + v, 124, 64), 2, "#4b5648", 0.65);
      pen(line(v % 2 ? 46 : 78, 4, v % 2 ? 44 : 80, 62), 2, "#4b5648", 0.65);
      pen(line(v % 2 ? 88 : 36, 64, v % 2 ? 86 : 38, 124), 2, "#4b5648", 0.65);
      for (let i = 0; i < 3; i++) {
        const [x, y] = [[30 + v * 5, 30], [94 - v * 4, 58], [48 + v * 7, 100]][i]!;
        const patch = p(`M${x! - 20} ${y!} Q${x! - 18} ${y! - 13} ${x! - 4} ${y! - 11} Q${x! + 8} ${y! - 18} ${x! + 18} ${y! - 6} Q${x! + 24} ${y! + 6} ${x! + 10} ${y! + 10} Q${x! - 2} ${y! + 16} ${x! - 12} ${y! + 9} Q${x! - 22} ${y! + 10} ${x! - 20} ${y!} Z`);
        pencil(ctx, patch, { color: i % 2 ? "#6fa04a" : "#4f8a45", seed: hash(seed, i), gap: 2.6, tint: 0.75 });
        for (const d of [-9, 0, 9]) pen(line(x! + d, y! + 3, x! + d + 1, y! - 4), 1.6, "#2f5f2c", 0.7);
      }
      break;
    case "X":
      for (let i = 0; i < 12; i++) {
        const [x, y] = [18 + (i % 4) * 29 + (Math.floor(i / 4) % 2) * 9 + r() * 6 - 3, 24 + Math.floor(i / 4) * 38 + r() * 14 - 7];
        const q = 11 + r() * 3;
        pencil(ctx, ellipse(x, y, q, q * 0.8), { color: i % 3 ? "#ffd84a" : "#f2b22a", seed: hash(seed, i), gap: 2.4, tint: 0.95 });
        pen(ellipse(x, y, q, q * 0.8), 2, "#7d5510", 0.85);
        pen(ellipse(x, y, q * 0.58, q * 0.44), 1.4, "#7d5510", 0.55);
      }
      if (v % 2) {
        const [x, y, color] = v === 1 ? ([88, 46, "#d8262f"] as const) : ([40, 84, "#2f9e6a"] as const);
        const gem = poly(x - 10, y - 3, x - 5, y - 10, x + 5, y - 10, x + 10, y - 3, x, y + 10);
        pencil(ctx, gem, { color, seed, gap: 2.2, tint: 0.95 });
        pen(gem, 2);
        pen(line(x - 9, y - 3, x + 9, y - 3), 1.4);
      }
      break;
    case "Q": {
      // Xadrez real de mármore claro e ardósia-marinho, com veio fino nas casas brancas.
      for (const [qx, qy] of [[2, 2], [64, 64]] as const) {
        pencil(ctx, poly(qx, qy, qx + 62, qy, qx + 62, qy + 62, qx, qy + 62), { color: "#3d4663", seed: hash(seed, qx), gap: 3.4, tint: 0.78 });
        pen(line(qx + 10, qy + 52, qx + 26, qy + 36), 1.8, "#7e89ab", 0.55);
      }
      for (const [qx, qy] of [[64, 2], [2, 64]] as const) {
        pencil(ctx, poly(qx, qy, qx + 62, qy, qx + 62, qy + 62, qx, qy + 62), { color: "#ffffff", seed: hash(seed, qy), gap: 5, tint: 0.55 });
        pen(p(`M${qx + 8 + v * 3} ${qy + 12} Q${qx + 32} ${qy + 28 + v * 2} ${qx + 52} ${qy + 50}`), 1.4, "#9ea4b8", 0.55);
        pen(line(qx + 42, qy + 10, qx + 54, qy + 22), 2.2, "#ffffff", 0.85);
      }
      pen(line(64, 2, 64, 126), 2.1, "#4d536b", 0.72);
      pen(line(2, 64, 126, 64), 2.1, "#4d536b", 0.72);
      if (v === 2) pencil(ctx, poly(64, 57, 71, 64, 64, 71, 57, 64), { color: "#f2c230", seed, gap: 2, tint: 0.95 });
      break;
    }
    case "Y": {
      // Mosaico dourado de salão real: moldura lápis-lazúli, roseta solar e pontas rubi.
      pencil(ctx, poly(8, 8, 120, 8, 120, 120, 8, 120), { color: "#2d569e", seed, gap: 4, tint: 0.6 });
      pencil(ctx, poly(20, 20, 108, 20, 108, 108, 20, 108), { color: "#f2cf68", seed: seed + 1, gap: 3.4, tint: 0.82 });
      pen(poly(8, 8, 120, 8, 120, 120, 8, 120), 2.2, "#1e3a73", 0.8);
      pen(poly(20, 20, 108, 20, 108, 108, 20, 108), 1.9, "#8a621a", 0.75);
      for (const [cx, cy] of [[14, 14], [114, 14], [114, 114], [14, 114]] as const) {
        pencil(ctx, poly(cx, cy - 5, cx + 5, cy, cx, cy + 5, cx - 5, cy), { color: "#d8444a", seed: hash(seed, cx, cy), gap: 2, tint: 0.9 });
      }
      const star = Array.from({ length: 17 }, (_, i) => {
        const a = (i * Math.PI) / 8;
        const q = i % 2 ? 18 : 37;
        return [64 + Math.cos(a) * q, 64 + Math.sin(a) * q] as const;
      });
      pencil(ctx, star, { color: "#fff1a8", seed: seed + 2, gap: 2.6, tint: 0.9 });
      pen(star, 2, "#8a5c14", 0.82);
      pencil(ctx, ellipse(64, 64, 12), { color: "#2d569e", seed: seed + 3, gap: 2.4, tint: 0.85 });
      pen(ellipse(64, 64, 12), 1.9, "#1e3a73", 0.85);
      pencil(ctx, ellipse(64, 64, 5), { color: "#f7d454", seed: seed + 4, tint: 1 });
      break;
    }
    case "I":
      // Topo de parede de mármore com cornija dupla e filete dourado.
      pen(poly(10, 10, 118, 10, 118, 118, 10, 118), 2.4, "#8a8376", 0.65);
      pen(poly(18, 18, 110, 18, 110, 110, 18, 110), 2.2, "#e0b238", 0.88);
      pen(line(64 + (v - 2) * 8, 10, 64 + (v - 2) * 8, 118), 1.7, "#9e9688", 0.55);
      pen(p(`M24 ${36 + v * 6} Q54 ${48 + v * 4} 96 ${34 + v * 7}`), 1.5, "#aba496", 0.55);
      pen(line(92, 22, 106, 36), 2.4, "#ffffff", 0.88);
      break;
    case "J": {
      // Topo de muro com vitral: pedra nos lados e faixa de vidro colorido com chumbo.
      pencil(ctx, poly(6, 38, 122, 38, 122, 90, 6, 90), { color: "#2f344a", seed, gap: 3, tint: 0.72 });
      const panes = ["#d93b4b", "#3872c8", "#f5c53b", "#3aa068", "#8c58c4"] as const;
      for (let i = 0; i < 4; i++) {
        const px = 12 + i * 26;
        pencil(ctx, poly(px, 44, px + 24, 44, px + 24, 84, px, 84), { color: panes[(i + v) % panes.length]!, seed: hash(seed, i), gap: 2.6, tint: 0.88 });
        pen(poly(px, 44, px + 24, 44, px + 24, 84, px, 84), 2.2, "#24283d", 0.9);
      }
      pen(line(4, 38, 124, 38), 2.4, "#5c6278", 0.78);
      pen(line(4, 90, 124, 90), 2.4, "#5c6278", 0.78);
      break;
    }
    case "Z": {
      // Tapete real púrpura com bordado dourado e flor-de-lis no miolo.
      pen(poly(12, 12, 116, 12, 116, 116, 12, 116), 2.6, "#f2c230", 0.92);
      pen(poly(22, 22, 106, 22, 106, 106, 22, 106), 1.6, "#3b1d5e", 0.75);
      pencil(ctx, poly(64, 30, 98, 64, 64, 98, 30, 64), { color: "#8c55b8", seed, gap: 4, tint: 0.5 });
      pen(poly(64, 30, 98, 64, 64, 98, 30, 64), 2.1, "#f2c230", 0.9);
      // Flor-de-lis estilizada no centro.
      const fleur = p("M64 42 C58 52 58 64 64 78 C70 64 70 52 64 42 Z");
      pencil(ctx, fleur, { color: "#f7d454", seed: seed + 1, gap: 2, tint: 0.95 });
      pen(fleur, 1.8, "#f7d454", 0.95);
      pen(p("M64 66 C52 52 44 56 48 68 C52 72 58 68 64 66"), 2.4, "#f7d454", 0.92);
      pen(p("M64 66 C76 52 84 56 80 68 C76 72 70 68 64 66"), 2.4, "#f7d454", 0.92);
      pen(line(52, 74, 76, 74), 2.2, "#f7d454", 0.92);
      break;
    }
    case "=": {
      // Parquet em espinha de peixe, alternando mel claro e nogueira.
      for (let col = 0; col < 4; col++) {
        const x0 = col * 32;
        const up = col % 2 === 0;
        for (let row = -1; row < 5; row++) {
          const y0 = row * 28 + (up ? 0 : 14);
          const slat = up
            ? poly(x0, y0, x0 + 32, y0 - 16, x0 + 32, y0 + 12, x0, y0 + 28)
            : poly(x0, y0 - 16, x0 + 32, y0, x0 + 32, y0 + 28, x0, y0 + 12);
          const tone = (col + row + v) % 3 === 0 ? "#dfa764" : (col + row + v) % 3 === 1 ? "#a66734" : "#c48446";
          pencil(ctx, slat, { color: tone, seed: hash(seed, col, row), gap: 3.4, angle: up ? -0.45 : 0.45, tint: 0.58 });
          pen(slat, 1.6, "#663c1c", 0.68);
        }
      }
      if (v % 2 === 0) pen(line(20 + v * 8, 16, 48 + v * 8, 44), 2.4, "#ffffff", 0.45);
      break;
    }
    case "+": {
      // Azulejo azul-cobalto pintado à mão sobre porcelana branca.
      pen(line(64, 2, 64, 126), 1.8, "#8fa8d6", 0.65);
      pen(line(2, 64, 126, 64), 1.8, "#8fa8d6", 0.65);
      for (const [qx, qy] of [[0, 0], [64, 0], [0, 64], [64, 64]] as const) {
        const [cx, cy] = [qx + 32, qy + 32];
        const dia = poly(cx, cy - 16, cx + 16, cy, cx, cy + 16, cx - 16, cy);
        pencil(ctx, dia, { color: "#588be0", seed: hash(seed, qx, qy), gap: 2.8, tint: 0.55 });
        pen(dia, 1.8, "#2959b5", 0.85);
        for (const [dx, dy] of [[0, -10], [10, 0], [0, 10], [-10, 0]] as const) pencil(ctx, ellipse(cx + dx, cy + dy, 4.4), { color: "#2959b5", seed: hash(seed, cx + dx, cy + dy), gap: 2, tint: 0.82 });
        pencil(ctx, ellipse(cx, cy, 4.2), { color: "#ffffff", seed, tint: 1 });
        pen(ellipse(cx, cy, 4.2), 1.5, "#2959b5", 0.85);
      }
      // Rosetas nos quatro cantos da lajota.
      for (const [cx, cy] of [[8, 8], [120, 8], [120, 120], [8, 120], [64, 64]] as const) {
        pencil(ctx, ellipse(cx, cy, 7), { color: "#2959b5", seed: hash(seed, cx, cy), gap: 2.4, tint: 0.72 });
      }
      break;
    }
    case "#": {
      // Topo de grade de ferro: mureta clara com travessa de ferro forjado e pontas douradas.
      pencil(ctx, poly(6, 48, 122, 48, 122, 80, 6, 80), { color: "#2d3345", seed, gap: 3, tint: 0.78 });
      pen(poly(6, 48, 122, 48, 122, 80, 6, 80), 2.2, "#1c202e", 0.88);
      for (const x of [24, 64, 104]) {
        const finial = poly(x, 42, x + 9, 64, x, 86, x - 9, 64);
        pencil(ctx, finial, { color: "#f2c230", seed: hash(seed, x), gap: 2, tint: 0.92 });
        pen(finial, 2, "#1c202e", 0.88);
      }
      pen(line(4, 24, 124, 24), 1.6, "#7e8599", 0.55);
      pen(line(4, 104, 124, 104), 1.6, "#7e8599", 0.55);
      break;
    }
    case "*": {
      // Espelho d'água: tanque turquesa de palácio, com mosaico no fundo, carpa ou lótus.
      pen(poly(8, 8, 120, 8, 120, 120, 8, 120), 2, "#e8f8fa", 0.7);
      pencil(ctx, ellipse(64, 64, 34, 24), { color: "#8ce0e8", seed, gap: 4.4, angle: 0.05, tint: 0.4 });
      if (v === 1 || v === 3) {
        // Carpa ornamental nadando logo abaixo da superfície.
        const [kx, ky] = v === 1 ? ([56, 62] as const) : ([72, 68] as const);
        const koi = p(`M${kx - 20} ${ky + 4} Q${kx} ${ky - 14} ${kx + 20} ${ky - 2} Q${kx} ${ky + 12} ${kx - 20} ${ky + 4} Z`);
        pencil(ctx, koi, { color: "#f27430", seed, gap: 2.2, tint: 0.88 });
        pen(koi, 1.8, "#a83c18", 0.78);
        pencil(ctx, ellipse(kx + 4, ky - 1, 6, 4), { color: "#ffffff", seed: seed + 1, tint: 0.9 });
        pen(p(`M${kx - 20} ${ky + 4} L${kx - 30} ${ky - 4} L${kx - 27} ${ky + 11} Z`), 1.8, "#f27430", 0.85);
      } else if (v === 2 || v === 4) {
        // Flor de lótus rosa numa vitória-régia pequena.
        const [lx, ly] = v === 2 ? ([80, 48] as const) : ([44, 82] as const);
        pencil(ctx, ellipse(lx, ly, 15, 12, 0.35, Math.PI * 1.9), { color: "#3f9b5a", seed, gap: 2.6, tint: 0.78 });
        pen(ellipse(lx, ly, 15, 12, 0.35, Math.PI * 1.9), 1.8, "#225c34", 0.8);
        for (let k = 0; k < 5; k++) {
          const a = (k * Math.PI * 2) / 5;
          pencil(ctx, ellipse(lx + Math.cos(a) * 5.5, ly + Math.sin(a) * 5.5, 4.4), { color: "#f7a6bc", seed: hash(seed, k), tint: 0.95 });
        }
        pencil(ctx, ellipse(lx, ly, 3.2), { color: "#f7d454", seed, tint: 1 });
      }
      break;
    }
    case "~": {
      // Jardim real podado: contorno de cascalho claro, buxinho quadrado e canteiro de rosas.
      pencil(ctx, poly(6, 6, 122, 6, 122, 122, 6, 122), { color: "#ede6d6", seed, gap: 4.5, tint: 0.55 });
      pencil(ctx, poly(18, 18, 110, 18, 110, 110, 18, 110), { color: "#2b753b", seed: seed + 1, gap: 3, tint: 0.75 });
      pen(poly(18, 18, 110, 18, 110, 110, 18, 110), 2.2, "#194f26", 0.82);
      pencil(ctx, poly(32, 32, 96, 32, 96, 96, 32, 96), { color: "#72b85e", seed: seed + 2, gap: 3.4, tint: 0.65 });
      pen(poly(32, 32, 96, 32, 96, 96, 32, 96), 1.7, "#194f26", 0.65);
      const roses = [[46, 46], [82, 46], [64, 64], [46, 82], [82, 82]] as const;
      const tints = ["#de3d52", "#f59ab0", "#f7c948", "#fff5e6"] as const;
      roses.forEach(([rx, ry], i) => {
        const col = tints[(i + v) % tints.length]!;
        pencil(ctx, ellipse(rx, ry, 8), { color: col, seed: hash(seed, i), gap: 2.2, tint: 0.95 });
        pen(ellipse(rx, ry, 8), 1.6, "#8a2234", 0.72);
        pen(ellipse(rx, ry, 3.6), 1.3, "#8a2234", 0.65);
      });
      break;
    }
    case "^": {
      // Telhado real em escamas azul-ardósia com reflexos claros e arremate dourado.
      for (const [row, y] of [24, 52, 80, 108].entries()) {
        const off = (row % 2) * 18;
        for (let col = -1; col < 5; col++) {
          const cx = col * 36 + off + 18;
          const scale = p(`M${cx - 18} ${y - 16} L${cx - 18} ${y} Q${cx} ${y + 18} ${cx + 18} ${y} L${cx + 18} ${y - 16}`);
          if ((row + col + v) % 3 === 0) pencil(ctx, scale, { color: "#6086bd", seed: hash(seed, row, col), gap: 3, tint: 0.5 });
          pen(scale, 2, "#1c2d4f", 0.78);
        }
      }
      if (v === 0) pen(line(6, 12, 122, 12), 3.4, "#f2c230", 0.88);
      break;
    }
    case "@": {
      // Escadaria de mármore com degraus sombreados e passadeira carmesim de friso dourado.
      for (const y of [32, 64, 96]) {
        pencil(ctx, poly(2, y - 8, 126, y - 8, 126, y, 2, y), { color: "#b5aea0", seed: hash(seed, y), gap: 3, tint: 0.55 });
        pen(line(2, y, 126, y), 2.4, "#6f695e", 0.78);
      }
      pencil(ctx, poly(34, 2, 94, 2, 94, 126, 34, 126), { color: "#c8424a", seed, gap: 3.4, tint: 0.72 });
      pen(line(38, 2, 38, 126), 2.4, "#f2c230", 0.92);
      pen(line(90, 2, 90, 126), 2.4, "#f2c230", 0.92);
      for (const y of [32, 64, 96]) pen(line(32, y - 2, 96, y - 2), 2.6, "#f2c230", 0.9);
      break;
    }
    case "%": {
      // Palha seca dourada de estábulo: feixes cruzados e fiapos soltos.
      for (let i = 0; i < 16; i++) {
        const cx = 14 + ((hash(seed, i, 1) % 100));
        const cy = 14 + ((hash(seed, i, 2) % 100));
        const ang = ((hash(seed, i, 3) % 314) / 100) - 1.57;
        const len = 14 + (hash(seed, i, 4) % 14);
        const [dx, dy] = [Math.cos(ang) * len, Math.sin(ang) * len];
        const col = i % 3 === 0 ? "#c49530" : i % 3 === 1 ? "#f0d27a" : "#8f6720";
        pen(line(cx - dx, cy - dy, cx + dx, cy + dy), i % 3 === 1 ? 2.6 : 2, col, 0.85);
      }
      if (v % 2 === 0) pen(p("M28 52 Q64 46 100 54"), 1.8, "#8f6720", 0.65);
      break;
    }
    case ":": {
      // Topo de parede enxaimel: reboco claro travado por vigas escuras de carvalho.
      pencil(ctx, poly(6, 6, 122, 6, 122, 122, 6, 122), { color: "#efe6d4", seed, gap: 4, tint: 0.45 });
      pencil(ctx, poly(0, 44, 128, 44, 128, 84, 0, 84), { color: "#5a3a24", seed: seed + 1, gap: 3, tint: 0.78 });
      pen(line(0, 44, 128, 44), 2.8, "#3a2416", 0.9);
      pen(line(0, 84, 128, 84), 2.8, "#3a2416", 0.9);
      for (const x of [24, 64, 104]) {
        pen(line(x, 0, x, 44), 2.4, "#5a3a24", 0.78);
        pen(line(x, 84, x, 128), 2.4, "#5a3a24", 0.78);
      }
      if (v % 2 === 0) pen(line(24, 44, 64, 84), 2.6, "#3a2416", 0.75);
      else pen(line(64, 84, 104, 44), 2.6, "#3a2416", 0.75);
      break;
    }
    case "/": {
      // Telha de barro em fileiras alternadas com luz clara e sombra terracota.
      for (const [row, y] of [20, 52, 84, 114].entries()) {
        const off = (row % 2) * 16;
        for (let col = -1; col < 5; col++) {
          const cx = col * 32 + off + 16;
          const tile = p(`M${cx - 16} ${y - 16} L${cx - 16} ${y} Q${cx} ${y + 15} ${cx + 16} ${y} L${cx + 16} ${y - 16}`);
          if ((row + col + v) % 3 === 0) pencil(ctx, tile, { color: "#e3825c", seed: hash(seed, row, col), gap: 3, tint: 0.55 });
          else if ((row + col + v) % 3 === 1) pencil(ctx, tile, { color: "#a63e26", seed: hash(seed, row, col), gap: 3.4, tint: 0.55 });
          pen(tile, 2.1, "#6e281a", 0.82);
        }
      }
      break;
    }
    case "_": {
      // Lajota de barro 2x2 de cozinha rústica, com rejunte escuro e brilho quente.
      const tones = ["#cf7c52", "#be6942", "#d88a60", "#b55f3b"] as const;
      for (const [i, [qx, qy]] of ([[4, 4], [64, 4], [4, 64], [64, 64]] as const).entries()) {
        pencil(ctx, poly(qx, qy, qx + 60, qy, qx + 60, qy + 60, qx, qy + 60), { color: tones[(i + v) % tones.length]!, seed: hash(seed, i), gap: 3.6, tint: 0.58 });
        pen(poly(qx, qy, qx + 60, qy, qx + 60, qy + 60, qx, qy + 60), 2, "#7d3e24", 0.78);
        if ((i + v) % 3 === 0) pen(line(qx + 10, qy + 12, qx + 26, qy + 12), 2, "#f0b48c", 0.65);
      }
      if (v === 2) pen(p("M14 96 L36 108 L48 122"), 1.7, "#5e2c18", 0.7);
      break;
    }
    case "[": {
      // Basalto vulcânico em placas hexagonais escuras com rachaduras e cinza.
      const hex = (cx: number, cy: number, rad: number) =>
        poly(...Array.from({ length: 6 }, (_, k) => [cx + Math.cos((k * Math.PI) / 3) * rad, cy + Math.sin((k * Math.PI) / 3) * rad * 0.92]).flat());
      for (const [i, [cx, cy, rad]] of ([[34, 34, 28], [94, 36, 26], [64, 78, 30], [22, 98, 22], [108, 96, 21]] as const).entries()) {
        const shade = (i + v) % 2 === 0 ? "#484d5e" : "#62687c";
        pencil(ctx, hex(cx, cy, rad - 2), { color: shade, seed: hash(seed, i), gap: 3.4, tint: 0.62 });
        pen(hex(cx, cy, rad), 2.1, "#252836", 0.85);
      }
      if (v % 2 === 1) pencil(ctx, ellipse(66, 74, 8, 5), { color: "#8a8a94", seed, gap: 2.5, tint: 0.55 });
      break;
    }
    case "]": {
      // Obsidiana vítrea negra-violeta com facetas afiadas e lampejos claros.
      pencil(ctx, poly(6, 10, 64, 4, 120, 26, 98, 118, 18, 116), { color: "#1d1a2e", seed, gap: 3, tint: 0.85 });
      pencil(ctx, poly(14, 18, 66, 12, 52, 74, 10, 64), { color: "#6a5ca8", seed: seed + 1, gap: 3.4, tint: 0.48 });
      pencil(ctx, poly(66, 12, 114, 30, 94, 96, 52, 74), { color: "#453b73", seed: seed + 2, gap: 3.2, tint: 0.52 });
      pen(line(12, 16, 52, 74), 2.2, "#b8b0e8", 0.72);
      pen(line(66, 12, 52, 74), 2.2, "#0f0d1a", 0.9);
      pen(line(52, 74, 98, 116), 2, "#b8b0e8", 0.55);
      pen(line(26 + v * 6, 30, 40 + v * 6, 18), 2.8, "#f0edff", 0.85);
      pen(line(76, 52 + v * 4, 92, 42 + v * 4), 2.2, "#d8d2ff", 0.7);
      break;
    }
    case "&": {
      // Grade metálica de forja sobre poço quente de brasa e rebites nos cantos.
      pencil(ctx, poly(10, 10, 118, 10, 118, 118, 10, 118), { color: "#b8421a", seed, gap: 4.4, tint: 0.55 });
      for (const y of [20, 48, 76, 104]) {
        pen(line(2, y, 126, y), 6, "#2c3040", 0.94);
        pen(line(2, y - 1.5, 126, y - 1.5), 2.2, "#767c8f", 0.82);
      }
      for (const x of [24, 64, 104]) {
        pen(line(x, 2, x, 126), 6.4, "#2c3040", 0.94);
        pen(line(x - 1.5, 2, x - 1.5, 126), 2.2, "#767c8f", 0.82);
      }
      for (const [rx, ry] of [[24, 20], [104, 20], [24, 104], [104, 104]] as const) {
        pencil(ctx, ellipse(rx, ry, 4), { color: "#9da4b8", seed: hash(seed, rx, ry), gap: 2, tint: 0.95 });
      }
      break;
    }
    case "!": {
      // Cama de brasas vivas: pedaços de carvão preto sobre fendas laranja incandescentes.
      pencil(ctx, poly(4, 4, 124, 4, 124, 124, 4, 124), { color: "#f06824", seed, gap: 4.2, tint: 0.68 });
      const coals = [[26, 28, 18, 12], [74, 26, 21, 13], [108, 42, 14, 11], [38, 66, 22, 14], [88, 72, 18, 13], [28, 102, 19, 11], [76, 104, 22, 12]] as const;
      for (const [i, [cx, cy, rx, ry]] of coals.entries()) {
        const ox = ((hash(seed, i) % 7) - 3);
        const oy = ((hash(seed, i, 9) % 7) - 3);
        pencil(ctx, ellipse(cx + ox, cy + oy, rx, ry), { color: "#291918", seed: hash(seed, i), gap: 2.6, tint: 0.9 });
        pen(ellipse(cx + ox, cy + oy, rx, ry), 1.8, "#8a2216", 0.72);
      }
      break;
    }
    case "(": {
      // Arenito dourado gasto pelo vento com riscos de areia e entalhe de canto.
      pen(line(4, v % 2 ? 48 : 74, 124, v % 2 ? 46 : 76), 1.9, "#946b32", 0.65);
      pen(line(v % 2 ? 78 : 42, 4, v % 2 ? 76 : 44, v % 2 ? 47 : 75), 1.8, "#946b32", 0.6);
      pen(line(v % 2 ? 36 : 86, v % 2 ? 48 : 75, v % 2 ? 34 : 88, 124), 1.8, "#946b32", 0.6);
      if (v === 1 || v === 3) {
        pen(p("M20 26 Q56 18 92 28"), 1.6, "#f5dc9e", 0.72);
        pen(poly(64, 52, 74, 62, 64, 72, 54, 62), 1.5, "#946b32", 0.55);
      }
      break;
    }
    case ")": {
      // Topo de muro de arenito entalhado com cornija dupla e friso solar.
      pencil(ctx, poly(10, 10, 118, 10, 118, 118, 10, 118), { color: "#d9b06e", seed, gap: 4, tint: 0.52 });
      pen(poly(10, 10, 118, 10, 118, 118, 10, 118), 2.6, "#8a5d28", 0.8);
      pen(poly(22, 22, 106, 22, 106, 106, 22, 106), 2, "#8a5d28", 0.68);
      pen(ellipse(64, 64, 15), 2, "#8a5d28", 0.72);
      pencil(ctx, ellipse(64, 64, 7), { color: "#f2c230", seed, gap: 2.2, tint: 0.88 });
      for (const x of [36, 92]) pen(line(x, 64, x + (x < 64 ? 10 : -10), 64), 1.8, "#8a5d28", 0.65);
      break;
    }
    case ";": {
      // Laje de cripta em ardósia fria com moldura funda, trincas e cravos de canto.
      pencil(ctx, poly(10, 10, 118, 10, 118, 118, 10, 118), { color: "#585d70", seed, gap: 4, tint: 0.55 });
      pen(poly(10, 10, 118, 10, 118, 118, 10, 118), 2.3, "#373b4d", 0.82);
      pen(poly(22, 22, 106, 22, 106, 106, 22, 106), 1.6, "#373b4d", 0.65);
      for (const [cx, cy] of [[16, 16], [112, 16], [112, 112], [16, 112]] as const) {
        pencil(ctx, ellipse(cx, cy, 3.2), { color: "#373b4d", seed: hash(seed, cx, cy), tint: 0.9 });
      }
      if (v % 2 === 0) pen(p("M38 22 L54 48 L46 72 L70 106"), 1.8, "#292c3b", 0.72);
      else pen(p("M92 32 L78 58 L84 82"), 1.8, "#292c3b", 0.7);
      break;
    }
    case "-": {
      // Areia movediça: anéis ovais de afundamento em torno de um poço escuro.
      pencil(ctx, ellipse(64, 64, 48, 36), { color: "#bf9448", seed, gap: 4, angle: 0.04, tint: 0.55 });
      pencil(ctx, ellipse(64, 64, 30, 22), { color: "#966e2c", seed: seed + 1, gap: 3.4, angle: 0.04, tint: 0.65 });
      pencil(ctx, ellipse(64, 64, 14, 10), { color: "#6e4e1c", seed: seed + 2, gap: 2.8, tint: 0.8 });
      pen(ellipse(64, 64, 46, 34, 0.2, 2.7), 2, "#8a6224", 0.72);
      pen(ellipse(64, 64, 28, 20, 3.4, 5.9), 2, "#6e4e1c", 0.78);
      break;
    }
    case "à": {
      // Topo de parede forrada: tijolo no miolo e a cimalha de mogno dos dois lados.
      pencil(ctx, poly(0, 34, 128, 34, 128, 94, 0, 94), { color: "#5a3324", seed, gap: 3.6, tint: 0.6 });
      for (const y of [6, 34, 94, 122]) pen(line(0, y, 128, y), 2.6, "#3a1f16", 0.82);
      for (const x of [v % 2 ? 30 : 64, v % 2 ? 98 : 126]) pen(line(x, 34, x, 94), 2, "#3a1f16", 0.6);
      pen(line(0, 20, 128, 20), 1.6, "#c98a5e", 0.7);
      pen(line(0, 108, 128, 108), 1.6, "#c98a5e", 0.7);
      break;
    }
    case "è": {
      // Tábuas largas que ninguém encera faz tempo: o veio some debaixo do pó.
      for (const y of [32, 64, 96]) pen(line(2, y, 126, y + 1), 2, "#5c4c42", 0.7);
      for (const [i, y] of [16, 48, 80, 112].entries()) pen(line(24 + ((i * 53 + v * 29) % 84), y - 14, 24 + ((i * 53 + v * 29) % 84), y + 14), 1.8, "#5c4c42", 0.62);
      pencil(ctx, ellipse(at(), at(), 24, 13), { color: "#ddd5ca", seed: hash(seed, 1), gap: 4, tint: 0.5 });
      if (v === 1) {
        // Teia de canto.
        for (const [x, y] of [[44, 4], [34, 26], [4, 44]] as const) pen(line(3, 3, x, y), 1.5, "#ffffff", 0.95);
        pen(p("M30 3 Q24 16 20 20 Q12 24 3 30"), 1.4, "#ffffff", 0.9);
        pen(p("M17 3 Q14 9 11 11 Q8 14 3 17"), 1.4, "#ffffff", 0.9);
      }
      if (v === 3) for (const [x, y] of [[44, 82], [58, 62], [76, 46]] as const) pencil(ctx, ellipse(x, y, 4, 6.5), { color: "#6d5c50", seed: x, gap: 2.4, tint: 0.6 });
      break;
    }
    case "ì": {
      // Barro cortado a pá, com a viga que segura o teto atravessada por cima.
      for (let i = 0; i < 4; i++) pencil(ctx, ellipse(at(), at(), 11, 7), { color: i % 2 ? "#8a6d4c" : "#4a3724", seed: hash(seed, i), gap: 3, tint: 0.6 });
      if (v < 2) {
        const beam = v ? poly(0, 48, 128, 48, 128, 78, 0, 78) : poly(50, 0, 80, 0, 80, 128, 50, 128);
        pencil(ctx, beam, { color: "#9a7448", seed: seed + 1, gap: 3, tint: 0.82 });
        pen(beam, 2.4, "#35230f", 0.85);
        pen(v ? line(8, 63, 118, 61) : line(64, 8, 66, 118), 1.6, "#5b3f22", 0.7);
      } else for (let i = 0; i < 3; i++) pen(ellipse(at(), at(), 6, 4), 1.9, "#2e2012", 0.7);
      break;
    }
    case "í": {
      // Chão pisado por muita gente, faz muito tempo.
      for (let i = 0; i < 3; i++) pen(ellipse(at(), at(), 3.4, 2.4), 1.7, "#7c5a37", 0.7);
      if (v % 2 === 0) {
        const turn = v === 2 ? -1 : 1;
        for (const [x, y] of [[38, 92], [58, 66], [72, 92 - 58]] as const) {
          const px = turn > 0 ? x : 128 - x;
          pencil(ctx, ellipse(px, y, 5, 9), { color: "#8c6a45", seed: hash(seed, x), gap: 2.6, tint: 0.62 });
          pencil(ctx, ellipse(px + 1, y + 13, 3.6, 4), { color: "#8c6a45", seed: hash(seed, y), gap: 2.4, tint: 0.62 });
        }
      } else pen(p("M12 74 Q46 62 72 76 Q96 88 118 78"), 1.8, "#7c5a37", 0.6);
      break;
    }
    case "ó": {
      // Água parada: limo em manchas e coisa pálida boiando.
      pencil(ctx, ellipse(44 + v * 8, 52, 32, 18), { color: "#3d5a4c", seed, gap: 3.6, tint: 0.55 });
      pencil(ctx, ellipse(84 - v * 7, 96, 24, 13), { color: "#87a05a", seed: seed + 1, gap: 3.6, tint: 0.5 });
      if (v === 1) pen(line(70, 30, 92, 24), 3.4, "#e9e2c8", 0.85);
      if (v === 3) pen(ellipse(92, 40, 7, 5), 2, "#33493d", 0.7);
      break;
    }
    case "ô": {
      // Bruma cerrada; os fiapos que correm ficam na camada animada.
      pencil(ctx, ellipse(40 + v * 6, 40, 40, 20), { color: "#ffffff", seed, gap: 3.2, angle: 0.05, tint: 0.85 });
      pencil(ctx, ellipse(90 - v * 6, 88, 42, 21), { color: "#aab4c8", seed: seed + 1, gap: 3.8, angle: 0.05, tint: 0.5 });
      pencil(ctx, ellipse(64, 66, 34, 14), { color: "#f4f6fa", seed: seed + 2, gap: 3.2, angle: 0.05, tint: 0.8 });
      break;
    }
    case "$": {
      // Entulho: pedra quebrada, caco de telha e uma viga partida.
      const bits = [[26, 30, 15], [76, 24, 12], [104, 62, 14], [44, 72, 17], [84, 98, 16], [24, 104, 12]] as const;
      for (const [i, [cx, cy, q]] of bits.entries()) {
        const turn = hash(seed, i) % 9;
        const rock = poly(cx - q, cy + turn - 4, cx - q * 0.3, cy - q * 0.8, cx + q * 0.9, cy - q * 0.5, cx + q, cy + q * 0.5, cx, cy + q * 0.8);
        pencil(ctx, rock, { color: (i + v) % 3 === 0 ? "#c0694a" : (i + v) % 3 === 1 ? "#cfcbc2" : "#8b867d", seed: hash(seed, i, 2), gap: 3, tint: 0.62 });
        pen(rock, 2.1, "#4e4a44", 0.8);
      }
      if (v % 2) {
        const beam = poly(12, 52, 110, 40, 112, 50, 14, 63);
        pencil(ctx, beam, { color: "#9a6b3e", seed, gap: 3, tint: 0.72 });
        pen(beam, 2.2, "#4f3318", 0.82);
      }
      break;
    }
    case ",": {
      // Pântano morto: água parada, lodo escuro e osso à mostra.
      pencil(ctx, ellipse(46, 48, 32, 18), { color: "#3d4438", seed, gap: 3.4, tint: 0.6, angle: 0.05 });
      pencil(ctx, ellipse(92, 92, 24, 14), { color: "#3d4438", seed: seed + 1, gap: 3.4, tint: 0.6, angle: 0.05 });
      if (v % 2 === 0) {
        for (const d of [0, 11, 22]) pen(p(`M${58 + d} 104 Q${52 + d} 84 ${66 + d} 76`), 4.2, "#e8e0c8", 0.92);
        pen(line(54, 90, 92, 84), 3.4, "#e8e0c8", 0.9);
      } else {
        pencil(ctx, ellipse(82, 50, 11, 10), { color: "#e8e0c8", seed, gap: 2.4, tint: 0.9 });
        pen(ellipse(82, 50, 11, 10), 1.8, "#3c3f33", 0.8);
        for (const d of [-4, 4]) pencil(ctx, ellipse(82 + d, 50, 2.6), { color: "#2c2f26", seed: seed + d, tint: 1 });
      }
      if (v === 3) pen(p("M22 112 L28 84 L18 70 M28 84 L38 72"), 3, "#2e2a22", 0.85);
      break;
    }
    case "|": {
      // Topo de paliçada: troncos roliços lado a lado, com os anéis da madeira.
      for (const [i, [x, y]] of ([[22, 24], [64, 20], [106, 25], [20, 66], [63, 64], [107, 67], [23, 107], [65, 108], [105, 106]] as const).entries()) {
        pencil(ctx, ellipse(x, y, 20, 19), { color: (i + v) % 3 ? "#cb9a5f" : "#b3834a", seed: hash(seed, i), gap: 3, tint: 0.68 });
        pen(ellipse(x, y, 20, 19), 2.6, "#54371b", 0.86);
        pen(ellipse(x + 1, y, 11, 10), 1.6, "#7d5730", 0.72);
        pen(ellipse(x + 1, y + 1, 4, 3.5), 1.5, "#7d5730", 0.72);
      }
      break;
    }
    case "<": {
      // Passarela de andaime: pranchas claras, vão entre elas e corda nas pontas.
      for (const y of [10, 48, 86]) {
        const plank = poly(3, y, 125, y + ((v + y) % 3) - 1, 125, y + 32, 3, y + 31);
        pencil(ctx, plank, { color: y === 48 ? "#e6c48d" : "#d3a669", seed: hash(seed, y), gap: 3.2, tint: 0.6, angle: 0.03 });
        pen(plank, 2.3, "#664421", 0.82);
        pen(line(20, y + 15, 92, y + 14), 1.5, "#8a6234", 0.6);
      }
      for (const x of [14, 112]) pen(p(`M${x - 5} 4 L${x + 5} 42 L${x - 5} 80 L${x + 5} 122`), 3.4, "#8d7b55", 0.88);
      break;
    }
    case ">": {
      // Barro com os dois sulcos fundos do trenó e pegadas no meio.
      for (const x of [34, 92]) {
        pencil(ctx, poly(x - 9, 0, x + 8, 0, x + 9, 128, x - 8, 128), { color: "#5f4529", seed: hash(seed, x), gap: 3, tint: 0.68, angle: 1.55 });
        pen(line(x - 9, 2, x - 8, 126), 2, "#463119", 0.72);
        pen(line(x + 8, 2, x + 9, 126), 2, "#463119", 0.72);
      }
      for (const [x, y] of v % 2 ? [[58, 34], [70, 78]] : [[69, 24], [57, 70], [68, 110]]) pencil(ctx, ellipse(x!, y!, 4.6, 7), { color: "#5f4529", seed: hash(seed, y!), gap: 2.4, tint: 0.7 });
      break;
    }
    case "{": {
      // Areia que a maré cobre: ondulações, espuma seca e buracos de siri.
      for (const y of [22, 50, 78, 106]) pen(p(`M6 ${y} Q28 ${y - 8 + v} 52 ${y} Q78 ${y + 9} 122 ${y - 3}`), 2.2, "#8f7a4c", 0.66);
      pen(p("M4 66 Q34 54 62 64 Q92 74 124 60"), 3.2, "#f7f4e8", 0.85);
      if (v % 2 === 0) for (const [x, y] of [[36, 36], [88, 92]] as const) pencil(ctx, ellipse(x, y, 3.6, 2.8), { color: "#5d4c2a", seed: hash(seed, x), tint: 0.95 });
      if (v === 1) pencil(ctx, poly(84, 20, 88, 30, 98, 30, 90, 37, 93, 47, 84, 41, 75, 47, 78, 37, 70, 30, 80, 30), { color: "#e07a52", seed, gap: 2.4, tint: 0.85 });
      break;
    }
    case "}": {
      // Topo de falésia: laje lascada, fenda funda e guano de gaivota.
      const slab = poly(8, 14, 70, 6, 120, 30, 116, 96, 62, 122, 12, 104);
      pencil(ctx, slab, { color: "#a7afb6", seed, gap: 3.6, tint: 0.55 });
      pen(slab, 2.5, "#3f474f", 0.8);
      pen(p(`M${30 + v * 6} 10 L${40 + v * 4} 44 L${24 + v * 5} 72 L${44 + v * 4} 118`), 2.7, "#343b43", 0.82);
      pen(line(42 + v * 4, 46, 114, 62), 2.1, "#343b43", 0.66);
      if (v % 2) pencil(ctx, ellipse(88, 40, 12, 7), { color: "#f3f4ef", seed, gap: 2.6, tint: 0.82 });
      else pencil(ctx, ellipse(84, 92, 14, 8), { color: "#75905a", seed, gap: 2.6, tint: 0.65 });
      break;
    }
    case "'": {
      // Laje marcada pelo raio: queimado em árvore e frestas que ainda brilham.
      pen(line(4, 64, 124, 63), 2.2, "#262b45", 0.78);
      pen(line(64, 4, 63, 124), 2.2, "#262b45", 0.78);
      pencil(ctx, ellipse(64, 64, 34, 30), { color: "#262b45", seed, gap: 3.2, tint: 0.55 });
      const burn = [["M64 64 L44 42 L50 30 L24 14"], ["M64 64 L92 50 L88 34 L112 20"], ["M64 64 L86 88 L80 102 L108 116"], ["M64 64 L38 82 L42 98 L16 112"]];
      for (const [i, [d]] of burn.entries()) if ((i + v) % 4) pen(p(d!), 2.6, "#8fdcff", 0.72);
      break;
    }
    case "ã": {
      // Lona estendida: pano cru, costura, remendo e ilhós.
      pen(line(64, 3, 64, 125), 2, "#9c8757", 0.72);
      for (const y of [14, 34, 54, 74, 94, 114]) pen(line(58, y, 70, y + 2), 1.7, "#9c8757", 0.7);
      pen(p(`M10 ${34 + v * 4} Q34 ${44 + v * 3} 56 ${30 + v * 4}`), 1.8, "#b09c6c", 0.72);
      pen(p("M76 96 Q96 84 120 98"), 1.8, "#b09c6c", 0.72);
      if (v % 2) {
        const patch = poly(80, 30, 112, 27, 114, 58, 82, 60);
        pencil(ctx, patch, { color: "#c98a5b", seed, gap: 3, tint: 0.62 });
        pen(patch, 2, "#7d5230", 0.8);
      }
      for (const [x, y] of [[12, 12], [116, 116]] as const) pen(ellipse(x, y, 4.4), 2.3, "#6e5c34", 0.85);
      break;
    }
    case "é": {
      // Horta: três canteiros de terra virada, cada um com a sua fileira.
      for (const [row, y] of [22, 64, 106].entries()) {
        pencil(ctx, ellipse(64, y, 58, 13), { color: "#5e3f22", seed: hash(seed, row), gap: 3, tint: 0.62, angle: 0.04 });
        for (let i = 0; i < 4; i++) {
          const x = 20 + i * 29;
          if ((row + v) % 3 === 0) {
            pencil(ctx, ellipse(x, y - 4, 11, 9), { color: "#7dbb5a", seed: hash(seed, row, i), gap: 2.6, tint: 0.85 });
            pen(ellipse(x, y - 4, 11, 9), 1.8, "#2f6a34", 0.8);
          } else if ((row + v) % 3 === 1) {
            for (const d of [-6, 0, 6]) pen(line(x, y + 2, x + d, y - 15), 2.4, "#3f8f43", 0.88);
            pencil(ctx, ellipse(x, y + 3, 4.4, 4), { color: "#ef8b34", seed: hash(seed, i), tint: 0.95 });
          } else {
            pen(p(`M${x - 8} ${y} Q${x} ${y - 16} ${x + 8} ${y}`), 2.4, "#3f8f43", 0.88);
            pencil(ctx, ellipse(x, y - 9, 4, 4), { color: "#d8433e", seed: hash(seed, i), tint: 0.95 });
          }
        }
      }
      break;
    }
    case "õ": {
      // Recife rúnico: galhos de coral em volta de um sinal que acende e apaga.
      pencil(ctx, ellipse(64, 64, 46, 42), { color: "#35596c", seed, gap: 3.6, tint: 0.6 });
      for (const [x, y, d] of [[20, 112, 1], [108, 108, -1], [18, 46, 1], [110, 42, -1]] as const) {
        pen(p(`M${x} ${y} Q${x + d * 3} ${y - 16} ${x + d * 2} ${y - 28} M${x + d} ${y - 12} Q${x + d * 12} ${y - 18} ${x + d * 12} ${y - 28}`), 4.4, (x + v) % 2 ? "#e58a73" : "#d9a6c9", 0.92);
        pen(p(`M${x + d} ${y - 12} Q${x + d * 12} ${y - 18} ${x + d * 12} ${y - 27}`), 4, (x + v) % 2 ? "#e58a73" : "#d9a6c9", 0.92);
      }
      pen(ellipse(64, 64, 24), 2.2, "#8ff0e2", 0.72);
      break;
    }
    case "ú": {
      // Muro em ruínas: fiadas que faltam, hera e pedra solta no topo.
      const stones = [[6, 8, 50, 40], [60, 6, 62, 42], [6, 54, 34, 36], [46, 56, 44, 34], [96, 54, 26, 38], [6, 96, 56, 28], [68, 98, 54, 26]] as const;
      for (const [i, [x, y, w, h]] of stones.entries()) {
        if ((i + v) % 5 === 0) {
          pencil(ctx, ellipse(x + w / 2, y + h / 2, w / 2.4, h / 2.4), { color: "#666b60", seed: hash(seed, i), gap: 3, tint: 0.66 });
          continue;
        }
        const block = poly(x + 2, y + 1, x + w - 2, y + 3, x + w - 1, y + h - 2, x + 1, y + h - 1);
        pencil(ctx, block, { color: i % 2 ? "#babdaf" : "#9a9f91", seed: hash(seed, i), gap: 3.4, tint: 0.52 });
        pen(block, 2.3, "#474c42", 0.8);
      }
      for (const [x, y] of [[22 + v * 7, 24], [36 + v * 7, 38], [30 + v * 7, 58], [96 - v * 5, 100]] as const) pencil(ctx, ellipse(x, y, 8, 6), { color: "#4d8a45", seed: hash(seed, x), gap: 2.4, tint: 0.85 });
      break;
    }
    case "ç": {
      // Poça de chuva no calçamento, com o céu dentro.
      for (const [x, y] of [[20, 20], [106, 18], [18, 106], [108, 110]] as const) pen(ellipse(x, y, 13, 10), 2, "#636a6e", 0.66);
      const pool = p(`M20 ${62 + v} C22 34 58 28 84 34 C112 40 116 74 100 90 C78 106 42 102 28 88 C20 80 18 72 20 ${62 + v} Z`);
      pencil(ctx, pool, { color: "#6fb1dd", seed, gap: 3.2, tint: 0.72, angle: 0.05 });
      pen(pool, 2.2, "#356a92", 0.82);
      pen(p("M40 54 Q54 46 72 50"), 2.6, "#ffffff", 0.9);
      break;
    }
    case "â": {
      // Poço de sopro: boca de pedra e água que sobe lá do fundo.
      pen(ellipse(64, 66, 56, 52), 3.4, "#12344f", 0.8);
      pencil(ctx, ellipse(64, 66, 40, 34), { color: "#17486e", seed, gap: 3, tint: 0.75 });
      pencil(ctx, ellipse(64, 66, 22, 18), { color: "#0d2c47", seed: seed + 1, gap: 2.6, tint: 0.85 });
      break;
    }
    case "ê": {
      // Talude: terra socada com fiadas de estaca para não correr.
      for (const y of [34, 78, 118]) {
        pen(p(`M2 ${y} Q34 ${y - 7} 64 ${y} Q98 ${y + 6} 126 ${y - 2}`), 2.3, "#6b4d25", 0.74);
        for (const x of [18 + v * 3, 58 + v * 2, 98]) pen(line(x, y - 12, x + 1, y + 2), 4, "#7d5a30", 0.88);
      }
      for (const [x, y] of [[36, 54], [84, 20], [76, 98]] as const) pen(p(`M${x - 5} ${y - 9} L${x} ${y} L${x + 1} ${y - 12} L${x + 1} ${y} L${x + 7} ${y - 8}`), 2, "#5f8a3c", 0.86);
      break;
    }
    case "á": {
      // Água do charco com borbulha de gás.
      pencil(ctx, ellipse(64, 70, 48, 30), { color: "#8f9c4a", seed, gap: 4, tint: 0.5, angle: 0.05 });
      for (const [x, y, q] of [[40 + v * 3, 62, 7], [70, 84 - v * 2, 9], [90, 58, 5]] as const) {
        pencil(ctx, ellipse(x, y, q, q * 0.85), { color: "#c9d86a", seed: hash(seed, x), gap: 2.4, tint: 0.8 });
        pen(ellipse(x, y, q, q * 0.85), 1.7, "#4d5a24", 0.75);
      }
      break;
    }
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
  const flatStroke = WATER.has(t) || t === "i" || t === "w" || t === "z" || t === "S" || t === "-" || t === "{" || t === "á" || t === "," || t === "ô";
  pencil(ctx, full, { color: top, seed: hash(t, v), gap: 6, width: 4.2, tint, alpha: 0.5, angle: flatStroke ? 0.05 : -0.85 });
  detail(ctx, t, hash("d", t, v) - (hash("d", t, v) % VARIANTS) + v);
  // Quadrícula a lápis: dá para contar quadrados sem poluir.
  ctx.strokeStyle = t === "x" || t === "D" || t === "^" || t === "[" || t === "]" || t === "&" || t === "!" || t === ";" || t === "'" || t === "," || t === "â" || t === "õ" || t === "ì" ? "rgb(142 156 214 / 0.34)" : "rgb(27 47 143 / 0.34)";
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
  const vertical = WATER.has(t) || t === "l" || t === "v" || t === "x";
  pencil(ctx, full, { color: side, seed: hash("side", t), gap: 7, width: 5, tint: 0.62, alpha: 0.6, angle: vertical ? 1.57 : 1.45 });
  if (t === "r" || t === "p" || t === "u" || t === "e" || t === "M" || t === "L") {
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
  } else if (t === "c" || t === "Z") {
    ink(ctx, line(0, 22, TEX, 22), { color: "#f2c230", width: 3.4, seed: 12, alpha: 0.88 });
    if (t === "Z") ink(ctx, line(0, 36, TEX, 36), { color: "#f2c230", width: 2, seed: 13, alpha: 0.72 });
  } else if (t === "j") {
    ink(ctx, line(18, 0, 56, TEX), { color: "#ffffff", width: 2.6, seed: 14, alpha: 0.72 });
    ink(ctx, line(78, 0, 106, TEX), { color: "#24678f", width: 2.4, seed: 15, alpha: 0.6 });
  } else if (t === "R") {
    ink(ctx, line(0, 38, 44, 52, 70, 30, TEX, 46), { color: C.pen, width: 3, seed: 21, alpha: 0.5 });
    ink(ctx, line(44, 52, 36, 92, 62, TEX), { color: C.pen, width: 2.8, seed: 22, alpha: 0.45 });
    ink(ctx, line(shade ? 88 : 98, 38, shade ? 80 : 104, 84, TEX, 100), { color: C.pen, width: 2.8, seed: 23, alpha: 0.45 });
  } else if (t === "V") {
    for (const [x, y] of [[22, 24], [66, 16], [104, 34], [38, 62], [86, 70], [18, 98], [62, 106], [108, 104]] as const) ink(ctx, p(`M${x - 13} ${y + 6} Q${x} ${y - 14} ${x + 13} ${y + 6}`), { color: "#174d29", width: 2.6, seed: x + y, alpha: 0.7 });
  } else if (t === "K") {
    // Tabuado com pregos e, rente à linha d'água, cracas.
    for (const y of [30, 62, 94]) ink(ctx, line(0, y, TEX, y + 1), { color: "#4a2417", width: 3, seed: y, alpha: 0.7 });
    for (const [row, y] of [15, 46, 78, 110].entries()) {
      const x = ((row * 53 + shade * 37) % 88) + 20;
      ink(ctx, line(x, y - 14, x + 1, y + 14), { color: "#4a2417", width: 2.4, seed: row, alpha: 0.62 });
      for (const d of [-7, 8]) pencil(ctx, ellipse(x + d, y, 2.4), { color: "#2f2c33", seed: row, tint: 0.9 });
    }
    for (const [x, y, q] of [[18, 116, 6], [31, 120, 5], [98, 114, 6], [110, 120, 4.6]] as const) {
      pencil(ctx, ellipse(x, y, q, q * 0.8), { color: "#efe6cf", seed: x, gap: 2, tint: 0.85 });
      ink(ctx, ellipse(x, y, q, q * 0.8), { color: "#4a2417", width: 1.6, seed: x, alpha: 0.7 });
    }
  } else if (t === "N" || t === "B") {
    for (const y of [36, 80]) ink(ctx, line(0, y, TEX, y + 1), { color: "#4d3a27", width: 2.6, seed: y, alpha: 0.6 });
    for (const x of shade ? [26, 90] : [52, 108]) ink(ctx, line(x, 36, x + 1, 80), { color: "#4d3a27", width: 2.2, seed: x, alpha: 0.5 });
  } else if (t === "P") {
    for (const [x, y] of [[22, 36], [70, 22], [104, 58], [46, 84], [90, 108]] as const) ink(ctx, ellipse(x, y, 8, 6), { color: "#8a4437", width: 2.2, seed: x, alpha: 0.6 });
  } else if (t === "H" || t === "X") {
    const color = t === "X" ? "#7d5510" : "#5f594d";
    for (const [x, y] of [[20, 22], [58, 34], [98, 18], [34, 66], [80, 74], [112, 98], [22, 104], [62, 112]] as const) ink(ctx, ellipse(x, y, 11, 7), { color, width: 2.2, seed: x + y, alpha: 0.6 });
  } else if (t === "I") {
    // Fachada de mármore real com friso dourado no alto e silhares bem cortados.
    pencil(ctx, poly(0, 12, TEX, 12, TEX, 26, 0, 26), { color: "#e8bd3c", seed: 41, gap: 2.8, tint: 0.78 });
    ink(ctx, line(0, 12, TEX, 12), { color: "#8a621a", width: 2.2, seed: 42, alpha: 0.7 });
    ink(ctx, line(0, 26, TEX, 26), { color: "#8a621a", width: 2.4, seed: 43, alpha: 0.72 });
    for (const x of [16, 40, 64, 88, 112]) ink(ctx, line(x, 14, x, 24), { color: "#8a621a", width: 1.8, seed: x, alpha: 0.6 });
    for (const y of [68, 104]) ink(ctx, line(0, y, TEX, y), { color: "#8a8376", width: 2.4, seed: y, alpha: 0.58 });
    ink(ctx, line(shade ? 42 : 84, 26, shade ? 42 : 84, 68), { color: "#8a8376", width: 2.2, seed: 44, alpha: 0.55 });
    ink(ctx, line(shade ? 94 : 34, 68, shade ? 94 : 34, 104), { color: "#8a8376", width: 2.2, seed: 45, alpha: 0.55 });
  } else if (t === "J") {
    // Vitral em arco ogival com pedras laterais e vidros em joia.
    const arch = p("M20 124 L20 52 C20 14 108 14 108 52 L108 124 Z");
    pencil(ctx, arch, { color: "#284c94", seed: 51, gap: 3.4, tint: 0.72 });
    pencil(ctx, poly(22, 54, 64, 54, 64, 92, 22, 92), { color: "#d93b4b", seed: 52, gap: 3, tint: 0.85 });
    pencil(ctx, poly(64, 54, 106, 54, 106, 92, 64, 92), { color: "#3aa068", seed: 53, gap: 3, tint: 0.82 });
    pencil(ctx, poly(22, 92, 64, 92, 64, 124, 22, 124), { color: "#3872c8", seed: 54, gap: 3, tint: 0.85 });
    pencil(ctx, poly(64, 92, 106, 92, 106, 124, 64, 124), { color: "#8c58c4", seed: 55, gap: 3, tint: 0.82 });
    pencil(ctx, ellipse(64, 38, 17), { color: "#f5c53b", seed: 56, gap: 2.4, tint: 0.92 });
    ink(ctx, arch, { color: "#24283d", width: 3.2, seed: 57, alpha: 0.9 });
    ink(ctx, ellipse(64, 38, 17), { color: "#24283d", width: 2.4, seed: 58, alpha: 0.88 });
    ink(ctx, line(64, 54, 64, 124), { color: "#24283d", width: 2.6, seed: 59, alpha: 0.88 });
    ink(ctx, line(20, 54, 108, 54), { color: "#24283d", width: 2.4, seed: 60, alpha: 0.88 });
    ink(ctx, line(20, 92, 108, 92), { color: "#24283d", width: 2.4, seed: 61, alpha: 0.88 });
    ink(ctx, line(22, 54, 106, 124), { color: "#24283d", width: 1.5, seed: 62, alpha: 0.6 });
    ink(ctx, line(106, 54, 22, 124), { color: "#24283d", width: 1.5, seed: 63, alpha: 0.6 });
  } else if (t === "#") {
    // Grade de ferro forjado com lanças douradas sobre base de pedra.
    pencil(ctx, poly(0, 96, TEX, 96, TEX, TEX, 0, TEX), { color: "#a5aab8", seed: 71, gap: 3.4, tint: 0.65 });
    ink(ctx, line(0, 96, TEX, 96), { color: "#52586b", width: 3, seed: 72, alpha: 0.8 });
    ink(ctx, line(0, 28, TEX, 28), { color: "#262b3b", width: 4, seed: 73, alpha: 0.9 });
    ink(ctx, line(0, 88, TEX, 88), { color: "#262b3b", width: 4, seed: 74, alpha: 0.9 });
    for (const x of [16, 40, 64, 88, 112]) {
      ink(ctx, line(x, 12, x, 96), { color: "#262b3b", width: 4.4, seed: x, alpha: 0.92 });
      const spear = poly(x, 2, x + 5, 14, x, 19, x - 5, 14);
      pencil(ctx, spear, { color: "#f2c230", seed: x + 1, gap: 2, tint: 0.95 });
      ink(ctx, spear, { color: "#262b3b", width: 1.6, seed: x + 2, alpha: 0.85 });
    }
    for (const x of [28, 76]) ink(ctx, ellipse(x, 58, 9, 14), { color: "#262b3b", width: 2.2, seed: x + 9, alpha: 0.78 });
  } else if (t === "^") {
    // Beiral de telhado azul-ardósia com mísulas de pedra por baixo.
    pencil(ctx, poly(0, 0, TEX, 0, TEX, 40, 0, 40), { color: "#345280", seed: 81, gap: 3.2, tint: 0.85 });
    for (const x of [16, 48, 80, 112]) ink(ctx, p(`M${x - 16} 34 Q${x} 48 ${x + 16} 34`), { color: "#1c2d4f", width: 2.4, seed: x, alpha: 0.82 });
    ink(ctx, line(0, 6, TEX, 6), { color: "#e8bd3c", width: 3, seed: 82, alpha: 0.88 });
    pencil(ctx, poly(0, 44, TEX, 44, TEX, TEX, 0, TEX), { color: "#dad4c8", seed: 83, gap: 4, tint: 0.65 });
    for (const x of [24, 64, 104]) ink(ctx, poly(x - 7, 44, x + 7, 44, x + 5, 68, x - 5, 68), { color: "#7a7468", width: 2.2, seed: x + 8, alpha: 0.65 });
  } else if (t === "Q") {
    pencil(ctx, poly(0, 0, 64, 0, 64, TEX, 0, TEX), { color: shade ? "#3d4663" : "#ebe7df", seed: 91, gap: 4, tint: 0.65 });
    pencil(ctx, poly(64, 0, TEX, 0, TEX, TEX, 64, TEX), { color: shade ? "#ebe7df" : "#3d4663", seed: 92, gap: 4, tint: 0.65 });
    ink(ctx, line(64, 0, 64, TEX), { color: "#4d536b", width: 2.4, seed: 93, alpha: 0.7 });
    ink(ctx, line(0, 18, TEX, 18), { color: "#e0b238", width: 2.4, seed: 94, alpha: 0.78 });
  } else if (t === "Y") {
    ink(ctx, line(0, 22, TEX, 22), { color: "#7d5510", width: 2.4, seed: 95, alpha: 0.7 });
    ink(ctx, line(0, 56, TEX, 56), { color: "#7d5510", width: 2.4, seed: 96, alpha: 0.7 });
    for (const x of [20, 52, 84, 116]) {
      const dia = poly(x, 26, x + 10, 39, x, 52, x - 10, 39);
      pencil(ctx, dia, { color: "#2d569e", seed: x, gap: 2.4, tint: 0.75 });
      ink(ctx, dia, { color: "#7d5510", width: 1.8, seed: x + 3, alpha: 0.75 });
    }
  } else if (t === "=") {
    for (const y of [20, 108]) ink(ctx, line(0, y, TEX, y), { color: "#5e3b1f", width: 2.6, seed: y, alpha: 0.68 });
    for (const x of [14, 70]) ink(ctx, poly(x, 32, x + 44, 32, x + 44, 96, x, 96), { color: "#5e3b1f", width: 2.2, seed: x, alpha: 0.62 });
  } else if (t === "+") {
    ink(ctx, line(0, 24, TEX, 24), { color: "#2959b5", width: 2.8, seed: 97, alpha: 0.78 });
    ink(ctx, line(0, 54, TEX, 54), { color: "#2959b5", width: 2.2, seed: 98, alpha: 0.7 });
    for (const x of [22, 64, 106]) pencil(ctx, poly(x, 28, x + 10, 39, x, 50, x - 10, 39), { color: "#2959b5", seed: x, gap: 2.4, tint: 0.7 });
  } else if (t === "~") {
    ink(ctx, line(0, 46, TEX, 46), { color: "#6e685e", width: 2.4, seed: 99, alpha: 0.6 });
    ink(ctx, line(shade ? 44 : 84, 46, shade ? 44 : 84, TEX), { color: "#6e685e", width: 2.2, seed: 100, alpha: 0.55 });
    for (const [x, y] of [[8, 30], [50, 24], [92, 34]] as const) pencil(ctx, p(`M${x} 0 L${x + 32} 0 Q${x + 26} ${y} ${x + 16} ${y - 4} Q${x + 8} ${y + 8} ${x} 0 Z`), { color: "#2b753b", seed: x, gap: 2.6, tint: 0.78 });
  } else if (t === "@") {
    for (const y of [32, 64, 96]) ink(ctx, line(0, y, TEX, y), { color: "#6f695e", width: 2.6, seed: y, alpha: 0.68 });
    ink(ctx, line(36, 0, 36, 32, 68, 32, 68, 64, 100, 64, 100, 96), { color: "#6f695e", width: 2.4, seed: 101, alpha: 0.7 });
  } else if (t !== "G" && WATER.has(t)) {
    for (const x of [28, 64, 98]) ink(ctx, line(x, 0, x + 2, TEX), { color: "#ffffff", width: 2.4, seed: x, alpha: 0.45 });
  } else if (t === "G") {
    for (const x of [30, 66, 100]) ink(ctx, p(`M${x} 0 Q${x + 10} 34 ${x - 2} 66 Q${x - 10} 98 ${x + 4} ${TEX}`), { color: "#1f5c42", width: 4, seed: x, alpha: 0.7 });
  } else if (t === "l") {
    for (const x of [34, 84]) ink(ctx, line(x, 0, x - 2, TEX), { color: "#ffd23e", width: 3, seed: x, alpha: 0.62 });
  } else if (t === "v") {
    for (const x of [38, 86]) ink(ctx, line(x, 0, x + 1, TEX), { color: "#d9ff6b", width: 2.8, seed: x, alpha: 0.6 });
  } else if (t === "%") {
    // Palha caída sobre tabuado escuro de estábulo.
    for (const y of [42, 86]) ink(ctx, line(0, y, TEX, y + 1), { color: "#6d4a2f", width: 2.4, seed: y, alpha: 0.6 });
    for (const [x, h] of [[12, 34], [38, 28], [68, 36], [96, 26], [116, 32]] as const) {
      pencil(ctx, poly(x - 8, 0, x + 10, 0, x + 6, h, x - 4, h + 6), { color: "#f0d27a", seed: x, gap: 2.6, tint: 0.85 });
      ink(ctx, line(x, 0, x - 2, h + 8), { color: "#8f6720", width: 2, seed: x + 1, alpha: 0.72 });
    }
  } else if (t === ":") {
    // Fachada enxaimel clássica: reboco claro com vigas verticais, travessas e X de carvalho.
    for (const x of [10, 118]) pencil(ctx, poly(x - 8, 0, x + 8, 0, x + 8, TEX, x - 8, TEX), { color: "#5a3a24", seed: x, gap: 3, tint: 0.82 });
    for (const y of [12, 114]) pencil(ctx, poly(0, y - 8, TEX, y - 8, TEX, y + 8, 0, y + 8), { color: "#5a3a24", seed: y, gap: 3, tint: 0.82 });
    ink(ctx, line(14, 16, 114, 110), { color: "#5a3a24", width: 10, seed: 201, alpha: 0.88 });
    ink(ctx, line(114, 16, 14, 110), { color: "#5a3a24", width: 10, seed: 202, alpha: 0.88 });
    ink(ctx, line(14, 16, 114, 110), { color: "#3a2416", width: 2.2, seed: 203, alpha: 0.8 });
    ink(ctx, line(114, 16, 14, 110), { color: "#3a2416", width: 2.2, seed: 204, alpha: 0.8 });
    ink(ctx, line(0, 64, TEX, 64), { color: "#3a2416", width: 3, seed: 205, alpha: 0.72 });
  } else if (t === "/") {
    // Beiral de telhas de barro terracota sobre faixa de reboco.
    pencil(ctx, poly(0, 0, TEX, 0, TEX, 42, 0, 42), { color: "#b84b30", seed: 210, gap: 3, tint: 0.85 });
    for (const x of [16, 48, 80, 112]) ink(ctx, p(`M${x - 16} 34 Q${x} 50 ${x + 16} 34`), { color: "#6e281a", width: 2.8, seed: x, alpha: 0.86 });
    pencil(ctx, poly(0, 46, TEX, 46, TEX, TEX, 0, TEX), { color: "#e6dcc8", seed: 211, gap: 4, tint: 0.62 });
    for (const x of [24, 104]) ink(ctx, poly(x - 6, 46, x + 6, 46, x + 5, 72, x - 5, 72), { color: "#5a3a24", width: 2.4, seed: x, alpha: 0.78 });
  } else if (t === "_") {
    // Fiadas baixas de lajota de barro terracota.
    for (const y of [32, 64, 96]) ink(ctx, line(0, y, TEX, y + 0.5), { color: "#7d3e24", width: 2.6, seed: y, alpha: 0.65 });
    for (const [row, y] of [0, 32, 64, 96].entries()) {
      const x = ((row * 47 + shade * 31) % 92) + 18;
      ink(ctx, line(x, y, x, y + 32), { color: "#7d3e24", width: 2.2, seed: row + 220, alpha: 0.58 });
    }
  } else if (t === "[") {
    // Colunas verticais de basalto escuro.
    for (const x of [26, 62, 98]) {
      ink(ctx, line(x, 0, x + (shade ? -2 : 2), TEX), { color: "#252836", width: 3, seed: x, alpha: 0.78 });
      ink(ctx, line(x + 4, 8, x + 4, TEX - 8), { color: "#787f96", width: 1.6, seed: x + 1, alpha: 0.36 });
    }
    ink(ctx, line(0, 62, TEX, 56), { color: "#252836", width: 2.2, seed: 230, alpha: 0.62 });
  } else if (t === "]") {
    // Lascas brilhantes de obsidiana com reflexos violeta e branco.
    pencil(ctx, poly(0, 0, 56, 22, 34, TEX, 0, TEX), { color: "#4e4382", seed: 240, gap: 3, tint: 0.55 });
    pencil(ctx, poly(56, 22, TEX, 0, TEX, 86, 84, TEX), { color: "#191529", seed: 241, gap: 3, tint: 0.8 });
    ink(ctx, line(0, 0, 56, 22, 34, TEX), { color: "#b8b0e8", width: 2.2, seed: 242, alpha: 0.72 });
    ink(ctx, line(56, 22, 84, TEX), { color: "#0e0b1a", width: 2.8, seed: 243, alpha: 0.88 });
    ink(ctx, line(22, 46, 36, 26), { color: "#f0edff", width: 2.6, seed: 244, alpha: 0.8 });
  } else if (t === "&") {
    // Viga metálica rebitada da passarela da forja.
    pencil(ctx, poly(0, 12, TEX, 12, TEX, 32, 0, 32), { color: "#767c8f", seed: 250, gap: 2.8, tint: 0.78 });
    ink(ctx, line(0, 12, TEX, 12), { color: "#1f222e", width: 3, seed: 251, alpha: 0.9 });
    ink(ctx, line(0, 32, TEX, 32), { color: "#1f222e", width: 3, seed: 252, alpha: 0.9 });
    ink(ctx, line(0, 96, TEX, 96), { color: "#1f222e", width: 3, seed: 253, alpha: 0.85 });
    for (const x of [16, 48, 80, 112]) {
      pencil(ctx, ellipse(x, 22, 3.6), { color: "#2c3040", seed: x, gap: 2, tint: 0.92 });
      ink(ctx, line(x, 32, x, 96), { color: "#2c3040", width: 3.4, seed: x + 2, alpha: 0.78 });
    }
  } else if (t === "!") {
    // Fissuras incandescentes de brasa viva na lateral.
    for (const x of [30, 74, 108]) ink(ctx, p(`M${x} 0 Q${x - 8} 48 ${x + 6} 88 L${x - 4} ${TEX}`), { color: "#ff9d2e", width: 4, seed: x, alpha: 0.75 });
  } else if (t === "(" || t === ")") {
    // Blocos talhados de arenito e, no muro, faixa solar esculpida.
    if (t === ")") {
      pencil(ctx, poly(0, 14, TEX, 14, TEX, 32, 0, 32), { color: "#e8bd3c", seed: 260, gap: 3, tint: 0.72 });
      ink(ctx, line(0, 14, TEX, 14), { color: "#8a5d28", width: 2.4, seed: 261, alpha: 0.78 });
      ink(ctx, line(0, 32, TEX, 32), { color: "#8a5d28", width: 2.4, seed: 262, alpha: 0.78 });
      for (const x of [24, 64, 104]) ink(ctx, poly(x, 16, x + 8, 23, x, 30, x - 8, 23), { color: "#2b529c", width: 2, seed: x, alpha: 0.8 });
    }
    for (const y of [66, 100]) ink(ctx, line(0, y, TEX, y), { color: "#8a5d28", width: 2.4, seed: y, alpha: 0.62 });
    ink(ctx, line(shade ? 44 : 84, 32, shade ? 44 : 84, 66), { color: "#8a5d28", width: 2.2, seed: 263, alpha: 0.58 });
    ink(ctx, line(shade ? 92 : 34, 66, shade ? 92 : 34, 100), { color: "#8a5d28", width: 2.2, seed: 264, alpha: 0.58 });
  } else if (t === ";") {
    // Alvenaria pesada e fria de catacumba.
    for (const y of [34, 72, 106]) ink(ctx, line(0, y, TEX, y + 1), { color: "#2d3042", width: 2.8, seed: y, alpha: 0.7 });
    ink(ctx, line(shade ? 38 : 78, 0, shade ? 38 : 78, 34), { color: "#2d3042", width: 2.4, seed: 270, alpha: 0.62 });
    ink(ctx, line(shade ? 86 : 44, 34, shade ? 86 : 44, 72), { color: "#2d3042", width: 2.4, seed: 271, alpha: 0.62 });
  } else if (t === "-") {
    // Camadas escuras de areia úmida.
    for (const y of [28, 62, 98]) ink(ctx, p(`M0 ${y} Q48 ${y + 8} ${TEX} ${y - 4}`), { color: "#7a5720", width: 2.6, seed: y, alpha: 0.65 });
  } else if (t === "|") {
    // Troncos em pé, com a ponta talhada e duas cintas de corda.
    for (const x of [16, 48, 80, 112]) {
      pencil(ctx, poly(x - 14, 26, x, 2, x + 14, 26, x + 14, TEX, x - 14, TEX), { color: x % 32 ? "#b98449" : "#a5723b", seed: x, gap: 3.2, tint: 0.7, angle: 1.5 });
      ink(ctx, line(x - 15, TEX, x - 15, 26, x, 2, x + 15, 26, x + 15, TEX), { color: "#4a2f16", width: 3, seed: x, alpha: 0.88 });
      ink(ctx, line(x + 3, 44, x + 2, 104), { color: "#6e4a25", width: 1.8, seed: x + 1, alpha: 0.6 });
    }
    for (const y of [46, 98]) ink(ctx, line(0, y, TEX, y + 2), { color: "#d9c48d", width: 6, seed: y, alpha: 0.92 });
  } else if (t === "}") {
    // Falésia: camadas tortas, fenda de cima a baixo e mato agarrado.
    for (const y of [26, 54, 88]) ink(ctx, p(`M0 ${y} L38 ${y + 7} L74 ${y - 5} L${TEX} ${y + 4}`), { color: "#3a424a", width: 2.8, seed: y, alpha: 0.66 });
    ink(ctx, line(shade ? 36 : 82, 0, shade ? 46 : 70, 42, shade ? 30 : 86, 84, shade ? 42 : 76, TEX), { color: "#2c333a", width: 3.4, seed: 281, alpha: 0.75 });
    pencil(ctx, ellipse(shade ? 96 : 26, 30, 13, 7), { color: "#6f9150", seed: 282, gap: 2.4, tint: 0.75 });
  } else if (t === "ú") {
    for (const y of [32, 66, 98]) ink(ctx, line(0, y, TEX, y + 1), { color: "#474c42", width: 2.8, seed: y, alpha: 0.68 });
    for (const [x, y] of shade ? [[44, 0], [92, 32], [30, 66], [80, 98]] : [[80, 0], [34, 32], [96, 66], [50, 98]]) ink(ctx, line(x!, y!, x!, y! + 32), { color: "#474c42", width: 2.4, seed: x!, alpha: 0.62 });
    for (const [x, y] of [[14, 10], [22, 26], [16, 44], [26, 60], [104, 14], [112, 34]] as const) pencil(ctx, ellipse(x, y, 9, 7), { color: "#4d8a45", seed: x + y, gap: 2.4, tint: 0.85 });
  } else if (t === "ê") {
    for (const y of [36, 84]) {
      ink(ctx, line(0, y, TEX, y + 2), { color: "#8b6536", width: 7, seed: y, alpha: 0.9 });
      ink(ctx, line(0, y + 5, TEX, y + 7), { color: "#54391a", width: 2, seed: y + 1, alpha: 0.75 });
    }
    for (const x of [24, 68, 110]) ink(ctx, line(x, 8, x + 1, 112), { color: "#7d5a30", width: 7, seed: x, alpha: 0.88 });
  } else if (t === "$") {
    for (const [x, y, q] of [[20, 26, 15], [62, 18, 12], [102, 34, 16], [38, 68, 17], [86, 78, 15], [18, 108, 13], [62, 112, 14], [110, 112, 12]] as const) ink(ctx, poly(x - q, y, x - 3, y - q * 0.7, x + q, y - 2, x + q * 0.5, y + q * 0.7), { color: "#4e4a44", width: 2.3, seed: x + y, alpha: 0.72 });
  } else if (t === "<") {
    ink(ctx, line(0, 16, TEX, 16), { color: "#664421", width: 3, seed: 285, alpha: 0.85 });
    for (const x of [16, 112]) ink(ctx, line(x, 16, x, TEX), { color: "#7d5730", width: 8, seed: x, alpha: 0.9 });
    ink(ctx, line(16, 22, 112, 122), { color: "#7d5730", width: 5, seed: 286, alpha: 0.85 });
  } else if (t === "'") {
    for (const y of [42, 86]) ink(ctx, line(0, y, TEX, y), { color: "#20253d", width: 2.8, seed: y, alpha: 0.72 });
    ink(ctx, line(30, 0, 44, 30, 36, 54, 56, 96), { color: "#8fdcff", width: 2.8, seed: 287, alpha: 0.75 });
  } else if (t === "{" || t === "," || t === "á" || t === ">" || t === "é") {
    for (const y of [32, 74, 108]) ink(ctx, p(`M0 ${y} Q48 ${y + 8} ${TEX} ${y - 4}`), { color: t === "{" ? "#7d693e" : t === ">" || t === "é" ? "#43301b" : "#2f3526", width: 2.6, seed: y, alpha: 0.62 });
  } else if (t === "õ") {
    for (const x of [26, 64, 102]) ink(ctx, p(`M${x} ${TEX} Q${x + 8} 88 ${x - 2} 52`), { color: x === 64 ? "#8ff0e2" : "#e58a73", width: 5, seed: x, alpha: 0.82 });
  } else if (t === "ã") {
    ink(ctx, line(0, 20, TEX, 20), { color: "#9c8757", width: 2.4, seed: 288, alpha: 0.75 });
    for (const x of [30, 78]) ink(ctx, p(`M${x} 20 Q${x + 8} 70 ${x} ${TEX}`), { color: "#9c8757", width: 2.2, seed: x, alpha: 0.6 });
  } else if (t === "ç") {
    ink(ctx, line(0, 40, TEX, 41), { color: "#5e6468", width: 2.6, seed: 289, alpha: 0.6 });
  }
  if (t === "à") {
    // Almofadas entalhadas com ramagens; olhando bem, uma das folhas tem dentes.
    for (const y of [10, 22, 112]) ink(ctx, line(0, y, TEX, y), { color: "#3a1f16", width: 2.8, seed: y, alpha: 0.82 });
    ink(ctx, line(0, 16, TEX, 16), { color: "#d39a6b", width: 2, seed: 281, alpha: 0.75 });
    for (const x of [6, 68]) {
      pencil(ctx, poly(x, 30, x + 54, 30, x + 54, 104, x, 104), { color: "#a7684a", seed: x + 2, gap: 3.6, tint: 0.6 });
      ink(ctx, poly(x, 30, x + 54, 30, x + 54, 104, x, 104), { color: "#3a1f16", width: 2.4, seed: x + 3, alpha: 0.8 });
      ink(ctx, p(`M${x + 27} 98 C${x + 8} 84 ${x + 46} 70 ${x + 27} 56 C${x + 14} 48 ${x + 20} 38 ${x + 30} 38`), { color: "#3a1f16", width: 2.2, seed: x + 4, alpha: 0.72 });
      for (const [dx, dy] of [[14, 84], [40, 72], [14, 58], [38, 48]] as const) ink(ctx, ellipse(x + dx, dy, 6, 3.6), { color: "#3a1f16", width: 1.8, seed: x + dx, alpha: 0.66 });
    }
    const at = shade ? 88 : 26;
    for (const d of [-4, 4]) ink(ctx, ellipse(at + 8 + d, 88, 1.8), { color: "#1e0f0a", width: 2, seed: at + d, alpha: 0.85 });
  } else if (t === "ì") {
    // Parede de terra entre dois esteios, com a travessa no alto.
    for (const [x, y] of [[34, 52], [72, 40], [88, 84], [46, 96], [64, 70]] as const) ink(ctx, ellipse(x, y, 7, 4.6), { color: "#3f2d1a", width: 2, seed: x, alpha: 0.6 });
    const timber = (l: Line, seed: number) => {
      pencil(ctx, l, { color: "#a67c4c", seed, gap: 3, tint: 0.86 });
      ink(ctx, l, { color: "#35230f", width: 2.6, seed: seed + 1, alpha: 0.85 });
    };
    timber(poly(4, 20, 20, 20, 20, TEX, 4, TEX), 291);
    timber(poly(108, 20, 124, 20, 124, TEX, 108, TEX), 293);
    timber(poly(0, 4, TEX, 4, TEX, 22, 0, 22), 295);
    for (const x of [12, 116]) pencil(ctx, ellipse(x, 13, 3), { color: "#35230f", seed: x, gap: 2, tint: 1 });
  } else if (t === "í") {
    for (const y of [38, 82]) ink(ctx, p(`M0 ${y} Q40 ${y + 7} 78 ${y - 2} Q104 ${y - 6} ${TEX} ${y + 3}`), { color: "#5a4023", width: 2.4, seed: y, alpha: 0.6 });
  } else if (t === "è") {
    for (const y of [42, 86]) ink(ctx, line(0, y, TEX, y + 1), { color: "#43362d", width: 2.6, seed: y, alpha: 0.6 });
  } else if (t === "ô") {
    for (const y of [30, 70, 104]) ink(ctx, p(`M0 ${y} Q34 ${y - 12} 66 ${y} Q98 ${y + 12} ${TEX} ${y - 2}`), { color: "#ffffff", width: 4, seed: y, alpha: 0.85 });
  }
  if (t === "L") for (const [x, y] of [[4, 34], [46, 26], [88, 40]] as const) pencil(ctx, p(`M${x} 0 L${x + 38} 0 Q${x + 34} ${y - 6} ${x + 24} ${y - 4} Q${x + 18} ${y + 16} ${x + 10} ${y} Q${x + 2} ${y - 8} ${x} 0 Z`), { color: "#5e9444", seed: x, gap: 2.8, tint: 0.7 });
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
    case "D": {
      // Ondulação longa e lenta de mar aberto, com um brilho solitário.
      const shift = Math.sin(phase) * 8;
      const swell = Math.cos(phase) * 4;
      pen(p(`M${8 + shift} ${40 + swell} Q${36 + shift} ${26 + swell} ${64 + shift} ${38 + swell} Q${90 + shift} ${48 + swell} ${112 + shift} ${34 + swell}`), 3, "#7fb2ec", 0.85, 1);
      pen(p(`M${20 - shift} ${92 - swell} Q${46 - shift} ${80 - swell} ${70 - shift} ${90 - swell} Q${88 - shift} ${97 - swell} ${106 - shift} ${88 - swell}`), 2.6, "#5b93da", 0.85, 2);
      if (f % 3 === 0) pen(line(f ? 84 : 34, 62, f ? 96 : 46, 62), 2.4, "#ffffff", 0.85, 3);
      return;
    }
    case "U": {
      // A onda vem, quebra e se desfaz em bolhas.
      const y = 24 + f * 15;
      const thick = 7 - f * 0.8;
      const crest = p(`M6 ${y + 4} Q22 ${y - 9} 40 ${y + 2} Q58 ${y + 10} 74 ${y - 1} Q94 ${y - 11} 122 ${y + 3}`);
      pen(crest, thick + 3, "#6fbcd6", 0.6, 1);
      pen(crest, thick, "#ffffff", 0.95, 2);
      for (let i = 0; i < 5; i++) pencil(ctx, ellipse(16 + i * 24, Math.max(8, y - 13 - ((i * 7 + f * 3) % 11)), 3 + (i % 2)), { color: "#ffffff", seed: hash("espuma", f, i), gap: 2, tint: 0.95 });
      return;
    }
    case "W": {
      // Três braços de espuma girando para dentro. Um terço de volta por ciclo já fecha o laço.
      for (let arm = 0; arm < 3; arm++) {
        const a0 = phase / 3 + (arm * Math.PI * 2) / 3;
        const swirl = Array.from({ length: 18 }, (_, i) => {
          const [a, q] = [a0 + i * 0.17, 52 - i * 2.5];
          return [64 + Math.cos(a) * q, 64 + Math.sin(a) * q * 0.88] as const;
        });
        pen(swirl, 4, "#ffffff", 0.9, arm + 1);
        pen(swirl.slice(3).map(([x, y]) => [64 + (x - 64) * 0.78, 64 + (y - 64) * 0.78] as const), 2.2, "#9be2ff", 0.8, arm + 10);
      }
      return;
    }
    case "G":
      // Fitas de alga pendendo para o lado da corrente.
      for (const [i, [x, y]] of ([[34, 54], [92, 60], [58, 108]] as const).entries())
        for (const [k, d] of [-10, 0, 10].entries()) {
          const lean = Math.sin(phase + i * 0.9 + k * 0.5) * 8;
          const tall = 30 + ((i + k) % 3) * 5;
          pen(p(`M${x + d} ${y} Q${x + d - lean * 0.7} ${y - tall * 0.5} ${x + d + lean} ${y - tall}`), k === 1 ? 5.4 : 4.2, k === 1 ? "#1f6b3c" : "#5fae4a", 0.92, i * 3 + k);
        }
      return;
    case "X": {
      const [x, y] = ([[30, 30], [92, 40], [58, 66], [100, 92], [32, 94], [70, 24]] as const)[f]!;
      pen(line(x - 10, y, x + 10, y), 2.8, "#ffffff", 0.95, 1);
      pen(line(x, y - 10, x, y + 10), 2.8, "#ffffff", 0.95, 2);
      pen(line(x - 4, y - 4, x + 4, y + 4), 1.8, "#fff4b0", 0.95, 3);
      return;
    }
    case "Y": {
      // Brilhos discretos passando pelas pontas douradas do mosaico.
      const spots = [[64, 28], [94, 48], [90, 88], [64, 100], [36, 86], [38, 42]] as const;
      const [sx, sy] = spots[f]!;
      pen(line(sx - 8, sy, sx + 8, sy), 2.4, "#ffffff", 0.92, 1);
      pen(line(sx, sy - 8, sx, sy + 8), 2.4, "#ffffff", 0.92, 2);
      pen(line(sx - 4, sy - 4, sx + 4, sy + 4), 1.6, "#fff1a8", 0.88, 3);
      return;
    }
    case "J": {
      // Reflexo de sol correndo pelos vidros coloridos do vitral.
      const sx = 20 + f * 17;
      pen(line(sx, 48, sx + 12, 80), 3.4, "#ffffff", 0.85, 1);
      pen(line(sx + 6, 48, sx + 14, 70), 2, "#fff1a8", 0.78, 2);
      return;
    }
    case "*": {
      // Ondinhas calmas e brilho solar no espelho d'água.
      const shift = Math.sin(phase) * 7;
      pen(p(`M${20 + shift} 36 Q${38 + shift} 29 ${56 + shift} 36 Q${74 + shift} 42 ${92 + shift} 35`), 2.2, "#ffffff", 0.85, 1);
      pen(p(`M${38 - shift} 92 Q${56 - shift} 85 ${74 - shift} 92 Q${92 - shift} 98 ${108 - shift} 91`), 2.2, "#e8fbff", 0.82, 2);
      const r = 6 + (f / ANIM_FRAMES) * 16;
      pen(ellipse(64, 64, r, r * 0.65), 1.8, "#ffffff", 0.82 - f * 0.11, 3);
      return;
    }
    case "&": {
      // Calor laranja-dourado pulsando sob a grade e duas faíscas subindo.
      const glow = 0.25 + (Math.sin(phase) * 0.5 + 0.5) * 0.35;
      ctx.save();
      ctx.globalAlpha = glow;
      pencil(ctx, ellipse(44, 34, 15, 9), { color: "#ff9a2e", seed: hash("gg1", f), gap: 2.8, tint: 0.9 });
      pencil(ctx, ellipse(84, 62, 16, 9), { color: "#ffd23e", seed: hash("gg2", f), gap: 2.8, tint: 0.9 });
      pencil(ctx, ellipse(44, 90, 14, 8), { color: "#ff9a2e", seed: hash("gg3", f), gap: 2.8, tint: 0.9 });
      ctx.restore();
      const ey1 = 84 - ((f * 11) % 60);
      const ey2 = 96 - (((f + 3) * 11) % 62);
      pencil(ctx, ellipse(46 + Math.sin(phase) * 4, ey1, 2.8), { color: "#ffe14a", seed: hash("ge1", f), gap: 2, tint: 1 });
      pencil(ctx, ellipse(86 - Math.sin(phase) * 4, ey2, 2.5), { color: "#fff1a8", seed: hash("ge2", f), gap: 2, tint: 1 });
      return;
    }
    case "!": {
      // Veios incandescentes pulsando entre os carvões e faíscas subindo.
      const pulse = 0.5 + (Math.sin(phase) * 0.5 + 0.5) * 0.48;
      ctx.save();
      ctx.globalAlpha = pulse;
      pen(p("M14 48 Q46 38 78 52 Q98 58 116 48"), 4.2, "#ffe14a", 0.92, 1);
      pen(p("M20 84 Q56 96 92 80 Q106 74 118 82"), 3.8, "#ffaa2b", 0.9, 2);
      ctx.restore();
      for (let i = 0; i < 3; i++) {
        const sx = 28 + i * 34 + Math.sin(phase + i * 2) * 8;
        const sy = 96 - ((f * 13 + i * 20) % 76);
        pencil(ctx, ellipse(sx, sy, 3), { color: "#fff1a8", seed: hash("bs", f, i), gap: 2, tint: 1 });
      }
      return;
    }
    case "-": {
      // Redemoinho lento puxando areia para dentro.
      const a0 = phase;
      pen(ellipse(64, 64, 38, 28, a0, a0 + 2.1), 2.4, "#8a6224", 0.78, 1);
      pen(ellipse(64, 64, 24, 17, a0 + Math.PI, a0 + Math.PI + 2.2), 2.2, "#6e4e1c", 0.82, 2);
      for (let i = 0; i < 3; i++) {
        const a = a0 + (i * Math.PI * 2) / 3;
        const rad = 18 + (i % 2) * 14;
        pencil(ctx, ellipse(64 + Math.cos(a) * rad, 64 + Math.sin(a) * rad * 0.72, 2.8), { color: "#f5dc9e", seed: hash("qs", f, i), gap: 2, tint: 0.9 });
      }
      return;
    }
    case "ó": {
      // Quase não se mexe: um risco que escorrega e uma bolha que sobe e estoura.
      const shift = Math.sin(phase) * 6;
      pen(p(`M${18 + shift} 44 Q${36 + shift} 37 ${54 + shift} 44 Q${72 + shift} 50 ${88 + shift} 43`), 2.4, "#c3d2b4", 0.72, 1);
      pen(p(`M${48 - shift} 92 Q${64 - shift} 86 ${80 - shift} 92 Q${94 - shift} 97 ${106 - shift} 91`), 2.2, "#2f463a", 0.7, 2);
      if (f < 4) pen(ellipse(86, 66, 3 + f * 2, 2.4 + f * 1.4), 1.8, "#dfe8cf", 0.9 - f * 0.17, 3);
      return;
    }
    case "ô": {
      // Dois fiapos que correm para lados contrários.
      const dx = Math.sin(phase) * 14;
      const dy = Math.cos(phase) * 3;
      pencil(ctx, ellipse(58 + dx, 46 + dy, 30, 11), { color: "#ffffff", seed: hash("mv", f), gap: 3, angle: 0.05, tint: 0.85 });
      pen(p(`M${14 + dx} ${52 + dy} Q${40 + dx} ${38 + dy} ${66 + dx} ${50 + dy} Q${92 + dx} ${60 + dy} ${110 + dx} ${46 + dy}`), 2.6, "#93a0b8", 0.62, 1);
      pen(p(`M${20 - dx} ${94 - dy} Q${48 - dx} ${82 - dy} ${78 - dx} ${94 - dy} Q${96 - dx} ${100 - dy} ${112 - dx} ${92 - dy}`), 3, "#ffffff", 0.9, 2);
      return;
    }
    case "'": {
      // Faísca que salta de uma fresta a outra; em dois quadros, só o brilho que sobra.
      if (f % 3 === 2) return pen(ellipse(64, 62, 9, 6), 2.4, "#4fb8ff", 0.4, 1);
      const [x0, y0, x1, y1] = ([[16, 24, 108, 96], [110, 18, 22, 104], [20, 66, 112, 52], [66, 14, 58, 114]] as const)[f % 4]!;
      const bolt = (j: number) => line(x0, y0, x0 + (x1 - x0) * 0.3 + j, y0 + (y1 - y0) * 0.3 - j, x0 + (x1 - x0) * 0.55 - j, y0 + (y1 - y0) * 0.55 + j, x1, y1);
      pen(bolt(9), 6, "#4fb8ff", 0.5, 1);
      pen(bolt(9), 2.6, "#f2fbff", 0.98, 2);
      return;
    }
    case "õ": {
      // O sinal no meio do recife pulsa devagar.
      const glow = 0.5 + Math.sin(phase) * 0.4;
      pen(ellipse(64, 64, 26 + Math.sin(phase) * 4), 2.8, "#8ff0e2", glow, 1);
      pen(line(64, 46, 64, 82), 3.2, "#d6fff8", glow, 2);
      pen(line(64, 54, 78, 46), 3, "#d6fff8", glow, 3);
      pen(line(64, 70, 50, 78), 3, "#d6fff8", glow, 4);
      return;
    }
    case "ç": {
      // Pingo: um anel abre e some.
      const [x, y] = f < 3 ? [50, 68] : [80, 58];
      const q = 4 + (f % 3) * 6;
      pen(ellipse(x, y, q, q * 0.6), 2, "#ffffff", 0.9 - (f % 3) * 0.22, 1);
      return;
    }
    case "â": {
      // O mar respira: a coluna sobe, espalha e cai.
      const up = Math.max(0, Math.sin(phase));
      pen(ellipse(64, 66, 20 + up * 22, 16 + up * 18), 3, "#dff4ff", 0.85, 1);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + phase * 0.3;
        const q = 12 + up * 32;
        pencil(ctx, ellipse(64 + Math.cos(a) * q, 64 + Math.sin(a) * q * 0.85, 3 + up * 3), { color: "#ffffff", seed: hash("sopro", f, i), gap: 2, tint: 0.95 });
      }
      return;
    }
    case "á": {
      // Fiapos verdes que sobem tortos.
      for (const [i, x] of [36, 66, 94].entries()) {
        const y = 96 - ((f + i * 2) % ANIM_FRAMES) * 11;
        pen(p(`M${x} ${y} C${x - 10} ${y - 9} ${x + 11} ${y - 16} ${x} ${y - 27}`), 3.4, "#dbe98a", 0.72, i + 1);
      }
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

/** O chão dentro de uma área que fica: riscos espaçados de lápis de cor, e o terreno continua legível embaixo. */
export const zoneTexture = (kind: EffectKind): HTMLCanvasElement =>
  memo(`zone${kind}`, (ctx) => {
    const { color, dark } = EFFECT_STYLE[kind];
    // Riscos na diagonal do quadrado: a ponta de um encontra a do vizinho.
    const fan = (tint: string, at: number, width: number, alpha: number, seed: number) => {
      for (let i = -1; i < 4; i++) ink(ctx, line(i * 42 + at, TEX + 4, i * 42 + at + TEX + 4, -4), { color: tint, width, seed: seed + i, alpha, amp: 1.4 });
    };
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, TEX, TEX);
    ctx.globalAlpha = 1;
    fan(color, 0, 7, 0.5, hash("zona", kind));
    fan(dark, 21, 2.6, 0.3, hash("zona", kind, 2));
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
