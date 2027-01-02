/** Cliente da API. Sessão vencida é renovada uma vez, sem a tela perceber. */
import type { AdventureId } from "../../shared/adventure";
import type { ApiErrorDTO, InviteDTO, SessionDTO, StartLoginDTO, TableDTO, UserDTO } from "../../shared/auth";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly retryAt?: number,
  ) {
    super(message);
  }
}

let refreshing: Promise<boolean> | null = null;
const refresh = (): Promise<boolean> =>
  (refreshing ??= fetch("/api/auth/refresh", { method: "POST" })
    .then((r) => r.ok)
    .catch(() => false)
    .finally(() => (refreshing = null)));

async function call<T>(method: string, path: string, body?: unknown, again = true): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { method, ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }) });
  } catch {
    throw new ApiError(0, "OFFLINE", "Sem conexão. Confira a internet e tente de novo.");
  }
  if (res.status === 401 && again && path !== "/api/auth/verify" && (await refresh())) return call(method, path, body, false);
  const data = (await res.json().catch(() => null)) as unknown;
  if (res.ok) return data as T;
  const e = data as ApiErrorDTO | null;
  throw new ApiError(res.status, e?.code ?? "UNKNOWN", e?.error ?? "Algo deu errado. Tente de novo.", e?.retryAt);
}

export const api = {
  start: (email: string, next?: string) => call<StartLoginDTO>("POST", "/api/auth/start", { email, ...(next ? { next } : {}) }),
  verify: (token: string) => call<SessionDTO>("POST", "/api/auth/verify", { token }),
  session: () => call<SessionDTO>("GET", "/api/auth/session"),
  logout: () => call<unknown>("POST", "/api/auth/logout"),
  rename: (name: string) => call<{ user: UserDTO }>("PUT", "/api/me", { name }),
  tables: () => call<{ tables: TableDTO[] }>("GET", "/api/tables"),
  createTable: (t: { name: string; campaign: string; sample: boolean; adventure?: AdventureId }) => call<{ id: string }>("POST", "/api/tables", t),
  deleteTable: (id: string) => call<unknown>("DELETE", `/api/tables/${id}`),
  leave: (id: string, userId: string) => call<unknown>("DELETE", `/api/tables/${id}/members/${userId}`),
  invite: (id: string, o: { email?: string; renew?: boolean } = {}) => call<{ code: string; sent: boolean }>("POST", `/api/tables/${id}/invites`, o),
  invitation: (code: string) => call<InviteDTO>("GET", `/api/invites/${code}`),
  accept: (code: string) => call<{ tableId: string }>("POST", `/api/invites/${code}/accept`),
};
