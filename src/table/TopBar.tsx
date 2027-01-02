import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, Box, ChevronDown, CircleQuestionMark, Dices, Eye, Grid3x3, Lock, LockOpen, Maximize, Minus, Plus, Pointer, RotateCcw, RotateCw, Ruler, Search, Tv, UserPlus } from "lucide-react";
import { aboutMap, mapFileName, mapFileOf, readMapFile, toMapFile, type MapFile } from "../../shared/map-file";
import { MAX_SIDE, MIN_SIDE, TERRAINS, type Terrain } from "../../shared/map";
import { ADVENTURE_IDS, adventureInfo, type AdventureId } from "../../shared/adventure";
import { SAMPLE_IDS, sampleInfo, type SampleId } from "../../shared/sample";
import { SRD_ATTRIBUTION } from "../../shared/srd";
import type { MapView, TokenView } from "../../shared/view";
import { BEDS, BEDS_MAX, BED_IDS, WEATHERS, WEATHER_IDS, type Bed, type Weather } from "../../shared/weather";
import type { Board } from "../board/board";
import { Btn, Cutout, Dialog, Field, Paper } from "../ui/kit";
import { setCalm, useCalm } from "../ui/motion";
import { NOTICE, setNotice, useNotice } from "../ui/notice";
import { saveFile } from "../ui/save";
import { AMBIENCE_USUAL, setAmbience, useAmbience } from "../ui/ambience";
import { play, setSound, setVolume, useVolume } from "../ui/sound";
import { Reactions } from "./Stickers";
import { useTable } from "./ctx";

/** Botão que abre um papel embaixo. Fecha com Esc, com clique fora ou ao escolher. */
export function Pop({ label, children, className = "", title }: { label: ReactNode; children: (close: () => void) => ReactNode; className?: string; title?: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
      box.current?.querySelector("button")?.focus();
    };
    document.addEventListener("pointerdown", out);
    document.addEventListener("keydown", esc, true);
    return () => {
      document.removeEventListener("pointerdown", out);
      document.removeEventListener("keydown", esc, true);
    };
  }, [open]);
  return (
    <div ref={box} className="min-w-0">
      <button type="button" className={`max-w-full ${className}`} aria-expanded={open} title={title} onClick={() => setOpen(!open)}>
        {label}
      </button>
      {open && (
        <Paper seed={44} className="animate-drop-in absolute top-full left-0 z-40 mt-3 max-h-[min(70vh,560px)] w-[min(320px,calc(100vw-2rem))] overflow-y-auto p-4">
          {children(() => setOpen(false))}
        </Paper>
      )}
    </div>
  );
}

type Props = {
  onLeave?: (() => void) | undefined;
  onInvite?: (() => void) | undefined;
  kick?: ((userId: string) => Promise<string | null>) | undefined;
  lookAt: (mapId: string | null) => void;
  /** Entre uma sessão e outra: rever o resumo que vai abrir a próxima. */
  onRecap?: (() => void) | undefined;
  /** No celular do mestre a busca não cabe no alto: mora aqui. */
  onFind?: (() => void) | undefined;
  /** Abre a tela da mesa, para a TV. */
  onStage?: (() => void) | undefined;
};

