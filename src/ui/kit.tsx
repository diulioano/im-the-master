/** Papel, fita, recortes e o resto do material de papelaria. */
import { useEffect, useId, useLayoutEffect, useMemo, useRef, type ButtonHTMLAttributes, type CSSProperties, type HTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";
import { X } from "lucide-react";
import type { CharacterSummary } from "../../shared/character";
import { hash, ink, line, pathLines, pencil, rng, ellipse, type Line } from "../ink/ink";
import { C } from "../ink/colors";
import { EDGE, doll, paintSprite, spriteOf, type Sprite } from "../ink/sprites";

/** Corte de tesoura: reto, com um ou outro desvio de um ou dois pixels. */
export function cut(seed: number, depth = 3): string {
  const r = rng(seed);
  const j = () => `${(r() * depth).toFixed(1)}px`;
  const at = (a: number, b: number) => `${(a + r() * (b - a)).toFixed(0)}%`;
  const far = () => `calc(100% - ${j()})`;
  return `polygon(${[
    `${j()} ${j()}`, `${at(20, 45)} ${j()}`, `${at(55, 85)} ${j()}`, `${far()} ${j()}`,
    `${far()} ${at(25, 45)}`, `${far()} ${at(55, 80)}`, `${far()} ${far()}`,
    `${at(55, 85)} ${far()}`, `${at(15, 45)} ${far()}`, `${j()} ${far()}`,
    `${j()} ${at(55, 80)}`, `${j()} ${at(20, 45)}`,
  ].join(",")})`;
}

export function Paper({ seed = 1, graph, className = "", children, ...rest }: HTMLAttributes<HTMLDivElement> & { seed?: number; graph?: boolean }) {
  const clipPath = useMemo(() => cut(seed), [seed]);
  return (
    <div className={`sheet ${graph ? "graph" : ""} ${className}`} {...rest}>
      <span className="sheet-back" aria-hidden>
        <i style={{ clipPath }} />
      </span>
      {children}
    </div>
  );
}

export const Tape = ({ className = "", style }: { className?: string; style?: CSSProperties }) => <span aria-hidden className={`tape ${className}`} style={style} />;

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { look?: "main" | "red" | "plain"; small?: boolean; icon?: boolean };
export function Btn({ look = "plain", small, icon, className = "", type = "button", ...rest }: BtnProps) {
  return <button type={type} className={`btn ${look === "main" ? "btn-main" : look === "red" ? "btn-red" : ""} ${small ? "btn-sm" : ""} ${icon ? "btn-icon" : ""} ${className}`} {...rest} />;
}

export function Field({ label, hint, error, className = "", ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string | null }) {
  const id = useId();
  return (
    <div className={className}>
      <label className="label mb-1 block" htmlFor={id}>
        {label}
      </label>
      <input id={id} className="field" aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-d` : undefined} {...rest} />
      {(error || hint) && (
        <p id={`${id}-d`} className={`mt-1 text-sm ${error ? "font-semibold text-red" : "text-graphite"}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

/** Diálogo nativo: foco preso, Esc fecha, fundo inerte. */
export function Dialog({ open, onClose, title, children, wide, seed = 5 }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean; seed?: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
      className={`m-auto max-h-[92dvh] w-[calc(100vw-1.5rem)] overflow-visible bg-transparent p-0 text-ink backdrop:bg-mat-dark/70 ${wide ? "max-w-[980px]" : "max-w-[460px]"}`}
    >
      {open && (
        <Paper seed={seed} className="animate-drop-in">
          <Tape className="-top-3 left-1/2 -translate-x-1/2 -rotate-1" />
          <div className="flex max-h-[92dvh] flex-col">
            <header className="flex items-start justify-between gap-4 px-6 pt-6 pb-2">
              <h2 id={titleId} className="text-3xl text-pen">
                {title}
              </h2>
              <button type="button" onClick={onClose} aria-label="Fechar" className="-mt-1 -mr-2 grid size-10 shrink-0 place-items-center text-pen hover:text-red">
                <X size={22} strokeWidth={2.6} />
              </button>
            </header>
            <div className="min-h-0 overflow-y-auto px-6 pb-6">{children}</div>
          </div>
        </Paper>
      )}
    </dialog>
  );
}

/* ---------- desenhos ---------- */

/** Pinta num canvas do tamanho certo para a tela, e só quando algo muda. */
function Drawing({ w, h, draw, deps, className = "", label }: { w: number; h: number; draw: (ctx: CanvasRenderingContext2D, dpr: number) => void; deps: unknown[]; className?: string; label?: string | undefined }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    c.width = Math.ceil(w * dpr);
    c.height = Math.ceil(h * dpr);
    draw(c.getContext("2d")!, dpr);
  }, [w, h, ...deps]);
  return <canvas ref={ref} style={{ width: w, height: h }} className={`shrink-0 ${className}`} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} />;
}

