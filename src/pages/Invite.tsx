import { useEffect, useState } from "react";
import type { InviteDTO } from "../../shared/auth";
import { go, useMe } from "../app";
import { api } from "../net/api";
import { Btn } from "../ui/kit";
import { Waiting } from "../ui/Waiting";
import { Entry, LoginForm, NameForm } from "./Login";

export function Invite({ code }: { code: string }) {
  const { user } = useMe();
  const [invite, setInvite] = useState<InviteDTO | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.invitation(code).then(setInvite, (e: Error) => setError(e.message));
  }, [code, user?.id]);

  const join = async () => {
    setBusy(true);
    try {
      go(`/mesa/${(await api.accept(code)).tableId}`, true);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  if (error)
    return (
      <Entry>
        <div className="flex flex-col items-start gap-4">
          <h2 className="text-3xl text-pen">Convite sem mesa</h2>
          <p role="alert">{error}</p>
          <Btn onClick={() => go("/", true)}>{user ? "Ir para as mesas" : "Ir para a entrada"}</Btn>
        </div>
      </Entry>
    );
  if (!invite) return <Waiting>Lendo o convite…</Waiting>;

  const about = `${invite.master} chamou você para a mesa “${invite.table.name}”${invite.table.campaign ? `, na campanha ${invite.table.campaign}` : ""}.`;
  return (
    <Entry>
      {!user ? (
        <LoginForm next={`/convite/${code}`} title="Tem lugar para você" intro={`${about} Deixe seu e-mail para receber o link de entrada.`} />
      ) : (
        <div className="flex flex-col items-start gap-4">
          <h2 className="text-3xl text-pen">Tem lugar para você</h2>
          <p>{about}</p>
          {!user.name ? (
            <NameForm action="Sentar à mesa" onDone={() => (invite.tableId ? go(`/mesa/${invite.tableId}`, true) : void join())} />
          ) : invite.tableId ? (
            <Btn look="main" onClick={() => go(`/mesa/${invite.tableId}`, true)}>
              Voltar para a mesa
            </Btn>
          ) : (
            <Btn look="main" className="text-lg" disabled={busy} onClick={() => void join()}>
              {busy ? "Sentando…" : "Sentar à mesa"}
            </Btn>
          )}
        </div>
      )}
    </Entry>
  );
}
