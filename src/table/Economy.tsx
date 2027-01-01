/** Ação, bônus e reação: três quadradinhos para riscar. É lembrete de quem joga, só nesta tela, e não trava nada. */
import type { TokenView } from "../../shared/view";
import { useTable } from "./ctx";

export const PARTS = { acao: "Ação", bonus: "Bônus", reacao: "Reação" } as const;
const FULL: Record<keyof typeof PARTS, string> = { acao: "a ação", bonus: "a ação bônus", reacao: "a reação" };
export type Part = keyof typeof PARTS;
/** O que cada peça já gastou. */
export type Used = Readonly<Record<string, readonly Part[]>>;

export const toggled = (used: Used, tokenId: string, part: Part): Used => {
  const now = used[tokenId] ?? [];
  return { ...used, [tokenId]: now.includes(part) ? now.filter((p) => p !== part) : [...now, part] };
};
/** Chegou a vez desta peça: ela tem tudo de novo. Sem combate, ninguém gastou nada. */
export const renewed = (used: Used, turnOf: string | null | undefined): Used => {
  if (turnOf === undefined) return Object.keys(used).length ? {} : used;
  if (turnOf === null || !used[turnOf]?.length) return used;
  const { [turnOf]: _, ...rest } = used;
  return rest;
};

/** `only`: fora da própria vez só a reação interessa. */
export function Economy({ token, only }: { token: TokenView; only?: Part }) {
  const { used, markUsed } = useTable();
  const now = used[token.id] ?? [];
  return (
    <span role="group" aria-label={`O que ${token.name} já gastou`} className="flex shrink-0 items-center">
      {(Object.keys(PARTS) as Part[])
        .filter((p) => !only || p === only)
        .map((p) => {
          const on = now.includes(p);
          return (
            <button key={p} type="button" aria-pressed={on} onClick={() => markUsed(token.id, p)} title={on ? `Já usou ${FULL[p]}. Clique para desmarcar.` : `Marcar que já usou ${FULL[p]}. Limpa sozinho no começo da vez.`} className="flex min-h-7 items-center gap-1 rounded-[3px] px-1.5 font-hand text-sm font-semibold text-pen hover:bg-paper-2 pointer-coarse:min-h-9">
              <i aria-hidden className="pace !mr-0" data-used={on || undefined} />
              <span className={on ? "text-graphite line-through" : ""}>{PARTS[p]}</span>
            </button>
          );
        })}
    </span>
  );
}
