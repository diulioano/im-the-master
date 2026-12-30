/** Animações ligadas ou não, por aparelho. Sem escolha, vale o que o sistema da pessoa pede. */
import { useSyncExternalStore } from "react";

const KEY = "mesa:animacoes";
const system = matchMedia("(prefers-reduced-motion: reduce)");
const fns = new Set<() => void>();
const saved = (): string | null => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null; // Navegador com armazenamento fechado: fica com o do sistema.
  }
};
let choice = saved();

export const isCalm = (): boolean => (choice ? choice === "nao" : system.matches);
const apply = (): void => {
  document.documentElement.toggleAttribute("data-calm", isCalm());
  for (const fn of fns) fn();
};
system.addEventListener("change", apply);
apply();

export function setCalm(calm: boolean): void {
  choice = calm ? "nao" : "sim";
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    /* Vale só até fechar a aba. */
  }
  apply();
}
export const useCalm = (): boolean =>
  useSyncExternalStore(
    (fn) => (fns.add(fn), () => fns.delete(fn)),
    isCalm,
  );
