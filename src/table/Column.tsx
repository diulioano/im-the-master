/** O caderno à direita: espiral, divisórias coloridas, capa azul de jogador ou vermelha de mestre. */
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Dices, Eye, EyeOff, NotebookPen, Swords, Trash2, X } from "lucide-react";
import { acOf } from "../../shared/foes";
import { PITCH, isLamp } from "../../shared/light";
import { roomRevealed } from "../../shared/map";
import { derive } from "../../shared/character";
import { PROPS, PROP_IDS, classOf, isDoor, isStair, monsterOf, raceOf } from "../../shared/srd";
import type { SheetView, TokenView } from "../../shared/view";
import { Btn, Cutout, InkIcon } from "../ui/kit";
import { artOf } from "../board/board";
import { Attacks } from "./Attacks";
import { ActiveConditions, Conditions, Effects } from "./Conditions";
import { deathText } from "./Death";
import { Heat } from "./Heat";
import { rowsOf } from "./hand";
import { Tune } from "./Tune";
import { useDraft, useTable } from "./ctx";
import { Diary } from "./Log";
import { ItemPicker } from "./Pack";
import { Plan } from "./Plan";
import { RoomScript } from "./Script";
import { HpBar, HpBlock, HpInput, Sheet, type FullSheet } from "./Sheet";
import { ClockShelf } from "./Clocks";
import { useStart } from "./Turn";
import { StairLink } from "./Stairs";

export type Tab = "um" | "dois" | "diario";

type Props = {
  tab: Tab;
  setTab: (t: Tab) => void;
  /** Ficha aberta na lista de fichas ou do grupo. */
  open: string | null;
  setOpen: (sheetId: string | null) => void;
  /** `bring`: abre em trazer uma ficha pronta, em vez de montar. */
  onMake: (bring?: boolean) => void;
  onEdit: (s: FullSheet) => void;
  place: (s: SheetView) => void;
  onClose: () => void;
};

const HUE: Record<Tab, string> = { um: "#ffd23f", dois: "#8fd0a0", diario: "#f7a8b8" };

