import { memo, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { formatMeters } from "../../shared/map";
import { signed } from "../../shared/dice";
import type { LogView } from "../../shared/view";
import { Btn } from "../ui/kit";
import { letterTitle } from "./Letters";
import { useTable } from "./ctx";

export type Group = { line: LogView; text: string };

/** Arrastar a peça em três pulos vira uma linha só. */
export function groupLog(log: LogView[]): Group[] {
  const out: (Group & { meters?: number })[] = [];
  for (const line of log) {
    const step = line.kind === "movimento" ? /^andou ([\d,]+) m\.$/.exec(line.text) : null;
    const meters = step ? Number(step[1]!.replace(",", ".")) : undefined;
    const prev = out.at(-1);
    if (meters !== undefined && prev?.meters !== undefined && prev.line.tokenId === line.tokenId) {
      prev.meters += meters;
      prev.text = `andou ${formatMeters(prev.meters)}.`;
      prev.line = line;
    } else out.push({ line, text: line.text, ...(meters !== undefined ? { meters } : {}) });
  }
  return out;
}

const time = (at: number): string => new Date(at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

const Line = memo(function Line({ line, text, brief }: { line: LogView; text: string; brief?: boolean | undefined }) {
  const { gm, selection, run, view, log, undone, undoHp } = useTable();
  const { roll } = line;
  const gone = undone.has(line.id);
  // Quem foi mirado na rolagem; sem alvo, quem estiver selecionado agora.
  const aimed = line.fx?.at ? view.tokens.filter((t) => t.id === line.fx!.at) : selection;
  const targets = gm && roll && !log.some((l) => l.of === line.id && !undone.has(l.id)) ? aimed.filter((t) => t.hp !== undefined && t.kind !== "objeto") : [];
  const heal = line.fx?.part === "cura";
  const canApply = !brief && roll && targets.length > 0 && roll.total > 0 && line.fx?.part !== "efeito" && !roll.dice.some((d) => d.sides === 20);
  const apply = (n: number) => void run({ t: "pv", tokenIds: targets.map((t) => t.id), delta: heal ? n : -n, of: line.id, ...(line.fx?.crit && !heal ? { crit: true } : {}) });

  if (line.kind === "sessao")
    return (
      <p className={brief ? "truncate" : "my-3 text-center"}>
        <span className="marked px-2 font-hand font-semibold text-pen">{text}</span>
      </p>
    );
  if (line.note)
    return (
      <p className={brief ? "truncate" : "my-2 border-[1.6px] border-dashed border-pen-soft bg-paper-2 px-3 py-1.5 leading-relaxed whitespace-pre-wrap"}>
        <span className="font-hand font-semibold text-pen">{letterTitle(line, view.you.userId)}:</span> {text}
        {!brief && <span className="ml-2 text-xs text-graphite tabular-nums">{time(line.at)}</span>}
      </p>
    );
  if (line.kind === "resumo")
    return (
      <p className={brief ? "truncate italic" : "my-2 border-l-4 border-pen-soft bg-paper-2 py-1.5 pr-2 pl-3 leading-relaxed whitespace-pre-wrap"}>
        <span className="font-hand font-semibold text-pen">{line.who}:</span> {text}
      </p>
    );
  if (line.kind === "narracao") return <p className={brief ? "truncate italic" : "my-2 border-l-4 border-marker py-0.5 pl-3 text-[1.02rem] leading-relaxed whitespace-pre-wrap"}>{text}</p>;
  return (
    <div className={brief ? "truncate" : "group py-1"}>
      <span className="font-semibold" style={{ color: line.color ? `color-mix(in oklab, ${line.color} 62%, #101840)` : "var(--color-pen)" }}>
        {line.who}
      </span>{" "}
      <span className={`${line.kind === "dano" ? "text-red" : line.kind === "cura" ? "text-ok" : ""} ${gone ? "line-through opacity-60" : ""}`}>
        {text}
        {roll && ": "}
      </span>
      {roll && (
        <span className="whitespace-nowrap">
          <span className="text-graphite">
            {roll.dice.slice(0, brief ? 6 : 20).map((d, i) => (
              <span key={i}>
                {i > 0 && (d.minus ? " − " : " ")}
                <span className={d.kept ? "" : "line-through opacity-70"}>{d.value}</span>
              </span>
            ))}
            {roll.dice.length > (brief ? 6 : 20) && " …"}
            {roll.mod !== 0 && ` ${signed(roll.mod)}`}
            {" = "}
          </span>
          <strong className={`text-[1.08em] ${roll.crit === "acerto" ? "marked px-1 text-pen" : roll.crit === "falha" ? "text-red" : "text-ink"}`}>{roll.total}</strong>
          {roll.crit && <span className={`ml-1.5 font-hand font-semibold ${roll.crit === "acerto" ? "text-pen" : "text-red"}`}>{roll.crit === "acerto" ? "20 natural!" : "1 natural"}</span>}
        </span>
      )}
      {gm && line.hint && <span className="ml-1.5 rounded-[2px] bg-paper-2 px-1 text-[0.82em] text-graphite">{line.hint}</span>}
      {line.secret && <span className="ml-1.5 rounded-[2px] bg-paper-2 px-1 text-[0.82em] text-graphite">só você vê</span>}
      {gone && <span className="ml-1.5 text-[0.82em] text-graphite">desfeito</span>}
      {!brief && <span className="ml-2 text-xs text-graphite tabular-nums">{time(line.at)}</span>}
      {!brief && view.undo.includes(line.id) && (
        <button type="button" className="link ml-2 text-xs opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(pointer:coarse)]:opacity-100" onClick={() => undoHp([line.id])}>
          Desfazer
        </button>
      )}
      {canApply && (
        <span className="mt-1 flex flex-wrap items-center gap-1.5 text-sm">
          {heal ? (
            <Btn small className="btn-heal" onClick={() => apply(roll.total)}>
              Curar {roll.total} em {targets.length === 1 ? targets[0]!.name : `${targets.length} peças`}
            </Btn>
          ) : (
            <>
              <Btn small look="red" onClick={() => apply(roll.total)}>
                Tirar {roll.total} de {targets.length === 1 ? targets[0]!.name : `${targets.length} peças`}
              </Btn>
              {roll.total > 1 && (
                <Btn small onClick={() => apply(Math.floor(roll.total / 2))}>
                  Metade ({Math.floor(roll.total / 2)})
                </Btn>
              )}
            </>
          )}
        </span>
      )}
    </div>
  );
});

export function LogLines({ groups, brief }: { groups: Group[]; brief?: boolean }) {
  return groups.map((g) => <Line key={g.line.id} line={g.line} text={g.text} brief={brief} />);
}

export function Diary() {
  const { log, gm, run, view, letterTo, setLetterTo } = useTable();
  const groups = useMemo(() => groupLog(log), [log]);
  const box = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const [text, setText] = useState("");
  useLayoutEffect(() => {
    const el = box.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [groups]);

  const { members } = view.table;
  const others = members.filter((m) => m.userId !== view.you.userId);
  // Quem espia como jogador não escreve: a caixa seria a do mestre.
  const to = gm ? (others.find((m) => m.userId === letterTo) ?? null) : view.you.role === "jogador" ? (members.find((m) => m.role === "mestre") ?? null) : null;
  const what = to ? `Bilhete para ${to.name}` : "Narrar para a mesa";
  const tell = async (e: FormEvent) => {
    e.preventDefault();
    if (text.trim() && (await run(to ? { t: "bilhete", to: to.userId, text } : { t: "narrar", text }))) setText("");
  };
  return (
    <div className="flex h-full flex-col">
      <div
        ref={box}
        className="min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-3"
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
        }}
      >
        {groups.length ? <LogLines groups={groups} /> : <p className="text-graphite">Rolagens, golpes e passos da sessão ficam anotados aqui.</p>}
      </div>
      {(gm || to) && (
        <form onSubmit={(e) => void tell(e)} className={`border-t-[1.5px] border-dashed border-grid px-5 py-3 ${to && gm ? "bg-paper-2" : ""}`}>
          {gm && others.length > 0 && (
            <label className="mb-1.5 flex items-center gap-2 text-sm">
              <span className="label text-sm">Para</span>
              <select className="field field-sm w-auto" value={to?.userId ?? ""} onChange={(e) => setLetterTo(e.target.value)}>
                <option value="">a mesa toda</option>
                {others.map((m) => {
                  const hero = view.sheets.find((s) => s.ownerId === m.userId)?.data.name;
                  return (
                    <option key={m.userId} value={m.userId}>
                      só {m.name}
                      {hero ? ` (${hero})` : ""}
                    </option>
                  );
                })}
              </select>
            </label>
          )}
          <div className="flex items-end gap-2">
            <textarea
              id="recado"
              className="field min-h-16 resize-none"
              rows={2}
              maxLength={600}
              placeholder={to ? `${what}. Mais ninguém lê.` : `${what}…`}
              aria-label={what}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && void tell(e)}
            />
            <Btn type="submit" small disabled={!text.trim()}>
              {to ? "Mandar" : "Narrar"}
            </Btn>
          </div>
        </form>
      )}
    </div>
  );
}
