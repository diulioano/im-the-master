/** O roteiro de cada sala: o que se lê para a mesa e o que fica só com o mestre. */
import { useState } from "react";
import { ALOUD_MAX, ROOM_NOTES_MAX, type Room } from "../../shared/map";
import type { LogView } from "../../shared/view";
import { Btn } from "../ui/kit";
import { Slip } from "./Notices";
import { useDraft, useTable } from "./ctx";

/** O trecho já está no diário: dá para mandar de novo, mas não sem saber. */
export const wasRead = (log: readonly LogView[], aloud: string): boolean => log.some((l) => l.kind === "narracao" && l.text === aloud);

function ReadOut({ text, onSent }: { text: string; onSent?: () => void }) {
  const { run, log } = useTable();
  const [busy, setBusy] = useState(false);
  const again = wasRead(log, text);
  const send = async () => {
    setBusy(true);
    const ok = await run({ t: "narrar", text });
    setBusy(false);
    if (ok) onSent?.();
  };
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <Btn small look={again ? "plain" : "main"} disabled={busy} onClick={() => void send()}>
        {again ? "Mandar de novo" : "Mandar ao diário"}
      </Btn>
      {again && <span className="text-sm text-graphite">Já está no diário.</span>}
    </span>
  );
}

const SHEET = "field-sizing-content block w-full resize-y border-[1.6px] border-pen bg-paper px-3 py-1.5 leading-snug";

/** Aberta na lista de salas do caderno. Grava sozinho, como as anotações da ficha. */
export function RoomScript({ mapId, room: r }: { mapId: string; room: Room }) {
  const { run } = useTable();
  const save = (part: { name?: string; aloud?: string; notes?: string }) => run({ t: "sala.anotar", mapId, roomId: r.id, ...part });
  const name = useDraft(r.name, (v) => (v.trim() ? save({ name: v }) : Promise.resolve(true)));
  const aloud = useDraft(r.aloud ?? "", (v) => save({ aloud: v }));
  const notes = useDraft(r.notes ?? "", (v) => save({ notes: v }));
  return (
    <div className="flex flex-col gap-2.5 pt-1 pb-3 pl-[30px]">
      <label className="block">
        <span className="label text-sm">Nome da sala</span>
        <input className="field field-sm" maxLength={40} {...name} />
      </label>
      <label className="block">
        <span className="label text-sm">Para ler em voz alta</span>
        <textarea className={`${SHEET} min-h-16 italic`} maxLength={ALOUD_MAX} placeholder="O que o grupo vê da porta." {...aloud} />
      </label>
      {aloud.value.trim() && <ReadOut text={aloud.value.trim()} />}
      <label className="block">
        <span className="label text-sm">Só para você</span>
        <textarea className={`${SHEET} min-h-16`} maxLength={ROOM_NOTES_MAX} placeholder="Armadilha CD 14, quem está ali, o que dá para achar." {...notes} />
      </label>
    </div>
  );
}

/** A sala acabou de aparecer para os jogadores: é a hora de ler. */
export function RoomCall({ room: r, onDone }: { room: Room; onDone: () => void }) {
  return (
    <Slip seed={63} called={r.name} onDone={onDone}>
      <div className="max-w-[520px]">
        <p className="label text-sm">{r.name}, em voz alta</p>
        <p className="mt-0.5 mb-2 max-h-[30dvh] overflow-y-auto leading-snug whitespace-pre-wrap italic">{r.aloud}</p>
        <ReadOut text={r.aloud!} onSent={onDone} />
      </div>
    </Slip>
  );
}
