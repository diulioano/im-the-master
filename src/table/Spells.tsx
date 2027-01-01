/** As magias na ficha: escolher no grimório, ler, rolar e gastar o espaço. */
import { useEffect, useMemo, useState } from "react";
import { derive, type Character } from "../../shared/character";
import { magicOf } from "../../shared/classes";
import { signed } from "../../shared/dice";
import { EFFECT_STYLE, spellEffect } from "../../shared/effects";
import { allowance, castPools, choosable, chosenCount, grantedTo, maxCircle, rollsOf, roomLeft, spellsOf, suggestSpells, type Spell } from "../../shared/spells";
import { ABILITY_NAME, classOf, type Ability } from "../../shared/srd";
import { plain } from "../../shared/import";
import { spellArea, stayOf } from "../../shared/zones";
import { Btn, Dialog, Field } from "../ui/kit";
import { SpellForm } from "./Attacks";
import { useTable, type AttackAsk } from "./ctx";
import { EndFocus } from "./Focus";
import type { FullSheet } from "./Sheet";

/** O grimório é grande: só desce quando alguém abre a ficha de quem conjura. */
let loading: Promise<Spell[]> | null = null;
let ready: Spell[] | null = null;
const load = () =>
  (loading ??= import("../../shared/spells.gen.json").then(
    (m) => (ready = m.default as unknown as Spell[]),
    (e: unknown) => ((loading = null), Promise.reject(e)),
  ));

function useSpells(): { all: Spell[] | null; failed: boolean; retry: () => void } {
  const [all, setAll] = useState(ready);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let live = true;
    load().then(
      (list) => live && setAll(list),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [tries]);
  return { all, failed, retry: () => (setFailed(false), setTries((n) => n + 1)) };
}

const circleName = (n: number) => (n ? `${n}º círculo` : "Truques");
/** "3 truques e 1 magia"; vazio quando não falta nada. */
const lack = ({ cantrips: t, spells: m }: { cantrips: number; spells: number }): string => [t && (t === 1 ? "1 truque" : `${t} truques`), m && (m === 1 ? "1 magia" : `${m} magias`)].filter(Boolean).join(" e ");

type Props = { sheet: FullSheet; canRoll: boolean; mine: boolean; tokenId: string | undefined };
export function Spells({ sheet, canRoll, mine, tokenId }: Props) {
  const { attack, preview } = useTable();
  const c = sheet.data;
  const d = derive(c);
  const { all, failed, retry } = useSpells();
  const [picking, setPicking] = useState(false);
  useEffect(() => () => preview(null), []);
  // Guerreiro e companhia só ganham a parte se trouxeram alguma magia escolhida.
  if (!magicOf(c) && !c.spells?.length) return null;
  const list = all ? spellsOf(all, c) : [];
  const circles = [...new Set(list.map((s) => s.level))];
  const none = !c.spells?.length;
  const fits = mine && all ? lack(roomLeft(all, c, new Set(c.spells))) : "";
  return (
    <>
      <h3 data-part="Magias" className="mt-6 mb-1.5 scroll-mt-[84px] text-[1.45rem] text-pen">
        Magias
      </h3>
      {d.spell && (
        <>
          <p className="flex flex-wrap items-center gap-2">
            {ABILITY_NAME[d.spell.ability]}: CD <strong>{d.spell.dc}</strong>
            <Btn small disabled={!canRoll} onClick={() => attack({ ...(tokenId ? { tokenId } : {}), name: "magia", strike: "magia", kind: "energia", form: "projetil", hit: d.spell!.attack, damage: "" }, "golpe")}>
              ataque {signed(d.spell.attack)}
            </Btn>
          </p>
          {canRoll && <SpellForm tokenId={tokenId} dc={d.spell.dc} />}
        </>
      )}
      {failed ? (
        <p className="mt-2 text-graphite">
          O grimório não abriu.{" "}
          <button type="button" className="link" onClick={retry}>
            Tentar de novo
          </button>
        </p>
      ) : !all ? (
        <p className="mt-2 text-graphite" role="status">
          Abrindo o grimório…
        </p>
      ) : (
        <>
          {circles.map((n) => (
            <section key={n} aria-label={circleName(n)} className="mt-2">
              <p className="label text-sm">{circleName(n)}</p>
              <ul>
                {list
                  .filter((s) => s.level === n)
                  .map((s) => (
                    <Entry key={s.id} spell={s} sheet={sheet} canRoll={canRoll} tokenId={tokenId} />
                  ))}
              </ul>
            </section>
          ))}
          {!list.length && !fits && <p className="mt-2 text-graphite">Nenhuma magia escolhida.</p>}
          {mine && (
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              {fits && (
                <span className={none ? "" : "text-sm text-graphite"}>
                  {none ? "Falta escolher" : "Ainda cabem"} {fits}.
                </span>
              )}
              <Btn small look={none && fits ? "main" : "plain"} onClick={() => setPicking(true)}>
                {none ? "Escolher magias" : "Trocar magias"}
              </Btn>
            </p>
          )}
          {picking && <SpellPicker sheet={sheet} onClose={() => setPicking(false)} />}
        </>
      )}
    </>
  );
}

