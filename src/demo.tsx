/** A mesa de verdade, sem servidor, com troca de lugar entre três pessoas e a TV: a demonstração avulsa e a mesa de treino do site. */
import { useEffect, useMemo, useState } from "react";
import { CAST, LocalRoom, LocalTable } from "./net/local";
import { StageScreen } from "./table/Stage";
import { TableScreen } from "./table/TableScreen";
import { Logo } from "./ui/Logo";

/** A tela da mesa ocupa um lugar como os outros: é o mesmo mapa, visto da TV. */
const STAGE = "tela";

export function Demo({ name = "Demonstração", onLeave }: { name?: string; onLeave?: () => void }) {
  const [who, setWho] = useState(CAST[0]!.id);
  const room = useMemo(() => new LocalRoom(), []);
  const [seat, setSeat] = useState<{ who: string; client: LocalTable } | null>(null);
  useEffect(() => {
    const client = who === STAGE ? new LocalTable(room, CAST[0]!.id, { stage: true }) : new LocalTable(room, who);
    setSeat({ who, client });
    return () => client.close();
  }, [room, who]);
  const narrow = window.innerWidth < 1180;
  if (!seat) return null;
  const seats = [...CAST.map((p) => ({ ...p, short: false })), { id: STAGE, name: "TV", label: "a tela da mesa, para todos olharem juntos", short: true }];
  const banner = (
    <div className="pointer-events-auto flex items-center justify-between gap-x-5 sm:justify-start">
      <Logo size={window.innerWidth < 640 ? 21 : 26} inline />
      <div role="group" aria-label="Sentar no lugar de" className="flex items-center gap-1 rounded-[4px] bg-desk/85 px-1.5 sm:gap-1.5">
        <span className="chalk mr-0.5 font-hand font-semibold whitespace-nowrap max-sm:sr-only sm:mr-1">{narrow ? "Você é" : `${name}. Você é`}</span>
        {seats.map((p) => (
          <button key={p.id} type="button" aria-pressed={who === p.id} onClick={() => setWho(p.id)} title={p.label} className={`px-1.5 py-0.5 font-hand font-semibold whitespace-nowrap sm:px-2 ${who === p.id ? "bg-marker text-pen" : "chalk underline decoration-desk-line underline-offset-4 hover:decoration-marker"}`}>
            {p.name} <span className={narrow || p.short ? "sr-only" : "font-normal"}>({p.label})</span>
          </button>
        ))}
      </div>
    </div>
  );
  if (seat.who === STAGE) return <StageScreen client={seat.client} banner={banner} />;
  return <TableScreen key={seat.who} client={seat.client} onStage={() => setWho(STAGE)} {...(onLeave ? { onLeave } : {})} banner={banner} />;
}
