/** Aparelho de toque: o texto fala em toque, e a tela não apaga no meio da sessão. */
import { useEffect } from "react";

const coarse = matchMedia("(pointer: coarse)");
/** O jeito principal de apontar é o dedo. Notebook com tela de toque continua no "clique". */
export const byFinger = (): boolean => coarse.matches;

/** Quem joga passa minutos só ouvindo: sem isto o celular apaga e a pessoa perde a vez. */
export function useAwake(on: boolean, /** Também sem toque: a TV, que ninguém mexe. */ anywhere = false): void {
  useEffect(() => {
    if (!on || !(anywhere || byFinger()) || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let gone = false;
    // O navegador solta a trava quando a aba some: pede de novo quando ela volta.
    const ask = () => {
      if (document.visibilityState !== "visible") return;
      navigator.wakeLock.request("screen").then(
        (l) => (gone ? void l.release() : (lock = l)),
        () => undefined, // Bateria fraca ou proibido: a tela apaga como sempre apagou.
      );
    };
    ask();
    document.addEventListener("visibilitychange", ask);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", ask);
      void lock?.release();
    };
  }, [on, anywhere]);
}