/** O que a magia diz: o mesmo texto na ficha e na hora de escolher. */
function About({ spell: s }: { spell: Spell }) {
  return (
    <>
      <dl className="text-sm text-graphite">
        {(
          [
            ["Escola", s.school],
            ["Conjuração", s.time],
            ["Alcance", s.range],
            ["Duração", `${s.concentration ? "concentração, " : ""}${s.duration.toLowerCase()}`],
            ["Componentes", s.components],
          ] as const
        ).map(([k, v]) => (
          <div key={k}>
            <dt className="inline font-semibold">{k}: </dt>
            <dd className="inline">{v}</dd>
          </div>
        ))}
      </dl>
      {s.text.map((p, i) => (
        <p key={i} className="mt-1 leading-snug whitespace-pre-line">
          {p.replace(/\*\*\*|\*\*|###? /g, "")}
        </p>
      ))}
    </>
  );
}

const tags = (s: Spell) => [s.concentration && "concentração", s.ritual && "ritual"].filter(Boolean).join(", ");

function Entry({ spell: s, sheet, canRoll, tokenId }: { spell: Spell; sheet: FullSheet; canRoll: boolean; tokenId: string | undefined }) {
  const { view, run, attack, preview } = useTable();
  const caster = view.tokens.find((t) => t.id === tokenId);
  const held = caster?.focus?.spell;
  const c = sheet.data;
  const d = derive(c);
  const pools = castPools(c, sheet.spent, s);
  const open = pools.filter((p) => p.left > 0);
  const [want, setWant] = useState<string | null>(null);
  // Gasto o último do círculo escolhido, vale o menor que sobrou.
  const slot = open.find((p) => p.pool.id === want) ?? open[0];
  const rolls = rollsOf(s, c, slot?.circle ?? Math.max(s.level, pools[0]?.circle ?? 0));
  const save: Ability | undefined = s.save;
  const area = spellArea(s);
  const stay = stayOf(s);
  const fx = spellEffect({ ...s, area });
  const style = EFFECT_STYLE[fx.kind];
  const ask: AttackAsk = {
    ...(tokenId ? { tokenId } : {}),
    name: s.name.slice(0, 30),
    strike: "magia",
    damage: rolls.damage ?? "",
    kind: fx.kind,
    form: fx.form,
    ...(fx.self ? { self: true } : {}),
    ...(fx.instant ? { instant: true } : {}),
    ...(!s.attack && rolls.damage ? { cast: true } : {}),
    ...(s.attack && d.spell ? { hit: d.spell.attack } : {}),
    ...(!fx.instant && area ? { area } : {}),
    ...(save && d.spell ? { save: { ability: save, dc: d.spell.dc } } : {}),
    ...(s.concentration ? { focus: s.name.slice(0, 60) } : {}),
    ...(stay ? { stays: { name: s.name.slice(0, 60), ...stay } } : {}),
    verb: "lançou",
  };
  const dot = <i aria-hidden className="inline-block size-2 shrink-0 rounded-full border border-pen" style={{ background: style.color }} />;
  const hasRoll = ask.hit !== undefined || rolls.damage !== undefined || rolls.heal !== undefined;
  return (
    <li className="border-b border-grid py-1">
      <details>
        <summary className="roll cursor-pointer px-1 leading-snug pointer-coarse:py-1.5">
          <span className="font-semibold">{s.name}</span>
          {held && held === ask.focus && <span className="marked ml-1.5 px-1 text-sm font-semibold text-pen">concentrando</span>}
          <span className="text-sm text-graphite">
            {[grantedTo(s, c) && "sempre preparada", held && held === ask.focus ? s.ritual && "ritual" : tags(s), save && d.spell && `${ABILITY_NAME[save]} CD ${d.spell.dc}`].filter(Boolean).map((t) => ` · ${t}`)}
          </span>
        </summary>
        <div className="px-1 pt-1 pb-1.5">
          <About spell={s} />
        </div>
      </details>
      <div className="flex flex-wrap items-center gap-1.5 px-1" onPointerEnter={(e) => e.pointerType === "mouse" && canRoll && area && preview(ask)} onPointerLeave={() => area && preview(null)}>
        {ask.hit !== undefined && (
          <Btn small disabled={!canRoll} title={`Rolar o ataque de ${s.name} (${style.label})`} onClick={() => attack(ask, "golpe")}>
            {dot} {signed(ask.hit)}
          </Btn>
        )}
        {rolls.damage && (
          <Btn small disabled={!canRoll} title={area ? `Apontar no mapa e rolar o dano (${style.label})` : `Rolar o dano de ${s.name} (${style.label})`} onClick={() => attack(ask, "dano")}>
            {ask.hit === undefined && dot} dano {rolls.damage}
          </Btn>
        )}
        {rolls.heal && (
          <Btn small disabled={!canRoll} title={`Lançar e rolar a cura de ${s.name}`} onClick={() => attack({ ...ask, damage: rolls.heal!, self: true }, "cura")}>
            {dot} cura {rolls.heal}
          </Btn>
        )}
        {!hasRoll && (
          <Btn small disabled={!canRoll} title={`Lançar ${s.name} (${style.label})`} onClick={() => attack({ ...ask, damage: "" }, "efeito")}>
            {dot} Lançar
          </Btn>
        )}
        {rolls.flat && <span className="text-sm">cura {rolls.flat} PV</span>}
        {s.level > 0 && pools.length > 0 && (
          <span className="ml-auto flex items-center gap-1.5">
            {open.length > 1 && (
              <select aria-label={`Círculo para ${s.name}`} className="field field-sm w-auto" value={slot?.pool.id} disabled={!canRoll} onChange={(e) => setWant(e.target.value)}>
                {open.map((p) => (
                  <option key={p.pool.id} value={p.pool.id}>
                    {p.circle}º ({p.left})
                  </option>
                ))}
              </select>
            )}
            <Btn small disabled={!canRoll || !slot} title="Marcar um espaço de magia como usado" onClick={() => slot && void run({ t: "gasto", sheetId: sheet.id, pool: slot.pool.id, by: 1 })}>
              {slot ? `Gastar ${slot.circle}º` : "Sem espaço"}
            </Btn>
          </span>
        )}
        {held && canRoll && ask.focus && (
          <p className="w-full text-sm text-graphite">
            {held === ask.focus ? (
              <EndFocus token={caster!} />
            ) : (
              <>
                Lançar encerra a concentração em <strong>{held}</strong>.
              </>
            )}
          </p>
        )}
      </div>
    </li>
  );
}

/** O que decide a escolha, sem abrir o texto: quanto rola, de onde alcança e o que ela pede. */
function facts(s: Spell, c: Character): string {
  const r = rollsOf(s, c, s.level);
  const heal = r.heal ?? r.flat;
  return [r.damage && `dano ${r.damage}`, heal && `cura ${heal}`, s.range.toLowerCase().replace(" ", "\u00a0"), s.time !== "1 ação" && s.time, tags(s)].filter(Boolean).join(" · ");
}

function Choice({ spell: s, c, on, toggle }: { spell: Spell; c: Character; on: boolean; toggle: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="border-b border-grid py-1.5">
      <div className="flex items-start gap-2.5">
        <input type="checkbox" id={`magia-${s.id}`} className="mt-0.5 size-5 shrink-0 accent-pen" checked={on} onChange={() => toggle(s.id)} />
        <label htmlFor={`magia-${s.id}`} className="min-w-0 flex-1 cursor-pointer leading-snug">
          <span className={`font-semibold ${on ? "marked px-1 text-pen" : ""}`}>{s.name}</span>
          <span className="block text-sm text-graphite">{facts(s, c)}</span>
        </label>
        <button type="button" className="link reach shrink-0 text-sm" aria-expanded={open} aria-label={`${open ? "Fechar" : "Ler"} ${s.name}`} onClick={() => setOpen(!open)}>
          {open ? "Fechar" : "Ler"}
        </button>
      </div>
      {open && (
        <div className="pt-1 pb-1.5 pl-[30px]">
          <About spell={s} />
        </div>
      )}
    </li>
  );
}

type Shelf = "classe" | "todas" | "minhas";

/** Escolher as magias: abre da ficha, ou do aviso de quem acabou de criar o personagem. */
export function SpellPicker({ sheet, onClose }: { sheet: FullSheet; onClose: () => void }) {
  const { all, failed, retry } = useSpells();
  const { run } = useTable();
  const c = sheet.data;
  const [picked, setPicked] = useState<ReadonlySet<string>>(() => new Set(c.spells));
  const [query, setQuery] = useState("");
  const [shelf, setShelf] = useState<Shelf>("classe");
  const [busy, setBusy] = useState(false);
  const list = all ?? [];
  const room = allowance(c);
  const mine = list.filter((s) => picked.has(s.id) && !grantedTo(s, c));
  const count = chosenCount(mine, c);
  const over = count.cantrips > room.cantrips || count.spells > room.spells;
  const offered = useMemo(() => new Set(choosable(list, c, shelf === "todas")), [all, c, shelf]);
  const fits = all ? lack(roomLeft(all, c, picked)) : "";
  const rest = useMemo(() => (all ? suggestSpells(all, c, picked) : []), [all, c, picked]);
  const q = plain(query);
  // O que já está marcado aparece mesmo fora da lista: senão não haveria como tirar.
  const shown = (shelf === "minhas" ? mine : list.filter((s) => offered.has(s) || mine.includes(s))).filter((s) => !q || plain(s.name).includes(q) || plain(s.en).includes(q));
  const was = c.spells ?? [];
  const changed = picked.size !== was.length || was.some((id) => !picked.has(id));
  const toggle = (id: string) =>
    setPicked((old) => {
      const next = new Set(old);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const save = async () => {
    setBusy(true);
    const spells = [...picked];
    const ok = await run({ t: "ficha.salvar", sheetId: sheet.id, data: { ...c, spells: spells.length ? spells : undefined } });
    setBusy(false);
    if (ok) onClose();
  };
  const tally = (have: number, max: number, what: string) => (
    <span className={`whitespace-nowrap ${have > max ? "marked px-1" : ""}`}>
      <strong className="tabular-nums">
        {have} de {max}
      </strong>{" "}
      {what}
    </span>
  );
  const shelves: [Shelf, string][] = [["classe", "Da classe"], ["todas", "Todas"], ["minhas", `Escolhidas (${mine.length})`]];
  return (
    <Dialog open onClose={onClose} title={`Magias de ${c.name}`} seed={23} unsaved={changed ? "Se fechar agora, as magias ficam como estavam antes." : undefined}>
      {!all ? (
        <p className="pb-6" role="status">
          {failed ? "O grimório não abriu. " : "Abrindo o grimório…"}
          {failed && (
            <button type="button" className="link" onClick={retry}>
              Tentar de novo
            </button>
          )}
        </p>
      ) : (
        <>
          <p className="text-graphite">
            {maxCircle(c) ? `Até o ${maxCircle(c)}º círculo. ` : ""}
            {room.how === "prepara" ? "Dá para trocar a cada descanso longo." : "Dá para trocar uma quando sobe de nível."}
          </p>
          {rest.length > 0 && (
            <p className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span>
                <span className="marked px-1 font-semibold">Cabem mais {fits}.</span>
              </span>
              <Btn small title="Marca as mais úteis para começar. Dá para mudar antes de salvar." onClick={() => (setPicked(new Set([...picked, ...rest])), setShelf("minhas"), setQuery(""))}>
                Escolher por mim
              </Btn>
            </p>
          )}
          <Field className="mt-3" label="Procurar" type="search" placeholder="Bola de fogo, fireball…" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
          <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Quais mostrar">
            {shelves.map(([id, name]) => (
              <Btn key={id} small aria-pressed={shelf === id} onClick={() => setShelf(id)}>
                {name}
              </Btn>
            ))}
          </div>
          {[...new Set(shown.map((s) => s.level))].map((n) => (
            <section key={n} aria-label={circleName(n)} className="mt-4">
              <h3 className="text-xl text-pen">{circleName(n)}</h3>
              <ul>
                {shown
                  .filter((s) => s.level === n)
                  .map((s) => (
                    <Choice key={s.id} spell={s} c={c} on={picked.has(s.id)} toggle={toggle} />
                  ))}
              </ul>
            </section>
          ))}
          {!shown.length && <p className="mt-3 text-graphite">{q ? "Nenhuma magia com esse nome." : shelf === "minhas" ? "Nenhuma escolhida ainda." : `Um ${classOf(c.cls).name.toLowerCase()} de nível ${c.level} não tem magias da classe. Veja em “Todas”.`}</p>}
          {/* A conta mora junto do botão: no alto da lista, sumia na primeira rolada. */}
          <div data-foot className="sticky bottom-0 z-10 -mx-6 mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t-[1.6px] border-pen-soft bg-paper px-6 pt-3 pb-4">
            <Btn look="main" disabled={busy || !changed} onClick={() => void save()}>
              Salvar magias
            </Btn>
            <p role="status" className="flex min-w-0 flex-1 flex-col text-sm leading-snug">
              {room.cantrips > 0 && tally(count.cantrips, room.cantrips, count.cantrips === 1 && room.cantrips === 1 ? "truque" : "truques")}
              {tally(count.spells, room.spells, room.how === "conhece" ? "conhecidas" : "preparadas")}
            </p>
            {over && <p className="w-full text-sm text-graphite">Passar da conta vale se veio de um talento ou do mestre.</p>}
          </div>
        </>
      )}
    </Dialog>
  );
}
