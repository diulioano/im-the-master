/**
 * O varal, no alto da mesa. Fora do combate mostra o grupo; no combate, os
 * mesmos papéis viram a ordem de iniciativa. É o único lugar em que a vida do
 * grupo está sempre à vista, e só mostra o que a visão da pessoa já traz.
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Hand, Swords, Undo2, UserPlus } from "lucide-react";
import { derive, type CharacterSummary } from "../../shared/character";
import { CONDITIONS, PROPS, classOf, raceOf, type ConditionId } from "../../shared/srd";
import { STICKERS, type TokenView, type View } from "../../shared/view";
import { Btn, Cutout, InkIcon, Peg } from "../ui/kit";
import { focusName } from "./Focus";
import { nextUp } from "./hand";
import { useTable, type TableCtx } from "./ctx";
import { HpBar } from "./Sheet";
import { STICK_MS, Sticker } from "./Stickers";

/** Começar o combate com quem os jogadores estão vendo. */
export function startOf(view: View, run: TableCtx["run"]): { present: TokenView[]; ready: boolean; start: () => void } {
  const present = view.tokens.filter((t) => t.kind !== "objeto" && !t.unseen && !(t.look in PROPS));
  const ready = !view.turn && present.length > 0 && view.maps.some((m) => m.active && m.id === view.map?.id);
  return { present, ready, start: () => void run({ t: "iniciativa.rolar", tokenIds: present.map((t) => t.id) }) };
}
export function useStart() {
  const { view, run } = useTable();
  return startOf(view, run);
}

/** Quem joga e tem papel pendurado agora: é nele que cola a figurinha. */
export function hungPlayers(view: View): Set<string> {
  const players = view.table.members.filter((m) => m.role === "jogador").map((m) => m.userId);
  if (!view.turn) return new Set(players);
  const seen = new Set(view.turn.order.map((e) => view.tokens.find((t) => t.id === e.tokenId)?.charId));
  return new Set(players.filter((id) => view.sheets.some((s) => s.ownerId === id && seen.has(s.id))));
}

type Clip = {
  key: string;
  /** Quem joga com este papel. */
  owner?: string | undefined;
  name: string;
  hue: string;
  doll?: CharacterSummary | undefined;
  look?: string;
  hp?: number | undefined;
  maxHp?: number | undefined;
  down: boolean;
  away?: boolean;
  now?: boolean;
  /** Joga logo depois. */
  soon?: boolean;
  init?: number;
  conditions: ConditionId[];
  focus?: TokenView["focus"];
  /** Tem Inspiração guardada. */
  star: boolean;
  title: string;
  open: () => void;
};

const HUES = { monstro: "#d8262f", npc: "#f2c230", personagem: "#2f6fde", objeto: "#8c94a5" };
/** Largura de um papel mais o vão, no varal folgado e no apertado. */
const STEP = { big: 91, small: 73 };

/** Começar, passar, voltar e encerrar o combate: só o mestre. */
export function CombatButtons({ row }: { /** Numa linha só, embaixo dos outros botões. */ row?: boolean }) {
  const { view, gm, run, passTurn } = useTable();
  const { ready, start } = useStart();
  if (!gm || (!view.turn && !ready)) return null;
  if (!view.turn)
    return (
      <Btn small onClick={start} title="Rolar a iniciativa de quem os jogadores estão vendo">
        <Swords size={17} strokeWidth={2.4} /> <span className={row ? "" : "sr-only"}>Combate</span>
      </Btn>
    );
  const next = (
    <Btn small look="main" onClick={passTurn} title="Passar a vez (N)">
      Próximo
    </Btn>
  );
  const back = (
    <Btn small icon onClick={() => void run({ t: "iniciativa.anterior" })} title="Voltar uma vez (Shift+N)" aria-label="Voltar uma vez">
      <Undo2 size={16} strokeWidth={2.6} />
    </Btn>
  );
  const end = (
    <Btn small className={row ? "" : "flex-1 !px-2"} onClick={() => void run({ t: "iniciativa.encerrar" })} title="Encerrar o combate">
      Encerrar
    </Btn>
  );
  // "Próximo" é clicado a noite inteira: "Encerrar" não encosta nele.
  if (row)
    return (
      <>
        {end}
        {back}
        {next}
      </>
    );
  return (
    <>
      {next}
      <span className="flex gap-1">
        {back}
        {end}
      </span>
    </>
  );
}

