import { useEffect, useState, type FormEvent } from "react";
import { EmailSchema } from "../../shared/auth";
import { api } from "../net/api";
import { Btn, Dialog, Field } from "../ui/kit";
import { byFinger } from "../ui/touch";

export function InviteNote({ tableId, onClose }: { tableId: string; onClose: () => void }) {
  const [code, setCode] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const link = code ? `${location.origin}/convite/${code}` : "";

  const ask = async (o: { email?: string; renew?: boolean }, done: string) => {
    setBusy(true);
    setNote(null);
    try {
      setCode((await api.invite(tableId, o)).code);
      if (done) setNote({ ok: true, text: done });
      return true;
    } catch (e) {
      setNote({ ok: false, text: (e as Error).message });
      return false;
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => void ask({}, ""), [tableId]);

  /** No celular o convite sai direto para a conversa do grupo. */
  const shares = byFinger() && "share" in navigator;
  // Quem desiste de mandar fecha a lista de conversas, e isso chega como erro: não há o que dizer.
  const share = () => void navigator.share({ text: "Tem lugar para você na minha mesa de D&D:", url: link }).catch(() => undefined);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setNote({ ok: true, text: "Link copiado." });
    } catch {
      setNote({ ok: false, text: "Não consegui copiar. Selecione o link e copie." });
    }
  };
  const mail = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = EmailSchema.safeParse(email);
    if (!parsed.success) return setNote({ ok: false, text: parsed.error.issues[0]?.message ?? "Digite um e-mail válido." });
    if (await ask({ email: parsed.data }, `Convite enviado para ${parsed.data}.`)) setEmail("");
  };
  return (
    <Dialog open onClose={onClose} title="Chamar gente">
      <div className="flex flex-col gap-5">
        <div>
          <label className="label mb-1 block" htmlFor="convite">
            Quem abrir este link pode sentar à mesa
          </label>
          <div className="flex gap-2">
            <input id="convite" readOnly className="field min-w-0 flex-1" value={link || "Preparando…"} onFocus={(e) => e.target.select()} />
            <Btn look={shares ? "plain" : "main"} disabled={!link} onClick={() => void copy()}>
              Copiar
            </Btn>
          </div>
          {shares && (
            <Btn look="main" className="mt-3 w-full" disabled={!link} onClick={share}>
              Mandar para o grupo
            </Btn>
          )}
          <p className="mt-1.5 text-sm text-graphite">
            Vale 30 dias.{" "}
            <button type="button" className="link" disabled={busy} onClick={() => void ask({ renew: true }, "Link trocado. O antigo não funciona mais.")}>
              Trocar o link
            </button>
          </p>
        </div>
        <form onSubmit={(e) => void mail(e)} noValidate className="flex items-end gap-2">
          <Field className="min-w-0 flex-1" label="Ou mande por e-mail" type="email" placeholder="amigo@exemplo.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Btn type="submit" disabled={busy || !email.trim()}>
            Mandar
          </Btn>
        </form>
        <p role="status" className={`min-h-6 font-semibold ${note?.ok ? "text-ok" : "text-red"}`}>
          {note?.text}
        </p>
      </div>
    </Dialog>
  );
}
