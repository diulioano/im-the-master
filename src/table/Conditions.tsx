/** Condições: o mestre põe e tira, e quem está com uma lê o que ela faz. Nenhuma muda conta sozinha. */
import { useState } from "react";
import { CONDITION_RULES } from "../../shared/rules";
import { CONDITIONS, CONDITION_IDS, type ConditionId } from "../../shared/srd";
import type { TokenView } from "../../shared/view";
import { useTable, type TableCtx } from "./ctx";
import { EndFocus, FocusSpell, focusName } from "./Focus";

/** Põe em todas; se todas já têm, tira de todas. */
export async function toggleCondition(run: TableCtx["run"], tokens: readonly TokenView[], c: ConditionId): Promise<void> {
  const able = tokens.filter((t) => t.kind !== "objeto");
  const on = !able.every((t) => t.conditions.includes(c));
  for (const t of able) if (t.conditions.includes(c) !== on) await run({ t: "peca.editar", tokenId: t.id, conditions: on ? [...t.conditions, c] : t.conditions.filter((x) => x !== c) });
}

export function Conditions({ tokens }: { tokens: TokenView[] }) {
  const { run } = useTable();
  const able = tokens.filter((t) => t.kind !== "objeto");
  const all = (c: ConditionId) => able.every((t) => t.conditions.includes(c));
  const one = able.length === 1 ? able[0]! : undefined;
  if (!able.length) return null;
  return (
    <fieldset>
      <legend className="label mb-1.5">Condições</legend>
      <div className="flex flex-wrap gap-1">
        {CONDITION_IDS.map((c) => (
          <button key={c} type="button" aria-pressed={all(c)} title={CONDITION_RULES[c].text} onClick={() => void toggleCondition(run, able, c)} className={`min-h-7 rounded-[3px] border-[1.4px] px-2 text-sm ${all(c) ? "border-pen bg-marker font-semibold text-pen" : "border-grid hover:border-pen-soft"}`}>
            {CONDITIONS[c]}
          </button>
        ))}
      </div>
      <Effects list={CONDITION_IDS.filter(all)} of={one} />
      {one?.conditions.includes("concentrando") && <FocusSpell key={one.id} token={one} />}
    </fieldset>
  );
}

/** O que vale agora, por extenso. `of`: de quem são, para dizer também em que magia se concentra. */
export function Effects({ list, bold, of }: { list: readonly ConditionId[]; /** Longe dos botões, o nome precisa saltar. */ bold?: boolean; of?: TokenView | undefined }) {
  if (!list.length) return null;
  return (
    <ul className="mt-2 space-y-1 text-sm leading-snug" aria-label="O que cada condição faz">
      {list.map((c) => (
        <li key={c}>
          <strong className={bold ? "marked px-1 text-pen" : "text-pen"}>{c === "concentrando" && of ? focusName(of) : CONDITIONS[c]}.</strong> {CONDITION_RULES[c].text} {c === "concentrando" && of && <EndFocus token={of} />}
        </li>
      ))}
    </ul>
  );
}

/** Na ficha, só as condições que valem agora; a lista inteira abre a pedido. */
export function ActiveConditions({ token }: { token: TokenView }) {
  const [more, setMore] = useState(false);
  if (more)
    return (
      <div className="mt-4">
        <Conditions tokens={[token]} />
        <button type="button" className="link mt-1.5 text-sm" onClick={() => setMore(false)}>
          Fechar condições
        </button>
      </div>
    );
  return (
    <div className="mt-3">
      <Effects bold list={token.conditions} of={token} />
      <button type="button" className="link mt-1 text-sm" aria-expanded={false} onClick={() => setMore(true)}>
        {token.conditions.length ? "Mudar condições" : "Pôr uma condição"}
      </button>
    </div>
  );
}

/** Na vez, o nome basta: quem não lembra toca e lê. */
export function ConditionTags({ of, open, setOpen }: { of: TokenView; open: ConditionId | null; setOpen: (c: ConditionId | null) => void }) {
  return of.conditions.map((c) => (
    // Segurar uma magia não é um mal que alguém sofre: fica a caneta, e não a vermelho.
    <button key={c} type="button" aria-expanded={open === c} title={CONDITION_RULES[c].text} onClick={() => setOpen(open === c ? null : c)} className={`min-h-7 shrink-0 rounded-[3px] border-[1.4px] bg-paper px-1.5 text-sm font-semibold whitespace-nowrap ${c === "concentrando" ? "border-pen text-pen" : "border-red text-red"}`}>
      {c === "concentrando" ? focusName(of) : CONDITIONS[c]}
    </button>
  ));
}
