/** O que todas as partes da mesa compartilham. */
import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { Advantage } from "../../shared/dice";
import type { Command } from "../../shared/room";
import type { LogView, TokenView, View } from "../../shared/view";
import type { Tool } from "../board/board";
import type { TableClient } from "../net/table";

export type RollAsk = { formula: string; label: string; tokenId?: string | undefined; crit?: boolean };
export type TableCtx = {
  client: TableClient;
  view: View;
  log: LogView[];
  online: string[];
  /** Vê e mexe como mestre agora (falso enquanto espia como jogador). */
  gm: boolean;
  selection: TokenView[];
  select: (ids: string[]) => void;
  tool: Tool;
  setTool: (t: Tool) => void;
  /** Manda o comando; se a mesa recusar, avisa na tela. */
  run: (cmd: Command) => Promise<boolean>;
  say: (text: string) => void;
  advantage: Advantage;
  setAdvantage: (a: Advantage) => void;
  roll: (r: RollAsk) => void;
};

export const Ctx = createContext<TableCtx | null>(null);
export const useTable = (): TableCtx => useContext(Ctx)!;

/** "-7" e "7" são dano, "+5" é cura. */
export function parseDelta(text: string): number | null {
  const m = /^\s*([+\-−–])?\s*(\d{1,3})\s*$/.exec(text);
  if (!m || !Number(m[2])) return null;
  return m[1] === "+" ? Number(m[2]) : -Number(m[2]);
}

/**
 * Rascunho de um campo: o que a pessoa digita não é apagado quando chega uma
 * versão nova da ficha. Grava ao sair do campo ou depois de uma pausa.
 */
export function useDraft(value: string, save: (v: string) => Promise<boolean>) {
  const [draft, setDraft] = useState<string | null>(null);
  const latest = useRef({ draft, value, save });
  latest.current = { draft, value, save };
  const commit = async () => {
    const { draft: d, value: v, save: s } = latest.current;
    if (d === null) return;
    if (d !== v && !(await s(d))) return;
    if (latest.current.draft === d) setDraft(null);
  };
  useEffect(() => {
    if (draft === null) return;
    const t = setTimeout(() => void commit(), 1100);
    return () => clearTimeout(t);
  }, [draft]);
  // Fechar a aba da ficha no meio da frase não perde a frase.
  useEffect(() => () => void commit(), []);
  return { value: draft ?? value, onChange: (e: { target: { value: string } }) => setDraft(e.target.value), onBlur: () => void commit() };
}
