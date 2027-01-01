/** Criar um personagem é recortar um boneco: escolhe pela figura, o site faz as contas. */
import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { PENCILS, baseFor, derive, draftCharacter, finalAbilities, modOf, pointsLeft, skillRules, skillsLeft, spendPoints, type Character, type CharacterSummary } from "../../shared/character";
import { CLASS_GIST } from "../../shared/classes.text";
import { SUBCLASSES, bumpsOf, expertiseOf, featuresOf, gainsAt, type Feature } from "../../shared/classes";
import { signed } from "../../shared/dice";
import { formatMeters } from "../../shared/map";
import { plain, type Imported } from "../../shared/import";
import { ABILITIES, ABILITY_NAME, ARMOR_IDS, CLASS_IDS, RACE_IDS, SKILLS, SKILL_IDS, WEAPON_IDS, armorOf, classOf, raceOf, weaponOf, type Ability, type ClassId, type RaceId, type SkillId } from "../../shared/srd";
import { Btn, Cutout, Dialog, Field } from "../ui/kit";
import { Bring } from "./Bring";
import { useTable } from "./ctx";
import type { FullSheet } from "./Sheet";

const COLOR_NAME = ["vermelho", "laranja", "amarelo", "verde", "turquesa", "azul", "roxo", "rosa"];

/** O que a raça dá, tirado da própria tabela. */
function raceGist(id: RaceId): string {
  const r = raceOf(id);
  const plus = ABILITIES.filter((a) => r.bonus[a]);
  const bonus = plus.length === ABILITIES.length ? "+1 em todos os atributos" : [...plus.map((a) => `+${r.bonus[a]} em ${ABILITY_NAME[a]}`), r.freeBonus && `+1 em ${r.freeBonus} à escolha`].filter(Boolean).join(", ");
  return [bonus, r.darkvision && "Enxerga no escuro", r.speed < 9 && `Anda ${formatMeters(r.speed).replace(" ", "\u00a0")}, menos que os outros`].filter(Boolean).map((t) => `${String(t)}.`).join(" ");
}

type Props = { open: boolean; onClose: () => void; sheet?: FullSheet | undefined; startColor?: Character["color"]; /** Abre direto em trazer uma ficha pronta. */ bring?: boolean | undefined };
export function SheetMaker({ open, onClose, sheet, startColor = PENCILS[5], bring = false }: Props) {
  const [bringing, setBringing] = useState(bring);
  const [from, setFrom] = useState<Imported | null>(null);
  const [changed, setChanged] = useState(false);
  const unsaved = !changed || bringing ? undefined : sheet ? "Se fechar agora, a ficha fica como estava antes." : "Se fechar agora, este personagem se perde.";
  return (
    <Dialog open={open} onClose={onClose} unsaved={unsaved} title={sheet ? `Editar ${sheet.data.name}` : bringing ? "Trazer uma ficha" : from ? "Confira a ficha" : "Recorte seu personagem"} wide seed={47}>
      {bringing ? (
        <Bring color={startColor} onRead={(r) => (setFrom(r), setBringing(false))} onBack={() => setBringing(false)} />
      ) : (
        <Maker onClose={onClose} sheet={sheet} from={from} startColor={startColor} onBring={() => setBringing(true)} onChanged={setChanged} />
      )}
    </Dialog>
  );
}

