import { useEffect, useState } from "react";
import { go } from "../app";
import { SocketTable } from "../net/table";
import { TableScreen } from "../table/TableScreen";
import { InviteNote } from "../table/InviteNote";
import { api } from "../net/api";

export function TableRoute({ id }: { id: string }) {
  const [client, setClient] = useState<SocketTable | null>(null);
  useEffect(() => {
    const c = new SocketTable(id);
    setClient(c);
    return () => c.close();
  }, [id]);
  if (!client) return null;
  return <TableScreen client={client} onLeave={() => go("/")} invite={(close) => <InviteNote tableId={id} onClose={close} />} kick={(userId) => api.leave(id, userId).then(() => null, (e: Error) => e.message)} />;
}
