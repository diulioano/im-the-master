/**
 * Quem foi para outra janela também é chamado: pelo nome e pelo selo da aba, sempre;
 * pelo aviso do sistema ou pela vibração, só se a pessoa pedir, e só neste aparelho.
 */
import { useEffect, useRef, useSyncExternalStore } from "react";
import { byFinger } from "./touch";

const SITE = "I'm the Master";

/* ---------- a aba ---------- */

const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
const plain = icon?.href ?? "";
/** O mesmo desenho com um selo vermelho no canto. */
const sealed = plain.replace(/%3C\/svg%3E$/i, `${encodeURIComponent("<circle cx='46' cy='46' r='14' fill='#d8262f' stroke='#fbfcff' stroke-width='5'/>")}%3C/svg%3E`);

/** O nome da aba. Com `seal`, o ícone chama também: com muitas abas abertas, é só ele que aparece. */
export function useTab(title: string | null, seal = false): void {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : SITE;
    return () => void (document.title = SITE);
  }, [title]);
  useEffect(() => {
    if (!icon || !seal) return;
    icon.href = sealed;
    return () => void (icon.href = plain);
  }, [seal]);
}

/* ---------- a escolha da pessoa ---------- */

const KEY = "mesa:avisos";
/** O que este aparelho sabe fazer. No celular o aviso do sistema pediria um aplicativo instalado; no iPhone, nem vibrar dá. */
export const NOTICE: "aviso" | "vibra" | null = byFinger() ? ("vibrate" in navigator ? "vibra" : null) : "Notification" in window ? "aviso" : null;

const fns = new Set<() => void>();
const saved = (): boolean => {
  try {
    return localStorage.getItem(KEY) === "sim";
  } catch {
    return false;
  }
};
let wanted = saved();
const isOn = (): boolean => wanted && (NOTICE === "vibra" || (NOTICE === "aviso" && Notification.permission === "granted"));

/** Devolve falso se o navegador não deixou. */
export async function setNotice(on: boolean): Promise<boolean> {
  if (on && NOTICE === "aviso" && Notification.permission !== "granted" && (await Notification.requestPermission()) !== "granted") return false;
  wanted = on;
  try {
    localStorage.setItem(KEY, on ? "sim" : "nao");
  } catch {
    /* Vale só até fechar a aba. */
  }
  if (on && NOTICE === "vibra") buzz();
  for (const fn of fns) fn();
  return true;
}
export const useNotice = (): boolean =>
  useSyncExternalStore(
    (fn) => (fns.add(fn), () => fns.delete(fn)),
    isOn,
  );

/* ---------- chamar ---------- */

const buzz = (): void => void navigator.vibrate?.([70, 50, 70]);

function ring(text: string, name: string): (() => void) | undefined {
  if (!isOn()) return;
  if (NOTICE === "vibra") return void buzz();
  // Com a janela na frente, a própria mesa já está chamando.
  if (document.hasFocus()) return;
  try {
    const n = new Notification(text, { body: name, tag: "mesa", icon: plain });
    n.onclick = () => (window.focus(), n.close());
    return () => n.close();
  } catch {
    return; // Há navegador que promete e não cumpre: a aba continua chamando.
  }
}

/** Um chamado, uma vez só. Resolvido o motivo, o aviso sai sozinho. */
export function useCall(call: { key: string; text: string } | null, name: string): void {
  useTab(call ? `${call.text} · ${name}` : name, call !== null);
  // O que já estava lá quando a mesa abriu está na cara da pessoa.
  const told = useRef(call?.key);
  useEffect(() => {
    if (!call || told.current === call.key) return;
    told.current = call.key;
    return ring(call.text, name);
  }, [call?.key]);
}
