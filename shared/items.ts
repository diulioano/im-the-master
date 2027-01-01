/** A mochila: o que cada um carrega, e o que o livro diz de cada coisa. */
import { z } from "zod";
import { isDice } from "./dice";

const name = z.string().trim().min(1, "Diga o que é.").max(60);
const qty = z.number().int().min(1).max(999);
const charges = z.object({ left: z.number().int().min(0).max(99), max: z.number().int().min(1).max(99) }).refine((c) => c.left <= c.max, "Não cabe mais carga do que isso.");
const note = z.string().trim().max(200);
/** O texto do livro não mora aqui: a ficha acha pelo nome, em `items.gen.json`. */
export const ItemSchema = z.object({
  id: z.string().min(1).max(64),
  name,
  qty,
  /** Varinha, cajado, kit: conta à parte da quantidade. */
  charges: charges.optional(),
  /** Gasta uma unidade ao usar. */
  once: z.literal(true).optional(),
  /** Quem bebe recupera isto. */
  heal: z.string().refine(isDice, "Escreva os dados assim: 2d4+2.").optional(),
  note: note.optional(),
});
export type Item = z.infer<typeof ItemSchema>;
/** Item que ainda não está na mochila de ninguém. */
export const NewItemSchema = ItemSchema.omit({ id: true });
export type NewItem = z.infer<typeof NewItemSchema>;
/** O que dá para mudar num item guardado. `null` tira o campo. */
export const ItemEditSchema = z.object({ name: name.optional(), qty: qty.optional(), charges: charges.nullable().optional(), note: note.nullable().optional() });
export const ITEMS_MAX = 80;
export const QTY_MAX = 999;
export const PACK_FULL = `Cabem ${ITEMS_MAX} itens na mochila.`;

/** Duas poções iguais são uma linha só. O que tem carga ou anotação é único. */
const alike = (a: NewItem, b: NewItem): boolean => !a.charges && !b.charges && !a.note && !b.note && a.name === b.name && a.heal === b.heal;

/** Põe na mochila, somando com o que já é igual. `null`: não cabe. */
export function stash(pack: readonly Item[], fresh: readonly NewItem[], newId: () => string): Item[] | null {
  const out = [...pack];
  for (const item of fresh) {
    const at = out.findIndex((q) => alike(q, item) && q.qty + item.qty <= QTY_MAX);
    if (at >= 0) out[at] = { ...out[at]!, qty: out[at]!.qty + item.qty };
    else out.push({ ...item, id: newId() });
  }
  return out.length > ITEMS_MAX ? null : out;
}
/** Tira `n` unidades. A última leva a linha junto. */
export const take = (pack: readonly Item[], itemId: string, n: number): Item[] => pack.flatMap((q) => (q.id !== itemId ? q : q.qty > n ? { ...q, qty: q.qty - n } : []));

export const withQty = (i: Pick<NewItem, "name" | "qty">): string => (i.qty > 1 ? `${i.name} (${i.qty})` : i.name);
const list = new Intl.ListFormat("pt-BR");
/** "Poção de cura (2), Corda e 50 PO" */
export const haul = (items: readonly Pick<NewItem, "name" | "qty">[], gold = 0): string => list.format([...items.map(withQty), ...(gold ? [`${gold.toLocaleString("pt-BR")} PO`] : [])]);

/* ---------- o que o livro tem ---------- */

export const ITEM_KINDS = ["Poções e pergaminhos", "Mágicos", "Aventura", "Pacotes", "Armas e armaduras", "Ferramentas", "Montarias"] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];
/** Uma linha de `items.gen.json`, feita por scripts/srd.mjs. */
export type BookItem = {
  name: string;
  en: string;
  kind: ItemKind;
  /** "50 PO" ou a raridade. */
  cost?: string;
  rarity?: string;
  kg?: number;
  /** A linha curta: dano da arma, CA da armadura, "anel, raro (requer sintonização)". */
  stat?: string;
  text: string[];
  charges?: number;
  heal?: string;
  /** Vendido em lote: vinte flechas. */
  lot?: number;
  /** O que vem dentro do pacote. */
  pack?: [string, number][];
};

/** Some quando usa. Poção, pergaminho e munição o site sabe pelo tipo; isto é o resto. */
const USES_UP = /^(tocha|vela|óleo|rações|água benta|ácido|fogo alquímico|antitoxina|veneno básico|perfume|bloco de incenso|flecha|virote de besta|bala de funda|agulha de zarabatana|munição|papel|pergaminho)/i;
export const usesUp = (i: Pick<BookItem, "name"> & { kind?: ItemKind }): boolean => i.kind === "Poções e pergaminhos" || USES_UP.test(i.name);

const HEALS: Record<string, string> = { "Poção de cura": "2d4+2", "Poção de cura maior": "4d4+4", "Poção de cura superior": "8d4+8", "Poção de cura suprema": "10d4+20" };
/** Um item só pelo nome, sem abrir o livro. */
export const named = (name: string, qty = 1): NewItem => ({ name: name.slice(0, 60), qty: Math.min(QTY_MAX, Math.max(1, qty)), ...(HEALS[name] || usesUp({ name }) ? { once: true as const } : {}), ...(HEALS[name] ? { heal: HEALS[name] } : {}) });
/** Devolve à prateleira: tira da lista o que estes itens somam. */
export const unstash = (pack: readonly Item[], back: readonly NewItem[]): Item[] =>
  back.reduce<Item[]>((left, b) => {
    const at = left.find((i) => alike(i, b));
    return at ? take(left, at.id, b.qty) : left;
  }, [...pack]);
export const holds = (pack: readonly Item[], these: readonly NewItem[]): boolean => these.every((b) => pack.some((i) => alike(i, b) && i.qty >= b.qty));

/** O item do livro pronto para guardar. Pacote vira o que tem dentro. */
export function unpack(b: BookItem, n = 1): NewItem[] {
  if (b.pack) return b.pack.map(([name, qty]) => named(name, qty * n));
  return [{ name: b.name, qty: Math.min(QTY_MAX, n * (b.lot ?? 1)), ...(b.charges ? { charges: { left: b.charges, max: b.charges } } : {}), ...(usesUp(b) ? { once: true as const } : {}), ...(b.heal ? { heal: b.heal } : {}) }];
}
