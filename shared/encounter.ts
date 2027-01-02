/**
 * Quão pesado é o encontro: a conta de 2014, com fácil, médio, difícil e mortal.
 * O XP por ND está no SRD 5.1. Os limites por nível e o peso do bando não estão: são os números
 * das Regras Básicas gratuitas de 2014. Ver docs/decisoes.md.
 */
import { monsterOf, type MonsterId } from "./srd";

export const XP: Record<string, number> = { "0": 10, "1/8": 25, "1/4": 50, "1/2": 100, "1": 200, "2": 450, "3": 700, "4": 1100, "5": 1800, "6": 2300, "7": 2900, "8": 3900, "9": 5000, "10": 5900, "11": 7200, "12": 8400, "13": 10000, "14": 11500, "15": 13000, "16": 15000, "17": 18000, "18": 20000, "19": 22000, "20": 25000, "21": 33000, "22": 41000, "23": 50000, "24": 62000, "25": 75000, "26": 90000, "27": 105000, "28": 120000, "29": 135000, "30": 155000 };

/** Por personagem, do nível 1 ao 20: a partir de quanto XP o encontro é fácil, médio, difícil e mortal. */
const LIMITS = [
  [25, 50, 75, 100],
  [50, 100, 150, 200],
  [75, 150, 225, 400],
  [125, 250, 375, 500],
  [250, 500, 750, 1100],
  [300, 600, 900, 1400],
  [350, 750, 1100, 1700],
  [450, 900, 1400, 2100],
  [550, 1100, 1600, 2400],
  [600, 1200, 1900, 2800],
  [800, 1600, 2400, 3600],
  [1000, 2000, 3000, 4500],
  [1100, 2200, 3400, 5100],
  [1250, 2500, 3800, 5700],
  [1400, 2800, 4300, 6400],
  [1600, 3200, 4800, 7200],
  [2000, 3900, 5900, 8800],
  [2100, 4200, 6300, 9500],
  [2400, 4900, 7300, 10900],
  [2800, 5700, 8500, 12700],
] as const;

/** Bicho sem ataque nenhum não vale XP: a rã e o cavalo-marinho. */
export const xpOf = (id: MonsterId): number => {
  const m = monsterOf(id);
  return m.cr === "0" && !m.attacks.length ? 0 : (XP[m.cr] ?? 0);
};

/** Muitos contra um pesam mais que a soma deles. A régua desce um degrau para grupo grande e sobe para dupla ou herói sozinho. */
const WEIGHTS = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5] as const;
export function weightOf(foes: number, party: number): number {
  const at = foes <= 1 ? 1 : foes === 2 ? 2 : foes <= 6 ? 3 : foes <= 10 ? 4 : foes <= 14 ? 5 : 6;
  return WEIGHTS[at + (party < 3 ? 1 : party >= 6 ? -1 : 0)]!;
}

export const TIERS = ["Trivial", "Fácil", "Médio", "Difícil", "Mortal"] as const;
export type Encounter = { foes: number; xp: number; /** Com o peso do bando. */ counts: number; /** 0 é trivial, 4 é mortal: a posição em `TIERS`. */ tier: number };

/** `null` quando falta um dos lados, ou quando ninguém ali vale XP. */
export function encounterOf(monsters: readonly MonsterId[], levels: readonly number[]): Encounter | null {
  const worth = monsters.map(xpOf).filter((n) => n > 0);
  if (!worth.length || !levels.length) return null;
  const xp = worth.reduce((a, b) => a + b, 0);
  const counts = Math.floor(xp * weightOf(worth.length, levels.length));
  const limit = (i: number) => levels.reduce((sum, l) => sum + LIMITS[Math.max(1, Math.min(20, l)) - 1]![i]!, 0);
  return { foes: worth.length, xp, counts, tier: [0, 1, 2, 3].filter((i) => counts >= limit(i)).length };
}
