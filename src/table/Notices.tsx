/** Papéis que aparecem no alto do mapa por um motivo só e somem sozinhos ou num clique. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Swords, X } from "lucide-react";
import { magicOf } from "../../shared/classes";
import { deathState } from "../../shared/life";
import { roomsAtDoor, type Room } from "../../shared/map";
import type { LogView, SheetView, Signal, TokenView } from "../../shared/view";
import { Btn, Paper } from "../ui/kit";
import { useTable } from "./ctx";
import { inDark } from "./hand";
import { useRead } from "./Letters";

/** A mesa fechou a porta: convite retirado, sessão vencida ou mesa apagada. */
export const Ousted = ({ reason, onLeave }: { reason: string | undefined; onLeave: (() => void) | undefined }) => (
  <main className="desk grid h-full place-items-center p-4">
    <Paper seed={13} className="max-w-md p-7">
      <h1 className="mb-2 text-3xl text-pen">Você saiu da mesa</h1>
      <p className="mb-5">{reason}</p>
      <Btn look="main" onClick={onLeave}>
        Ir para as mesas
      </Btn>
    </Paper>
  </main>
);

export const CloseX = ({ onClick, label = "Dispensar" }: { onClick: () => void; label?: string }) => (
  <button type="button" aria-label={label} title={label} onClick={onClick} className="grid size-7 shrink-0 place-items-center text-pen hover:text-red">
    <X size={17} strokeWidth={2.6} />
  </button>
);

/** `called`: o nome na beirada do monte. Com ele, o papel pode esperar embaixo; sem ele, fica sempre à vista. */
export function Slip({ seed, ms, called, onDone, children }: { seed: number; ms?: number; called?: string; onDone: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!ms) return;
    const t = setTimeout(onDone, ms);
    return () => clearTimeout(t);
  }, []);
  return (
    <Paper {...(called ? { "data-called": called } : { "data-keep": true })} seed={seed} className="animate-drop-in pointer-events-auto flex items-center gap-2 px-4 py-2" role="status">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">{children}</div>
      <CloseX onClick={onDone} />
    </Paper>
  );
}

/** O engano se percebe na hora. Depois disto, o diário ainda desfaz. */
export function HpUndo({ lines, onDone }: { lines: LogView[]; onDone: () => void }) {
  const { undoHp } = useTable();
  const [one] = lines;
  const n = Math.abs(one!.delta ?? 0);
  return (
    <Slip seed={(n % 40) + 3} ms={10_000} onDone={onDone}>
      <span>
        {lines.length > 1 && one!.kind === "descanso" ? (
          `${lines.length} personagens: ${one!.text.includes("longo") ? "descanso longo" : "descanso curto"}.`
        ) : lines.length === 1 ? (
          <>
            <strong className="text-pen">{one!.who}</strong> {one!.text}
          </>
        ) : (
          `${lines.every((l) => l.delta === one!.delta) ? `${n} de ` : ""}${one!.delta! < 0 ? "dano" : "cura"} em ${lines.length} peças.`.replace(/^./, (c) => c.toUpperCase())
        )}
      </span>
      <Btn small onClick={() => undoHp(lines.map((l) => l.id))} title="Ctrl+Z">
        Desfazer
      </Btn>
    </Slip>
  );
}

/** "Encerrar" mora embaixo de "Próximo", e o Delete tira a peça sem perguntar. Em vez de travar o mestre, o site devolve. */
export function GoneUndo({ what, onUndo, onDone }: { what: string; onUndo: () => void; onDone: () => void }) {
  return (
    <Slip seed={(what.length % 40) + 5} ms={10_000} onDone={onDone}>
      <span>{what}</span>
      <Btn small onClick={onUndo} title="Ctrl+Z">
        Desfazer
      </Btn>
    </Slip>
  );
}

const names = new Intl.ListFormat("pt-BR");
/**
 * Ficha pronta não põe ninguém no mapa: quem põe é o mestre. Sem este papel, ele não sabia que
 * alguém esperava, e quem joga achava que já tinha entrado. Peça que já esteve aqui e saiu não chama de novo.
 */
export function Arrivals({ off, place }: { off: boolean; place: (list: SheetView[]) => void }) {
  const { view, gm } = useTable();
  const { map, tokens, sheets, you, table } = view;
  const [settled, setSettled] = useState<ReadonlySet<string>>(new Set());
  const spot = (s: SheetView) => `${map?.id} ${s.id}`;
  const settle = (list: SheetView[]) => setSettled((old) => (list.every((s) => old.has(spot(s))) ? old : new Set([...old, ...list.map(spot)])));
  const here = (s: SheetView) => tokens.some((t) => t.charId === s.id);
  useEffect(() => {
    if (map) settle(sheets.filter(here));
  }, [map?.id, tokens, sheets]);

  const onTable = gm ? view.maps.some((m) => m.active && m.id === map?.id) : you.role === "jogador";
  if (off || !map || !onTable) return null;
  const players = new Set(gm ? table.members.filter((m) => m.role === "jogador").map((m) => m.userId) : [you.userId]);
  // Quem já tem uma ficha neste mapa não está esperando: a outra é a reserva.
  const playing = new Set(sheets.filter(here).map((s) => s.ownerId));
  const out = sheets.filter((s) => players.has(s.ownerId) && !playing.has(s.ownerId) && !settled.has(spot(s)) && !(s.death && deathState(s.death) === "morto"));
  if (!out.length) return null;
  const one = out.length === 1;
  return (
    <Slip seed={61} called={one ? `${out[0]!.data.name} fora do mapa` : `${out.length} fora do mapa`} onDone={() => settle(out)}>
      <span>
        <strong className="text-pen">{names.format(out.map((s) => s.data.name))}</strong> ainda não {one ? "está" : "estão"} neste mapa.{gm ? "" : " Quem põe é o mestre."}
      </span>
      {gm && (
        <Btn small look="main" onClick={() => place(out)}>
          {one ? "Pôr no mapa" : `Pôr os ${out.length} no mapa`}
        </Btn>
      )}
    </Slip>
  );
}

