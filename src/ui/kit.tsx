/** Papel, fita, recortes e o resto do material de papelaria. */
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type HTMLAttributes, type InputHTMLAttributes, type ReactNode, type Ref } from "react";
import { X } from "lucide-react";
import type { CharacterSummary } from "../../shared/character";
import { hash, ink, line, pathLines, pencil, rng, ellipse, type Line } from "../ink/ink";
import { C } from "../ink/colors";
import { doll, paintSprite, paperOf, spriteOf, type Sprite } from "../ink/sprites";
import { byFinger } from "./touch";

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

export function Field({ label, hint, error, className = "", ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string | null; ref?: Ref<HTMLInputElement> }) {
  const id = useId();
  return (
    <div className={className}>
      <label className="label mb-1 block" htmlFor={id}>
        {label}
      </label>
      <input id={id} className="field" data-autofocus={rest.autoFocus || undefined} aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-d` : undefined} {...rest} />
      {(error || hint) && (
        <p id={`${id}-d`} className={`mt-1 text-sm ${error ? "font-semibold text-red" : "text-graphite"}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

type ModalProps = { open: boolean; onClose: () => void; /** Esc ou clique fora. Sem isto, fecham. */ onAway?: (() => void) | undefined; className?: string; children: ReactNode; "aria-label"?: string; "aria-labelledby"?: string };
/** Janela nativa: foco preso, Esc fecha, fundo inerte. */
export function Modal({ open, onClose, onAway, className = "", children, ...name }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // Ao abrir, o navegador põe o foco no X. No toque o teclado subiria por cima da janela.
      if (!byFinger()) d.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      {...name}
      onClose={onClose}
      onCancel={(e) => {
        // O seletor de arquivos também avisa quando é cancelado, e o aviso passa por aqui.
        if (!onAway || e.target !== e.currentTarget) return;
        e.preventDefault();
        onAway();
      }}
      onPointerDown={(e) => e.target === e.currentTarget && (onAway ?? onClose)()}
      className={`max-h-[92dvh] w-[calc(100vw-1.5rem)] overflow-visible bg-transparent p-0 text-ink backdrop:bg-desk-dark/75 ${className}`}
    >
      {open && children}
    </dialog>
  );
}

type DialogProps = { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean; /** Largura de página: para ler. */ page?: boolean; seed?: number; /** O que se perde ao sair agora. Com isto, sair pergunta antes. */ unsaved?: string | undefined };
export function Dialog({ open, onClose, title, children, wide, page, seed = 5, unsaved }: DialogProps) {
  const titleId = useId();
  const [asking, setAsking] = useState(false);
  useEffect(() => setAsking(false), [open, unsaved]);
  const leave = unsaved ? () => setAsking(true) : onClose;
  // O corte da folha vale também para o que está nela: o rodapé preso passava da beirada.
  const clipPath = useMemo(() => cut(seed), [seed]);
  return (
    <Modal open={open} onClose={onClose} onAway={unsaved ? leave : undefined} aria-labelledby={titleId} className={`m-auto ${wide ? "max-w-[980px]" : page ? "max-w-[660px]" : "max-w-[460px]"}`}>
      <Paper seed={seed} className="animate-drop-in">
        <Tape className="-top-3 left-1/2 -translate-x-1/2 -rotate-1" />
        <div className="flex max-h-[92dvh] flex-col" style={{ clipPath }}>
          <header className="flex items-start justify-between gap-4 px-6 pt-6 pb-3">
            <h2 id={titleId} className="text-3xl text-pen max-sm:text-[1.6rem]">
              {title}
            </h2>
            <button type="button" onClick={leave} aria-label="Fechar" className="-mt-1 -mr-2 grid size-10 shrink-0 place-items-center text-pen hover:text-red">
              <X size={22} strokeWidth={2.6} />
            </button>
          </header>
          <div className="min-h-0 overflow-y-auto px-6 pb-6 has-data-foot:pb-0">{children}</div>
          {asking && (
            <div role="alert" className="mx-[3px] mb-[3px] flex flex-wrap items-center justify-between gap-x-5 gap-y-2 bg-marker px-5 py-3">
              <p className="min-w-0 flex-1 basis-52 font-semibold text-pen">{unsaved}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Btn autoFocus onClick={() => setAsking(false)}>
                  Continuar aqui
                </Btn>
                <button type="button" className="link" onClick={onClose}>
                  Fechar sem salvar
                </button>
              </div>
            </div>
          )}
        </div>
      </Paper>
    </Modal>
  );
}

/* ---------- desenhos ---------- */

/** Pinta num canvas do tamanho certo para a tela, e só quando algo muda. */
function Drawing({ w, h, draw, deps, className = "", label, lazy = false }: { w: number; h: number; draw: (ctx: CanvasRenderingContext2D, dpr: number) => void; deps: unknown[]; className?: string; label?: string | undefined; lazy?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const paint = () => {
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      c.width = Math.ceil(w * dpr);
      c.height = Math.ceil(h * dpr);
      draw(c.getContext("2d")!, dpr);
    };
    if (!lazy) return paint();
    // Uma tela e pouco de folga: quem rola a lista já encontra o desenho pronto.
    const watch = new IntersectionObserver((seen) => {
      if (!seen.some((e) => e.isIntersecting)) return;
      watch.disconnect();
      paint();
    }, { root: c.closest(".overflow-y-auto"), rootMargin: "600px 0px" });
    watch.observe(c);
    return () => watch.disconnect();
  }, [w, h, lazy, ...deps]);
  return <canvas ref={ref} style={{ width: w, height: h }} className={`shrink-0 ${className}`} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} />;
}

