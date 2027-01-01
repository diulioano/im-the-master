/** Achar: o fichário da mesa. Escreve-se o começo do nome, a ficha certa sai da gaveta e o Enter faz. */
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Search, X } from "lucide-react";
import type { Page } from "../../shared/book";
import { signed } from "../../shared/dice";
import { monsterOf } from "../../shared/srd";
import { Btn, Cutout, InkIcon, Modal, Paper, Tape } from "../ui/kit";
import { attackText, bookOf, catalogOf, openingPiles, searchPiles, type Act, type Art, type Found } from "./catalog";
import { useTable } from "./ctx";
import { itemShelf } from "./Pack";
import { Glimpse, ruleShelf } from "./Reader";
import { pieces } from "./search";
import { spellShelf } from "./Spells";
import { monsterRows } from "./hand";

/** O que saiu da gaveta por último, enquanto a página estiver aberta. */
let recent: string[] = [];
/** As páginas lidas há pouco: o livro só abre depois que se digita, e elas precisam estar à mão antes. */
let pages: Found[] = [];

/** O livro só desce quando alguém escreve o bastante para procurar nele. */
function useBook(on: boolean, gm: boolean) {
  const [spells, items, rules] = [spellShelf.use(on), itemShelf.use(on), ruleShelf.use(on)];
  const all = useMemo(() => bookOf({ spells: spells.all, items: items.all, rules: rules.all, gm }), [spells.all, items.all, rules.all, gm]);
  const shelves = [spells, items, rules];
  return { all, failed: shelves.some((s) => s.failed), loading: shelves.some((s) => !s.all && !s.failed), retry: () => shelves.forEach((s) => s.failed && s.retry()) };
}

type Props = { ready: boolean; playing: boolean; flat: boolean; act: (a: Act) => void; onClose: () => void };

export function Find({ open, ...rest }: Props & { open: boolean }) {
  return (
    <Modal open={open} onClose={rest.onClose} aria-label="Achar" className="mx-auto mt-3 mb-auto min-[820px]:mt-[max(1.5rem,9dvh)] min-[820px]:max-w-[860px]">
      <Drawer {...rest} />
    </Modal>
  );
}

/** O teclado do celular cobre a tela sem mudar o tamanho dela: só a parte visível conta. */
function useVisible(): number {
  const [h, setH] = useState(() => window.visualViewport?.height ?? window.innerHeight);
  useEffect(() => {
    const v = window.visualViewport;
    if (!v) return;
    const on = () => setH(v.height);
    v.addEventListener("resize", on);
    return () => v.removeEventListener("resize", on);
  }, []);
  return h;
}

const Drawn = ({ art, h, maxW }: { art: Art; h: number; maxW: number }) => ("look" in art ? <Cutout look={art.look} h={h} maxW={maxW} /> : "of" in art ? <Cutout of={art.of} h={h} maxW={maxW} /> : <InkIcon name={art.icon} size={Math.min(h * 0.78, maxW)} />);

