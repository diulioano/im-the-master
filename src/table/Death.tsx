/** Quem está a 0 PV: a contagem na ficha e o papel que chama para rolar. */
import { useRef, useState } from "react";
import { deathState, type Death } from "../../shared/life";
import type { SheetView } from "../../shared/view";
import { Btn, Paper } from "../ui/kit";
import { Spend } from "./Inspiration";
import { useTable } from "./ctx";

const words = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
export const deathText = (d: Death): string => {
  const state = deathState(d);
  return state === "morto" ? "morreu" : state === "estavel" ? "no chão, estável" : `no chão: ${words(d.ok, "sucesso", "sucessos")}, ${words(d.fail, "falha", "falhas")}`;
};

/** Um clique, uma rolagem: o segundo clique do susto não pode custar uma falha. */
export function useDeathRoll(sheetId: string): [busy: boolean, roll: () => Promise<boolean>] {
  const { run, luckOf, setAdvantage } = useTable();
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const roll = async () => {
    if (lock.current) return false;
    lock.current = true;
    setBusy(true);
    const ok = await run({ t: "morte.rolar", sheetId, ...luckOf(sheetId) });
    if (ok) setAdvantage("normal");
    setTimeout(() => ((lock.current = false), setBusy(false)), 1400);
    return ok;
  };
  return [busy, roll];
}

/** Bolinha é sucesso, xis é falha. O mestre clica para acertar a conta. */
function Marks({ death, onSet }: { death: Death; onSet?: ((d: Death) => void) | undefined }) {
  const row = (kind: "ok" | "fail", label: string) => (
    <span className="flex items-center gap-1.5">
      <span className="label text-sm">{label}</span>
      {[1, 2, 3].map((n) => {
        const on = death[kind] >= n;
        const color = kind === "ok" ? "var(--color-ok)" : "var(--color-red)";
        const mark = (
          <svg viewBox="0 0 20 20" className="size-5" aria-hidden>
            {kind === "ok" ? <circle cx="10" cy="10" r="7" fill={on ? color : "none"} stroke={color} strokeWidth="2" opacity={on ? 1 : 0.45} /> : <path d="M4 4 L16 16 M16 4 L4 16" stroke={color} strokeWidth={on ? 4 : 1.8} opacity={on ? 1 : 0.45} strokeLinecap="round" />}
          </svg>
        );
        // Clicar na última marca acesa apaga só ela.
        const next = on && death[kind] === n ? n - 1 : n;
        return onSet ? (
          <button key={n} type="button" className="roll grid size-8 place-items-center" aria-pressed={on} aria-label={`${label}: marcar ${next}`} onClick={() => onSet({ ...death, [kind]: next })}>
            {mark}
          </button>
        ) : (
          <span key={n}>{mark}</span>
        );
      })}
    </span>
  );
  return (
    <span className="flex flex-wrap items-center gap-x-5 gap-y-1" {...(onSet ? {} : { role: "img", "aria-label": deathText(death) })}>
      {row("ok", "Sucessos")}
      {row("fail", "Falhas")}
    </span>
  );
}

export function DeathPanel({ sheet, canRoll }: { sheet: SheetView; canRoll: boolean }) {
  const { gm, run } = useTable();
  const [busy, roll] = useDeathRoll(sheet.id);
  const { death } = sheet;
  if (!death) return null;
  const state = deathState(death);
  const set = (d: Death) => void run({ t: "morte.marcar", sheetId: sheet.id, ok: d.ok, fail: d.fail });
  return (
    <section className={`mt-4 border-[2px] p-3 ${state === "estavel" ? "border-ok" : "border-red"}`} aria-label="Testes contra a morte">
      <h3 className={`text-[1.45rem] ${state === "estavel" ? "text-ok" : "text-red"}`}>{state === "morto" ? "Morreu" : state === "estavel" ? "Estável" : "No chão"}</h3>
      <p className="mt-0.5 mb-2 leading-snug">
        {state === "morto" && (gm ? "Se algo trouxer de volta, dê a cura e a peça levanta." : "Só o mestre traz de volta.")}
        {state === "estavel" && "Sem sentidos, mas fora de perigo. Qualquer dano recomeça a contagem."}
        {state === "caido" && "Um d20 no começo de cada turno: 10 ou mais é sucesso. Três sucessos estabilizam, três falhas matam."}
      </p>
      {(state === "caido" || gm) && <Marks death={death} onSet={gm ? set : undefined} />}
      {state === "caido" && (
        <div className="mt-2.5 flex flex-wrap gap-2">
          {canRoll && (
            <Btn small look="main" disabled={busy} onClick={() => void roll()}>
              Rolar contra a morte
            </Btn>
          )}
          {canRoll && <Spend sheetId={sheet.id} />}
          {gm && (
            <Btn small onClick={() => set({ ok: 3, fail: 0 })} title="Primeiros socorros ou magia">
              Estabilizar
            </Btn>
          )}
        </div>
      )}
    </section>
  );
}

/**
 * Em combate aparece na vez de quem caiu; fora dele, até resolver. Para o
 * mestre, só na vez: quem joga pode ter caído da conexão.
 */
export function DeathCall() {
  const { view, gm } = useTable();
  const { turn } = view;
  const fallen = view.sheets.filter((s) => s.death && deathState(s.death) === "caido");
  const now = view.tokens.find((t) => t.id === turn?.current)?.charId;
  const sheet = fallen.find((s) => (gm ? s.id === now : s.ownerId === view.you.userId && (!turn || s.id === now)));
  return sheet ? <Call key={sheet.id} sheet={sheet} moment={turn ? `${turn.round}|${turn.current}` : null} mine={sheet.ownerId === view.you.userId} /> : null;
}

function Call({ sheet, moment, mine }: { sheet: SheetView; moment: string | null; mine: boolean }) {
  const [busy, roll] = useDeathRoll(sheet.id);
  const [done, setDone] = useState<string | null>(null);
  if (moment !== null && done === moment) return null;
  return (
    <Paper data-called={`${sheet.data.name} no chão`} seed={67} className="animate-drop-in pointer-events-auto flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 px-4 py-2.5" role="status">
      <span>
        <strong className="text-red">{mine ? `${sheet.data.name} está no chão.` : `Vez de ${sheet.data.name}, no chão.`}</strong> {words(sheet.death!.ok, "sucesso", "sucessos")}, {words(sheet.death!.fail, "falha", "falhas")}.
      </span>
      <Btn small look={mine ? "main" : "plain"} disabled={busy} onClick={() => void roll().then((ok) => ok && setDone(moment))}>
        {mine ? "Rolar contra a morte" : "Rolar daqui"}
      </Btn>
      <Spend sheetId={sheet.id} />
    </Paper>
  );
}
