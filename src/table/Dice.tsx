import { useEffect, useRef, useState, type FormEvent } from "react";
import { parseFormula } from "../../shared/dice";
import type { LogView } from "../../shared/view";
import { hash } from "../ink/ink";
import { dieSprite } from "../ui/dice";
import { Btn, Cutout, Paper } from "../ui/kit";
import { LogLines, groupLog } from "./Log";
import { useTable } from "./ctx";

const SIDES = [4, 6, 8, 10, 12, 20, 100] as const;
const NEXT = { normal: "vantagem", vantagem: "desvantagem", desvantagem: "normal" } as const;

export function DiceTray({ onLog }: { onLog: () => void }) {
  const { log, roll, advantage, setAdvantage } = useTable();
  const [formula, setFormula] = useState("");
  const [bad, setBad] = useState(false);
  const last = groupLog(log).slice(-3);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!formula.trim()) return;
    if (!parseFormula(formula) || !/d/i.test(formula)) return setBad(true);
    roll({ formula, label: "Rolagem" });
    setFormula("");
  };
  return (
    <Paper seed={71} className="pointer-events-auto flex w-full max-w-[980px] flex-col gap-x-4 gap-y-1 px-4 py-2.5 min-[1100px]:flex-row min-[1100px]:items-center">
      <button type="button" onClick={onLog} className="min-w-0 flex-1 text-left hover:bg-paper-2" title="Abrir o diário (J)" aria-label="Últimas linhas do diário. Abrir o diário completo.">
        <div className="flex h-[66px] flex-col justify-end overflow-hidden text-[0.92rem]" aria-live="polite">
          {last.length ? <LogLines groups={last} brief /> : <span className="text-graphite">O que acontecer na mesa aparece aqui.</span>}
        </div>
      </button>
      <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
        {SIDES.map((s) => (
          <button
            key={s}
            type="button"
            title={`Rolar 1d${s}`}
            onClick={(e) => {
              const b = e.currentTarget;
              b.classList.remove("shake");
              void b.offsetWidth;
              b.classList.add("shake");
              roll({ formula: `1d${s}`, label: "Rolagem" });
            }}
            className="group flex w-11 flex-col items-center pt-0.5 transition-transform hover:-translate-y-1"
          >
            <Cutout sprite={dieSprite(s)} id={`d${s}`} h={38} />
            <span className="font-hand text-sm leading-tight font-semibold text-pen">d{s}</span>
          </button>
        ))}
        <div className="ml-1 flex w-36 flex-col gap-1">
          <button
            type="button"
            onClick={() => setAdvantage(NEXT[advantage])}
            title="Vale para o próximo d20"
            className={`font-hand rounded-[3px] border-[1.6px] px-1 text-sm leading-6 font-semibold ${advantage === "normal" ? "border-pen-soft text-pen" : advantage === "vantagem" ? "border-pen bg-marker text-pen" : "border-red bg-[#ffe9e7] text-red"}`}
          >
            {advantage === "normal" ? "d20 normal" : `com ${advantage}`}
          </button>
          <form onSubmit={submit} className="flex gap-1">
            <input
              id="formula"
              className={`field field-sm min-w-0 flex-1 ${bad ? "border-red" : ""}`}
              value={formula}
              onChange={(e) => (setFormula(e.target.value), setBad(false))}
              placeholder="2d6+3"
              aria-label="Rolar uma fórmula"
              aria-invalid={bad || undefined}
              autoComplete="off"
              title={bad ? "Tente algo como 2d6+3" : "Escreva e aperte Enter (D)"}
            />
            <Btn small type="submit" className="!px-2">
              Rolar
            </Btn>
          </form>
        </div>
      </div>
    </Paper>
  );
}

/* ---------- os dados caindo ---------- */

type Throw = { key: number; line: LogView; dice: { sides: number; value: number; kept: boolean }[]; more: number; slot: number };
const SHOWN = 7;

/** Todo mundo vê os dados de todo mundo. Nunca fica na frente de um clique. */
export function DiceFall() {
  const { client } = useTable();
  const [throws, setThrows] = useState<Throw[]>([]);
  const n = useRef(0);
  useEffect(
    () =>
      client.onLog((lines) => {
        const rolls = lines.filter((l) => l.roll);
        const [first] = rolls;
        if (!first?.roll) return;
        const dice = rolls.flatMap((l) => l.roll!.dice);
        const key = ++n.current;
        const line = rolls.length > 1 ? { ...first, who: "Todo mundo", roll: undefined, text: first.text } : first;
        setThrows((old) => [...old.slice(-2), { key, line: line as LogView, dice: dice.slice(0, SHOWN), more: Math.max(0, dice.length - SHOWN), slot: key % 3 }]);
        setTimeout(() => setThrows((old) => old.filter((t) => t.key !== key)), 3400);
      }),
    [client],
  );
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-56 overflow-hidden" aria-hidden>
      {throws.map((t) => (
        <div key={t.key} className="absolute bottom-3 flex -translate-x-1/2 flex-col items-center" style={{ left: `${window.innerWidth < 860 ? 50 : [50, 27, 73][t.slot]}%` }}>
          <div className="mb-1" style={{ animation: "land .2s .62s ease-out both" }}>
            <Paper seed={t.key} className="flex w-max max-w-[min(440px,calc(100vw-1.5rem))] items-center gap-3 px-4 py-1">
              <span className="font-hand text-[0.95rem] leading-tight font-semibold text-pen">
                {t.line.who}
                <span className="block text-sm font-normal text-ink">{t.line.text}</span>
                {t.line.hint && <span className="block text-sm text-graphite">{t.line.hint} (só você vê)</span>}
              </span>
              {t.line.roll && <span className={`font-title text-5xl leading-none font-black ${t.line.roll.crit === "falha" ? "text-red" : "text-pen"} ${t.line.roll.crit === "acerto" ? "marked px-1" : ""}`}>{t.line.roll.total}</span>}
            </Paper>
          </div>
          <div className="flex justify-center">
            {t.dice.map((d, i) => {
              const h = hash(t.key, i);
              return (
                <span
                  key={i}
                  className="relative -mx-1 grid place-items-center"
                  style={
                    {
                      "--from": `${((h % 200) - 100) * 1.6}px`,
                      "--spin": `${420 + (h % 260)}deg`,
                      "--rest": `${(h % 26) - 13}deg`,
                      animation: `throw .82s ${i * 45}ms both`,
                      opacity: d.kept ? 1 : 0.5,
                    } as React.CSSProperties
                  }
                >
                  <Cutout sprite={dieSprite(d.sides)} id={`d${d.sides}`} h={70} />
                  <span
                    className={`absolute font-title text-[1.7rem] leading-none font-black text-pen ${d.sides === 4 ? "mt-4" : ""}`}
                    style={{ WebkitTextStroke: "5px #fbfcff", paintOrder: "stroke fill", animation: `land .16s ${0.5 + i * 0.045}s ease-out both` }}
                  >
                    {d.value}
                  </span>
                </span>
              );
            })}
            {t.more > 0 && <span className="chalk self-center pl-3 font-hand font-semibold">+{t.more}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}
