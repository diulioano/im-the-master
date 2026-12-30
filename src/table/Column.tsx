/** O fichário à direita: uma folha só, com orelhas. */
import { useState, type ReactNode } from "react";
import { Trash2 } from "lucide-react";
import { signed, withMod } from "../../shared/dice";
import { cellsToCover, roomRevealed } from "../../shared/map";
import { CONDITIONS, CONDITION_IDS, PROPS, PROP_IDS, classOf, monsterOf, raceOf, type ConditionId } from "../../shared/srd";
import type { SheetView, TokenView } from "../../shared/view";
import { Btn, Cutout, Paper } from "../ui/kit";
import { useDraft, useTable } from "./ctx";
import { Diary } from "./Log";
import { HpBar, HpInput, Sheet, type FullSheet } from "./Sheet";

export type Tab = "um" | "dois" | "diario";

export function Column({ tab, setTab, onMake, onEdit, place }: { tab: Tab; setTab: (t: Tab) => void; onMake: () => void; onEdit: (s: FullSheet) => void; place: (s: SheetView) => void }) {
  const { gm } = useTable();
  const tabs: [Tab, string][] = gm ? [["um", "Selecionada"], ["dois", "Fichas"], ["diario", "Diário"]] : [["um", "Minha ficha"], ["dois", "Grupo"], ["diario", "Diário"]];
  return (
    <div className="flex h-full flex-col">
      <div role="tablist" aria-label="Fichário" className="relative z-10 flex gap-0.5 px-3">
        {tabs.map(([id, name]) => (
          <button key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls="fichario" className="tab" onClick={() => setTab(id)}>
            {name}
          </button>
        ))}
      </div>
      <Paper seed={gm ? 81 : 82} className="min-h-0 flex-1">
        <div id="fichario" role="tabpanel" aria-labelledby={`tab-${tab}`} className={`h-full ${tab === "diario" ? "" : "overflow-y-auto"}`} key={tab}>
          {tab === "diario" ? <Diary /> : gm ? tab === "um" ? <Selected onEdit={onEdit} /> : <Sheets onMake={onMake} onEdit={onEdit} place={place} /> : tab === "um" ? <Mine onMake={onMake} onEdit={onEdit} /> : <Party />}
        </div>
      </Paper>
    </div>
  );
}

/* ---------- jogador ---------- */

function Mine({ onMake, onEdit }: { onMake: () => void; onEdit: (s: FullSheet) => void }) {
  const { view } = useTable();
  const mine = view.sheets.find((s): s is FullSheet => s.full && s.ownerId === view.you.userId);
  if (mine) return <Sheet sheet={mine} onEdit={() => onEdit(mine)} />;
  return (
    <div className="flex flex-col items-start gap-4 p-6">
      <div className="flex w-full items-end justify-center gap-1 border-[2px] border-dashed border-pen-soft bg-paper-2 px-2 pt-6">
        <Cutout of={{ name: "a", race: "meioorc", cls: "clerigo", level: 1, color: "#43a047" }} h={120} />
        <Cutout of={{ name: "c", race: "gnomo", cls: "ladino", level: 1, color: "#7a4fd0" }} h={92} />
        <Cutout of={{ name: "b", race: "tiefling", cls: "bruxo", level: 1, color: "#f08a24" }} h={118} />
      </div>
      <h2 className="text-3xl text-pen">Quem você vai ser?</h2>
      <p>Escolha raça e classe pela figura. PV, CA, perícias e ataques o site calcula.</p>
      <Btn look="main" onClick={onMake}>
        Recortar personagem
      </Btn>
    </div>
  );
}

function Party() {
  const { view, online } = useTable();
  const [open, setOpen] = useState<string | null>(null);
  const others = view.sheets.filter((s) => s.ownerId !== view.you.userId);
  const shown = others.find((s): s is FullSheet => s.full && s.id === open);
  if (shown) return <Opened onBack={() => setOpen(null)}><Sheet sheet={shown} /></Opened>;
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
  const body = (
    <>
      <span className="grid w-16 shrink-0 place-items-end justify-items-center">
        <Cutout of={c} h={74} maxW={64} down={s.full && s.data.hp === 0} />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block font-title text-2xl leading-tight text-pen">{c.name}</span>
        <span className="block leading-tight">
          {raceOf(c.race).name}, {classOf(c.cls).name.toLowerCase()} nível {c.level}
        </span>
        <span className="block text-sm text-graphite">
          {s.owner}
          {online ? "" : ", fora agora"}
        </span>
      </span>
    </>
  );
  return (
    <li className="border-b border-grid pb-3">
      {onOpen ? (
        <button type="button" className="roll flex w-full items-end gap-3 p-1" onClick={onOpen}>
          {body}
        </button>
      ) : (
        <div className="flex items-end gap-3 p-1">{body}</div>
      )}
      {children}
    </li>
  );
}

/* ---------- mestre ---------- */

