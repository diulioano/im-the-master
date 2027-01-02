import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { BookOpen } from "lucide-react";
import type { Page } from "../../shared/book";
import { PENCILS } from "../../shared/character";
import { areaCells, bandOf, bodiesIn, closedDoors, isCentered, isShot, metersApart, type Point } from "../../shared/aim";
import { withMod, type Advantage } from "../../shared/dice";
import { cellsToCover, isHazard, isWall, roomRevealed, type Room, type Terrain } from "../../shared/map";
import type { Rest } from "../../shared/rest";
import type { Command, Fx } from "../../shared/room";
import { isDoor, isStair, monsterOf } from "../../shared/srd";
import type { TrialWhat } from "../../shared/trial";
import type { LogView, SheetView, Signal, TokenView, View } from "../../shared/view";
import { DICE_MS } from "../board/fx";
import { Board, naturalHeight, type Aim, type BoardEvents, type Tool } from "../board/board";
import type { TableClient } from "../net/table";
import { Btn, Paper } from "../ui/kit";
import { useCalm } from "../ui/motion";
import { Sky } from "./Sky";
import { useCall } from "../ui/notice";
import { play } from "../ui/sound";
import { byFinger, useAwake } from "../ui/touch";
import { Waiting } from "../ui/Waiting";
import { isLamp } from "../../shared/light";
import { Arrows } from "./arrows";
import { AimBanner, DamageNotes, FollowUp, type Aiming, type Follow, type Note } from "./Attacks";
import { Balloon, PropBalloon } from "./Balloon";
import { callOf } from "./bell";
import type { Act, Deed } from "./catalog";
import { Clocks } from "./Clocks";
import { Column, type Tab } from "./Column";
import { toggleCondition } from "./Conditions";
import { DeathCall } from "./Death";
import { DiceFall, DiceTray } from "./Dice";
import { Find } from "./Find";
import { InspirationCall } from "./Inspiration";
import { renewed, toggled, type Used } from "./Economy";
import { FocusCalls } from "./Focus";
import { NextUp, TurnCard } from "./TurnCard";
import { giftsTo, covers, handOf, inDark, momentOf, paceOf, speedOf } from "./hand";
import { Letters, useMail } from "./Letters";
import { Arrivals, DoorOffer, FarSignal, FirstSheet, FirstSpells, GoneUndo, HpUndo, LeftOut, Ousted } from "./Notices";
import { StairOffer } from "./Stairs";
import { ToolPanel, Tools, VERBS, draws, nextShape, shaped, unpicked, type Placing, type Verb } from "./Ruler";
import { GiftCall, ItemPicker } from "./Pack";
import { PaperCall, PaperEditor, PaperReader, useUnseen } from "./Papers";
import { Reader } from "./Reader";
import { RoomCall, wasRead } from "./Script";
import { Pile } from "./Pile";
import { LastTime, RecapEditor } from "./Recap";
import type { FullSheet } from "./Sheet";
import { SheetMaker } from "./SheetMaker";
import { SpellPicker } from "./Spells";
import { HandsUp, LooseStickers, useStickers } from "./Stickers";
import { GuideNote } from "./Guide";
import { Camera, OnStage, TableActions, TopBar } from "./TopBar";
import { AskRest, RestCalls } from "./Rest";
import { AskTrial, TrialCall, TrialNote, useTrialBell } from "./Trial";
import { CombatButtons, Varal, hungPlayers, startOf } from "./Turn";
import { ZONE_DRAFT, ZoneBalloon, ZoneCalls, ZonePanel, lookOf, zoneNamed, zoneTool, type ZoneDraft } from "./Zones";
import { Ctx, luckWith, type AttackAsk, type AttackPart, type RollAsk, type TableCtx } from "./ctx";

type Props = {
  client: TableClient;
  onLeave?: () => void;
  invite?: (close: () => void) => ReactNode;
  kick?: (userId: string) => Promise<string | null>;
  /** Abre a tela da mesa, para a TV. */
  onStage?: () => void;
  /** Faixa extra no alto (a demonstração usa para trocar de papel). */
  banner?: ReactNode;
};

const TOOL_OF: Record<Exclude<Verb, "pecas" | "area">, Tool> = {
  mover: { kind: "mover" },
  terreno: { kind: "terreno", terrain: "p", brush: 1 },
  altura: { kind: "altura", height: 2, brush: 1 },
  revelar: { kind: "nevoa", mode: "sala", brush: 2 },
  luz: { kind: "luz", mode: "sala", brush: 3 },
};
/** O que sai da mesa com um clique só, e por isso oferece voltar. */
const REMOVALS = new Set<Command["t"]>(["peca.tirar", "iniciativa.encerrar", "sala.apagar", "relogio.apagar", "area.tirar"]);
const verbOf = (t: Tool): Verb => (t.kind === "mover" ? "mover" : t.kind === "terreno" ? "terreno" : t.kind === "altura" ? "altura" : t.kind === "peca" ? "pecas" : t.kind === "luz" ? "luz" : t.kind === "area" ? "area" : "revelar");

export function TableScreen(props: Props) {
  const snap = useSyncExternalStore(props.client.subscribe, props.client.snapshot);
  if (snap.status === "fora") return <Ousted reason={snap.reason} onLeave={props.onLeave} />;
  if (!snap.view) return <Waiting slow="Está demorando. A mesa continua tentando sozinha; confira a internet.">Desenrolando o mapa…</Waiting>;
  return <Open {...props} view={snap.view} log={snap.log} online={snap.online} staged={snap.stage} live={snap.live} dropped={snap.status === "religando"} />;
}

type OpenProps = Props & { view: View; log: TableCtx["log"]; online: string[]; /** A tela da mesa está aberta em algum lugar. */ staged: boolean; live: boolean; dropped: boolean };