export function TopBar({ onLeave, onInvite, kick, lookAt, onRecap, onFind, onStage }: Props) {
  const { view, gm, run, online, say, writeTo, help } = useTable();
  const calm = useCalm();
  const volume = useVolume();
  const notice = useNotice();
  const [making, setMaking] = useState(false);
  const [sizing, setSizing] = useState(false);
  const [doomed, setDoomed] = useState<{ id: string; name: string } | null>(null);
  /** Quem o mestre está para tirar da mesa: "Tirar" fica ao lado de "Bilhete", e só volta com outro convite. */
  const [leaving, setLeaving] = useState<string | null>(null);
  const { table, session, map } = view;
  /** Os mapas que havia antes de trazer um pronto. O que aparecer fora desta lista é ele, e o mestre já abre lá. */
  const [had, setHad] = useState<string[] | null>(null);
  useEffect(() => {
    const brought = had && view.maps.find((m) => !had.includes(m.id));
    if (!brought) return;
    setHad(null);
    if (!brought.active) lookAt(brought.id);
  }, [had, view.maps, lookAt]);
  const keep = () => {
    const file = mapFileOf(view);
    if (file) saveFile(mapFileName(file), toMapFile(file));
  };
  const live = session && !session.endedAt;
  const here = view.maps.find((m) => m.id === map?.id);
  const word = "reach flex min-w-0 items-center gap-1 text-left hover:text-red";

  return (
    <div className="pointer-events-auto flex min-w-0 flex-col items-start gap-2 max-sm:flex-1">
      <div className="tag z-10 w-[264px] max-w-full max-sm:w-full">
        <div className="tag-line items-center px-2">
          {onLeave && (
            <button type="button" onClick={onLeave} aria-label="Sair da mesa" title="Sair da mesa" className="-ml-1.5 grid size-8 shrink-0 place-items-center text-pen hover:text-red">
              <ArrowLeft size={20} strokeWidth={2.8} />
            </button>
          )}
          <Pop
            title="Mesa, sessão e pessoas"
            className={`${word} text-pen`}
            label={
              <>
                <h1 className="truncate text-[1.7rem] leading-[1.25]">{table.name}</h1>
                <ChevronDown size={17} strokeWidth={3} className="shrink-0" />
              </>
            }
          >
            {(close) => (
              <div className="flex flex-col gap-4">
                {table.campaign && <p className="font-hand font-semibold text-pen">{table.campaign}</p>}
                {onFind && (
                  <Btn className="self-start" onClick={() => (close(), onFind())}>
                    <Search size={17} strokeWidth={2.8} /> Achar peça ou regra
                  </Btn>
                )}
                {gm && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Btn small look={live ? "plain" : "main"} onClick={() => void run({ t: live ? "sessao.encerrar" : "sessao.abrir" }).then(close)}>
                      {live ? `Encerrar a sessão ${session.number}` : `Abrir a sessão ${(session?.number ?? 0) + 1}`}
                    </Btn>
                    {onRecap && (
                      <Btn small onClick={() => (close(), onRecap())}>
                        Resumo da sessão {session?.number}
                      </Btn>
                    )}
                    {onInvite && (
                      <Btn small onClick={() => (close(), onInvite())}>
                        <UserPlus size={16} strokeWidth={2.6} /> Convidar
                      </Btn>
                    )}
                  </div>
                )}
                <ul>
                  {table.members.map((m) => leaving === m.userId && kick ? (
                    <li key={m.userId} className="border-b border-grid py-2" role="alert">
                      <p>
                        Tirar <strong>{m.name}</strong> da mesa? A ficha fica com você. Para voltar, só com outro convite.
                      </p>
                      <div className="mt-1.5 flex items-center gap-3">
                        <Btn small look="red" onClick={() => (setLeaving(null), void kick(m.userId).then((e) => say(e ?? `${m.name} saiu da mesa. A ficha ficou com você.`)))}>
                          Tirar {m.name}
                        </Btn>
                        <button type="button" autoFocus className="link text-sm" onClick={() => setLeaving(null)}>
                          Deixar
                        </button>
                      </div>
                    </li>
                  ) : (
                    <li key={m.userId} className="flex items-center gap-2 border-b border-grid py-1.5">
                      <i aria-hidden className={`size-2.5 rounded-full border-[1.6px] border-pen ${online.includes(m.userId) ? "bg-[#3f9b52]" : ""}`} />
                      <span className="min-w-0 flex-1 truncate">
                        <strong>{m.name}</strong>
                        <span className="text-sm text-graphite">
                          {m.role === "mestre" ? ", mestre" : ""}
                          {online.includes(m.userId) ? "" : " (fora agora)"}
                        </span>
                      </span>
                      {gm && m.role === "jogador" && (
                        <button type="button" className="link text-sm" onClick={() => (close(), writeTo(m.userId))}>
                          Bilhete
                        </button>
                      )}
                      {gm && kick && m.role === "jogador" && (
                        <button type="button" className="link text-sm" onClick={() => setLeaving(m.userId)}>
                          Tirar
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
                <label className="flex items-center gap-2">
                  <input type="checkbox" className="size-4 accent-pen" checked={!calm} onChange={(e) => setCalm(!e.target.checked)} />
                  Animações neste aparelho
                </label>
                <div className="-mt-2 flex flex-wrap items-center gap-x-3">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" className="size-4 accent-pen" checked={volume > 0} onChange={(e) => (setSound(e.target.checked), setTimeout(() => play("vez"), 120))} />
                    Sons neste aparelho
                  </label>
                  {volume > 0 && <input type="range" className="h-6 w-28 accent-pen" aria-label="Volume dos sons" min={0.1} max={1} step={0.1} value={volume} onChange={(e) => setVolume(Number(e.target.value))} onPointerUp={() => play("sinal")} />}
                </div>
                <Ambience className="-mt-2" />
                {NOTICE && (
                  <label className="-mt-2 flex items-center gap-2">
                    <input type="checkbox" className="size-4 accent-pen" checked={notice} onChange={(e) => void setNotice(e.target.checked).then((ok) => ok || say("O navegador bloqueou os avisos. Libere no cadeado, ao lado do endereço."))} />
                    {NOTICE === "vibra" ? "Vibrar quando me chamarem" : "Avisar também fora desta aba"}
                  </label>
                )}
                {gm && onStage && <StageRemote onOpen={() => (close(), onStage())} />}
                <button type="button" className="link w-fit" onClick={() => (close(), help())}>
                  Como usar a mesa
                </button>
                <p className="text-xs leading-snug text-graphite">{SRD_ATTRIBUTION}</p>
              </div>
            )}
          </Pop>
        </div>
        <div className="flex min-h-7 items-center gap-2 px-2 font-hand text-[0.95rem] font-semibold max-sm:gap-1 max-sm:px-1.5">
          {gm ? (
            <Pop
              title="Trocar, criar e ajustar mapas"
              className={word}
              label={
                <>
                  <span className="truncate">{map ? map.name : "Criar um mapa"}</span> <ChevronDown size={14} strokeWidth={3} className="shrink-0 text-pen" />
                </>
              }
            >
              {(close) => (
                <div>
                  <ul>
                    {view.maps.map((m) => (
                      <li key={m.id} className="flex items-center gap-2 border-b border-grid py-1.5">
                        <button type="button" className={`roll min-w-0 flex-1 truncate px-1 text-left font-body font-normal ${m.id === map?.id ? "!font-semibold text-pen" : ""}`} onClick={() => (lookAt(m.active ? null : m.id), close())}>
                          {m.name}
                        </button>
                        {m.active ? (
                          <span className="marked px-1 text-sm text-pen">na mesa</span>
                        ) : (
                          <Btn small onClick={() => void run({ t: "mapa.abrir", mapId: m.id }).then((ok) => ok && (lookAt(null), close()))}>
                            Pôr na mesa
                          </Btn>
                        )}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 font-body text-sm font-normal text-graphite">Clique no nome para preparar o mapa sem ninguém ver.</p>
                  {map && <Mood map={map} />}
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                    <Btn small onClick={() => (close(), setMaking(true))}>
                      Folha nova
                    </Btn>
                    {map && (
                      <button type="button" className="link text-sm" onClick={() => (close(), setSizing(true))}>
                        Nome e tamanho
                      </button>
                    )}
                    {map && (
                      <button type="button" className="link text-sm" title="Guardar o desenho, as salas, a luz e as peças num arquivo, para outra mesa ou outro mestre" onClick={() => (close(), keep())}>
                        Baixar
                      </button>
                    )}
                    {map && (
                      <button type="button" className="link text-sm" onClick={() => (close(), setDoomed({ id: map.id, name: map.name }))}>
                        Apagar este
                      </button>
                    )}
                  </div>
                </div>
              )}
            </Pop>
          ) : (
            table.campaign && <span className="truncate">{table.campaign}</span>
          )}
          {/* No combate o papel da rodada rola para fora do varal; aqui ela fica sempre à vista. No celular do mestre ela encolhe: o lugar é do nome do mapa. */}
          <span className={`ml-auto shrink-0 text-sm ${view.turn ? "marked px-1 text-pen" : `font-normal text-graphite ${gm && live ? "max-sm:hidden" : ""}`}`}>{view.turn ? <>{gm ? <><span className="max-sm:hidden">rodada</span><abbr title="rodada" className="no-underline sm:hidden">rod.</abbr></> : "rodada"} {view.turn.round}</> : live ? `sessão ${session.number}` : session ? "encerrada" : "sem sessão"}</span>
          {gm && (
            <button
              type="button"
              className={`reach -mr-1 grid size-7 shrink-0 place-items-center rounded-[3px] ${table.locked ? "bg-marker text-red" : "text-pen hover:bg-marker"}`}
              aria-pressed={table.locked}
              aria-label="Travar o movimento dos jogadores"
              title={table.locked ? "Movimento travado: só você move as peças. Clique para soltar." : "Travar o movimento dos jogadores enquanto você narra"}
              onClick={() => void run({ t: "mesa.editar", locked: !table.locked })}
            >
              {table.locked ? <Lock size={16} strokeWidth={2.8} /> : <LockOpen size={16} strokeWidth={2.4} />}
            </button>
          )}
        </div>
      </div>
      {gm && map && here && !here.active && (
        <span className="bg-marker px-2 py-0.5 font-hand font-semibold text-pen">
          Só você está vendo este mapa.{" "}
          <button type="button" className="underline underline-offset-2" onClick={() => lookAt(null)}>
            Voltar para a mesa
          </button>
        </span>
      )}
      {table.locked && (gm || view.you.role !== "mestre") && (
        <span className="flex items-center gap-1 bg-marker px-2 py-0.5 font-hand font-semibold text-pen">
          <Lock size={14} strokeWidth={2.8} /> movimento travado
        </span>
      )}
      <MapForm key={making ? "a" : "b"} open={making} onClose={() => setMaking(false)} onBrought={setHad} />
      {map && <MapForm key={`${map.id}${sizing}`} open={sizing} onClose={() => setSizing(false)} current={map} />}
      <Dialog open={doomed !== null} onClose={() => setDoomed(null)} title={`Apagar “${doomed?.name ?? ""}”?`}>
        <p className="mb-5">O desenho, as salas e as peças deste mapa somem. As fichas ficam.</p>
        <div className="flex gap-3">
          <Btn look="red" onClick={() => doomed && void run({ t: "mapa.apagar", mapId: doomed.id }).then(() => (lookAt(null), setDoomed(null)))}>
            Apagar o mapa
          </Btn>
          <Btn onClick={() => setDoomed(null)}>Deixar como está</Btn>
        </div>
      </Dialog>
    </div>
  );
}

/** O fundo sonoro tem chave própria: quem quer os dados pode não querer vento na chamada de voz. */
function Ambience({ className = "" }: { className?: string }) {
  const level = useAmbience();
  return (
    <div className={`flex flex-wrap items-center gap-x-3 ${className}`}>
      <label className="flex items-center gap-2">
        <input type="checkbox" className="size-4 accent-pen" checked={level > 0} onChange={(e) => setAmbience(e.target.checked ? AMBIENCE_USUAL : 0)} />
        Som de fundo do mapa
      </label>
      {level > 0 && <input type="range" className="h-6 w-28 accent-pen" aria-label="Volume do som de fundo" min={0.1} max={1} step={0.1} value={level} onChange={(e) => setAmbience(Number(e.target.value))} />}
    </div>
  );
}

/** O controle da TV. Só aparece inteiro com uma tela ligada: antes disso não há o que comandar. */
function StageRemote({ onOpen }: { onOpen: () => void }) {
  const { view, run, staged } = useTable();
  const { cover = false, flat = false } = view.stage ?? {};
  return (
    <section className="border-t border-grid pt-3" aria-labelledby="tela-da-mesa">
      <h2 id="tela-da-mesa" className="font-hand text-base font-semibold text-pen">
        Tela da mesa {staged && <span className="marked px-1 text-sm">ligada</span>}
      </h2>
      <p className="mt-0.5 text-sm text-graphite">Para a TV ou o tablet que todos olham juntos: o mapa como o grupo vê, sem caderno nem ferramentas.</p>
      {staged && (
        <div className="mt-2 flex flex-col gap-1.5">
          <label className="flex items-center gap-2">
            <input type="checkbox" className="size-4 accent-pen" checked={cover} onChange={(e) => void run({ t: "tela.por", cover: e.target.checked })} />
            Cobrir com a capa
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" className="size-4 accent-pen" checked={flat} onChange={(e) => void run({ t: "tela.por", flat: e.target.checked })} />
            Mapa visto de cima
          </label>
        </div>
      )}
      <Btn small className="mt-2" onClick={onOpen}>
        <Tv size={16} strokeWidth={2.6} /> {staged ? "Abrir mais uma" : "Abrir a tela"}
      </Btn>
    </section>
  );
}

/** O que está por cima do mapa na TV, que o mestre pode nem estar vendo de onde senta. */
export function OnStage() {
  const { view, gm, run, staged } = useTable();
  const { cover, paper: paperId } = view.stage ?? {};
  const paper = view.papers.find((p) => p.id === paperId);
  if (!gm || !staged || !(cover || paper)) return null;
  return (
    <p role="status" className="pointer-events-auto flex flex-wrap items-center justify-center gap-x-3 bg-marker px-3 py-1 font-hand font-semibold text-pen">
      {paper && (
        <span>
          Na tela da mesa: “{paper.title}”.{" "}
          <button type="button" className="underline underline-offset-2" onClick={() => void run({ t: "tela.por", paperId: null })}>
            Tirar
          </button>
        </span>
      )}
      {cover && (
        <span>
          A tela da mesa está coberta.{" "}
          <button type="button" className="underline underline-offset-2" onClick={() => void run({ t: "tela.por", cover: false })}>
            Descobrir
          </button>
        </span>
      )}
    </p>
  );
}

/** O clima e o som do mapa aberto. Muda na hora, para o mestre escolher vendo. */
function Mood({ map }: { map: MapView }) {
  const { run } = useTable();
  const weather = map.air?.weather ?? null;
  const sounds = map.sounds ?? [];
  const set = (part: { weather?: Weather | null; sounds?: Bed[] }) => void run({ t: "mapa.clima", mapId: map.id, weather, sounds, ...part });
  return (
    <details className="mt-3 border-t border-grid pt-2.5 font-body font-normal">
      <summary className="link w-fit text-sm">Clima e som</summary>
      <p className="label mt-2 mb-1 text-sm">O que cai</p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Clima do mapa">
        {WEATHER_IDS.map((w) => (
          <Btn key={w} small aria-pressed={weather === w} onClick={() => set({ weather: weather === w ? null : w })}>
            {WEATHERS[w]}
          </Btn>
        ))}
      </div>
      <p className="label mt-2.5 mb-1 text-sm">O que se ouve</p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Som de fundo do mapa">
        {BED_IDS.map((b) => (
          <Btn key={b} small aria-pressed={sounds.includes(b)} onClick={() => set({ sounds: sounds.includes(b) ? sounds.filter((s) => s !== b) : [...sounds, b].slice(-BEDS_MAX) })}>
            {BEDS[b]}
          </Btn>
        ))}
      </div>
      <p className="mt-2 mb-1 text-sm text-graphite">Cada um liga o som no próprio aparelho:</p>
      <Ambience className="text-sm" />
    </details>
  );
}

const FILLS: Terrain[] = [".", "g", "h", "~", "t", "p", "d", "M", "Q", "m", "=", "+", "_", "%", "c", "Z", "n", "s", "(", ";", "b", "a", "o", "D", "N", "u", "[", "&", "e", "j", "w", "$", ",", "<", ">", "{", "ã", "ê", "ç", "è", "í", "ó", "ô"];

function MapForm({ open, onClose, onBrought, current }: { open: boolean; onClose: () => void; onBrought?: (had: string[]) => void; current?: { id: string; name: string; w: number; h: number } }) {
  const { run, view } = useTable();
  const [name, setName] = useState(current?.name ?? "");
  const [w, setW] = useState(String(current?.w ?? 24));
  const [h, setH] = useState(String(current?.h ?? 16));
  /** Um chão para a folha lisa, ou o nome de um mapa pronto ou de uma aventura. */
  const [start, setStart] = useState<Terrain | SampleId | AdventureId>("g");
  /** O mapa que veio de um arquivo, já lido: falta só a pessoa confirmar. */
  const [file, setFile] = useState<MapFile | null>(null);
  const ready = SAMPLE_IDS.find((s) => s === start);
  const info = ready && sampleInfo(ready);
  const adventure = ADVENTURE_IDS.find((a) => a === start);
  const tale = adventure && adventureInfo(adventure);
  const [error, setError] = useState<string | null>(null);
  const size = (v: string) => {
    const n = Math.round(Number(v));
    return n >= MIN_SIDE && n <= MAX_SIDE ? n : null;
  };
  const read = async (f: File | undefined) => {
    if (!f) return;
    setError(null);
    const r = f.size > 1024 * 1024 ? ({ ok: false, error: "Esse arquivo é grande demais para ser um mapa daqui." } as const) : readMapFile(await f.text());
    if (r.ok) setFile(r.map);
    else setError(r.error);
  };
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (file || ready || adventure) {
      const had = view.maps.map((m) => m.id);
      if (await run(file ? { t: "mapa.trazer", map: file } : adventure ? { t: "aventura.pronta", adventure } : { t: "mapa.pronto", sample: ready! })) {
        onBrought?.(had);
        onClose();
      }
      return;
    }
    const [a, b] = [size(w), size(h)];
    if (!name.trim()) return setError("Dê um nome ao mapa.");
    if (!a || !b) return setError(`Cada lado vai de ${MIN_SIDE} a ${MAX_SIDE} quadrados.`);
    if (await run(current ? { t: "mapa.editar", mapId: current.id, name, w: a, h: b } : { t: "mapa.criar", name, w: a, h: b, fill: start as Terrain })) onClose();
  };
  return (
    <Dialog open={open} onClose={onClose} title={current ? "Nome e tamanho" : "Folha nova"}>
      <form onSubmit={(e) => void save(e)} noValidate className="flex flex-col gap-4">
        {file && (
          <p>
            <strong className="font-title text-2xl font-normal text-pen">{file.name}</strong>
            <span className="mt-1 block">{aboutMap(file)}.</span>
            <span className="mt-2 block text-sm text-graphite">Chega coberto, e os jogadores continuam no mapa em que estão.</span>
          </p>
        )}
        {!info && !tale && !file && (
          <>
            <Field label="Nome do mapa" hint="Os jogadores não veem este nome." autoFocus maxLength={60} value={name} onChange={(e) => (setName(e.target.value), setError(null))} />
            <div className="flex gap-4">
              <Field label="Largura" inputMode="numeric" value={w} onChange={(e) => (setW(e.target.value), setError(null))} />
              <Field label="Altura" inputMode="numeric" value={h} onChange={(e) => (setH(e.target.value), setError(null))} />
            </div>
          </>
        )}
        {!current && !file && (
          <label>
            <span className="label mb-1 block">Começar com</span>
            <select className="field" value={start} onChange={(e) => (setStart(e.target.value as Terrain | SampleId | AdventureId), setError(null))}>
              <optgroup label="Folha lisa">
                {FILLS.map((t) => (
                  <option key={t} value={t}>
                    {t === "." ? "Papel em branco" : TERRAINS[t].name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Mapa pronto">
                {SAMPLE_IDS.map((s) => (
                  <option key={s} value={s}>
                    {sampleInfo(s).name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Aventura pronta">
                {ADVENTURE_IDS.map((a) => (
                  <option key={a} value={a}>
                    {adventureInfo(a).name}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>
        )}
        {info && !file && (
          <p className="text-sm text-graphite">
            {info.about} São {info.rooms} salas em {info.w} por {info.h} quadrados, com objetos no lugar e monstros escondidos. Os jogadores continuam no mapa em que estão.
          </p>
        )}
        {tale && !file && (
          <p className="text-sm text-graphite">
            {tale.about} Para {tale.party}. Chegam {tale.maps.length} mapas na ordem, {tale.leaves} folhas guardadas{tale.clock ? " (o guia do mestre está entre elas) e um relógio escondido" : ""}. Os jogadores continuam no mapa em que estão.
          </p>
        )}
        {current && <p className="text-sm text-graphite">Diminuir corta a direita e a parte de baixo.</p>}
        {error && (
          <p role="alert" className="text-sm font-semibold text-red">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Btn type="submit" look="main">
            {current ? "Salvar" : adventure && !file ? "Trazer a aventura" : ready || file ? "Trazer este mapa" : "Criar mapa"}
          </Btn>
          {!current && (
            <label className="link cursor-pointer focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-pen">
              <input type="file" className="sr-only" accept=".json,application/json" onChange={(e) => (void read(e.target.files?.[0]), (e.target.value = ""))} />
              {file ? "Trazer outro arquivo" : "Trazer de um arquivo"}
            </label>
          )}
        </div>
      </form>
    </Dialog>
  );
}

/** O que é da mesa, não da câmera: espiar como jogador e apontar um lugar. */
type ActionsProps = { onFind: (() => void) | undefined; peek: boolean; setPeek?: ((on: boolean) => void) | undefined; pointing: boolean; setPointing: (on: boolean) => void; /** No celular "Olha aqui" mora na barra de baixo. */ slim: boolean; roomy: boolean };
export function TableActions({ onFind, peek, setPeek, pointing, setPointing, slim, roomy }: ActionsProps) {
  const { gm, askTrial, help } = useTable();
  return (
    <>
      {onFind && (
        <Btn small icon={!roomy} onClick={onFind} title="Achar peça, perícia, monstro, sala ou regra (Ctrl K)">
          <Search size={17} strokeWidth={2.8} /> <span className={roomy ? "" : "sr-only"}>Achar</span>
        </Btn>
      )}
      {gm && (
        <Btn small onClick={() => askTrial()} title="Escolher um teste e quem rola. Cada jogador recebe um botão." aria-label="Pedir teste">
          <Dices size={17} strokeWidth={2.4} /> <span className={roomy ? "" : "sr-only"}>Teste</span>
        </Btn>
      )}
      {setPeek && (
        <Btn small aria-pressed={peek} onClick={() => setPeek(!peek)} title="Ver a mesa como um jogador vê. Segure V para uma espiada.">
          <Eye size={17} strokeWidth={2.5} /> <span className={roomy ? "" : "sr-only"}>Ver como jogador</span>
        </Btn>
      )}
      {!slim && (
        <Btn small aria-pressed={pointing} onClick={() => setPointing(!pointing)} title="Mostrar um lugar do mapa para todo mundo. Também dá para segurar o clique no lugar, ou apertar O.">
          <Pointer size={17} strokeWidth={2.5} /> <span className={roomy ? "" : "sr-only"}>Olha aqui</span>
        </Btn>
      )}
      <Reactions slim={slim} />
      {/* No celular o espaço é do mapa: lá o folheto abre pelo nome da mesa. */}
      {!slim && (
        <Btn small icon onClick={help} aria-label="Como usar a mesa" title="Como usar a mesa (?)">
          <CircleQuestionMark size={18} strokeWidth={2.5} />
        </Btn>
      )}
    </>
  );
}

/** A câmera numa tira só, no canto do mapa. */
export function Camera({ board, flat, setFlat, measuring, setMeasuring, slim, seek }: { board: () => Board | null; flat: boolean; setFlat: (f: boolean) => void; measuring: boolean; setMeasuring: (on: boolean) => void; slim: boolean; /** De quem é o botão que leva a câmera até a peça. */ seek: TokenView | undefined }) {
  const item = (label: string, title: string, icon: ReactNode, onClick: () => void) => (
    <button key={label} type="button" className="strip-btn" aria-label={label} title={title} onClick={onClick}>
      {icon}
    </button>
  );
  return (
    <div className="strip pointer-events-auto flex shrink-0 flex-col overflow-hidden" role="toolbar" aria-label="Câmera e régua" aria-orientation="vertical">
      <button type="button" className="strip-btn" aria-label="Medir" aria-pressed={measuring} title="Medir de um ponto a outro. Segure X para medir de onde o ponteiro está." onClick={() => setMeasuring(!measuring)}>
        <Ruler size={19} strokeWidth={2.3} />
      </button>
      {item(flat ? "Ver em pé" : "Ver de cima", `${flat ? "Ver em pé" : "Ver de cima"} (C)`, flat ? <Box size={19} strokeWidth={2.3} /> : <Grid3x3 size={19} strokeWidth={2.3} />, () => setFlat(!flat))}
      {!slim && item("Girar para a esquerda", "Girar (Q)", <RotateCcw size={18} strokeWidth={2.5} />, () => board()?.rotate(-1))}
      {item("Girar para a direita", "Girar (E)", <RotateCw size={18} strokeWidth={2.5} />, () => board()?.rotate(1))}
      {!slim && item("Aproximar", "Aproximar (+)", <Plus size={19} strokeWidth={2.7} />, () => board()?.zoomBy(1.25))}
      {!slim && item("Afastar", "Afastar (−)", <Minus size={19} strokeWidth={2.7} />, () => board()?.zoomBy(1 / 1.25))}
      {item("Enquadrar o mapa", "Enquadrar o mapa (F)", <Maximize size={18} strokeWidth={2.5} />, () => board()?.whole())}
      {seek && item(`Ir até ${seek.name}`, `Ir até ${seek.name} (G)`, seek.doll ? <Cutout of={seek.doll} h={slim ? 34 : 30} maxW={slim ? 34 : 30} /> : <Cutout look={seek.look} h={slim ? 32 : 28} maxW={slim ? 34 : 30} />, () => board()?.focus(seek.id))}
    </div>
  );
}