function Sheets({ onMake, onEdit, place }: { onMake: () => void; onEdit: (s: FullSheet) => void; place: (s: SheetView) => void }) {
  const { view, online, run } = useTable();
  const [open, setOpen] = useState<string | null>(null);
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
              <div className="mt-2 flex items-center gap-2 pl-20">
                {!on && view.map && (
                  <Btn small onClick={() => place(s)}>
                    Pôr no mapa
                  </Btn>
                )}
                {orphan && (
                  <Btn small look="red" onClick={() => void run({ t: "ficha.apagar", sheetId: s.id })}>
                    Recolher ficha
                  </Btn>
                )}
              </div>
            </SheetCard>
          );
        })}
      </ul>
      <Btn className="mt-5" onClick={onMake}>
        Recortar personagem
      </Btn>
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
          <div className="mt-4">
            <Conditions tokens={[one]} />
            <PieceActions tokens={[one]} />
          </div>
        }
      />
    );
  if (one) return <Piece key={one.id} t={one} />;
  if (selection.length) return <Many tokens={selection} />;
  return <Overview />;
}

/** Nada selecionado: as salas do mapa e o começo de um combate. */
function Overview() {
  const { view, run, setTool, tool } = useTable();
  const { map } = view;
  const present = view.tokens.filter((t) => t.kind !== "objeto" && !t.unseen && !(t.look in PROPS));
  if (!map)
    return (
      <div className="p-6">
        <h2 className="text-3xl text-pen">Mesa sem mapa</h2>
        <p className="mt-2">Abra o menu de mapas, no alto, e comece uma folha nova.</p>
      </div>
    );
  return (
    <div className="px-5 py-5">
      <p className="text-graphite">Clique numa peça para ver vida, ataques e condições. Com Shift, junte várias.</p>
      <h2 className="mt-5 mb-1 text-[1.6rem] text-pen">Salas deste mapa</h2>
      {map.rooms.length === 0 && <p>Nenhuma ainda. Marque uma sala e ela pode ser revelada com um clique.</p>}
      <ul>
        {map.rooms.map((r) => {
          const open = roomRevealed(map, r);
          return (
            <li key={r.id} className="flex items-center gap-2 border-b border-grid py-1.5">
              <span className="min-w-0 flex-1 truncate font-semibold">{r.name}</span>
              <Btn
                small
                aria-pressed={open}
                onClick={() => {
                  const cells = open ? cellsToCover(map, r) : r.cells;
                  if (cells.length) void run({ t: "nevoa", mapId: map.id, cells, revealed: !open });
                }}
              >
                {open ? "Cobrir" : "Revelar"}
              </Btn>
              <button type="button" className="grid size-8 place-items-center text-pen-soft hover:text-red" aria-label={`Apagar a marcação da sala ${r.name}`} title="Apagar a marcação (o desenho fica)" onClick={() => void run({ t: "sala.apagar", mapId: map.id, roomId: r.id })}>
                <Trash2 size={16} strokeWidth={2.4} />
              </button>
            </li>
          );
        })}
      </ul>
      <Btn small className="mt-3" aria-pressed={tool.kind === "laco"} onClick={() => setTool(tool.kind === "laco" ? { kind: "mover" } : { kind: "laco", brush: 2 })}>
        Marcar sala nova
      </Btn>

      <h2 className="mt-7 mb-1 text-[1.6rem] text-pen">Combate</h2>
      {view.turn ? (
        <p>
          Rodada {view.turn.round}. A ordem está no alto do mapa; <kbd className="font-hand font-semibold text-pen">N</kbd> passa a vez.
        </p>
      ) : (
        <>
          <p className="mb-3">
            {present.length ? `Entram ${present.length === 1 ? "1 criatura" : `as ${present.length} criaturas`} que os jogadores estão vendo. Para escolher outras, selecione antes.` : "Nenhuma criatura à vista dos jogadores."}
          </p>
          <Btn disabled={!present.length || !view.maps.some((m) => m.active && m.id === map.id)} onClick={() => void run({ t: "iniciativa.rolar", tokenIds: present.map((t) => t.id) })}>
            Rolar iniciativa
          </Btn>
        </>
      )}
    </div>
  );
}

