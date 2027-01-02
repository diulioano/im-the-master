import { useState } from "react";
import { roomRevealed, type Room } from "../../shared/map";
import { waitsAt } from "../../shared/stairs";
import type { StairView, TokenView } from "../../shared/view";
import { Btn } from "../ui/kit";
import { useTable } from "./ctx";
import { Slip } from "./Notices";

const names = new Intl.ListFormat("pt-BR");
const label = (s: StairView): string => (s.room && s.room !== s.name ? `${s.name} (${s.room})` : s.name);

/** Aonde a escada leva, e o botão que passa o grupo inteiro de uma vez. */
export function StairLink({ t }: { t: TokenView }) {
  const { view, run } = useTable();
  const here = view.stairs.find((s) => s.id === t.id);
  if (!here) return null;
  const others = view.stairs.filter((s) => s.id !== t.id);
  const party = view.tokens.some((q) => q.kind === "personagem");
  // As deste mapa primeiro: é quase sempre uma delas.
  const maps = [...view.maps].sort((a, b) => Number(b.id === here.mapId) - Number(a.id === here.mapId));
  return (
    <div className="grid gap-2">
      {others.length ? (
        <label className="grid gap-1 text-sm">
          <span className="font-hand font-semibold text-pen">Sai em</span>
          <select className="field field-sm" value={here.to ?? ""} onChange={(e) => void run({ t: "escada.ligar", tokenId: t.id, to: e.target.value || null })}>
            <option value="">Lugar nenhum</option>
            {maps.map((m) => {
              const inside = others.filter((s) => s.mapId === m.id);
              return inside.length ? (
                <optgroup key={m.id} label={m.name}>
                  {inside.map((s) => (
                    <option key={s.id} value={s.id}>
                      {label(s)}
                    </option>
                  ))}
                </optgroup>
              ) : null;
            })}
          </select>
        </label>
      ) : (
        <p className="text-sm text-graphite">Ponha outra escada para ligar as duas.</p>
      )}
      {here.to && party && (
        <Btn small look="main" onClick={() => void run({ t: "escada.grupo", tokenId: t.id })}>
          Levar o grupo
        </Btn>
      )}
    </div>
  );
}

/**
 * Alguém passou por uma escada e caiu numa sala coberta, ou parou numa que sai em outro mapa.
 * Os dois dependem do mestre. Quem joga, enquanto isso, está olhando para um papel em branco.
 */
export function StairOffer({ show }: { show: (r: Room) => void }) {
  const { view, gm, run } = useTable();
  const [settled, setSettled] = useState<ReadonlySet<string>>(new Set());
  const { map, tokens, stairs } = view;
  const lost = !gm && map ? tokens.find((t) => t.mine && map.revealed[t.y * map.w + t.x] !== "1") : undefined;
  if (lost) {
    const key = `${lost.id} ${lost.x},${lost.y}`;
    return settled.has(key) ? null : (
      <Slip key={key} seed={39} onDone={() => setSettled(new Set([...settled, key]))}>
        <span>
          <strong className="text-pen">{lost.name}</strong> está num lugar que o mestre ainda não mostrou.
        </span>
      </Slip>
    );
  }
  if (!gm || !map || !view.maps.some((m) => m.active && m.id === map.id)) return null;
  const heroes = tokens.filter((t) => t.kind === "personagem");
  const linked = stairs.flatMap((s) => {
    const [at, exit] = [tokens.find((t) => t.id === s.id), stairs.find((q) => q.id === s.to)];
    return at && exit ? [{ at, exit }] : [];
  });

  for (const { at, exit } of linked) {
    const waiting = exit.mapId === map.id ? [] : heroes.filter((h) => h.x === at.x && h.y === at.y);
    const key = `${at.id} ${waiting.map((h) => h.id).join()}`;
    if (!waiting.length || settled.has(key)) continue;
    const onDone = () => setSettled(new Set([...settled, key]));
    return (
      <Slip key={key} seed={37} onDone={onDone}>
        <span>
          <strong className="text-pen">{names.format(waiting.map((h) => h.name))}</strong> foi {waitsAt(at.look)}, que sai em <strong className="text-pen">{view.maps.find((m) => m.id === exit.mapId)?.name}</strong>.
        </span>
        <Btn small look="main" onClick={() => void run({ t: "escada.grupo", tokenId: at.id })}>
          Levar o grupo
        </Btn>
        <button type="button" className="link text-sm" onClick={onDone}>
          Agora não
        </button>
      </Slip>
    );
  }

  const near = (h: TokenView) => linked.some(({ at }) => Math.max(Math.abs(at.x - h.x), Math.abs(at.y - h.y)) <= 2);
  const blind = heroes.filter((h) => map.revealed[h.y * map.w + h.x] !== "1" && near(h));
  for (const room of map.rooms) {
    const inside = blind.filter((h) => room.cells.includes(h.y * map.w + h.x));
    const key = `${room.id} ${inside.map((h) => h.id).join()}`;
    if (!inside.length || roomRevealed(map, room) || settled.has(key)) continue;
    const onDone = () => setSettled(new Set([...settled, key]));
    return (
      <Slip key={key} seed={38} onDone={onDone}>
        <span>
          <strong className="text-pen">{names.format(inside.map((h) => h.name))}</strong> {inside.length === 1 ? "chegou" : "chegaram"} pela escada, e a sala está coberta. Revelar:
        </span>
        <Btn small look="main" onClick={() => show(room)}>
          {room.name}
        </Btn>
        <button type="button" className="link text-sm" onClick={onDone}>
          Deixar coberto
        </button>
      </Slip>
    );
  }
  return null;
}
