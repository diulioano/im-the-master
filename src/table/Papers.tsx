/** Folhas avulsas: escrever, mostrar na mesa e reler depois. */
import { useId, useState, type FormEvent } from "react";
import { PAPER_LOOKS, PAPER_LOOK_IDS, PAPER_TEXT_MAX, PAPER_TITLE_MAX, artName, type Draft, type PaperLook } from "../../shared/papers";
import { MONSTERS, MONSTER_IDS, NPCS, NPC_IDS, PROPS, PROP_IDS } from "../../shared/srd";
import type { PaperView, View } from "../../shared/view";
import { Btn, Cutout, Dialog, Modal, cut } from "../ui/kit";
import { useRead } from "./Letters";
import { Slip } from "./Notices";
import { useTable } from "./ctx";

/* ---------- a folha ---------- */

const SEEDS: Record<PaperLook, number> = { carta: 14, pergaminho: 77, cartaz: 33, pedra: 91 };

/** A folha como ela é. O texto é de quem joga para ler, então nada aqui fala do site. */
export function Leaf({ paper: p, titleId }: { paper: Draft; titleId?: string }) {
  return (
    <article className={`leaf leaf-${p.look}`}>
      <span aria-hidden className="leaf-back">
        <i style={{ clipPath: cut(SEEDS[p.look], p.look === "pergaminho" ? 9 : p.look === "pedra" ? 14 : 3) }} />
      </span>
      <h2 id={titleId}>{p.title || "Sem título"}</h2>
      {p.art && <Cutout look={p.art} h={p.look === "cartaz" ? 168 : 104} maxW={260} className="mx-auto my-3 block" label={artName(p.art)} />}
      <p className="whitespace-pre-wrap">{p.text}</p>
    </article>
  );
}

/* ---------- ler ---------- */

/** Aberta para quem joga, a folha é só a folha. Para o mestre, vem com o que dá para fazer com ela. */
export function PaperReader({ paper: p, onEdit, onClose }: { paper: PaperView; onEdit: () => void; onClose: () => void }) {
  const { gm, run, staged } = useTable();
  const titleId = useId();
  const show = async (on: boolean) => {
    if (!(await run({ t: "folha.mostrar", paperId: p.id, on })) || !on) return;
    if (staged) void run({ t: "tela.por", paperId: p.id });
    onClose();
  };
  return (
    <Modal open onClose={onClose} aria-labelledby={titleId} className="m-auto max-w-[560px]">
      <div className="animate-drop-in flex max-h-[92dvh] flex-col">
        <div className="min-h-0 overflow-y-auto p-2">
          <Leaf paper={p} titleId={titleId} />
        </div>
        <div className="mx-2 mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 pb-2">
          {gm && (
            <>
              <Btn look={p.shown ? "plain" : "main"} onClick={() => void show(true)}>
                {p.shown ? "Mostrar de novo" : "Mostrar na mesa"}
              </Btn>
              {p.shown && (
                <Btn onClick={() => void show(false)} title="Os jogadores deixam de poder reler">
                  Recolher
                </Btn>
              )}
              <Btn onClick={onEdit}>Mudar</Btn>
              <Btn look="red" onClick={() => (void run({ t: "folha.apagar", paperId: p.id }), onClose())}>
                Apagar
              </Btn>
            </>
          )}
          <Btn onClick={onClose} data-autofocus>
            {gm ? "Fechar" : "Guardar"}
          </Btn>
        </div>
      </div>
    </Modal>
  );
}

/* ---------- escrever ---------- */

const EMPTY: Draft = { title: "", text: "", look: "carta" };
const byName = <T extends string>(ids: readonly T[], name: (id: T) => string) => [...ids].sort((a, b) => name(a).localeCompare(name(b), "pt-BR")).map((id) => <option key={id} value={id}>{name(id)}</option>);

