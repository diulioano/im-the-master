import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type MouseEvent, type ReactNode } from "react";
import { BookOpen, ChevronsDown, ChevronsUp, Dices, Pointer, ScrollText } from "lucide-react";
import { parseFormula, type Advantage } from "../../shared/dice";
import type { LogView } from "../../shared/view";
import { hash } from "../ink/ink";
import { dieSprite } from "../ui/dice";
import { Btn, Cutout, Paper } from "../ui/kit";
import { LogLines, groupLog } from "./Log";
import { useTable } from "./ctx";

const shake = (e: MouseEvent<HTMLElement>) => {
  const b = e.currentTarget;
  b.classList.remove("shake");
  void b.offsetWidth;
  b.classList.add("shake");
};

function Die({ sides, size = 40 }: { sides: number; size?: number }) {
  const { roll } = useTable();
  return (
    <button type="button" title={`Rolar 1d${sides}`} onClick={(e) => (shake(e), roll({ formula: `1d${sides}`, label: "Rolagem" }))} className="flex min-w-11 flex-1 flex-col items-center rounded-[4px] pt-1 pb-0.5 transition-transform hover:-translate-y-1">
      <Cutout sprite={dieSprite(sides)} id={`d${sides}`} h={size} />
      <span className="font-hand text-sm leading-tight font-semibold text-white">d{sides}</span>
    </button>
  );
}

/** O dado da mesa. Com vantagem ou desvantagem são dois, e dá para ver antes de rolar. */
function D20({ size }: { size: number }) {
  const { roll, advantage } = useTable();
  const two = advantage !== "normal";
  return (
    <button
      type="button"
      onClick={(e) => (shake(e), roll({ formula: "1d20", label: "Rolagem" }))}
      title={two ? `Rolar o d20 com ${advantage}` : "Rolar o d20"}
      aria-label={two ? `Rolar o d20 com ${advantage}` : "Rolar o d20"}
      className="relative z-10 grid shrink-0 place-items-center transition-transform hover:-translate-y-1"
      style={{ width: size + 8, height: size + 4 }}
    >
      {two && (
        <span className="absolute -rotate-[24deg]" style={{ translate: "-13px 1px" }}>
          <Cutout sprite={dieSprite(20)} id="d20" h={size - 8} />
        </span>
      )}
      <span className="col-start-1 row-start-1" style={{ translate: two ? "8px 0" : "0 0" }}>
        <Cutout sprite={dieSprite(20)} id="d20" h={size} />
      </span>
      <span aria-hidden className="col-start-1 row-start-1 font-title leading-none font-black text-pen" style={{ fontSize: size * 0.33, translate: two ? "8px 1px" : "0 1px", WebkitTextStroke: "4px #fbfcff", paintOrder: "stroke fill" }}>
        20
      </span>
    </button>
  );
}

/** Aba da tampa: aperta para o próximo d20, aperta de novo para voltar ao normal. */
function Flap({ kind, children }: { kind: Exclude<Advantage, "normal">; children: ReactNode }) {
  const { advantage, setAdvantage } = useTable();
  const on = advantage === kind;
  const good = kind === "vantagem";
  return (
    <button
      type="button"
      aria-pressed={on}
      title={`Próximo d20 com ${kind}`}
      onClick={() => setAdvantage(on ? "normal" : kind)}
      className={`flex min-h-9 items-center justify-center gap-0.5 border-[1.6px] px-2 font-hand text-sm font-semibold ${good ? "rounded-r-[7px]" : "rounded-l-[7px]"} ${on ? (good ? "border-pen bg-marker text-pen" : "border-pen bg-red text-white") : "border-white/45 text-white hover:border-white hover:bg-white/10"}`}
    >
      {children}
    </button>
  );
}

function Formula({ className = "" }: { className?: string }) {
  const { roll } = useTable();
  const [formula, setFormula] = useState("");
  const [bad, setBad] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!formula.trim()) return;
    if (!parseFormula(formula) || !/d/i.test(formula)) return setBad(true);
    roll({ formula, label: "Rolagem" });
    setFormula("");
  };
  return (
    <form onSubmit={submit} className={`flex gap-1 ${className}`}>
      <input
        id="formula"
        className={`field field-sm w-20 min-w-0 flex-1 ${bad ? "border-red" : ""}`}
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
  );
}

const DESV = (
  <>
    <ChevronsDown size={15} strokeWidth={2.8} aria-hidden /> desv.
  </>
);
const VANT = (
  <>
    vant. <ChevronsUp size={15} strokeWidth={2.8} aria-hidden />
  </>
);

type TrayProps = {
  /** Largura livre. Sem lugar ao lado da bandeja, a tira do diário sobe para o canto, onde o mapa em losango não chega. */
  span: number;
  /** Barra de celular no lugar da bandeja inteira; `low` tira também a linha do diário. */
  slim: boolean;
  low: boolean;
  onLog: () => void;
  onSheet: () => void;
  sheetName: string;
  pointing: boolean;
  setPointing: (on: boolean) => void;
  /** Sem largura de sobra, o bilhete da vez ocupa o lugar da linha do diário. */
  busy: boolean;
};

