/** "Na sessão passada": o que o diário conta sozinho. O mestre lê, corrige e guarda. */
import type { LogEntry } from "./room";

export type Recap = { session: number; text: string };
export const RECAP_MAX = 2000;

const list = (names: string[]): string => (names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} e ${names.at(-1)!}`);
/** "Dano crítico de Espada longa em Lobo" → " com Espada longa". */
const weapon = (e: LogEntry, target: string): string => {
  const text = e.text.replace(/, resistência de .+$/, "");
  const m = /^Dano (?:crítico )?de (.+)$/.exec(text.endsWith(` em ${target}`) ? text.slice(0, -4 - target.length) : text);
  return m ? ` com ${m[1]!}` : "";
};

/** Um por pessoa, na ordem em que apareceu: "Brom (2 vezes) e Aurora". */
function tally(names: string[]): string {
  const count = new Map<string, number>();
  for (const n of names) count.set(n, (count.get(n) ?? 0) + 1);
  return list([...count].map(([n, k]) => (k > 1 ? `${n} (${k} vezes)` : n)));
}

/**
 * Só entra o que a mesa toda leu: o resumo abre a próxima sessão para todos, e
 * ninguém deveria descobrir por ele quem estava escondido.
 */
export function recapOf(log: readonly LogEntry[], session: number, heroes: ReadonlySet<string>): string {
  const undone = new Set(log.flatMap((e) => (e.undid ? [e.undid] : [])));
  const seen = log.filter((e) => e.session === session && e.audience === "todos" && !undone.has(e.id));
  const byId = new Map(seen.map((e) => [e.id, e]));
  const lines: string[] = [];

  // A primeira e a última fala do mestre: de onde a sessão saiu e onde parou.
  const told = seen.filter((e) => e.kind === "narracao").map((e) => e.text.trim());
  if (told[0]) lines.push(told[0]);

  const falls = seen.filter((e) => e.kind === "dano" && /e (caiu|morreu)\.$/.test(e.text));
  const beaten = falls.filter((e) => !heroes.has(e.who)).map((e) => e.who);
  if (beaten.length) lines.push(`${beaten.length > 1 ? "Foram derrotados" : "Foi derrotado"}: ${tally(beaten)}.`);
  const down = falls.filter((e) => heroes.has(e.who)).map((e) => e.who);
  if (down.length) lines.push(`${down.length > 1 ? "Foram ao chão" : "Foi ao chão"}: ${tally(down)}.`);
  const dead = [...new Set(seen.filter((e) => heroes.has(e.who) && /morreu\.$/.test(e.text)).map((e) => e.who))];
  if (dead.length) lines.push(`${dead.length > 1 ? "Morreram" : "Morreu"}: ${list(dead)}.`);

  const loot = seen.filter((e) => e.kind === "tesouro" && e.text.startsWith("ganhou "));
  if (loot.length) lines.push(`Tesouro: ${list(loot.slice(0, 8).map((e) => `${e.who} ${e.text.replace(/\.$/, "")}`))}.`);

  const papers = [...new Set(seen.filter((e) => e.kind === "folha").map((e) => e.text.replace(/^mostrou |\.$/g, "")))];
  if (papers.length) lines.push(`Nas mãos do grupo: ${list(papers.slice(0, 8))}.`);

  const worst = seen.filter((e) => e.kind === "dano" && e.delta).sort((a, b) => a.delta! - b.delta!)[0];
  if (worst) {
    const from = worst.of ? byId.get(worst.of) : undefined;
    lines.push(`Maior golpe: ${from ? `${from.who} tirou ${-worst.delta!} de ${worst.who}${weapon(from, worst.who)}` : `${worst.who} levou ${-worst.delta!} de uma vez`}.`);
  }
  // Na iniciativa, 20 e 1 não querem dizer nada.
  const natural = (crit: "acerto" | "falha") => seen.filter((e) => e.roll?.crit === crit && e.text !== "Iniciativa").map((e) => e.who);
  const [best, sad] = [natural("acerto"), natural("falha")];
  if (best.length) lines.push(`20 natural: ${tally(best)}.`);
  if (sad.length) lines.push(`1 natural: ${tally(sad)}.`);

  if (told.length > 1) lines.push(told.at(-1)!);
  return lines.join("\n").slice(0, RECAP_MAX);
}
