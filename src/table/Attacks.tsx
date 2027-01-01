/** Atacar: a lista de armas, a faixa que pede o alvo e o bilhete que leva o dano à peça. */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { areaName, bandOf, isCentered, metersApart, snapArea, type Point } from "../../shared/aim";
import { parseFormula, signed } from "../../shared/dice";
import { EFFECT_KINDS, EFFECT_STYLE, guessEffectKind, type EffectKind } from "../../shared/effects";
import { formatMeters } from "../../shared/map";
import { isProp } from "../../shared/room";
import { ABILITIES, ABILITY_NAME, type Ability, type Area } from "../../shared/srd";
import type { TokenView } from "../../shared/view";
import { Btn, Cutout, InkIcon, Paper } from "../ui/kit";
import { CloseX } from "./Notices";
import { byFinger } from "../ui/touch";
import { Await, Verdict } from "./Trial";
import { useTable, type AttackAsk, type AttackPart, type AttackRow } from "./ctx";

const reachText = (a: AttackRow): string => {
  if (a.area) return areaName(a.area);
  // A nota da arma já traz os metros ("arremesso 6/18 m").
  if (a.range && !/\d m/.test(a.detail)) return `${a.range.map((m) => formatMeters(m).replace(" m", "")).join("/")} m`;
  return a.reach && a.reach > 1.5 ? `alcance ${formatMeters(a.reach)}` : "";
};

