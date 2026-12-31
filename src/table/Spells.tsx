/** As magias na ficha: escolher no grimório, ler, rolar e gastar o espaço. */
import { useEffect, useMemo, useState } from "react";
import { derive } from "../../shared/character";
import { magicOf } from "../../shared/classes";
import { signed } from "../../shared/dice";
import { EFFECT_STYLE, spellEffect } from "../../shared/effects";
import { allowance, castPools, choosable, chosenCount, grantedTo, maxCircle, rollsOf, spellsOf, type Spell } from "../../shared/spells";
import { ABILITY_NAME, classOf, type Ability } from "../../shared/srd";
import { plain } from "../../shared/import";
import { Btn, Dialog, Field } from "../ui/kit";
import { SpellForm } from "./Attacks";
import { useTable, type AttackAsk } from "./ctx";
import type { FullSheet } from "./Sheet";

/** O grimório é grande: só desce quando alguém abre a ficha de quem conjura. */
let loading: Promise<Spell[]> | null = null;
const load = () =>
  (loading ??= import("../../shared/spells.gen.json").then(
    (m) => m.default as unknown as Spell[],
    (e: unknown) => ((loading = null), Promise.reject(e)),
  ));

function useSpells(): { all: Spell[] | null; failed: boolean; retry: () => void } {
  const [all, setAll] = useState<Spell[] | null>(null);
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
          {!list.length && <p className="mt-2 text-graphite">Nenhuma magia escolhida.</p>}
          {mine && (
            <p className="mt-2">
              <Btn small onClick={() => setPicking(true)}>
                Escolher magias
              </Btn>
            </p>
          )}
          {picking && <Picker all={all} sheet={sheet} onClose={() => setPicking(false)} />}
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
  const { run, attack, preview } = useTable();
  const c = sheet.data;
  const d = derive(c);
  const pools = castPools(c, sheet.spent, s);
  const open = pools.filter((p) => p.left > 0);
  const [want, setWant] = useState<string | null>(null);
  // Gasto o último do círculo escolhido, vale o menor que sobrou.
  const slot = open.find((p) => p.pool.id === want) ?? open[0];
  const rolls = rollsOf(s, c, slot?.circle ?? Math.max(s.level, pools[0]?.circle ?? 0));
  const save: Ability | undefined = s.save;
  const fx = spellEffect(s);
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
    ...(!fx.instant && s.area ? { area: s.area } : {}),
    ...(save && d.spell ? { save: { ability: save, dc: d.spell.dc } } : {}),
    verb: "lançou",
  };
  const dot = <i aria-hidden className="inline-block size-2 shrink-0 rounded-full border border-pen" style={{ background: style.color }} />;
  const hasRoll = ask.hit !== undefined || rolls.damage !== undefined || rolls.heal !== undefined;
  return (
    <li className="border-b border-grid py-1">
      <details>
        <summary className="roll cursor-pointer px-1 leading-snug pointer-coarse:py-1.5">
          <span className="font-semibold">{s.name}</span>
          <span className="text-sm text-graphite">
            {[grantedTo(s, c) && "sempre preparada", tags(s), save && d.spell && `${ABILITY_NAME[save]} CD ${d.spell.dc}`].filter(Boolean).map((t) => ` · ${t}`)}
          </span>
        </summary>
        <div className="px-1 pt-1 pb-1.5">
          <About spell={s} />
        </div>
      </details>
      <div className="flex flex-wrap items-center gap-1.5 px-1" onPointerEnter={(e) => e.pointerType === "mouse" && canRoll && s.area && preview(ask)} onPointerLeave={() => s.area && preview(null)}>
        {ask.hit !== undefined && (
          <Btn small disabled={!canRoll} title={`Rolar o ataque de ${s.name} (${style.label})`} onClick={() => attack(ask, "golpe")}>
            {dot} {signed(ask.hit)}
          </Btn>
        )}
        {rolls.damage && (
          <Btn small disabled={!canRoll} title={s.area ? `Apontar no mapa e rolar o dano (${style.label})` : `Rolar o dano de ${s.name} (${style.label})`} onClick={() => attack(ask, "dano")}>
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
      </div>
    </li>
  );
}

function Picker({ all, sheet, onClose }: { all: Spell[]; sheet: FullSheet; onClose: () => void }) {
  const { run } = useTable();
  const c = sheet.data;
  const [picked, setPicked] = useState(() => new Set(c.spells));
  const [query, setQuery] = useState("");
  const [any, setAny] = useState(false);
  const [busy, setBusy] = useState(false);
  const room = allowance(c);
  const count = chosenCount(
    all.filter((s) => picked.has(s.id)),
    c,
  );
  const offered = useMemo(() => choosable(all, c, any), [all, c, any]);
  const q = plain(query);
  // O que já está marcado aparece mesmo fora da lista: senão não haveria como tirar.
  const shown = all.filter((s) => (offered.includes(s) || (picked.has(s.id) && !grantedTo(s, c))) && (!q || plain(s.name).includes(q) || plain(s.en).includes(q)));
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
    <span className={have > max ? "marked px-1 font-semibold" : ""}>
      {have} de {max} {what}
    </span>
  );
  return (
    <Dialog open onClose={onClose} title={`Magias de ${c.name}`} seed={23}>
      <p role="status">
        {room.cantrips > 0 && <>{tally(count.cantrips, room.cantrips, "truques")}, </>}
        {tally(count.spells, room.spells, room.how === "conhece" ? "magias conhecidas" : "magias preparadas")}.
      </p>
      <p className="text-sm text-graphite">
        {maxCircle(c) ? `Até o ${maxCircle(c)}º círculo. ` : ""}
        Passar da conta vale se veio de um talento ou do mestre.
      </p>
      <Field label="Procurar" type="search" placeholder="Bola de fogo, fireball…" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
      <label className="mt-2 flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 accent-pen" checked={any} onChange={(e) => setAny(e.target.checked)} />
        Mostrar de todas as classes
      </label>
      {[...new Set(shown.map((s) => s.level))].map((n) => (
        <section key={n} aria-label={circleName(n)} className="mt-3">
          <h3 className="text-xl text-pen">{circleName(n)}</h3>
          <ul>
            {shown
              .filter((s) => s.level === n)
              .map((s) => (
                <li key={s.id} className="flex items-start gap-2 border-b border-grid py-1">
                  <input type="checkbox" id={`magia-${s.id}`} className="mt-1 size-5 shrink-0 accent-pen" checked={picked.has(s.id)} onChange={() => toggle(s.id)} />
                  <div className="min-w-0 flex-1">
                    <label htmlFor={`magia-${s.id}`} className="block cursor-pointer leading-snug font-semibold">
                      {s.name} <span className="text-sm font-normal text-graphite">{[s.school.toLowerCase(), tags(s)].filter(Boolean).join(", ")}</span>
                    </label>
                    <details>
                      <summary className="link w-fit text-sm">Ler</summary>
                      <About spell={s} />
                    </details>
                  </div>
                </li>
              ))}
          </ul>
        </section>
      ))}
      {!shown.length && <p className="mt-3 text-graphite">{offered.length ? "Nenhuma magia com esse nome." : `Um ${classOf(c.cls).name.toLowerCase()} de nível ${c.level} não tem magias da classe. Marque "todas as classes".`}</p>}
      <div className="sticky -bottom-6 -mx-6 mt-3 border-t-[1.6px] border-pen bg-paper px-6 py-3">
        <Btn look="main" disabled={busy} onClick={() => void save()}>
          Salvar magias
        </Btn>
      </div>
    </Dialog>
  );
}
