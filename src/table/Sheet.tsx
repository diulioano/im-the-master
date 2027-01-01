/** A ficha: tudo que dá para rolar é um botão, e o resto o site calcula. */
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { Shield } from "lucide-react";
import { derive, type Character } from "../../shared/character";
import { SUBCLASSES, featuresOf } from "../../shared/classes";
import { signed, withMod } from "../../shared/dice";
import { EFFECT_STYLE, featureAction, traitAction } from "../../shared/effects";
import { fileName, toFile } from "../../shared/import";
import { TOP_LEVEL } from "../../shared/levelup";
import { formatMeters } from "../../shared/map";
import { SKILL_RULES } from "../../shared/rules";
import { ARMOR_KINDS, armorFormula, formatWeight } from "../../shared/sheet-guide";
import { ABILITIES, ABILITY_NAME, SKILLS, SKILL_IDS, armorOf, classOf, raceOf } from "../../shared/srd";
import type { SheetView } from "../../shared/view";
import { Btn, Cutout, InkIcon } from "../ui/kit";
import { isCalm } from "../ui/motion";
import { saveFile } from "../ui/save";
import { ArmsFold } from "./Arms";
import { Attacks } from "./Attacks";
import { Pack } from "./Pack";
import { DeathPanel } from "./Death";
import { InspirationSeal } from "./Inspiration";
import { LevelUp } from "./LevelUp";
import { Resources } from "./Rest";
import { Spells } from "./Spells";
import { actionToAsk, sheetRows } from "./hand";
import { parseDelta, useDraft, useTable } from "./ctx";

export type FullSheet = Extract<SheetView, { full: true }>;

/** `part`: o nome curto na fita do alto. */
const Title = ({ part, children }: { part: string; children: ReactNode }) => (
  <h3 data-part={part} className="mt-6 mb-1.5 scroll-mt-[84px] text-[1.45rem] text-pen">
    {children}
  </h3>
);

/**
 * A ficha é comprida. Quando o retrato sai de vista, uma fita no alto continua dizendo quem é
 * e quanta vida tem, e leva a cada parte. Não ocupa lugar na folha: nada desce quando ela entra.
 */
function Ribbon({ c, maxHp }: { c: Character; maxHp: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [parts, setParts] = useState<string[]>([]);
  /** null = o retrato ainda está na tela. */
  const [at, setAt] = useState<string | null>(null);
  /** A última parte pedida: perto do fim a folha para antes, e a marca precisa ficar no que a pessoa tocou. */
  const asked = useRef("");
  const page = () => box.current?.closest<HTMLElement>("[role=tabpanel]");
  const heads = () => [...(box.current?.parentElement?.querySelectorAll<HTMLElement>("[data-part]") ?? [])];
  useEffect(() => {
    const el = page();
    if (!el) return;
    const look = () => {
      const { top } = el.getBoundingClientRect();
      const face = box.current?.parentElement?.querySelector("header")?.getBoundingClientRect();
      if (!face || face.bottom > top + 24) return setAt(null);
      const all = heads();
      const end = el.scrollTop + el.clientHeight >= el.scrollHeight - 4;
      const now = end ? (all.find((h) => h.dataset.part === asked.current) ?? all.at(-1)) : all.findLast((h) => h.getBoundingClientRect().top <= top + 100);
      setParts((old) => (all.length === old.length ? old : all.map((h) => h.dataset.part!)));
      setAt(now?.dataset.part ?? "");
    };
    const forget = () => void (asked.current = "");
    look();
    el.addEventListener("scroll", look, { passive: true });
    el.addEventListener("wheel", forget, { passive: true });
    el.addEventListener("touchstart", forget, { passive: true });
    return () => {
      el.removeEventListener("scroll", look);
      el.removeEventListener("wheel", forget);
      el.removeEventListener("touchstart", forget);
    };
  }, []);
  const go = (part: string) => {
    asked.current = part;
    setAt(part);
    heads()
      .find((h) => h.dataset.part === part)
      ?.scrollIntoView({ block: "start", behavior: isCalm() ? "auto" : "smooth" });
  };
  // A parte de agora nunca fica atrás da ponta da fita.
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const [bar, on] = [nav.current, nav.current?.querySelector<HTMLElement>("[aria-current]")];
    if (bar && on) bar.scrollTo({ left: on.offsetLeft + on.offsetWidth / 2 - bar.clientWidth / 2, behavior: isCalm() ? "auto" : "smooth" });
  }, [at, parts]);
  return (
    <div ref={box} className="sticky top-0 z-20 -mx-4 h-0">
      {at !== null && (
        <div className="ribbon animate-drop-in">
          <button type="button" className="roll flex w-full items-center gap-2 px-3 pt-1.5 pb-1 text-left" title="Voltar ao começo da ficha" onClick={() => page()?.scrollTo({ top: 0, behavior: isCalm() ? "auto" : "smooth" })}>
            <Cutout of={c} h={30} maxW={30} down={c.hp === 0} />
            <span className="min-w-0 flex-1 truncate font-title text-xl leading-none text-pen">{c.name}</span>
            <span className="w-20 shrink-0">
              <HpBar hp={c.hp} maxHp={maxHp} temp={c.tempHp} h={11} />
            </span>
            <strong className="shrink-0 text-pen tabular-nums">
              {c.hp}/{maxHp}
              {c.tempHp > 0 && ` +${c.tempHp}`}
            </strong>
          </button>
          <nav ref={nav} data-fade aria-label="Partes da ficha" className="no-bar relative flex justify-between overflow-x-auto pb-1 pl-2">
            {parts.map((p) => (
              <button key={p} type="button" aria-current={p === at || undefined} className={`min-h-7 shrink-0 rounded-[3px] px-1 font-hand text-[0.84rem] font-semibold text-pen pointer-coarse:min-h-9 ${p === at ? "marked" : "roll"}`} onClick={() => go(p)}>
                {p}
              </button>
            ))}
          </nav>
        </div>
      )}
    </div>
  );
}