export function Attacks({ rows, tokenId, disabled }: { rows: AttackRow[]; tokenId?: string | undefined; disabled?: boolean }) {
  const { attack, preview } = useTable();
  // Desmontar com o ponteiro em cima não solta o "sair": a prévia ficaria presa no mapa.
  useEffect(() => () => preview(null), []);
  if (!rows.length) return <p className="text-graphite">Nenhuma arma na ficha.</p>;
  return (
    <>
      {!disabled && tokenId && <Target tokenId={tokenId} rows={rows} />}
      <ul>
        {rows.map((k, i) => (
          <li key={`${i}${k.name}`} className="flex flex-wrap items-center gap-x-2 gap-y-1.5 border-b border-grid py-1.5">
            <InkIcon name={k.strike} size={26} />
            {/* Espada com três dados no dano tem botão largo: aí os botões descem, e o nome não quebra em quatro. */}
            <span className="min-w-[7.25rem] flex-1 leading-tight">
              <span className="font-semibold">{k.name}</span>
              <span className="block text-sm text-graphite">
                {[k.detail, reachText(k), k.save && `${ABILITY_NAME[k.save.ability]} CD ${k.save.dc}`].filter(Boolean).join(", ").replace(/(\d) m\b/g, "$1\u00a0m")}
              </span>
            </span>
            <span className="ml-auto flex gap-1.5" onPointerEnter={(e) => e.pointerType === "mouse" && !disabled && preview(k)} onPointerLeave={() => preview(null)}>
              {k.hit !== undefined && (
                <Btn small disabled={disabled} title="Rolar o ataque" onClick={() => attack(k, "golpe")}>
                  {signed(k.hit)}
                </Btn>
              )}
              {/* Teia e gavinha só prendem: não há dano a rolar. */}
              {k.damage && (
                <Btn small disabled={disabled} title={k.area ? "Apontar no mapa e rolar o dano" : "Rolar o dano"} onClick={() => attack(k, "dano")}>
                  {k.damage}
                </Btn>
              )}
              {k.damage && !k.area && (
                <Btn small disabled={disabled} className="!px-2" title="Dano crítico: o dobro dos dados" aria-label={`×2, dano crítico de ${k.name}`} onClick={() => attack({ ...k, crit: true }, "dano")}>
                  ×2
                </Btn>
              )}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** O alvo fica até cair, sumir ou alguém trocar: atacar três vezes não pede três cliques a mais. */
function Target({ tokenId, rows }: { tokenId: string; rows: AttackRow[] }) {
  const { view, targetOf, dropTarget, farHurts, setFarHurts } = useTable();
  const from = view.tokens.find((t) => t.id === tokenId);
  const to = targetOf(tokenId);
  if (!from) return null;
  if (to === undefined) return <p className="mb-1 text-sm text-graphite">Ao atacar, o mapa pede o alvo.</p>;
  const meters = to && metersApart(from, to);
  const far = meters !== null && rows.some((r) => r.hit !== undefined && bandOf(r, meters) === "longe");
  return (
    <div className="mb-1 text-[0.95rem]">
      <p className="flex items-baseline gap-2">
        <span className="min-w-0 truncate">
          Alvo: <strong className={to ? "marked px-1 text-pen" : ""}>{to ? to.name : "nenhum"}</strong>
          {meters !== null && ` a ${formatMeters(meters)}`}
        </span>
        <button type="button" className="link shrink-0 text-sm" onClick={() => dropTarget(tokenId)}>
          Trocar
        </button>
      </p>
      {far && <FarSwitch on={farHurts} set={setFarHurts} />}
    </div>
  );
}

const FarSwitch = ({ on, set }: { on: boolean; set: (on: boolean) => void }) => (
  <label className="flex items-center gap-2 text-sm">
    <input type="checkbox" className="size-4 accent-pen" checked={on} onChange={(e) => set(e.target.checked)} />
    Desvantagem em tiro longo
  </label>
);

/* ---------- magia ---------- */

export const SIZES = [1.5, 3, 4.5, 6, 9, 12, 18, 30];

/** Para a magia que não está na ficha: quem conjura diz os dados e o que ela pega. */
export function SpellForm({ tokenId, dc }: { tokenId?: string | undefined; dc: number }) {
  const { attack } = useTable();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [formula, setFormula] = useState("");
  const [shape, setShape] = useState<Area["shape"] | "alvo">("circulo");
  const [size, setSize] = useState(6);
  const [save, setSave] = useState<Ability | "">("des");
  const [kind, setKind] = useState<EffectKind | "">("");
  const [stays, setStays] = useState(false);
  const [bad, setBad] = useState(false);
  const autoKind = guessEffectKind(name);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!parseFormula(formula) || !/d/i.test(formula)) return setBad(true);
    const chosenKind: EffectKind = kind || autoKind;
    attack(
      {
        ...(tokenId ? { tokenId } : {}),
        name: name.trim() || "magia",
        strike: "magia",
        damage: formula,
        kind: chosenKind,
        form: shape === "alvo" ? "projetil" : "area",
        ...(shape === "alvo" ? { cast: true } : { area: { shape, size } }),
        ...(save && shape !== "alvo" ? { save: { ability: save, dc } } : {}),
        ...(stays && shape !== "alvo" ? { stays: { name: name.trim() || "Magia" } } : {}),
        verb: "lançou",
      },
      "dano",
    );
  };
  return (
    <div className="mt-1">
      <button type="button" className="link text-sm" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? "Fechar a magia de dano" : "Lançar magia de dano"}
      </button>
      {open && (
        <form onSubmit={submit} className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2 border-[1.6px] border-grid p-3">
          <label>
            <span className="label text-sm">Nome</span>
            <input className="field field-sm" maxLength={30} placeholder="Bola de fogo" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label>
            <span className="label text-sm">Dano</span>
            <input className={`field field-sm ${bad ? "border-red" : ""}`} placeholder="8d6" autoComplete="off" value={formula} aria-invalid={bad || undefined} title={bad ? "Tente algo como 8d6" : undefined} onChange={(e) => (setFormula(e.target.value), setBad(false))} />
          </label>
          <label>
            <span className="label text-sm">Pega</span>
            <select className="field field-sm" value={shape} onChange={(e) => setShape(e.target.value as "alvo")}>
              <option value="alvo">Um alvo</option>
              <option value="circulo">Círculo</option>
              <option value="quadrado">Quadrado</option>
              <option value="cone">Cone</option>
              <option value="linha">Linha</option>
            </select>
          </label>
          <label>
            <span className="label text-sm">Efeito</span>
            <select className="field field-sm" value={kind} onChange={(e) => setKind(e.target.value as EffectKind | "")}>
              <option value="">Auto ({EFFECT_STYLE[autoKind].label})</option>
              {EFFECT_KINDS.map((k) => (
                <option key={k} value={k}>
                  {EFFECT_STYLE[k].label}
                </option>
              ))}
            </select>
          </label>
          {shape !== "alvo" && (
            <>
              <label>
                <span className="label text-sm">{shape === "circulo" ? "Raio" : shape === "quadrado" ? "Lado" : "Tamanho"}</span>
                <select className="field field-sm" value={size} onChange={(e) => setSize(Number(e.target.value))}>
                  {SIZES.map((s) => (
                    <option key={s} value={s}>
                      {formatMeters(s)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className="label text-sm">Resistência (CD {dc})</span>
                <select className="field field-sm" value={save} onChange={(e) => setSave(e.target.value as Ability)}>
                  <option value="">Sem teste</option>
                  {ABILITIES.map((a) => (
                    <option key={a} value={a}>
                      {ABILITY_NAME[a]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2 self-end pb-1 text-sm">
                <input type="checkbox" className="size-4 accent-pen" checked={stays} onChange={(e) => setStays(e.target.checked)} />
                Fica no mapa
              </label>
            </>
          )}
          <Btn small look="main" type="submit" className="self-end">
            Mirar
          </Btn>
        </form>
      )}
    </div>
  );
}

/* ---------- a mira ---------- */

/** `back`: a mira saiu do caderno que cobria o mapa; desistir volta para ele. `stays`: a área fica no mapa depois. */
export type Aiming = { ask: AttackAsk; part: AttackPart; from: TokenView; back: boolean; stays: boolean };

type BannerProps = { aiming: Aiming; slim: boolean; /** Celular deitado: tudo numa linha só. */ low: boolean; onPick: (t: TokenView | null) => void; onArea: (p: Point) => void; onStays: (on: boolean) => void; onPoint: (id: string | null) => void; onCancel: () => void };

/** O caminho sem mouse: os mais próximos viram botões, e Enter rola sem alvo. */
export function AimBanner({ aiming, slim, low, onPick, onArea, onStays, onPoint, onCancel }: BannerProps) {
  const { view, farHurts, setFarHurts } = useTable();
  const { ask, part, from: start } = aiming;
  const from = view.tokens.find((t) => t.id === start.id) ?? start;
  const free = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    free.current?.focus({ preventScroll: true });
    return () => {
      if (before?.isConnected) before.focus({ preventScroll: true });
    };
  }, []);

  const rival = (t: TokenView) => (t.kind === "monstro") !== (from.kind === "monstro");
  const helpful = ask.self === true || part === "cura";
  const near = view.tokens
    .filter((t) => !isProp(t.look) && (helpful && !ask.area ? !t.down || !rival(t) : t.id !== from.id && !t.down))
    .map((t) => ({ t, meters: t.id === from.id ? 0 : metersApart(from, t) }))
    .sort((a, b) => {
      if (helpful && !ask.area) {
        if (a.t.id === from.id) return -1;
        if (b.t.id === from.id) return 1;
        return Number(rival(a.t)) - Number(rival(b.t)) || a.meters - b.meters;
      }
      return Number(rival(b.t)) - Number(rival(a.t)) || a.meters - b.meters;
    })
    .slice(0, 6);
  const pick = (t: TokenView) => {
    if (!ask.area) return onPick(t);
    onArea(snapArea(ask.area, t.x + t.size / 2, t.y + t.size / 2));
  };
  /** Só pergunta da desvantagem quem tem alguém longe para atingir. */
  const long = part === "golpe" && near.some(({ meters }) => bandOf(ask, meters) === "longe");
  const what = (
    <>
      <strong className="text-pen">{ask.name}</strong>
      {!ask.area
        ? byFinger() ? ": toque no alvo." : ": clique no alvo."
        : byFinger()
          ? `: toque ${isCentered(ask.area) ? "no centro" : "para onde ela vai"}. O primeiro toque mostra, o segundo confirma.`
          : `: aponte o ${ask.area.shape === "linha" ? "lado" : ask.area.shape === "cone" ? "cone" : "centro"} no mapa e clique.`}
    </>
  );
  const freeVerb = part === "efeito" && !ask.damage ? (ask.verb === "usou" ? "Usar" : "Lançar") : "Rolar";
  const none = (
    <button ref={free} type="button" className={`btn btn-sm whitespace-nowrap ${slim ? "!min-h-9" : ""}`} onClick={() => onPick(null)}>
      {ask.area ? `${freeVerb} sem apontar` : `${freeVerb} sem alvo`}
    </button>
  );
  const cancel = (
    <button type="button" className="link shrink-0 text-sm" onClick={onCancel} title="Esc">
      Cancelar
    </button>
  );
  const list = (near.length > 0 || slim) && (
    <ul data-fade={slim || undefined} className={`flex items-center gap-1.5 ${slim ? "no-bar overflow-x-auto" : "mt-1.5 flex-wrap justify-center"} ${low ? "min-w-0 flex-1" : slim ? "-mx-2.5 mt-1.5 pl-2.5" : ""}`}>
      {near.map(({ t, meters }) => (
        <li key={t.id} className="shrink-0">
          <button
            type="button"
            className={`roll flex items-center gap-1.5 border-[1.6px] px-2 text-sm ${slim ? "py-1.5" : "py-0.5"} ${bandOf(ask, meters) === "fora" ? "border-dashed border-grid text-graphite" : "border-pen-soft"}`}
            onClick={() => pick(t)}
            onPointerEnter={() => onPoint(t.id)}
            onPointerLeave={() => onPoint(null)}
            onFocus={() => onPoint(t.id)}
            onBlur={() => onPoint(null)}
          >
            {t.doll ? <Cutout of={t.doll} h={22} maxW={24} /> : <Cutout look={t.look} h={22} maxW={24} />}
            <span>
              <strong>{t.id === from.id ? "Em si" : t.name}</strong>
              {t.id !== from.id && ` · ${formatMeters(meters)}`}
            </span>
          </button>
        </li>
      ))}
      {slim && <li className="shrink-0">{none}</li>}
    </ul>
  );
  return (
    <Paper seed={83} className={`animate-drop-in pointer-events-auto max-w-[820px] ${slim ? `w-full px-2.5 pb-3.5 ${low ? "pt-1.5" : "pt-2"}` : "px-4 py-2"}`} role="region" aria-label="Escolher o alvo">
      {slim ? (
        <div className="flex items-center gap-3">
          <p className={`leading-tight ${low ? "max-w-[230px] shrink-0 text-sm" : "min-w-0 flex-1"}`}>{what}</p>
          {low && list}
          {cancel}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
          <p>{what}</p>
          {none}
          {cancel}
        </div>
      )}
      {long && (
        <div className={`mt-1 flex ${slim ? "" : "justify-center"}`}>
          <FarSwitch on={farHurts} set={setFarHurts} />
        </div>
      )}
      {ask.stays && ask.area && (
        <label className={`mt-1 flex items-center gap-2 text-sm ${slim ? "" : "justify-center"}`}>
          <input type="checkbox" className="size-4 accent-pen" checked={aiming.stays} onChange={(e) => onStays(e.target.checked)} />
          Fica no mapa{ask.stays.rounds ? ` por ${ask.stays.rounds === 1 ? "1 rodada" : `${ask.stays.rounds} rodadas`}` : ""}
        </label>
      )}
      {!low && list}
    </Paper>
  );
}

/** O ataque que acabou de rolar. `hint` é a conta com a CA, e só o mestre recebe. */
export type Follow = { ask: AttackAsk; target: string | null; total?: number | undefined; crit?: boolean | undefined; hint?: string | undefined };

/** O dano vem até a pessoa. O 20 no dado já puxa o crítico; o resto quem sabe é a mesa. */
export function FollowRow({ follow: { ask, target, total, crit, hint }, slim, onDone }: { follow: Follow; slim: boolean; onDone: () => void }) {
  const { attack } = useTable();
  const go = (double: boolean) => (onDone(), attack(double ? { ...ask, crit: true } : ask, "dano"));
  return (
    <span className={`flex items-center gap-y-1.5 ${slim ? "gap-x-2" : "flex-wrap gap-x-2.5"}`} role="status">
      <span className={slim ? "min-w-0 flex-1 leading-tight" : ""}>
        {total !== undefined && <strong className="mr-1.5 font-title text-2xl leading-none font-black text-pen">{total}</strong>}
        {/* No celular o papel do dado, logo acima, já diz em quem foi. */}
        <span className={slim && total !== undefined ? "sr-only" : ""}>{target ? `em ${target}. ` : `com ${ask.name}. `}</span>
        {crit ? "Crítico!" : (hint ?? "Acertou?")}
      </span>
      <Btn small look={crit || hint?.endsWith("erra") ? "plain" : "main"} onClick={() => go(false)}>
        Dano {ask.damage}
      </Btn>
      <Btn small look={crit ? "main" : "plain"} onClick={() => go(true)}>
        Crítico
      </Btn>
      <CloseX onClick={onDone} />
    </span>
  );
}
/** Sem bilhete da vez (fora do combate, ou atacando fora de hora), a mesma pergunta num papel só dela. */
export const FollowUp = ({ follow, slim, onDone }: { follow: Follow; slim: boolean; onDone: () => void }) => (
  <Paper seed={85} className={`animate-drop-in pointer-events-auto ${slim ? "w-full px-2.5 pt-2 pb-3.5" : "px-4 py-2"}`}>
    <FollowRow follow={follow} slim={slim} onDone={onDone} />
  </Paper>
);

/* ---------- bilhete do mestre ---------- */

/** `left`: quem ainda não levou. A lista é a de quando os dados caíram: andar depois não tira ninguém da explosão. */
export type Note = { id: string; who: string; text: string; total: number; left: string[]; area: boolean; save?: { ability: Ability; dc: number }; crit: boolean };

export function DamageNotes({ notes, settle }: { notes: Note[]; settle: (id: string, tokenIds: string[]) => void }) {
  const { view, run, runAll } = useTable();
  /** Cada grupo leva um tanto; tudo volta num Desfazer só. */
  const hurt = (n: Note, ...groups: [ids: string[], delta: number][]) => {
    settle(n.id, groups.flatMap(([ids]) => ids));
    void runAll(groups.flatMap(([ids, delta]) => (ids.length && delta ? [{ t: "pv" as const, tokenIds: ids, delta: -delta, of: n.id, ...(n.crit ? { crit: true } : {}) }] : [])));
  };
  return notes.slice(-3).map((n) => {
    const left = n.left.flatMap((id) => view.tokens.find((t) => t.id === id) ?? []);
    if (!left.length) return null;
    const half = Math.floor(n.total / 2);
    const many = left.length > 1;
    const trial = view.trial?.of === n.id ? view.trial : null;
    const seatOf = (t: TokenView) => trial?.seats.find((s) => s.id === (t.charId ?? t.id));
    const all = left.map((t) => t.id);
    const saved = left.filter((t) => seatOf(t)?.ok).map((t) => t.id);
    const rolled = left.every((t) => seatOf(t)?.total !== undefined);
    const { save } = n;
    return (
      <Paper key={n.id} data-called={`${n.total} de dano de ${n.who}`} seed={n.total + 7} className="animate-drop-in pointer-events-auto max-w-[460px] px-4 py-2" role="status">
        <p className="flex items-center gap-2">
          <span className="min-w-0 flex-1">
            <strong className="text-pen">{n.who}</strong> {n.text}: <strong className="text-[1.15em]">{n.total}</strong>
          </span>
          {trial && rolled && many ? (
            <Btn small look="red" className="shrink-0" title="Quem falhou leva tudo; quem passou, metade" onClick={() => hurt(n, [all.filter((id) => !saved.includes(id)), n.total], [saved, half])}>
              Aplicar em todos
            </Btn>
          ) : (
            many && !trial && (
              <Btn small look={save ? "plain" : "red"} className="shrink-0" onClick={() => hurt(n, [all, n.total])}>
                Tirar de todos
              </Btn>
            )
          )}
          <CloseX onClick={() => settle(n.id, n.left)} />
        </p>
        {save && !trial && (
          <p className="flex flex-wrap items-center gap-2 pt-1 pb-1.5">
            <Btn small look="main" title="Cada jogador rola a sua num clique; os monstros rolam na hora" onClick={() => void run({ t: "teste.pedir", what: { kind: "resistencia", ability: save.ability }, ids: all, dc: save.dc, of: n.id })}>
              Pedir resistência
            </Btn>
            <span className="text-sm text-graphite">
              {ABILITY_NAME[save.ability]} CD {save.dc}
            </span>
          </p>
        )}
        {trial && (
          <p className="text-sm text-graphite">
            {trial.name} CD {trial.dc}
          </p>
        )}
        <ul className="max-h-44 overflow-y-auto">
          {left.map((t) => {
            const seat = seatOf(t);
            return (
              <li key={t.id} className="flex flex-wrap items-center justify-end gap-1.5 py-0.5">
                <span className="flex min-w-20 flex-1 items-baseline gap-1">
                  <span className="truncate">{t.name}</span>
                  <span className="shrink-0 text-sm text-graphite tabular-nums">
                    {t.hp}/{t.maxHp}
                  </span>
                </span>
                {seat && (seat.total === undefined ? <Await seat={seat} /> : <Verdict seat={seat} />)}
                <Btn small look={seat?.ok || (seat && seat.total === undefined) ? "plain" : "red"} onClick={() => hurt(n, [[t.id], n.total])}>
                  Tirar {n.total}
                </Btn>
                {half > 0 && (
                  <Btn small look={seat?.ok ? "red" : "plain"} title={n.area ? "Passou na resistência" : "Resistente a esse dano"} onClick={() => hurt(n, [[t.id], half])}>
                    Metade ({half})
                  </Btn>
                )}
              </li>
            );
          })}
        </ul>
      </Paper>
    );
  });
}
