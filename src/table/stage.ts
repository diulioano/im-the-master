/** Contas da tela da mesa: o que uma TV precisa saber e uma tela de colo não. */
import type { LogView } from "../../shared/view";

/** Vista do sofá, a letra de um notebook some: tudo cresce com a TV. */
export const stageScale = (w: number, h: number): number => Math.min(2.4, Math.max(1, Math.min(w / 1280, h / 720)));

/** Quanto dá para aumentar um papel de w × h sem ele sair da tela. */
export const fitIn = (w: number, h: number, wide: number, tall: number): number => (w && h ? Math.min(2.6, (wide * 0.94) / w, (tall * 0.92) / h) : 1);

/** O que é lido em voz alta e merece a tela: a narração e o resumo da sessão passada. */
export const captionOf = (lines: readonly LogView[]): LogView | undefined => lines.findLast((l) => l.kind === "narracao" || l.kind === "resumo");

/** O trecho fica o tempo de alguém ler para os outros, sem pressa, e mais um pouco. */
export const lingerOf = (text: string): number => 5000 + text.length * 80;
