/**
 * Concentração. A condição "concentrando" diz que a criatura segura uma magia; aqui fica
 * qual é, e os testes que o dano cobra dela. O site lembra e rola: encerrar é com a mesa.
 */
import type { Token } from "./room";
import type { ConditionId } from "./srd";

/** `id`: a linha do diário com o dano. Desfeito o dano, o teste sai junto. */
export type FocusDue = { id: string; dc: number };
/** `spell` vazio: o mestre marcou a condição à mão, sem dizer qual. */
export type Focus = { spell: string; due: FocusDue[] };

/** É um teste por golpe, mas ninguém deve a noite inteira. */
const DUE_KEPT = 6;
export const focusDc = (damage: number): number => Math.max(10, Math.floor(damage / 2));

export const focusOf = (t: Pick<Token, "conditions" | "focus">): Focus | null => (t.conditions.includes("concentrando") ? (t.focus ?? { spell: "", due: [] }) : null);

/** A peça segurando esta magia, ou nenhuma. A condição anda sempre junto. */
export function withFocus(t: Token, focus: Focus | null): Token {
  const { focus: _, ...rest } = t;
  if (!focus) return { ...rest, conditions: t.conditions.filter((c) => c !== "concentrando") };
  return { ...rest, conditions: t.conditions.includes("concentrando") ? t.conditions : [...t.conditions, "concentrando"], focus };
}

/** Levou dano segurando uma magia: fica devendo mais um teste. */
export function shaken(t: Token, line: string, damage: number): Token {
  const focus = focusOf(t);
  return focus ? withFocus(t, { ...focus, due: [...focus.due, { id: line, dc: focusDc(damage) }].slice(-DUE_KEPT) }) : t;
}
/** O dano foi desfeito: o teste que ele cobrava não existe mais. */
export function relieved(tokens: Record<string, Token>, line: string): Record<string, Token> {
  const t = Object.values(tokens).find((q) => q.focus?.due.some((d) => d.id === line));
  return t ? { ...tokens, [t.id]: { ...t, focus: { ...t.focus!, due: t.focus!.due.filter((d) => d.id !== line) } } } : tokens;
}

/** Quem não pode agir não segura magia nenhuma. */
const HELPLESS: readonly ConditionId[] = ["inconsciente", "incapacitado", "paralisado", "atordoado", "petrificado"];
/** Por que a concentração já acabou pela regra; `null` enquanto ela vale. */
export const focusLost = (t: { down: boolean; conditions: readonly ConditionId[] }): "caiu" | ConditionId | null => (!t.conditions.includes("concentrando") ? null : t.down ? "caiu" : (HELPLESS.find((c) => t.conditions.includes(c)) ?? null));
