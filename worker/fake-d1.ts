/** D1 de mentira sobre o SQLite do Node, para testar com o SQL de verdade. */
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

export function fakeD1(): D1Database {
  const sqlite = new DatabaseSync(":memory:");
  const dir = resolve(process.cwd(), "migrations");
  for (const f of readdirSync(dir).sort()) sqlite.exec(readFileSync(resolve(dir, f), "utf8"));
  const stmt = (sql: string, params: unknown[] = []) => ({
    bind: (...p: unknown[]) => stmt(sql, p),
    first: async () => {
      const row = sqlite.prepare(sql).get(...(params as never[]));
      return row ? { ...row } : null;
    },
    all: async () => ({ results: sqlite.prepare(sql).all(...(params as never[])).map((r) => ({ ...r })) }),
    run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...(params as never[])).changes) } }),
  });
  return {
    prepare: (sql: string) => stmt(sql),
    batch: async (all: { run(): Promise<unknown> }[]) => {
      const out = [];
      for (const s of all) out.push(await s.run());
      return out;
    },
  } as unknown as D1Database;
}
