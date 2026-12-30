import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { PanelRightClose, PanelRightOpen } from "lucide-react";
import { PENCILS, derive } from "../../shared/character";
import type { Advantage } from "../../shared/dice";
import { cellsToCover, roomRevealed } from "../../shared/map";
import type { Command } from "../../shared/room";
import { monsterOf } from "../../shared/srd";
import type { SheetView, TokenView, View } from "../../shared/view";
import { Board, naturalHeight, type BoardEvents, type Tool } from "../board/board";
import type { TableClient } from "../net/table";
import { Btn, Paper } from "../ui/kit";
import { Balloon } from "./Balloon";
import { Column, type Tab } from "./Column";
import { DiceFall, DiceTray } from "./Dice";
import { Ruler, ToolPanel, VERBS, type Placing, type Verb } from "./Ruler";
import type { FullSheet } from "./Sheet";
import { SheetMaker } from "./SheetMaker";
import { TopBar, ViewTools } from "./TopBar";
import { TurnStrip } from "./Turn";
import { Ctx, type RollAsk, type TableCtx } from "./ctx";

type Props = {
  client: TableClient;
  onLeave?: () => void;
  invite?: (close: () => void) => ReactNode;
  kick?: (userId: string) => Promise<string | null>;
  /** Faixa extra no alto (a demonstração usa para trocar de papel). */
  banner?: ReactNode;
};

const TOOL_OF: Record<Exclude<Verb, "pecas">, Tool> = {
  mover: { kind: "mover" },
  terreno: { kind: "terreno", terrain: "p", brush: 1 },
  altura: { kind: "altura", height: 2, brush: 1 },
  revelar: { kind: "nevoa", mode: "sala", brush: 2 },
};
const verbOf = (t: Tool): Verb => (t.kind === "mover" ? "mover" : t.kind === "terreno" ? "terreno" : t.kind === "altura" ? "altura" : t.kind === "peca" ? "pecas" : "revelar");

export function TableScreen(props: Props) {
  const snap = useSyncExternalStore(props.client.subscribe, props.client.snapshot);
  if (snap.status === "fora")
    return (
      <main className="mat grid h-full place-items-center p-4">
        <Paper seed={13} className="max-w-md p-7">
          <h1 className="mb-2 text-3xl text-pen">Você saiu da mesa</h1>
          <p className="mb-5">{snap.reason}</p>
          <Btn look="main" onClick={props.onLeave}>
            Ir para as mesas
          </Btn>
        </Paper>
      </main>
    );
  if (!snap.view)
    return (
      <main className="mat grid h-full place-items-center" aria-busy="true">
        <p className="chalk font-hand text-xl font-semibold">Desenrolando o mapa…</p>
      </main>
    );
  return <Open {...props} view={snap.view} log={snap.log} online={snap.online} live={snap.live} dropped={snap.status === "religando"} />;
}

type OpenProps = Props & { view: View; log: TableCtx["log"]; online: string[]; live: boolean; dropped: boolean };

