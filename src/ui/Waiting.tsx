/** Espera: o dado da mesa rola no lugar até a resposta chegar. Vindo logo, ninguém chega a vê-lo. */
import { useEffect, useState, type ReactNode } from "react";
import { dieSprite } from "./dice";
import { Cutout } from "./kit";
import { useCalm } from "./motion";

export function Rolling({ children, slow }: { children: ReactNode; /** O que dizer se passar da conta. */ slow?: string }) {
  const calm = useCalm();
  const [face, setFace] = useState(20);
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (calm) return;
    const t = setInterval(() => setFace(1 + Math.floor(Math.random() * 20)), 700);
    return () => clearInterval(t);
  }, [calm]);
  useEffect(() => {
    const t = setTimeout(() => setLate(true), 8000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div role="status" className="waiting flex flex-col items-center gap-3 text-center">
      <span className="tumble grid place-items-center" aria-hidden>
        <span className="col-start-1 row-start-1">
          <Cutout sprite={dieSprite(20)} id="d20" h={96} />
        </span>
        <span className="col-start-1 row-start-1 font-title text-[2rem] leading-none font-black text-pen" style={{ WebkitTextStroke: "5px #fbfcff", paintOrder: "stroke fill" }}>
          {face}
        </span>
      </span>
      <p className="chalk font-hand text-xl font-semibold">{children}</p>
      {late && slow && <p className="chalk max-w-xs leading-snug">{slow}</p>}
    </div>
  );
}

export const Waiting = (props: { children: ReactNode; slow?: string }) => (
  <main className="desk grid h-full place-items-center p-4" aria-busy="true">
    <Rolling {...props} />
  </main>
);
