import { useEffect, useState } from "react";
import { go } from "../app";
import { SocketTable } from "../net/table";
import { StageScreen } from "../table/Stage";
import { TableScreen } from "../table/TableScreen";
import { InviteNote } from "../table/InviteNote";
import { api } from "../net/api";

function useSocket(id: string, stage: boolean): SocketTable | null {
  const [client, setClient] = useState<SocketTable | null>(null);
  useEffect(() => {
    const c = new SocketTable(id, stage);
    setClient(c);
    return () => c.close();
  }, [id, stage]);
  return client;
}

export function TableRoute({ id }: { id: string }) {
  const client = useSocket(id, false);
  if (!client) return null;
  return (
    <TableScreen
      client={client}
      onLeave={() => go("/")}
      onStage={() => window.open(`/mesa/${id}/tela`, "_blank", "noopener")}
      invite={(close) => <InviteNote tableId={id} onClose={close} />}
      kick={(userId) => api.leave(id, userId).then(() => null, (e: Error) => e.message)}
    />
  );
}

/** /mesa/…/tela: o endereço da TV. Serve para qualquer pessoa da mesa, e mostra a mesma coisa para todas. */
export function StageRoute({ id }: { id: string }) {
  const client = useSocket(id, true);
  if (!client) return null;
  return <StageScreen client={client} onLeave={() => go("/")} />;
}