function Open({ client, onLeave, invite, kick, banner, view, log, online, live, dropped }: OpenProps) {
  const master = view.you.role === "mestre";
  const [peek, setPeekState] = useState(false);
  const [mapId, setMapId] = useState<string | null>(null);
  // O nome do mapa só vem na visão do mestre: diz qual das duas está na tela enquanto a outra não chega.
  const gm = master && !peek && (view.map === null || view.map.name !== "");

  const [ids, setIds] = useState<string[]>([]);
  const [tool, setTool] = useState<Tool>(TOOL_OF.mover);
  const [placing, setPlacingState] = useState<Placing | null>(null);
  const [library, setLibrary] = useState(false);
  const [lasso, setLasso] = useState<number[]>([]);
  const [undo, setUndo] = useState<Command[][]>([]);
  const [advantage, setAdvantage] = useState<Advantage>("normal");
  const [tab, setTab] = useState<Tab>("um");
  const [column, setColumn] = useState(() => window.innerWidth >= 1000);
  const [maker, setMaker] = useState<{ sheet?: FullSheet } | null>(null);
  const [inviting, setInviting] = useState(false);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [offer, setOffer] = useState<string[]>([]);
  const [flat, setFlatState] = useState(false);
  const [wide, setWide] = useState(window.innerWidth);

  const board = useRef<Board | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const balloon = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);

  const say = useCallback((text: string) => setToast({ id: Date.now(), text }), []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);
  const run = useCallback(
    async (cmd: Command) => {
      const error = await client.send(cmd);
      if (error) say(error);
      return error === null;
    },
    [client, say],
  );

  const selection = useMemo(() => ids.flatMap((id) => view.tokens.find((t) => t.id === id) ?? []), [ids, view.tokens]);
  const select = useCallback((next: string[]) => setIds(next), []);
  const roll = useCallback(
    (r: RollAsk) => {
      const d20 = /^\s*1?d20(?!\d)/i.test(r.formula);
      void run({ t: "rolar", formula: r.formula, label: r.label, ...(r.tokenId ? { tokenId: r.tokenId } : {}), ...(r.crit ? { crit: true } : {}), ...(d20 && advantage !== "normal" ? { advantage } : {}) });
      if (d20) setAdvantage("normal");
    },
    [run, advantage],
  );

  /* ---------- ferramentas ---------- */

  const verb: Verb = library ? "pecas" : verbOf(tool);
  const setPlacing = (p: Placing | null) => {
    setPlacingState(p);
    setTool(p ? { kind: "peca", size: p.what.kind === "monstro" ? monsterOf(p.what.monster).size : 1 } : TOOL_OF.mover);
  };
  const setVerb = (v: Verb) => {
    setLasso([]);
    setPlacingState(null);
    setLibrary(v === "pecas");
    setTool(v === "pecas" ? TOOL_OF.mover : TOOL_OF[v]);
  };
  useEffect(() => {
    if (!gm) setVerb("mover");
  }, [gm]);

  const stroke = (cells: number[]) => {
    const { map } = view;
    if (!map) return;
    if (tool.kind === "laco") {
      const all = cells.every((c) => lasso.includes(c));
      return setLasso(all ? lasso.filter((c) => !cells.includes(c)) : [...new Set([...lasso, ...cells])]);
    }
    let cmd: Command;
    const back: Command[] = [];
    const before = <K,>(key: (c: number) => string, make: (cells: number[], first: number) => K) => {
      const groups = new Map<string, number[]>();
      for (const c of cells) groups.set(key(c), [...(groups.get(key(c)) ?? []), c]);
      return [...groups.values()].map((g) => make(g, g[0]!));
    };
    if (tool.kind === "terreno" || tool.kind === "altura") {
      cmd = tool.kind === "terreno" ? { t: "mapa.pintar", mapId: map.id, cells, terrain: tool.terrain, height: naturalHeight(tool.terrain) } : { t: "mapa.pintar", mapId: map.id, cells, height: tool.height };
      back.push(...before((c) => map.terrain[c]! + map.height[c], (g, c): Command => ({ t: "mapa.pintar", mapId: map.id, cells: g, terrain: map.terrain[c] as "g", height: Number(map.height[c]) })));
    } else if (tool.kind === "nevoa") {
      cmd = { t: "nevoa", mapId: map.id, cells, revealed: tool.mode === "revelar" };
      back.push(...before((c) => map.revealed[c]!, (g, c): Command => ({ t: "nevoa", mapId: map.id, cells: g, revealed: map.revealed[c] === "1" })));
    } else return;
    void run(cmd).then((ok) => ok && setUndo((u) => [...u.slice(-29), back]));
  };
  const undoLast = () => {
    const last = undo.at(-1);
    if (!last) return;
    setUndo(undo.slice(0, -1));
    void (async () => {
      for (const cmd of last) if (!(await run(cmd))) break;
    })();
  };

  const events: BoardEvents = {
    select: (next) => {
      select(next);
      const one = next.length === 1 ? view.tokens.find((t) => t.id === next[0]) : undefined;
      if (!gm && one?.mine) setTab("um");
    },
    move: (tokenId, x, y) => void run({ t: "peca.mover", tokenId, x, y }).then((ok) => !ok && board.current?.release(tokenId)),
    stroke,
    place: (x, y) => {
      if (!placing || !view.map) return;
      void run({ t: "peca.por", mapId: view.map.id, x, y, what: placing.what });
      if (placing.what.kind === "personagem") setPlacing(null);
    },
    room: (roomId) => {
      const { map } = view;
      const room = map?.rooms.find((r) => r.id === roomId);
      if (!map || !room) return;
      const open = roomRevealed(map, room);
      const cells = open ? cellsToCover(map, room) : room.cells;
      if (!cells.length) return say("Esta sala divide todos os quadrados com outra que está aberta.");
      void run({ t: "nevoa", mapId: map.id, cells, revealed: !open }).then((ok) => ok && setUndo((u) => [...u.slice(-29), [{ t: "nevoa", mapId: map.id, cells, revealed: open }]]));
    },
    frame: () => {
      const el = balloon.current;
      const b = board.current;
      const area = areaRef.current;
      if (!el || !b || !area) return;
      const id = el.dataset.token;
      const r = id && !b.dragging ? b.rectOf(id) : null;
      el.style.visibility = r ? "visible" : "hidden";
      if (!r) return;
      const box = area.getBoundingClientRect();
      const [w, h] = [el.offsetWidth, el.offsetHeight];
      const right = r.x + r.w + 14 + w < box.right - 6;
      const x = right ? r.x + r.w + 14 : r.x - w - 14;
      const y = Math.max(box.top + 4, Math.min(box.bottom - h - 4, r.y + r.h / 2 - h / 2));
      el.style.transform = `translate(${Math.max(box.left + 4, x)}px, ${y}px)`;
    },
  };
  const handlers = useRef(events);
  handlers.current = events;

  /* ---------- tabuleiro ---------- */

  useLayoutEffect(() => {
    const h = handlers;
    const b = new Board(canvas.current!, {
      select: (a) => h.current.select(a),
      move: (...a) => h.current.move(...a),
      stroke: (a) => h.current.stroke(a),
      place: (...a) => h.current.place(...a),
      room: (a) => h.current.room(a),
      frame: () => h.current.frame(),
    });
    board.current = b;
    return () => {
      board.current = null;
      b.destroy();
    };
  }, []);

  const w = wide >= 1360 ? 400 : 360;
  const over = wide < 860;
  useLayoutEffect(() => {
    const on = () => setWide(window.innerWidth);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  const right = column && !over ? w + 26 : 16;
  const left = gm ? (wide < 640 ? 64 : 100) : 16;
  useLayoutEffect(() => {
    board.current?.setInset({ left, right, top: (banner ? 124 : 92) + (view.turn ? 96 : 0), bottom: wide >= 1100 ? 112 : 170 });
  }, [left, right, wide, view.turn === null]);

  const shownMap = useRef<View["map"]>(null);
  useLayoutEffect(() => {
    board.current?.setFrame(gm ? "folha" : "visto");
    board.current?.setScene(view.map, view.tokens, gm, live);
    const old = shownMap.current;
    shownMap.current = view.map;
    if (!gm || !view.map || old?.id !== view.map.id || old.revealed === view.map.revealed) return;
    // Área nova à vista com gente escondida nela: pergunta, nunca mostra sozinho.
    const fresh = view.tokens.filter((t) => t.hidden && t.kind !== "objeto" && covers(view.map!, t, view.map!.revealed) && !covers(view.map!, t, old.revealed));
    if (fresh.length) setOffer(fresh.map((t) => t.id));
  }, [view.map, view.tokens, gm]);
  useEffect(() => board.current?.setTool(tool), [tool]);
  useEffect(() => board.current?.setMarks(lasso), [lasso]);
  useEffect(() => board.current?.setSelection(ids), [ids]);
  useEffect(() => board.current?.setTurn(view.turn?.current ?? null), [view.turn?.current]);
  useEffect(() => {
    const speeds: Record<string, number> = {};
    for (const t of view.tokens) {
      const s = t.charId ? view.sheets.find((q) => q.id === t.charId) : undefined;
      if (s?.full) speeds[t.id] = derive(s.data).speed;
      else if (t.monster) speeds[t.id] = Number(/[\d,]+/.exec(monsterOf(t.monster).speed)?.[0].replace(",", ".") ?? 9);
    }
    board.current?.setSpeeds(speeds);
  }, [view.tokens, view.sheets]);

  const setFlat = useCallback((f: boolean) => {
    board.current?.setFlat(f);
    setFlatState(f);
  }, []);
  const look = (asPlayer: boolean, id: string | null) => client.look({ ...(asPlayer ? { asPlayer } : {}), ...(id && !asPlayer ? { mapId: id } : {}) });
  const setPeek = (on: boolean) => {
    if (on === peek) return;
    setPeekState(on);
    setIds([]);
    look(on, mapId);
  };
  const lookAt = (id: string | null) => {
    if (id === mapId) return;
    setMapId(id);
    setIds([]);
    setUndo([]);
    setOffer([]);
    look(peek, id);
  };

  /** Perto do grupo, num quadrado aberto e livre. */
  const place = (s: SheetView) => {
    const { map, tokens } = view;
    if (!map) return;
    const party = tokens.filter((t) => t.kind === "personagem");
    const [cx, cy] = party.length ? [party[0]!.x, party[0]!.y] : [map.w / 2, map.h / 2];
    const busy = new Set(tokens.map((t) => t.y * map.w + t.x));
    const spots = [...map.terrain].flatMap((t, c) => (t === "." || t === "r" || busy.has(c) ? [] : [c]));
    const near = (c: number) => Math.hypot((c % map.w) - cx, Math.floor(c / map.w) - cy) + (map.revealed[c] === "1" ? 0 : 1000);
    const best = spots.sort((a, b) => near(a) - near(b))[0];
    if (best === undefined) return say("Não achei um quadrado livre. Use a ferramenta Peças.");
    void run({ t: "peca.por", mapId: map.id, x: best % map.w, y: Math.floor(best / map.w), what: { kind: "personagem", charId: s.id } });
  };

  /* ---------- teclado ---------- */

  const keys = useRef<(e: KeyboardEvent) => void>(() => undefined);
  keys.current = (e) => {
    const at = e.target as HTMLElement | null;
    const typing = at?.closest?.("input,textarea,select,[contenteditable]");
    if (document.querySelector("dialog[open]")) return;
    if (e.key === "Escape") {
      if (typing) return at!.blur();
      if (placing) return setPlacing(null);
      if (verb !== "mover") return setVerb("mover");
      return setIds([]);
    }
    if (typing) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && gm) return e.preventDefault(), undoLast();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === "v" && master && !e.repeat) return setPeek(true);
    if (e.repeat && k !== "+" && k !== "-") return;
    if (k === "q") board.current?.rotate(-1);
    else if (k === "e") board.current?.rotate(1);
    else if (k === "f") board.current?.fit();
    else if (k === "c") setFlat(!flat);
    else if (k === "+" || k === "=") board.current?.zoomBy(1.2);
    else if (k === "-") board.current?.zoomBy(1 / 1.2);
    else if (k === "j") (setColumn(true), setTab("diario"));
    else if (k === "d") (e.preventDefault(), document.getElementById("formula")?.focus());
    else if (gm) {
      const v = VERBS.find((q) => q.key.toLowerCase() === k);
      if (v) setVerb(v.id);
      else if (k === "n" && view.turn) void run({ t: "iniciativa.proximo" });
      else if (/^[0-9]$/.test(k) || k === "−") (e.preventDefault(), document.getElementById("pv-rapido")?.focus());
      else if ((k === "delete" || k === "backspace") && ids.length) void run({ t: "peca.tirar", tokenIds: ids }).then((ok) => ok && setIds([]));
    }
  };
  const release = useRef<() => void>(() => undefined);
  release.current = () => setPeek(false);
  useEffect(() => {
    const down = (e: KeyboardEvent) => keys.current(e);
    const up = (e: KeyboardEvent) => e.key.toLowerCase() === "v" && release.current();
    const blur = () => release.current();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);

  const ctx: TableCtx = { client, view, log, online, gm, selection, select, tool, setTool, run, say, advantage, setAdvantage, roll };
  const offered = offer.flatMap((id) => view.tokens.find((t) => t.id === id && t.hidden) ?? []);
  // Para quem joga, a vida já está na ficha aberta ao lado: o bilhete só repetiria.
  const target = selection.find((t) => t.kind !== "objeto" && t.hp !== undefined && (gm || (t.mine && (!column || tab !== "um"))));
  useLayoutEffect(() => {
    if (balloon.current) balloon.current.dataset.token = target?.id ?? "";
    board.current?.redraw();
  });
  const noMap = !view.map;
  const used = new Set(view.sheets.map((s) => s.data.color));

  return (
    <Ctx.Provider value={ctx}>
      <main className="relative h-full overflow-hidden bg-mat">
        <canvas ref={canvas} className="absolute inset-0 h-full w-full touch-none" role="img" aria-label={view.map ? "Mapa da mesa. Arraste para mover a vista; as peças também estão listadas no fichário." : "Tapete vazio"} />

        <div ref={areaRef} className="pointer-events-none absolute inset-y-0 left-0 flex flex-col gap-2 p-3" style={{ right: over ? 0 : right - 12 }}>
          {banner}
          <div className="flex items-start justify-between gap-4">
            <TopBar onLeave={onLeave} onInvite={invite ? () => setInviting(true) : undefined} kick={kick} lookAt={lookAt} />
            <div className="flex items-start gap-1.5">
              <ViewTools board={() => board.current} flat={flat} setFlat={setFlat} peek={peek} setPeek={master ? setPeek : undefined} />
              {!column && (
                <Btn small className="pointer-events-auto shrink-0" onClick={() => setColumn(true)} title="Abrir o fichário">
                  <PanelRightOpen size={17} strokeWidth={2.5} /> {gm ? "Fichário" : "Ficha"}
                </Btn>
              )}
            </div>
          </div>
          <div className="relative flex min-h-0 flex-1 items-start gap-3">
            {gm && !noMap && <Ruler verb={verb} setVerb={setVerb} />}
            {gm && !noMap && verb !== "mover" && (
              <div className="flex h-full min-h-0 items-start">
                <ToolPanel verb={verb} setVerb={setVerb} placing={placing} setPlacing={setPlacing} lasso={lasso} clearLasso={() => setLasso([])} onUndo={undo.length ? undoLast : undefined} />
              </div>
            )}
            <div className="flex min-w-0 flex-1 flex-col items-center gap-2">
              <TurnStrip />
              {dropped && (
                <p role="status" className="bg-marker px-3 py-1 font-hand font-semibold text-pen">
                  A conexão caiu. Voltando para a mesa…
                </p>
              )}
              {peek && (
                <p role="status" className="pointer-events-auto bg-marker px-3 py-1 font-hand font-semibold text-pen">
                  É isto que os jogadores veem.{" "}
                  <button type="button" className="underline underline-offset-2" onClick={() => setPeek(false)}>
                    Voltar
                  </button>
                </p>
              )}
              {gm && offered.length > 0 && (
                <Paper seed={57} className="animate-drop-in pointer-events-auto flex flex-wrap items-center gap-3 px-4 py-2.5" role="status">
                  <span>
                    {offered.length === 1 ? "Tem alguém escondido aqui: " : `Tem ${offered.length} escondidos aqui: `}
                    <strong>{offered.map((t) => t.name).join(", ")}</strong>
                  </span>
                  <Btn
                    small
                    look="main"
                    onClick={() => {
                      setOffer([]);
                      void (async () => {
                        for (const t of offered) await run({ t: "peca.editar", tokenId: t.id, hidden: false });
                      })();
                    }}
                  >
                    {offered.length === 1 ? "Mostrar" : `Mostrar os ${offered.length}`}
                  </Btn>
                  <button type="button" className="link text-sm" onClick={() => setOffer([])}>
                    Deixar escondido
                  </button>
                </Paper>
              )}
            </div>
            {noMap && (
              <Paper seed={29} className="pointer-events-auto m-auto max-w-sm p-6">
                <h2 className="text-3xl text-pen">{gm ? "O tapete está vazio" : "Nenhum mapa na mesa"}</h2>
                <p className="mt-2">{gm ? "Crie o primeiro mapa em “Criar um mapa”, no alto à esquerda." : "Quando o mestre abrir um, ele aparece aqui."}</p>
              </Paper>
            )}
            <DiceFall />
          </div>

          <div className="flex justify-center">
            <DiceTray onLog={() => (setColumn(true), setTab("diario"))} />
          </div>
        </div>

        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {target && <Balloon ref={balloon} />}
        </div>

        {column && (
          <aside className={`absolute z-30 ${over ? "inset-x-2 top-14 bottom-2" : "top-3 right-3 bottom-3"}`} style={over ? {} : { width: w }} aria-label="Fichário">
            <Column tab={tab} setTab={setTab} onMake={() => setMaker({})} onEdit={(sheet) => setMaker({ sheet })} place={place} />
            <button type="button" className="absolute top-0.5 right-1 grid size-8 place-items-center text-white/90 hover:text-marker" aria-label="Fechar o fichário" title="Fechar o fichário" onClick={() => setColumn(false)}>
              <PanelRightClose size={20} strokeWidth={2.4} />
            </button>
          </aside>
        )}

        {toast && (
          <div key={toast.id} role="alert" className="animate-drop-in pointer-events-none absolute inset-x-0 top-24 z-40 flex justify-center px-4">
            <Paper seed={toast.id} className="px-5 py-2.5 font-semibold text-pen">
              {toast.text}
            </Paper>
          </div>
        )}
        <SheetMaker key={maker?.sheet?.id ?? (maker ? "nova" : "nada")} open={maker !== null} onClose={() => setMaker(null)} sheet={maker?.sheet} startColor={PENCILS.find((p) => !used.has(p)) ?? PENCILS[5]} />
        {inviting && invite?.(() => setInviting(false))}
      </main>
    </Ctx.Provider>
  );
}

function covers(map: { w: number; h: number }, t: TokenView, revealed: string): boolean {
  for (let y = t.y; y < Math.min(map.h, t.y + t.size); y++) for (let x = t.x; x < Math.min(map.w, t.x + t.size); x++) if (revealed[y * map.w + x] !== "1") return false;
  return true;
}