export function Column({ tab, setTab, open, setOpen, onMake, onEdit, place, onClose }: Props) {
  const { gm, selection } = useTable();
  const first = gm ? (selection.length > 1 ? "Peças" : selection.length ? "Peça" : "Mapa") : "Minha ficha";
  const tabs: [Tab, string][] = [["um", first], ["dois", gm ? "Fichas" : "Grupo"], ["diario", "Diário"]];
  return (
    <div className="notebook" data-gm={gm || undefined}>
      <div className="flex items-end gap-1 pr-1 pl-7">
        <div role="tablist" aria-label="Caderno" className="relative z-10 flex min-w-0 flex-1 gap-1">
          {tabs.map(([id, name]) => (
            <button key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls="fichario" className="tab" style={{ "--tab": HUE[id] } as CSSProperties} onClick={() => setTab(id)}>
              {/* Em telefone estreito, o nome inteiro empurraria o X de fechar para fora. */}
              {name.startsWith("Minha ") ? (
                <>
                  <span className="max-[380px]:hidden">Minha ficha</span>
                  <span className="min-[381px]:hidden">Ficha</span>
                </>
              ) : (
                name
              )}
            </button>
          ))}
        </div>
        <button type="button" className="mb-0.5 grid size-9 shrink-0 place-items-center rounded-full text-white [filter:drop-shadow(0_1px_1px_rgb(40_20_8/.8))] hover:text-marker" aria-label="Fechar o caderno" title="Fechar o caderno" onClick={onClose}>
          <X size={22} strokeWidth={3} />
        </button>
      </div>
      <div className="notebook-body">
        <span aria-hidden className="spiral" />
        <div className="notebook-page">
          <div id="fichario" role="tabpanel" aria-labelledby={`tab-${tab}`} className={`h-full ${tab === "diario" ? "" : "overflow-y-auto overscroll-contain"}`} key={tab}>
            {tab === "diario" ? (
              <Diary />
            ) : gm ? (
              tab === "um" ? (
                <Selected onEdit={onEdit} />
              ) : (
                <Sheets open={open} setOpen={setOpen} onMake={onMake} onEdit={onEdit} place={place} />
              )
            ) : tab === "um" ? (
              <Mine onMake={onMake} onEdit={onEdit} />
            ) : (
              <Party open={open} setOpen={setOpen} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- jogador ---------- */

function Mine({ onMake, onEdit }: { onMake: (bring?: boolean) => void; onEdit: (s: FullSheet) => void }) {
  const { view, help } = useTable();
  const mine = view.sheets.find((s): s is FullSheet => s.full && s.ownerId === view.you.userId);
  const token = mine && view.tokens.find((t) => t.charId === mine.id);
  const extra = token && (
    <>
      {token.conditions.length > 0 && (
        <div className="mt-3">
          <Effects bold list={token.conditions} of={token} />
        </div>
      )}
      <Torch t={token} />
    </>
  );
  if (mine) return <Sheet sheet={mine} onEdit={() => onEdit(mine)} extra={extra} />;
  return (
    <div className="flex flex-col items-start gap-4 p-6">
      <div className="flex w-full items-end justify-center gap-1 border-[2px] border-dashed border-pen-soft bg-paper-2 px-2 pt-6">
        <Cutout of={{ name: "a", race: "meioorc", cls: "clerigo", level: 1, color: "#43a047" }} h={120} />
        <Cutout of={{ name: "c", race: "gnomo", cls: "ladino", level: 1, color: "#7a4fd0" }} h={92} />
        <Cutout of={{ name: "b", race: "tiefling", cls: "bruxo", level: 1, color: "#f08a24" }} h={118} />
      </div>
      <h2 className="text-3xl text-pen">Quem você vai ser?</h2>
      <p>Escolha raça e classe pela figura. PV, CA, perícias e ataques o site calcula.</p>
      <Btn look="main" onClick={() => onMake()}>
        Recortar personagem
      </Btn>
      <button type="button" className="link" onClick={() => onMake(true)}>
        Já tenho uma ficha: trazer para cá
      </button>
      <button type="button" className="link" onClick={help}>
        Como usar a mesa
      </button>
    </div>
  );
}

type Shelf = Pick<Props, "open" | "setOpen">;

function Party({ open, setOpen }: Shelf) {
  const { view, online } = useTable();
  const others = view.sheets.filter((s) => s.ownerId !== view.you.userId);
  const shown = others.find((s): s is FullSheet => s.full && s.id === open);
  if (shown)
    return (
      <Opened onBack={() => setOpen(null)}>
        <Sheet sheet={shown} />
      </Opened>
    );
  const without = view.table.members.filter((m) => m.userId !== view.you.userId && !view.sheets.some((s) => s.ownerId === m.userId));
  return (
    <div className="px-5 py-5">
      <ul className="flex flex-col gap-3">
        {others.map((s) => (
          <SheetCard key={s.id} s={s} online={online.includes(s.ownerId)} onOpen={s.full ? () => setOpen(s.id) : undefined} />
        ))}
      </ul>
      {without.map((m) => (
        <p key={m.userId} className="mt-3">
          <strong>{m.name}</strong> <span className="text-graphite">{m.role === "mestre" ? "é mestre desta mesa" : "ainda não recortou o personagem"}</span>
        </p>
      ))}
      <p className="mt-5 text-sm text-graphite">{view.table.openSheets ? "As fichas desta mesa estão abertas: todo mundo pode ler a de todo mundo." : "Da ficha dos outros você vê só o que aparece aqui."}</p>
    </div>
  );
}

const Opened = ({ onBack, children }: { onBack: () => void; children: ReactNode }) => (
  <>
    <button type="button" className="link mx-5 mt-4 text-sm" onClick={onBack}>
      Voltar para a lista
    </button>
    {children}
  </>
);

function SheetCard({ s, online, onOpen, children }: { s: SheetView; online: boolean; onOpen?: (() => void) | undefined; children?: ReactNode }) {
  const c = s.data;
  const d = s.full ? derive(s.data) : null;
  const body = (
    <>
      <span className="portrait !m-1 !w-[70px] shrink-0 !px-1 !pt-1" style={{ "--hue": c.color } as CSSProperties}>
        <Cutout of={c} h={70} maxW={60} down={s.death !== undefined} />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate font-title text-2xl leading-tight text-pen">{c.name}</span>
        <span className="block leading-tight">
          {raceOf(c.race).name}, {classOf(c.cls).name.toLowerCase()} nível{"\u00a0"}{c.level}
        </span>
        <span className="block text-sm text-graphite">
          {s.owner}
          {online ? "" : ", fora agora"}
        </span>
        {s.death && <span className="block text-sm font-semibold text-red">{deathText(s.death)}</span>}
        {s.full && d && (
          <>
            <span className="mt-1 flex items-center gap-2 text-sm tabular-nums">
              <HpBar hp={s.data.hp} maxHp={d.maxHp} h={10} />
              <span className="shrink-0">
                {s.data.hp}/{d.maxHp}
              </span>
            </span>
            {/* O que o mestre pergunta a noite inteira, sem abrir ficha por ficha. */}
            <span className="mt-0.5 block text-sm">
              CA <strong className="tabular-nums">{d.ac}</strong>, percepção passiva <strong className="tabular-nums">{d.passivePerception}</strong>
            </span>
          </>
        )}
      </span>
    </>
  );
  return (
    <li className="border-b border-grid pb-3">
      {onOpen ? (
        <button type="button" className="roll flex w-full items-center gap-3 p-1" onClick={onOpen}>
          {body}
        </button>
      ) : (
        <div className="flex items-center gap-3 p-1">{body}</div>
      )}
      {children}
    </li>
  );
}

/* ---------- mestre ---------- */

function Sheets({ open, setOpen, onMake, onEdit, place }: Shelf & Pick<Props, "onMake" | "onEdit" | "place">) {
  const { view, online, run } = useTable();
  /** A ficha que o primeiro clique marcou: apagar não tem volta. */
  const [armed, setArmed] = useState<string | null>(null);
  const [giving, setGiving] = useState(false);
  const shown = view.sheets.find((s): s is FullSheet => s.full && s.id === open);
  if (shown)
    return (
      <Opened onBack={() => setOpen(null)}>
        <Sheet sheet={shown} onEdit={() => onEdit(shown)} />
      </Opened>
    );
  return (
    <div className="px-5 py-5">
      {view.sheets.length === 0 && <p className="mb-4">Quando alguém criar um personagem, a ficha chega aqui. Você também pode recortar personagens prontos.</p>}
      <ul className="flex flex-col gap-3">
        {view.sheets.map((s) => {
          const on = view.tokens.some((t) => t.charId === s.id);
          const orphan = !view.table.members.some((m) => m.userId === s.ownerId);
          return (
            <SheetCard key={s.id} s={s} online={online.includes(s.ownerId)} onOpen={() => setOpen(s.id)}>
              <div className="mt-2 flex items-center gap-2 pl-[94px] empty:hidden">
                {!on && view.map && (
                  <Btn small onClick={() => place(s)}>
                    Pôr no mapa
                  </Btn>
                )}
                {!orphan && (
                  <Btn small aria-pressed={s.inspired === true} title={s.inspired ? "Tem Inspiração guardada. Clique para recolher." : "Dar Inspiração: vantagem num d20, quando a pessoa quiser"} onClick={() => void run({ t: "inspirar", sheetId: s.id, on: !s.inspired })}>
                    <InkIcon name="estrela" size={18} /> Inspiração
                  </Btn>
                )}
                {orphan &&
                  (armed === s.id ? (
                    <Btn small look="red" onClick={() => void run({ t: "ficha.apagar", sheetId: s.id })}>
                      Apagar mesmo {s.data.name}
                    </Btn>
                  ) : (
                    <button type="button" className="link text-sm" onClick={() => setArmed(s.id)}>
                      Apagar ficha
                    </button>
                  ))}
              </div>
            </SheetCard>
          );
        })}
      </ul>
      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
        {view.sheets.length > 0 && (
          <Btn look="main" onClick={() => setGiving(true)}>
            <InkIcon name="bolsa" size={20} /> Entregar tesouro
          </Btn>
        )}
        <Btn onClick={() => onMake()}>Recortar personagem</Btn>
        <button type="button" className="link" onClick={() => onMake(true)}>
          Trazer uma ficha
        </button>
      </div>
      {giving && <ItemPicker to={[]} onClose={() => setGiving(false)} />}
      <label className="mt-5 flex cursor-pointer items-start gap-3">
        <input type="checkbox" className="mt-0.5 size-5 accent-pen" checked={view.table.openSheets} onChange={(e) => void run({ t: "mesa.editar", openSheets: e.target.checked })} />
        <span>
          <span className="label block leading-tight">Fichas abertas</span>
          <span className="text-sm text-graphite">Todo mundo lê a ficha inteira de todo mundo.</span>
        </span>
      </label>
    </div>
  );
}

function Selected({ onEdit }: { onEdit: (s: FullSheet) => void }) {
  const { view, selection } = useTable();
  const one = selection.length === 1 ? selection[0]! : null;
  const sheet = one?.charId ? view.sheets.find((s): s is FullSheet => s.full && s.id === one.charId) : undefined;
  if (one && sheet)
    return (
      <Sheet
        sheet={sheet}
        onEdit={() => onEdit(sheet)}
        extra={
          <>
            <ActiveConditions token={one} />
            <Torch t={one} />
          </>
        }
        footer={<PieceActions tokens={[one]} />}
      />
    );
  if (one) return <Piece key={one.id} t={one} />;
  if (selection.length) return <Many tokens={selection} />;
  return <Overview />;
}

const SIGHT = { "0": "Tem luz aqui.", "1": "Penumbra aqui.", "2": "Escuro, mas dá para enxergar.", "3": "Breu: não dá para ver nada." };
/** Só aparece em mapa com escuridão, ou para apagar uma tocha esquecida. `short`: só a palavra, para caber no balão da peça. */
export function Torch({ t, short }: { t: TokenView; short?: boolean }) {
  const { view, run, gm } = useTable();
  const { shade, map } = view;
  if ((!shade && !t.lit) || !map || t.kind === "objeto" || (!gm && !t.mine)) return null;
  const level = shade?.[t.y * map.w + t.x] as keyof typeof SIGHT | undefined;
  return (
    <p className={short ? "" : "my-2 flex flex-wrap items-center gap-x-2.5 gap-y-1"}>
      <Btn small aria-label={t.lit ? "Apagar a tocha" : "Acender tocha"} aria-pressed={t.lit === true} onClick={() => void run({ t: "tocha", tokenId: t.id, lit: !t.lit })} title="Luz até 6 m e penumbra até 12 m. Quem está longe também vê você.">
        <InkIcon name="luz" size={18} /> {short ? "Tocha" : t.lit ? "Apagar a tocha" : "Acender tocha"}
      </Btn>
      {!t.lit && !gm && level && <span className={`text-sm ${level === PITCH ? "font-semibold text-red" : "text-graphite"}`}>{SIGHT[level]}</span>}
    </p>
  );
}

/** Entra na ordem sem voltar para a rodada 1. */
function Join({ tokens, className = "" }: { tokens: TokenView[]; className?: string }) {
  const { view, run } = useTable();
  const { turn } = view;
  const out = turn ? tokens.filter((t) => t.kind !== "objeto" && !turn.order.some((e) => e.tokenId === t.id)) : [];
  if (!out.length) return null;
  return (
    <Btn small className={className} onClick={() => void run({ t: "iniciativa.entrar", tokenIds: out.map((t) => t.id) })} title="Rola a iniciativa e entra na ordem. A rodada não muda.">
      <Swords size={16} strokeWidth={2.4} /> {out.length === 1 ? `Pôr ${out[0]!.name} no combate` : `Pôr ${out.length} no combate`}
    </Btn>
  );
}

/** Nada selecionado: a planta, quem está em cada sala e o começo de um combate. */
function Overview() {
  const { view, run, setTool, tool, select, toggleRoom, askTrial, askRest } = useTable();
  const { map } = view;
  const { present, ready, start } = useStart();
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  /** A sala com o roteiro aberto. */
  const [script, setScript] = useState<string | null>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [map === null]);
  if (!map)
    return (
      <div className="p-6">
        <h2 className="text-3xl text-pen">Mesa sem mapa</h2>
        <p className="mt-2">Abra o menu de mapas, na etiqueta do alto, e comece uma folha nova.</p>
      </div>
    );
  const folk = view.tokens.filter((t) => t.kind !== "objeto");
  const within = (cells: number[]) => folk.filter((t) => cells.includes(t.y * map.w + t.x));
  return (
    <div className="px-4 py-4">
      <div ref={box} className="pr-1.5">{width > 0 && <Plan map={map} width={width} />}</div>
      {map.rooms.length === 0 ? (
        <p className="mt-4">Marque uma sala e ela passa a ser revelada com um clique, aqui ou no mapa.</p>
      ) : (
        <ol className="mt-3">
          {map.rooms.map((r, i) => {
            const open = roomRevealed(map, r);
            const here = within(r.cells);
            return (
              <li key={r.id} className="border-b border-grid">
                <div className="flex min-h-12 items-center gap-1.5 py-1">
                  <span className={`grid size-6 shrink-0 place-items-center rounded-full border-[1.6px] border-pen font-hand text-sm font-bold text-pen ${open ? "bg-marker" : "bg-paper"}`}>{i + 1}</span>
                  <button type="button" aria-expanded={script === r.id} className="group flex min-h-9 min-w-0 flex-1 items-center gap-1.5 text-left text-[0.95rem] font-semibold" title={r.aloud || r.notes ? "Abrir o roteiro da sala" : "Escrever o que tem nesta sala"} onClick={() => setScript(script === r.id ? null : r.id)}>
                    <span className="truncate group-hover:underline">{r.name}</span>
                    <NotebookPen size={15} strokeWidth={2.4} aria-hidden className={`shrink-0 ${r.aloud || r.notes ? "text-pen" : "text-grid group-hover:text-pen-soft"}`} />
                  </button>
                  {here.length > 0 && (
                    <button type="button" className="roll flex shrink-0 items-end px-0.5 pointer-coarse:min-h-9" onClick={() => select(here.map((t) => t.id))} title={`${here.map((t) => t.name).join(", ")}. Clique para selecionar.`} aria-label={`Selecionar quem está em ${r.name}: ${here.map((t) => t.name).join(", ")}`}>
                      {here.slice(0, 3).map((t) => (
                        <span key={t.id} className={`-ml-1 ${t.hidden ? "opacity-55" : ""}`}>
                          {t.doll ? <Cutout of={t.doll} h={32} maxW={27} down={t.down} /> : <Cutout look={t.look} h={30} maxW={27} down={t.down} />}
                        </span>
                      ))}
                      {here.length > 3 && <span className="pl-0.5 text-xs font-semibold text-graphite">+{here.length - 3}</span>}
                    </button>
                  )}
                  <button type="button" className="btn btn-sm btn-icon shrink-0" aria-pressed={open} aria-label={`${open ? "Cobrir" : "Revelar"} ${r.name}`} title={open ? "À vista. Clique para cobrir." : "Coberta. Clique para revelar."} onClick={() => toggleRoom(r.id)}>
                    {open ? <Eye size={17} strokeWidth={2.5} /> : <EyeOff size={17} strokeWidth={2.5} />}
                  </button>
                  <button type="button" className="-ml-1 grid size-7 shrink-0 place-items-center text-pen-soft hover:text-red pointer-coarse:h-9" aria-label={`Apagar a marcação da sala ${r.name}`} title="Apagar a marcação (o desenho fica)" onClick={() => void run({ t: "sala.apagar", mapId: map.id, roomId: r.id })}>
                    <Trash2 size={15} strokeWidth={2.4} />
                  </button>
                </div>
                {script === r.id && (
                  <>
                    <Heat className="pt-1 pb-1.5 pl-[30px]" tokens={here} />
                    <RoomScript mapId={map.id} room={r} />
                  </>
                )}
              </li>
            );
          })}
        </ol>
      )}
      <Btn small className="mt-3" aria-pressed={tool.kind === "laco"} onClick={() => setTool(tool.kind === "laco" ? { kind: "mover" } : { kind: "laco", brush: 2 })}>
        Marcar sala nova
      </Btn>

      <h2 className="mt-6 mb-1 text-[1.6rem] text-pen">Combate</h2>
      {view.turn ? (
        <>
          <p>
            Rodada {view.turn.round}. A ordem está no varal, no alto; <kbd className="font-hand font-semibold text-pen">N</kbd> passa a vez.
          </p>
          <Heat className="mt-2" tokens={view.tokens.filter((t) => view.turn!.order.some((e) => e.tokenId === t.id))} />
          <Join tokens={present} className="mt-2" />
        </>
      ) : (
        <>
          {present.length > 0 && (
            <div className="mb-2 flex flex-wrap items-end gap-1">
              {present.slice(0, 9).map((t) => (
                <span key={t.id} title={t.name}>
                  {t.doll ? <Cutout of={t.doll} h={46} maxW={42} down={t.down} /> : <Cutout look={t.look} h={42} maxW={44} down={t.down} />}
                </span>
              ))}
              {present.length > 9 && <span className="font-hand font-semibold text-pen">+{present.length - 9}</span>}
            </div>
          )}
          <Heat className="mb-2.5" tokens={present} />
          <Btn look="main" className="w-full" disabled={!ready} onClick={start}>
            Rolar iniciativa
          </Btn>
          <p className="mt-2 text-sm text-graphite">{present.length ? "Entra quem os jogadores estão vendo. Para escolher outras peças, selecione antes." : "Nenhuma criatura à vista dos jogadores."}</p>
        </>
      )}
      <h2 className="mt-6 mb-1 text-[1.6rem] text-pen">Teste</h2>
      <Btn small onClick={() => askTrial()}>
        <Dices size={17} strokeWidth={2.4} /> Pedir teste
      </Btn>
      <p className="mt-2 text-sm text-graphite">Cada jogador recebe um botão para rolar, e os números chegam juntos para você.</p>

      <h2 className="mt-6 mb-1 text-[1.6rem] text-pen">Descanso</h2>
      <div className="flex flex-wrap gap-2">
        <Btn small onClick={() => askRest("curto")}>
          Curto
        </Btn>
        <Btn small onClick={() => askRest("longo")}>
          Longo
        </Btn>
      </div>
      <p className="mt-2 text-sm text-graphite">Devolve espaços de magia e poderes a quem descansou. O longo também enche os PV.</p>

      <ClockShelf />
      <p className="mt-5 text-sm text-graphite">Clique numa peça para ver vida, ataques e condições. Com Shift, junte várias.</p>
    </div>
  );
}

function Piece({ t }: { t: TokenView }) {
  const { view, run, setDoor, read } = useTable();
  const name = useDraft(t.name, (v) => (v.trim() ? run({ t: "peca.editar", tokenId: t.id, name: v }) : Promise.resolve(true)));
  const m = t.monster ? monsterOf(t.monster) : null;
  const disguised = m && t.look !== t.monster;
  const rows = rowsOf(view, t);
  return (
    <div className="px-4 pt-4 pb-8">
      <div className="flex items-end gap-3.5">
        <span className="portrait shrink-0" style={{ "--hue": t.kind === "monstro" ? "#d8262f" : t.kind === "npc" ? "#f2c230" : "#8c94a5" } as CSSProperties}>
          <Cutout look={artOf(t)} h={104} maxW={98} down={t.down} />
        </span>
        <div className="min-w-0 flex-1">
          <input className="w-full border-b-[1.6px] border-dashed border-pen-soft bg-transparent font-title text-[2rem] leading-tight text-pen" aria-label="Nome da peça" maxLength={40} {...name} />
          {m ? (
            <p className="mt-1">
              {disguised && `${m.name} disfarçado. `}CA <strong>{acOf(t)}</strong> · anda {m.speed} · ND {m.cr}
            </p>
          ) : (
            acOf(t) !== undefined && (
              <p className="mt-1">
                CA <strong>{acOf(t)}</strong>
              </p>
            )
          )}
        </div>
      </div>
      {t.kind === "objeto" && isDoor(t.look) && (
        <div className="mt-5">
          <Btn look="main" onClick={() => setDoor(t, !t.open)}>
            {t.open ? "Fechar" : "Abrir"}{t.look === "porta" ? " a porta" : ""}
          </Btn>
          <p className="mt-2 text-sm text-graphite">Fechada, ela segura a mira e as explosões como uma parede. Ao abrir, o site oferece revelar a sala do outro lado.</p>
        </div>
      )}
      {t.kind === "objeto" && isStair(t.look) && (
        <div className="mt-5">
          <StairLink t={t} />
          <p className="mt-2 text-sm text-graphite">Quem parar nela aparece ao lado da outra. Se a outra fica em outro mapa, a peça espera, e você leva o grupo todo com a mesa.</p>
        </div>
      )}
      {t.kind === "objeto" && isLamp(t.look) && (
        <div className="mt-5">
          <Btn look="main" onClick={() => void run({ t: "tocha", tokenId: t.id, lit: t.lit === false })}>
            {t.lit === false ? "Acender" : "Apagar"}
          </Btn>
          <p className="mt-2 text-sm text-graphite">Onde o mapa é escuro, ilumina até 6 m e deixa penumbra até 12 m. Parede e porta fechada seguram a luz.</p>
        </div>
      )}
      {t.hp !== undefined && t.maxHp && <HpBlock hp={t.hp} maxHp={t.maxHp} onDelta={(delta) => void run({ t: "pv", tokenIds: [t.id], delta })} />}
      {(m || rows.length > 0) && (
        <>
          <h3 className="mt-6 mb-1 text-[1.45rem] text-pen">Ataques</h3>
          {rows.length > 0 ? <Attacks tokenId={t.id} rows={rows} /> : <p className="text-graphite">Não ataca.</p>}
          {m?.note && <p className="mt-2">{m.note}</p>}
          {m && (
            <button type="button" className="link mt-2" onClick={() => read({ of: "monstro", id: t.monster! })}>
              Ler a ficha completa
            </button>
          )}
        </>
      )}
      {(m || t.kind === "npc") && <Tune key={t.id} t={t} />}
      {t.kind !== "objeto" && (
        <div className="mt-6">
          <Conditions tokens={[t]} />
        </div>
      )}
      <PieceActions tokens={[t]} />
      {m && t.size === 1 && (
        <label className="mt-5 flex items-center gap-2 text-sm">
          <span className="label">Aparece para os jogadores como</span>
          <select className="field field-sm w-auto" value={t.look} onChange={(e) => void run({ t: "peca.editar", tokenId: t.id, look: e.target.value as "bau", ...(e.target.value in PROPS ? { name: PROPS[e.target.value as "bau"] } : { name: m.name }) })}>
            <option value={t.monster}>{m.name}</option>
            {PROP_IDS.map((p) => (
              <option key={p} value={p}>
                {PROPS[p]}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}

function Many({ tokens }: { tokens: TokenView[] }) {
  const { run, view, select } = useTable();
  const alive = tokens.filter((t) => t.hp !== undefined);
  return (
    <div className="px-5 py-5">
      <h2 className="text-3xl text-pen">{tokens.length} peças</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {tokens.map((t) => (
          <li key={t.id}>
            <button type="button" className="roll flex w-24 flex-col items-center border-[1.6px] border-grid p-1.5" onClick={() => select([t.id])} title={`Ver só ${t.name}`}>
              {t.doll ? <Cutout of={t.doll} h={58} maxW={80} down={t.down} /> : <Cutout look={t.look} h={58} maxW={80} down={t.down} />}
              <span className="w-full truncate text-center text-sm">{t.name}</span>
              {t.hp !== undefined && (
                <span className="text-sm text-graphite tabular-nums">
                  {t.hp}/{t.maxHp}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      <Heat className="mt-4" tokens={tokens} />
      {alive.length > 0 && (
        <div className="mt-5">
          <p className="label mb-1.5">Dano ou cura em todas</p>
          <HpInput full onDelta={(delta) => void run({ t: "pv", tokenIds: alive.map((t) => t.id), delta })} />
        </div>
      )}
      <div className="mt-6">
        <Conditions tokens={tokens} />
      </div>
      {!view.turn && alive.length > 1 && (
        <Btn className="mt-5" onClick={() => void run({ t: "iniciativa.rolar", tokenIds: alive.map((t) => t.id) })}>
          Rolar iniciativa destas
        </Btn>
      )}
      <PieceActions tokens={tokens} />
    </div>
  );
}

function PieceActions({ tokens }: { tokens: TokenView[] }) {
  const { view, run, select, askTrial } = useTable();
  const heroes = tokens.flatMap((t) => t.charId ?? []);
  const [one] = tokens;
  const able = tokens.filter((t) => t.kind !== "personagem");
  const hidden = able.length > 0 && able.every((t) => t.hidden);
  const blind = able.filter((t) => !t.hidden && t.unseen);
  const covered = blind.length > 0;
  const inDark = covered && blind.every((t) => view.map?.revealed[t.y * view.map.w + t.x] === "1");
  const show = async () => {
    for (const t of able) await run({ t: "peca.editar", tokenId: t.id, hidden: !hidden });
  };
  return (
    <div className="mt-5">
      {tokens.length === 1 && !one!.charId && <Torch t={one!} />}
      <div className="flex flex-wrap gap-2">
        <Join tokens={tokens} />
        {heroes.length > 0 && (
          <Btn small onClick={() => askTrial(heroes)}>
            <Dices size={16} strokeWidth={2.4} /> Pedir teste
          </Btn>
        )}
        {able.length > 0 && (
          <Btn small look={hidden ? "main" : "plain"} onClick={() => void show()}>
            {hidden ? "Mostrar aos jogadores" : "Esconder dos jogadores"}
          </Btn>
        )}
        <Btn small look="red" onClick={() => void run({ t: "peca.tirar", tokenIds: tokens.map((t) => t.id) }).then((ok) => ok && select([]))}>
          Tirar do mapa
        </Btn>
      </div>
      {covered && <p className="mt-2 text-sm text-graphite">{inDark ? "Está no breu: ninguém do grupo enxerga até ali." : "Está numa área que os jogadores ainda não viram."}</p>}
    </div>
  );
}