/** Barra riscada a lápis. `bare`: sem moldura, para dentro de um papel que já tem uma. */
export function HpBar({ hp, maxHp, temp = 0, h = 14, bare }: { hp: number; maxHp: number; temp?: number; h?: number; bare?: boolean }) {
  const k = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  const color = k > 0.5 ? "#3f9b52" : k > 0.25 ? "#f08a24" : "#d8262f";
  return (
    <div className={`relative w-full overflow-hidden bg-paper-2 ${bare ? "border-b-[1.4px] border-pen" : "rounded-[3px] border-[1.8px] border-pen"}`} style={{ height: h }} role="img" aria-label={`${hp} de ${maxHp} pontos de vida${temp ? `, mais ${temp} temporários` : ""}`}>
      <i className="absolute inset-y-0 left-0 transition-[width] duration-300" style={{ width: `${k * 100}%`, background: `repeating-linear-gradient(112deg, ${color} 0 5px, color-mix(in oklab, ${color} 72%, white) 5px 7px)` }} />
    </div>
  );
}

/**
 * Um número e dois botões. Pelo teclado continua valendo o sinal: "7" e "-7"
 * com Enter tiram, "+5" devolve.
 */
export function HpInput({ onDelta, id, full }: { onDelta: (delta: number) => void; id?: string; full?: boolean }) {
  const [text, setText] = useState("");
  const [bad, setBad] = useState(false);
  const send = (as?: 1 | -1) => {
    const d = parseDelta(text);
    if (d === null) return setBad(true);
    onDelta(as ? as * Math.abs(d) : d);
    setText("");
  };
  const submit = (e: FormEvent) => (e.preventDefault(), send());
  return (
    <form onSubmit={submit} className={`flex gap-1.5 ${full ? "w-full" : ""}`}>
      <input
        id={id}
        className={`field field-sm min-w-0 text-center tabular-nums ${full ? "flex-1" : "w-14"} ${bad ? "border-red" : ""}`}
        placeholder="quanto"
        aria-label="Quantos pontos de vida. Enter tira; com + na frente, devolve."
        title="Enter tira. Com + na frente, devolve."
        value={text}
        autoComplete="off"
        inputMode="text"
        enterKeyHint="done"
        aria-invalid={bad || undefined}
        onChange={(e) => (setText(e.target.value), setBad(false))}
      />
      <button type="button" className="btn btn-sm btn-hurt" onClick={() => send(-1)}>
        Dano
      </button>
      <button type="button" className="btn btn-sm btn-heal" onClick={() => send(1)}>
        Cura
      </button>
    </form>
  );
}

/** A vida, do mesmo jeito na ficha, na peça e onde mais precisar. */
export function HpBlock({ hp, maxHp, temp = 0, onDelta }: { hp: number; maxHp: number; temp?: number; onDelta?: ((delta: number) => void) | undefined }) {
  return (
    <section className="mt-4" aria-label="Pontos de vida">
      <p className="flex items-baseline gap-1.5 leading-none">
        <span className="font-title text-[3.4rem] leading-[0.9] font-black text-pen tabular-nums">{hp}</span>
        <span className="text-lg text-graphite">de {maxHp} PV</span>
        {temp > 0 && <span className="marked ml-auto px-1.5 font-hand font-semibold text-pen">+{temp} temporários</span>}
      </p>
      <div className="mt-1.5 mb-2.5">
        <HpBar hp={hp} maxHp={maxHp} temp={temp} h={20} />
      </div>
      {onDelta && <HpInput full onDelta={onDelta} />}
    </section>
  );
}

