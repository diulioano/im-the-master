/** A mesa de verdade, sem servidor, com troca de lugar entre três pessoas: a demonstração avulsa e a mesa de treino do site. */
import { useEffect, useMemo, useState } from "react";
import { CAST, LocalRoom, LocalTable } from "./net/local";
import { TableScreen } from "./table/TableScreen";
import { Logo } from "./ui/Logo";

export function Demo({ name = "Demonstração", onLeave }: { name?: string; onLeave?: () => void }) {
  const [who, setWho] = useState(CAST[0]!.id);
  const room = useMemo(() => new LocalRoom(), []);
  const [seat, setSeat] = useState<{ who: string; client: LocalTable } | null>(null);
  useEffect(() => {
    const client = new LocalTable(room, who);
    setSeat({ who, client });
    return () => client.close();
  }, [room, who]);
  const narrow = window.innerWidth < 1180;
  if (!seat) return null;
  return (
    <TableScreen
      key={seat.who}
      client={seat.client}
      {...(onLeave ? { onLeave } : {})}
      banner={
        <div className="pointer-events-auto flex items-center justify-between gap-x-5 sm:justify-start">
          <Logo size={window.innerWidth < 640 ? 21 : 26} inline />
          <div role="group" aria-label="Sentar no lugar de" className="flex items-center gap-1 rounded-[4px] bg-desk/85 px-1.5 sm:gap-1.5">
            <span className="chalk mr-0.5 font-hand font-semibold sm:mr-1">{narrow ? "Você é" : `${name}. Você é`}</span>
            {CAST.map((p) => (
              <button key={p.id} type="button" aria-pressed={who === p.id} onClick={() => setWho(p.id)} title={p.label} className={`px-1.5 py-0.5 font-hand sm:px-2.5 font-semibold ${who === p.id ? "bg-marker text-pen" : "chalk underline decoration-desk-line underline-offset-4 hover:decoration-marker"}`}>
                {p.name} <span className={narrow ? "sr-only" : "font-normal"}>({p.label})</span>
              </button>
            ))}
          </div>
        </div>
      }
    />
  );
}
