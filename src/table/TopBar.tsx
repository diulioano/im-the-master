import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, Box, ChevronDown, Eye, Grid3x3, Lock, LockOpen, Maximize, Pointer, RotateCcw, RotateCw, UserPlus } from "lucide-react";
import { MAX_SIDE, MIN_SIDE, TERRAINS, type Terrain } from "../../shared/map";
import { SRD_ATTRIBUTION } from "../../shared/srd";
import type { Board } from "../board/board";
import { Btn, Dialog, Field, Paper } from "../ui/kit";
import { setCalm, useCalm } from "../ui/motion";
import { play, setSound, setVolume, useVolume } from "../ui/sound";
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
    <div ref={box} className="relative">
      <button type="button" className={className} aria-expanded={open} title={title} onClick={() => setOpen(!open)}>
        {label}
      </button>
      {open && (
        <Paper seed={44} className="animate-drop-in absolute top-full left-0 z-40 mt-2 max-h-[min(70vh,560px)] w-[min(320px,calc(100vw-2rem))] overflow-y-auto p-4">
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
};

export function TopBar({ onLeave, onInvite, kick, lookAt }: Props) {
  const { view, gm, run, online, say, writeTo } = useTable();
  const calm = useCalm();
  const volume = useVolume();
  const [making, setMaking] = useState(false);
  const [sizing, setSizing] = useState(false);
  const [doomed, setDoomed] = useState<{ id: string; name: string } | null>(null);
  const { table, session, map } = view;
  const live = session && !session.endedAt;
  const here = view.maps.find((m) => m.id === map?.id);
  const chalkLink = "chalk inline-flex items-center gap-1 font-hand font-semibold underline decoration-mat-line decoration-[1.5px] underline-offset-4 hover:decoration-marker";

  return (
    <div className="pointer-events-auto flex min-w-0 flex-col items-start gap-0.5">
      <div className="flex max-w-full items-center gap-2">
        {onLeave && (
          <button type="button" onClick={onLeave} aria-label="Voltar para as mesas" title="Voltar para as mesas" className="chalk grid size-9 shrink-0 place-items-center hover:text-marker">
            <ArrowLeft size={24} strokeWidth={2.8} />
          </button>
        )}
        <Pop
          title="Mesa, sessão e pessoas"
          className="chalk flex min-w-0 items-center gap-1.5 text-left hover:text-marker"
          label={
            <>
              <h1 className="max-w-[340px] truncate text-[2.1rem]">{table.name}</h1>
              <ChevronDown size={20} strokeWidth={3} className="shrink-0" />
            </>
          }
        >
          {(close) => (
            <div className="flex flex-col gap-4">
              {table.campaign && <p className="font-hand font-semibold text-pen">{table.campaign}</p>}
              {gm && (
                <div className="flex flex-wrap items-center gap-2">
                  <Btn small look={live ? "plain" : "main"} onClick={() => void run({ t: live ? "sessao.encerrar" : "sessao.abrir" }).then(close)}>
                    {live ? `Encerrar a sessão ${session.number}` : `Abrir a sessão ${(session?.number ?? 0) + 1}`}
                  </Btn>
                  {onInvite && (
                    <Btn small onClick={() => (close(), onInvite())}>
                      <UserPlus size={16} strokeWidth={2.6} /> Convidar
                    </Btn>
                  )}
                </div>
              )}
              <ul>
                {table.members.map((m) => (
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
                      <button type="button" className="link text-sm" onClick={() => void kick(m.userId).then((e) => say(e ?? `${m.name} saiu da mesa. A ficha ficou com você.`))}>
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
              <p className="text-xs leading-snug text-graphite">{SRD_ATTRIBUTION}</p>
            </div>
          )}
        </Pop>
      </div>
      <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.95rem] ${onLeave ? "pl-11" : ""}`}>
        <span className="chalk font-hand">{live ? `Sessão ${session.number}` : session ? `Sessão ${session.number} encerrada` : "Sessão ainda não aberta"}</span>
        {gm && (
          <Pop
            title="Trocar, criar e ajustar mapas"
            className={chalkLink}
            label={
              <>
                {map ? map.name : "Criar um mapa"} <ChevronDown size={15} strokeWidth={3} />
              </>
            }
          >
            {(close) => (
              <div>
                <ul>
                  {view.maps.map((m) => (
                    <li key={m.id} className="flex items-center gap-2 border-b border-grid py-1.5">
                      <button type="button" className={`roll min-w-0 flex-1 truncate px-1 text-left ${m.id === map?.id ? "font-semibold text-pen" : ""}`} onClick={() => (lookAt(m.active ? null : m.id), close())}>
                        {m.name}
                      </button>
                      {m.active ? (
                        <span className="marked px-1 font-hand text-sm font-semibold text-pen">na mesa</span>
                      ) : (
                        <Btn small onClick={() => void run({ t: "mapa.abrir", mapId: m.id }).then((ok) => ok && (lookAt(null), close()))}>
                          Pôr na mesa
                        </Btn>
                      )}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-sm text-graphite">Clique no nome para preparar o mapa sem ninguém ver.</p>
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
                    <button type="button" className="link text-sm" onClick={() => (close(), setDoomed({ id: map.id, name: map.name }))}>
                      Apagar este
                    </button>
                  )}
                </div>
              </div>
            )}
          </Pop>
        )}
        {gm && map && here && !here.active && (
          <span className="bg-marker px-2 font-hand font-semibold text-pen">
            Só você está vendo este mapa.{" "}
            <button type="button" className="underline underline-offset-2" onClick={() => lookAt(null)}>
              Voltar para a mesa
            </button>
          </span>
        )}
        {gm && (
          <button type="button" className={chalkLink} aria-pressed={table.locked} title="Segura as peças dos jogadores enquanto você narra" onClick={() => void run({ t: "mesa.editar", locked: !table.locked })}>
            {table.locked ? <Lock size={15} strokeWidth={2.8} className="text-marker" /> : <LockOpen size={15} strokeWidth={2.6} />}
            {table.locked ? "Movimento travado" : "Travar movimento"}
          </button>
        )}
        {!gm && table.locked && view.you.role !== "mestre" && (
          <span className="flex items-center gap-1 bg-marker px-2 font-hand font-semibold text-pen">
            <Lock size={14} strokeWidth={2.8} /> movimento travado
          </span>
        )}
      </div>
      <MapForm key={making ? "a" : "b"} open={making} onClose={() => setMaking(false)} />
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

const FILLS: Terrain[] = [".", "g", "t", "p", "n", "s", "m", "a"];

function MapForm({ open, onClose, current }: { open: boolean; onClose: () => void; current?: { id: string; name: string; w: number; h: number } }) {
  const { run } = useTable();
  const [name, setName] = useState(current?.name ?? "");
  const [w, setW] = useState(String(current?.w ?? 24));
  const [h, setH] = useState(String(current?.h ?? 16));
  const [fill, setFill] = useState<Terrain>("g");
  const [error, setError] = useState<string | null>(null);
  const size = (v: string) => {
    const n = Math.round(Number(v));
    return n >= MIN_SIDE && n <= MAX_SIDE ? n : null;
  };
  const save = async (e: FormEvent) => {
    e.preventDefault();
    const [a, b] = [size(w), size(h)];
    if (!name.trim()) return setError("Dê um nome ao mapa.");
    if (!a || !b) return setError(`Cada lado vai de ${MIN_SIDE} a ${MAX_SIDE} quadrados.`);
    if (await run(current ? { t: "mapa.editar", mapId: current.id, name, w: a, h: b } : { t: "mapa.criar", name, w: a, h: b, fill })) onClose();
  };
  return (
    <Dialog open={open} onClose={onClose} title={current ? "Nome e tamanho" : "Folha nova"}>
      <form onSubmit={(e) => void save(e)} noValidate className="flex flex-col gap-4">
        <Field label="Nome do mapa" hint="Os jogadores não veem este nome." autoFocus maxLength={60} value={name} onChange={(e) => (setName(e.target.value), setError(null))} />
        <div className="flex gap-4">
          <Field label="Largura" inputMode="numeric" value={w} onChange={(e) => (setW(e.target.value), setError(null))} />
          <Field label="Altura" inputMode="numeric" value={h} onChange={(e) => (setH(e.target.value), setError(null))} />
        </div>
        {!current && (
          <label>
            <span className="label mb-1 block">Começar com</span>
            <select className="field" value={fill} onChange={(e) => setFill(e.target.value as Terrain)}>
              {FILLS.map((t) => (
                <option key={t} value={t}>
                  {t === "." ? "Papel em branco" : TERRAINS[t].name}
                </option>
              ))}
            </select>
          </label>
        )}
        {current && <p className="text-sm text-graphite">Diminuir corta a direita e a parte de baixo.</p>}
        {error && (
          <p role="alert" className="text-sm font-semibold text-red">
            {error}
          </p>
        )}
        <Btn type="submit" look="main" className="self-start">
          {current ? "Salvar" : "Criar mapa"}
        </Btn>
      </form>
    </Dialog>
  );
}

/** Câmera: 2D ou perspectiva, girar e enquadrar. */
type ViewToolsProps = { board: () => Board | null; flat: boolean; setFlat: (f: boolean) => void; peek: boolean; setPeek?: ((on: boolean) => void) | undefined; pointing: boolean; setPointing: (on: boolean) => void };
export function ViewTools({ board, flat, setFlat, peek, setPeek, pointing, setPointing }: ViewToolsProps) {
  return (
    <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
      {setPeek && (
        <Btn small aria-pressed={peek} onClick={() => setPeek(!peek)} title="Ver a mesa como um jogador vê. Segure V para uma espiada.">
          <Eye size={17} strokeWidth={2.5} /> <span className="max-[1180px]:sr-only">Ver como jogador</span>
        </Btn>
      )}
      <Btn small aria-pressed={pointing} onClick={() => setPointing(!pointing)} title="Mostrar um lugar do mapa para todo mundo. Também dá para segurar o clique no lugar, ou apertar O.">
        <Pointer size={17} strokeWidth={2.5} /> <span className="max-[1180px]:sr-only">Olha aqui</span>
      </Btn>
      <Btn small onClick={() => setFlat(!flat)} title="Trocar a vista (C)">
        {flat ? <Box size={17} strokeWidth={2.4} /> : <Grid3x3 size={17} strokeWidth={2.4} />}
        <span className="max-[1180px]:sr-only">{flat ? "Ver em pé" : "Ver de cima"}</span>
      </Btn>
      <Btn small icon className="max-sm:hidden" onClick={() => board()?.rotate(-1)} title="Girar (Q)" aria-label="Girar para a esquerda">
        <RotateCcw size={17} strokeWidth={2.6} />
      </Btn>
      <Btn small icon onClick={() => board()?.rotate(1)} title="Girar (E)" aria-label="Girar para a direita">
        <RotateCw size={17} strokeWidth={2.6} />
      </Btn>
      <Btn small icon onClick={() => board()?.fit()} title="Enquadrar o mapa (F)" aria-label="Enquadrar o mapa">
        <Maximize size={17} strokeWidth={2.6} />
      </Btn>
    </div>
  );
}