export function Sheet({ sheet, onEdit, extra, footer }: { sheet: FullSheet; onEdit?: (() => void) | undefined; extra?: ReactNode; footer?: ReactNode }) {
  const { view, run, roll, attack, preview, gm, writeTo } = useTable();
  useEffect(() => () => preview(null), []);
  const [rising, setRising] = useState(false);
  const c = sheet.data;
  const d = derive(c);
  const mine = sheet.ownerId === view.you.userId;
  const tokenId = view.tokens.find((t) => t.charId === sheet.id)?.id;
  const canRoll = mine || view.you.role === "mestre";
  const canHurt = canRoll;
  const go = (formula: string, label: string) => roll({ formula, label, tokenId });
  const save = (part: Partial<Character>) => run({ t: "ficha.salvar", sheetId: sheet.id, data: { ...c, ...part } });
  const race = raceOf(c.race);
  const cls = classOf(c.cls);
  const sub = SUBCLASSES[c.cls];
  const about = [c.level >= sub.level && `${sub.kind}: ${c.subclass ?? sub.name}`, c.background && `Antecedente: ${c.background}`].filter(Boolean);

  return (
    <article className="px-4 pt-4 pb-8">
      <Ribbon c={c} maxHp={d.maxHp} />
      {rising && <LevelUp sheet={sheet} onClose={() => setRising(false)} />}
      <header className="flex items-end gap-3.5">
        <span className="portrait shrink-0" style={{ "--hue": c.color } as CSSProperties}>
          <Cutout of={c} h={118} maxW={98} down={c.hp === 0} label={`Recorte de ${c.name}`} />
        </span>
        <div className="min-w-0 flex-1 pb-1">
          <h2 className="text-[2.1rem] leading-[0.98] break-words text-pen">{c.name}</h2>
          <p className="mt-1 leading-snug">
            {race.name}, {cls.name.toLowerCase()} <span className="whitespace-nowrap">de nível {c.level}</span>
          </p>
          {about.map((t) => (
            <p key={String(t)} className="text-sm leading-snug text-graphite">
              {t}
            </p>
          ))}
          {!mine && (
            <p className="text-sm text-graphite">
              Ficha de {sheet.owner}
              {gm && view.table.members.some((m) => m.userId === sheet.ownerId) && (
                <button type="button" className="link ml-2" onClick={() => writeTo(sheet.ownerId)}>
                  Mandar bilhete
                </button>
              )}
            </p>
          )}
          <p className="mt-0.5 flex flex-wrap gap-x-4 text-sm">
            {mine && onEdit && (
              <button type="button" className="link" onClick={onEdit}>
                Editar ficha
              </button>
            )}
            {mine && c.level < TOP_LEVEL && (
              <button type="button" className="link" onClick={() => setRising(true)}>
                Subir de nível
              </button>
            )}
            {canRoll && (
              <button type="button" className="link" title="Guardar a ficha num arquivo, para levar a outra mesa" onClick={() => saveFile(fileName(c), toFile(c))}>
                Baixar
              </button>
            )}
          </p>
        </div>
      </header>

      <HpBlock hp={c.hp} maxHp={d.maxHp} temp={c.tempHp} onDelta={canHurt ? (delta) => void run({ t: "ficha.pv", sheetId: sheet.id, delta }) : undefined} />
      <DeathPanel sheet={sheet} canRoll={canRoll} />
      <InspirationSeal sheet={sheet} />
      {extra}

      <div className="mt-4 grid grid-cols-4 gap-0.5 border-y-[1.6px] border-pen py-1.5 text-center">
        <Stat icon="escudo" label="CA" title="Classe de armadura" value={String(d.ac)} />
        <Stat icon="raio" label="Iniciativa" title="Rolar iniciativa" value={signed(d.initiative)} onClick={canRoll ? () => go(withMod("1d20", d.initiative), "Iniciativa") : undefined} />
        <Stat icon="bota" label="Anda" title="Deslocamento por turno" value={formatMeters(d.speed)} />
        <Stat icon="revelar" label="Percepção" title="Percepção passiva" value={String(d.passivePerception)} />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {ABILITIES.map((a) => {
          const sv = d.saves[a];
          return (
            <div key={a} className="overflow-hidden rounded-[4px] border-[1.8px] border-pen">
              <button type="button" disabled={!canRoll} onClick={() => go(withMod("1d20", d.mods[a]), `Teste de ${ABILITY_NAME[a]}`)} title={`Rolar teste de ${ABILITY_NAME[a]}`} className="roll flex w-full flex-col items-center !rounded-none pt-1 pb-0.5">
                <span className="font-hand text-[0.8rem] leading-tight font-semibold text-pen">{ABILITY_NAME[a]}</span>
                <span className="flex items-baseline gap-1">
                  <span className="font-title text-[2.1rem] leading-none font-black text-ink">{signed(d.mods[a])}</span>
                  <span className="text-xs text-graphite tabular-nums">{d.abilities[a]}</span>
                </span>
              </button>
              <button type="button" disabled={!canRoll} onClick={() => go(withMod("1d20", sv.mod), `Resistência de ${ABILITY_NAME[a]}`)} title={`Rolar resistência de ${ABILITY_NAME[a]}${sv.proficient ? " (com proficiência)" : ""}`} className={`roll flex min-h-7 w-full items-center justify-center pointer-coarse:min-h-9 gap-1 !rounded-none border-t-[1.4px] border-grid text-[0.82rem] ${sv.proficient ? "bg-paper-2 font-semibold text-pen" : "text-graphite"}`}>
                <Shield size={12} strokeWidth={2.6} fill={sv.proficient ? "currentColor" : "none"} aria-hidden /> resiste {signed(sv.mod)}
              </button>
            </div>
          );
        })}
      </div>

      <Title part="Ataques">Ataques</Title>
      <Attacks
        disabled={!canRoll}
        tokenId={tokenId}
        rows={sheetRows(d, tokenId)}
      />
      {mine && <ArmsFold c={c} onChange={save} />}
      <Spells sheet={sheet} canRoll={canRoll} mine={mine} tokenId={tokenId} />
      <Resources sheet={sheet} canUse={canRoll} tokenId={tokenId} onRoll={canRoll ? go : undefined} />

      <Title part="Perícias">Perícias</Title>
      <div className="columns-2 gap-x-4">
        {SKILL_IDS.map((s) => (
          <Check key={s} on={d.skills[s].proficient} twice={d.skills[s].expert} label={SKILLS[s].name} about={SKILL_RULES[s].text} mod={d.skills[s].mod} disabled={!canRoll} onClick={() => go(withMod("1d20", d.skills[s].mod), SKILLS[s].name)} />
        ))}
      </div>
      <p className="mt-1 text-sm text-graphite">Bolinha cheia: tem proficiência ({signed(d.proficiency)}).{c.expertise?.length ? " Com anel: em dobro." : ""}</p>

      <Title part="Talentos">
        Talentos de {race.name.toLowerCase()} e {cls.name.toLowerCase()}
      </Title>
      <ul className="space-y-1.5">
        {[
          ...race.traits.map((t) => ({ name: t.name, text: t.text, action: traitAction(c, t.name) })),
          ...featuresOf(c).map((f) => ({ name: f.name, text: f.text, action: featureAction(c, f.key) })),
        ].map((f, i) => {
          const ask = f.action ? actionToAsk(f.name, f.action, tokenId) : null;
          const style = f.action ? EFFECT_STYLE[f.action.effect.kind] : null;
          return (
            <li key={i} className="leading-snug">
              <strong>{f.name}.</strong> {f.text}
              {f.action && ask && style && canRoll && (
                <span className="ml-1.5 inline-flex align-middle" onPointerEnter={(e) => e.pointerType === "mouse" && ask.area && preview(ask)} onPointerLeave={() => ask.area && preview(null)}>
                  <Btn small title={`Usar ${f.name} (${style.label})`} onClick={() => attack(ask, f.action!.roll?.part ?? "efeito")}>
                    <i aria-hidden className="inline-block size-2 shrink-0 rounded-full border border-pen" style={{ background: style.color }} /> {f.action.label}
                  </Btn>
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {c.feats?.length ? (
        <p className="mt-1.5 leading-snug">
          <strong>{c.feats.length === 1 ? "Talento" : "Talentos"}:</strong> {c.feats.join(", ")}. <span className="text-sm text-graphite">O site guarda o nome; anote abaixo o que dá.</span>
        </p>
      ) : null}
      {c.subclass && c.level >= sub.level && <p className="mt-1.5 text-sm text-graphite">O site não tem as regras de {c.subclass}. Anote abaixo o que ela dá.</p>}

      <Title part="Mochila">Mochila e anotações</Title>
      {(() => {
        const armor = armorOf(c.armor);
        const bits = [
          armor.kind !== "nenhuma" && ARMOR_KINDS[armor.kind].short.toLowerCase(),
          armorFormula(c, c.armor, c.shield),
          armor.weight !== undefined && formatWeight(armor.weight),
        ].filter(Boolean);
        return (
          <div className="rounded-[4px] border-[1.4px] border-grid bg-paper-2/70 px-3 py-2 text-sm leading-snug">
            <p>
              <strong className="text-pen">
                {armor.name}
                {c.shield ? " + escudo" : ""}
              </strong>
              <span className="text-graphite"> ({bits.join(" · ")})</span>
            </p>
            {(armor.stealthDisadv || race.darkvision) && (
              <p className="mt-0.5 text-xs text-graphite">
                {[armor.stealthDisadv && "Desvantagem em Furtividade", race.darkvision && "Enxerga no escuro até 18\u00a0m"].filter(Boolean).join(" · ")}.
              </p>
            )}
          </div>
        );
      })()}
      <div className="mt-2 flex gap-3">
        <NumberDraft label="Peças de ouro" value={c.gold} max={999_999} readOnly={!mine} onSave={(gold) => save({ gold })} />
        <NumberDraft label="PV temporários" value={c.tempHp} max={999} readOnly={!mine} onSave={(tempHp) => save({ tempHp })} />
      </div>
      <Pack sheet={sheet} mine={mine} />
      <Notes value={c.notes} readOnly={!mine} onSave={(notes) => save({ notes })} />
      {footer}
    </article>
  );
}

/** Emblema desenhado e o número, como na ficha de papel. */
function Stat({ icon, label, title, value, onClick }: { icon: string; label: string; title: string; value: string; onClick?: (() => void) | undefined }) {
  const body = (
    <>
      <span className="flex h-8 items-center gap-1">
        <InkIcon name={icon} size={value.length > 4 ? 22 : 27} />
        <span className={`font-title leading-none font-black whitespace-nowrap text-ink ${value.length > 4 ? "text-[1.3rem]" : "text-[1.75rem]"}`}>{value}</span>
      </span>
      <span className="font-hand text-[0.85rem] leading-tight font-semibold text-pen">{label}</span>
    </>
  );
  const box = "flex min-w-0 flex-col items-center gap-0.5 py-0.5";
  return onClick ? (
    <button type="button" className={`roll ${box}`} onClick={onClick} title={title}>
      {body}
    </button>
  ) : (
    <div className={box} title={title}>
      {body}
    </div>
  );
}

function Check({ on, twice, label, about, mod, onClick, disabled }: { on: boolean; twice: boolean; label: string; about: string; mod: number; onClick: () => void; disabled: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="roll flex min-h-7 w-full break-inside-avoid pointer-coarse:min-h-9 items-center gap-1.5 px-1 text-left text-[0.95rem]" title={`Rolar ${label}${twice ? " (proficiência em dobro)" : on ? " (com proficiência)" : ""}. ${about}`}>
      <i aria-hidden className={`size-2.5 shrink-0 rounded-full border-[1.6px] border-pen ${on ? "bg-pen" : ""} ${twice ? "outline-[1.6px] outline-offset-[1.6px] outline-pen" : ""}`} />
      <span className="min-w-0 flex-1 leading-[1.15] hyphens-auto">{label}</span>
      <span className="font-semibold tabular-nums">{signed(mod)}</span>
    </button>
  );
}

function NumberDraft({ label, value, max, readOnly, onSave }: { label: string; value: number; max: number; readOnly: boolean; onSave: (n: number) => Promise<boolean> }) {
  const draft = useDraft(String(value), async (v) => {
    const n = Number(v.replace(/\D/g, "") || 0);
    return n === value ? true : onSave(Math.min(max, n));
  });
  return (
    <label className="flex-1">
      <span className="label text-sm">{label}</span>
      <input className="field field-sm tabular-nums" inputMode="numeric" readOnly={readOnly} {...draft} />
    </label>
  );
}

function Notes({ value, readOnly, onSave }: { value: string; readOnly: boolean; onSave: (v: string) => Promise<boolean> }) {
  const draft = useDraft(value, onSave);
  if (readOnly && !value) return null;
  return (
    <label className="mt-3 block">
      <span className="label text-sm">Anotações</span>
      <textarea
        className="block min-h-40 w-full resize-y border-[1.6px] border-pen bg-paper bg-[linear-gradient(transparent_calc(100%-1px),var(--color-grid)_1px)] bg-[size:100%_1.75rem] bg-local px-3 leading-7"
        maxLength={4000}
        readOnly={readOnly}
        placeholder="Segredos, dívidas, promessas…"
        {...draft}
      />
    </label>
  );
}
