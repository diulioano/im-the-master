/** As ferramentas do mestre: uma tira com sete verbos e, ao lado, só as opções do que está em uso. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { PaintBucket, Pipette, Square, X } from "lucide-react";
import { MAX_HEIGHT, TERRAINS, TERRAIN_KEYS, type Terrain } from "../../shared/map";
import { CLASSES, MONSTER_IDS, MONSTER_KINDS, NPCS, NPC_IDS, NPC_RACE, PROPS, PROP_IDS, RACE_LABEL, isCoastProp, isForgeProp, isHauntedProp, isPalaceProp, isSeaProp, isTavernProp, isTempleProp, monsterOf, raceOf, type MonsterKind, type PropId } from "../../shared/srd";
import type { Command } from "../../shared/room";
import type { Tool } from "../board/board";
import { SHAPES, type Shape } from "../board/draw";
import { previewTexture } from "../board/textures";
import { Btn, Cutout, InkIcon, Paper, Swatch } from "../ui/kit";
import { useTable } from "./ctx";

export type What = Extract<Command, { t: "peca.por" }>["what"];
export type Placing = { what: What; name: string; /** Quantos de uma vez. */ count?: number };
/** Herói e objeto entram um a um; monstro e gente, em bando. */
export const flocks = (w: What): boolean => w.kind === "monstro" || w.kind === "npc";
const SQUADS = [1, 2, 3, 4, 6, 8];

/** O nome é o que a ferramenta faz: "borracha" sugeriria apagar, e revelar não apaga. */
export const VERBS = [
  { id: "mover", name: "Mover", key: "M" },
  { id: "terreno", name: "Terreno", key: "T" },
  { id: "altura", name: "Altura", key: "A" },
  { id: "revelar", name: "Revelar", key: "R" },
  { id: "luz", name: "Luz", key: "L" },
  { id: "area", name: "Área", key: "Z" },
  { id: "pecas", name: "Peças", key: "P" },
] as const;
export type Verb = (typeof VERBS)[number]["id"];

export function Tools({ verb, setVerb, slim, low }: { verb: Verb; setVerb: (v: Verb) => void; slim: boolean; low: boolean }) {
  return (
    <div data-tools className={`strip pointer-events-auto shrink-0 ${low ? "strip-two" : ""}`} role="toolbar" aria-label="Ferramentas do mestre" aria-orientation="vertical">
      {VERBS.map((v) => (
        <button key={v.id} type="button" aria-pressed={verb === v.id} title={`${v.name} (${v.key})`} onClick={() => setVerb(v.id)} className={`tool ${low ? "h-10 w-11" : slim ? "h-11 w-11" : "h-[52px] w-[70px]"}`}>
          <InkIcon name={v.id} size={slim ? 24 : 26} />
          <span className={slim ? "sr-only" : "font-hand text-[0.84rem] leading-none font-semibold"}>{v.name}</span>
        </button>
      ))}
    </div>
  );
}

