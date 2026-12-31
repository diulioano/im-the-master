/** O corpo de gente, por raça do SRD: serve para NPC e para monstro que é gente. */
import type { CharacterSummary } from "../../shared/character";
import { ellipse as el, line, poly } from "./ink";
import { HAIRS, K, dot, eyes, f, move, p, s, type Shape, type Sprite } from "./shapes";

export type Pose = { head: number; top: number; hem: number; half: number; foot: number; k: number };
export const POSES: Record<CharacterSummary["race"], Pose> = {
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

type FolkGeom = { hy: number; top: number; hem: number; half: number; foot: number; R: number; lx: number; ly: number; rx: number; ry: number };
type FolkLayers = { back?: Shape[]; body?: Shape[]; front?: Shape[]; hat?: Shape[] };
export type FolkOpts = {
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
export function folk(race: CharacterSummary["race"], o: FolkOpts): Sprite {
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