function Open({ client, onLeave, invite, kick, onStage, banner, view, log, online, staged, live, dropped }: OpenProps) {
  const master = view.you.role === "mestre";
  const [peek, setPeekState] = useState(false);
  const [mapId, setMapId] = useState<string | null>(null);
  // O nome do mapa só vem na visão do mestre: diz qual das duas está na tela enquanto a outra não chega.
  const gm = master && !peek && (view.map === null || view.map.name !== "");

  const [ids, setIds] = useState<string[]>([]);
  const [zoneId, setZoneId] = useState<string | null>(null);
  const [zoneDraft, setZoneDraft] = useState<ZoneDraft>(ZONE_DRAFT);
  const [tool, setTool] = useState<Tool>(TOOL_OF.mover);
  const [placing, setPlacingState] = useState<Placing | null>(null);
  const [library, setLibrary] = useState(false);
  const [finding, setFinding] = useState(false);
  /** A peça veio da busca: a gaveta não abre em cima do mapa em que ela vai cair. */
  const [quick, setQuick] = useState(false);
  const [lasso, setLasso] = useState<number[]>([]);
  const [undo, setUndo] = useState<Command[][]>([]);
  const [manual, setManual] = useState<Advantage>("normal");
  const [inspiring, setInspiring] = useState<string | null>(null);
  const setAdvantage = useCallback((a: Advantage) => (setManual(a), setInspiring(null)), []);
  const [worn, setWorn] = useState<Used>({});
  const [tab, setTab] = useState<Tab>("um");
  const [reading, setReading] = useState<string | null>(null);
  const [column, setColumn] = useState(() => window.innerWidth >= 1000);
  /** Ficha com a escolha de magias aberta, vinda do aviso. */
  const [picking, setPicking] = useState<string | null>(null);
  const ownFull = view.you.role === "jogador" ? view.sheets.find((s): s is FullSheet => s.full && s.ownerId === view.you.userId) : undefined;
  const scribe = view.sheets.find((s): s is FullSheet => s.full && s.id === picking);
  const [maker, setMaker] = useState<{ sheet?: FullSheet; bring?: boolean } | null>(null);
  const [inviting, setInviting] = useState(false);
  const [guide, setGuide] = useState(false);
  const help = useCallback(() => setGuide(true), []);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [offer, setOffer] = useState<string[]>([]);
  const [harm, setHarm] = useState<LogView[]>([]);
  /** O que o mestre acabou de tirar da mesa. */
  const [gone, setGone] = useState<View["gone"][number] | null>(null);
  const [door, setDoorId] = useState<string | null>(null);
  const [far, setFar] = useState<(Signal & { id: number }) | null>(null);
  const [pointing, setPointing] = useState(false);
  const [measuring, setMeasuring] = useState(false);
  const [letterTo, setLetterTo] = useState("");
  const [asking, setAsking] = useState<{ preset: string[] | null; first?: TrialWhat } | null>(null);
  const [recapping, setRecapping] = useState(false);
  const [askingRest, setAskingRest] = useState<Rest | null>(null);
  /** A janela de itens: a própria mochila, ou o tesouro do mestre. */
  const [packing, setPacking] = useState(false);
  const [gift, setGift] = useState<LogView | null>(null);
  /** A folha avulsa aberta, e a que está sendo escrita. */
  const [leaf, setLeaf] = useState<string | null>(null);
  const [writing, setWriting] = useState<string | null>(null);
  const openPaper = (id: string) => (id === "nova" ? setWriting(id) : setLeaf(id));
  /** A sala que acabou de ser revelada e tem o que ler em voz alta. */
  const [entered, setEntered] = useState<string | null>(null);
  /** O livro aberto. */
  const [page, setPage] = useState<Page | null>(null);
  const stickers = useStickers(client);
  const [flat, setFlatState] = useState(false);
  const [wide, setWide] = useState(window.innerWidth);
  const [tall, setTall] = useState(window.innerHeight);
  const calm = useCalm();
  /** Tela estreita: o caderno cobre o mapa inteiro. */
  const over = wide < 860;

  const [aiming, setAiming] = useState<Aiming | null>(null);
  const busy = useRef(false);
  busy.current = aiming !== null;
  const [hovered, setHovered] = useState<AttackAsk | null>(null);
  const [pointed, setPointed] = useState<string | null>(null);
  const [targets, setTargets] = useState<Record<string, { id: string | null; look?: string }>>({});
  const [farHurts, setFarHurts] = useState(true);
  const [follow, setFollow] = useState<Follow | null>(null);
  const [rolled, setRolled] = useState<LogView[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  /** O bilhete de vida sai da frente enquanto há golpe para ver. */
  const [quiet, setQuiet] = useState(false);
  const quietTimer = useRef(0);
  const hush = useCallback(() => {
    clearTimeout(quietTimer.current);
    setQuiet(true);
    quietTimer.current = window.setTimeout(() => setQuiet(false), 2600);
  }, []);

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
  /** Linhas de vida da última mensagem: a resposta de um comando chega junto com o que ele escreveu no diário. */
  const lastHp = useRef<LogView[]>([]);
  const run = useCallback(
    /** `back`: é o próprio desfazer, que não entra na lista do que se desfaz. */
    async (cmd: Command, back = false) => {
      const hp = cmd.t === "pv" || cmd.t === "ficha.pv" || cmd.t === "descanso";
      // No celular o caderno tapa o mapa, e é lá que o dado cai e a porta abre.
      if (over && (cmd.t === "rolar" || cmd.t === "efeito" || cmd.t === "morte.rolar" || cmd.t === "teste.rolar" || cmd.t === "vida.rolar" || cmd.t === "porta")) setColumn(false);
      if (hp) lastHp.current = [];
      const lastGone = () => client.snapshot().view?.gone.at(-1);
      const before = lastGone()?.id;
      const error = await client.send(cmd);
      // Deu certo: o recado do passo anterior já não interessa.
      setToast(null);
      const out = REMOVALS.has(cmd.t) ? lastGone() : undefined;
      if (error) say(error);
      else if (back) return true;
      else if (out && out.id !== before) {
        setGone(out);
        setUndo((u) => [...u.slice(-29), [{ t: "devolver", id: out.id }]]);
      } else if (hp && lastHp.current.length) {
        const lines = lastHp.current;
        setHarm(lines);
        setUndo((u) => [...u.slice(-29), [{ t: "pv.desfazer", ids: lines.map((l) => l.id) }]]);
      }
      return error === null;
    },
    [client, say, over],
  );
  const runAll = useCallback(
    async (cmds: Command[]) => {
      const all: LogView[] = [];
      for (const cmd of cmds) {
        lastHp.current = [];
        const error = await client.send(cmd);
        if (error) {
          say(error);
          break;
        }
        all.push(...lastHp.current);
      }
      if (!all.length) return;
      setHarm(all);
      setUndo((u) => [...u.slice(-29), [{ t: "pv.desfazer", ids: all.map((l) => l.id) }]]);
    },
    [client, say],
  );
  const undoHp = useCallback(
    (list: string[]) => {
      const out = (id: string) => !list.includes(id);
      // Senão o Ctrl+Z tentaria desfazer de novo.
      setUndo((old) => old.filter((cmds) => !cmds.some((c) => c.t === "pv.desfazer" && !c.ids.some(out))));
      void run({ t: "pv.desfazer", ids: list });
    },
    [run],
  );
  const giveBack = (id: string) => {
    setUndo((old) => old.filter((cmds) => !cmds.some((c) => c.t === "devolver" && c.id === id)));
    void run({ t: "devolver", id });
  };
  const undone = useMemo(() => new Set(log.flatMap((l) => l.undid ?? [])), [log]);
  const writeTo = useCallback((userId: string) => {
    setLetterTo(userId);
    setColumn(true);
    setTab("diario");
    setTimeout(() => document.getElementById("recado")?.focus(), 60);
  }, []);

  const selection = useMemo(() => ids.flatMap((id) => view.tokens.find((t) => t.id === id) ?? []), [ids, view.tokens]);
  /** A área escolhida. Com uma peça na mão, quem fala é a peça. */
  const zone = ids.length ? undefined : view.zones.find((z) => z.id === zoneId && (gm || z.mine));
  const select = useCallback((next: string[]) => setIds(next), []);
  const toSpells = useCallback(
    (t: TokenView) => {
      if (gm) setIds([t.id]);
      setColumn(true);
      setTab("um");
      setTimeout(() => document.querySelector('#fichario [data-part="Magias"]')?.scrollIntoView({ block: "start" }), 60);
    },
    [gm],
  );
  const own = view.you.role === "jogador" ? view.sheets.find((s) => s.ownerId === view.you.userId)?.id : undefined;
  const luckOf = useCallback((sheetId: string | undefined) => luckWith(manual, sheetId !== undefined && sheetId === inspiring && view.sheets.some((s) => s.id === sheetId && s.inspired)), [manual, inspiring, view.sheets]);
  /** Quem joga rola sempre pela própria ficha; o mestre, pela da peça. */
  const sheetBy = (tokenId: string | undefined) => (gm ? view.tokens.find((t) => t.id === tokenId)?.charId : own);
  const roll = useCallback(
    (r: RollAsk) => {
      const d20 = /^\s*1?d20(?!\d)/i.test(r.formula);
      void run({ t: "rolar", formula: r.formula, label: r.label, ...(r.tokenId ? { tokenId: r.tokenId } : {}), ...(r.crit ? { crit: true } : {}), ...(d20 ? luckOf(sheetBy(r.tokenId)) : {}) });
      if (d20) setAdvantage("normal");
    },
    [run, luckOf, gm, own, view.tokens],
  );

  /* ---------- ataque ---------- */

  const targetOf = (tokenId: string): TokenView | null | undefined => {
    const kept = targets[tokenId];
    if (!kept) return undefined;
    if (kept.id === null) return null;
    // Caiu, sumiu ou mostrou os dentes: o próximo ataque pergunta de novo.
    return view.tokens.find((t) => t.id === kept.id && !t.down && t.look === kept.look);
  };
  const dropTarget = (tokenId: string) => setTargets(({ [tokenId]: _, ...rest }) => rest);

  const wait = useRef(0);
  const preview = useCallback((a: AttackAsk | null) => {
    clearTimeout(wait.current);
    if (a) wait.current = window.setTimeout(() => setHovered(a), 150);
    else setHovered(null);
  }, []);

  const throwAttack = (ask: AttackAsk, part: AttackPart, target: TokenView | null, at?: Point) => {
    const from = view.tokens.find((t) => t.id === ask.tokenId);
    const place = ask.area && at ? { area: { ...ask.area, x: at.x, y: at.y } } : {};
    const left = ask.stays && (at || ask.stays.around) ? { stays: ask.stays } : {};
    setAiming(null);
    preview(null);
    setPointed(null);
    setFollow(null);
    hush();
    if (part === "efeito" && !ask.damage) {
      void run({
        t: "efeito",
        name: ask.name.slice(0, 60),
        kind: ask.kind ?? "energia",
        form: ask.form ?? (ask.area ? "area" : target && target.id !== from?.id ? "raio" : "aura"),
        ...(ask.tokenId ? { tokenId: ask.tokenId } : {}),
        ...(target ? { targetId: target.id } : {}),
        ...place,
        ...(ask.save ? { save: ask.save } : {}),
        ...(ask.verb ? { verb: ask.verb } : {}),
        ...(ask.focus ? { focus: ask.focus } : {}),
        ...left,
      });
      return;
    }
    const meters = from && target ? metersApart(from, target) : 0;
    const golpe = part === "golpe";
    const far = golpe && farHurts && target !== null && bandOf(ask, meters) === "longe";
    const { advantage = "normal", inspired } = golpe ? luckOf(sheetBy(ask.tokenId)) : {};
    const adv: Advantage = !far ? advantage : advantage === "vantagem" ? "normal" : "desvantagem";
    const strike = ask.strike !== "flecha" && ask.strike !== "magia" && ask.strike !== "sopro" && target && isShot(ask, meters) ? "arremesso" : ask.strike;
    const label =
      golpe
        ? `Ataque com ${ask.name}${far ? " (longe)" : ""}`
        : part === "cura"
          ? `Cura de ${ask.name}`
          : part === "efeito"
            ? ask.name
            : `Dano ${ask.crit ? "crítico " : ""}de ${ask.name}`;
    const when = momentOf(client.snapshot().view);
    void run({
      t: "rolar",
      formula: golpe ? withMod("1d20", ask.hit ?? 0) : ask.damage,
      label: label.slice(0, 60),
      ...(ask.tokenId ? { tokenId: ask.tokenId } : {}),
      ...(ask.crit ? { crit: true } : {}),
      ...(adv !== "normal" ? { advantage: adv } : {}),
      ...(inspired ? { inspired } : {}),
      attack: {
        part,
        strike,
        ...(ask.kind ? { kind: ask.kind } : {}),
        ...(ask.form ? { form: ask.form } : {}),
        ...(ask.cast && part === "dano" ? { cast: true as const } : {}),
        ...(target ? { targetId: target.id } : {}),
        ...place,
        ...(ask.save ? { save: ask.save } : {}),
        ...(ask.focus ? { focus: ask.focus } : {}),
        ...left,
      },
    }).then((ok) => {
      // Com a ficha aberta ao lado e sem o bilhete da vez, o botão do dano já está debaixo do mouse.
      if (!ok || !golpe || !ask.damage || (column && !over && hand?.id !== ask.tokenId)) return;
      const line = client.snapshot().log.findLast((l) => l.fx?.part === "golpe" && l.fx.by === ask.tokenId);
      // 1 no dado erra sempre: não tem dano para perguntar.
      if (line?.roll?.crit === "falha") return;
      // Espera o dado parar. Se a vez passou nesse meio-tempo, a pergunta não é mais de ninguém.
      window.setTimeout(() => momentOf(client.snapshot().view) === when && setFollow({ ask, target: target?.name ?? null, total: line?.roll?.total, crit: line?.roll?.crit === "acerto", hint: line?.hint }), 900);
    });
    if (golpe) setAdvantage("normal");
  };
  const attack = (ask: AttackAsk, part: AttackPart) => {
    const from = view.tokens.find((t) => t.id === ask.tokenId);
    // Sem peça neste mapa não há de onde mirar: rola ou anuncia como sempre.
    if (!from) return throwAttack(ask, part, null);
    // Guardiões, Globo: a área nasce em volta de quem lança, e não há o que apontar.
    if (ask.stays?.around) {
      const { area: _, ...self } = ask;
      return throwAttack(self, part, from);
    }
    // Efeitos sobre a própria peça (Fúria, Escudo, Passo nebuloso, Retomar o fôlego…) não pedem alvo.
    if (ask.instant && !ask.area) return throwAttack(ask, part, from);
    // Curas e bênçãos nunca reaproveitam o inimigo travado (nem sobrescrevem o alvo de combate).
    const helpful = ask.self === true || part === "cura";
    const kept = ask.area || helpful ? undefined : targetOf(from.id);
    if (kept !== undefined) return throwAttack(ask, part, kept);
    if (verb !== "mover") setVerb("mover");
    if (over) setColumn(false);
    preview(null);
    setFollow(null);
    setAiming({ ask, part, from, back: over && column, stays: ask.stays !== undefined });
  };
  const cancelAim = () => {
    if (aiming?.back) setColumn(true);
    setAiming(null);
    setPointed(null);
  };
  /** Com a caixa desmarcada, a área acontece e some, como as outras. */
  const aimAt = (at: Point) => {
    if (!aiming) return;
    const { stays, ...once } = aiming.ask;
    throwAttack(aiming.stays && stays ? { ...once, stays } : once, aiming.part, null, at);
  };
  const pick = (t: TokenView | null) => {
    if (!aiming) return;
    const helpful = aiming.ask.self === true || aiming.part === "cura";
    if (!aiming.ask.area && !helpful) setTargets((old) => ({ ...old, [aiming.from.id]: t ? { id: t.id, look: t.look } : { id: null } }));
    throwAttack(aiming.ask, aiming.part, t);
  };
  useEffect(() => {
    if (aiming && !view.tokens.some((t) => t.id === aiming.from.id)) setAiming(null);
  }, [aiming, view.tokens]);

  const kept = hovered?.tokenId ? (targetOf(hovered.tokenId)?.id ?? null) : null;
  const aim = useMemo((): Aim | null => {
    const ask = aiming?.ask ?? hovered;
    if (!ask?.tokenId) return null;
    const allowSelf = ask.self === true || aiming?.part === "cura";
    return {
      from: ask.tokenId,
      live: aiming !== null,
      at: aiming ? pointed : kept,
      farHurts,
      ...(allowSelf ? { allowSelf: true } : {}),
      ...(ask.reach !== undefined ? { reach: ask.reach } : {}),
      ...(ask.range ? { range: ask.range } : {}),
      ...(ask.area ? { area: ask.area } : {}),
    };
  }, [aiming, hovered, pointed, kept, farHurts]);

  /** Dano rolado vira bilhete quando o mestre está olhando o mapa como mestre: espiando, ele espera. */
  useEffect(() => {
    const { map } = view;
    if (!gm || !map || !rolled.length) return;
    const ready = rolled.filter((l) => view.tokens.some((t) => t.id === l.fx!.by));
    if (!ready.length) return;
    setRolled(rolled.filter((l) => !ready.includes(l)));
    const fresh = ready.flatMap((l): Note[] => {
      const { by, at, area } = l.fx as Fx;
      const from = view.tokens.find((t) => t.id === by)!;
      const hit = area ? bodiesIn(map, new Set(areaCells({ ...map, doors: closedDoors(map, view.tokens) }, area, from, area)), view.tokens) : view.tokens.filter((t) => t.id === at);
      const left = hit.filter((t) => t.hp !== undefined && t.kind !== "objeto" && !(t.down && t.kind === "monstro")).map((t) => t.id);
      return left.length && l.roll!.total > 0 ? [{ id: l.id, who: l.who, text: l.text, total: l.roll!.total, left, area: area !== undefined, ...(l.save ? { save: l.save } : {}), crit: l.fx!.crit === true }] : [];
    });
    if (fresh.length) setNotes((old) => [...old, ...fresh].slice(-6));
  }, [rolled, gm, view.map, view.tokens]);
  const settle = useCallback((id: string, done: string[]) => setNotes((old) => old.flatMap((n) => (n.id !== id ? [n] : n.left.every((t) => done.includes(t)) ? [] : [{ ...n, left: n.left.filter((t) => !done.includes(t)) }]))), []);
  /** O dano daquele sopro já foi tirado ou dispensado: a resistência que ele pediu sai da mesa junto. */
  const asked = useRef<string | null>(null);
  const trialOf = gm ? view.trial?.of : undefined;
  useEffect(() => {
    if (!trialOf) return;
    if (notes.some((n) => n.id === trialOf)) return void (asked.current = trialOf);
    if (asked.current === trialOf) {
      asked.current = null;
      return void run({ t: "teste.encerrar" });
    }
    // Recarregou a página no meio: o bilhete volta do diário, sem quem já levou.
    const line = log.find((l) => l.id === trialOf);
    const owes = (t: TokenView) => view.trial!.seats.some((s) => s.id === (t.charId ?? t.id)) && !log.some((l) => l.of === trialOf && l.tokenId === t.id && !undone.has(l.id));
    const left = view.tokens.filter((t) => t.hp !== undefined && owes(t)).map((t) => t.id);
    if (line?.roll && left.length) setNotes((old) => [...old, { id: line.id, who: line.who, text: line.text, total: line.roll!.total, left, area: true, ...(line.save ? { save: line.save } : {}), crit: line.fx?.crit === true }]);
  }, [trialOf, notes, run]);
  useEffect(
    () =>
      client.onLog((lines) => {
        board.current?.play(lines);
        const hp = lines.filter((l) => (l.delta && l.tokenId) || l.kind === "descanso");
        if (hp.length) lastHp.current = hp;
        const now = client.snapshot().view;
        if (lines.some((l) => l.note?.to === now?.you.userId)) play("bilhete");
        if (!master && lines.some((l) => l.kind === "descanso" && now?.sheets.some((s) => s.ownerId === now.you.userId && s.data.name === l.who))) play("bilhete");
        const own = master ? undefined : now?.sheets.find((s) => s.ownerId === now.you.userId);
        const got = own && giftsTo(lines, own.data.name).at(-1);
        if (got) setGift(got), play("cola");
        const shown = master ? undefined : lines.findLast((l) => l.paper)?.paper;
        if (shown) {
          play("bilhete");
          // Por cima de uma janela aberta, ou de uma mira, a folha esperaria a pior hora: aí ela vira aviso.
          if (!busy.current && !document.querySelector("dialog[open]")) setLeaf(shown);
        }
        const dice = lines.flatMap((l) => l.roll?.dice ?? []).length;
        if (dice && !document.hidden) {
          play("dados", { dice });
          // O golpe toca o próprio 20; aqui é o resto dos d20.
          const crit = lines.length <= 2 ? lines.find((l) => l.roll?.crit && !l.fx)?.roll?.crit : undefined;
          if (crit) play(crit, { wait: DICE_MS });
        }
        if (!master) return;
        const dealt = lines.filter((l) => l.roll && l.fx?.part === "dano" && (l.fx.at || l.fx.area));
        if (dealt.length) setRolled((old) => [...old, ...dealt].slice(-6));
        // Tirado pelo diário: o bilhete daquela rolagem já cumpriu o papel.
        for (const l of lines) if (l.of && l.tokenId) settle(l.of, [l.tokenId]);
      }),
    [client, master, settle],
  );
  useEffect(
    () =>
      client.onSignal((s) => {
        play("sinal");
        if (board.current && !board.current.signal(s)) setFar({ ...s, id: Date.now() });
      }),
    [client],
  );

  /* ---------- a vez ---------- */

  const moment = momentOf(view);
  useEffect(() => setWorn((now) => renewed(now, view.turn ? view.turn.current : undefined)), [moment]);
  /** A vez em que a pessoa escolheu correr: na seguinte já não vale. */
  const [dashed, setDashed] = useState("");
  const dash = moment !== "" && dashed === moment;
  const hand = handOf(view, gm, selection, online);
  const pace = paceOf(view, gm, selection, dash, online);
  const stroll = useMemo(() => pace && { id: pace.token.id, left: pace.left, walked: pace.walked, speed: pace.speed, go: pace.go }, [pace?.token.id, pace?.left, pace?.walked, pace?.speed, pace?.go]);
  useEffect(() => board.current?.setStroll(stroll), [stroll]);
  // A pergunta do dano era da vez que passou.
  useEffect(() => setFollow(null), [moment]);
  const passTurn = () => {
    board.current?.flush();
    if (view.turn) void run({ t: "iniciativa.proximo", ...(view.turn.current ? { from: view.turn.current } : {}) });
  };
  /** Quem joga não tem como voltar a vez: letra perdida, de quem achava que escrevia em outra janela, não pode passá-la. */
  const sure = useRef({ moment: "", until: 0 });
  const passByKey = () => {
    if (sure.current.moment === moment && Date.now() < sure.current.until) return passTurn();
    sure.current = { moment, until: Date.now() + 4500 };
    say("N de novo passa a vez.");
  };
  /** Setas: a peça da vez, a escolhida ou, para quem joga, a única que ela tem. */
  const step = (right: number, down: number) => {
    const mine = view.tokens.filter((t) => t.mine && !t.down);
    const id = pace?.go ? pace.token.id : gm ? (selection.length === 1 ? selection[0]!.id : null) : !peek && !view.turn && !view.table.locked && mine.length === 1 ? mine[0]!.id : null;
    if (id) board.current?.step(id, right, down);
    else if (!gm && !peek && mine.length) say(view.table.locked ? "O mestre travou o movimento por enquanto." : view.turn ? "Ainda não é a sua vez de andar." : "Escolha a peça que vai andar.");
  };
  /** Para onde o G leva: quem joga procura a própria peça; o mestre, a escolhida ou a da vez. */
  const seek = view.tokens.find((t) => t.id === (gm && selection.length === 1 ? selection[0]!.id : (hand?.id ?? (gm ? view.turn?.current : view.tokens.find((q) => q.mine)?.id))));
  const stepping = useRef(step);
  stepping.current = step;
  const [arrows] = useState(() => new Arrows((...way) => stepping.current(...way)));

  /* ---------- ferramentas ---------- */

  const verb: Verb = library ? "pecas" : verbOf(tool);
  const setPlacing = (p: Placing | null) => {
    setPlacingState(p);
    setTool(p ? { kind: "peca", size: p.what.kind === "monstro" ? monsterOf(p.what.monster).size : 1, ...(p.count ? { count: p.count } : {}) } : TOOL_OF.mover);
  };
  const setVerb = (v: Verb) => {
    setLasso([]);
    setQuick(false);
    setPlacingState(null);
    setLibrary(v === "pecas");
    setTool(v === "pecas" ? TOOL_OF.mover : v === "area" ? zoneTool(zoneDraft) : TOOL_OF[v]);
  };
  const draftZone = (d: ZoneDraft) => {
    setZoneDraft(d);
    setTool(zoneTool(d));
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
      cmd = tool.kind === "terreno" ? { t: "mapa.pintar", mapId: map.id, cells, terrain: tool.terrain, height: tool.height ?? naturalHeight(tool.terrain) } : { t: "mapa.pintar", mapId: map.id, cells, height: tool.height };
      back.push(...before((c) => map.terrain[c]! + map.height[c], (g, c): Command => ({ t: "mapa.pintar", mapId: map.id, cells: g, terrain: map.terrain[c] as "g", height: Number(map.height[c]) })));
    } else if (tool.kind === "nevoa") {
      cmd = { t: "nevoa", mapId: map.id, cells, revealed: tool.mode === "revelar" };
      back.push(...before((c) => map.revealed[c]!, (g, c): Command => ({ t: "nevoa", mapId: map.id, cells: g, revealed: map.revealed[c] === "1" })));
    } else if (tool.kind === "luz") return darken(cells, tool.mode === "escuro");
    else return;
    void run(cmd).then((ok) => ok && setUndo((u) => [...u.slice(-29), back]));
  };
  /** O conta-gotas vale para um clique: depois dele, a ferramenta volta a pintar com o que copiou. */
  const pickUp = (cell: number) => {
    const { map } = view;
    if (!map) return;
    const height = Number(map.height[cell]);
    if (tool.kind === "altura") {
      const { pick: _, ...rest } = tool;
      setTool({ ...rest, height });
    } else if (tool.kind === "terreno") {
      const { pick: _, height: __, ...rest } = tool;
      const terrain = map.terrain[cell] as Terrain;
      setTool({ ...rest, terrain, ...(height !== naturalHeight(terrain) ? { height } : {}) });
    }
  };
  const darken = (cells: number[], dark: boolean) => {
    const { map } = view;
    const back = cells.filter((c) => (map?.dark?.[c] === "1") !== dark);
    if (map && back.length) void run({ t: "luz", mapId: map.id, cells: back, dark }).then((ok) => ok && setUndo((u) => [...u.slice(-29), [{ t: "luz", mapId: map.id, cells: back, dark: !dark }]]));
  };
  const undoLast = () => {
    const last = undo.at(-1);
    if (!last) return;
    setUndo(undo.slice(0, -1));
    // Recobriu a sala: a pergunta sobre quem estava escondido nela não vale mais.
    setOffer([]);
    void (async () => {
      for (const cmd of last) if (!(await run(cmd, true))) break;
    })();
  };

  const showRoom = (room: Room) => {
    const { map } = view;
    if (room.aloud && !wasRead(log, room.aloud)) setEntered(room.id);
    if (map) void run({ t: "nevoa", mapId: map.id, cells: room.cells, revealed: true }).then((ok) => ok && setUndo((u) => [...u.slice(-29), [{ t: "nevoa", mapId: map.id, cells: room.cells.filter((c) => map.revealed[c] !== "1"), revealed: false }]]));
  };
  const toggleRoom = (roomId: string) => {
    const { map } = view;
    const room = map?.rooms.find((r) => r.id === roomId);
    if (!map || !room) return;
    const open = roomRevealed(map, room);
    const cells = open ? cellsToCover(map, room) : room.cells;
    if (!cells.length) return say("Esta sala divide todos os quadrados com outra que está aberta.");
    const back = cells.filter((c) => (map.revealed[c] === "1") === open);
    setEntered(!open && room.aloud && !wasRead(log, room.aloud) ? room.id : null);
    void run({ t: "nevoa", mapId: map.id, cells, revealed: !open }).then((ok) => ok && setUndo((u) => [...u.slice(-29), [{ t: "nevoa", mapId: map.id, cells: back, revealed: open }]]));
  };
  /** O nome, a cor e o prazo vêm do painel; daqui, só o lugar. */
  const putZone = (x: number, y: number, from?: { x: number; y: number; size: number }) => {
    const { map } = view;
    if (!map) return;
    const before = new Set(view.zones.map((z) => z.id));
    const { area, rounds, hidden } = zoneDraft;
    void run({ t: "area.por", mapId: map.id, name: zoneNamed(zoneDraft), kind: lookOf(zoneDraft), area: { ...area, x, y }, ...(from ? { from } : {}), ...(rounds ? { rounds } : {}), ...(hidden ? { hidden } : {}) }).then((ok) => {
      const fresh = ok && client.snapshot().view?.zones.find((z) => !before.has(z.id));
      if (fresh) setUndo((u) => [...u.slice(-29), [{ t: "area.tirar", zoneIds: [fresh.id] }]]);
    });
  };
  const moveZone = (id: string, x: number, y: number) => {
    const old = view.zones.find((z) => z.id === id);
    if (!old) return;
    const at = isCentered(old) ? old : (old.from ?? old);
    void run({ t: "area.mover", zoneId: id, x, y }).then((ok) => (ok ? setUndo((u) => [...u.slice(-29), [{ t: "area.mover", zoneId: id, x: at.x, y: at.y }]]) : board.current?.releaseZone(id)));
  };
  const setDoor = (t: TokenView, open: boolean) => void run({ t: "porta", tokenId: t.id, open }).then((ok) => ok && setDoorId(open ? t.id : null));

  const events: BoardEvents = {
    signal: (x, y) => {
      setPointing(false);
      client.signal(x, y);
      const { map } = view;
      if (!gm || !map) return;
      if (!view.maps.some((m) => m.active && m.id === map.id)) say("Só você viu: a mesa está em outro mapa.");
      else if (map.revealed[y * map.w + x] !== "1") say("Só você viu: esse lugar ainda está coberto.");
    },
    cue: (cue, o) => !document.hidden && play(cue, o),
    select: (next) => {
      select(next);
      setZoneId(null);
      const one = next.length === 1 ? view.tokens.find((t) => t.id === next[0]) : undefined;
      if (!gm && one?.mine) setTab("um");
    },
    move: (tokenId, x, y, via) => void run({ t: "peca.mover", tokenId, x, y, ...(via ? { via } : {}) }).then((ok) => !ok && board.current?.release(tokenId)),
    stroke,
    pick: pickUp,
    place: (x, y) => {
      if (!placing || !view.map) return;
      const before = new Set(view.tokens.map((t) => t.id));
      void run({ t: "peca.por", mapId: view.map.id, x, y, what: placing.what, ...(placing.count ? { count: placing.count } : {}) }).then((ok) => {
        const fresh = ok ? (client.snapshot().view?.tokens ?? []).flatMap((t) => (before.has(t.id) ? [] : [t.id])) : [];
        if (fresh.length) setUndo((u) => [...u.slice(-29), [{ t: "peca.tirar", tokenIds: fresh }]]);
      });
      if (placing.what.kind === "personagem") setPlacing(null);
    },
    room: (id) => {
      const cells = view.map?.rooms.find((r) => r.id === id)?.cells ?? [];
      if (tool.kind === "luz") darken(cells, !cells.every((c) => view.map?.dark?.[c] === "1"));
      else toggleRoom(id);
    },
    aim: (id) => {
      const t = view.tokens.find((q) => q.id === id);
      if (t) pick(t);
    },
    aimArea: (x, y) => aimAt({ x, y }),
    zone: (id) => {
      setIds([]);
      setZoneId(id);
    },
    zoneMove: moveZone,
    zonePlace: putZone,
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
      const foe = targetOf(id!);
      const beside = foe && b.rectOf(foe.id);
      // A tira do mestre fica à esquerda, e o balão não pode tampar a ferramenta.
      const from = (area.querySelector("[data-tools]")?.getBoundingClientRect().right ?? box.left - 2) + 6;
      const to = box.right - 6;
      // Nem o varal, em cima, nem o bilhete da vez, embaixo.
      const free = area.querySelector("[data-area]")?.getBoundingClientRect() ?? box;
      const [top, bottom] = [free.top + 4, free.bottom - lift - 4];
      /** Sem altura sobrando, encosta na barra dos papéis do varal: o bilhete e a peça valem mais. */
      const roof = free.top - 60;
      const [fitsLeft, fitsRight] = [r.x - w - 14 > from, r.x + r.w + 14 + w < to];
      let [x, y] = [0, 0];
      if (fitsLeft || fitsRight) {
        // Do outro lado de quem está sendo atacado, se couber.
        x = fitsRight && !(beside && beside.x > r.x && fitsLeft) ? r.x + r.w + 14 : r.x - w - 14;
        y = bottom - h > top ? Math.max(top, Math.min(bottom - h, r.y + r.h / 2 - h / 2)) : Math.max(roof, bottom - h);
      } else {
        // No celular não cabe de lado sem tampar a própria peça: vai por cima dela, ou por baixo.
        x = Math.min(to - w, r.x + r.w / 2 - w / 2);
        const [above, below] = [r.y - h - 12, r.y + r.h + 12];
        y = above < top && below + h < bottom ? below : Math.max(roof, above);
      }
      el.style.transform = `translate(${Math.max(from, x)}px, ${y}px)`;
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
      pick: (a) => h.current.pick(a),
      place: (...a) => h.current.place(...a),
      room: (a) => h.current.room(a),
      frame: () => h.current.frame(),
      signal: (...a) => h.current.signal(...a),
      cue: (...a) => h.current.cue(...a),
      aim: (a) => h.current.aim(a),
      aimArea: (...a) => h.current.aimArea(...a),
      zone: (a) => h.current.zone(a),
      zoneMove: (...a) => h.current.zoneMove(...a),
      zonePlace: (...a) => h.current.zonePlace(...a),
    });
    board.current = b;
    return () => {
      board.current = null;
      b.destroy();
    };
  }, []);

  const w = wide >= 1360 ? 400 : 360;
  useLayoutEffect(() => {
    const on = () => (setWide(window.innerWidth), setTall(window.innerHeight));
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  const right = column && !over ? w + 28 : 0;
  /** O que sobra para a mesa, tirando o caderno. */
  const span = wide - right;
  /** Celular deitado: sobra largura e falta altura. */
  const low = tall < 520;
  const slim = span < 640 || low;
  /** Sem largura para tudo numa linha, o varal desce para uma só dele. */
  const stacked = span < 860 && !(low && span >= 600);
  const left = gm ? (low ? 104 : slim ? 58 : 96) : 16;
  // Fixos por formato de tela: aviso que entra e sai não pode sacudir o mapa.
  const top = (banner ? 40 : 0) + (stacked ? 194 : low ? (view.turn ? 112 : 76) : 128);
  const bottom = low ? 84 : slim ? 128 : 104;
  useLayoutEffect(() => {
    board.current?.setInset({ left, right: right + (slim ? 48 : 58), top, bottom });
  }, [left, right, top, bottom, slim]);

  const shownMap = useRef<View["map"]>(null);
  useLayoutEffect(() => {
    board.current?.setFrame(gm ? "folha" : "visto");
    board.current?.setShade(view.shade);
    board.current?.setScene(view.map, view.tokens, gm, live);
    const old = shownMap.current;
    shownMap.current = view.map;
    if (!gm || !view.map || old?.id !== view.map.id || old.revealed === view.map.revealed) return;
    // Área nova à vista com gente escondida nela: pergunta, nunca mostra sozinho.
    const fresh = view.tokens.filter((t) => t.hidden && t.kind !== "objeto" && covers(view.map!, t, view.map!.revealed) && !covers(view.map!, t, old.revealed));
    if (fresh.length) setOffer(fresh.map((t) => t.id));
  }, [view.map, view.tokens, view.shade, gm]);
  useEffect(() => board.current?.setZones(view.zones, zone?.id ?? null), [view.zones, zone?.id]);
  useEffect(() => board.current?.setTool(tool), [tool]);
  useEffect(() => board.current?.setAim(aim), [aim]);
  useEffect(() => board.current?.setPointing(pointing), [pointing]);
  // Apontar um lugar ou mirar um golpe larga a régua: o clique só pode querer dizer uma coisa.
  useEffect(() => {
    if (pointing || aiming) setMeasuring(false);
  }, [pointing, aiming]);
  useEffect(() => board.current?.setMeasuring(measuring), [measuring]);
  useEffect(() => board.current?.setCalm(calm), [calm]);
  useEffect(() => board.current?.setMarks(lasso), [lasso]);
  useEffect(() => board.current?.setSelection(ids), [ids]);
  useEffect(() => board.current?.setTurn(view.turn?.current ?? null), [view.turn?.current]);
  useEffect(() => board.current?.setSpeeds(Object.fromEntries(view.tokens.flatMap((t) => {
    const speed = speedOf(view, t);
    return speed === undefined ? [] : [[t.id, speed]];
  }))), [view.tokens, view.sheets]);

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
    setDoorId(null);
    look(peek, id);
  };

  /** Perto do grupo, cada um num quadrado aberto e livre. */
  const place = async (list: SheetView[]) => {
    const { map, tokens } = view;
    if (!map) return;
    const party = tokens.filter((t) => t.kind === "personagem");
    const [cx, cy] = party.length ? [party[0]!.x, party[0]!.y] : [map.w / 2, map.h / 2];
    const busy = new Set(tokens.map((t) => t.y * map.w + t.x));
    const spots = [...map.terrain].flatMap((t, c) => (t === "." || isWall(t) || isHazard(t) || busy.has(c) ? [] : [c]));
    const near = (c: number) => Math.hypot((c % map.w) - cx, Math.floor(c / map.w) - cy) + (map.revealed[c] === "1" ? 0 : 1000);
    const best = spots.sort((a, b) => near(a) - near(b)).slice(0, list.length);
    if (best.length < list.length) return say("Não achei um quadrado livre. Use a ferramenta Peças.");
    for (const [i, s] of list.entries()) if (!(await run({ t: "peca.por", mapId: map.id, x: best[i]! % map.w, y: Math.floor(best[i]! / map.w), what: { kind: "personagem", charId: s.id } }))) return;
  };

  /* ---------- teclado ---------- */

  /** O último clique foi no caderno: ali a seta rola a página, como em qualquer texto. */
  const inBook = useRef(false);
  const keys = useRef<(e: KeyboardEvent) => void>(() => undefined);
  keys.current = (e) => {
    const at = e.target as HTMLElement | null;
    const typing = at?.closest?.("input,textarea,select,[contenteditable]");
    if (document.querySelector("dialog[open]")) return;
    if (e.key.toLowerCase() !== "n") sure.current.until = 0;
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") return e.preventDefault(), setFinding(true);
    if (e.key === "Escape") {
      if (typing) return at!.blur();
      if (pointing) return setPointing(false);
      if (measuring) return setMeasuring(false);
      if (aiming) return cancelAim();
      if (placing) return setPlacing(null);
      if (zone) return setZoneId(null);
      if ("pick" in tool && tool.pick) return setTool(unpicked(tool));
      if (verb !== "mover") return setVerb("mover");
      return setIds([]);
    }
    if (typing) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !peek) return e.preventDefault(), undoLast();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!inBook.current && !at?.closest?.("aside") && !aiming && !placing && !pointing && arrows.press(e.key, e.repeat)) return e.preventDefault();
    const k = e.key.toLowerCase();
    if (k === "v" && master && !e.repeat) return setPeek(true);
    if (e.repeat && k !== "+" && k !== "-") return;
    if (k === "x") board.current?.measureHere(true);
    else if (k === "q") board.current?.rotate(-1);
    else if (k === "e") board.current?.rotate(1);
    else if (k === "f") board.current?.whole();
    else if (k === "g" && seek) board.current?.focus(seek.id);
    else if (k === "c") setFlat(!flat);
    else if (k === "+" || k === "=") board.current?.zoomBy(1.2);
    else if (k === "-") board.current?.zoomBy(1 / 1.2);
    else if (k === "o") (board.current?.signalHover() || setPointing(true));
    else if (k === "?") help();
    else if (k === "/") (e.preventDefault(), setFinding(true));
    else if (k === "j") (setColumn(true), setTab("diario"));
    else if (k === "d") (e.preventDefault(), document.getElementById("formula")?.focus());
    else if (k === "n" && hand && !gm) passByKey();
    else if ((k === "delete" || k === "backspace") && zone) void run({ t: "area.tirar", zoneIds: [zone.id] });
    else if (gm) {
      const v = VERBS.find((q) => q.key.toLowerCase() === k);
      if (v) setVerb(v.id);
      else if (k === "b" && draws(tool)) setTool(shaped(tool, nextShape(tool.shape)));
      else if (k === "i" && (tool.kind === "terreno" || tool.kind === "altura")) setTool({ ...tool, pick: true });
      else if (k === "n" && view.turn) e.shiftKey ? void run({ t: "iniciativa.anterior" }) : passTurn();
      else if (/^[0-9]$/.test(k) || k === "−") (e.preventDefault(), document.getElementById("pv-rapido")?.focus());
      else if ((k === "delete" || k === "backspace") && ids.length) void run({ t: "peca.tirar", tokenIds: ids }).then((ok) => ok && setIds([]));
    }
  };
  const release = useRef<() => void>(() => undefined);
  release.current = () => setPeek(false);
  useEffect(() => {
    const down = (e: KeyboardEvent) => keys.current(e);
    const up = (e: KeyboardEvent) => {
      arrows.lift(e.key);
      if (e.key.toLowerCase() === "v") release.current();
      if (e.key.toLowerCase() === "x") board.current?.measureHere(false);
    };
    const blur = () => (arrows.clear(), release.current(), board.current?.measureHere(false));
    const press = (e: PointerEvent) => void (inBook.current = (e.target as HTMLElement | null)?.closest?.("aside") != null);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    window.addEventListener("pointerdown", press, true);
    return () => {
      arrows.clear();
      window.removeEventListener("pointerdown", press, true);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);

  const askTrial = (sheetIds?: string[]) => setAsking({ preset: sheetIds ?? null });
  const askRest = setAskingRest;
  const bell = useTrialBell();
  const called = !master && view.trial !== null;
  useEffect(() => bell(view.trial, called), [view.trial?.id, called]);
  // Encerrou agora, nesta aba: o resumo abre pronto para revisar.
  const hadRecap = useRef(view.recap !== null);
  useEffect(() => {
    if (gm && live && view.recap && !hadRecap.current) setRecapping(true);
    if (gm) hadRecap.current = view.recap !== null;
  }, [gm, live, view.recap]);

  const ctx: TableCtx = { client, view, log, online, gm, selection, select, tool, setTool, run, say, advantage: luckOf(own).advantage ?? "normal", setAdvantage, luckOf, inspiring, setInspiring, used: worn, markUsed: (tokenId, part) => setWorn((now) => toggled(now, tokenId, part)), roll, attack, preview, targetOf, dropTarget, farHurts, setFarHurts, undone, undoHp, setDoor, toggleRoom, writeTo, toSpells, letterTo, setLetterTo, stickers, askTrial, askRest, runAll, help, passTurn, read: setPage, openPaper, staged: gm && staged };
  const reader = view.papers.find((p) => p.id === leaf);
  const { unseen, seen } = useUnseen(view);
  // Aberta pelo aviso, pelo diário ou sozinha: tanto faz, já leu.
  const unread = reader !== undefined && unseen.some((p) => p.id === reader.id);
  useEffect(() => {
    if (unread) seen();
  }, [unread]);
  const toRead = view.map?.rooms.find((r) => r.id === entered && r.aloud && !wasRead(log, r.aloud));
  const offered = offer.flatMap((id) => view.tokens.find((t) => t.id === id && t.hidden) ?? []);
  const showOffered = async (fight: boolean) => {
    setOffer([]);
    for (const t of offered) await run({ t: "peca.editar", tokenId: t.id, hidden: false });
    const { order } = view.turn ?? { order: [] };
    const late = offered.filter((t) => !order.some((e) => e.tokenId === t.id));
    if (fight && late.length) await run({ t: "iniciativa.entrar", tokenIds: late.map((t) => t.id) });
    const { view: now } = client.snapshot();
    const dark = now ? inDark(now).filter((t) => offered.some((o) => o.id === t.id)) : [];
    if (dark.length) say(`${dark.length === 1 ? `${dark[0]!.name} está` : "Estão"} no breu: o grupo só vê com luz por perto.`);
  };
  // Para quem joga, a vida já está na ficha aberta ao lado: o bilhete só repetiria.
  // Com dano por tirar, quem fala de vida é o bilhete, e os dois não cabem no mesmo canto.
  const target = aiming || quiet || (gm && notes.length > 0) ? undefined : selection.find((t) => t.kind !== "objeto" && t.hp !== undefined && (gm || (t.mine && (!column || tab !== "um"))));
  const doorway = gm && !aiming && selection.length === 1 && selection[0]!.kind === "objeto" && (isDoor(selection[0]!.look) || isStair(selection[0]!.look) || isLamp(selection[0]!.look)) ? selection[0] : undefined;
  const opened = view.tokens.find((t) => t.id === door && t.open);
  // Desfeito pelo diário, pelo Ctrl+Z ou por outra pessoa: o papel sai junto.
  const recent = harm.filter((l) => view.undo.includes(l.id));
  /** Recado curto. Vem embaixo dos avisos e não tampa o varal nem empurra botão; com o caderno aberto no celular, por cima dele. */
  const word = toast && (
    <Paper key={toast.id} role="alert" seed={toast.id} className="animate-drop-in px-5 py-2.5 font-semibold text-pen">
      {toast.text}
    </Paper>
  );
  const undoSlip = recent.length > 0 && !aiming && <HpUndo key={recent[0]!.id} lines={recent} onDone={() => setHarm([])} />;
  const goneSlip = gone && !aiming && view.gone.some((g) => g.id === gone.id) && <GoneUndo key={gone.id} what={gone.what} onUndo={() => giveBack(gone.id)} onDone={() => setGone(null)} />;
  const hidden = over && column;
  const make = (bring = false) => setMaker({ bring });
  const restCalls = !aiming && <RestCalls onSheet={() => (setColumn(true), setTab("um"))} />;
  useLayoutEffect(() => {
    if (balloon.current) balloon.current.dataset.token = (target ?? doorway ?? zone)?.id ?? "";
    board.current?.redraw();
  });
  const myTurn = !master && hand !== null;
  const mail = useMail(view, log);
  useCall(callOf(view, mail.unread[0]), view.table.name);
  useAwake(view.session !== null && view.session.endedAt === null);
  // Em tela de celular o mapa inteiro deixa a peça do tamanho de uma formiga: na vez dela, a câmera chega perto.
  const visited = slim && hand ? hand.id : null;
  useEffect(() => board.current?.visit(visited), [visited]);
  const [lift, setLift] = useState(0);
  const handBox = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = handBox.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setLift(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const noMap = !view.map;
  const openSheet = (sheetId: string) => {
    const s = view.sheets.find((q) => q.id === sheetId);
    if (!s) return;
    const mine = !gm && s.ownerId === view.you.userId;
    setColumn(true);
    // O mestre com a peça no mapa já a vê selecionada na primeira divisória.
    if (mine || (gm && view.tokens.some((t) => t.charId === sheetId))) return setTab("um");
    setReading(sheetId);
    setTab("dois");
  };

  const openPack = () => {
    setColumn(true);
    setTab("um");
    setTimeout(() => document.querySelector('#fichario [data-part="Mochila"]')?.scrollIntoView({ block: "start" }), 60);
  };

  /* ---------- achar ---------- */

  const starter = startOf(view, run);
  const deeds: Record<Deed, () => void> = {
    iniciativa: starter.start,
    passar: passTurn,
    voltar: () => void run({ t: "iniciativa.anterior" }),
    curto: () => askRest("curto"),
    longo: () => askRest("longo"),
    teste: () => askTrial(),
    travar: () => void run({ t: "mesa.editar", locked: !view.table.locked }),
    apontar: () => setPointing(true),
    diario: () => (setColumn(true), setTab("diario")),
    bilhete: () => writeTo(view.table.members.find((m) => m.role === "mestre")?.userId ?? ""),
    guia: help,
    camera: () => setFlat(!flat),
    enquadrar: () => board.current?.whole(),
    medir: () => setMeasuring(true),
    tesouro: () => setPacking(true),
    guardar: () => setPacking(true),
    folha: () => setWriting("nova"),
  };
  const act = (a: Act) => {
    if (a.do === "ler") return setPage(a.page);
    setPage(null);
    setFinding(false);
    // O que acontece no mapa precisa do mapa à vista.
    if (over && a.do !== "ficha" && a.do !== "pedir" && a.do !== "condicao") setColumn(false);
    if (a.do === "por") {
      setLasso([]);
      setLibrary(false);
      setPlacing({ what: a.what, name: a.name });
      return setQuick(true);
    }
    if (a.do === "peca") {
      if (gm) select([a.tokenId]);
      return board.current?.focus(a.tokenId);
    }
    if (a.do === "sala") {
      const cells = view.map?.rooms.find((r) => r.id === a.roomId)?.cells ?? [];
      const w = view.map?.w ?? 1;
      const mid = (list: number[]) => Math.round(list.reduce((s, n) => s + n, 0) / Math.max(1, list.length));
      board.current?.lookAt(mid(cells.map((c) => c % w)), mid(cells.map((c) => Math.floor(c / w))));
      return toggleRoom(a.roomId);
    }
    if (a.do === "ficha") return openSheet(a.sheetId);
    if (a.do === "mapa") return lookAt(view.maps.some((m) => m.active && m.id === a.mapId) ? null : a.mapId);
    if (a.do === "pedir") {
      const heroes = selection.flatMap((t) => t.charId ?? []);
      return setAsking({ preset: heroes.length ? heroes : null, first: a.what });
    }
    if (a.do === "rolar") return roll(a);
    if (a.do === "atacar") return attack(a.row, a.row.hit === undefined ? "dano" : "golpe");
    if (a.do === "condicao") return void toggleCondition(run, selection, a.condition);
    if (a.do === "ferramenta") return setVerb(a.verb);
    if (a.do === "folha") return setLeaf(a.paperId);
    if (a.do === "narrar") return void run({ t: "narrar", text: a.text });
    if (a.do === "item") return void run({ t: "item.usar", sheetId: a.sheetId, itemId: a.itemId });
    deeds[a.what]();
  };
  // Deitado, o varal só sai da gaveta no combate: fora dele, quem precisa de lugar é o mapa.
  const varal = low && !view.turn ? <div className="flex-1" /> : <Varal onSheet={openSheet} slim={slim} alone={stacked} onInvite={invite ? () => setInviting(true) : undefined} onMake={make} />;
  const used = new Set(view.sheets.map((s) => s.data.color));

  return (
    <Ctx.Provider value={ctx}>
      <main className="relative h-full overflow-hidden bg-desk">
        <canvas ref={canvas} className="absolute inset-0 h-full w-full touch-none" role="img" aria-label={view.map ? "Mapa da mesa. Arraste para mover a vista; as peças também estão no varal e no caderno." : "Tapete vazio"} />
        <Sky board={() => board.current} />

        <div aria-hidden className="lamp pointer-events-none absolute inset-0" />

        <div ref={areaRef} className={`pointer-events-none absolute inset-y-0 left-0 flex flex-col gap-2 ${slim ? "p-2" : "p-3"}`} style={{ right }}>
          {banner}
          <div className={`relative z-20 flex items-start gap-4 ${stacked || low ? "" : "min-h-[134px]"}`}>
            <TopBar onLeave={onLeave} onInvite={invite ? () => setInviting(true) : undefined} kick={kick} lookAt={lookAt} onRecap={gm && view.recap ? () => setRecapping(true) : undefined} onFind={slim && master ? () => setFinding(true) : undefined} onStage={onStage} />
            {!stacked && varal}
            <div className={`pointer-events-none flex shrink-0 flex-col items-end gap-1.5 pt-1 ${stacked ? "ml-auto" : ""}`}>
              <div className="pointer-events-auto flex items-start gap-1.5">
                <TableActions onFind={slim && master ? undefined : () => setFinding(true)} peek={peek} setPeek={master ? setPeek : undefined} pointing={pointing} setPointing={setPointing} slim={slim} roomy={span >= 1240} />
                {!column && !slim && (
                  <Btn small onClick={() => setColumn(true)} title="Abrir o caderno">
                    <BookOpen size={17} strokeWidth={2.5} /> {gm ? "Caderno" : "Ficha"}
                  </Btn>
                )}
              </div>
              {/* Na mesma linha do varal, estes botões tomavam o lugar de duas pessoas da ordem. */}
              {!stacked && (
                <div className="pointer-events-auto flex items-start gap-1.5">
                  <CombatButtons row />
                </div>
              )}
            </div>
          </div>
          {stacked && <div className="flex shrink-0">{varal}</div>}
          <div data-area className="relative flex min-h-0 flex-1 items-start gap-3" style={{ "--hand": `${lift}px` } as CSSProperties}>
            {gm && !noMap && <Tools verb={verb} setVerb={setVerb} slim={slim} low={low} />}
            {gm && !noMap && verb !== "mover" && !(quick && placing) && (
              <div className="relative z-20 flex h-full min-h-0 items-start">
                {verb === "area" ? (
                  <ZonePanel draft={zoneDraft} setDraft={draftZone} onPick={(id) => events.zone(id)} onClose={() => setVerb("mover")} onUndo={undo.length ? undoLast : undefined} />
                ) : (
                  <ToolPanel verb={verb} setVerb={setVerb} placing={placing} setPlacing={setPlacing} lasso={lasso} clearLasso={() => setLasso([])} onUndo={undo.length ? undoLast : undefined} darken={darken} />
                )}
              </div>
            )}
            <div className="relative z-10 flex max-h-[calc(100%-var(--hand)-6px)] min-w-0 flex-1 flex-col items-center gap-2">
              <LooseStickers hung={low && !view.turn ? new Set() : hungPlayers(view)} />
              {pointing && (
                <p role="status" className="bg-marker px-3 py-1 font-hand font-semibold text-pen">
                  {byFinger() ? "Toque" : "Clique"} no lugar que você quer mostrar.
                </p>
              )}
              {measuring && (
                <p role="status" className="pointer-events-auto bg-marker px-3 py-1 font-hand font-semibold text-pen">
                  Arraste de um ponto ao outro.{" "}
                  <button type="button" className="underline underline-offset-2" onClick={() => setMeasuring(false)}>
                    Pronto
                  </button>
                </p>
              )}
              {quick && placing && (
                <p role="status" className="pointer-events-auto flex flex-wrap items-center justify-center gap-x-3 bg-marker px-3 py-1 font-hand font-semibold text-pen">
                  {byFinger() ? "Toque" : "Clique"} onde pôr {placing.name}
                  {slim ? "." : ", quantas vezes quiser."}
                  <button type="button" className="underline underline-offset-2" onClick={() => setPlacing(null)}>
                    Pronto
                  </button>
                </p>
              )}
              {dropped && (
                <p role="status" className="bg-marker px-3 py-1 font-hand font-semibold text-pen">
                  A conexão caiu. Voltando para a mesa…
                </p>
              )}
              <OnStage />
              {peek && (
                <p role="status" className="pointer-events-auto bg-marker px-3 py-1 font-hand font-semibold text-pen">
                  É isto que os jogadores veem.{" "}
                  <button type="button" className="underline underline-offset-2" onClick={() => setPeek(false)}>
                    Voltar
                  </button>
                </p>
              )}
              <Pile share={slim ? 0.5 : 0.72} lift={lift}>
                {!aiming && !peek && !hand && <DeathCall />}
                {!aiming && !hidden && <TrialCall />}
                {!aiming && !hidden && <FocusCalls />}
                {!aiming && !hidden && <ZoneCalls />}
                {!hidden && restCalls}
                {gm && !aiming && <TrialNote inside={new Set(notes.slice(-3).map((n) => n.id))} />}
                {gm && !aiming && <DamageNotes notes={notes} settle={(id, done) => (hush(), settle(id, done))} />}
                {!hidden && <InspirationCall />}
                {!hidden && gift && <GiftCall key={gift.id} line={gift} onOpen={() => (setGift(null), openPack())} onDone={() => setGift(null)} />}
                {!hidden && undoSlip}
                {!hidden && goneSlip}
                {far && <FarSignal key={far.id} signal={far} go={() => board.current?.lookAt(far.x, far.y)} onDone={() => setFar(null)} />}
                {!hidden && !aiming && !reader && <PaperCall unseen={unseen} onOpen={setLeaf} onDone={seen} />}
                {gm && toRead && <RoomCall key={toRead.id} room={toRead} onDone={() => setEntered(null)} />}
                {gm && opened && <DoorOffer key={opened.id} door={opened} show={showRoom} onDone={() => setDoorId(null)} />}
                {!aiming && <StairOffer show={showRoom} />}
                {gm && offered.length > 0 && (
                  <Paper data-keep seed={57} className="animate-drop-in pointer-events-auto flex flex-wrap items-center gap-3 px-4 py-2.5" role="status">
                    <span>
                      {offered.length === 1 ? "Tem alguém escondido aqui: " : `Tem ${offered.length} escondidos aqui: `}
                      <strong>{offered.map((t) => t.name).join(", ")}</strong>
                    </span>
                    {view.turn && (
                      <Btn small look="main" onClick={() => void showOffered(true)} title="Rola a iniciativa e entra na ordem. A rodada não muda.">
                        Mostrar e pôr no combate
                      </Btn>
                    )}
                    <Btn small look={view.turn ? "plain" : "main"} onClick={() => void showOffered(false)}>
                      {view.turn ? "Só mostrar" : offered.length === 1 ? "Mostrar" : `Mostrar os ${offered.length}`}
                    </Btn>
                    <button type="button" className="link text-sm" onClick={() => setOffer([])}>
                      Deixar escondido
                    </button>
                  </Paper>
                )}
                {!aiming && <LeftOut />}
                <FirstSheet off={column} onMake={make} />
                <FirstSpells onPick={setPicking} />
                <Arrivals off={hidden || peek || aiming !== null} place={(list) => void place(list)} />
                <HandsUp />
                {!aiming && <LastTime />}
                <Letters mail={mail} />
              </Pile>
              {!hidden && word}
            </div>
            {noMap && (
              <Paper seed={29} className="pointer-events-auto m-auto max-w-sm p-6">
                <h2 className="text-3xl text-pen">{gm ? "A mesa está vazia" : "Nenhum mapa na mesa"}</h2>
                <p className="mt-2">{gm ? "Crie o primeiro mapa em “Criar um mapa”, na etiqueta do alto." : "Quando o mestre abrir um, ele aparece aqui."}</p>
              </Paper>
            )}
            <div className="pointer-events-none absolute top-0 right-0">
              <Clocks slim={slim} />
            </div>
            {/* Deitado falta altura: a câmera desce para o lado da tampa dos dados. */}
            <div className={`absolute right-0 ${low ? "-bottom-[64px]" : slim && lift ? "bottom-[calc(var(--hand)-1px)]" : "bottom-1"}`}>
              <Camera board={() => board.current} flat={flat} setFlat={setFlat} measuring={measuring} setMeasuring={(on) => (setPointing(false), cancelAim(), setMeasuring(on))} slim={slim} seek={seek} />
            </div>
            <DiceFall low={low} />
            <div ref={handBox} className={`pointer-events-none absolute inset-x-0 z-20 flex flex-col items-center ${slim ? "bottom-[-9px]" : "bottom-[-11px] px-12"} ${low ? (gm && !noMap ? "pr-[52px] pl-[98px]" : "px-[52px]") : ""}`}>
              {aiming ? (
                <AimBanner key={`${aiming.from.id}${aiming.ask.name}${aiming.part}`} aiming={aiming} slim={slim} low={low} onPick={pick} onArea={aimAt} onStays={(stays) => setAiming({ ...aiming, stays })} onPoint={setPointed} onCancel={cancelAim} />
              ) : hand ? (
                <TurnCard key={moment} token={hand} dash={dash} setDash={(on) => setDashed(on ? moment : "")} follow={follow} dropFollow={() => setFollow(null)} slim={slim} low={low} />
              ) : follow ? (
                <FollowUp follow={follow} slim={slim} onDone={() => setFollow(null)} />
              ) : (
                <NextUp onPlan={(id) => (select([id]), slim && board.current?.focus(id))} />
              )}
            </div>
          </div>

          <DiceTray busy={aiming !== null || hand !== null || follow !== null || (gm && !noMap && verb !== "mover" && !(quick && placing))} span={span} slim={slim} low={low} onLog={() => (setColumn(true), setTab("diario"))} onSheet={() => (setColumn(true), setTab("um"))} sheetName={gm ? "Caderno" : "Ficha"} pointing={pointing} setPointing={setPointing} />
        </div>

        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {target ? <Balloon ref={balloon} /> : doorway ? <PropBalloon ref={balloon} prop={doorway} /> : zone && !aiming && <ZoneBalloon key={zone.id} ref={balloon} zone={zone} />}
        </div>

        {over && column && <div aria-hidden className="absolute inset-0 z-[29] bg-desk-dark/80" onClick={() => setColumn(false)} />}
        {column && (
          <aside className={`absolute z-30 ${over ? "inset-x-2 top-3 bottom-3" : "top-3 right-3 bottom-3"}`} style={over ? {} : { width: w }} aria-label="Caderno">
            <Column tab={tab} setTab={setTab} open={reading} setOpen={setReading} onMake={make} onEdit={(sheet) => setMaker({ sheet })} place={(s) => void place([s])} onClose={() => setColumn(false)} />
          </aside>
        )}

        {hidden && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 z-40 flex flex-col items-center gap-2 px-4">
            <TrialCall />
            <FocusCalls />
            <ZoneCalls />
            {restCalls}
            {undoSlip}
            {goneSlip}
          </div>
        )}
        <AskTrial key={asking ? "a" : "b"} open={asking !== null} preset={asking?.preset ?? null} first={asking?.first} onClose={() => setAsking(null)} />
        <Find open={finding} onClose={() => setFinding(false)} ready={starter.ready} playing={gm ? view.turn !== null : hand !== null} flat={flat} act={act} />
        {page && (gm || page.of !== "monstro") && <Reader key={JSON.stringify(page)} page={page} turn={setPage} act={act} onClose={() => setPage(null)} />}
        <AskRest rest={askingRest} onClose={() => setAskingRest(null)} />
        {packing && (gm ? <ItemPicker to={selection.flatMap((t) => t.charId ?? [])} onClose={() => setPacking(false)} /> : ownFull && <ItemPicker own={ownFull} onClose={() => setPacking(false)} />)}
        {reader && !writing && <PaperReader key={reader.id} paper={reader} onEdit={() => setWriting(reader.id)} onClose={() => setLeaf(null)} />}
        {writing && gm && <PaperEditor key={writing} paper={view.papers.find((p) => p.id === writing)} onClose={() => setWriting(null)} onSaved={() => setWriting(null)} />}
        <RecapEditor open={recapping} onClose={() => setRecapping(false)} />
        <YourTurn on={myTurn} />

        {hidden && word && <div className="pointer-events-none absolute inset-x-0 top-24 z-40 flex justify-center px-4">{word}</div>}
        {scribe && <SpellPicker sheet={scribe} onClose={() => setPicking(null)} />}
        <SheetMaker key={maker?.sheet?.id ?? (maker ? "nova" : "nada")} open={maker !== null} onClose={() => setMaker(null)} sheet={maker?.sheet} bring={maker?.bring} startColor={PENCILS.find((p) => !used.has(p)) ?? PENCILS[5]} />
        <GuideNote open={guide} onClose={() => setGuide(false)} start={master ? "mestre" : "jogador"} />
        {inviting && invite?.(() => setInviting(false))}
      </main>
    </Ctx.Provider>
  );
}

/** Chama quem estava no celular ou em outra aba. Só para quem joga: o mestre é quem passa a vez. */
function YourTurn({ on }: { on: boolean }) {
  useEffect(() => {
    if (on) play("vez");
  }, [on]);
  const calm = useCalm();
  const [shown, setShown] = useState(false);
  useEffect(() => {
    setShown(on);
    if (!on) return;
    const t = setTimeout(() => setShown(false), 2300);
    return () => clearTimeout(t);
  }, [on]);
  return (
    <div role="status" className="pointer-events-none absolute inset-x-0 top-[34%] z-40 flex justify-center">
      {shown && (
        <span className="border-[5px] border-red bg-paper/90 px-6 pt-1 pb-2 font-title text-6xl leading-none font-black text-red" style={calm ? {} : { animation: "stamp 2.3s both" }}>
          É a sua vez
        </span>
      )}
    </div>
  );
}