export const Panel = ({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) => (
  <Paper seed={title.length + 100} className={`animate-drop-in pointer-events-auto flex max-h-full flex-col p-3.5 ${wide ? "w-[310px]" : "w-[258px]"}`}>
    <div className="mb-2 flex items-center justify-between">
      <h2 className="text-2xl text-pen">{title}</h2>
      <button type="button" className="grid size-8 place-items-center text-pen hover:text-red" aria-label="Voltar a mover (Esc)" title="Voltar a mover (Esc)" onClick={onClose}>
        <X size={18} strokeWidth={2.6} />
      </button>
    </div>
    {children}
  </Paper>
);

/** As ferramentas que marcam quadrados. A de sala inteira só clica. */
type Draws = Extract<Tool, { brush: number }>;
export const draws = (t: Tool): t is Draws => "brush" in t && !("mode" in t && t.mode === "sala");
export const shaped = <T extends Draws>(t: T, shape: Shape): T => {
  const { shape: _, ...rest } = t;
  return (shape === "pincel" ? rest : { ...rest, shape }) as T;
};
const ORDER: Shape[] = ["pincel", ...SHAPES.map((s) => s.id)];
export const nextShape = (now: Shape = "pincel"): Shape => ORDER[(ORDER.indexOf(now) + 1) % ORDER.length]!;
/** Trocar de "revelar" para "cobrir" não muda o que está na mão. */
const handOf = (t: Tool, brush: number): { brush: number; shape?: Shape } => ("brush" in t ? { brush: t.brush, ...(t.shape ? { shape: t.shape } : {}) } : { brush });

/** Desistiu de copiar. */
export const unpicked = (t: Tool): Tool => {
  if (!("pick" in t)) return t;
  const { pick: _, ...rest } = t;
  return rest;
};

/** O que dizer no terreno e na altura; e, depois, na névoa, na luz e na sala nova. */
const HINT = {
  caixa: ["Arraste de um canto ao outro. Estreito, vira parede ou corredor.", "Arraste de um canto ao outro."],
  moldura: ["Arraste de um canto ao outro: só a beirada. Serve para as paredes de uma sala.", "Arraste de um canto ao outro: só a beirada."],
  balde: ["Um clique enche a mancha, até o terreno ou a altura mudar.", "Um clique pega a sala toda, até as paredes e as portas."],
} as const;
const SHAPE_ICON = { caixa: <Square size={17} strokeWidth={2.4} fill="currentColor" fillOpacity={0.35} />, moldura: <Square size={17} strokeWidth={3} />, balde: <PaintBucket size={17} strokeWidth={2.4} /> };

function Brush({ tool, setTool }: { tool: Draws; setTool: (t: Tool) => void }) {
  const ground = tool.kind === "terreno" || tool.kind === "altura";
  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Tamanho do pincel">
        <span className="label mr-1 text-sm">Pincel</span>
        {[1, 2, 3, 5].map((n) => (
          <Btn key={n} small icon aria-pressed={!tool.shape && tool.brush === n} onClick={() => setTool({ ...shaped(tool, "pincel"), brush: n })} title={`${n} por ${n} quadrados`}>
            {n}
          </Btn>
        ))}
      </div>
      <div className="mt-1.5 flex items-center gap-1.5" role="group" aria-label="Outros jeitos de marcar">
        {SHAPES.map((s) => (
          <Btn key={s.id} small icon aria-label={s.name} aria-pressed={tool.shape === s.id} title={`${s.name} (B troca)`} onClick={() => setTool(shaped(tool, s.id))}>
            {SHAPE_ICON[s.id]}
          </Btn>
        ))}
        {ground && (
          <Btn small icon className="ml-auto" aria-label="Conta-gotas" aria-pressed={tool.pick === true} title="Copiar do mapa (I, ou Alt+clique)" onClick={() => setTool(tool.pick ? unpicked(tool) : { ...tool, pick: true })}>
            <Pipette size={17} strokeWidth={2.4} />
          </Btn>
        )}
      </div>
      {ground && tool.pick ? (
        <p className="mt-2 text-sm text-graphite">{tool.kind === "terreno" ? "Clique no mapa para copiar o terreno de lá." : "Clique no mapa para copiar a altura de lá."}</p>
      ) : (
        tool.shape && <p className="mt-2 text-sm text-graphite">{HINT[tool.shape as Exclude<Shape, "pincel">][ground ? 0 : 1]}</p>
      )}
    </div>
  );
}

type Props = {
  verb: Verb;
  setVerb: (v: Verb) => void;
  placing: Placing | null;
  setPlacing: (p: Placing | null) => void;
  lasso: number[];
  clearLasso: () => void;
  onUndo?: (() => void) | undefined;
  darken: (cells: number[], dark: boolean) => void;
};

