/** O livro aberto na mesa: magia, item, regra ou, para o mestre, a ficha inteira de um monstro. */
import { useMemo, useState, type ReactNode } from "react";
import { topicsOf, type Beast, type Page, type Rule, type Told } from "../../shared/book";
import { modOf } from "../../shared/character";
import { signed } from "../../shared/dice";
import { unpack } from "../../shared/items";
import { ABILITIES, monsterOf } from "../../shared/srd";
import { Btn, Cutout, Dialog } from "../ui/kit";
import { BookText, shelfOf } from "./Book";
import { ItemPicker, ItemText, itemShelf } from "./Pack";
import { About, circleName, spellShelf } from "./Spells";
import { useTable } from "./ctx";
import type { Act } from "./catalog";
import type { FullSheet } from "./Sheet";

export const ruleShelf = shelfOf<Rule>(() => import("../../shared/rules.gen.json"));
/** Só o mestre abre, e só ao ler: são 480 kB. */
const beastShelf = shelfOf<Beast>(async () => {
  const [srd, own] = await Promise.all([import("../../shared/beasts.gen.json"), import("../../shared/own.sheets")]);
  return { default: [...(srd.default as unknown as Beast[]), ...own.default] };
});

type Leaf = { title: string; en?: string; kind: string; body: ReactNode };
/** A página pronta. `null` enquanto o texto não chega. */
function useLeaf(page: Page): { leaf: Leaf | null; failed: boolean; retry: () => void } {
  const spells = spellShelf.use(page.of === "magia");
  const items = itemShelf.use(page.of === "item");
  const rules = ruleShelf.use(page.of === "regra");
  const beasts = beastShelf.use(page.of === "monstro");
  const shelf = { magia: spells, item: items, regra: rules, monstro: beasts }[page.of];
  const leaf = useMemo((): Leaf | null => {
    if (page.of === "magia") {
      const s = spells.all?.find((x) => x.id === page.id);
      return s ? { title: s.name, en: s.en, kind: s.level ? `magia de ${circleName(s.level).toLowerCase()}` : "truque", body: <About spell={s} /> } : null;
    }
    if (page.of === "item") {
      const b = items.all?.find((x) => x.name === page.name);
      return b ? { title: b.name, en: b.en, kind: b.rarity ? "item mágico" : "equipamento", body: <ItemText item={b} /> } : null;
    }
    if (page.of === "monstro") {
      const m = monsterOf(page.id);
      const b = beasts.all?.find((x) => x.en === m.en);
      return b ? { title: m.name, en: b.en, kind: "monstro", body: <BeastText beast={b} /> } : null;
    }
    const r = rules.all?.find((x) => x.name === page.name);
    const t = r && page.topic !== undefined ? topicsOf(r)[page.topic] : undefined;
    return r ? { title: t?.name ?? r.name, ...(t ? {} : { en: r.en }), kind: t ? r.name : r.part, body: <BookText text={[t?.text ?? r.text]} /> } : null;
  }, [page, spells.all, items.all, rules.all, beasts.all]);
  return { leaf, failed: shelf.failed, retry: shelf.retry };
}

/** O começo da página, para saber se é essa. */
export function Glimpse({ page }: { page: Page }) {
  const { leaf } = useLeaf(page);
  return <div className="max-h-[262px] overflow-hidden mask-[linear-gradient(#000_78%,transparent)] pt-1">{leaf?.body}</div>;
}

const List = ({ title, told }: { title: string; told: readonly Told[] | undefined }) =>
  told ? (
    <section className="mt-4">
      <h3 className="border-b-[1.6px] border-red pb-0.5 text-[1.3rem] text-pen">{title}</h3>
      {told.map(([name, text]) => (
        <div key={name} className="mt-2">
          <BookText text={[`**${name}.** ${text}`]} />
        </div>
      ))}
    </section>
  ) : null;

