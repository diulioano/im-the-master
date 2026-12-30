import { Btn, Cutout, Paper } from "../ui/kit";
import { useTable } from "./ctx";

/** A ordem do combate, em pé numa fila de recortes. Só existe durante o combate. */
export function TurnStrip() {
  const { view, gm, run, select } = useTable();
  const { turn, tokens } = view;
  if (!turn) return null;
  const order = turn.order.flatMap((e) => {
    const t = tokens.find((q) => q.id === e.tokenId);
    return t ? [{ ...e, t }] : [];
  });
  return (
    <Paper seed={61} className="animate-drop-in pointer-events-auto flex max-w-full items-end gap-3 px-4 pt-2 pb-2" role="region" aria-label="Ordem de iniciativa">
      <span className="pb-1 text-center font-hand text-sm leading-none font-semibold text-pen">
        rodada
        <span className="block font-title text-4xl leading-none font-black">{turn.round}</span>
      </span>
      <ol className="flex min-w-0 items-end gap-1 overflow-x-auto">
        {order.map(({ t, init }) => {
          const now = t.id === turn.current;
          return (
            <li key={t.id} aria-current={now || undefined}>
              <button type="button" onClick={() => select([t.id])} title={`${t.name}, iniciativa ${init}`} className={`flex w-[62px] flex-col items-center px-1 pt-1 ${now ? "bg-marker" : "hover:bg-paper-2"} ${t.down ? "opacity-60" : ""}`}>
                {t.doll ? <Cutout of={t.doll} h={now ? 58 : 46} maxW={58} down={t.down} frame={now ? 1 : 0} /> : <Cutout look={t.look} h={now ? 58 : 46} maxW={58} down={t.down} />}
                <span className="w-full truncate text-center text-xs leading-tight font-semibold">{t.name}</span>
                <span className="text-xs text-graphite tabular-nums">{init}</span>
              </button>
            </li>
          );
        })}
        {turn.current === null && (
          <li className="flex w-20 flex-col items-center self-stretch bg-marker px-1 pt-2" aria-current>
            <span className="font-title text-4xl leading-none font-black text-pen">?</span>
            <span className="mt-auto text-center text-xs leading-tight font-semibold">vez de alguém que você não vê</span>
          </li>
        )}
      </ol>
      {gm && (
        <span className="flex shrink-0 flex-col gap-1">
          <Btn small look="main" onClick={() => void run({ t: "iniciativa.proximo" })} title="Passar a vez (N)">
            Próximo
          </Btn>
          <button type="button" className="link text-sm" onClick={() => void run({ t: "iniciativa.encerrar" })}>
            Encerrar
          </button>
        </span>
      )}
    </Paper>
  );
}