export function ToolPanel({ verb, setVerb, placing, setPlacing, lasso, clearLasso, onUndo, darken }: Props) {
  const { tool, setTool, view, run } = useTable();
  const [roomName, setRoomName] = useState("");
  const palette = useRef<HTMLDivElement>(null);
  // O terreno que veio do conta-gotas pode estar fora da vista na gaveta.
  const held = tool.kind === "terreno" ? tool.terrain : null;
  useEffect(() => void palette.current?.querySelector("[aria-pressed=true]")?.scrollIntoView({ block: "nearest" }), [held]);
  const close = () => setVerb("mover");
  const undo = (
    <button type="button" className="link mt-3 w-fit text-sm disabled:text-graphite disabled:no-underline" disabled={!onUndo} onClick={onUndo} title="Ctrl+Z">
      Desfazer
    </button>
  );
  const fog = (mode: Extract<Tool, { kind: "nevoa" }>["mode"], name: string) => (
    <Btn small className="w-full" aria-pressed={tool.kind === "nevoa" && tool.mode === mode} onClick={() => setTool({ kind: "nevoa", mode, ...handOf(tool, 2) })}>
      {name}
    </Btn>
  );

  const light = (mode: Extract<Tool, { kind: "luz" }>["mode"], name: string) => (
    <Btn small className="w-full" aria-pressed={tool.kind === "luz" && tool.mode === mode} onClick={() => setTool({ kind: "luz", mode, ...handOf(tool, 3) })}>
      {name}
    </Btn>
  );

  if (verb === "luz" && tool.kind === "luz" && view.map) {
    const { map } = view;
    const dark = map.dark?.includes("1");
    return (
      <Panel title="Luz" onClose={close}>
        <div className="fade-down min-h-0 overflow-y-auto">
          <div className="flex flex-col gap-1.5">
            {light("sala", "Uma sala por clique")}
            {light("escuro", "Pincel: escurecer")}
            {light("claro", "Pincel: clarear")}
            <Btn small className="w-full" onClick={() => darken([...map.terrain].map((_, c) => c), !dark)}>
              {dark ? "Clarear o mapa todo" : "Escurecer o mapa todo"}
            </Btn>
          </div>
          {draws(tool) && <Brush tool={tool} setTool={setTool} />}
          <p className="mt-3 text-sm text-graphite">{tool.mode === "sala" && (map.rooms.length ? "Clique na sala para escurecer. De novo, para clarear. " : "Este mapa ainda não tem salas marcadas. ")}No escuro, cada um vê só até onde a luz, ou a visão no escuro dele, alcança. Tocha e fogueira ficam em Peças.</p>
          {undo}
        </div>
      </Panel>
    );
  }
  if (verb === "terreno" && tool.kind === "terreno")
    return (
      <Panel title="Terreno" onClose={close} wide>
        <div className="fade-down -mr-2 min-h-0 flex-1 overflow-y-auto pr-2">
          <div ref={palette} className="grid grid-cols-3 gap-1.5">
            {TERRAIN_KEYS.map((t: Terrain) => (
              <button key={t} type="button" aria-pressed={tool.terrain === t} onClick={() => setTool({ kind: "terreno", terrain: t, ...handOf(tool, 1) })} className={`flex min-w-0 flex-col items-center gap-0.5 border-[1.6px] p-1 ${tool.terrain === t ? "border-pen bg-marker" : "border-transparent hover:border-pen-soft"}`}>
                <span className="border border-pen-soft">
                  <Swatch size={42} source={() => previewTexture(t)} />
                </span>
                <span className="max-w-full break-words hyphens-auto text-center font-hand text-[0.74rem] leading-tight font-semibold text-pen">{t === "." ? "Apagar" : TERRAINS[t].name}</span>
              </button>
            ))}
          </div>
        </div>
        <Brush tool={tool} setTool={setTool} />
        {tool.height !== undefined && <p className="mt-2 text-sm text-graphite">Copiado do mapa: {tool.terrain === "." ? "vazio" : TERRAINS[tool.terrain].name}, na altura {tool.height}.</p>}
        {undo}
      </Panel>
    );
  if (verb === "altura" && tool.kind === "altura")
    return (
      <Panel title="Altura" onClose={close}>
        <p className="mb-2 text-sm text-graphite">0 é buraco ou água, 1 é o chão, 3 é parede.</p>
        <div className="flex items-end gap-1" role="group" aria-label="Altura em níveis">
          {Array.from({ length: MAX_HEIGHT + 1 }, (_, h) => (
            <button key={h} type="button" aria-pressed={tool.height === h} aria-label={`Altura ${h}`} onClick={() => setTool({ kind: "altura", height: h, ...handOf(tool, 1) })} className={`grid flex-1 place-items-center border-[1.6px] border-pen font-hand font-semibold text-pen ${tool.height === h ? "bg-marker" : "bg-paper-2 hover:bg-paper"}`} style={{ height: 30 + h * 11 }}>
              {h}
            </button>
          ))}
        </div>
        <Brush tool={tool} setTool={setTool} />
        {undo}
      </Panel>
    );
  if (verb === "revelar")
    return (
      <Panel title="Revelar" onClose={close}>
        <div className="flex flex-col gap-1.5">
          {fog("sala", "Uma sala por clique")}
          {fog("revelar", "Pincel: revelar")}
          {fog("cobrir", "Pincel: cobrir")}
          <Btn small className="w-full" aria-pressed={tool.kind === "laco"} onClick={() => setTool({ kind: "laco", ...handOf(tool, 2) })}>
            Marcar sala nova
          </Btn>
        </div>
        {tool.kind === "nevoa" && tool.mode === "sala" && <p className="mt-3 text-sm text-graphite">{view.map?.rooms.length ? "Clique na sala para revelar. De novo, para cobrir." : "Este mapa ainda não tem salas marcadas."}</p>}
        {tool.kind === "laco" && (
          <form
            className="mt-3 flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!view.map || !lasso.length || !roomName.trim()) return;
              void run({ t: "sala.salvar", mapId: view.map.id, name: roomName, cells: lasso }).then((ok) => {
                if (!ok) return;
                setRoomName("");
                clearLasso();
                setTool({ kind: "nevoa", mode: "sala", brush: 2 });
              });
            }}
          >
            <p className="text-sm text-graphite">{lasso.length ? `${lasso.length} quadrados marcados.` : "Pinte os quadrados da sala no mapa."}</p>
            <input className="field field-sm" aria-label="Nome da sala" placeholder="Nome (só você vê)" maxLength={40} value={roomName} onChange={(e) => setRoomName(e.target.value)} />
            <div className="flex gap-2">
              <Btn small look="main" type="submit" disabled={!lasso.length || !roomName.trim()}>
                Salvar sala
              </Btn>
              {lasso.length > 0 && (
                <button type="button" className="link text-sm" onClick={clearLasso}>
                  Limpar
                </button>
              )}
            </div>
          </form>
        )}
        {draws(tool) && <Brush tool={tool} setTool={setTool} />}
        {undo}
      </Panel>
    );
  if (verb === "pecas") return <Library placing={placing} setPlacing={setPlacing} onClose={close} />;
  return null;
}

