/** Concentração: o teste que o dano cobra e a magia que acaba quando alguém cai. O site lembra; quem decide é a mesa. */
import { useRef, useState } from "react";
import { signed } from "../../shared/dice";
import { focusLost } from "../../shared/focus";
import { CONDITIONS } from "../../shared/srd";
import { MONSTER_SAVES, sheetMod } from "../../shared/trial";
import type { TokenView } from "../../shared/view";
import { Btn } from "../ui/kit";
import { Spend } from "./Inspiration";
import { useDraft, useTable } from "./ctx";
import { Slip } from "./Notices";

/** "Concentrando em Teia": a condição sozinha não diz o que se perde. */
export const focusName = (t: Pick<TokenView, "focus">): string => `${CONDITIONS.concentrando}${t.focus?.spell ? ` em ${t.focus.spell}` : ""}`;

/** Largar a magia é livre: não gasta ação e vale a qualquer hora. */
export function EndFocus({ token: t }: { token: TokenView }) {
  const { gm, run } = useTable();
  if (!gm && !t.mine) return null;
  return (
    <button type="button" className="link" onClick={() => void run({ t: "concentrar", tokenId: t.id, spell: null })}>
      Encerrar
    </button>
  );
}

/** O mestre marcou a condição à mão: falta dizer qual magia é. */
export function FocusSpell({ token: t }: { token: TokenView }) {
  const { run } = useTable();
  const draft = useDraft(t.focus?.spell ?? "", (v) => (v.trim() ? run({ t: "concentrar", tokenId: t.id, spell: v.trim() }) : Promise.resolve(true)));
  return (
    <label className="mt-1.5 flex items-center gap-2">
      <span className="label shrink-0 text-sm">Qual magia?</span>
      <input className="field field-sm min-w-0" maxLength={60} placeholder="Teia, Bênção…" autoComplete="off" {...draft} />
    </label>
  );
}

/** Um papel por peça: para o mestre, todas; para quem joga, as dela. */
export function FocusCalls() {
  const { view, gm } = useTable();
  // Espiando como jogador, o mestre não tem nada para rolar.
  if (!gm && view.you.role === "mestre") return null;
  return view.tokens.flatMap((t) => {
    if (!gm && !t.mine) return [];
    const lost = focusLost(t);
    if (lost) return [<Lost key={`${t.id}${lost}`} t={t} fell={lost === "caiu"} />];
    const due = t.focus?.due?.[0];
    return due ? [<Due key={due.id} t={t} due={due} />] : [];
  });
}

function Due({ t, due }: { t: TokenView; due: { id: string; dc: number } }) {
  const { view, gm, online, run, luckOf, setAdvantage } = useTable();
  const [later, setLater] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  if (later) return null;
  const sheet = view.sheets.find((s) => s.id === t.charId);
  const mod = sheet?.full ? sheetMod(sheet, { kind: "resistencia", ability: "con" }) : t.monster ? MONSTER_SAVES[t.monster].con : 0;
  /** Quem joga está na mesa e tem este mesmo papel: o do mestre é só para não travar. */
  const theirs = gm && sheet !== undefined && sheet.ownerId !== view.you.userId && online.includes(sheet.ownerId);
  const more = t.focus!.due!.length - 1;
  const luck = luckOf(t.charId);
  const roll = async () => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    const ok = await run({ t: "concentrar.rolar", tokenId: t.id, of: due.id, ...luck });
    if (ok) setAdvantage("normal");
    lock.current = false;
    setBusy(false);
  };
  return (
    <Slip seed={29} called={`Concentração de ${t.name}`} onDone={() => (gm ? void run({ t: "concentrar.rolar", tokenId: t.id, of: due.id, skip: true }) : setLater(true))}>
      <span>
        <strong className="text-pen">{t.name}</strong> levou dano e se concentra{t.focus?.spell ? " em " : "."}
        {t.focus?.spell && (
          <>
            <strong className="text-pen">{t.focus.spell}</strong>.
          </>
        )}
        {more > 0 && <span className="text-sm text-graphite"> Depois {more === 1 ? "deste, falta mais um teste" : `deste, faltam mais ${more} testes`}.</span>}
      </span>
      <Btn small look={theirs ? "plain" : "main"} disabled={busy} title={`Resistência de Constituição: abaixo de ${due.dc}, a magia acaba`} onClick={() => void roll()}>
        {theirs ? "Rolar daqui" : `Constituição ${signed(mod)}`}, CD {due.dc}
        {luck.advantage && `, com ${luck.advantage}`}
      </Btn>
      {t.charId && <Spend sheetId={t.charId} />}
    </Slip>
  );
}

function Lost({ t, fell }: { t: TokenView; fell: boolean }) {
  const { run } = useTable();
  const [later, setLater] = useState(false);
  if (later) return null;
  return (
    <Slip seed={31} called={`Concentração de ${t.name}`} onDone={() => setLater(true)}>
      <span>
        <strong className="text-pen">{t.name}</strong> {fell ? "caiu" : "não pode agir"}: a concentração{t.focus?.spell && <> em <strong className="text-pen">{t.focus.spell}</strong></>} acaba.
      </span>
      <Btn small look="main" onClick={() => void run({ t: "concentrar", tokenId: t.id, spell: null })}>
        Encerrar
      </Btn>
    </Slip>
  );
}
