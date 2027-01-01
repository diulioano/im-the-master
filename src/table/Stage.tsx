/**
 * A tela da mesa: a TV ou o tablet que todo mundo olha junto. Mostra o mapa, a ordem, os dados e o
 * que o mestre manda, e não tem onde clicar para jogar. Ela se arruma sozinha; o mestre comanda de longe.
 */
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { LogOut, Maximize, Minimize, Music, RotateCw, Volume2, VolumeX } from "lucide-react";
import type { LogView, PaperView, View } from "../../shared/view";
import { Board, QUIET } from "../board/board";
import { DICE_MS } from "../board/fx";
import type { TableClient } from "../net/table";
import { AMBIENCE_USUAL, setAmbience, useAmbience } from "../ui/ambience";
import { Logo } from "../ui/Logo";
import { Paper } from "../ui/kit";
import { useCalm } from "../ui/motion";
import { play, setSound, useVolume } from "../ui/sound";
import { useAwake } from "../ui/touch";
import { Waiting } from "../ui/Waiting";
import { Clocks } from "./Clocks";
import { DiceFall } from "./Dice";
import { Ousted } from "./Notices";
import { Leaf } from "./Papers";
import { Sky } from "./Sky";
import { LooseStickers, useStickers } from "./Stickers";
import { Varal, hungPlayers } from "./Turn";
import { Ctx, type TableCtx } from "./ctx";
import { momentOf } from "./hand";
import { captionOf, fitIn, lingerOf, stageScale } from "./stage";

/** Quem mexeu no mapa com o dedo não precisa arrumar depois. */
const TIDY_MS = 20_000;
const BAR_MS = 4000;
const nothing = () => undefined;
/** O que as partes da mesa pedem e aqui não existe: nesta tela ninguém escolhe, rola nem escreve. */
const STILL: Omit<TableCtx, "client" | "view" | "log" | "online" | "stickers"> = {
  gm: false,
  selection: [],
  select: nothing,
  tool: { kind: "mover" },
  setTool: nothing,
  run: async () => false,
  say: nothing,
  advantage: "normal",
  setAdvantage: nothing,
  luckOf: () => ({}),
  inspiring: null,
  setInspiring: nothing,
  used: {},
  markUsed: nothing,
  roll: nothing,
  attack: nothing,
  preview: nothing,
  targetOf: nothing,
  dropTarget: nothing,
  passTurn: nothing,
  farHurts: false,
  setFarHurts: nothing,
  undone: new Set(),
  undoHp: nothing,
  setDoor: nothing,
  toggleRoom: nothing,
  writeTo: nothing,
  toSpells: nothing,
  letterTo: "",
  askTrial: nothing,
  askRest: nothing,
  setLetterTo: nothing,
  runAll: async () => undefined,
  help: nothing,
  read: nothing,
  openPaper: nothing,
  staged: false,
};

type Props = { client: TableClient; onLeave?: (() => void) | undefined; /** Faixa extra no alto, na demonstração. */ banner?: ReactNode };

export function StageScreen(props: Props) {
  const snap = useSyncExternalStore(props.client.subscribe, props.client.snapshot);
  if (snap.status === "fora") return <Ousted reason={snap.reason} onLeave={props.onLeave} />;
  if (!snap.view) return <Waiting slow="Está demorando. A tela continua tentando sozinha; confira a internet.">Desenrolando o mapa…</Waiting>;
  return <Lit {...props} view={snap.view} log={snap.log} live={snap.live} dropped={snap.status === "religando"} />;
}