type VaralProps = { onSheet: (sheetId: string) => void; slim: boolean; /** O varal tem uma linha só dele: os botões do combate vêm na ponta. */ alone: boolean; onInvite: (() => void) | undefined; /** Abre o montador de ficha. */ onMake: () => void };
export function Varal({ onSheet, slim, alone, onInvite, onMake }: VaralProps) {
  const { view, gm, select, online } = useTable();
  const { turn, tokens, sheets } = view;
  const soon = nextUp(view)?.id;
  const line = useRef<HTMLOListElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = line.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /** As fichas que ficaram com o mestre não repetem a figurinha dele. */
  const playing = (userId: string | undefined) => (view.table.members.some((m) => m.userId === userId && m.role === "jogador") ? userId : undefined);
  const clips: Clip[] = turn
    ? turn.order.flatMap((e): Clip[] => {
        const t = tokens.find((q) => q.id === e.tokenId);
        if (!t) return [];
        const sheet = sheets.find((s) => s.id === t.charId);
        const owner = playing(sheet?.ownerId);
        const away = owner !== undefined && !online.includes(owner);
        return [{ key: t.id, owner, name: t.name, hue: t.doll?.color ?? HUES[t.kind], doll: t.doll, look: t.look, hp: t.hp, maxHp: t.maxHp, down: t.down, away, now: t.id === turn.current, soon: t.id === soon, init: e.init, conditions: t.conditions, focus: t.focus, star: sheet?.inspired === true, title: `${t.name}, iniciativa ${e.init}${away ? ", fora agora" : ""}`, open: () => select([t.id]) }];
      })
    : sheets.map((s) => {
        const c = s.data;
        const token = tokens.find((t) => t.charId === s.id);
        const away = !online.includes(s.ownerId);
        return {
          key: s.id,
          owner: playing(s.ownerId),
          name: c.name,
          hue: c.color,
          doll: c,
          hp: s.full ? s.data.hp : undefined,
          maxHp: s.full ? derive(s.data).maxHp : undefined,
          down: s.death !== undefined,
          away,
          conditions: token?.conditions ?? [],
          focus: token?.focus,
          star: s.inspired === true,
          title: `${c.name}, ${raceOf(c.race).name.toLowerCase()} ${classOf(c.cls).name.toLowerCase()} de nível ${c.level}. ${s.owner}${away ? ", fora agora" : ""}`,
          open: () => {
            if (token) select([token.id]);
            onSheet(s.id);
          },
        };
      });
  // Cadeira vazia: quem já entrou na mesa e ainda não tem personagem.
  const empty = turn ? [] : view.table.members.filter((m) => m.role === "jogador" && !sheets.some((s) => s.ownerId === m.userId));

  const unseen = turn !== null && turn.current === null;
  const count = clips.length + empty.length + (turn ? 1 : 0) + (unseen ? 1 : 0);
  const big = !slim && count * STEP.big + 20 <= width;
  const step = big ? STEP.big : STEP.small;
  /** A corda faz barriga; cada papel desce o tanto que ela desce ali. */
  const sag = (i: number): CSSProperties => {
    const x = width ? 0.5 + ((i - (count - 1) / 2) * step) / width : 0.5;
    return { marginTop: count * step > width ? 8 : 40 * Math.max(0, x * (1 - x)) };
  };
  const shift = turn ? 1 : 0;

  const now = turn?.current;
  useEffect(() => {
    const box = line.current;
    const el = box?.querySelector<HTMLElement>("[aria-current]");
    if (box && el) box.scrollTo({ left: el.offsetLeft - box.clientWidth / 2 + el.offsetWidth / 2, behavior: "smooth" });
  }, [now, turn?.round]);

  if (!count && !gm) return null;
  return (
    <section className="pointer-events-none relative flex min-w-0 flex-1 items-start" aria-label={turn ? "Ordem de iniciativa" : "Grupo"}>
      <div className="relative min-w-0 flex-1">
        <svg aria-hidden className="absolute inset-x-[-14px] top-[3px] h-6 w-[calc(100%+28px)]" viewBox="0 0 100 24" preserveAspectRatio="none">
          <path d="M0 2Q50 22 100 2" fill="none" stroke="#1b2f8f" strokeWidth="4" vectorEffect="non-scaling-stroke" />
          <path d="M0 2Q50 22 100 2" fill="none" stroke="#fff3d6" strokeWidth="1.8" vectorEffect="non-scaling-stroke" strokeDasharray="7 1.500" />
        </svg>
        <ol ref={line} className="varal" data-big={big || undefined} data-over={count * step > width || undefined}>
          {turn && (
            <li className="clip pointer-events-auto !w-[58px]" style={sag(0)}>
              <Peg className="top-0 left-1/2 -translate-x-1/2" />
              <span className="clip-card items-center bg-paper pt-4 pb-1">
                <span className="font-hand text-xs leading-none font-semibold text-pen">rodada</span>
                <span className="font-title text-[2.4rem] leading-none font-black text-pen">{turn.round}</span>
              </span>
            </li>
          )}
          {clips.map((c, i) => (
            <Hung key={c.key} clip={c} big={big} style={sag(i + shift)} />
          ))}
          {empty.map((m, i) => {
            const me = m.userId === view.you.userId;
            const card = (
              <>
                <span className={`clip-art !border-b-0 !bg-none font-title text-3xl leading-none ${me ? "text-pen" : "text-pen-soft"}`}>?</span>
                <span className="truncate px-1 pb-1 text-xs font-semibold">{me ? "Criar" : m.name}</span>
              </>
            );
            return (
              <li key={m.userId} className={`clip pointer-events-auto ${me ? "" : "opacity-90"}`} style={sag(clips.length + i)} title={me ? "Criar o seu personagem" : `${m.name} ainda não tem personagem`}>
                <Peg className="top-0 left-1/2 -translate-x-1/2" />
                {me ? (
                  <button type="button" className="clip-card w-full !border-dashed !bg-marker" aria-label="Criar o seu personagem" onClick={() => onMake()}>
                    {card}
                  </button>
                ) : (
                  <span className="clip-card !border-dashed">{card}</span>
                )}
                <Stuck owner={m.userId} big={big} />
              </li>
            );
          })}
          {unseen && (
            <li className="clip clip-now pointer-events-auto" aria-current style={sag(count - 1)}>
              <Peg className="top-0 left-1/2 -translate-x-1/2" />
              <span className="clip-card px-1 pt-4 pb-1">
                <span className="font-title text-3xl leading-none font-black text-pen">?</span>
                <span className="text-xs leading-tight font-semibold">vez de alguém que você não vê</span>
              </span>
            </li>
          )}
          {!count && gm && (
            <li className={`chalk pointer-events-auto flex flex-col items-center gap-2 text-center text-sm ${slim ? "mt-5" : "mt-6 max-w-64"}`}>
              Quem criar personagem aparece pendurado aqui.
              {onInvite && (
                <Btn small look="main" onClick={onInvite}>
                  <UserPlus size={16} strokeWidth={2.6} /> Convidar jogadores
                </Btn>
              )}
            </li>
          )}
        </ol>
      </div>
      {gm && alone && (
        <span className="pointer-events-auto relative z-10 flex shrink-0 flex-col items-stretch gap-1 pt-1">
          <CombatButtons />
        </span>
      )}
    </section>
  );
}

