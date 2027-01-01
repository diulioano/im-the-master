/** O que todas as partes da mesa compartilham. */
import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { Page } from "../../shared/book";
import type { Advantage } from "../../shared/dice";
import type { EffectForm, EffectKind } from "../../shared/effects";
import type { Rest } from "../../shared/rest";
import type { Command } from "../../shared/room";
import type { Ability, Area, Strike } from "../../shared/srd";
import type { LogView, StickerId, TokenView, View } from "../../shared/view";
import type { Stay } from "../../shared/zones";
import type { Tool } from "../board/board";
import type { Part, Used } from "./Economy";
import type { TableClient } from "../net/table";

export type RollAsk = { formula: string; label: string; tokenId?: string | undefined; crit?: boolean };
export type AttackPart = "golpe" | "dano" | "cura" | "efeito";
/** Um ataque, magia ou habilidade pronto para disparar. Sem `reach` nem `range`, o site não sabe o alcance e não opina. */
export type AttackAsk = {
  tokenId?: string;
  name: string;
  strike: Strike;
  hit?: number;
  damage: string;
  crit?: boolean;
  reach?: number;
  range?: readonly [number, number];
  area?: Area;
  save?: { ability: Ability; dc: number };
  /** Tema desenhado e som da magia ou habilidade. */
  kind?: EffectKind;
  /** Como o efeito cruza ou abraça o tabuleiro. */
  form?: EffectForm;
  /** Dano sem rolagem de acerto (Mísseis mágicos, Chama sagrada…): já anima no mapa. */
  cast?: boolean;
  /** Permite mirar na própria peça e em aliados caídos (curas, bênçãos…). */
  self?: boolean;
  /** Acontece na própria peça sem pedir alvo no mapa (Fúria, Escudo, Passo nebuloso…). */
  instant?: boolean;
  /** Verbo no diário para efeitos sem rolagem. */
  verb?: "lançou" | "usou";
  /** Magia de concentração: lançada, é ela que a peça passa a segurar. */
  focus?: string;
  /** A área continua no mapa depois de lançada. */
  stays?: Stay & { name: string };
};
/** Como aparece na lista: com o tipo de dano e o que mais couber. */
export type AttackRow = AttackAsk & { detail: string };
export type Luck = { advantage?: Exclude<Advantage, "normal">; inspired?: true };
/** Inspiração com desvantagem dá um d20 só: uma anula a outra, e ela se gasta do mesmo jeito. */
export const luckWith = (manual: Advantage, inspired: boolean): Luck => {
  const sum: Advantage = !inspired ? manual : manual === "desvantagem" ? "normal" : "vantagem";
  return { ...(sum !== "normal" ? { advantage: sum } : {}), ...(inspired ? { inspired: true } : {}) };
};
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
  /** Como sai o próximo d20 desta pessoa, com a Inspiração já na conta. */
  advantage: Advantage;
  setAdvantage: (a: Advantage) => void;
  /** O que mandar junto com um d20 desta ficha. Depois de rolar, `setAdvantage("normal")`. */
  luckOf: (sheetId: string | undefined) => Luck;
  /** A ficha cuja Inspiração sai no próximo d20. */
  inspiring: string | null;
  setInspiring: (sheetId: string | null) => void;
  /** Ação, bônus e reação que cada peça já gastou, na conta desta tela. */
  used: Used;
  markUsed: (tokenId: string, part: Part) => void;
  roll: (r: RollAsk) => void;
  /** Rola ou dispara o efeito já no alvo guardado, na própria peça (se instantâneo) ou pedindo alvo no mapa. */
  attack: (a: AttackAsk, part: AttackPart) => void;
  /** Mostra no mapa até onde o ataque vai, sem escolher nada. */
  preview: (a: AttackAsk | null) => void;
  /** `null` = a pessoa escolheu rolar sem alvo; `undefined` = ainda não escolheu. */
  targetOf: (tokenId: string) => TokenView | null | undefined;
  dropTarget: (tokenId: string) => void;
  /** Passa a vez de quem está jogando nesta tela. */
  passTurn: () => void;
  farHurts: boolean;
  setFarHurts: (on: boolean) => void;
  /** Linhas do diário que alguém desfez. */
  undone: ReadonlySet<string>;
  undoHp: (ids: string[]) => void;
  /** Abre ou fecha, e oferece revelar o outro lado. */
  setDoor: (t: TokenView, open: boolean) => void;
  /** Revela ou cobre a sala inteira, com volta no Ctrl+Z. */
  toggleRoom: (roomId: string) => void;
  /** Abre o diário com o bilhete endereçado. */
  writeTo: (userId: string) => void;
  /** Abre a ficha de quem conjura já nas magias. */
  toSpells: (t: TokenView) => void;
  /** Para quem vai o que está sendo escrito no diário; vazio = a mesa toda. */
  letterTo: string;
  /** A figurinha colada agora no papel de cada pessoa. */
  stickers: Readonly<Record<string, { id: StickerId; key: number }>>;
  /** Abre o pedido de teste; com fichas, já marcadas. */
  askTrial: (sheetIds?: string[]) => void;
  askRest: (rest: Rest) => void;
  setLetterTo: (userId: string) => void;
  /** Vários comandos de vida que voltam num Desfazer só. */
  runAll: (cmds: Command[]) => Promise<void>;
  /** Abre o folheto de como usar a mesa. */
  help: () => void;
  /** Abre o livro nesta página. */
  read: (page: Page) => void;
  /** Abre uma folha avulsa; "nova" abre uma em branco. */
  openPaper: (id: string) => void;
  /** O mestre tem uma tela da mesa ligada agora. */
  staged: boolean;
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
