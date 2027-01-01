/** A Inspiração: o selo que o mestre dá num clique, e o d20 em que quem joga resolve gastar. */
import { useEffect, useRef, useState } from "react";
import type { SheetView } from "../../shared/view";
import { Btn, InkIcon } from "../ui/kit";
import { play } from "../ui/sound";
import { CloseX, Slip } from "./Notices";
import { useTable } from "./ctx";

/** Quem pode gastar daqui: o dono, e o mestre por uma peça que está no mapa. */
function useSpend(sheetId: string): { on: boolean; toggle: () => void } | null {
  const { view, gm, inspiring, setInspiring } = useTable();
  const sheet = view.sheets.find((s) => s.id === sheetId);
  if (!sheet?.inspired || (gm ? !view.tokens.some((t) => t.charId === sheetId) : sheet.ownerId !== view.you.userId || view.you.role !== "jogador")) return null;
  const on = inspiring === sheetId;
  return { on, toggle: () => setInspiring(on ? null : sheetId) };
}

/** Ao lado de um botão de rolar. Só existe para quem tem Inspiração guardada. `bare`: só a estrela. */
export function Spend({ sheetId, bare }: { sheetId: string; bare?: boolean }) {
  const spend = useSpend(sheetId);
  if (!spend) return null;
  const label = spend.on ? "Guardar a Inspiração" : "Usar a Inspiração";
  return (
    <Btn small className={bare ? "shrink-0 !px-2" : "shrink-0 !gap-1.5"} aria-pressed={spend.on} aria-label={label} title={spend.on ? "O próximo d20 gasta a Inspiração. Clique para guardar." : "Vantagem no próximo d20"} onClick={spend.toggle}>
      <InkIcon name="estrela" size={18} /> {!bare && "Inspiração"}
    </Btn>
  );
}

/** Na ficha: o selo, o que ele vale e o botão. */
export function InspirationSeal({ sheet }: { sheet: SheetView }) {
  const { gm, run } = useTable();
  const spend = useSpend(sheet.id);
  const give = (on: boolean) => void run({ t: "inspirar", sheetId: sheet.id, on });
  if (!sheet.inspired)
    return gm ? (
      <p className="mt-3">
        <Btn small onClick={() => give(true)} title="Vantagem num d20, quando a pessoa quiser">
          <InkIcon name="estrela" size={18} /> Dar Inspiração
        </Btn>
      </p>
    ) : null;
  return (
    <section className="mt-3.5 flex items-center gap-2.5" aria-label="Inspiração">
      <InkIcon name="estrela" size={34} className="-rotate-6 shrink-0" />
      <p className="min-w-0 flex-1 leading-tight">
        <strong className="text-pen">Tem Inspiração.</strong> <span className="text-sm text-graphite">{spend?.on ? "O próximo d20 sai com ela." : "Vale vantagem num d20."}</span>
      </p>
      {spend && (
        <Btn small aria-pressed={spend.on} onClick={spend.toggle}>
          {spend.on ? "Guardar" : "Usar"}
        </Btn>
      )}
      {gm && <CloseX onClick={() => give(false)} label="Recolher a Inspiração" />}
    </section>
  );
}

/** O mestre deu: o papel diz na hora o que se ganhou. */
export function InspirationCall() {
  const { view } = useTable();
  const mine = view.you.role === "jogador" ? view.sheets.find((s) => s.ownerId === view.you.userId) : undefined;
  const has = mine?.inspired === true;
  const had = useRef(has);
  const [fresh, setFresh] = useState(false);
  useEffect(() => {
    if (has && !had.current) {
      setFresh(true);
      play("cola");
    }
    if (!has) setFresh(false);
    had.current = has;
  }, [has]);
  if (!mine || !has || !fresh) return null;
  return (
    <Slip seed={37} ms={14_000} onDone={() => setFresh(false)}>
      <InkIcon name="estrela" size={30} />
      <span>
        <strong className="text-pen">{mine.data.name}</strong> ganhou Inspiração: vantagem num d20, quando você quiser.
      </span>
    </Slip>
  );
}
