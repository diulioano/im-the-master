/** "Na sessão passada": o mestre revisa ao encerrar, a mesa lê ao começar a próxima. */
import { RECAP_MAX } from "../../shared/recap";
import { Btn, Dialog, Paper, Tape } from "../ui/kit";
import { useRead } from "./Letters";
import { useDraft, useTable } from "./ctx";

export function RecapEditor({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { view } = useTable();
  const { recap } = view;
  return (
    <Dialog open={open && recap !== null} onClose={onClose} title={`Resumo da sessão ${recap?.session ?? ""}`} seed={63}>
      {recap && <Draft key={recap.session} text={recap.text} onClose={onClose} />}
    </Dialog>
  );
}

function Draft({ text, onClose }: { text: string; onClose: () => void }) {
  const { run } = useTable();
  const draft = useDraft(text, (v) => run({ t: "resumo.salvar", text: v }));
  return (
    <>
      <p className="mb-3">O diário montou este resumo com o que a mesa viu. Mude o que quiser: ele abre a próxima sessão para todos.</p>
      <textarea className="field min-h-64 resize-y leading-relaxed" aria-label="Resumo da sessão" maxLength={RECAP_MAX} placeholder="Onde o grupo parou?" {...draft} />
      <p className="mt-1.5 text-sm text-graphite">Só você lê até lá. Em branco, a próxima sessão abre sem resumo.</p>
      <Btn look="main" className="mt-4" onClick={() => (draft.onBlur(), onClose())}>
        Guardar
      </Btn>
    </>
  );
}

/** Fica até a pessoa guardar: quem chega atrasado também lê. */
export function LastTime() {
  const { view, log } = useTable();
  const [read, setRead] = useRead(`mesa:resumo:${view.table.id}:${view.you.userId}`);
  const live = view.session && !view.session.endedAt ? view.session.number : null;
  const line = log.findLast((l) => l.kind === "resumo" && l.session === live);
  if (!line || line.at <= read) return null;
  return (
    <Paper data-called={line.who} seed={48} graph className="animate-drop-in pointer-events-auto mt-2 w-[min(460px,100%)] px-6 pt-5 pb-4" role="status">
      <Tape className="-top-3 left-1/2 -translate-x-1/2 rotate-1" />
      <h2 className="text-[1.7rem] text-pen">{line.who}</h2>
      <p className="mt-1.5 max-h-[38vh] overflow-y-auto leading-relaxed whitespace-pre-wrap">{line.text}</p>
      <Btn small look="main" className="mt-3" onClick={() => setRead(line.at)}>
        Vamos lá
      </Btn>
    </Paper>
  );
}
