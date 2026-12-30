/** Bilhetes: o mestre escreve para uma pessoa só, e ela responde só para o mestre. */
import { useState } from "react";
import type { LogView, View } from "../../shared/view";
import { Btn, Paper, Tape } from "../ui/kit";
import { useTable } from "./ctx";

export const letterTitle = (line: LogView, you: string): string => (line.note!.from === you ? `Bilhete para ${line.note!.name}` : `Bilhete de ${line.who}`);

/** Até quando esta pessoa já leu, neste aparelho. Bilhete mandado entre uma sessão e outra espera por ela. */
export function useRead(key: string): [number, (at: number) => void] {
  const [at, setAt] = useState(() => {
    try {
      return Number(localStorage.getItem(key)) || 0;
    } catch {
      return 0;
    }
  });
  return [
    at,
    (next) => {
      setAt(next);
      try {
        localStorage.setItem(key, String(next));
      } catch {
        /* Volta a aparecer na próxima vez: melhor que sumir. */
      }
    },
  ];
}

export type Mail = { unread: LogView[]; keep: (line: LogView) => void };
/** Mora na tela, e não no papel: a aba também precisa saber que tem bilhete esperando. */
export function useMail(view: View, log: LogView[]): Mail {
  const { userId } = view.you;
  const [read, setRead] = useRead(`mesa:bilhetes:${view.table.id}:${userId}`);
  return { unread: log.filter((l) => l.note?.to === userId && l.at > read), keep: (line) => setRead(line.at) };
}

export function Letters({ mail: { unread, keep } }: { mail: Mail }) {
  const { view, writeTo } = useTable();
  const { userId } = view.you;
  const [first] = unread;
  if (!first) return null;
  return (
    <Paper key={first.id} data-called={letterTitle(first, userId)} seed={first.at % 90} graph className="animate-drop-in pointer-events-auto mt-2 w-[min(420px,100%)] px-5 pt-5 pb-3" role="status">
      <Tape className="-top-3 left-1/2 -translate-x-1/2 -rotate-2" />
      <p className="font-hand font-semibold text-pen">
        {letterTitle(first, userId)} <span className="font-normal text-graphite">Só você lê.</span>
      </p>
      <p className="mt-1 max-h-48 overflow-y-auto text-[1.05rem] leading-relaxed whitespace-pre-wrap">{first.text}</p>
      <div className="mt-2.5 flex items-center gap-3">
        <Btn small look="main" onClick={() => keep(first)}>
          Guardar
        </Btn>
        <button type="button" className="link text-sm" onClick={() => (keep(first), writeTo(first.note!.from))}>
          Responder
        </button>
        {unread.length > 1 && <span className="ml-auto text-sm text-graphite">mais {unread.length - 1} para ler</span>}
      </div>
    </Paper>
  );
}