export function PaperEditor({ paper, onClose, onSaved }: { paper?: PaperView | undefined; onClose: () => void; onSaved: () => void }) {
  const { run } = useTable();
  const first: Draft = paper ? { title: paper.title, text: paper.text, look: paper.look, ...(paper.art ? { art: paper.art } : {}) } : EMPTY;
  const [draft, setDraft] = useState(first);
  const [busy, setBusy] = useState(false);
  const textId = useId();
  const set = (part: Partial<Draft>) => setDraft((d) => ({ ...d, ...part }));
  const changed = JSON.stringify(first) !== JSON.stringify(draft);
  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const ok = await run({ t: "folha.salvar", ...(paper ? { paperId: paper.id } : {}), draft });
    setBusy(false);
    if (ok) onSaved();
  };
  return (
    <Dialog open onClose={onClose} title={paper ? "Mudar a folha" : "Folha avulsa"} seed={24} wide unsaved={changed && (draft.title || draft.text) ? "O que você escreveu ainda não foi guardado." : undefined}>
      <form onSubmit={(e) => void save(e)}>
        <div className="grid gap-x-7 gap-y-4 sm:grid-cols-2">
          <div className="flex flex-col gap-3">
            <label className="block">
              <span className="label mb-1 block">Título</span>
              <input className="field" data-autofocus maxLength={PAPER_TITLE_MAX} placeholder="Carta achada na bota do capitão" value={draft.title} onChange={(e) => set({ title: e.target.value })} />
            </label>
            <div>
              <p className="label mb-1">Feita de</p>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="De que a folha é feita">
                {PAPER_LOOK_IDS.map((look) => (
                  <Btn key={look} small aria-pressed={draft.look === look} onClick={() => set({ look })}>
                    {PAPER_LOOKS[look]}
                  </Btn>
                ))}
              </div>
            </div>
            <div>
              <label className="label mb-1 block" htmlFor={textId}>
                O que está escrito
              </label>
              <textarea id={textId} className="field field-sizing-content min-h-44 resize-y leading-normal" maxLength={PAPER_TEXT_MAX} value={draft.text} onChange={(e) => set({ text: e.target.value })} />
            </div>
            <label className="block">
              <span className="label mb-1 block">Desenho colado nela</span>
              <select
                className="field"
                value={draft.art ?? ""}
                onChange={(e) => {
                  const { art: _, ...rest } = draft;
                  setDraft({ ...rest, ...(e.target.value ? { art: e.target.value } : {}) });
                }}
              >
                <option value="">Nenhum</option>
                <optgroup label="Gente">{byName(NPC_IDS, (id) => NPCS[id])}</optgroup>
                <optgroup label="Monstros">{byName(MONSTER_IDS, (id) => MONSTERS[id].name)}</optgroup>
                <optgroup label="Objetos">{byName(PROP_IDS, (id) => PROPS[id])}</optgroup>
              </select>
            </label>
          </div>
          <div className="min-w-0">
            <p className="label mb-1">Como fica</p>
            <div className="bg-desk p-3">
              <Leaf paper={draft} />
            </div>
          </div>
        </div>
        <div data-foot className="sticky bottom-0 z-10 -mx-6 mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t-[1.6px] border-pen-soft bg-paper px-6 pt-3 pb-4">
          <Btn type="submit" look="main" disabled={busy || !draft.title.trim() || !draft.text.trim()}>
            Guardar
          </Btn>
          <span className="text-sm text-graphite">{paper?.shown ? "Quem já viu a folha passa a ver assim." : "Ninguém vê até você mostrar."}</span>
        </div>
      </form>
    </Dialog>
  );
}

/* ---------- no diário ---------- */

export function PaperList() {
  const { view, gm, openPaper } = useTable();
  const { papers } = view;
  return (
    <div className="h-full overflow-y-auto px-5 pt-3 pb-4">
      {gm && (
        <p className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <Btn small look="main" onClick={() => openPaper("nova")}>
            Escrever uma folha
          </Btn>
          {!papers.length && <span className="text-sm text-graphite">Carta, cartaz, enigma: escreva antes, mostre na hora.</span>}
        </p>
      )}
      <ul>
        {(gm ? papers : papers.toSorted((a, b) => b.shown! - a.shown!)).map((p) => (
          <li key={p.id} className="border-b border-grid">
            <button type="button" className="group flex min-h-12 w-full items-center gap-3 py-1.5 text-left" onClick={() => openPaper(p.id)}>
              <span aria-hidden className={`leaf-chip leaf-${p.look}`} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold group-hover:underline">{p.title}</span>
                <span className="block truncate text-sm text-graphite">{PAPER_LOOKS[p.look]}{gm && (p.shown ? ", na mesa" : ", só você vê")}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {!gm && !papers.length && <p className="text-graphite">As cartas e os cartazes que o mestre mostrar ficam aqui.</p>}
    </div>
  );
}

/* ---------- chegou ---------- */

/** O que o mestre mostrou e esta pessoa, neste aparelho, ainda não abriu. */
export function useUnseen(view: View): { unseen: PaperView[]; seen: () => void } {
  const [read, setRead] = useRead(`mesa:folhas:${view.table.id}:${view.you.userId}`);
  const unseen = view.you.role === "jogador" ? view.papers.filter((p) => p.shown! > read).sort((a, b) => b.shown! - a.shown!) : [];
  return { unseen, seen: () => unseen[0] && setRead(unseen[0].shown!) };
}

export function PaperCall({ unseen, onOpen, onDone }: { unseen: PaperView[]; onOpen: (id: string) => void; onDone: () => void }) {
  const [p] = unseen;
  if (!p) return null;
  return (
    <Slip seed={38} onDone={onDone}>
      <span aria-hidden className={`leaf-chip leaf-${p.look}`} />
      <span>
        O mestre mostrou <strong className="text-pen">“{p.title}”</strong>.
      </span>
      <Btn small look="main" onClick={() => onOpen(p.id)}>
        Ler
      </Btn>
      {unseen.length > 1 && <span className="text-sm text-graphite">No diário tem mais {unseen.length - 1}.</span>}
    </Slip>
  );
}
