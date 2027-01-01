/** A mochila na ficha, e a janela de escolher no livro: para guardar na própria ou para o mestre entregar. */
import { useMemo, useState, type FormEvent } from "react";
import { Minus, Plus } from "lucide-react";
import { GOLD_MAX } from "../../shared/character";
import { plain } from "../../shared/import";
import { ITEM_KINDS, haul, unpack, type BookItem, type Item, type ItemKind, type NewItem } from "../../shared/items";
import { deathState } from "../../shared/life";
import { WEAPONS, WEAPON_IDS, weaponOf } from "../../shared/srd";
import type { LogView, SheetView } from "../../shared/view";
import { Btn, Dialog, Field, InkIcon } from "../ui/kit";
import { BookText, shelfOf } from "./Book";
import { Slip } from "./Notices";
import { useDraft, useTable } from "./ctx";
import type { FullSheet } from "./Sheet";

export const itemShelf = shelfOf<BookItem>(() => import("../../shared/items.gen.json"));
const factsOf = (b: BookItem): string => [b.stat ?? (b.pack ? "" : b.kind), b.cost, b.kg && `${b.kg.toLocaleString("pt-BR")} kg`].filter(Boolean).join(" · ");

/** O que o livro diz de um item. `bare`: a linha de cima já traz o tipo e o preço. */
export function ItemText({ item: b, bare }: { item: BookItem; bare?: boolean }) {
  return (
    <div className="text-[0.95rem]">
      {!bare && <p className="text-sm text-graphite">{factsOf(b)}</p>}
      <BookText text={b.text} />
      {b.pack && <p className="mt-1 leading-snug">{haul(b.pack.map(([name, qty]) => ({ name, qty })))}.</p>}
    </div>
  );
}

/* ---------- na ficha ---------- */

export function Pack({ sheet, mine }: { sheet: FullSheet; mine: boolean }) {
  const { gm, run } = useTable();
  const items = sheet.data.items ?? [];
  const [adding, setAdding] = useState(false);
  /** O que acabou de sair: "Tirar" não pergunta, então devolve. */
  const [dropped, setDropped] = useState<Item | null>(null);
  const open = mine || gm;
  const back = async ({ id: _, ...item }: Item) => (await run({ t: "item.por", sheetId: sheet.id, items: [item] })) && setDropped(null);
  if (!items.length && !open) return null;
  return (
    <section aria-label="Itens" className="mt-3">
      {items.length > 0 && (
        <ul className="border-t border-grid">
          {items.map((i) => (
            <Row key={i.id} item={i} sheet={sheet} open={open} onDrop={() => (setDropped(i), void run({ t: "item.tirar", sheetId: sheet.id, itemId: i.id }))} />
          ))}
        </ul>
      )}
      {dropped && (
        <p className="mt-2 flex flex-wrap items-center gap-2 text-sm" role="status">
          <span>{dropped.name} saiu da mochila.</span>
          <Btn small onClick={() => void back(dropped)}>
            Desfazer
          </Btn>
        </p>
      )}
      {open && (
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <Btn small className="!gap-1" onClick={() => setAdding(true)}>
            <Plus size={15} strokeWidth={2.8} /> {mine ? "Pôr na mochila" : "Entregar algo"}
          </Btn>
          {!items.length && <span className="text-sm text-graphite">Nenhum item guardado.</span>}
        </p>
      )}
      {adding && (mine ? <ItemPicker own={sheet} onClose={() => setAdding(false)} /> : <ItemPicker to={[sheet.id]} onClose={() => setAdding(false)} />)}
    </section>
  );
}

const isDead = (s: SheetView): boolean => s.death !== undefined && deathState(s.death) === "morto";