/** Quem acabou de sentar e ainda não tem ficha. No celular o caderno começa fechado, e nada mais dizia por onde começar. */
export function FirstSheet({ off, onMake }: { off: boolean; onMake: (bring?: boolean) => void }) {
  const { view } = useTable();
  const [later, setLater] = useState(false);
  if (off || later || view.you.role !== "jogador" || view.sheets.some((s) => s.ownerId === view.you.userId)) return null;
  return (
    <Slip seed={27} called="Falta o seu personagem" onDone={() => setLater(true)}>
      <span>Falta o seu personagem.</span>
      <Btn small look="main" onClick={() => onMake()}>
        Recortar
      </Btn>
      <button type="button" className="link text-sm" onClick={() => onMake(true)}>
        Já tenho uma ficha
      </button>
    </Slip>
  );
}

/** Quem conjura nasce sem magia nenhuma, e a lista mora três telas abaixo na ficha: a pessoa só descobria na primeira vez de jogar. */
export function FirstSpells({ onPick }: { onPick: (sheetId: string) => void }) {
  const { view } = useTable();
  const mine = view.you.role === "jogador" ? view.sheets.find((s) => s.full && s.ownerId === view.you.userId) : undefined;
  if (!mine?.full || mine.data.spells?.length || !magicOf(mine.data)) return null;
  return <NoSpells key={mine.id} id={mine.id} name={mine.data.name} onPick={() => onPick(mine.id)} />;
}
function NoSpells({ id, name, onPick }: { id: string; name: string; onPick: () => void }) {
  // Tem quem deixe as magias no papel: dispensado uma vez, não volta a cada noite.
  const [later, setLater] = useRead(`mesa:semmagia:${id}`);
  if (later) return null;
  return (
    <Slip seed={33} called={`${name} sem magias`} onDone={() => setLater(Date.now())}>
      <span>
        <strong className="text-pen">{name}</strong> ainda não tem magias.
      </span>
      <Btn small look="main" onClick={onPick}>
        Escolher
      </Btn>
    </Slip>
  );
}

/** A porta abriu: o que tem do outro lado só aparece se o mestre quiser. */
export function DoorOffer({ door, show, onDone }: { door: TokenView; show: (r: Room) => void; onDone: () => void }) {
  const { view } = useTable();
  const rooms = view.map ? roomsAtDoor(view.map, door.x, door.y) : [];
  if (!rooms.length) return null;
  return (
    <Slip seed={52} onDone={onDone}>
      <span>
        <strong className="text-pen">{door.name}</strong> aberta. Revelar:
      </span>
      {rooms.map((r) => (
        <Btn key={r.id} small look={rooms.length === 1 ? "main" : "plain"} onClick={() => (onDone(), show(r))}>
          {r.name}
        </Btn>
      ))}
      <button type="button" className="link text-sm" onClick={onDone}>
        Deixar coberto
      </button>
    </Slip>
  );
}

/** O combate começou sem quem está no breu. Sem este papel, o monstro que o mestre acabou de mostrar sumia da ordem sem explicação. */
export function LeftOut() {
  const { view, gm, run } = useTable();
  const [ids, setIds] = useState<string[]>([]);
  const on = view.turn !== null;
  const last = useRef({ on, map: view.map?.id });
  useEffect(() => {
    const was = last.current;
    last.current = { on, map: view.map?.id };
    // Voltar de outro mapa também acende o combate na tela, mas não é um começo.
    if (!on) setIds([]);
    else if (gm && !was.on && was.map === view.map?.id) setIds(inDark(view).map((t) => t.id));
  }, [on, view.map?.id]);
  const out = gm ? view.tokens.filter((t) => ids.includes(t.id) && !t.hidden && !t.down && !view.turn?.order.some((e) => e.tokenId === t.id)) : [];
  if (!out.length) return null;
  return (
    <Slip seed={44} onDone={() => setIds([])}>
      <span>
        {out.length === 1 ? "Ficou" : "Ficaram"} fora do combate, no breu: <strong className="text-pen">{out.map((t) => t.name).join(", ")}</strong>
      </span>
      <Btn small look="main" onClick={() => void run({ t: "iniciativa.entrar", tokenIds: out.map((t) => t.id) })} title="Rola a iniciativa e entra na ordem. Os jogadores não veem.">
        <Swords size={16} strokeWidth={2.4} /> {out.length === 1 ? "Pôr no combate" : `Pôr os ${out.length} no combate`}
      </Btn>
    </Slip>
  );
}

/** Cada um tem a própria vista: quem apontou pode estar olhando outro canto do mapa. */
export function FarSignal({ signal, go, onDone }: { signal: Signal; go: () => void; onDone: () => void }) {
  return (
    <Slip seed={38} ms={9000} onDone={onDone}>
      <span>
        <strong className="text-pen">{signal.who}</strong> apontou um lugar fora da sua tela.
      </span>
      <Btn small look="main" onClick={() => (onDone(), go())}>
        Ir ver
      </Btn>
    </Slip>
  );
}
