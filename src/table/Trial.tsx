/** Pedir teste: o mestre escolhe, cada jogador rola num clique, e os números chegam juntos. */
import { useId, useRef, useState, type FormEvent } from "react";
import { signed } from "../../shared/dice";
import { ABILITIES, ABILITY_NAME, SKILLS, SKILL_IDS } from "../../shared/srd";
import { sheetMod, type TrialWhat } from "../../shared/trial";
import type { SheetView, TrialView } from "../../shared/view";
import { Btn, Cutout, Dialog, Paper } from "../ui/kit";
import { play } from "../ui/sound";
import { CloseX } from "./Notices";
import type { FullSheet } from "./Sheet";
import { Spend } from "./Inspiration";
import { useTable } from "./ctx";

/* ---------- o mestre pede ---------- */

/** `preset`: quem já vem marcado. `first`: o teste já escolhido, para quem chegou pela busca. */
export function AskTrial({ open, onClose, preset, first }: { open: boolean; onClose: () => void; preset: string[] | null; first?: TrialWhat | undefined }) {
  return (
    <Dialog open={open} onClose={onClose} title="Pedir teste" seed={38}>
      <Ask preset={preset} first={first} onClose={onClose} />
    </Dialog>
  );
}

/** Fichas de quem joga, mais as que vieram marcadas. Sem ninguém à mesa, todas. */
export function useSeated(preset: string[] | null = null): SheetView[] {
  const { view } = useTable();
  const seated = view.sheets.filter((s) => view.table.members.some((m) => m.userId === s.ownerId && m.role === "jogador"));
  return seated.length ? view.sheets.filter((s) => seated.includes(s) || preset?.includes(s.id)) : view.sheets;
}