function Piece({ t }: { t: TokenView }) {
  const { run, roll } = useTable();
  const name = useDraft(t.name, (v) => (v.trim() ? run({ t: "peca.editar", tokenId: t.id, name: v }) : Promise.resolve(true)));
  const m = t.monster ? monsterOf(t.monster) : null;
  const disguised = m && t.look !== t.monster;
  return (
    <div className="px-5 pt-5 pb-8">
      <div className="flex items-end gap-4">
        <span className="grid min-w-24 shrink-0 place-items-center">
          <Cutout look={t.look} h={118} maxW={130} down={t.down} />
        </span>
        <div className="min-w-0 flex-1">
          <input className="w-full border-b-[1.6px] border-dashed border-pen-soft bg-transparent font-title text-[2rem] leading-tight text-pen" aria-label="Nome da peça" maxLength={40} {...name} />
          {m && (
            <p className="mt-1">
              {disguised && `${m.name} disfarçado. `}CA <strong>{m.ac}</strong> · anda {m.speed} · ND {m.cr}
            </p>
          )}
        </div>
      </div>
      {t.hp !== undefined && t.maxHp && (
        <section className="mt-5" aria-label="Pontos de vida">
          <div className="flex items-end justify-between gap-3">
            <p className="leading-none">
              <span className="font-title text-5xl font-black text-pen">{t.hp}</span>
              <span className="text-xl text-graphite"> / {t.maxHp} PV</span>
            </p>
            <HpInput onDelta={(delta) => void run({ t: "pv", tokenIds: [t.id], delta })} />
          </div>
          <div className="mt-2">
            <HpBar hp={t.hp} maxHp={t.maxHp} />
          </div>
        </section>
      )}
      {m && (
        <>
          <h3 className="mt-6 mb-1 text-[1.45rem] text-pen">Ataques</h3>
          <ul>
            {m.attacks.map((k) => (
              <li key={k.name} className="flex items-center gap-1.5 border-b border-grid py-1">
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="font-semibold">{k.name}</span>
                  <span className="block text-sm text-graphite">{k.type}</span>
                </span>
                <Btn small title="Rolar o ataque" onClick={() => roll({ formula: withMod("1d20", k.hit), label: `Ataque com ${k.name}`, tokenId: t.id })}>
                  {signed(k.hit)}
                </Btn>
                <Btn small title="Rolar o dano" onClick={() => roll({ formula: k.dmg, label: `Dano de ${k.name}`, tokenId: t.id })}>
                  {k.dmg}
                </Btn>
                <Btn small className="!px-2" title="Dano crítico: o dobro dos dados" aria-label={`Dano crítico de ${k.name}`} onClick={() => roll({ formula: k.dmg, label: `Dano crítico de ${k.name}`, tokenId: t.id, crit: true })}>
                  ×2
                </Btn>
              </li>
            ))}
          </ul>
          {m.note && <p className="mt-2">{m.note}</p>}
        </>
      )}
      {t.kind !== "objeto" && (
        <div className="mt-6">
          <Conditions tokens={[t]} />
        </div>
      )}
      <PieceActions tokens={[t]} />
      {m && (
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
      {alive.length > 0 && (
        <div className="mt-5">
          <p className="label mb-1.5">Dano ou cura em todas</p>
          <HpInput onDelta={(delta) => void run({ t: "pv", tokenIds: alive.map((t) => t.id), delta })} />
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

export function Conditions({ tokens }: { tokens: TokenView[] }) {
  const { run } = useTable();
  const able = tokens.filter((t) => t.kind !== "objeto");
  const all = (c: ConditionId) => able.length > 0 && able.every((t) => t.conditions.includes(c));
  const toggle = async (c: ConditionId) => {
    const on = !all(c);
    for (const t of able) if (t.conditions.includes(c) !== on) await run({ t: "peca.editar", tokenId: t.id, conditions: on ? [...t.conditions, c] : t.conditions.filter((x) => x !== c) });
  };
  if (!able.length) return null;
  return (
    <fieldset>
      <legend className="label mb-1.5">Condições</legend>
      <div className="flex flex-wrap gap-1">
        {CONDITION_IDS.map((c) => (
          <button key={c} type="button" aria-pressed={all(c)} onClick={() => void toggle(c)} className={`min-h-7 rounded-[3px] border-[1.4px] px-2 text-sm ${all(c) ? "border-pen bg-marker font-semibold text-pen" : "border-grid hover:border-pen-soft"}`}>
            {CONDITIONS[c]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function PieceActions({ tokens }: { tokens: TokenView[] }) {
  const { run, select } = useTable();
  const able = tokens.filter((t) => t.kind !== "personagem");
  const hidden = able.length > 0 && able.every((t) => t.hidden);
  const covered = able.some((t) => !t.hidden && t.unseen);
  const show = async () => {
    for (const t of able) await run({ t: "peca.editar", tokenId: t.id, hidden: !hidden });
  };
  return (
    <div className="mt-5">
      <div className="flex flex-wrap gap-2">
        {able.length > 0 && (
          <Btn small look={hidden ? "main" : "plain"} onClick={() => void show()}>
            {hidden ? "Mostrar aos jogadores" : "Esconder dos jogadores"}
          </Btn>
        )}
        <Btn small look="red" onClick={() => void run({ t: "peca.tirar", tokenIds: tokens.map((t) => t.id) }).then((ok) => ok && select([]))}>
          Tirar do mapa
        </Btn>
      </div>
      {covered && <p className="mt-2 text-sm text-graphite">Está numa área que os jogadores ainda não viram.</p>}
    </div>
  );
}
