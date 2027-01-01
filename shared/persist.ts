/** Estado da mesa ↔ linhas. Uma linha por entidade: só o que mudou é regravado. */
import { SCHEMA_VERSION, type RoomState } from "./room";

export type Row = { kind: string; id: string; json: string };
const COLLECTIONS = ["members", "maps", "tokens", "sheets", "papers"] as const;
const SINGLES = ["schema", "table", "activeMapId", "turn", "session", "recent", "trial", "hands", "clocks", "recap", "gone", "zones", "stage"] as const;

export function changedRows(prev: RoomState | null, next: RoomState): { put: Row[]; del: { kind: string; id: string }[] } {
  const put: Row[] = [];
  const del: { kind: string; id: string }[] = [];
  for (const kind of SINGLES) if (!prev || prev[kind] !== next[kind]) put.push({ kind: "solo", id: kind, json: JSON.stringify(next[kind]) });
  for (const kind of COLLECTIONS) {
    const was = (prev?.[kind] ?? {}) as Record<string, unknown>;
    const is = next[kind] as Record<string, unknown>;
    if (was === is) continue;
    for (const [id, value] of Object.entries(is)) if (was[id] !== value) put.push({ kind, id, json: JSON.stringify(value) });
    for (const id of Object.keys(was)) if (!(id in is)) del.push({ kind, id });
  }
  return { put, del };
}

export function hydrate(rows: Row[]): RoomState | null {
  const solo = new Map(rows.filter((r) => r.kind === "solo").map((r) => [r.id, JSON.parse(r.json) as unknown]));
  if (!solo.has("table")) return null;
  if (solo.get("schema") !== SCHEMA_VERSION) throw new Error(`Versão de mesa desconhecida: ${String(solo.get("schema"))}`);
  const state: Record<string, unknown> = Object.fromEntries(solo);
  for (const kind of COLLECTIONS) state[kind] = Object.fromEntries(rows.filter((r) => r.kind === kind).map((r) => [r.id, JSON.parse(r.json) as unknown]));
  // Mesa gravada antes de estes campos existirem.
  state.recent ??= [];
  state.trial ??= null;
  state.hands ??= [];
  state.clocks ??= [];
  state.recap ??= null;
  state.gone ??= [];
  state.zones ??= [];
  state.stage ??= {};
  return state as RoomState;
}
