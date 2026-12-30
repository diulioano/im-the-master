/** Criar um personagem é recortar um boneco: escolhe pela figura, o site faz as contas. */
import { useMemo, useState } from "react";
import { PENCILS, derive, draftCharacter, finalAbilities, modOf, skillChoices, type Character, type CharacterSummary } from "../../shared/character";
import { signed } from "../../shared/dice";
import { ABILITIES, ABILITY_NAME, ARMOR_IDS, CLASS_IDS, RACE_IDS, SKILLS, WEAPON_IDS, armorOf, classOf, raceOf, weaponOf, type Ability, type ClassId, type RaceId, type SkillId } from "../../shared/srd";
import { Btn, Cutout, Dialog, Field } from "../ui/kit";
import { useTable } from "./ctx";
import type { FullSheet } from "./Sheet";

const COLOR_NAME = ["vermelho", "laranja", "amarelo", "verde", "turquesa", "azul", "roxo", "rosa"];

export function SheetMaker({ open, onClose, sheet, startColor = PENCILS[5] }: { open: boolean; onClose: () => void; sheet?: FullSheet | undefined; startColor?: Character["color"] }) {
  return (
    <Dialog open={open} onClose={onClose} title={sheet ? `Editar ${sheet.data.name}` : "Recorte seu personagem"} wide seed={47}>
      <Maker onClose={onClose} sheet={sheet} startColor={startColor} />
    </Dialog>
  );
}