type MakerProps = { onClose: () => void; sheet: FullSheet | undefined; from: Imported | null; startColor: Character["color"]; onBring: () => void; /** Tem trabalho que fechar jogaria fora. */ onChanged: (yes: boolean) => void };
function Maker({ onClose, sheet, from, startColor, onBring, onChanged }: MakerProps) {
  const { run } = useTable();
  const start = sheet?.data ?? from?.character;
  const [c, setC] = useState<Character>(() => start ?? draftCharacter("", "humano", "guerreiro", startColor));
  const [first] = useState(c);
  const changed = from !== null || JSON.stringify(c) !== JSON.stringify(first);
  // Antes de pintar: num aparelho lento, o toque fora da janela pode vir logo atrás da última letra.
  useLayoutEffect(() => onChanged(changed), [changed]);
  const nameField = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [armed, setArmed] = useState(false);
  /** Perícias que alguém escolheu: trocar a raça não as embaralha. */
  const [chosen, setChosen] = useState(start !== undefined);
  const set = (part: Partial<Character>) => setC((old) => ({ ...old, ...part }));
  const d = useMemo(() => derive(c), [c]);
  const site = useMemo(() => derive({ ...c, fixed: undefined }), [c]);
  const race = raceOf(c.race);
  const cls = classOf(c.cls);
  const sub = SUBCLASSES[c.cls];
  const rules = skillRules(c);
  const left = skillsLeft(rules, c.skills);
  const points = pointsLeft(c, start);
  const doubles = expertiseOf(c);
  const hp = sheet ? sheet.data.hp : from ? Math.min(from.character.hp, d.maxHp) : d.maxHp;
  const gains = sheet && c.cls === sheet.data.cls ? Array.from({ length: Math.max(0, c.level - sheet.data.level) }, (_, i) => gainsAt({ ...c, level: sheet.data.level + i + 1 })).flat() : [];

  const pickRace = (id: RaceId) => {
    const next = draftCharacter("", id, c.cls, c.color, c.level);
    const raced = { ...c, race: id, freeBonus: next.freeBonus };
    const mine = c.skills.filter((s) => !raceOf(id).skills?.includes(s));
    set({
      race: id,
      freeBonus: next.freeBonus,
      // Na ficha trazida os atributos já vieram somados: quem muda é a parte da raça.
      ...(from ? { base: baseFor(raced, finalAbilities(c)) } : {}),
      ...(chosen ? { skills: mine } : { skills: next.skills, expertise: next.expertise }),
    });
  };
  /** Classe nova traz a distribuição, as perícias e o equipamento dela. Numa ficha trazida, só a classe muda. */
  const pickClass = (id: ClassId) => {
    if (id === c.cls) return;
    if (from) return set({ cls: id, subclass: undefined, spells: undefined });
    const { base, freeBonus, skills, expertise, armor, shield, weapons } = draftCharacter("", c.race, id, c.color, c.level);
    setChosen(false);
    set({ cls: id, base, freeBonus, skills, expertise, armor, shield, weapons, subclass: undefined, fixed: undefined, spells: undefined });
  };
  const pickLevel = (level: number) => {
    const next = { ...c, level };
    const max = c.fixed?.maxHp;
    // PV rolados sobem o que o nível daria na média; a pessoa acerta depois.
    if (max) next.fixed = { ...c.fixed, maxHp: Math.max(1, max + derive({ ...next, fixed: undefined }).maxHp - site.maxHp) };
    if (!chosen) Object.assign(next, (({ skills, expertise }) => ({ skills, expertise }))(draftCharacter("", c.race, c.cls, c.color, level)));
    setC(next);
  };
  const toggleSkill = (s: SkillId) => {
    setChosen(true);
    set(c.skills.includes(s) ? { skills: c.skills.filter((x) => x !== s), expertise: c.expertise?.filter((x) => x !== s) } : { skills: [...c.skills, s] });
  };
  const toggleExpert = (s: SkillId) => (setChosen(true), set({ expertise: c.expertise?.includes(s) ? c.expertise.filter((x) => x !== s) : [...(c.expertise ?? []), s].slice(-8) }));
  const toggleFree = (a: Ability) => set({ freeBonus: c.freeBonus.includes(a) ? c.freeBonus.filter((x) => x !== a) : [...c.freeBonus, a].slice(-(race.freeBonus ?? 0)) });
  const fix = (part: NonNullable<Character["fixed"]>) => {
    const { maxHp, ac } = { ...c.fixed, ...part };
    set({ fixed: maxHp || ac ? { ...(maxHp ? { maxHp } : {}), ...(ac ? { ac } : {}) } : undefined });
  };

  const save = async () => {
    // O botão fica longe do nome: o foco leva a pessoa até o que falta.
    if (!c.name.trim()) return setError("Dê um nome ao personagem."), nameField.current?.focus();
    setBusy(true);
    const subclass = c.subclass?.trim();
    const data: Character = {
      ...c,
      name: c.name.trim(),
      hp,
      // Em branco ou com o nome da do SRD, é a que o site conhece.
      subclass: subclass && c.level >= sub.level && plain(subclass) !== plain(sub.name) ? subclass : undefined,
      background: c.background?.trim() || undefined,
      expertise: c.expertise?.length ? c.expertise : undefined,
    };
    const ok = await run({ t: "ficha.salvar", ...(sheet ? { sheetId: sheet.id } : {}), data });
    setBusy(false);
    if (ok) onClose();
  };

  const skillBtn = (s: SkillId) => (
    <Btn key={s} small aria-pressed={c.skills.includes(s)} onClick={() => toggleSkill(s)}>
      {SKILLS[s].name}
    </Btn>
  );
  // No celular o retrato encolhe para o lado do nome: grande, ele escondia que se escolhe raça e classe.
  const tight = window.innerWidth < 760;
  const trained = SKILL_IDS.filter((s) => c.skills.includes(s) || rules.given.includes(s));

  return (
    <>
      <div className="grid gap-x-8 gap-y-6 min-[760px]:grid-cols-[230px_1fr]">
        {from && <Came from={from} />}
        <div className="flex flex-col gap-4 max-[759px]:grid max-[759px]:grid-cols-[112px_minmax(0,1fr)] max-[759px]:gap-y-2.5 min-[760px]:sticky min-[760px]:top-0 min-[760px]:self-start">
          <div className="relative grid h-64 place-items-center border-[2px] max-[759px]:row-span-2 max-[759px]:h-auto border-dashed border-pen-soft bg-paper-2">
            <span key={`${c.race}${c.cls}`} className="animate-drop-in">
              <Cutout of={{ ...c, name: c.name || "?" }} h={tight ? 140 : 230} maxW={tight ? 100 : 205} label={`${race.name}, ${cls.name}`} />
            </span>
          </div>
          <Field ref={nameField} label="Nome" autoFocus={!sheet && !from} maxLength={40} value={c.name} onChange={(e) => (set({ name: e.target.value }), setError(null))} error={error} autoComplete="off" />
          <fieldset>
            <legend className="label mb-1">Lápis</legend>
            <div className="flex flex-wrap gap-1.5">
              {PENCILS.map((p, i) => (
                <button key={p} type="button" aria-label={COLOR_NAME[i]} aria-pressed={c.color === p} onClick={() => set({ color: p })} className={`size-8 rounded-full border-[1.8px] border-pen ${c.color === p ? "outline-[3px] outline-offset-2 outline-pen" : ""}`} style={{ background: `repeating-linear-gradient(128deg, ${p} 0 4px, color-mix(in oklab, ${p} 74%, white) 4px 6px)` }} />
              ))}
            </div>
          </fieldset>
          <p className="border-y-[1.6px] border-pen py-1.5 text-center max-[759px]:hidden">
            <strong>{hp < d.maxHp && from ? `${hp} de ${d.maxHp}` : d.maxHp}</strong> PV · CA <strong>{d.ac}</strong> · iniciativa <strong>{signed(d.initiative)}</strong>
          </p>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          {!start && (
            <p>
              Já tem uma ficha pronta?{" "}
              <button type="button" className="link" onClick={onBring}>
                Trazer de um PDF, do Foundry ou de um texto
              </button>
            </p>
          )}
          <Picks legend="Raça" about={raceGist(c.race)} ids={RACE_IDS} current={c.race} onPick={pickRace} name={(id) => raceOf(id).name} art={(id) => ({ name: c.name || "?", race: id, cls: c.cls, level: 1, color: c.color })} />
          <Picks legend="Classe" about={CLASS_GIST[c.cls]} ids={CLASS_IDS} current={c.cls} onPick={pickClass} name={(id) => classOf(id).name} art={(id) => ({ name: c.name || "?", race: c.race, cls: id, level: 1, color: c.color })} />

          <div className="flex flex-col gap-2">
            <fieldset className="flex items-center gap-3">
              <legend className="sr-only">Nível</legend>
              <span className="label">Nível</span>
              <Stepper value={c.level} min={1} max={20} label="nível" onChange={pickLevel} />
            </fieldset>
            {points > 0 && (
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span>
                  <span className="marked px-1 font-semibold">{points === 1 ? "Falta 1 ponto" : `Faltam ${points} pontos`}</span> de atributo que vieram com os níveis.
                </span>
                <Btn small onClick={() => set({ base: spendPoints(c, points) })}>
                  Somar por mim
                </Btn>
              </p>
            )}
            {gains.length > 0 ? (
              <section aria-label="O que chega agora">
                <h3 className="mt-1 text-xl text-pen">{c.level - sheet!.data.level === 1 ? `Chega no nível ${c.level}` : `Chega do nível ${sheet!.data.level + 1} ao ${c.level}`}</h3>
                <Gains list={gains} />
              </section>
            ) : (
              <details>
                <summary className="link w-fit">O que um {cls.name.toLowerCase()} de nível {c.level} sabe fazer</summary>
                <Gains list={featuresOf(c)} />
              </details>
            )}
          </div>

          <details open={start !== undefined} className="border-t-[1.6px] border-dashed border-pen-soft pt-3">
            <summary className="link w-fit">Ajustar atributos, perícias e equipamento</summary>
            <div className="mt-4 flex flex-col gap-6">
              <div className="grid gap-4 sm:grid-cols-2">
                {c.level >= sub.level && <Field label={sub.kind} maxLength={40} placeholder={sub.name} value={c.subclass ?? ""} onChange={(e) => set({ subclass: e.target.value || undefined })} hint={c.subclass && plain(c.subclass) !== plain(sub.name) ? "O site guarda o nome. O que ela dá, anote na ficha." : `Em branco, é ${sub.name}, com as regras prontas.`} autoComplete="off" />}
                <Field label="Antecedente" maxLength={40} placeholder="Acólito, forasteiro, marinheiro…" value={c.background ?? ""} onChange={(e) => set({ background: e.target.value || undefined })} hint="Dá duas das perícias de baixo." autoComplete="off" />
              </div>
              <fieldset>
                <legend className="label mb-1">Atributos antes do bônus de raça</legend>
                <p className="mb-2 text-sm text-graphite">
                  O conjunto padrão é 15, 14, 13, 12, 10 e 8.
                  {bumpsOf(c) > 0 && ` Até o nível ${c.level}, um ${cls.name.toLowerCase()} soma mais ${bumpsOf(c) * 2} pontos.`}
                </p>
                <div className="grid gap-x-6 gap-y-1.5 min-[470px]:grid-cols-2 sm:grid-cols-3">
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
                        <Stepper value={c.base[a]} min={1} max={30} label={ABILITY_NAME[a]} onChange={(v) => set({ base: { ...c.base, [a]: v } })} />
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
                <legend className="label mb-1.5">Perícias</legend>
                <p className="mb-2 text-sm text-graphite" role="status">
                  {left.own > 0 ? `Faltam ${left.own} da classe. ` : ""}
                  {left.free > 0 ? `Faltam ${left.free} de qualquer lista.` : left.free < 0 ? `${-left.free} além da conta. Vale se veio de um talento ou do mestre.` : left.own ? "" : "Tudo escolhido."}
                </p>
                <p className="mb-1 text-sm">
                  {rules.count} da lista de {cls.name.toLowerCase()}
                </p>
                <div className="flex flex-wrap gap-1.5">{rules.own.map(skillBtn)}</div>
                {rules.own.length + rules.given.length < SKILL_IDS.length && (
                  <>
                    <p className="mt-3 mb-1 text-sm">{rules.free} de qualquer lista: do antecedente{rules.free > 2 ? ", da raça ou da classe" : ""}</p>
                    <div className="flex flex-wrap gap-1.5">{SKILL_IDS.filter((s) => !rules.own.includes(s) && !rules.given.includes(s)).map(skillBtn)}</div>
                  </>
                )}
                {rules.given.length > 0 && (
                  <p className="mt-2 text-sm text-graphite">
                    {race.name} já vem com {rules.given.map((s) => SKILLS[s].name).join(" e ")}.
                  </p>
                )}
              </fieldset>
              {(doubles > 0 || Boolean(c.expertise?.length)) && (
                <fieldset>
                  <legend className="label mb-1.5">
                    Proficiência em dobro ({c.expertise?.length ?? 0} de {doubles})
                  </legend>
                  <div className="flex flex-wrap gap-1.5">
                    {trained.map((s) => (
                      <Btn key={s} small aria-pressed={c.expertise?.includes(s) ?? false} onClick={() => toggleExpert(s)}>
                        {SKILLS[s].name}
                      </Btn>
                    ))}
                  </div>
                </fieldset>
              )}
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
              <fieldset>
                <legend className="label mb-1.5">Acertar à mão</legend>
                <p className="mb-2 text-sm text-graphite">Para PV rolados e item mágico. Em branco, vale a conta do site.</p>
                <div className="grid max-w-sm grid-cols-2 gap-4">
                  <Fixed label="PV máximo" value={c.fixed?.maxHp} site={site.maxHp} max={999} onChange={(maxHp) => fix({ maxHp })} />
                  <Fixed label="CA" value={c.fixed?.ac} site={site.ac} max={40} onChange={(ac) => fix({ ac })} />
                </div>
              </fieldset>
            </div>
          </details>
        </div>
      </div>
      {/* Preso embaixo: a ficha é comprida, e no celular o botão ficava várias telas abaixo. */}
      <div data-foot className="sticky bottom-0 z-10 -mx-5 mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t-[1.6px] border-pen-soft bg-paper px-5 pt-3 pb-4 max-[759px]:pt-2">
        <p className="w-full text-sm min-[760px]:hidden">
          {race.name}, {cls.name.toLowerCase()} · <strong>{d.maxHp}</strong> PV · CA <strong>{d.ac}</strong>
        </p>
        <Btn look="main" className="text-lg" disabled={busy} onClick={() => void save()}>
          {sheet ? "Salvar" : "Recortar e entrar no jogo"}
        </Btn>
        {from && (
          <button type="button" className="link" onClick={onBring}>
            Trazer outra
          </button>
        )}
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
    </>
  );
}