type CutoutProps = { h: number; /** Largura máxima: recorte largo encolhe em vez de vazar. */ maxW?: number; className?: string; label?: string; down?: boolean; frame?: number; /** Só pinta quando chega perto da vista: para listas longas. */ lazy?: boolean } & ({ look: string } | { of: CharacterSummary } | { sprite: Sprite; id: string });
export function Cutout(props: CutoutProps) {
  const { h, maxW = Infinity, className, label, down, frame = 0, lazy } = props;
  const key = "look" in props ? props.look : "of" in props ? JSON.stringify([props.of.name, props.of.race, props.of.cls, props.of.color]) : props.id;
  const sprite = useMemo(() => ("look" in props ? spriteOf(props.look) : "of" in props ? doll(props.of) : props.sprite), [key]);
  const paper = paperOf(sprite);
  const k = Math.min(h / paper.h, maxW / paper.w);
  return (
    <Drawing
      w={paper.w * k}
      h={paper.h * k}
      deps={[key, down, frame]}
      className={className ?? ""}
      label={label}
      {...(lazy ? { lazy } : {})}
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
  escudo: { fill: [[p("M24 4 L43 10 C43 27 37 38 24 45 C11 38 5 27 5 10 Z")[0]!, "#cfdcf5"]], ink: p("M24 4 L43 10 C43 27 37 38 24 45 C11 38 5 27 5 10 Z") },
  raio: { fill: [[p("M28 3 L9 27 L21 27 L16 45 L39 18 L27 18 Z")[0]!, "#ffd23f"]], ink: p("M28 3 L9 27 L21 27 L16 45 L39 18 L27 18 Z") },
  bota: { fill: [[p("M13 5 L28 5 L28 27 Q41 29 43 37 L43 42 L10 42 Q13 24 13 5 Z")[0]!, "#c98d4b"]], ink: [...p("M13 5 L28 5 L28 27 Q41 29 43 37 L43 42 L10 42 Q13 24 13 5 Z"), ...p("M13 12 L28 12")] },
  corte: { fill: [[p("M11 35 L35 7 L42 5 L40 13 L17 41 Z")[0]!, "#9fb0c8"]], ink: [...p("M11 35 L35 7 L42 5 L40 13 L17 41 Z"), ...p("M7 31 L21 44"), ...p("M13 38 L5 45")] },
  estocada: { fill: [[p("M27 13 L43 5 L36 22 Z")[0]!, "#9fb0c8"]], ink: [...p("M27 13 L43 5 L36 22 Z"), ...p("M31 17 L6 43")] },
  impacto: { fill: [[p("M17 11 L33 3 L43 19 L27 28 Z")[0]!, "#b0713a"]], ink: [...p("M17 11 L33 3 L43 19 L27 28 Z"), ...p("M22 20 L7 44")] },
  mordida: { fill: [[p("M4 11 Q24 2 44 11 L37 24 L31 14 L24 26 L17 14 L11 24 Z")[0]!, C.paper]], ink: [...p("M4 11 Q24 2 44 11 L37 24 L31 14 L24 26 L17 14 L11 24 Z"), ...p("M8 37 L15 28 L24 37 L33 28 L40 37 Q24 48 8 37 Z")] },
  garra: { ink: [...p("M12 5 Q7 26 17 43"), ...p("M24 4 Q19 26 28 44"), ...p("M36 5 Q31 26 39 41")] },
  flecha: { fill: [[p("M29 6 L43 5 L41 19 Z")[0]!, "#9fb0c8"]], ink: [...p("M29 6 L43 5 L41 19 Z"), ...p("M35 13 L6 42"), ...p("M6 32 L6 42 L16 42"), ...p("M12 26 L12 36 L22 36")] },
  arremesso: { fill: [[p("M20 28 L38 7 L43 5 L41 11 L26 34 Z")[0]!, "#9fb0c8"]], ink: [...p("M20 28 L38 7 L43 5 L41 11 L26 34 Z"), ...p("M16 25 L29 38"), ...p("M21 32 L13 40"), ...p("M5 20 L15 12"), ...p("M4 31 L10 26")] },
  magia: { fill: [[p("M24 3 L30 18 L45 20 L33 30 L37 45 L24 36 L11 45 L15 30 L3 20 L18 18 Z")[0]!, "#7a4fd0"]], ink: p("M24 3 L30 18 L45 20 L33 30 L37 45 L24 36 L11 45 L15 30 L3 20 L18 18 Z") },
  estrela: { fill: [[p("M24 4 L30 17 L44 19 L34 29 L37 43 L24 36 L11 43 L14 29 L4 19 L18 17 Z")[0]!, "#f79a1e"]], ink: p("M24 4 L30 17 L44 19 L34 29 L37 43 L24 36 L11 43 L14 29 L4 19 L18 17 Z") },
  bolsa: { fill: [[p("M17 17 L31 17 C42 24 45 35 38 43 L10 43 C3 35 6 24 17 17 Z")[0]!, "#c98d4b"]], ink: [...p("M17 17 L31 17 C42 24 45 35 38 43 L10 43 C3 35 6 24 17 17 Z"), ...p("M17 17 L13 6 L20 9 L24 5 L28 9 L35 6 L31 17"), ...p("M18 30 L30 30"), ...p("M24 25 L24 35")] },
  sopro: { fill: [[p("M25 3 C35 15 41 22 39 32 C37 42 29 45 23 45 C12 44 7 36 10 27 C12 21 17 21 17 13 C22 17 25 11 25 3 Z")[0]!, "#f08a24"]], ink: [...p("M25 3 C35 15 41 22 39 32 C37 42 29 45 23 45 C12 44 7 36 10 27 C12 21 17 21 17 13 C22 17 25 11 25 3 Z"), ...p("M24 28 C30 34 30 40 24 44")] },
  luz: { fill: [[p("M24 4 C36 16 38 22 32 30 Q24 35 16 30 C10 20 20 16 24 4 Z")[0]!, "#f7922a"]], ink: [...p("M24 4 C36 16 38 22 32 30 Q24 35 16 30 C10 20 20 16 24 4 Z"), ...p("M17 32 L31 32 L27 45 L21 45 Z"), ...p("M5 16 L9 18"), ...p("M43 16 L39 18")] },
  area: { fill: [[ellipse(24, 24, 18), "#b9a0ea"]], ink: [ellipse(24, 24, 18), ...p("M24 18 L24 30"), ...p("M18 24 L30 24")] },
  dado: { fill: [[p("M24 4 L42 14 L42 34 L24 44 L6 34 L6 14 Z")[0]!, "#e23b3b"]], ink: [...p("M24 4 L42 14 L42 34 L24 44 L6 34 L6 14 Z"), ...p("M24 14 L35 32 L13 32 Z"), ...p("M24 4 L24 14"), ...p("M42 34 L35 32"), ...p("M6 34 L13 32")] },
  livro: { fill: [[p("M4 9 Q15 5 24 11 L24 42 Q15 36 4 40 Z")[0]!, "#cfdcf5"], [p("M44 9 Q33 5 24 11 L24 42 Q33 36 44 40 Z")[0]!, "#cfdcf5"]], ink: [...p("M4 9 Q15 5 24 11 Q33 5 44 9 L44 40 Q33 36 24 42 Q15 36 4 40 Z"), ...p("M24 11 L24 42"), ...p("M10 17 L18 18"), ...p("M10 25 L18 26"), ...p("M30 18 L38 17"), ...p("M30 26 L38 25")] },
  mapa: { fill: [[p("M4 11 L17 6 L31 11 L44 6 L44 37 L31 42 L17 37 L4 42 Z")[0]!, "#9ccf8f"]], ink: [...p("M4 11 L17 6 L31 11 L44 6 L44 37 L31 42 L17 37 L4 42 Z"), ...p("M17 6 L17 37"), ...p("M31 11 L31 42")] },
  pecas: { fill: [[p("M14 42 L18 24 Q24 28 30 24 L34 42 Z")[0]!, "#e23b3b"], [ellipse(24, 14, 8), "#e23b3b"]], ink: [...p("M14 42 L18 24 Q24 28 30 24 L34 42 Z"), ellipse(24, 14, 8), line(9, 43, 39, 43)] },
};
export function InkIcon({ name, size = 28, className = "" }: { name: string; size?: number; className?: string }) {
  return (
    <Drawing
      w={size}
      h={size}
      deps={[name]}
      className={className}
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

/** Pregador de roupa, segurando um papel no varal. */
export const Peg = ({ className = "" }: { className?: string }) => (
  <svg aria-hidden viewBox="0 0 12 24" className={`absolute z-10 h-6 w-3 ${className}`}>
    <path d="M2 1.4h8L9.4 22.6H2.6Z" fill="#e8bd80" stroke="#1b2f8f" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M2.4 9.5h7.2" stroke="#1b2f8f" strokeWidth="2.2" />
    <path d="M6 12v9" stroke="#b57f43" strokeWidth="1.2" />
  </svg>
);

/** Amostra de um desenho qualquer num canvas pequeno (terrenos, por exemplo). */
export function Swatch({ source, size }: { source: () => HTMLCanvasElement; size: number }) {
  return <Drawing w={size} h={size} deps={[]} draw={(ctx, dpr) => ctx.drawImage(source(), 0, 0, size * dpr, size * dpr)} />;
}