function Maker({ onClose, sheet, startColor }: { onClose: () => void; sheet: FullSheet | undefined; startColor: Character["color"] }) {
  const { run } = useTable();
  const [c, setC] = useState<Character>(() => sheet?.data ?? draftCharacter("", "humano", "guerreiro", startColor));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [armed, setArmed] = useState(false);
  const set = (part: Partial<Character>) => setC((old) => ({ ...old, ...part }));
  const d = useMemo(() => derive(c), [c]);
  const race = raceOf(c.race);
  const { count, options } = skillChoices(c.race, c.cls);

  const pickRace = (id: RaceId) => {
    const next = skillChoices(id, c.cls);
    const kept = c.skills.filter((s) => next.options.includes(s)).slice(0, next.count);
    const more = next.options.filter((s) => !kept.includes(s)).slice(0, next.count - kept.length);
    set({ race: id, skills: [...kept, ...more], freeBonus: draftCharacter("", id, c.cls, c.color).freeBonus });
  };
  /** Classe nova traz a distribuição, as perícias e o equipamento dela. */
  const pickClass = (id: ClassId) => {
    const { base, freeBonus, skills, armor, shield, weapons } = draftCharacter("", c.race, id, c.color);
    set({ cls: id, base, freeBonus, skills, armor, shield, weapons });
  };
  const toggleSkill = (s: SkillId) => set({ skills: c.skills.includes(s) ? c.skills.filter((x) => x !== s) : c.skills.length < count ? [...c.skills, s] : c.skills });
  const toggleFree = (a: Ability) => set({ freeBonus: c.freeBonus.includes(a) ? c.freeBonus.filter((x) => x !== a) : [...c.freeBonus, a].slice(-(race.freeBonus ?? 0)) });

  const save = async () => {
    if (!c.name.trim()) return setError("Dê um nome ao personagem.");
    setBusy(true);
    const ok = await run({ t: "ficha.salvar", ...(sheet ? { sheetId: sheet.id } : {}), data: { ...c, name: c.name.trim(), hp: sheet ? c.hp : d.maxHp } });
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <div className="grid gap-x-8 gap-y-6 min-[760px]:grid-cols-[230px_1fr]">
      <div className="flex flex-col gap-4 min-[760px]:sticky min-[760px]:top-0 min-[760px]:self-start">
        <div className="relative grid h-64 place-items-center border-[2px] border-dashed border-pen-soft bg-paper-2">
          <span key={`${c.race}${c.cls}`} className="animate-drop-in">
            <Cutout of={{ ...c, name: c.name || "?" }} h={230} maxW={205} label={`${race.name}, ${classOf(c.cls).name}`} />
          </span>
        </div>
        <Field label="Nome" autoFocus={!sheet} maxLength={40} value={c.name} onChange={(e) => (set({ name: e.target.value }), setError(null))} error={error} autoComplete="off" />
        <fieldset>
          <legend className="label mb-1">Lápis</legend>
          <div className="flex flex-wrap gap-1.5">
            {PENCILS.map((p, i) => (
              <button key={p} type="button" aria-label={COLOR_NAME[i]} aria-pressed={c.color === p} onClick={() => set({ color: p })} className={`size-8 rounded-full border-[1.8px] border-pen ${c.color === p ? "outline-[3px] outline-offset-2 outline-pen" : ""}`} style={{ background: `repeating-linear-gradient(128deg, ${p} 0 4px, color-mix(in oklab, ${p} 74%, white) 4px 6px)` }} />
            ))}
          </div>
        </fieldset>
        <p className="border-y-[1.6px] border-pen py-1.5 text-center">
          <strong>{d.maxHp}</strong> PV · CA <strong>{d.ac}</strong> · iniciativa <strong>{signed(d.initiative)}</strong>
        </p>
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        <Picks legend="Raça" ids={RACE_IDS} current={c.race} onPick={pickRace} name={(id) => raceOf(id).name} art={(id) => ({ name: c.name || "?", race: id, cls: c.cls, level: 1, color: c.color })} />
        <Picks legend="Classe" ids={CLASS_IDS} current={c.cls} onPick={pickClass} name={(id) => classOf(id).name} art={(id) => ({ name: c.name || "?", race: c.race, cls: id, level: 1, color: c.color })} />

        <fieldset className="flex items-center gap-3">
          <legend className="sr-only">Nível</legend>
          <span className="label">Nível</span>
          <Stepper value={c.level} min={1} max={20} label="nível" onChange={(level) => set({ level })} />
        </fieldset>

        <details open={Boolean(sheet)} className="border-t-[1.6px] border-dashed border-pen-soft pt-3">
          <summary className="link w-fit">Ajustar atributos, perícias e equipamento</summary>
          <div className="mt-4 flex flex-col gap-6">
            <fieldset>
              <legend className="label mb-1">Atributos antes do bônus de raça</legend>
              <p className="mb-2 text-sm text-graphite">O conjunto padrão é 15, 14, 13, 12, 10 e 8.</p>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 sm:grid-cols-3">
                {ABILITIES.map((a) => {
                  const total = finalAbilities(c)[a];
                  return (
                    <div key={a} className="flex items-center justify-between gap-2">
                      <span className="text-sm leading-tight">
                        {ABILITY_NAME[a]}
                        <span className="block text-graphite">
                          fica {total} ({signed(modOf(total))})
                        </span>
                      </span>
                      <Stepper value={c.base[a]} min={1} max={20} label={ABILITY_NAME[a]} onChange={(v) => set({ base: { ...c.base, [a]: v } })} />
                    </div>
                  );
                })}
              </div>
              {race.freeBonus && (
                <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                  +1 em {race.freeBonus} atributos:
                  {ABILITIES.filter((a) => !race.bonus[a]).map((a) => (
                    <Btn key={a} small aria-pressed={c.freeBonus.includes(a)} onClick={() => toggleFree(a)}>
                      {ABILITY_NAME[a]}
                    </Btn>
                  ))}
                </p>
              )}
            </fieldset>
            <fieldset>
              <legend className="label mb-1.5">
                Perícias ({c.skills.length} de {count})
              </legend>
              <div className="flex flex-wrap gap-1.5">
                {options.map((s) => (
                  <Btn key={s} small aria-pressed={c.skills.includes(s)} disabled={!c.skills.includes(s) && c.skills.length >= count} onClick={() => toggleSkill(s)}>
                    {SKILLS[s].name}
                  </Btn>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="label mb-1.5">Armadura e armas</legend>
              <div className="mb-3 flex flex-wrap items-center gap-4">
                <select aria-label="Armadura" className="field field-sm w-auto" value={c.armor} onChange={(e) => set({ armor: e.target.value as Character["armor"] })}>
                  {ARMOR_IDS.map((a) => (
                    <option key={a} value={a}>
                      {armorOf(a).name}
                    </option>
                  ))}
                </select>
                <label className="flex cursor-pointer items-center gap-2">
                  <input type="checkbox" className="size-5 accent-pen" checked={c.shield} onChange={(e) => set({ shield: e.target.checked })} /> Escudo
                </label>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {WEAPON_IDS.map((w) => (
                  <Btn key={w} small aria-pressed={c.weapons.includes(w)} disabled={!c.weapons.includes(w) && c.weapons.length >= 6} onClick={() => set({ weapons: c.weapons.includes(w) ? c.weapons.filter((x) => x !== w) : [...c.weapons, w] })}>
                    {weaponOf(w).name}
                  </Btn>
                ))}
              </div>
            </fieldset>
          </div>
        </details>

        <div className="flex flex-wrap items-center gap-4">
          <Btn look="main" className="text-lg" disabled={busy} onClick={() => void save()}>
            {sheet ? "Salvar" : "Recortar e entrar no jogo"}
          </Btn>
          {sheet &&
            (armed ? (
              <Btn look="red" onClick={() => void run({ t: "ficha.apagar", sheetId: sheet.id }).then((ok) => ok && onClose())}>
                Apagar mesmo {sheet.data.name}
              </Btn>
            ) : (
              <button type="button" className="link" onClick={() => setArmed(true)}>
                Apagar ficha
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}

function Picks<T extends string>({ legend, ids, current, onPick, name, art }: { legend: string; ids: T[]; current: T; onPick: (id: T) => void; name: (id: T) => string; art: (id: T) => CharacterSummary }) {
  return (
    <fieldset>
      <legend className="label mb-1.5">{legend}</legend>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-1.5">
        {ids.map((id) => (
          <button key={id} type="button" aria-pressed={id === current} onClick={() => onPick(id)} className={`flex flex-col items-center justify-end gap-1 border-[1.6px] px-1 pt-1.5 pb-1 transition-transform hover:-translate-y-0.5 ${id === current ? "border-pen bg-marker" : "border-grid hover:border-pen-soft"}`}>
            <Cutout of={art(id)} h={66} maxW={78} />
            <span className="font-hand text-[0.84rem] leading-tight font-semibold text-pen">{name(id)}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (v: number) => void; label: string }) {
  return (
    <span className="inline-flex items-center" role="group" aria-label={label}>
      <Btn small icon disabled={value <= min} aria-label={`Diminuir ${label}`} onClick={() => onChange(value - 1)}>
        −
      </Btn>
      <span className="w-8 text-center font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <Btn small icon disabled={value >= max} aria-label={`Aumentar ${label}`} onClick={() => onChange(value + 1)}>
        +
      </Btn>
    </span>
  );
}
