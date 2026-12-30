/** A ficha: tudo que dá para rolar é um botão, e o resto o site calcula. */
import { useState, type FormEvent, type ReactNode } from "react";
import { derive, type Character } from "../../shared/character";
import { signed, withMod } from "../../shared/dice";
import { formatMeters } from "../../shared/map";
import { ABILITIES, ABILITY_NAME, SKILLS, SKILL_IDS, armorOf, classOf, raceOf } from "../../shared/srd";
import type { SheetView } from "../../shared/view";
import { Btn, Cutout } from "../ui/kit";
import { parseDelta, useDraft, useTable } from "./ctx";

export type FullSheet = Extract<SheetView, { full: true }>;

const Title = ({ children }: { children: ReactNode }) => <h3 className="mt-6 mb-1.5 text-[1.45rem] text-pen">{children}</h3>;

/** Barra riscada a lápis. */
export function HpBar({ hp, maxHp, temp = 0, h = 14 }: { hp: number; maxHp: number; temp?: number; h?: number }) {
  const k = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  const color = k > 0.5 ? "#3f9b52" : k > 0.25 ? "#f08a24" : "#d8262f";
  return (
    <div className="relative overflow-hidden rounded-[2px] border-[1.6px] border-pen bg-paper" style={{ height: h }} role="img" aria-label={`${hp} de ${maxHp} pontos de vida${temp ? `, mais ${temp} temporários` : ""}`}>
      <i className="absolute inset-y-0 left-0 transition-[width] duration-300" style={{ width: `${k * 100}%`, background: `repeating-linear-gradient(112deg, ${color} 0 5px, color-mix(in oklab, ${color} 72%, white) 5px 7px)` }} />
    </div>
  );
}

/** Aceita "-7", "7" (dano) e "+5" (cura). */
export function HpInput({ onDelta, autoFocus, id }: { onDelta: (delta: number) => void; autoFocus?: boolean; id?: string }) {
  const [text, setText] = useState("");
  const [bad, setBad] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const d = parseDelta(text);
    if (d === null) return setBad(true);
    onDelta(d);
    setText("");
  };
  return (
    <form onSubmit={submit} className="flex gap-1.5">
      <input
        id={id}
        className={`field field-sm w-24 ${bad ? "border-red" : ""}`}
        placeholder="−7 ou +5"
        aria-label="Dano ou cura: menos 7 tira, mais 5 devolve"
        value={text}
        autoFocus={autoFocus}
        autoComplete="off"
        aria-invalid={bad || undefined}
        onChange={(e) => (setText(e.target.value), setBad(false))}
      />
      <Btn small type="submit">
        Aplicar
      </Btn>
    </form>
  );
}