function Lit({ client, onLeave, banner, view, log, live, dropped }: Props & { view: View; log: LogView[]; live: boolean; dropped: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const board = useRef<Board | null>(null);
  const calm = useCalm();
  const stickers = useStickers(client);
  const [width, height] = useSize();
  const k = stageScale(width, height);
  const paper = view.papers.find((p) => p.id === view.stage?.paper);
  const covered = view.stage?.cover === true || view.map === null;
  const quiet = useRef(covered);
  quiet.current = covered;
  const [caption, setCaption] = useState<LogView | null>(null);
  useAwake(true, true);

  useLayoutEffect(() => {
    const b = new Board(canvas.current!, { ...QUIET, cue: (cue, o) => !quiet.current && !document.hidden && play(cue, o) });
    board.current = b;
    b.setFrame("visto");
    return () => {
      board.current = null;
      b.destroy();
    };
  }, []);
  useLayoutEffect(() => board.current?.setInset({ left: 16 * k, right: 16 * k, top: 142 * k + (banner ? 40 : 0), bottom: 20 * k }), [k, banner !== undefined]);
  useLayoutEffect(() => {
    board.current?.setShade(view.shade);
    board.current?.setScene(view.map, view.tokens, false, live);
  }, [view.map, view.tokens, view.shade]);
  useEffect(() => board.current?.setZones(view.zones, null), [view.zones]);
  useEffect(() => board.current?.setCalm(calm), [calm]);
  const now = view.turn?.current ?? null;
  useEffect(() => board.current?.setTurn(now), [now]);
  const flat = view.stage?.flat === true;
  useEffect(() => {
    if (board.current && board.current.flat !== flat) board.current.setFlat(flat);
  }, [flat]);

  // Num mapa grande a câmera chega perto de quem joga; a vez acaba, ela volta ao mapa todo.
  useEffect(() => board.current?.visit(now), [now, view.map?.id]);
  const tidy = useRef(0);
  const touched = () => {
    clearTimeout(tidy.current);
    tidy.current = window.setTimeout(() => {
      board.current?.whole();
      board.current?.visit(client.snapshot().view?.turn?.current ?? null);
    }, TIDY_MS);
  };
  useEffect(() => () => clearTimeout(tidy.current), []);

  useEffect(
    () =>
      client.onLog((lines) => {
        const said = captionOf(lines);
        if (said) setCaption(said);
        if (quiet.current) return;
        board.current?.play(lines);
        const dice = lines.flatMap((l) => l.roll?.dice ?? []).length;
        if (!dice || document.hidden) return;
        play("dados", { dice });
        const crit = lines.length <= 2 ? lines.find((l) => l.roll?.crit && !l.fx)?.roll?.crit : undefined;
        if (crit) play(crit, { wait: DICE_MS });
      }),
    [client],
  );
  useEffect(() => {
    if (!caption) return;
    const t = setTimeout(() => setCaption(null), lingerOf(caption.text));
    return () => clearTimeout(t);
  }, [caption]);
  useEffect(
    () =>
      client.onSignal((s) => {
        if (quiet.current) return;
        play("sinal");
        board.current?.signal(s);
      }),
    [client],
  );
  useEffect(() => {
    if (!paper) return;
    play("bilhete");
    // A folha chegou por último: a narração de antes não fica tampando o título dela.
    setCaption(null);
  }, [paper?.id]);

  // Quem está sentado à volta da TV joga sem aparelho nenhum: aqui ninguém está "fora agora".
  const ctx: TableCtx = { ...STILL, client, view, log, stickers, online: view.table.members.map((m) => m.userId) };
  const [stirred, stir] = useStir();
  return (
    <Ctx.Provider value={ctx}>
      <main className={`relative h-full overflow-hidden bg-desk ${stirred ? "" : "cursor-none"}`}>
        <canvas ref={canvas} onPointerDown={touched} onWheel={touched} className="absolute inset-0 h-full w-full touch-none" role="img" aria-label="Mapa da mesa, como o grupo vê" />
        <Sky board={() => board.current} />
        <div aria-hidden className="lamp pointer-events-none absolute inset-0" />

        {!covered && (
          <div inert className="pointer-events-none absolute inset-0 flex flex-col gap-2 p-3" style={{ zoom: k, ...(banner ? { paddingTop: 12 + 40 / k } : {}) }}>
            <div className="relative z-20 flex min-h-[134px] items-start">
              <Varal onSheet={nothing} slim={width / k < 640} alone={false} onInvite={undefined} onMake={nothing} />
            </div>
            <div className="relative flex min-h-0 flex-1 flex-col items-center">
              <LooseStickers hung={hungPlayers(view)} />
              <div className="absolute top-0 right-0">
                <Clocks slim={false} />
              </div>
              <DiceFall low={false} />
            </div>
          </div>
        )}
        {covered && <Cover view={view} k={k} />}
        {!covered && <WhoseTurn view={view} k={k} />}
        {paper && <Shown key={paper.id} paper={paper} wide={width} tall={height} />}
        {(caption || dropped) && (
          <div className="pointer-events-none absolute inset-x-0 z-40 flex flex-col items-center gap-2 px-4" style={{ zoom: k, top: covered ? 24 : 150 }}>
            {dropped && (
              <p role="status" className="bg-marker px-3 py-1 font-hand font-semibold text-pen">
                A conexão caiu. Voltando para a mesa…
              </p>
            )}
            {caption && <Caption key={caption.id} line={caption} />}
          </div>
        )}
        {banner && <div className="absolute inset-x-0 top-0 z-50 p-3">{banner}</div>}
        <Bar shown={stirred} k={k} stir={stir} turn={() => (board.current?.rotate(1), touched())} onLeave={onLeave} />
      </main>
    </Ctx.Provider>
  );
}

/* ---------- o que entra por cima ---------- */

/** Enquanto o mestre arruma o mapa, a TV mostra a capa. */
function Cover({ view, k }: { view: View; k: number }) {
  return (
    <div className="desk absolute inset-0 z-20 grid place-items-center">
      <div className="flex flex-col items-center gap-7 text-center" style={{ zoom: k }}>
        <Logo size={96} />
        <div className="tag max-w-[640px] px-8 py-4">
          <h1 className="text-4xl text-pen">{view.table.name}</h1>
          {view.table.campaign && <p className="mt-1 font-hand text-xl font-semibold">{view.table.campaign}</p>}
        </div>
      </div>
    </div>
  );
}

/** A folha avulsa, do tamanho que a TV deixar. */
function Shown({ paper, wide, tall }: { paper: PaperView; wide: number; tall: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<[number, number]>([0, 0]);
  useLayoutEffect(() => {
    const el = box.current!;
    const on = () => setSize([el.offsetWidth, el.offsetHeight]);
    const ro = new ResizeObserver(on);
    ro.observe(el);
    on();
    return () => ro.disconnect();
  }, []);
  return (
    <div className="absolute inset-0 z-30 grid place-items-center overflow-hidden bg-desk-dark/75" role="status">
      <div style={{ scale: String(fitIn(...size, wide, tall)) }}>
        {/* Texto comprido em folha estreita viraria uma tira: letra miúda e TV vazia dos lados. */}
        <div ref={box} className="animate-drop-in" style={{ width: paper.text.length > 700 ? 880 : 560 }}>
          <Leaf paper={paper} />
        </div>
      </div>
    </div>
  );
}

function Caption({ line }: { line: LogView }) {
  return (
    <Paper role="status" seed={line.at % 90} graph className="animate-drop-in max-h-[70vh] w-[min(760px,100%)] overflow-hidden px-8 py-5">
      {line.kind === "resumo" && <h2 className="mb-1 text-3xl text-pen">{line.who}</h2>}
      <p className={`leading-relaxed whitespace-pre-wrap ${line.text.length > 600 ? "text-[1.05rem]" : "text-[1.35rem]"}`}>{line.text}</p>
    </Paper>
  );
}

/** Carimba o nome de quem joga agora. Quem o grupo não vê não é anunciado. */
function WhoseTurn({ view, k }: { view: View; k: number }) {
  const calm = useCalm();
  const moment = momentOf(view);
  const last = useRef(moment);
  const [name, setName] = useState<string | null>(null);
  const t = view.tokens.find((q) => q.id === view.turn?.current);
  useEffect(() => {
    if (moment === last.current) return;
    last.current = moment;
    setName(t?.name ?? null);
    if (t?.charId) play("vez");
    const end = setTimeout(() => setName(null), 2300);
    return () => clearTimeout(end);
  }, [moment]);
  if (!name) return null;
  return (
    <div role="status" className="pointer-events-none absolute inset-x-0 top-[38%] z-20 flex justify-center px-4" style={{ zoom: k }}>
      <span key={moment} className="max-w-full truncate border-[5px] border-red bg-paper/90 px-6 pt-1 pb-2 font-title text-6xl leading-none font-black text-red" style={calm ? {} : { animation: "stamp 2.3s both" }}>
        Vez de {name}
      </span>
    </div>
  );
}

/* ---------- a barra que aparece quando alguém mexe ---------- */

function useSize(): [number, number] {
  const [size, setSize] = useState<[number, number]>([window.innerWidth, window.innerHeight]);
  useEffect(() => {
    const on = () => setSize([window.innerWidth, window.innerHeight]);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return size;
}

/** Verdadeiro enquanto alguém mexe, e um pouco depois. Começa verdadeiro: é quando se procura a tela cheia. */
function useStir(): [boolean, () => void] {
  const [on, setOn] = useState(true);
  const timer = useRef(0);
  const stir = () => {
    clearTimeout(timer.current);
    setOn(true);
    timer.current = window.setTimeout(() => setOn(false), BAR_MS);
  };
  useEffect(() => {
    stir();
    const all = ["pointermove", "pointerdown", "keydown"] as const;
    for (const e of all) window.addEventListener(e, stir);
    return () => {
      clearTimeout(timer.current);
      for (const e of all) window.removeEventListener(e, stir);
    };
  }, []);
  return [on, stir];
}

const onFull = (fn: () => void) => (document.addEventListener("fullscreenchange", fn), () => document.removeEventListener("fullscreenchange", fn));
const isFull = () => document.fullscreenElement !== null;

function Bar({ shown, k, stir, turn, onLeave }: { shown: boolean; k: number; stir: () => void; turn: () => void; onLeave: (() => void) | undefined }) {
  const full = useSyncExternalStore(onFull, isFull);
  const sound = useVolume() > 0;
  const ambience = useAmbience() > 0;
  const buttons: { label: string; icon: ReactNode; on?: boolean; act: () => void }[] = [
    ...(document.fullscreenEnabled ? [{ label: full ? "Sair da tela cheia" : "Tela cheia", icon: full ? <Minimize size={20} /> : <Maximize size={20} />, act: () => void (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(nothing) }] : []),
    { label: "Girar o mapa", icon: <RotateCw size={20} />, act: turn },
    { label: "Sons da mesa", icon: sound ? <Volume2 size={20} /> : <VolumeX size={20} />, on: sound, act: () => setSound(!sound) },
    { label: "Som de fundo", icon: <Music size={20} />, on: ambience, act: () => setAmbience(ambience ? 0 : AMBIENCE_USUAL) },
    ...(onLeave ? [{ label: "Fechar a tela", icon: <LogOut size={20} />, act: onLeave }] : []),
  ];
  return (
    <div role="toolbar" aria-label="Tela da mesa" onFocus={stir} style={{ zoom: Math.min(k, 1.5) } as CSSProperties} className={`absolute right-3 bottom-3 z-50 transition-opacity duration-300 ${shown ? "opacity-100" : "invisible opacity-0"}`}>
      <Paper seed={61} className="flex flex-wrap items-center gap-1 px-2 py-1.5">
        {buttons.map((b) => (
          <button key={b.label} type="button" onClick={b.act} {...(b.on === undefined ? {} : { "aria-pressed": b.on })} className={`flex min-h-10 items-center gap-1.5 rounded-[3px] px-2.5 font-hand text-sm font-semibold text-pen hover:bg-marker ${b.on ? "marked" : ""}`}>
            {b.icon}
            {b.label}
          </button>
        ))}
      </Paper>
    </div>
  );
}