/** O que a leitura achou e o que ficou em dúvida, antes de qualquer coisa. */
const Came = ({ from }: { from: Imported }) => (
  <section aria-label="Resultado da leitura" className="border-[1.8px] border-pen bg-paper-2 px-4 py-3 min-[760px]:col-span-2">
    <p>
      Li do {from.from}: {from.read.join(", ")}.
    </p>
    {from.check.length > 0 ? (
      <>
        <h3 className="mt-2 text-xl text-pen">Confira antes de salvar</h3>
        <ul className="mt-1 list-disc space-y-1 pl-5 leading-snug marker:text-red">
          {from.check.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </>
    ) : (
      <p className="font-semibold text-pen">Tudo bateu com as contas do site.</p>
    )}
  </section>
);

const Gains = ({ list }: { list: Feature[] }) => (
  <ul className="mt-2 space-y-1 leading-snug">
    {list.map((f) => (
      <li key={`${f.level}${f.name}`}>
        <strong>{f.name}.</strong> {f.text}
      </li>
    ))}
  </ul>
);

function Fixed({ label, value, site, max, onChange }: { label: string; value: number | undefined; site: number; max: number; onChange: (n: number | undefined) => void }) {
  return <Field label={label} inputMode="numeric" className="tabular-nums" placeholder={String(site)} value={value ?? ""} onChange={(e) => onChange(Math.min(max, Number(e.target.value.replace(/\D/g, ""))) || undefined)} hint={value && value !== site ? `A conta do site dá ${site}.` : ""} autoComplete="off" />;
}

function Picks<T extends string>({ legend, about, ids, current, onPick, name, art }: { legend: string; /** Uma frase sobre a escolhida. */ about: string; ids: T[]; current: T; onPick: (id: T) => void; name: (id: T) => string; art: (id: T) => CharacterSummary }) {
  const titleId = useId();
  return (
    // No computador a frase fica ao lado do título, para tudo caber numa tela; no celular, embaixo das figuras, para não as empurrar.
    <div role="group" aria-labelledby={titleId} className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 gap-y-1.5">
      <span id={titleId} className="label max-[759px]:col-span-2">
        {legend}
      </span>
      <p className="leading-snug max-[759px]:order-3 max-[759px]:col-span-2" aria-live="polite">
        <strong className="text-pen">{name(current)}.</strong> {about}
      </p>
      <div className="col-span-2 grid grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-1.5 max-[480px]:grid-cols-4 max-[480px]:gap-1">
        {ids.map((id) => (
          <button key={id} type="button" aria-pressed={id === current} onClick={() => onPick(id)} className={`flex flex-col items-center justify-end gap-1 border-[1.6px] px-0.5 pt-1.5 pb-1 transition-transform hover:-translate-y-0.5 ${id === current ? "border-pen bg-marker" : "border-grid hover:border-pen-soft"}`}>
            <Cutout of={art(id)} h={66} maxW={78} />
            <span className="max-w-full font-hand text-[0.84rem] leading-tight font-semibold text-pen max-[480px]:text-[0.74rem]">{name(id)}</span>
          </button>
        ))}
      </div>
    </div>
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