type CutoutProps = { h: number; /** Largura máxima: recorte largo encolhe em vez de vazar. */ maxW?: number; className?: string; label?: string; down?: boolean; frame?: number } & ({ look: string } | { of: CharacterSummary } | { sprite: Sprite; id: string });
export function Cutout(props: CutoutProps) {
  const { h, maxW = Infinity, className, label, down, frame = 0 } = props;
  const key = "look" in props ? props.look : "of" in props ? JSON.stringify([props.of.name, props.of.race, props.of.cls, props.of.color]) : props.id;
  const sprite = useMemo(() => ("look" in props ? spriteOf(props.look) : "of" in props ? doll(props.of) : props.sprite), [key]);
  const k = Math.min(h / (sprite.h + EDGE * 2), maxW / (sprite.w + EDGE * 2));
  return (
    <Drawing
      w={(sprite.w + EDGE * 2) * k}
      h={(sprite.h + EDGE * 2) * k}
      deps={[key, down, frame]}
      className={className ?? ""}
      label={label}
      draw={(ctx, dpr) => paintSprite(ctx, sprite, { scale: k * dpr, seed: hash(key, frame), ...(down ? { down } : {}) })}
    />
  );
}

/* Ícones no traço da casa. Caixa de 48. */
const p = (d: string): Line[] => pathLines(d);
const ICONS: Record<string, { fill?: [Line, string][]; ink: Line[] }> = {
  mover: { fill: [[p("M13 6 L38 25 L26 27 L33 41 L26 44 L20 30 L12 38 Z")[0]!, C.paper]], ink: p("M13 6 L38 25 L26 27 L33 41 L26 44 L20 30 L12 38 Z") },
  terreno: { fill: [[p("M8 40 L12 28 L33 7 L41 15 L20 36 Z")[0]!, "#f2c230"]], ink: [...p("M8 40 L12 28 L33 7 L41 15 L20 36 Z"), ...p("M12 28 L20 36"), ...p("M28 12 L36 20")] },
  altura: { fill: [[p("M6 42 L6 32 L18 32 L18 22 L30 22 L30 12 L42 12 L42 42 Z")[0]!, "#9aa1ad"]], ink: p("M6 42 L6 32 L18 32 L18 22 L30 22 L30 12 L42 12 L42 42 Z") },
  revelar: { fill: [[ellipse(24, 24, 7), "#2f6fde"]], ink: [...p("M4 25 Q24 4 44 25 Q24 44 4 25 Z"), ellipse(24, 24, 7)] },
  pecas: { fill: [[p("M14 42 L18 24 Q24 28 30 24 L34 42 Z")[0]!, "#e23b3b"], [ellipse(24, 14, 8), "#e23b3b"]], ink: [...p("M14 42 L18 24 Q24 28 30 24 L34 42 Z"), ellipse(24, 14, 8), line(9, 43, 39, 43)] },
};
export function InkIcon({ name, size = 28 }: { name: string; size?: number }) {
  return (
    <Drawing
      w={size}
      h={size}
      deps={[name]}
      draw={(ctx, dpr) => {
        const k = (size * dpr) / 48;
        ctx.scale(k, k);
        const icon = ICONS[name];
        icon?.fill?.forEach(([l, color], i) => pencil(ctx, l, { color, seed: i + 3, gap: 3.4, tint: 0.6 }));
        icon?.ink.forEach((l, i) => ink(ctx, l, { color: C.pen, width: 3.6, seed: i + 9, amp: 0.6 }));
      }}
    />
  );
}

/** Amostra de um desenho qualquer num canvas pequeno (terrenos, por exemplo). */
export function Swatch({ source, size }: { source: () => HTMLCanvasElement; size: number }) {
  return <Drawing w={size} h={size} deps={[]} draw={(ctx, dpr) => ctx.drawImage(source(), 0, 0, size * dpr, size * dpr)} />;
}
