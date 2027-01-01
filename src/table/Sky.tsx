/** A folha transparente do clima, entre o mapa e os papéis. Sem clima, ou no modo calmo, ela nem existe. */
import { useEffect, useRef } from "react";
import type { Board } from "../board/board";
import { Falling } from "../board/weather";
import { setBeds } from "../ui/ambience";
import { useCalm } from "../ui/motion";
import { useTable } from "./ctx";

export function Sky({ board }: { board: () => Board | null }) {
  const { view } = useTable();
  const calm = useCalm();
  const { map } = view;
  const canvas = useRef<HTMLCanvasElement>(null);
  const falling = useRef<Falling | null>(null);
  const weather = calm ? undefined : map?.air?.weather;
  const sky = map?.air?.sky;
  const sounds = map?.sounds?.join();

  useEffect(() => {
    if (!weather || !canvas.current) return;
    const f = new Falling(canvas.current, weather, () => board()?.lens() ?? null);
    falling.current = f;
    return () => (f.stop(), void (falling.current = null));
  }, [weather, map?.id]);
  useEffect(() => void (sky && falling.current?.over(sky)), [sky, weather, map?.id]);

  useEffect(() => setBeds(map?.sounds ?? []), [sounds]);
  useEffect(() => () => setBeds([]), []);

  return weather ? <canvas key={`${map!.id}${weather}`} ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" /> : null;
}
