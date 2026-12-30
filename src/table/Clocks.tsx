/** Relógio de perigo: um círculo em fatias que enche à vista da mesa. */
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Eye, EyeOff, Minus, Plus, Trash2 } from "lucide-react";
import type { Clock } from "../../shared/room";
import { Btn } from "../ui/kit";
import { play } from "../ui/sound";
import { useTable } from "./ctx";

const at = (k: number, n: number, r: number): string => {
  const a = (k / n) * Math.PI * 2 - Math.PI / 2;
  return `${(24 + Math.cos(a) * r).toFixed(2)} ${(24 + Math.sin(a) * r).toFixed(2)}`;
};

export function Dial({ clock, size }: { clock: Clock; size: number }) {
  const id = useId();
  const full = clock.filled === clock.size;
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden className="shrink-0">
      <defs>
        <pattern id={id} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
          <rect width="5" height="5" fill={full ? "#e2434b" : "#f3a7a9"} />
          <path d="M1.500 0V5" stroke="#c81e27" strokeWidth="2.200" />
        </pattern>
      </defs>
      <circle cx="24" cy="24" r="20.500" fill="#fbfcff" />
      {Array.from({ length: clock.filled }, (_, k) => (
        <path key={k} d={`M24 24 L${at(k, clock.size, 20.5)} A20.5 20.5 0 0 1 ${at(k + 1, clock.size, 20.5)} Z`} fill={`url(#${id})`} />
      ))}
      {Array.from({ length: clock.size }, (_, k) => (
        <path key={k} d={`M24 24 L${at(k, clock.size, 20.5)}`} stroke="#1b2f8f" strokeWidth="1.700" strokeLinecap="round" />
      ))}
      <path d="M24 3.200C35.800 2.800 45 12.400 44.700 24.300 44.500 35.800 35.200 45 23.800 44.700 12.300 44.500 3.100 35.400 3.300 23.900 3.500 12.500 12.600 3.700 24.600 3.400" fill="none" stroke="#1b2f8f" strokeWidth="2.600" strokeLinecap="round" strokeDasharray={clock.hidden ? "5 4" : undefined} />
    </svg>
  );
}

/** No canto da mesa. O mestre avança com um clique ali mesmo. */
export function Clocks({ slim }: { slim: boolean }) {
  const { view, gm, run } = useTable();
  const { clocks } = view;
  const was = useRef(new Map(clocks.map((c) => [c.id, c.filled])));
  useEffect(() => {
    const moved = clocks.filter((c) => (was.current.get(c.id) ?? 0) < c.filled && was.current.has(c.id));
    if (moved.length && !document.hidden) play(moved.some((c) => c.filled === c.size) ? "queda" : "tique");
    was.current = new Map(clocks.map((c) => [c.id, c.filled]));
  }, [clocks]);
  if (!clocks.length) return null;
  return (
    <ul className="pointer-events-none flex flex-col items-end gap-1" aria-label="Relógios de perigo">
      {clocks.map((c) => {
        const full = c.filled === c.size;
        const label = `${c.name}: ${c.filled} de ${c.size}${c.hidden ? ", só você vê" : ""}`;
        const body = (
          <>
            <span key={c.filled} className={full ? "shake" : ""}>
              <Dial clock={c} size={slim ? 34 : 44} />
            </span>
            <span className={`leading-[1.05] font-hand font-semibold break-words ${full ? "text-red" : "text-pen"} ${slim ? "max-w-[78px] text-[0.76rem]" : "max-w-[104px] text-[0.84rem]"}`}>
              {c.name}
              {c.hidden && <span className="block text-xs font-normal text-graphite">só você vê</span>}
            </span>
          </>
        );
        const box = `strip pointer-events-auto flex items-center gap-1.5 py-0.5 pr-2.5 pl-1 ${full ? "!bg-[#fff0ef]" : ""}`;
        return (
          <li key={c.id}>
            {gm && !full ? (
              <button type="button" className={`${box} hover:!bg-marker`} aria-label={`${label}. Avançar`} title={`${label}. Clique para avançar.`} onClick={() => void run({ t: "relogio.editar", clockId: c.id, filled: c.filled + 1 })}>
                {body}
              </button>
            ) : (
              <div className={box} role="img" aria-label={label} title={label}>
                {body}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

const SIZES = [4, 6, 8] as const;

/** No caderno: criar, corrigir, esconder e apagar. */
export function ClockShelf() {
  const { view, run } = useTable();
  const [name, setName] = useState("");
  const [size, setSize] = useState<Clock["size"]>(6);
  const [hidden, setHidden] = useState(false);
  const add = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim()) void run({ t: "relogio.criar", name, size, hidden }).then((ok) => ok && (setName(""), setHidden(false)));
  };
  const edit = (c: Clock, change: { filled?: number; hidden?: boolean }) => void run({ t: "relogio.editar", clockId: c.id, ...change });
  const small = "grid size-7 shrink-0 place-items-center text-pen disabled:opacity-35";
  return (
    <section>
      <h2 className="mt-6 mb-1 text-[1.6rem] text-pen">Relógio de perigo</h2>
      <ul>
        {view.clocks.map((c) => (
          <li key={c.id} className="flex items-center gap-1 border-b border-grid py-1.5">
            <Dial clock={c} size={34} />
            <span className="min-w-0 flex-1 truncate px-1 text-[0.95rem] font-semibold" title={c.name}>
              {c.name}
            </span>
            <button type="button" className={`${small} hover:text-red`} aria-label={`Voltar ${c.name}`} title="Voltar uma fatia" disabled={!c.filled} onClick={() => edit(c, { filled: c.filled - 1 })}>
              <Minus size={17} strokeWidth={2.8} />
            </button>
            <button type="button" className={`${small} hover:text-red`} aria-label={`Avançar ${c.name}`} title="Encher uma fatia" disabled={c.filled === c.size} onClick={() => edit(c, { filled: c.filled + 1 })}>
              <Plus size={17} strokeWidth={2.8} />
            </button>
            <button type="button" className={`${small} hover:text-red`} aria-pressed={!c.hidden} aria-label={`${c.hidden ? "Mostrar" : "Esconder"} ${c.name}`} title={c.hidden ? "Só você vê. Clique para mostrar à mesa." : "À vista da mesa. Clique para esconder."} onClick={() => edit(c, { hidden: !c.hidden })}>
              {c.hidden ? <EyeOff size={17} strokeWidth={2.5} /> : <Eye size={17} strokeWidth={2.5} />}
            </button>
            <button type="button" className={`${small} !text-pen-soft hover:!text-red`} aria-label={`Apagar ${c.name}`} title="Apagar o relógio" onClick={() => void run({ t: "relogio.apagar", clockId: c.id })}>
              <Trash2 size={15} strokeWidth={2.4} />
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="mt-2 grid grid-cols-[1fr_auto] items-center gap-2">
        <input className="field field-sm min-w-0" aria-label="O que está para acontecer" placeholder="O gelo está cedendo" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
        <select className="field field-sm !w-auto" aria-label="Fatias" value={size} onChange={(e) => setSize(Number(e.target.value) as Clock["size"])}>
          {SIZES.map((n) => (
            <option key={n} value={n}>
              {n} fatias
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 accent-pen" checked={hidden} onChange={(e) => setHidden(e.target.checked)} />
          Só eu vejo
        </label>
        <Btn small type="submit" disabled={!name.trim()}>
          Criar
        </Btn>
      </form>
    </section>
  );
}
