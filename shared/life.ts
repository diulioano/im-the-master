/**
 * Vida, queda e morte. Só a conta, sem saber de quem é.
 * SRD 5.1: a 0 PV o personagem rola um d20 por turno. 10 ou mais é sucesso, três
 * sucessos estabilizam, três falhas matam. 1 natural vale duas falhas; 20 natural
 * levanta com 1 PV. Dano no chão é uma falha (duas se crítico), e o que passar de
 * zero por um PV máximo inteiro mata na hora.
 */

export type Death = { ok: number; fail: number };
/** `death` só existe para personagem a 0 PV. Monstro a zero só cai. */
export type Vitals = { hp: number; temp: number; death: Death | null };

export const deathState = (d: Death): "caido" | "estavel" | "morto" => (d.fail >= 3 ? "morto" : d.ok >= 3 ? "estavel" : "caido");
export const dying = (v: Vitals): boolean => v.death !== null && deathState(v.death) === "caido";

/** Dano come primeiro os PV temporários. Qualquer cura zera a contagem. */
export function change(v: Vitals, max: number, delta: number, mortal: boolean, crit = false): Vitals {
  if (delta >= 0) {
    const hp = Math.min(max, v.hp + delta);
    return { hp, temp: v.temp, death: hp > 0 ? null : v.death };
  }
  const absorbed = Math.min(v.temp, -delta);
  const through = -delta - absorbed;
  const hp = Math.max(0, v.hp - through);
  const next = { hp, temp: v.temp - absorbed, death: v.death };
  if (!mortal || hp > 0) return next;
  if (v.hp > 0) return { ...next, death: { ok: 0, fail: through - v.hp >= max ? 3 : 0 } };
  const was = v.death ?? { ok: 0, fail: 0 };
  if (!through || was.fail >= 3) return { ...next, death: was };
  // Quem estava estável volta a correr perigo, com a contagem do zero.
  return { ...next, death: { ok: was.ok >= 3 ? 0 : was.ok, fail: through >= max ? 3 : Math.min(3, was.fail + (crit ? 2 : 1)) } };
}

export function deathSave(v: Vitals, d20: number): Vitals {
  if (!dying(v)) return v;
  if (d20 === 20) return { ...v, hp: 1, death: null };
  const { ok, fail } = v.death!;
  if (d20 >= 10) return { ...v, death: ok + 1 >= 3 ? { ok: 3, fail: 0 } : { ok: ok + 1, fail } };
  return { ...v, death: { ok, fail: Math.min(3, fail + (d20 === 1 ? 2 : 1)) } };
}

export const sameVitals = (a: Vitals, b: Vitals): boolean => a.hp === b.hp && a.temp === b.temp && a.death?.ok === b.death?.ok && a.death?.fail === b.death?.fail;

/* ---------- voltar atrás ---------- */

/** Uma mudança de vida que ainda dá para desfazer. */
export type Step = { before: Vitals; after: Vitals; /** Golpe ou cura. */ delta?: number; crit?: boolean; /** O d20 do teste contra a morte. */ save?: number; rest?: "curto" | "longo" };

/**
 * Tira um passo do meio e refaz os que vieram depois: dano que "sobrou" num
 * golpe já no zero passa a contar. Devolve null se a vida mudou por fora
 * (subiu de nível, mexeu nos PV temporários) e não dá para refazer a conta.
 */
export function replay<T extends Step>(undone: Step, later: readonly T[], now: Vitals, max: number, mortal: boolean): { now: Vitals; later: T[] } | null {
  const chain = [undone, ...later];
  if (!chain.every((s, i) => sameVitals(s.after, chain[i + 1]?.before ?? now))) return null;
  let v = undone.before;
  const fixed = later.map((s) => {
    const before = v;
    if (s.delta !== undefined) v = change(v, max, s.delta, mortal, s.crit);
    else if (s.save !== undefined) v = deathSave(v, s.save);
    else if (s.rest) v = s.rest === "longo" ? { hp: max, temp: 0, death: null } : v;
    else if (v.hp === 0) v = { ...v, death: s.after.death };
    return { ...s, before, after: v };
  });
  return { now: v, later: fixed };
}

/** Sem como refazer: devolve só o que aquele passo tirou ou pôs. */
export function shift(step: Step, now: Vitals, max: number, mortal: boolean): Vitals {
  const hp = Math.max(0, Math.min(max, now.hp + step.before.hp - step.after.hp));
  const temp = Math.max(0, now.temp + step.before.temp - step.after.temp);
  return { hp, temp, death: !mortal || hp > 0 ? null : (now.death ?? { ok: 0, fail: 0 }) };
}