/** O que a pessoa colou no próprio papel: a figurinha, que some, e a mão, que fica até o mestre dar a palavra. */
function Stuck({ owner, big }: { owner: string; big: boolean }) {
  const { view, stickers } = useTable();
  const stuck = stickers[owner];
  const place = view.hands.indexOf(owner);
  return (
    <>
      {place >= 0 && (
        <span className="absolute bottom-7 left-[-7px] z-10 grid size-7 -rotate-12 place-items-center rounded-full border-[1.6px] border-pen bg-marker text-pen" role="img" aria-label="Quer falar" title={view.hands.length > 1 ? `Quer falar, ${place + 1}º na fila` : "Quer falar"}>
          <Hand size={16} strokeWidth={2.6} />
        </span>
      )}
      {stuck && (
        <span key={stuck.key} className="pointer-events-none absolute inset-x-[-6px] top-7 z-20 grid place-items-center" style={{ animation: `stick ${STICK_MS}ms both` }} title={STICKERS[stuck.id]}>
          <Sticker id={stuck.id} h={big ? 66 : 54} />
        </span>
      )}
    </>
  );
}

function Hung({ clip: c, big, style }: { clip: Clip; big: boolean; style: CSSProperties }) {
  const art: ReactNode = c.doll ? <Cutout of={c.doll} h={big ? 108 : 82} maxW={big ? 82 : 62} down={c.down} frame={c.now ? 1 : 0} /> : <Cutout look={c.look!} h={big ? 82 : 64} maxW={big ? 76 : 56} down={c.down} />;
  const known = c.hp !== undefined && c.maxHp !== undefined;
  const list = c.conditions.map((id) => (id === "concentrando" ? focusName(c) : CONDITIONS[id])).join(", ");
  /** Segurar uma magia não é mal nenhum: não entra na conta vermelha, tem selo próprio. */
  const focused = c.conditions.includes("concentrando");
  const ails = c.conditions.length - (focused ? 1 : 0);
  /** Só no combate: a mesa espera por quem está nesta etiqueta. */
  const tag = c.init === undefined ? "" : [c.soon ? "a seguir" : "", c.away ? "fora" : ""].filter(Boolean).join(", ");
  return (
    <li className="clip pointer-events-auto" style={style} aria-current={c.now || undefined}>
      <Peg className="top-0 left-1/2 -translate-x-1/2" />
      <button type="button" onClick={c.open} title={list ? `${c.title}. ${list}` : c.title} className={`clip-card w-full ${c.down ? "saturate-50" : ""} ${c.away ? "opacity-75" : ""}`}>
        <span className="clip-art" style={{ "--hue": c.hue } as CSSProperties}>
          {art}
        </span>
        {known && <HpBar hp={c.hp!} maxHp={c.maxHp!} h={7} bare />}
        <span className="w-full truncate px-1 pt-0.5 text-[0.8rem] leading-tight font-semibold">{c.name}</span>
        <span className={`pb-0.5 text-xs leading-tight tabular-nums ${c.now ? "text-ink" : "text-graphite"}`}>{c.down ? <strong className={c.now ? "" : "text-red"}>no chão</strong> : known ? `${c.hp}/${c.maxHp}` : c.away ? "fora" : c.init !== undefined ? " " : c.doll ? `nível ${c.doll.level}` : " "}</span>
      </button>
      {c.init !== undefined && <span className="absolute top-[11px] left-[-5px] z-10 min-w-5 rounded-full border-[1.6px] border-pen bg-paper px-1 text-xs leading-[1.15rem] font-bold text-pen tabular-nums">{c.init}</span>}
      {(ails > 0 || focused || c.star) && (
        <span className="absolute top-[11px] right-[-5px] z-10 flex flex-col items-center gap-0.5">
          {ails > 0 && (
            <span className="grid size-5 place-items-center rounded-full border-[1.6px] border-pen bg-red text-xs leading-none font-bold text-white" aria-label={list}>
              {ails}
            </span>
          )}
          {focused && (
            <span role="img" aria-label={focusName(c)}>
              <InkIcon name="magia" size={21} />
            </span>
          )}
          {c.star && (
            <span role="img" aria-label="Tem Inspiração" title="Tem Inspiração">
              <InkIcon name="estrela" size={21} />
            </span>
          )}
        </span>
      )}
      {tag && <span className="absolute inset-x-0 bottom-[-15px] z-10 mx-auto w-fit border-[1.4px] border-pen bg-paper px-1 font-hand text-[0.7rem] leading-[1.05rem] font-semibold whitespace-nowrap text-pen">{tag}</span>}
      {c.owner && <Stuck owner={c.owner} big={big} />}
    </li>
  );
}
