/** O que a ficha gasta, marcado a lápis, e os descansos que devolvem. */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { derive, type Character } from "../../shared/character";
import { countersOf, magicOf } from "../../shared/classes";
import { withMod } from "../../shared/dice";
import { EFFECT_STYLE, powerAction, powerEffect } from "../../shared/effects";
import { ARCANE, HIT_DICE, leftOf, poolsOf, type Pool, type Rest } from "../../shared/rest";
import { classOf } from "../../shared/srd";
import { Btn, Dialog, Paper } from "../ui/kit";
import { CloseX } from "./Notices";
import type { FullSheet } from "./Sheet";
import { Seats, useSeated } from "./Trial";
import { useDraft, useTable } from "./ctx";
import { actionToAsk } from "./hand";

/** Até aqui cabem bolinhas; daí para cima, um número. */
const PIPS = 6;

/* ---------- na ficha ---------- */

type Mark = (pool: string, by: number) => Promise<boolean>;

/** Espaços de magia, poderes com uso contado, dados de vida e os números da classe. */
export function Resources({ sheet, canUse, tokenId, onRoll }: { sheet: FullSheet; canUse: boolean; tokenId?: string | undefined; onRoll: ((formula: string, label: string) => void) | undefined }) {
  const { run, attack, preview } = useTable();
  useEffect(() => () => preview(null), []);
  const c = sheet.data;
  const pools = poolsOf(c);
  const magic = magicOf(c);
  const mark: Mark | undefined = canUse ? (pool, by) => run({ t: "gasto", sheetId: sheet.id, pool, by }) : undefined;
  const slots = pools.filter((p) => p.kind === "espaco");
  const powers = pools.filter((p) => p.kind === "poder");
  const counted = new Set(powers.map((p) => p.id));
  const numbers = countersOf(c).filter((n) => !counted.has(n.id));
  return (
    <>
      <h3 data-part="Recursos" className="mt-6 mb-1.5 scroll-mt-[84px] text-[1.45rem] text-pen">
        Recursos
      </h3>
      {slots.length > 0 && (
        <section aria-label="Espaços de magia">
          <p className="flex items-baseline justify-between gap-2">
            <span className="label text-sm">Espaços de magia</span>
            <span className="shrink-0 text-sm text-graphite">descanso {backOn(slots[0]!)}</span>
          </p>
          <ul className="grid grid-cols-2 gap-x-3">
            {slots.map((p) => (
              <li key={p.id} className="flex min-h-9 items-center gap-1.5">
                <span className="w-6 shrink-0 font-semibold">{p.name.split(" ")[0]}</span>
                <Uses pool={p} sheet={sheet} mark={mark} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {magic && (
        <p className="mb-2 text-sm text-graphite">{[magic.cantrips && `${magic.cantrips} truques`, magic.known ? `${magic.known} magias conhecidas` : magic.slots.some(Boolean) && "prepara as magias a cada dia"].filter(Boolean).join(", ")}</p>
      )}
      <ul>
        {powers.map((p) => {
          const act = canUse ? powerAction(c, p.id) : null;
          const ask = act ? actionToAsk(p.name, act, tokenId) : null;
          const style = act ? EFFECT_STYLE[act.effect.kind] : null;
          return (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-t border-grid py-1">
              <span className="min-w-0 leading-tight">
                {p.name}
                <span className="block text-sm text-graphite">
                  {p.id === ARCANE && `até ${arcaneSum(c)} em círculos, `}descanso {backOn(p)}
                </span>
              </span>
              <span className="ml-auto flex items-center gap-1.5">
                {act && ask && style && (
                  <span onPointerEnter={(e) => e.pointerType === "mouse" && ask.area && preview(ask)} onPointerLeave={() => ask.area && preview(null)}>
                    <Btn small title={`Usar ${p.name} (${style.label})`} onClick={() => attack(ask, act.roll?.part ?? "efeito")}>
                      <i aria-hidden className="inline-block size-2 shrink-0 rounded-full border border-pen" style={{ background: style.color }} /> {act.label}
                    </Btn>
                  </span>
                )}
                <Uses pool={p} sheet={sheet} mark={mark} />
              </span>
            </li>
          );
        })}
        <li className="border-y border-grid py-1.5">
          <HitDice sheet={sheet} canUse={canUse} mark={mark} />
        </li>
      </ul>
      <p className="mt-1 text-sm text-graphite">Cheia: dá para usar. Riscada: já foi. Embaixo do nome, o descanso que devolve.</p>
      {numbers.length > 0 && (
        <ul className="mt-1.5 grid grid-cols-2 gap-x-4" aria-label={`Números de ${classOf(c.cls).name.toLowerCase()}`}>
          {numbers.map(({ id, label, value }) => {
            const fx = powerEffect(id, c.cls);
            const dice = /^\d+d\d+$/.test(value);
            return (
              <li key={id} className="flex min-h-7 items-center justify-between gap-2 text-[0.95rem] leading-tight">
                <span>{label}</span>
                {dice && (canUse || onRoll) ? (
                  <button
                    type="button"
                    className="roll px-1.5 font-semibold text-pen underline underline-offset-2"
                    title={`Rolar ${label} (${EFFECT_STYLE[fx.kind].label})`}
                    onClick={() =>
                      canUse
                        ? attack(
                            {
                              ...(tokenId ? { tokenId } : {}),
                              name: label.slice(0, 30),
                              strike: "magia",
                              damage: value,
                              kind: fx.kind,
                              form: fx.form,
                              ...(fx.self ? { self: true } : {}),
                              ...(fx.instant ? { instant: true } : {}),
                              ...(id === "furtivo" || id === "arteMarcial" ? { cast: true } : {}),
                              verb: "usou",
                            },
                            id === "inspiracao" ? "efeito" : "dano",
                          )
                        : onRoll?.(value, label)
                    }
                  >
                    {value}
                  </button>
                ) : (
                  <strong className="shrink-0 text-right">{value}</strong>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

const backOn = (p: Pool): Rest => (p.curto >= p.max ? "curto" : "longo");
/** Metade do nível, para cima: a soma dos círculos que a recuperação arcana ou natural devolve. */
const arcaneSum = (c: Character): number => Math.ceil(c.level / 2);

function Uses({ pool, sheet, mark }: { pool: Pool; sheet: FullSheet; mark: Mark | undefined }) {
  const left = leftOf(pool, sheet.spent);
  if (pool.max > PIPS) return <Count pool={pool} left={left} mark={mark} />;
  return (
    <span className="flex shrink-0" role={mark ? "group" : "img"} aria-label={`${pool.name}: ${left} de ${pool.max}`}>
      {Array.from({ length: pool.max }, (_, i) => {
        const full = i < left;
        return mark ? (
          <button key={i} type="button" className="roll grid h-8 w-7 place-items-center [@media(pointer:coarse)]:h-9" aria-label={full ? `Gastar ${pool.name}` : `Devolver ${pool.name}`} title={full ? "Gastar" : "Devolver"} onClick={() => void mark(pool.id, full ? 1 : -1)}>
            <Pip full={full} />
          </button>
        ) : (
          <Pip key={i} full={full} />
        );
      })}
    </span>
  );
}

/** Cheia: dá para usar. Riscada: já foi. */
const Pip = ({ full }: { full: boolean }) => (
  <svg viewBox="0 0 20 20" className="size-5" aria-hidden>
    <circle cx="10" cy="10" r="7" fill={full ? "var(--color-pen)" : "none"} stroke="var(--color-pen)" strokeWidth="1.8" opacity={full ? 1 : 0.5} />
    {!full && <path d="M3 17 L17 3" stroke="var(--color-graphite)" strokeWidth="2.2" strokeLinecap="round" />}
  </svg>
);

function Count({ pool, left, mark }: { pool: Pool; left: number; mark: Mark | undefined }) {
  const draft = useDraft(String(left), (v) => {
    const n = Math.min(pool.max, Number(v.replace(/\D/g, "") || 0));
    return mark && n !== left ? mark(pool.id, left - n) : Promise.resolve(true);
  });
  if (!mark)
    return (
      <span className="shrink-0 tabular-nums">
        <strong>{left}</strong> de {pool.max}
      </span>
    );
  const step = (by: 1 | -1, name: string, off: boolean) => (
    <button type="button" className="roll grid size-8 place-items-center font-title text-2xl leading-none text-pen disabled:opacity-30" aria-label={`${name} 1 de ${pool.name}`} title={`${name} 1`} disabled={off} onClick={() => void mark(pool.id, by)}>
      {by > 0 ? "−" : "+"}
    </button>
  );
  return (
    <span className="flex shrink-0 items-center gap-0.5" role="group" aria-label={`${pool.name}: ${left} de ${pool.max}`}>
      {step(1, "Gastar", left === 0)}
      <input className="field field-sm !w-12 !px-1 text-center font-semibold tabular-nums" inputMode="numeric" maxLength={3} title="Quanto resta" aria-label={`Quanto resta de ${pool.name}`} {...draft} />
      <span className="px-0.5 text-sm text-graphite tabular-nums">de {pool.max}</span>
      {step(-1, "Devolver", left === pool.max)}
    </span>
  );
}

/** Um clique, um dado: o segundo clique antes da resposta não gasta outro. */
function useHitDie(sheet: FullSheet) {
  const { view, run } = useTable();
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const c = sheet.data;
  const d = derive(c);
  const pool = poolsOf(c).find((p) => p.id === HIT_DICE)!;
  const left = leftOf(pool, sheet.spent);
  const why = !left ? "Acabaram. Metade volta no descanso longo." : c.hp === 0 ? "No chão, precisa de cura antes." : c.hp >= d.maxHp ? "Os PV já estão cheios." : view.turn ? "No meio do combate não dá." : null;
  const roll = async () => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    await run({ t: "vida.rolar", sheetId: sheet.id });
    lock.current = false;
    setBusy(false);
  };
  return { pool, left, why, busy, roll, hp: c.hp, maxHp: d.maxHp, formula: withMod(`1d${classOf(c.cls).hitDie}`, d.mods.con) };
}

function HitDice({ sheet, canUse, mark }: { sheet: FullSheet; canUse: boolean; mark: Mark | undefined }) {
  const die = useHitDie(sheet);
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 leading-tight">
          {die.pool.name}
          <span className="block text-sm text-graphite">metade no descanso longo</span>
        </span>
        <Uses pool={die.pool} sheet={sheet} mark={mark} />
      </div>
      {canUse && (
        <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <Btn small disabled={die.busy || die.why !== null} onClick={() => void die.roll()} title="Num descanso curto: gasta um dado e recupera o que ele der">
            Recuperar {die.formula} PV
          </Btn>
          {die.why && <span className="text-sm text-graphite">{die.why}</span>}
        </p>
      )}
    </>
  );
}

/* ---------- o mestre chama ---------- */

export function AskRest({ rest, onClose }: { rest: Rest | null; onClose: () => void }) {
  return (
    <Dialog open={rest !== null} onClose={onClose} title={`Descanso ${rest ?? "curto"}`} seed={44}>
      {rest && <Ask rest={rest} onClose={onClose} />}
    </Dialog>
  );
}

function Ask({ rest, onClose }: { rest: Rest; onClose: () => void }) {
  const { view, run } = useTable();
  const people = useSeated().filter((s): s is FullSheet => s.full);
  const [who, setWho] = useState<string[]>(() => people.filter((s) => s.data.hp > 0).map((s) => s.id));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run({ t: "descanso", rest, sheetIds: who }).then((ok) => ok && onClose());
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <p>
        {rest === "curto"
          ? "Uma hora parados. Voltam os poderes de descanso curto, como ki, surto de ação e os espaços do bruxo. Cada jogador recebe um botão para gastar dados de vida."
          : "Oito horas de sono. PV cheios, espaços de magia e poderes de volta, e metade dos dados de vida. PV temporários acabam."}
      </p>
      <Seats label="Quem descansa" people={people} who={who} setWho={setWho} note={(s) => (s.full ? (s.data.hp ? `${s.data.hp}/${derive(s.data).maxHp}` : "no chão") : "")} />
      {view.turn && (
        <p role="status" className="bg-marker px-3 py-1.5 font-semibold text-pen">
          Tem um combate aberto. Encerre antes de descansar.
        </p>
      )}
      <div>
        <Btn look="main" type="submit" disabled={!who.length || view.turn !== null}>
          Descansar
        </Btn>
      </div>
    </form>
  );
}

/* ---------- o jogador se recupera ---------- */

/** Recuperação arcana ou natural ainda por usar, com espaço gasto para devolver. */
const arcaneLeft = (c: Character, spent: FullSheet["spent"]): string | null => {
  const pools = poolsOf(c);
  const power = pools.find((p) => p.id === ARCANE);
  const used = pools.some((p) => p.kind === "espaco" && Number(p.id.slice(1)) <= 5 && leftOf(p, spent) < p.max);
  return power && used && leftOf(power, spent) ? power.name : null;
};

/** Descansos de que a pessoa já disse "pronto". Fora do componente: trocar de aba do caderno não chama de novo. */
const over = new Set<string>();
/** Quem demorou mais que isto já está em outra cena. */
const FRESH_MS = 20 * 60_000;

/** Sai do diário, e não da memória da aba: quem recarregou ou chegou agora também é chamado. */
export function RestCalls({ onSheet }: { onSheet: () => void }) {
  const { view, log, undone } = useTable();
  const [, redraw] = useState(0);
  if (view.turn || view.you.role === "mestre") return null;
  const since = log.findLastIndex((l) => l.roll && l.text === "Iniciativa");
  return view.sheets.map((s) => {
    if (!s.full || s.ownerId !== view.you.userId) return null;
    const line = log.slice(since + 1).findLast((l) => l.kind === "descanso" && l.who === s.data.name && !undone.has(l.id));
    if (!line?.text.includes("curto") || over.has(line.id) || Date.now() - line.at > FRESH_MS) return null;
    return <RestCall key={line.id} sheet={s} onSheet={onSheet} onDone={() => (over.add(line.id), redraw((n) => n + 1))} />;
  });
}

function RestCall({ sheet, onDone, onSheet }: { sheet: FullSheet; onDone: () => void; onSheet: () => void }) {
  const die = useHitDie(sheet);
  const arcane = arcaneLeft(sheet.data, sheet.spent);
  if (die.why && !die.busy && !arcane) return null;
  return (
    <Paper data-called="Descanso curto" seed={33} graph className="animate-drop-in pointer-events-auto w-[min(400px,100%)] px-5 py-3" role="status">
      <p className="flex items-start gap-2">
        <span className="min-w-0 flex-1">
          <span className="block font-title text-[1.7rem] leading-tight text-pen">Descanso curto</span>
          {sheet.data.name} tem <strong>{die.hp}</strong> de {die.maxHp} PV e {die.left} {die.left === 1 ? "dado" : "dados"} de vida.
        </span>
        <CloseX onClick={onDone} />
      </p>
      {arcane && (
        <p className="mt-1 text-sm leading-snug text-graphite">
          {arcane}: devolva espaços até o 5º círculo que somem {arcaneSum(sheet.data)} ou menos, e marque o uso.{" "}
          <button type="button" className="link" onClick={onSheet}>
            Abrir a ficha
          </button>
        </p>
      )}
      <p className="mt-2 flex flex-wrap items-center gap-2">
        {!die.why && (
          <Btn look="main" disabled={die.busy} onClick={() => void die.roll()}>
            Gastar um dado ({die.formula})
          </Btn>
        )}
        <Btn onClick={onDone}>Pronto</Btn>
      </p>
    </Paper>
  );
}
