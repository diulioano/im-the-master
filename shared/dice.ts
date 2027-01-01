/** Rolagem de dados. A fonte de sorte vem de fora: no servidor é `crypto`, nos testes é fixa. */

export type Rng = (sides: number) => number;

/** Sorteio uniforme em 1..lados, sem viés de módulo. */
export const cryptoRng: Rng = (sides) => {
  const buf = new Uint32Array(1);
  const limit = Math.floor(0xffffffff / sides) * sides;
  for (;;) {
    crypto.getRandomValues(buf);
    if (buf[0]! < limit) return (buf[0]! % sides) + 1;
  }
};

export type Advantage = "normal" | "vantagem" | "desvantagem";
export type DieResult = { sides: number; value: number; kept: boolean; minus?: boolean };
export type RollResult = { formula: string; dice: DieResult[]; mod: number; total: number; crit?: "acerto" | "falha" };

export const DIE_SIDES = [4, 6, 8, 10, 12, 20, 100] as const;
const MAX_DICE = 40;

type Term = { sign: 1 | -1; count: number; sides: number } | { sign: 1 | -1; flat: number };

/** Lê "2d6+3", "d20 - 1", "1d8+1d6+2". Devolve null se não for uma fórmula válida. */
export function parseFormula(input: string): Term[] | null {
  const src = input.replace(/\s+/g, "").toLowerCase();
  if (!src || src.length > 40) return null;
  const terms: Term[] = [];
  const re = /([+-]?)(?:(\d{0,2})d(\d{1,3})|(\d{1,3}))/y;
  let at = 0;
  let dice = 0;
  while (at < src.length) {
    re.lastIndex = at;
    const m = re.exec(src);
    if (!m || (terms.length > 0 && !m[1])) return null;
    const sign = m[1] === "-" ? -1 : 1;
    if (m[3] !== undefined) {
      const count = m[2] ? Number(m[2]) : 1;
      const sides = Number(m[3]);
      if (count < 1 || !(DIE_SIDES as readonly number[]).includes(sides)) return null;
      dice += count;
      terms.push({ sign, count, sides });
    } else {
      terms.push({ sign, flat: Number(m[4]) });
    }
    at = re.lastIndex;
  }
  return dice <= MAX_DICE ? terms : null;
}

export function rollFormula(formula: string, rng: Rng, advantage: Advantage = "normal", doubleDice = false): RollResult | null {
  const terms = parseFormula(formula);
  if (!terms) return null;
  const dice: DieResult[] = [];
  let mod = 0;
  let total = 0;
  let crit: RollResult["crit"];
  for (const t of terms) {
    if ("flat" in t) {
      mod += t.sign * t.flat;
      total += t.sign * t.flat;
      continue;
    }
    // Vantagem só faz sentido num d20 sozinho.
    if (t.sides === 20 && t.count === 1 && advantage !== "normal") {
      const a = rng(20);
      const b = rng(20);
      const keepA = advantage === "vantagem" ? a >= b : a <= b;
      dice.push({ sides: 20, value: a, kept: keepA }, { sides: 20, value: b, kept: !keepA });
      const v = keepA ? a : b;
      total += t.sign * v;
      if (v === 20) crit = "acerto";
      if (v === 1) crit = "falha";
      continue;
    }
    for (let i = 0; i < t.count * (doubleDice ? 2 : 1); i++) {
      const value = rng(t.sides);
      dice.push({ sides: t.sides, value, kept: true, ...(t.sign < 0 ? { minus: true } : {}) });
      total += t.sign * value;
      if (t.sides === 20 && t.count === 1) {
        if (value === 20) crit = "acerto";
        if (value === 1) crit = "falha";
      }
    }
  }
  return { formula: formula.replace(/\s+/g, ""), dice, mod, total, ...(crit ? { crit } : {}) };
}

export const signed = (n: number): string => (n < 0 ? `−${Math.abs(n)}` : `+${n}`);
/** Dado escrito à mão numa arma ou poção. Vinte no máximo: o da arma e o extra, somados, ainda cabem numa rolagem. */
export const isDice = (f: string): boolean => f.length <= 12 && (parseFormula(f)?.reduce((n, t) => n + ("count" in t ? t.count : 0), 0) ?? 99) <= 20;
/** Soma dados e números soltos numa fórmula só: (["1d8", "1d6+1"], 3) → "1d8+1d6+4". `null` se alguma parte não for fórmula. */
export function addUp(parts: readonly string[], mod = 0): string | null {
  let dice = "";
  for (const p of parts) {
    const terms = parseFormula(p);
    if (!terms) return null;
    for (const t of terms) {
      if ("flat" in t) mod += t.sign * t.flat;
      else dice += `${t.sign < 0 ? "-" : dice ? "+" : ""}${t.count}d${t.sides}`;
    }
  }
  return dice ? withMod(dice, mod) : String(mod);
}
/** Junta fórmula e modificador: ("1d20", -1) → "1d20-1". */
export const withMod = (die: string, mod: number): string => (mod === 0 ? die : `${die}${mod > 0 ? "+" : "-"}${Math.abs(mod)}`);