export function Seats({ label, people, who, setWho, note }: { label: string; people: SheetView[]; who: string[]; setWho: (ids: string[]) => void; note?: (s: SheetView) => string }) {
  return (
    <fieldset>
      <legend className="label mb-1.5">{label}</legend>
      {people.length ? (
        <div className="flex flex-wrap gap-1.5">
          {people.map((s) => {
            const on = who.includes(s.id);
            return (
              <button key={s.id} type="button" aria-pressed={on} onClick={() => setWho(on ? who.filter((id) => id !== s.id) : [...who, s.id])} className={`flex w-[76px] flex-col items-center border-[1.6px] px-1 pt-1.5 pb-1 ${on ? "border-pen bg-marker" : "border-grid opacity-70 hover:opacity-100"}`}>
                <Cutout of={s.data} h={46} maxW={58} />
                <span className="w-full truncate text-center text-sm font-semibold">{s.data.name}</span>
                {note && <span className="text-xs tabular-nums">{note(s)}</span>}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="text-graphite">Ninguém tem personagem ainda.</p>
      )}
    </fieldset>
  );
}

function Ask({ preset, first, onClose }: { preset: string[] | null; first: TrialWhat | undefined; onClose: () => void }) {
  const { run } = useTable();
  const people = useSeated(preset);
  const [what, setWhat] = useState<TrialWhat>(first ?? { kind: "pericia", skill: "percepcao" });
  const [who, setWho] = useState<string[]>(() => preset ?? people.map((s) => s.id));
  const [dc, setDc] = useState("");
  const [secret, setSecret] = useState(false);
  const hint = useId();
  const same = (w: TrialWhat) => JSON.stringify(w) === JSON.stringify(what);
  const chip = (w: TrialWhat, name: string) => (
    <button key={name} type="button" aria-pressed={same(w)} onClick={() => setWhat(w)} className={`min-h-8 rounded-[3px] border-[1.4px] px-2 text-sm ${same(w) ? "border-pen bg-marker font-semibold text-pen" : "border-grid hover:border-pen-soft"}`}>
      {name}
    </button>
  );
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = Number(dc.replace(/\D/g, ""));
    void run({ t: "teste.pedir", what, ids: who, secret, ...(n ? { dc: Math.min(40, n) } : {}) }).then((ok) => ok && onClose());
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <fieldset>
        <legend className="label mb-1.5">Perícia</legend>
        <div className="flex flex-wrap gap-1">{SKILL_IDS.map((s) => chip({ kind: "pericia", skill: s }, SKILLS[s].name))}</div>
      </fieldset>
      <fieldset>
        <legend className="label mb-1.5">Resistência</legend>
        <div className="flex flex-wrap gap-1">{ABILITIES.map((a) => chip({ kind: "resistencia", ability: a }, ABILITY_NAME[a]))}</div>
      </fieldset>
      <fieldset>
        <legend className="label mb-1.5">Só o atributo</legend>
        <div className="flex flex-wrap gap-1">{ABILITIES.map((a) => chip({ kind: "atributo", ability: a }, ABILITY_NAME[a]))}</div>
      </fieldset>
      <Seats label="Quem rola" people={people} who={who} setWho={setWho} />
      <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
        <label className="w-24">
          <span className="label">CD</span>
          <input className="field field-sm tabular-nums" inputMode="numeric" maxLength={2} placeholder="opcional" value={dc} onChange={(e) => setDc(e.target.value)} />
        </label>
        <div className="min-w-0 flex-1 basis-52 pb-1 leading-tight">
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" className="size-5 shrink-0 accent-pen" aria-describedby={hint} checked={secret} onChange={(e) => setSecret(e.target.checked)} />
            <span className="label leading-tight">Só eu vejo os números</span>
          </label>
          <p id={hint} className="pl-7 text-sm text-graphite">
            Quem rolou não sabe se foi bem.
          </p>
        </div>
      </div>
      <p className="-mt-2 text-sm text-graphite">A CD nunca aparece para os jogadores.</p>
      {/* No celular a lista não cabe inteira: o botão fica sempre à mão. */}
      <div className="sticky -bottom-6 -mx-6 -mb-6 border-t-[1.5px] border-dashed border-grid bg-paper px-6 pt-3 pb-5">
        <Btn look="main" type="submit" disabled={!who.length}>
          Pedir
        </Btn>
      </div>
    </form>
  );
}

/* ---------- o jogador rola ---------- */

/** Chama uma vez por pedido, esteja o papel onde estiver na tela. */
export function useTrialBell(): (trial: TrialView | null, on: boolean) => void {
  const heard = useRef<string | null>(null);
  return (trial, on) => {
    if (!trial || !on || heard.current === trial.id) return;
    heard.current = trial.id;
    play("vez");
  };
}

export function TrialCall() {
  const { view } = useTable();
  const { trial } = view;
  if (!trial || view.you.role !== "jogador") return null;
  return trial.seats.map((s) => <Call key={`${trial.id}${s.id}`} trial={trial} seat={s} />);
}

function Call({ trial, seat }: { trial: TrialView; seat: TrialView["seats"][number] }) {
  const { view, run, say, luckOf, setAdvantage } = useTable();
  const luck = luckOf(seat.id);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const sheet = view.sheets.find((s): s is FullSheet => s.full && s.id === seat.id);
  const roll = async () => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    const ok = await run({ t: "teste.rolar", sheetId: seat.id, ...luck });
    if (ok) setAdvantage("normal");
    if (ok && trial.secret) say("Rolado. Só o mestre viu o número.");
    lock.current = false;
    setBusy(false);
  };
  return (
    <Paper data-called={trial.name} seed={26} graph className="animate-drop-in pointer-events-auto flex flex-wrap items-center justify-center gap-x-4 gap-y-2 px-5 py-3" role="status">
      <span className="text-center">
        <span className="block font-title text-[1.7rem] leading-tight text-pen">{trial.name}</span>
        <span className="text-sm text-graphite">{trial.secret ? "O mestre pediu, e só ele vê o número." : `O mestre pediu para ${seat.name}.`}</span>
      </span>
      <Btn look="main" disabled={busy} onClick={() => void roll()}>
        Rolar d20{sheet ? ` ${signed(sheetMod(sheet, trial.what))}` : ""}
        {luck.advantage && `, com ${luck.advantage}`}
      </Btn>
      <Spend sheetId={seat.id} />
    </Paper>
  );
}

/* ---------- o mestre recebe ---------- */

export const Verdict = ({ seat }: { seat: TrialView["seats"][number] }) => (
  <>
    <strong className={`text-[1.12em] tabular-nums ${seat.crit === "acerto" ? "marked px-1 text-pen" : seat.crit === "falha" ? "text-red" : "text-ink"}`}>{seat.total}</strong>
    {seat.ok !== undefined && <span className={`text-sm font-semibold ${seat.ok ? "text-ok" : "text-red"}`}>{seat.ok ? "passou" : "falhou"}</span>}
  </>
);

/** `inside`: o bilhete de dano já está mostrando estes números. */
export function TrialNote({ inside }: { inside: ReadonlySet<string> }) {
  const { view, gm, run } = useTable();
  const { trial } = view;
  if (!gm || !trial || (trial.of && inside.has(trial.of))) return null;
  const left = trial.seats.filter((s) => s.total === undefined).length;
  return (
    <Paper data-called={trial.name} seed={81} className="animate-drop-in pointer-events-auto w-[min(360px,100%)] px-4 py-2" role="status">
      <p className="flex items-center gap-2">
        <span className="min-w-0 flex-1">
          <strong className="text-pen">{trial.name}</strong>
          {trial.dc && ` CD ${trial.dc}`}
          <span className="text-sm text-graphite">{left ? `, ${left === 1 ? "falta 1" : `faltam ${left}`}` : ", todos rolaram"}</span>
        </span>
        <CloseX onClick={() => void run({ t: "teste.encerrar" })} />
      </p>
      <ul className="max-h-52 overflow-y-auto">
        {trial.seats.map((s) => (
          <li key={s.id} className="flex min-h-9 items-center gap-2 border-t border-grid py-0.5">
            <span className="min-w-0 flex-1 truncate">{s.name}</span>
            {s.total === undefined ? <Await seat={s} /> : <Verdict seat={s} />}
          </li>
        ))}
      </ul>
    </Paper>
  );
}

/** Quem caiu da conexão não trava a mesa. */
export function Await({ seat }: { seat: TrialView["seats"][number] }) {
  const { run } = useTable();
  return (
    <>
      <span className="text-sm text-graphite">esperando</span>
      <button type="button" className="link text-sm" title={`Rolar no lugar de ${seat.name}`} onClick={() => void run({ t: "teste.rolar", sheetId: seat.id })}>
        Rolar daqui
      </button>
    </>
  );
}
