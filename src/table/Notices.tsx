/** Papéis que aparecem no alto do mapa por um motivo só e somem sozinhos ou num clique. */
import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import { roomsAtDoor, type Room } from "../../shared/map";
import type { LogView, Signal, TokenView } from "../../shared/view";
import { Btn, Paper } from "../ui/kit";
import { useTable } from "./ctx";

export const CloseX = ({ onClick, label = "Dispensar" }: { onClick: () => void; label?: string }) => (
  <button type="button" aria-label={label} title={label} onClick={onClick} className="grid size-7 shrink-0 place-items-center text-pen hover:text-red">
    <X size={17} strokeWidth={2.6} />
  </button>
);

function Slip({ seed, ms, onDone, children }: { seed: number; ms?: number; onDone: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!ms) return;
    const t = setTimeout(onDone, ms);
    return () => clearTimeout(t);
  }, []);
  return (
    <Paper data-keep seed={seed} className="animate-drop-in pointer-events-auto flex items-center gap-2 px-4 py-2" role="status">
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5">{children}</div>
      <CloseX onClick={onDone} />
    </Paper>
  );
}

/** O engano se percebe na hora. Depois disto, o diário ainda desfaz. */
export function HpUndo({ lines, onDone }: { lines: LogView[]; onDone: () => void }) {
  const { undoHp } = useTable();
  const [one] = lines;
  const n = Math.abs(one!.delta ?? 0);
  return (
    <Slip seed={(n % 40) + 3} ms={10_000} onDone={onDone}>
      <span>
        {lines.length > 1 && one!.kind === "descanso" ? (
          `${lines.length} personagens: ${one!.text.includes("longo") ? "descanso longo" : "descanso curto"}.`
        ) : lines.length === 1 ? (
          <>
            <strong className="text-pen">{one!.who}</strong> {one!.text}
          </>
        ) : (
          `${lines.every((l) => l.delta === one!.delta) ? `${n} de ` : ""}${one!.delta! < 0 ? "dano" : "cura"} em ${lines.length} peças.`.replace(/^./, (c) => c.toUpperCase())
        )}
      </span>
      <Btn small onClick={() => undoHp(lines.map((l) => l.id))} title="Ctrl+Z">
        Desfazer
      </Btn>
    </Slip>
  );
}

/** A porta abriu: o que tem do outro lado só aparece se o mestre quiser. */
export function DoorOffer({ door, show, onDone }: { door: TokenView; show: (r: Room) => void; onDone: () => void }) {
  const { view } = useTable();
  const rooms = view.map ? roomsAtDoor(view.map, door.x, door.y) : [];
  if (!rooms.length) return null;
  return (
    <Slip seed={52} onDone={onDone}>
      <span>
        <strong className="text-pen">{door.name}</strong> aberta. Revelar:
      </span>
      {rooms.map((r) => (
        <Btn key={r.id} small look={rooms.length === 1 ? "main" : "plain"} onClick={() => (onDone(), show(r))}>
          {r.name}
        </Btn>
      ))}
      <button type="button" className="link text-sm" onClick={onDone}>
        Deixar coberto
      </button>
    </Slip>
  );
}

/** Cada um tem a própria vista: quem apontou pode estar olhando outro canto do mapa. */
export function FarSignal({ signal, go, onDone }: { signal: Signal; go: () => void; onDone: () => void }) {
  return (
    <Slip seed={38} ms={9000} onDone={onDone}>
      <span>
        <strong className="text-pen">{signal.who}</strong> apontou um lugar fora da sua tela.
      </span>
      <Btn small look="main" onClick={() => (onDone(), go())}>
        Ir ver
      </Btn>
    </Slip>
  );
}
