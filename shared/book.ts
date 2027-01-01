/**
 * O livro por extenso: as regras, capítulo por capítulo, e as fichas inteiras dos monstros.
 * Os arquivos saem de scripts/srd.mjs e só descem quando alguém procura ou lê.
 */
import { MONSTER_IDS, monsterOf, type MonsterId } from "./srd";

/** Uma seção do livro. O texto vem em markdown, sem o título. */
export type Rule = { name: string; en: string; /** O capítulo. */ part: string; text: string };
/** Um pedaço da seção, do título dele até o próximo do mesmo tamanho. */
export type Topic = { name: string; depth: number; text: string };

/** "Agarrar" mora dentro de "Realizando um ataque": quem procura quer só aquele pedaço. */
export function topicsOf(rule: Rule): Topic[] {
  const lines = rule.text.split("\n");
  const heads = lines.flatMap((l, at) => {
    const m = /^(#{2,6})\s+(.*)$/.exec(l);
    return m ? [{ at, depth: m[1]!.length, name: m[2]! }] : [];
  });
  return heads.map((h, i) => {
    const end = heads.slice(i + 1).find((n) => n.depth <= h.depth)?.at;
    return { name: h.name, depth: h.depth, text: lines.slice(h.at + 1, end).join("\n").trim() };
  });
}

/** Nome e texto de uma habilidade ou ação. */
export type Told = readonly [name: string, text: string];
export type Beast = {
  /** O nome em inglês, que é o que liga esta ficha ao monstro da mesa. */
  en: string;
  kind: string;
  ac: string;
  hp: string;
  speed: string;
  /** FOR, DES, CON, INT, SAB, CAR. */
  scores: readonly number[];
  /** As linhas de baixo dos atributos, só as que o monstro tem: resistências, perícias, sentidos, idiomas. */
  facts: readonly Told[];
  xp: number;
  traits?: readonly Told[];
  actions?: readonly Told[];
  reactions?: readonly Told[];
  legendary?: readonly Told[];
  about?: string;
};
const BY_EN = new Map(MONSTER_IDS.map((id) => [monsterOf(id).en, id]));
export const monsterIn = (b: Beast): MonsterId | undefined => BY_EN.get(b.en);

/** Uma página aberta. Guarda só onde ela está: quem lê busca o texto. */
export type Page = { of: "magia"; id: string } | { of: "item"; name: string } | { of: "monstro"; id: MonsterId } | { of: "regra"; name: string; /** Qual pedaço, na ordem de `topicsOf`. */ topic?: number };
