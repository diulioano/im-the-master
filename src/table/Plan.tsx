/** A planta em miniatura: o mapa inteiro num relance, com as salas numeradas. */
import { useEffect, useMemo, useRef } from "react";
import { roomRevealed, type Room, type Terrain } from "../../shared/map";
import type { View } from "../../shared/view";
import { terrainColor } from "../board/textures";
import { hash, ink, line } from "../ink/ink";
import { C } from "../ink/colors";
import { useTable } from "./ctx";

type Map = NonNullable<View["map"]>;

/** O quadrado da sala mais perto do meio dela: em sala em L o meio exato cai fora. */
function heart(m: Map, room: Room): [number, number] {
  const at = room.cells.map((c) => [c % m.w, Math.floor(c / m.w)] as const);
  const mx = at.reduce((s, [x]) => s + x, 0) / at.length;
  const my = at.reduce((s, [, y]) => s + y, 0) / at.length;
  const near = at.reduce((a, b) => (Math.hypot(b[0] - mx, b[1] - my) < Math.hypot(a[0] - mx, a[1] - my) ? b : a), at[0] ?? [0, 0]);
  const inside = at.some(([x, y]) => x === Math.round(mx) && y === Math.round(my));
  return inside ? [mx + 0.5, my + 0.5] : [near[0] + 0.5, near[1] + 0.5];
}

const PIN = { personagem: "#2f6fde", monstro: "#d8262f", npc: "#f2c230", objeto: "#8c94a5" };

export function Plan({ map, width }: { map: Map; width: number }) {
  const { view, selection, toggleRoom } = useTable();
  const ref = useRef<HTMLCanvasElement>(null);
  const k = Math.min(width / map.w, 230 / map.h);
  const [w, h] = [Math.round(map.w * k), Math.round(map.h * k)];
  const hearts = useMemo(() => map.rooms.map((r) => heart(map, r)), [map.rooms, map.w]);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    c.width = w * dpr;
    c.height = h * dpr;
    const ctx = c.getContext("2d")!;
    ctx.scale(dpr, dpr);
    ctx.fillStyle = C.paper;
    ctx.fillRect(0, 0, w, h);
    const drawn = (x: number, y: number) => x >= 0 && y >= 0 && x < map.w && y < map.h && map.terrain[y * map.w + x] !== ".";
    for (let y = 0; y < map.h; y++)
      for (let x = 0; x < map.w; x++) {
        if (!drawn(x, y)) continue;
        ctx.fillStyle = terrainColor(map.terrain[y * map.w + x] as Terrain);
        ctx.fillRect(x * k, y * k, k + 0.6, k + 0.6);
        // Coberto fica hachurado: dá para ver o que falta sem ler a lista.
        if (map.revealed[y * map.w + x] !== "1") {
          ctx.fillStyle = "rgb(27 47 143 / .5)";
          ctx.fillRect(x * k, y * k, k + 0.6, k + 0.6);
        }
      }
    // Contorno a caneta só onde o desenho acaba.
    const o = (seed: number) => ({ color: C.pen, width: 1.5, seed, amp: 0.35 });
    for (let y = 0; y <= map.h; y++)
      for (let x = 0; x <= map.w; x++) {
        if (drawn(x, y) !== drawn(x, y - 1)) ink(ctx, line(x * k, y * k, (x + 1) * k, y * k), o(hash(x, y, 1)));
        if (drawn(x, y) !== drawn(x - 1, y)) ink(ctx, line(x * k, y * k, x * k, (y + 1) * k), o(hash(x, y, 2)));
      }
    for (const t of view.tokens) {
      if (t.kind === "objeto") continue;
      const on = selection.some((s) => s.id === t.id);
      const [cx, cy, r] = [(t.x + t.size / 2) * k, (t.y + t.size / 2) * k, Math.max(3, k * 0.42 * t.size) + (on ? 1.5 : 0)];
      ctx.beginPath();
      // Monstro é losango: um herói de lápis vermelho parecia inimigo.
      if (t.kind === "monstro") {
        const q = r * 1.3;
        ctx.moveTo(cx, cy - q);
        ctx.lineTo(cx + q, cy);
        ctx.lineTo(cx, cy + q);
        ctx.lineTo(cx - q, cy);
        ctx.closePath();
      } else ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = t.doll?.color ?? PIN[t.kind];
      ctx.globalAlpha = t.down ? 0.4 : 1;
      ctx.fill();
      ctx.lineWidth = on ? 3 : 1.4;
      ctx.strokeStyle = on ? C.marker : C.pen;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    map.rooms.forEach((r, i) => {
      const [x, y] = hearts[i]!;
      const open = roomRevealed(map, r);
      ctx.beginPath();
      ctx.arc(x * k, y * k, 9.5, 0, Math.PI * 2);
      ctx.fillStyle = open ? C.marker : C.paper;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = C.pen;
      ctx.stroke();
      ctx.fillStyle = C.pen;
      ctx.font = '700 12.5px "Shantell Sans Variable", sans-serif';
      ctx.fillText(String(i + 1), x * k, y * k + 1);
    });
  }, [map, view.tokens, selection, w, h, k, hearts]);

  // Botão fora da ordem do Tab: é o atalho do mouse; a lista logo abaixo faz o mesmo pelo teclado.
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden
      className="mx-auto block cursor-pointer rounded-[2px] shadow-[0_0_0_1.6px_var(--color-pen),3px_4px_0_1px_var(--color-grid)]"
      title="Clique numa sala para revelar ou cobrir"
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        const [px, py] = [e.clientX - box.left, e.clientY - box.top];
        const near = hearts.findIndex(([x, y]) => Math.hypot(x * k - px, y * k - py) < 13);
        const cell = Math.floor(py / k) * map.w + Math.floor(px / k);
        const room = map.rooms[near] ?? map.rooms.find((r) => r.cells.includes(cell));
        if (room) toggleRoom(room.id);
      }}
    >
      <canvas ref={ref} className="block rounded-[2px]" style={{ width: w, height: h }} />
    </button>
  );
}
