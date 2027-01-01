/** As áreas que ficam no mapa: o bilhete preso à etiqueta, o papel da que acabou e a ferramenta do mestre. */
import { forwardRef, useState } from "react";
import { isCentered } from "../../shared/aim";
import { EFFECT_KINDS, EFFECT_STYLE, guessEffectKind, type EffectKind } from "../../shared/effects";
import { formatMeters } from "../../shared/map";
import type { Area } from "../../shared/srd";
import type { ZoneView } from "../../shared/view";
import type { Tool } from "../board/board";
import { Btn, Paper } from "../ui/kit";
import { SIZES } from "./Attacks";
import { useDraft, useTable } from "./ctx";
import { insideOf } from "./hand";
import { Slip } from "./Notices";
import { Panel } from "./Ruler";

const Dot = ({ kind }: { kind: EffectKind }) => <i aria-hidden className="inline-block size-2.5 shrink-0 rounded-full border border-pen" style={{ background: EFFECT_STYLE[kind].color }} />;
const roundsText = (n: number): string => (n === 1 ? "1 rodada" : `${n} rodadas`);
const names = new Intl.ListFormat("pt-BR");

/** Preso à etiqueta da área escolhida. Quem joga abre o da magia que lançou; o mestre, qualquer um. */
export const ZoneBalloon = forwardRef<HTMLDivElement, { zone: ZoneView }>(function ZoneBalloon({ zone: z }, ref) {
  const { view, gm, run, select } = useTable();
  const name = useDraft(z.name, (v) => (v.trim() ? run({ t: "area.editar", zoneId: z.id, name: v.trim() }) : Promise.resolve(true)));
  const inside = insideOf(view, z);
  const host = view.tokens.find((t) => t.id === z.on);
  const holder = z.focus && !z.end ? view.tokens.find((t) => t.focus?.spell === z.focus) : undefined;
  const count = (rounds: number | null) => void run({ t: "area.editar", zoneId: z.id, rounds });
  return (
    <div ref={ref} className="pointer-events-auto absolute top-0 left-0 z-20 will-change-transform" style={{ visibility: "hidden" }}>
      <Paper seed={95} className="w-60 px-3 py-2.5" role="group" aria-label={`Área ${z.name}`}>
        <label className="flex items-center gap-2">
          <Dot kind={z.kind} />
          <input className="field field-sm min-w-0 font-hand font-semibold text-pen" aria-label="Nome da área" maxLength={60} autoComplete="off" {...name} />
        </label>
        <div className="mt-1.5 flex items-center justify-between gap-2 text-sm" title="Uma rodada passa a cada volta do combate. Fora dele, ninguém conta.">
          {z.left === undefined ? (
            <>
              <span>Sem prazo.</span>
              <button type="button" className="link" onClick={() => count(10)}>
                Contar rodadas
              </button>
            </>
          ) : (
            <>
              <span className="flex items-center gap-1.5">
                <Btn small icon disabled={z.left < 2} aria-label="Uma rodada a menos" onClick={() => count(z.left! - 1)}>
                  −
                </Btn>
                <span className={`min-w-[74px] text-center font-semibold tabular-nums ${z.left ? "" : "text-red"}`}>{z.left ? roundsText(z.left) : "acabou"}</span>
                <Btn small icon disabled={z.left > 99} aria-label="Uma rodada a mais" onClick={() => count(z.left! + 1)}>
                  +
                </Btn>
              </span>
              <button type="button" className="link" onClick={() => count(null)}>
                Sem prazo
              </button>
            </>
          )}
        </div>
        {(host || holder || z.end === "foco") && (
          <p className="mt-1.5 text-sm leading-snug text-graphite">
            {host && `Anda junto com ${host.name}. `}
            {z.end === "foco" ? "Ninguém se concentra mais nela." : holder && `Dura enquanto ${holder.name} se concentra.`}
          </p>
        )}
        <p className="mt-1.5 text-sm leading-snug">
          {inside.length ? (
            <>
              Dentro: <strong>{names.format(inside.map((t) => t.name))}</strong>.{" "}
              {gm && (
                <button type="button" className="link" title="Escolhe todos, para tirar PV ou pôr uma condição de uma vez" onClick={() => select(inside.map((t) => t.id))}>
                  Selecionar
                </button>
              )}
            </>
          ) : (
            <span className="text-graphite">Ninguém dentro.</span>
          )}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <Btn small look="red" title="Delete" onClick={() => void run({ t: "area.tirar", zoneIds: [z.id] })}>
            Apagar
          </Btn>
          {gm && (
            <button type="button" className="link text-sm" onClick={() => void run({ t: "area.editar", zoneId: z.id, hidden: !z.hidden })}>
              {z.hidden ? "Mostrar aos jogadores" : "Esconder"}
            </button>
          )}
          {z.end === "foco" && <Keep id={z.id} />}
        </div>
        {!host && <p className="mt-1.5 text-xs text-graphite">Arraste a etiqueta para mudar de lugar.</p>}
      </Paper>
    </div>
  );
});

/** A mesa decidiu que ela fica: sai o prazo e sai quem a segurava. */
function Keep({ id }: { id: string }) {
  const { run } = useTable();
  return (
    <button type="button" className="link text-sm" onClick={() => void run({ t: "area.editar", zoneId: id, free: true })}>
      Deixar no mapa
    </button>
  );
}

