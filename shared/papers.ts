/** Folhas avulsas: a carta achada no bolso, o cartaz da taverna, a inscrição na parede. O mestre escreve antes e mostra na hora. */
import { z } from "zod";
import { MONSTERS, NPCS, PROPS, type MonsterId, type NpcId, type PropId } from "./srd";

/** De que a folha é feita. Muda só a aparência. */
export const PAPER_LOOKS = { carta: "Carta", pergaminho: "Pergaminho", cartaz: "Cartaz", pedra: "Inscrição" } as const;
export type PaperLook = keyof typeof PAPER_LOOKS;
export const PAPER_LOOK_IDS = Object.keys(PAPER_LOOKS) as [PaperLook, ...PaperLook[]];

export const PAPERS_MAX = 60;
export const PAPER_TEXT_MAX = 2000;
export const PAPER_TITLE_MAX = 60;

const isArt = (v: string): boolean => Object.hasOwn(MONSTERS, v) || Object.hasOwn(NPCS, v) || Object.hasOwn(PROPS, v);
export const artName = (v: string): string => (Object.hasOwn(MONSTERS, v) ? MONSTERS[v as MonsterId].name : (NPCS[v as NpcId] ?? PROPS[v as PropId] ?? ""));

/** O que se escreve; quem põe o resto é a mesa. */
export const DraftSchema = z.object({
  title: z.string().trim().min(1, "Dê um título à folha.").max(PAPER_TITLE_MAX),
  // Quem desenha com espaços e linhas em branco fez de propósito: só o fim é aparado.
  text: z.string().max(PAPER_TEXT_MAX).transform((t) => t.trimEnd()).refine((t) => t.length > 0, "Escreva alguma coisa na folha."),
  look: z.enum(PAPER_LOOK_IDS),
  /** Um recorte do site, colado nela. */
  art: z.string().refine(isArt, "Esse desenho não existe.").optional(),
});
export type Draft = z.infer<typeof DraftSchema>;

/** `at`: quando foi escrita. `shown`: a última vez que foi posta na mesa; sem ele, só o mestre sabe dela. */
export type Handout = Draft & { id: string; at: number; shown?: number };
