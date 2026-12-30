/** Reagir sem abrir o microfone: figurinha no próprio papel e a mão levantada. */
import { useEffect, useRef, useState } from "react";
import { Hand, Smile } from "lucide-react";
import { STICKERS, STICKER_IDS, type StickerId } from "../../shared/view";
import { Btn, Cutout, Paper } from "../ui/kit";
import { play } from "../ui/sound";
import { STICKER_ART } from "../ui/stickers";
import type { TableClient } from "../net/table";
import { useTable, type TableCtx } from "./ctx";

export const STICK_MS = 4200;

/** As figurinhas que chegaram. Uma por pessoa: a nova cobre a anterior. */
export function useStickers(client: TableClient): TableCtx["stickers"] {
  const [stuck, setStuck] = useState<Record<string, { id: StickerId; key: number }>>({});
  const n = useRef(0);
  useEffect(
    () =>
      client.onSticker((userId, id) => {
        const key = ++n.current;
        if (!document.hidden) play("cola");
        setStuck((old) => ({ ...old, [userId]: { id, key } }));
        setTimeout(() => setStuck((old) => (old[userId]?.key === key ? Object.fromEntries(Object.entries(old).filter(([k]) => k !== userId)) : old)), STICK_MS);
      }),
    [client],
  );
  return stuck;
}

export const Sticker = ({ id, h }: { id: StickerId; h: number }) => <Cutout sprite={STICKER_ART[id]} id={`fig-${id}`} h={h} />;

export function Reactions({ slim }: { slim: boolean }) {
  const { client, view, run } = useTable();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const up = view.hands.includes(view.you.userId);
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && (e.stopPropagation(), setOpen(false), box.current?.querySelector("button")?.focus());
    document.addEventListener("pointerdown", out);
    document.addEventListener("keydown", esc, true);
    return () => {
      document.removeEventListener("pointerdown", out);
      document.removeEventListener("keydown", esc, true);
    };
  }, [open]);
  return (
    <div ref={box} className="relative">
      <Btn small aria-pressed={open || up} aria-expanded={open} aria-label={up ? "Reagir. Sua mão está levantada" : "Reagir"} title="Colar uma figurinha no seu papel ou pedir a palavra" onClick={() => setOpen(!open)}>
        {up ? <Hand size={17} strokeWidth={2.5} /> : <Smile size={17} strokeWidth={2.5} />}
      </Btn>
      {open && (
        <Paper seed={71} className={`animate-drop-in absolute top-full right-0 z-40 mt-3 p-3 ${slim ? "w-[248px]" : "w-[264px]"}`}>
          <div className="grid grid-cols-4 gap-1">
            {STICKER_IDS.map((id) => (
              <button key={id} type="button" className="roll grid h-14 place-items-center" aria-label={STICKERS[id]} title={STICKERS[id]} onClick={() => (client.stick(id), setOpen(false))}>
                <Sticker id={id} h={44} />
              </button>
            ))}
          </div>
          {view.you.role === "jogador" && (
            <Btn small look={up ? "plain" : "main"} className="mt-2.5 w-full" onClick={() => void run({ t: "mao", up: !up }).then((ok) => ok && setOpen(false))}>
              <Hand size={16} strokeWidth={2.5} /> {up ? "Abaixar a mão" : "Quero falar"}
            </Btn>
          )}
        </Paper>
      )}
    </div>
  );
}

/** De quem não tem papel no varal agora: o mestre, quem ainda não criou personagem, todos no celular deitado. */
export function LooseStickers({ hung }: { hung: ReadonlySet<string> }) {
  const { view, stickers } = useTable();
  const loose = Object.entries(stickers).filter(([userId]) => !hung.has(userId));
  const name = (userId: string) => view.table.members.find((m) => m.userId === userId)?.name ?? "Alguém";
  return (
    <div className="flex flex-wrap justify-center gap-2" role="status">
      <span className="sr-only">{Object.entries(stickers).map(([userId, { id }]) => `${name(userId)}: ${STICKERS[id]}`).join(". ")}</span>
      {loose.map(([userId, { id, key }]) => (
        <div key={key} style={{ animation: `stick ${STICK_MS}ms both` }}>
          <Paper seed={(key % 40) + 3} className="flex items-center gap-2 px-3 py-1.5">
            <Sticker id={id} h={40} />
            <span aria-hidden className="font-hand font-semibold text-pen">
              {name(userId)}
            </span>
          </Paper>
        </div>
      ))}
    </div>
  );
}

/** O mestre vê a fila; atender abaixa a mão. */
export function HandsUp() {
  const { view, gm, run } = useTable();
  const queue = view.hands.flatMap((id) => view.table.members.find((m) => m.userId === id) ?? []);
  const count = useRef(queue.length);
  useEffect(() => {
    if (gm && queue.length > count.current) play("sinal");
    count.current = queue.length;
  }, [gm, queue.length]);
  const [first, ...rest] = queue;
  if (!gm || !first) return null;
  return (
    <Paper data-called={`${first.name} quer falar`} seed={33} className="animate-drop-in pointer-events-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 px-4 py-2" role="status">
      <Hand size={18} strokeWidth={2.5} className="text-pen" aria-hidden />
      <span>
        <strong className="text-pen">{first.name}</strong> quer falar.{rest.length > 0 && <span className="text-graphite"> Depois: {rest.map((m) => m.name).join(", ")}.</span>}
      </span>
      <Btn small onClick={() => void run({ t: "mao", up: false, userId: first.userId })}>
        Passar a palavra
      </Btn>
    </Paper>
  );
}