function Drawer({ ready, playing, flat, act, onClose }: Props) {
  const { view, gm, selection } = useTable();
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const tall = useVisible();
  const all = useMemo(() => catalogOf(view, { gm, picked: selection, ready, playing, flat }), [view, gm, selection, ready, playing, flat]);
  const asked = query.trim().length > 2;
  const book = useBook(asked, gm);
  const piles = useMemo(() => (query.trim() ? searchPiles(all, query, undefined, asked ? book.all : []) : openingPiles([...all, ...pages.filter((p) => gm || !(p.act?.do === "ler" && p.act.page.of === "monstro"))], recent, gm)), [all, query, gm, asked, book.all]);
  const items = piles.flatMap((p) => p.items);
  const on = Math.min(at, items.length - 1);
  const now = items[on];

  const move = (to: number) => {
    if (!items.length) return;
    const next = (to + items.length) % items.length;
    setAt(next);
    list.current?.querySelectorAll("[role=option]")[next]?.scrollIntoView({ block: "nearest" });
  };
  const choose = (f: Found) => {
    recent = [f.id, ...recent.filter((r) => r !== f.id)].slice(0, 6);
    if (!f.act) return;
    // O livro abre por cima: ao fechar, a busca está como ficou.
    if (f.act.do === "ler") pages = [f, ...pages.filter((p) => p.id !== f.id)].slice(0, 6);
    else onClose();
    act(f.act);
  };
  const press = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "ArrowDown") (e.preventDefault(), move(on + 1));
    else if (e.key === "ArrowUp") (e.preventDefault(), move(on - 1));
    else if (e.key === "Enter" && now) (e.preventDefault(), choose(now));
  };
  let i = -1;

  return (
    <div className="flex items-start">
      <Paper seed={83} className="animate-drop-in z-10 flex min-w-0 flex-1 flex-col min-[820px]:h-[500px]" style={{ maxHeight: tall - 24 }}>
        <Tape className="-top-3 left-10 -rotate-2" />
        <div className="flex items-center gap-2.5 border-b-[2.4px] border-red px-4 pt-4 pb-1.5">
          <Search size={24} strokeWidth={2.8} className="shrink-0 text-pen" aria-hidden />
          <input
            autoFocus
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={`${id}l`}
            aria-activedescendant={now ? `${id}${now.id}` : undefined}
            aria-autocomplete="list"
            aria-label="O que você procura?"
            placeholder={gm ? "goblin, capela, teia…" : "furtividade, teia…"}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="go"
            maxLength={60}
            className="min-w-0 flex-1 bg-transparent font-title text-[1.55rem] leading-tight font-bold text-ellipsis text-pen min-[820px]:text-[1.8rem] placeholder:font-normal placeholder:text-pen-soft focus-visible:shadow-none! focus-visible:outline-none!"
            value={query}
            onChange={(e) => (setQuery(e.target.value), setAt(0), list.current?.scrollTo(0, 0))}
            onKeyDown={press}
          />
          <button type="button" onClick={onClose} aria-label="Fechar" className="-mr-2 grid size-10 shrink-0 place-items-center text-pen hover:text-red">
            <X size={21} strokeWidth={2.6} />
          </button>
        </div>
        <p className="sr-only" role="status">
          {query.trim() ? (items.length === 1 ? "1 resultado" : `${items.length} resultados`) : ""}
        </p>
        <div ref={list} id={`${id}l`} role="listbox" aria-label="Resultados" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-2">
          {piles.map((p) => (
            <div key={p.title} role="group" aria-label={p.title || "Resultados"}>
              {p.title && <p className="px-2 pt-2.5 pb-0.5 font-hand text-[0.95rem] font-semibold text-graphite">{p.title}</p>}
              {p.items.map((f) => {
                const n = ++i;
                return <Row key={f.id} id={`${id}${f.id}`} item={f} on={n === on} query={query} point={() => n !== on && setAt(n)} choose={() => (setAt(n), choose(f))} />;
              })}
            </div>
          ))}
          {asked && book.failed ? (
            <p className="px-2 py-2 text-sm">
              O livro não abriu.{" "}
              <button type="button" className="link" onClick={book.retry}>
                Tentar de novo
              </button>
            </p>
          ) : asked && book.loading ? (
            <p className="px-2 py-2 text-sm text-graphite">Procurando no livro…</p>
          ) : (
            !items.length && (
              <p className="px-2 py-4">
                Nada com esse nome. Procure por {gm ? "peça, sala, monstro, magia, item" : "ataque, perícia, magia, item"} ou regra.
              </p>
            )
          )}
        </div>
        <p className="border-t-[1.5px] border-dashed border-grid px-4 py-2 font-hand text-sm font-semibold text-graphite max-[819px]:hidden">↑ ↓ escolhem, Enter faz, Esc fecha.</p>
      </Paper>
      {now && <Card key={now.id} item={now} go={() => choose(now)} open={(page) => act({ do: "ler", page })} />}
    </div>
  );
}

/** "1,5" numa linha e "m" na outra não se lê. */
const whole = (s: string): string => s.replace(/(\d) (m|PV)\b/g, "$1\u00a0$2");
/** Só lendo não se faz nada: a regra abre ali mesmo. */
const reads = (f: Found): boolean => !f.act || f.act.do === "condicao";

