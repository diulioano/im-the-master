/** O fundo da entrada: a mesa de verdade, com o mapa sendo descoberto sala por sala. */
import { useEffect, useRef } from "react";
import { Board } from "../board/board";
import { CAST, LocalRoom, LocalTable } from "../net/local";

const nothing = () => undefined;

export function Hero({ side }: { side: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const room = new LocalRoom();
    const table = new LocalTable(room, CAST[1]!.id);
    const board = new Board(ref.current!, { select: nothing, move: nothing, stroke: nothing, pick: nothing, place: nothing, room: nothing, zone: nothing, zoneMove: nothing, zonePlace: nothing, frame: nothing, aim: nothing, aimArea: nothing, signal: nothing, cue: nothing });
    const wide = () => window.innerWidth >= 900;
    const frame = () => board.setInset(wide() ? { left: 24, right: side + 40, top: 30, bottom: 30 } : { left: 10, right: 10, top: 190, bottom: 420 });
    frame();
    const show = () => {
      const { view, live } = table.snapshot();
      if (view) board.setScene(view.map, view.tokens, false, live);
    };
    const off = table.subscribe(show);
    show();
    const map = () => room.state.maps[room.state.activeMapId!]!;
    const timers = [1, 2, 3, 4].flatMap((i) => [
      window.setTimeout(() => room.run("nina", { t: "nevoa", mapId: map().id, cells: map().rooms[i]!.cells, revealed: true }), 900 + (i - 1) * 2600),
      window.setTimeout(() => {
        for (const t of Object.values(room.state.tokens)) if (t.hidden && map().rooms[i]!.cells.includes(t.y * map().w + t.x)) room.run("nina", { t: "peca.editar", tokenId: t.id, hidden: false });
      }, 900 + (i - 1) * 2600 + 1500),
    ]);
    const resized = () => (frame(), board.fit(false));
    window.addEventListener("resize", resized);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("resize", resized);
      off();
      table.close();
      board.destroy();
    };
  }, [side]);
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 h-full w-full" />;
}
