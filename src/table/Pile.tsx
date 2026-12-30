import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { onTop } from "./stack";

const list = new Intl.ListFormat("pt-BR");
/** Dois nomes cabem na beirada do celular; do terceiro em diante, só a conta. */
const naming = (names: string[]): string => list.format(names.length > 2 ? [names[0]!, `mais ${names.length - 1}`] : names);

/**
 * Os avisos do alto do mapa. Cabendo, ficam todos à vista; sobrando, os últimos vão para baixo
 * do monte, com o nome na beirada. Resolvido o de cima, o próximo sobe sozinho.
 * Cada filho diz o próprio nome em `data-called`; com `data-keep`, nunca vai para baixo.
 */
export function Pile({ share, lift, children }: { /** Quanto da altura livre os avisos podem tomar. */ share: number; /** Altura do bilhete da vez, que sobe da tampa. */ lift: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [under, setUnder] = useState<string[]>([]);
  useLayoutEffect(() => {
    const el = box.current!;
    const area = el.closest<HTMLElement>("[data-area]")!;
    const seen = new WeakSet<Element>();
    const sort = () => {
      const all = [...el.children] as HTMLElement[];
      // Medir exige que apareçam; tudo volta ao lugar antes de a tela ser pintada.
      for (const c of all) c.removeAttribute("data-under");
      const up = onTop(all.map((c) => ({ h: c.offsetHeight, keep: c.hasAttribute("data-keep") })), (area.clientHeight - lift) * share);
      const waiting = all.filter((_, i) => !up[i]);
      if (!open) for (const c of waiting) c.setAttribute("data-under", "");
      else if (!waiting.length) setOpen(false);
      const names = waiting.map((c) => c.dataset.called ?? "outro aviso");
      setUnder((old) => (old.join("\n") === names.join("\n") ? old : names));
      for (const c of all) if (!seen.has(c)) (seen.add(c), sizes.observe(c));
    };
    const sizes = new ResizeObserver(sort);
    const kids = new MutationObserver(sort);
    kids.observe(el, { childList: true });
    sizes.observe(area);
    sort();
    return () => (sizes.disconnect(), kids.disconnect());
  }, [open, share, lift]);
  return (
    <>
      <div ref={box} className="pile">
        {children}
      </div>
      {under.length > 0 && (
        <button type="button" className="under pointer-events-auto" aria-expanded={open} aria-label={open ? "Juntar os avisos" : `Mais ${under.length === 1 ? "um aviso" : `${under.length} avisos`}: ${list.format(under)}. Mostrar`} onClick={() => setOpen(!open)}>
          <span key={under.join()} className="animate-drop-in min-w-0 truncate">
            {open ? "Juntar os avisos" : naming(under)}
          </span>
          {open ? <ChevronUp size={17} strokeWidth={2.8} className="shrink-0" /> : <ChevronDown size={17} strokeWidth={2.8} className="shrink-0" />}
        </button>
      )}
    </>
  );
}
