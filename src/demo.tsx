/** A demonstração: a mesa de verdade, sem servidor, com troca de lugar entre três pessoas. */
import { useEffect, useMemo, useState } from "react";
import { CAST, LocalRoom, LocalTable } from "./net/local";
import { TableScreen } from "./table/TableScreen";
import { Logo } from "./ui/Logo";

export function Demo() {
  const [who, setWho] = useState(CAST[0]!.id);
  const room = useMemo(() => new LocalRoom(), []);
  const [seat, setSeat] = useState<{ who: string; client: LocalTable } | null>(null);
  useEffect(() => {
    const client = new LocalTable(room, who);
    setSeat({ who, client });
    return () => client.close();
  }, [room, who]);
  if (!seat) return null;
  return (
    <TableScreen
      key={seat.who}
      client={seat.client}
      banner={
        <div className="pointer-events-auto flex flex-wrap items-center gap-x-5 gap-y-1">
          <Logo size={26} inline />
          <div role="group" aria-label="Sentar no lugar de" className="flex flex-wrap items-center gap-1.5">
            <span className="chalk mr-1 font-hand font-semibold">Demonstração. Você é</span>
            {CAST.map((p) => (
              <button key={p.id} type="button" aria-pressed={who === p.id} onClick={() => setWho(p.id)} className={`px-2.5 py-0.5 font-hand font-semibold ${who === p.id ? "bg-marker text-pen" : "chalk underline decoration-mat-line underline-offset-4 hover:decoration-marker"}`}>
                {p.name} <span className="font-normal">({p.label})</span>
              </button>
            ))}
          </div>
        </div>
      }
    />
  );
}