export function Sheet({ sheet, onEdit, extra }: { sheet: FullSheet; onEdit?: (() => void) | undefined; extra?: ReactNode }) {
  const { view, run, roll } = useTable();
  const c = sheet.data;
  const d = derive(c);
  const mine = sheet.ownerId === view.you.userId;
  const tokenId = view.tokens.find((t) => t.charId === sheet.id)?.id;
  const canRoll = mine || view.you.role === "mestre";
  const canHurt = canRoll;
  const go = (formula: string, label: string, crit = false) => roll({ formula, label, tokenId, crit });
  const save = (part: Partial<Character>) => run({ t: "ficha.salvar", sheetId: sheet.id, data: { ...c, ...part } });
  const race = raceOf(c.race);
  const cls = classOf(c.cls);

  return (
    <article className="px-5 pt-4 pb-8">
      <header className="flex items-end gap-4">
        <div className="graph sheet shrink-0">
          <span className="block border-[1.6px] border-pen bg-[linear-gradient(rgb(188_211_240/.42)_1px,transparent_1px),linear-gradient(90deg,rgb(188_211_240/.42)_1px,transparent_1px)] bg-[size:14px_14px] px-2 pt-1.5">
            <Cutout of={c} h={112} maxW={96} down={c.hp === 0} label={`Recorte de ${c.name}`} />
          </span>
        </div>
        <div className="min-w-0 flex-1 pb-1">
          <h2 className="text-[2rem] break-words text-pen">{c.name}</h2>
          <p>
            {race.name}, {cls.name.toLowerCase()} de nível {c.level}
          </p>
          {!mine && <p className="text-sm text-graphite">Ficha de {sheet.owner}</p>}
          {mine && onEdit && (
            <button type="button" className="link mt-1 text-sm" onClick={onEdit}>
              Editar ficha
            </button>
          )}
        </div>
      </header>
      {extra}

      <section className="mt-5" aria-label="Pontos de vida">
        <div className="flex items-end justify-between gap-3">
          <p className="leading-none">
            <span className="font-title text-5xl font-black text-pen tabular-nums">{c.hp}</span>
            <span className="text-xl text-graphite"> / {d.maxHp} PV</span>
            {c.tempHp > 0 && <span className="ml-2 font-hand font-semibold text-pen">+{c.tempHp} temp.</span>}
          </p>
          {canHurt && <HpInput onDelta={(delta) => void run({ t: "ficha.pv", sheetId: sheet.id, delta })} />}
        </div>
        <div className="mt-2">
          <HpBar hp={c.hp} maxHp={d.maxHp} temp={c.tempHp} />
        </div>
      </section>

      <dl className="mt-4 grid grid-cols-4 border-y-[1.6px] border-pen py-2 text-center">
        <Stat label="CA" value={String(d.ac)} />
        <Stat label="Iniciativa" value={signed(d.initiative)} onClick={canRoll ? () => go(withMod("1d20", d.initiative), "Iniciativa") : undefined} />
        <Stat label="Anda" value={formatMeters(d.speed)} />
        <Stat label="Percep. pass." value={String(d.passivePerception)} />
      </dl>

      <div className="mt-4 grid grid-cols-6 gap-1.5">
        {ABILITIES.map((a) => (
          <button key={a} type="button" disabled={!canRoll} onClick={() => go(withMod("1d20", d.mods[a]), `Teste de ${ABILITY_NAME[a]}`)} title={`Rolar teste de ${ABILITY_NAME[a]}`} className="roll flex flex-col items-center border-[1.6px] border-pen py-1.5">
            <span className="font-hand text-sm font-semibold text-pen uppercase">{a}</span>
            <span className="font-title text-[1.75rem] leading-none font-black text-ink">{signed(d.mods[a])}</span>
            <span className="text-sm text-graphite tabular-nums">{d.abilities[a]}</span>
          </button>
        ))}
      </div>

      <Title>Ataques</Title>
      <ul>
        {d.attacks.map((k) => (
          <li key={k.id} className="flex items-center gap-1.5 border-b border-grid py-1">
            <span className="min-w-0 flex-1 leading-tight">
              <span className="font-semibold">{k.name}</span>
              <span className="block text-sm text-graphite">
                {k.type}
                {k.note && `, ${k.note}`}
              </span>
            </span>
            <Btn small disabled={!canRoll} onClick={() => go(withMod("1d20", k.hit), `Ataque com ${k.name}`)} title="Rolar o ataque">
              {signed(k.hit)}
            </Btn>
            <Btn small disabled={!canRoll} onClick={() => go(k.damage, `Dano de ${k.name}`)} title="Rolar o dano">
              {k.damage}
            </Btn>
            <Btn small disabled={!canRoll} onClick={() => go(k.damage, `Dano crítico de ${k.name}`, true)} title="Dano crítico: o dobro dos dados" aria-label={`Dano crítico de ${k.name}`} className="!px-2">
              ×2
            </Btn>
          </li>
        ))}
        {!d.attacks.length && <li className="text-graphite">Nenhuma arma na ficha.</li>}
      </ul>
      {d.spell && (
        <p className="mt-2 flex flex-wrap items-center gap-2">
          Magia ({ABILITY_NAME[d.spell.ability]}): CD <strong>{d.spell.dc}</strong>
          <Btn small disabled={!canRoll} onClick={() => go(withMod("1d20", d.spell!.attack), "Ataque mágico")}>
            ataque {signed(d.spell.attack)}
          </Btn>
        </p>
      )}

      <Title>Resistências</Title>
      <div className="grid grid-cols-2 gap-x-4">
        {ABILITIES.map((a) => (
          <Check key={a} on={d.saves[a].proficient} label={ABILITY_NAME[a]} mod={d.saves[a].mod} disabled={!canRoll} onClick={() => go(withMod("1d20", d.saves[a].mod), `Resistência de ${ABILITY_NAME[a]}`)} />
        ))}
      </div>

      <Title>Perícias</Title>
      <div className="columns-2 gap-x-4">
        {SKILL_IDS.map((s) => (
          <Check key={s} on={d.skills[s].proficient} label={SKILLS[s].name} mod={d.skills[s].mod} disabled={!canRoll} onClick={() => go(withMod("1d20", d.skills[s].mod), SKILLS[s].name)} />
        ))}
      </div>
      <p className="mt-1 text-sm text-graphite">Bolinha cheia: tem proficiência ({signed(d.proficiency)}).</p>

      <Title>Talentos de {race.name.toLowerCase()} e {cls.name.toLowerCase()}</Title>
      <ul className="space-y-1.5">
        {[...race.traits.map((t) => ({ ...t, level: 0 })), ...cls.features.filter((f) => f.level <= c.level)].map((f) => (
          <li key={f.name} className="leading-snug">
            <strong>{f.name}.</strong> {f.text}
          </li>
        ))}
      </ul>

      <Title>Mochila e anotações</Title>
      <p>
        {armorOf(c.armor).name}
        {c.shield && ", escudo"}
        {race.darkvision && ". Enxerga no escuro até 18 m"}.
      </p>
      <div className="mt-2 flex gap-3">
        <NumberDraft label="Peças de ouro" value={c.gold} max={999_999} readOnly={!mine} onSave={(gold) => save({ gold })} />
        <NumberDraft label="PV temporários" value={c.tempHp} max={999} readOnly={!mine} onSave={(tempHp) => save({ tempHp })} />
      </div>
      <Notes value={c.notes} readOnly={!mine} onSave={(notes) => save({ notes })} />
    </article>
  );
}

function Stat({ label, value, onClick }: { label: string; value: string; onClick?: (() => void) | undefined }) {
  const body = (
    <>
      <dt className="font-hand text-[0.82rem] leading-tight font-semibold text-pen">{label}</dt>
      <dd className="font-title text-[1.7rem] leading-tight font-black text-ink">{value}</dd>
    </>
  );
  return onClick ? (
    <button type="button" className="roll" onClick={onClick} title={`Rolar ${label.toLowerCase()}`}>
      {body}
    </button>
  ) : (
    <div>{body}</div>
  );
}

function Check({ on, label, mod, onClick, disabled }: { on: boolean; label: string; mod: number; onClick: () => void; disabled: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="roll flex min-h-7 w-full break-inside-avoid items-center gap-1.5 px-1 text-left text-[0.95rem]" title={`Rolar ${label}`}>
      <i aria-hidden className={`size-2.5 shrink-0 rounded-full border-[1.6px] border-pen ${on ? "bg-pen" : ""}`} />
      <span className="min-w-0 flex-1 truncate">{label}</span>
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
        placeholder="Magias, itens, segredos, dívidas…"
        {...draft}
      />
    </label>
  );
}