/** O prazo acabou ou a concentração caiu: o site avisa, e quem apaga é quem lançou ou o mestre. */
export function ZoneCalls() {
  const { view } = useTable();
  return view.zones.map((z) => z.end && <Ended key={`${z.id}${z.end}`} z={z} />);
}
function Ended({ z }: { z: ZoneView }) {
  const { run } = useTable();
  const [later, setLater] = useState(false);
  if (later) return null;
  return (
    <Slip seed={37} called={`${z.name} acabou`} onDone={() => setLater(true)}>
      <span>
        <strong className="text-pen">{z.name}</strong> {z.end === "tempo" ? "chegou ao fim das rodadas" : "perdeu a concentração"}, e ainda está no mapa.
      </span>
      <Btn small look="main" onClick={() => void run({ t: "area.tirar", zoneIds: [z.id] })}>
        Apagar
      </Btn>
      <Keep id={z.id} />
    </Slip>
  );
}

/* ---------- a ferramenta ---------- */

/** A área que o mestre está para pôr. `kind` vazio: a cor sai do nome. */
export type ZoneDraft = { name: string; kind: EffectKind | ""; area: Area; rounds: number | null; hidden: boolean };
export const ZONE_DRAFT: ZoneDraft = { name: "", kind: "", area: { shape: "circulo", size: 6 }, rounds: null, hidden: false };
export const lookOf = (d: ZoneDraft): EffectKind => d.kind || guessEffectKind(d.name);
export const zoneTool = (d: ZoneDraft): Tool => ({ kind: "area", area: d.area, look: lookOf(d) });
/** Sem nome, vale o do efeito: pôr no mapa não pode esperar por um campo. */
export const zoneNamed = (d: ZoneDraft): string => d.name.trim() || EFFECT_STYLE[lookOf(d)].label;

const SHAPES: [Area["shape"], string][] = [
  ["circulo", "Círculo"],
  ["quadrado", "Quadrado"],
  ["cone", "Cone"],
  ["linha", "Linha"],
];

type PanelProps = { draft: ZoneDraft; setDraft: (d: ZoneDraft) => void; onPick: (zoneId: string) => void; onClose: () => void; onUndo?: (() => void) | undefined };
export function ZonePanel({ draft: d, setDraft, onPick, onClose, onUndo }: PanelProps) {
  const { view, run } = useTable();
  const set = (part: Partial<ZoneDraft>) => setDraft({ ...d, ...part });
  return (
    <Panel title="Área" onClose={onClose}>
      <div className="fade-down -mr-2 min-h-0 overflow-y-auto pr-2">
        <input className="field field-sm" aria-label="Nome da área" placeholder="Névoa, óleo em chamas…" maxLength={60} autoComplete="off" value={d.name} onChange={(e) => set({ name: e.target.value })} />
        <div className="mt-2 grid grid-cols-2 gap-1.5" role="group" aria-label="Forma">
          {SHAPES.map(([shape, label]) => (
            <Btn key={shape} small aria-pressed={d.area.shape === shape} onClick={() => set({ area: { ...d.area, shape } })}>
              {label}
            </Btn>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2">
          <label>
            <span className="label text-sm">{d.area.shape === "circulo" ? "Raio" : d.area.shape === "quadrado" ? "Lado" : "Tamanho"}</span>
            <select className="field field-sm" value={d.area.size} onChange={(e) => set({ area: { ...d.area, size: Number(e.target.value) } })}>
              {SIZES.map((s) => (
                <option key={s} value={s}>
                  {formatMeters(s)}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label text-sm">Dura</span>
            <select className="field field-sm" value={d.rounds ?? ""} onChange={(e) => set({ rounds: e.target.value ? Number(e.target.value) : null })}>
              <option value="">Sem prazo</option>
              {[1, 2, 3, 5, 10].map((n) => (
                <option key={n} value={n}>
                  {roundsText(n)}
                </option>
              ))}
            </select>
          </label>
          <label className="col-span-2">
            <span className="label flex items-center gap-1.5 text-sm">
              Parece <Dot kind={lookOf(d)} />
            </span>
            <select className="field field-sm" value={d.kind} onChange={(e) => set({ kind: e.target.value as EffectKind | "" })}>
              <option value="">Pelo nome ({EFFECT_STYLE[guessEffectKind(d.name)].label})</option>
              {EFFECT_KINDS.map((k) => (
                <option key={k} value={k}>
                  {EFFECT_STYLE[k].label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="mt-2 flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 accent-pen" checked={d.hidden} onChange={(e) => set({ hidden: e.target.checked })} />
          Entra escondida
        </label>
        <p className="mt-2 text-sm text-graphite">{isCentered(d.area) ? "Clique no mapa para pôr. Depois, arraste pela etiqueta." : "Aperte no mapa, ou numa criatura, de onde ela sai, e arraste para onde vai."}</p>
        {view.zones.length > 0 && (
          <section aria-label="Áreas neste mapa" className="mt-3">
            <h3 className="text-xl text-pen">Neste mapa</h3>
            <ul>
              {view.zones.map((z) => (
                <li key={z.id} className="flex items-center gap-2 border-b border-grid py-1 text-sm">
                  <Dot kind={z.kind} />
                  <button type="button" className="min-w-0 flex-1 truncate text-left font-semibold hover:underline" onClick={() => onPick(z.id)}>
                    {z.name}
                    {z.hidden && <span className="font-normal text-graphite"> (escondida)</span>}
                  </button>
                  {z.end ? <span className="shrink-0 text-red">acabou</span> : z.left !== undefined && <span className="shrink-0 text-graphite">{roundsText(z.left)}</span>}
                  <button type="button" className="link shrink-0" aria-label={`Apagar ${z.name}`} onClick={() => void run({ t: "area.tirar", zoneIds: [z.id] })}>
                    Apagar
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        <button type="button" className="link mt-3 w-fit text-sm disabled:text-graphite disabled:no-underline" disabled={!onUndo} onClick={onUndo} title="Ctrl+Z">
          Desfazer
        </button>
      </div>
    </Panel>
  );
}