function BeastText({ beast: b }: { beast: Beast }) {
  return (
    <div className="text-[0.95rem]">
      <p className="text-graphite">{b.kind}</p>
      <p className="mt-1.5 leading-snug">
        CA <strong>{b.ac}</strong> · PV <strong>{b.hp}</strong> · anda <strong>{b.speed}</strong>
      </p>
      <dl className="mt-3 grid grid-cols-6 gap-1 text-center">
        {ABILITIES.map((a, i) => (
          <div key={a} className="rounded-[3px] border-[1.4px] border-pen-soft bg-paper-2 py-1 leading-tight">
            <dt className="text-xs font-semibold text-pen">{a.toUpperCase()}</dt>
            <dd>
              <strong className="tabular-nums">{signed(modOf(b.scores[i]!))}</strong> <span className="block text-xs text-graphite tabular-nums">{b.scores[i]}</span>
            </dd>
          </div>
        ))}
      </dl>
      <dl className="mt-2.5 leading-snug">
        {b.facts.map(([k, v]) => (
          <div key={k}>
            <dt className="inline font-semibold">{k}: </dt>
            <dd className="inline">{v}</dd>
          </div>
        ))}
      </dl>
      {b.traits && (
        <div className="mt-3">
          {b.traits.map(([name, text]) => (
            <div key={name} className="mt-2">
              <BookText text={[`**${name}.** ${text}`]} />
            </div>
          ))}
        </div>
      )}
      <List title="Ações" told={b.actions} />
      <List title="Reações" told={b.reactions} />
      <List title="Ações lendárias" told={b.legendary} />
      {b.about && <p className="mt-4 border-t border-grid pt-2.5 leading-snug text-graphite">{b.about}</p>}
    </div>
  );
}

type Props = { page: Page; onClose: () => void; /** Vira a página sem fechar o livro. */ turn: (p: Page) => void; act: (a: Act) => void };
export function Reader({ page, onClose, turn, act }: Props) {
  const { view, gm, run } = useTable();
  const { leaf, failed, retry } = useLeaf(page);
  const items = itemShelf.use(page.of === "item");
  const [giving, setGiving] = useState(false);
  const [kept, setKept] = useState(false);
  const item = page.of === "item" ? items.all?.find((b) => b.name === page.name) : undefined;
  const own = view.you.role === "jogador" ? view.sheets.find((s): s is FullSheet => s.full && s.ownerId === view.you.userId) : undefined;
  const name = page.of === "monstro" ? monsterOf(page.id).name : page.of === "magia" ? "" : page.name;
  const foot =
    page.of === "regra" && page.topic !== undefined ? (
      <button type="button" className="link" onClick={() => turn({ of: "regra", name: page.name })}>
        Ler a seção inteira: {page.name}
      </button>
    ) : page.of === "monstro" && gm && view.map ? (
      <Btn look="main" onClick={() => act({ do: "por", what: { kind: "monstro", monster: page.id }, name })}>
        Pôr no mapa
      </Btn>
    ) : item && gm && view.sheets.length > 0 ? (
      <Btn look="main" onClick={() => setGiving(true)}>
        Entregar a alguém
      </Btn>
    ) : item && own ? (
      <Btn look={kept ? "plain" : "main"} disabled={kept} onClick={() => void run({ t: "item.por", sheetId: own.id, items: unpack(item) }).then(setKept)}>
        {kept ? "Está na mochila" : "Pôr na mochila"}
      </Btn>
    ) : null;
  return (
    <>
      <Dialog open onClose={onClose} title={leaf?.title ?? name} page seed={67}>
        {leaf ? (
          <div className="flex items-start gap-4">
            <div className="min-w-0 flex-1">
              <p className="mb-2 font-hand text-sm font-semibold text-graphite">{[leaf.kind, leaf.en !== leaf.title && leaf.en].filter(Boolean).join(" · ")}</p>
              {leaf.body}
            </div>
            {page.of === "monstro" && (
              <span className="shrink-0 max-sm:hidden">
                <Cutout look={page.id} h={120} maxW={120} />
              </span>
            )}
          </div>
        ) : (
          <p role="status">
            {failed ? "O livro não abriu. " : "Abrindo o livro…"}
            {failed && (
              <button type="button" className="link" onClick={retry}>
                Tentar de novo
              </button>
            )}
          </p>
        )}
        {leaf && foot && (
          <div data-foot className="sticky bottom-0 z-10 -mx-6 mt-4 border-t-[1.6px] border-pen-soft bg-paper px-6 pt-3 pb-4">
            {foot}
          </div>
        )}
      </Dialog>
      {giving && item && <ItemPicker to={[]} start={unpack(item)} onClose={() => setGiving(false)} />}
    </>
  );
}