/** A gaveta de recortes. Escolhe aqui, clica no mapa quantas vezes quiser. */
function Library({ placing, setPlacing, onClose }: { placing: Placing | null; setPlacing: (p: Placing | null) => void; onClose: () => void }) {
  const { view } = useTable();
  const [q, setQ] = useState("");
  /** Com o bestiário crescendo em lotes, chegar aos objetos rolando ficaria longe. */
  const [only, setOnly] = useState<"Monstros" | "Gente" | "Objetos" | null>(null);
  const shows = (what: NonNullable<typeof only>) => !only || only === what;
  const kinds = Object.keys(MONSTER_KINDS) as MonsterKind[];
  const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const hit = (s: string) => norm(s).includes(norm(q.trim()));
  const same = (w: What) => JSON.stringify(placing?.what) === JSON.stringify(w);
  const item = (key: string, label: string, note: string, what: What, art: ReactNode, placeName = label) => (
    <button key={key} type="button" aria-pressed={same(what)} onClick={() => setPlacing(same(what) ? null : { what, name: placeName, ...(placing?.count && flocks(what) ? { count: placing.count } : {}) })} className={`flex min-w-0 flex-col items-center justify-end overflow-hidden border-[1.6px] px-0.5 pt-1.5 pb-1 ${same(what) ? "border-pen bg-marker" : "border-transparent hover:border-pen-soft"}`}>
      {art}
      <span className="mt-1 max-w-full break-words hyphens-auto text-center font-hand text-[0.72rem] leading-tight font-semibold text-pen">{label}</span>
      {note && <span className="max-w-full truncate text-center text-[0.7rem] leading-tight text-graphite">{note}</span>}
    </button>
  );
  const group = (title: string, items: ReactNode[]) =>
    items.length > 0 && (
      <section key={title}>
        <h3 className="mt-3 mb-1 text-xl text-pen">{title}</h3>
        <div className="grid grid-cols-3 gap-1">{items}</div>
      </section>
    );
  const props = (keep: (p: PropId) => boolean) => PROP_IDS.filter(keep).map((p) => item(p, PROPS[p], "", { kind: "objeto", prop: p }, <Cutout look={p} h={52} maxW={70} lazy />));
  const roleOf = (name: string) => name.split(" ")[0] ?? name;
  return (
    <Panel title="Peças" onClose={onClose} wide>
      <input className="field field-sm" type="search" placeholder="Procurar" aria-label="Procurar peça" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="mt-2 flex gap-1.5" role="group" aria-label="Mostrar só">
        {(["Monstros", "Gente", "Objetos"] as const).map((w) => (
          <Btn key={w} small className="flex-1" aria-pressed={only === w} onClick={() => setOnly(only === w ? null : w)}>
            {w}
          </Btn>
        ))}
      </div>
      <p className="mt-2 text-sm text-graphite">{placing ? `Clique no mapa para pôr ${placing.count ? `${placing.count} de uma vez: ` : ""}${placing.name}. Esc para parar.` : "Monstros e pessoas entram escondidos; objetos, à vista."}</p>
      {placing && flocks(placing.what) && (
        <div className="mt-2 flex items-center gap-1.5" role="group" aria-label="Quantos por clique">
          <span className="label mr-auto text-sm">Quantos</span>
          {SQUADS.map((n) => (
            <Btn key={n} small className="!px-2.5" aria-pressed={(placing.count ?? 1) === n} onClick={() => setPlacing({ what: placing.what, name: placing.name, ...(n > 1 ? { count: n } : {}) })}>
              {n}
            </Btn>
          ))}
        </div>
      )}
      <div className="fade-down -mr-2 min-h-0 flex-1 overflow-y-auto pr-2">
        {!only && group("Personagens", view.sheets.filter((s) => hit(s.data.name)).map((s) => item(s.id, s.data.name, CLASSES[s.data.cls].name, { kind: "personagem", charId: s.id }, <Cutout of={s.data} h={58} maxW={70} />)))}
        {shows("Monstros") && kinds.map((k) => group(MONSTER_KINDS[k], MONSTER_IDS.filter((m) => monsterOf(m).kind === k && [monsterOf(m).name, monsterOf(m).en, MONSTER_KINDS[k]].some(hit)).map((m) => item(m, monsterOf(m).name, `ND ${monsterOf(m).cr}`, { kind: "monstro", monster: m }, <Cutout look={m} h={58} maxW={72} lazy />))))}
        {shows("Gente") && group("Gente", NPC_IDS.filter((n) => hit(NPCS[n]) || hit(RACE_LABEL[NPC_RACE[n]]) || hit(raceOf(NPC_RACE[n]).name)).map((n) => item(n, roleOf(NPCS[n]), RACE_LABEL[NPC_RACE[n]], { kind: "npc", npc: n }, <Cutout look={n} h={58} maxW={70} lazy />, NPCS[n])))}
        {shows("Objetos") && group("Objetos", props((p) => !isSeaProp(p) && !isPalaceProp(p) && !isTavernProp(p) && !isForgeProp(p) && !isTempleProp(p) && !isCoastProp(p) && !isHauntedProp(p) && hit(PROPS[p])))}
        {shows("Objetos") && group("Navio e mar", props((p) => isSeaProp(p) && (hit(PROPS[p]) || hit("Navio e mar"))))}
        {shows("Objetos") && group("Palácio e corte", props((p) => isPalaceProp(p) && (hit(PROPS[p]) || hit("Palácio e corte"))))}
        {shows("Objetos") && group("Taverna e vila", props((p) => isTavernProp(p) && (hit(PROPS[p]) || hit("Taverna e vila"))))}
        {shows("Objetos") && group("Forja e masmorra", props((p) => isForgeProp(p) && (hit(PROPS[p]) || hit("Forja e masmorra"))))}
        {shows("Objetos") && group("Templo e cripta", props((p) => isTempleProp(p) && (hit(PROPS[p]) || hit("Templo e cripta"))))}
        {shows("Objetos") && group("Casa assombrada", props((p) => isHauntedProp(p) && (hit(PROPS[p]) || hit("Casa assombrada"))))}
        {shows("Objetos") && group("Costa e charco", props((p) => isCoastProp(p) && (hit(PROPS[p]) || hit("Costa e charco"))))}
      </div>
    </Panel>
  );
}