/** A tampa da caixa, com os dados dentro, e a tira com o que acabou de acontecer. */
export function DiceTray({ span, slim, low, onLog, onSheet, sheetName, pointing, setPointing, busy }: TrayProps) {
  const { log } = useTable();
  const wide = span >= 900;
  const [more, setMore] = useState(false);
  const last = groupLog(log).slice(slim ? -1 : wide ? -3 : -2);

  const ticker = (
    <button type="button" onClick={onLog} className={`strip pointer-events-auto min-w-0 px-3 py-1.5 text-left hover:bg-paper-2 ${wide ? "h-[78px] max-w-[400px] flex-1" : slim ? "w-full" : "absolute bottom-full left-0 mb-2 w-[min(300px,40%)]"}`} title="Abrir o diário (J)" aria-label="Últimas linhas do diário. Abrir o diário completo.">
      <div className={`flex flex-col justify-end overflow-hidden text-[0.92rem] ${wide ? "h-full" : ""}`} aria-live="polite">
        {last.length ? <LogLines groups={last} brief /> : <span className="text-graphite">O que acontecer na mesa aparece aqui.</span>}
      </div>
    </button>
  );

  if (slim)
    return (
      <div className={`mx-auto flex w-full flex-col gap-1.5 ${low ? "max-w-[min(600px,calc(100%-104px))]" : "max-w-[600px]"}`}>
        {!low && !busy && ticker}
        {more && (
          <div className="tray animate-drop-in pointer-events-auto">
            <div className="tray-felt flex flex-col gap-2 p-2">
              <div className="flex">
                {[4, 6, 8, 10, 12, 100].map((s) => (
                  <Die key={s} sides={s} size={38} />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <div className="flex gap-1">
                  <Flap kind="desvantagem">{DESV}</Flap>
                  <Flap kind="vantagem">{VANT}</Flap>
                </div>
                <Formula className="min-w-0 flex-1" />
              </div>
            </div>
          </div>
        )}
        <nav className="tray pointer-events-auto !p-[5px]" aria-label="Dados e caderno">
          <div className={`tray-felt grid grid-cols-[1fr_1fr_72px_1fr_1fr] items-center ${low ? "h-[44px]" : "h-[58px]"}`}>
            <Dock flat={low} label={sheetName} icon={<BookOpen size={21} strokeWidth={2.2} />} onClick={onSheet} />
            <Dock flat={low} label="Dados" on={more} icon={<Dices size={21} strokeWidth={2.2} />} onClick={() => setMore(!more)} />
            <span className="grid place-items-center">
              <span className={low ? "-mt-3" : "-mt-7"}>
                <D20 size={low ? 54 : 70} />
              </span>
            </span>
            <Dock flat={low} label="Diário" icon={<ScrollText size={21} strokeWidth={2.2} />} onClick={onLog} />
            <Dock flat={low} label="Olha aqui" on={pointing} icon={<Pointer size={21} strokeWidth={2.2} />} onClick={() => setPointing(!pointing)} />
          </div>
        </nav>
      </div>
    );

  return (
    <div className="relative flex w-full items-end justify-center gap-3">
      {(wide || !busy) && ticker}
      <div className="tray pointer-events-auto w-full max-w-[676px] shrink-0">
        <div className="tray-felt flex h-[64px] items-center gap-0.5 px-1.5">
          {[4, 6, 8].map((s) => (
            <Die key={s} sides={s} size={36} />
          ))}
          <div className="mx-1 flex shrink-0 items-center">
            <Flap kind="desvantagem">{DESV}</Flap>
            <span className="-mx-1 -mt-5">
              <D20 size={72} />
            </span>
            <Flap kind="vantagem">{VANT}</Flap>
          </div>
          {[10, 12, 100].map((s) => (
            <Die key={s} sides={s} size={36} />
          ))}
          <Formula className="ml-1 w-[138px] shrink-0" />
        </div>
      </div>
    </div>
  );
}

/** `flat`: deitado, o nome vai ao lado do desenho, para a tampa ficar baixa. */
function Dock({ label, icon, onClick, on, flat }: { label: string; icon: ReactNode; onClick: () => void; on?: boolean; flat: boolean }) {
  return (
    <button type="button" onClick={onClick} {...(on === undefined ? {} : { "aria-pressed": on })} className={`flex h-full min-w-0 items-center justify-center font-hand text-[0.78rem] leading-none font-semibold ${flat ? "gap-1.5" : "flex-col gap-0.5"} ${on ? "text-marker" : "text-white"}`}>
      {icon}
      <span className="max-w-full truncate">{label}</span>
    </button>
  );
}

/* ---------- os dados caindo ---------- */

type Throw = { key: number; line: LogView; dice: { sides: number; value: number; kept: boolean }[]; more: number; slot: number };
const SHOWN = 7;

/** Todo mundo vê os dados de todo mundo. Nunca fica na frente de um clique. `low`: deitado, em pé um sobre o outro iriam parar atrás do varal. */
export function DiceFall({ low }: { low: boolean }) {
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
    <div className="pointer-events-none absolute inset-x-0 bottom-[var(--hand,0px)] z-10 h-56 overflow-hidden" aria-hidden>
      {throws.map((t) => (
        <div key={t.key} className={`absolute bottom-3 flex w-max -translate-x-1/2 items-center ${low ? "gap-2" : "flex-col"}`} style={{ left: `${window.innerWidth < 860 ? 50 : [50, 27, 73][t.slot]}%` }}>
          <div className={low ? "" : "mb-1"} style={{ animation: "land .2s .62s ease-out both" }}>
            <Paper seed={t.key} className={`flex w-max items-center gap-3 px-4 py-1 ${throws.length > 1 && window.innerWidth >= 860 ? "max-w-[232px]" : "max-w-[min(440px,calc(100vw-1.5rem))]"}`}>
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
                    } as CSSProperties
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