function Row({ item, sheet, open, onDrop }: { item: Item; sheet: FullSheet; open: boolean; onDrop: () => void }) {
  const { view, run } = useTable();
  const [more, setMore] = useState(false);
  const { charges: load } = item;
  const mates = view.sheets.filter((s) => s.id !== sheet.id && view.table.members.some((m) => m.userId === s.ownerId));
  const to = (part: Extract<Parameters<typeof run>[0], { t: "item.mudar" }>["to"]) => run({ t: "item.mudar", sheetId: sheet.id, itemId: item.id, to: part });
  const use = (forId?: string) => void run({ t: "item.usar", sheetId: sheet.id, itemId: item.id, ...(forId ? { forId } : {}) });
  const thirsty = mates.filter((s) => !isDead(s));
  return (
    <li className="border-b border-grid py-1.5">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <button type="button" aria-expanded={more} className="group min-w-[7rem] flex-1 text-left leading-tight" onClick={() => setMore(!more)}>
          <span aria-hidden className={`mr-1.5 inline-block text-[0.7rem] text-pen transition-transform ${more ? "rotate-90" : ""}`}>
            ▶
          </span>
          <span className="font-semibold group-hover:underline">{item.name}</span>
          {item.qty > 1 && <span className="ml-1.5 whitespace-nowrap text-pen tabular-nums">× {item.qty}</span>}
          {item.note && !more && <span className="block pl-4 text-sm text-graphite">{item.note}</span>}
        </button>
        {open && (
          <span className="ml-auto flex flex-wrap items-center gap-1.5">
            {item.heal && (
              <Btn small className="btn-heal" title="Rola a cura e gasta uma" onClick={() => use()}>
                Beber {item.heal}
              </Btn>
            )}
            {item.heal && thirsty.length > 0 && (
              <select className="field field-sm !w-auto" aria-label={`Dar ${item.name} a alguém`} value="" onChange={(e) => use(e.target.value)}>
                <option value="" disabled>
                  Dar a…
                </option>
                {thirsty.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.data.name}
                  </option>
                ))}
              </select>
            )}
            {item.once && !item.heal && (
              <Btn small title="Gasta uma e anota no diário" onClick={() => use()}>
                Usar
              </Btn>
            )}
            {load && (
              <span className="flex items-center gap-1" role="group" aria-label={`Cargas de ${item.name}`}>
                <Btn small className="!px-2" disabled={load.left === 0} aria-label="Gastar uma carga" title="Gastar uma carga" onClick={() => void to({ charges: { ...load, left: load.left - 1 } })}>
                  <Minus size={14} strokeWidth={3} />
                </Btn>
                <span className="text-sm whitespace-nowrap tabular-nums">
                  <strong className="text-pen">{load.left}</strong> de {load.max} cargas
                </span>
                <Btn small className="!px-2" disabled={load.left >= load.max} aria-label="Devolver uma carga" title="Devolver uma carga" onClick={() => void to({ charges: { ...load, left: load.left + 1 } })}>
                  <Plus size={14} strokeWidth={3} />
                </Btn>
              </span>
            )}
          </span>
        )}
      </div>
      {more && <Details item={item} sheet={sheet} open={open} mates={mates} change={to} onDrop={onDrop} />}
    </li>
  );
}