function Row({ id, item: f, on, query, point, choose }: { id: string; item: Found; on: boolean; query: string; point: () => void; choose: () => void }) {
  return (
    // O foco fica no campo: aqui só se aponta, e o teclado chega pelo campo.
    <div id={id} role="option" aria-selected={on} onPointerMove={(e) => e.pointerType === "mouse" && point()} onClick={choose} className={`cursor-pointer rounded-[3px] px-2 ${on ? "bg-marker" : ""}`}>
      <div className="flex min-h-12 items-center gap-2.5 min-[820px]:min-h-11">
        <span className="grid h-10 w-10 shrink-0 place-items-center">
          <Drawn art={f.art} h={38} maxW={40} />
        </span>
        {/* Em tela estreita o tipo desce para baixo do nome: "Lobo" no mapa e "Lobo" na gaveta não podem se confundir. */}
        <span className="flex min-w-0 flex-1 flex-col min-[820px]:flex-row min-[820px]:items-baseline min-[820px]:gap-2.5">
          <span className="min-w-0 truncate text-[1.05rem] leading-snug min-[820px]:flex-1">
            {pieces(query, f.name).map((p, n) => (p.hit ? <strong key={n} className="text-pen underline decoration-[1.6px] underline-offset-[3px]">{p.text}</strong> : <span key={n}>{p.text}</span>))}
          </span>
          <span className={`truncate text-sm leading-tight min-[820px]:hidden ${on ? "text-ink" : "text-graphite"}`}>{!on && f.text && reads(f) ? f.text : f.kind}</span>
          <span className={`order-last shrink-0 text-sm max-[819px]:hidden ${on ? "text-ink" : "text-graphite"}`}>{f.kind}</span>
          {f.value && <strong className="shrink-0 text-pen tabular-nums max-[819px]:hidden">{f.value}</strong>}
        </span>
        {f.value && <strong className="shrink-0 text-pen tabular-nums min-[820px]:hidden">{f.value}</strong>}
      </div>
      {on && f.text && reads(f) && <p className="pr-1 pb-2.5 pl-[50px] text-[0.95rem] leading-snug min-[820px]:sr-only">{whole(f.text)}</p>}
    </div>
  );
}

/** A ficha pautada que saiu da gaveta: o que é, por extenso, e o que o Enter faz. */
function Card({ item: f, go, open }: { item: Found; go: () => void; open: (p: Page) => void }) {
  const page = f.act?.do === "ler" ? f.act.page : null;
  // O resumo do monstro já está no site: não precisa descer o bestiário só para apontar.
  const beast = f.act?.do === "por" && f.act.what.kind === "monstro" ? f.act.what.monster : page?.of === "monstro" ? page.id : null;
  const m = beast && monsterOf(beast);
  return (
    <Paper seed={f.name.length + 7} className="mt-9 -ml-1.5 flex min-h-[290px] w-[340px] shrink-0 rotate-[0.8deg] flex-col px-6 pt-4 pb-5 max-[819px]:hidden">
      <div className="flex min-h-[104px] items-end justify-between gap-3 border-b-[2.4px] border-red pb-2">
        <div className="min-w-0">
          <p className="font-hand text-sm font-semibold text-graphite">{f.kind}</p>
          <h2 className="text-[1.95rem] leading-[1.02] break-words text-pen">{f.name}</h2>
        </div>
        <span className="shrink-0">
          <Drawn art={f.art} h={92} maxW={104} />
        </span>
      </div>
      {m && (
        <>
          <p className="border-b border-grid py-1.5">
            CA <strong>{m.ac}</strong> · <strong>{m.hp}</strong> PV · anda {m.speed} · ND {m.cr}
          </p>
          {monsterRows(beast, "").map((k) => (
            <p key={k.name} className="border-b border-grid py-1.5 leading-snug">
              <strong>
                {k.name}
                {k.hit !== undefined && ` ${signed(k.hit)}`}.
              </strong>{" "}
              {whole(attackText(k))}
            </p>
          ))}
          {m.note && <p className="border-b border-grid py-1.5 leading-snug">{m.note}</p>}
        </>
      )}
      {page && !beast && <Glimpse page={page} />}
      {f.text && <p className="bg-[linear-gradient(transparent_calc(100%-1px),var(--color-grid)_1px)] bg-[size:100%_1.75rem] pt-0.5 leading-7">{whole(f.text)}</p>}
      {f.act && f.verb && (
        <Btn look="main" className="mt-auto max-w-full self-start [&]:mt-5" onClick={go}>
          <span className="truncate">{f.verb}</span>
        </Btn>
      )}
      {f.page && (
        <button type="button" className="link mt-3 self-start text-sm" onClick={() => open(f.page!)}>
          Ler a ficha completa
        </button>
      )}
    </Paper>
  );
}
