/** O livro na tela: baixar um assunto só quando alguém abre, e mostrar o texto dele. */
import { useEffect, useState, type ReactNode } from "react";

export type Shelf<T> = { all: T[] | null; failed: boolean; retry: () => void };
/** Um assunto do livro. É grande: só desce na primeira vez que alguém pede, e fica para as próximas. */
export function shelfOf<T>(get: () => Promise<{ default: unknown }>): { use: (on?: boolean) => Shelf<T>; load: () => Promise<T[]> } {
  let loading: Promise<T[]> | null = null;
  let ready: T[] | null = null;
  const load = () =>
    (loading ??= get().then(
      (m) => (ready = m.default as T[]),
      (e: unknown) => ((loading = null), Promise.reject(e)),
    ));
  const use = (on = true): Shelf<T> => {
    const [all, setAll] = useState(ready);
    const [failed, setFailed] = useState(false);
    const [tries, setTries] = useState(0);
    useEffect(() => {
      if (!on) return;
      let live = true;
      load().then(
        (list) => live && setAll(list),
        () => live && setFailed(true),
      );
      return () => {
        live = false;
      };
    }, [tries, on]);
    return { all, failed, retry: () => (setFailed(false), setTries((n) => n + 1)) };
  };
  return { use, load };
}

/* ---------- o texto ---------- */

/** Só o que a base usa: negrito e itálico. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*{1,3}[^*]+\*{1,3})/).map((part, i) => {
    const m = /^(\*{1,3})([^*]+)\*{1,3}$/.exec(part);
    return !m ? part : m[1] === "*" ? <em key={i}>{m[2]}</em> : <strong key={i}>{m[2]}</strong>;
  });
}

type Block = { kind: "p"; text: string } | { kind: "h"; text: string; /** 2 a 6, como no livro. */ level: number } | { kind: "nota"; text: string } | { kind: "ul"; items: string[] } | { kind: "ol"; items: string[] } | { kind: "table"; rows: string[][] };
/** O texto do livro em blocos. Cada linha é um parágrafo inteiro; só tabela e lista juntam linhas. */
export function blocksOf(text: readonly string[]): Block[] {
  const out: Block[] = [];
  for (const raw of text.join("\n").split("\n")) {
    const line = raw.trim();
    const last = out.at(-1);
    if (!line) continue;
    if (line.startsWith("|")) {
      const row = line.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      if (row.every((c) => /^:?-+:?$/.test(c))) continue;
      if (last?.kind === "table") last.rows.push(row);
      else out.push({ kind: "table", rows: [row] });
      continue;
    }
    const item = /^(?:([-•])|\d+\.)\s+(.*)$/.exec(line);
    if (item) {
      const kind = item[1] ? "ul" : "ol";
      if (last?.kind === kind) last.items.push(item[2]!);
      else out.push({ kind, items: [item[2]!] });
      continue;
    }
    const head = /^(#{1,6})\s+(.*)$/.exec(line);
    if (head) out.push({ kind: "h", text: head[2]!, level: head[1]!.length });
    else if (/^\*\s/.test(line)) out.push({ kind: "nota", text: line });
    else out.push({ kind: "p", text: line });
  }
  return out;
}

export function BookText({ text }: { text: readonly string[] }) {
  return blocksOf(text).map((b, i) => {
    if (b.kind === "h") {
      const Head = b.level < 4 ? "h3" : "h4";
      return (
        <Head key={i} className={`leading-tight text-pen first:mt-0 ${b.level < 4 ? "mt-4 text-[1.3rem]" : "mt-3 font-semibold"}`}>
          {inline(b.text)}
        </Head>
      );
    }
    if (b.kind === "ul" || b.kind === "ol") {
      const List = b.kind;
      return (
        <List key={i} className={`mt-1.5 pl-5 leading-snug ${b.kind === "ul" ? "list-disc" : "list-decimal"}`}>
          {b.items.map((t, k) => (
            <li key={k} className="mt-0.5">
              {inline(t)}
            </li>
          ))}
        </List>
      );
    }
    if (b.kind === "table") {
      const [head, ...rows] = b.rows;
      return (
        <div key={i} className="no-bar mt-2 overflow-x-auto">
          <table className="text-sm leading-tight [&_td]:border-t [&_td]:border-grid [&_td]:py-1 [&_td]:pr-4 [&_td]:align-top [&_th]:pr-4 [&_th]:pb-1 [&_th]:text-left [&_th]:align-bottom">
            <thead>
              <tr>
                {head!.map((c, k) => (
                  <th key={k} scope="col">
                    {inline(c)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, k) => (
                <tr key={k}>
                  {r.map((c, q) => (
                    <td key={q}>{inline(c)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    return (
      <p key={i} className={`mt-1.5 leading-snug first:mt-0 ${b.kind === "nota" ? "text-sm text-graphite" : ""}`}>
        {b.kind === "nota" ? b.text : inline(b.text)}
      </p>
    );
  });
}