type DetailsProps = { item: Item; sheet: FullSheet; open: boolean; mates: SheetView[]; change: (part: { qty?: number; note?: string | null }) => Promise<boolean>; onDrop: () => void };
function Details({ item, sheet, open, mates, change, onDrop }: DetailsProps) {
  const { view, run } = useTable();
  const { all } = itemShelf.use();
  const book = all?.find((b) => b.name === item.name);
  const note = useDraft(item.note ?? "", (v) => change({ note: v.trim() || null }));
  const mine = sheet.ownerId === view.you.userId;
  const { data } = sheet;
  // Arma do livro na mochila ainda não ataca: é na lista de ataques que ela ganha os botões.
  const weapon = mine ? WEAPON_IDS.find((w) => WEAPONS[w].name === item.name && !data.weapons.includes(w)) : undefined;
  const pass = (v: string) => {
    const [toId, n] = v.split(" ");
    void run({ t: "item.passar", sheetId: sheet.id, itemId: item.id, qty: Number(n), toId: toId! });
  };
  return (
    <div className="pt-1.5 pb-1 pl-4">
      {book && <ItemText item={book} />}
      {!open && item.note && <p className="mt-1 text-sm">{item.note}</p>}
      {open && (
        <>
          <label className="mt-2 block">
            <span className="label text-sm">Anotação</span>
            <input className="field field-sm" maxLength={200} autoComplete="off" placeholder="De quem era, o que faz, onde está…" {...note} />
          </label>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="flex items-center gap-1" role="group" aria-label={`Quantidade de ${item.name}`}>
              <Btn small className="!px-2" disabled={item.qty <= 1} aria-label="Um a menos" onClick={() => void change({ qty: item.qty - 1 })}>
                <Minus size={14} strokeWidth={3} />
              </Btn>
              <strong className="min-w-7 text-center tabular-nums">{item.qty}</strong>
              <Btn small className="!px-2" disabled={item.qty >= 999} aria-label="Um a mais" onClick={() => void change({ qty: item.qty + 1 })}>
                <Plus size={14} strokeWidth={3} />
              </Btn>
            </span>
            {mates.length > 0 && (
              <select className="field field-sm !w-auto" aria-label={`Passar ${item.name} adiante`} value="" onChange={(e) => pass(e.target.value)}>
                <option value="" disabled>
                  Passar para…
                </option>
                {mates.map((s) =>
                  item.qty === 1 ? (
                    <option key={s.id} value={`${s.id} 1`}>
                      {s.data.name}
                    </option>
                  ) : (
                    [1, item.qty].map((n) => (
                      <option key={`${s.id} ${n}`} value={`${s.id} ${n}`}>
                        {n === 1 ? "1" : `${n} (tudo)`} para {s.data.name}
                      </option>
                    ))
                  ),
                )}
              </select>
            )}
            {weapon && data.weapons.length < 6 && (
              <Btn small onClick={() => void run({ t: "ficha.salvar", sheetId: sheet.id, data: { ...data, weapons: [...data.weapons, weapon] } })} title={`${weaponOf(weapon).name} passa a aparecer em Ataques`}>
                Pôr nos ataques
              </Btn>
            )}
            <button type="button" className="link ml-auto text-sm !text-red" onClick={onDrop}>
              Tirar
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/** Alguém pôs algo na mochila desta pessoa: o papel diz o quê, sem precisar abrir a ficha. */
export function GiftCall({ line, onOpen, onDone }: { line: LogView; onOpen: () => void; onDone: () => void }) {
  return (
    <Slip seed={41} ms={16_000} onDone={onDone}>
      <InkIcon name="bolsa" size={28} />
      <span>
        <strong className="text-pen">{line.who}</strong> {line.text}
      </span>
      <Btn small onClick={onOpen}>
        Ver na mochila
      </Btn>
    </Slip>
  );
}

/* ---------- escolher no livro ---------- */

const SHOWN = 40;
type PickerProps = { onClose: () => void; /** O que já vem separado. */ start?: NewItem[] } & ({ /** A própria mochila. */ own: FullSheet; to?: never } | { own?: never; /** Quem já vem marcado para receber. */ to: string[] });
/** Uma janela só: quem joga guarda na própria mochila, o mestre escolhe para quem vai. */
export function ItemPicker({ own, to, start = [], onClose }: PickerProps) {
  const { view, run } = useTable();
  const { all, failed, retry } = itemShelf.use();
  const party = view.sheets.filter((s) => view.table.members.some((m) => m.userId === s.ownerId));
  const [who, setWho] = useState<readonly string[]>(to ?? []);
  const [bag, setBag] = useState<readonly NewItem[]>(start);
  const [gold, setGold] = useState("");
  const [quiet, setQuiet] = useState(false);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<ItemKind | null>(null);
  const [busy, setBusy] = useState(false);
  const q = plain(query);
  const found = useMemo(() => {
    const list = (all ?? []).filter((b) => (!kind || b.kind === kind) && (!q || plain(b.name).includes(q) || plain(b.en).includes(q)));
    // Quem digita "poção de cura" quer a comum, não a suprema.
    return q ? list.sort((a, b) => Number(plain(b.name).startsWith(q)) - Number(plain(a.name).startsWith(q)) || a.name.length - b.name.length) : list;
  }, [all, kind, q]);
  const typed = query.trim().slice(0, 60);
  const fresh = q.length > 1 && !found.some((b) => plain(b.name) === q);
  const coins = Math.min(GOLD_MAX, Number(gold.replace(/\D/g, "")) || 0);
  const ready = (bag.length > 0 || coins > 0) && (own !== undefined || who.length > 0);

  const add = (items: NewItem[]) =>
    setBag((old) => {
      const next = [...old];
      for (const i of items) {
        const at = next.findIndex((b) => b.name === i.name);
        if (at >= 0) next[at] = { ...next[at]!, qty: Math.min(999, next[at]!.qty + i.qty) };
        else next.push(i);
      }
      return next.slice(0, 20);
    });
  const count = (name: string, by: number) => setBag((old) => old.flatMap((b) => (b.name !== name ? b : b.qty + by < 1 ? [] : { ...b, qty: Math.min(999, b.qty + by) })));
  const send = async () => {
    setBusy(true);
    const ok = await run(own ? { t: "item.por", sheetId: own.id, items: [...bag] } : { t: "item.entregar", sheetIds: [...who], items: [...bag], ...(coins ? { gold: coins } : {}), ...(quiet ? { quiet } : {}) });
    setBusy(false);
    if (ok) onClose();
  };
  const search = (e: FormEvent) => {
    e.preventDefault();
    if (found[0] && q) add(unpack(found[0]));
  };
  return (
    <Dialog open onClose={onClose} title={own ? "Pôr na mochila" : "Entregar tesouro"} seed={31} unsaved={bag.length || coins ? (own ? "O que você separou não vai para a mochila." : "O que você separou não foi entregue.") : undefined}>
      {!own && (
        <fieldset>
          <legend className="label text-sm">Para quem</legend>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {party.map((s) => (
              <Btn key={s.id} small aria-pressed={who.includes(s.id)} onClick={() => setWho(who.includes(s.id) ? who.filter((x) => x !== s.id) : [...who, s.id])}>
                {s.data.name}
              </Btn>
            ))}
            {!party.length && <p className="text-graphite">Ninguém da mesa tem ficha ainda.</p>}
          </div>
          {who.length > 1 && <p className="mt-1 text-sm text-graphite">Cada um recebe a lista inteira.</p>}
        </fieldset>
      )}
      <form onSubmit={search} className={own ? "" : "mt-3"}>
        <Field label="Procurar" type="search" placeholder="Poção de cura, corda, ring…" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
      </form>
      <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Filtrar">
        {ITEM_KINDS.map((k) => (
          <Btn key={k} small aria-pressed={kind === k} onClick={() => setKind(kind === k ? null : k)}>
            {k}
          </Btn>
        ))}
      </div>
      {!all ? (
        <p className="mt-3" role="status">
          {failed ? "A lista não abriu. " : "Abrindo a lista…"}
          {failed && (
            <button type="button" className="link" onClick={retry}>
              Tentar de novo
            </button>
          )}
        </p>
      ) : (
        <ul className="mt-3 border-t border-grid">
          {fresh && (
            <li className="flex items-center gap-2.5 border-b border-grid py-1.5">
              <span className="min-w-0 flex-1 leading-snug">
                <span className="font-semibold">{typed}</span>
                <span className="block text-sm text-graphite">Não é do livro. Dá para anotar o que faz depois, na ficha.</span>
              </span>
              <Btn small onClick={() => add([{ name: typed, qty: 1 }])} aria-label={`Separar ${typed}`}>
                Pôr
              </Btn>
            </li>
          )}
          {found.slice(0, SHOWN).map((b) => (
            <Offer key={b.name} item={b} n={bag.find((i) => i.name === b.name)?.qty ?? 0} onAdd={() => add(unpack(b))} />
          ))}
        </ul>
      )}
      {found.length > SHOWN && <p className="mt-2 text-sm text-graphite">Mais {found.length - SHOWN}. Escreva parte do nome para achar.</p>}
      <div data-foot className="sticky bottom-0 z-10 -mx-6 mt-4 border-t-[1.6px] border-pen-soft bg-paper px-6 pt-3 pb-4">
        {bag.length > 0 && (
          <ul className="no-bar mb-2.5 flex max-h-28 flex-wrap gap-1.5 overflow-y-auto" aria-label="Separado">
            {bag.map((b) => (
              <li key={b.name} className="flex items-center gap-0.5 rounded-[3px] border-[1.4px] border-pen bg-paper-2 py-0.5 pr-1 pl-2 text-sm">
                <span className="font-semibold">{b.name}</span>
                <button type="button" className="grid size-6 place-items-center text-pen hover:text-red" aria-label={`Um ${b.name} a menos`} onClick={() => count(b.name, -1)}>
                  <Minus size={14} strokeWidth={3} />
                </button>
                <strong className="min-w-4 text-center tabular-nums">{b.qty}</strong>
                <button type="button" className="grid size-6 place-items-center text-pen hover:text-red" aria-label={`Um ${b.name} a mais`} onClick={() => count(b.name, 1)}>
                  <Plus size={14} strokeWidth={3} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Btn look="main" disabled={busy || !ready} onClick={() => void send()}>
            {own ? "Guardar" : "Entregar"}
          </Btn>
          {!own && (
            <>
              <label className="flex items-center gap-2 text-sm">
                <input className="field field-sm !w-20 tabular-nums" inputMode="numeric" placeholder="0" value={gold} onChange={(e) => setGold(e.target.value.replace(/\D/g, "").slice(0, 6))} />
                peças de ouro
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="size-4 accent-pen" checked={quiet} onChange={(e) => setQuiet(e.target.checked)} />
                Só quem recebe fica sabendo
              </label>
            </>
          )}
          {!own && !who.length && bag.length > 0 && <span className="text-sm font-semibold text-red">Falta dizer para quem.</span>}
        </div>
      </div>
    </Dialog>
  );
}

function Offer({ item: b, n, onAdd }: { item: BookItem; n: number; onAdd: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="border-b border-grid py-1.5">
      <div className="flex items-center gap-2.5">
        <span className="min-w-0 flex-1 leading-snug">
          <span className={`font-semibold ${n ? "marked px-1 text-pen" : ""}`}>{b.name}</span>
          <span className="block text-sm text-graphite">{factsOf(b)}</span>
        </span>
        {(b.text.length > 0 || b.pack) && (
          <button type="button" className="link reach shrink-0 text-sm" aria-expanded={open} aria-label={`${open ? "Fechar" : "Ler"} ${b.name}`} onClick={() => setOpen(!open)}>
            {open ? "Fechar" : "Ler"}
          </button>
        )}
        <Btn small onClick={onAdd} aria-label={`Separar ${b.name}`}>
          Pôr{b.lot ? ` ${b.lot}` : ""}
        </Btn>
      </div>
      {open && (
        <div className="pt-1 pb-1.5">
          <ItemText bare item={b} />
        </div>
      )}
    </li>
  );
}
