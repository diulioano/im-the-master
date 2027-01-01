/** O que chama esta pessoa agora. Sai só do que a tela dela já mostra: o nome da aba não pode contar segredo. */
import type { LogView, View } from "../../shared/view";
import { handOf, momentOf, nextUp } from "./hand";

export type Call = {
  /** Muda quando é outro chamado: cada um avisa uma vez só. */
  key: string;
  text: string;
};

/** Um chamado por vez, o mais urgente. `letter`: o primeiro bilhete que ela ainda não guardou. */
export function callOf(view: View, letter: LogView | undefined): Call | null {
  const { turn, trial, hands, table } = view;
  const mail = letter ? { key: letter.id, text: `Bilhete de ${letter.who}` } : null;
  if (view.you.role === "jogador") {
    // Todo mundo espera por estes; o resto pode esperar por ela.
    if (trial) return { key: trial.id, text: `Role: ${trial.name}` };
    const due = view.tokens.find((t) => t.mine && t.focus?.due?.length && !t.down)?.focus?.due?.[0];
    if (due) return { key: `foco|${due.id}`, text: "Role a concentração" };
    if (handOf(view, false, [])) return { key: `vez|${momentOf(view)}`, text: "É a sua vez!" };
    return mail ?? (nextUp(view)?.mine ? { key: `logo|${momentOf(view)}`, text: "Você é o próximo" } : null);
  }
  const asking = table.members.find((m) => m.userId === hands[0]);
  if (asking) return { key: `mao|${asking.userId}`, text: `${asking.name} quer falar` };
  if (mail) return mail;
  if (trial?.seats.length && trial.seats.every((s) => s.total !== undefined)) return { key: `pronto|${trial.id}`, text: `Todos rolaram: ${trial.name}` };
  // Quem joga passa a própria vez: o mestre, lendo a aventura em outra aba, precisa saber que chegou a dele.
  const foe = turn && handOf(view, true, []);
  return foe ? { key: `vez|${momentOf(view)}`, text: `Vez de ${foe.name}` } : null;
}
