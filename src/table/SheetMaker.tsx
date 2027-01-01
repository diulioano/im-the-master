/** Criar um personagem é recortar um boneco: escolhe pela figura, o site mostra cada detalhe e faz as contas. */
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Dices } from "lucide-react";
import { PENCILS, armName, baseFor, derive, draftCharacter, finalAbilities, pointsLeft, skillRules, skillsLeft, spendPoints, type Character, type CharacterSummary } from "../../shared/character";
import { CLASS_GIST } from "../../shared/classes.text";
import { SUBCLASSES, bumpsOf, countersOf, expertiseOf, featuresOf, gainsAt, magicOf, type Feature } from "../../shared/classes";
import { signed } from "../../shared/dice";
import { formatMeters } from "../../shared/map";
import { plain, type Imported } from "../../shared/import";
import { haul, holds, stash, unstash, type NewItem } from "../../shared/items";
import { SKILL_RULES } from "../../shared/rules";
import {
  ADVENTURE_PACKS,
  BACKGROUNDS,
  NOTES_LIMIT,
  USEFUL_ITEMS,
  classProficiencySummary,
  findBackground,
  packItems,
  suggestName,
} from "../../shared/sheet-guide";
import { ABILITIES, ABILITY_NAME, CLASS_IDS, RACE_IDS, SKILLS, SKILL_IDS, armorOf, classOf, raceOf, weaponOf, type Ability, type ClassId, type RaceId, type SkillId } from "../../shared/srd";
import { Btn, Cutout, Dialog, Field } from "../ui/kit";
import { isCalm } from "../ui/motion";
import { AbilityPicker } from "./AbilityPicker";
import { Bring } from "./Bring";
import { GearPicker } from "./GearPicker";
import { useTable } from "./ctx";
import type { FullSheet } from "./Sheet";

const COLOR_NAME = ["vermelho", "laranja", "amarelo", "verde", "turquesa", "azul", "roxo", "rosa"];

type MakerTab = "quem" | "atributos" | "pericias" | "equipamento" | "mochila";
const MAKER_TABS: readonly { id: MakerTab; label: string }[] = [
  { id: "quem", label: "Quem é" },
  { id: "atributos", label: "Atributos" },
  { id: "pericias", label: "Perícias" },
  { id: "equipamento", label: "Equipamento" },
  { id: "mochila", label: "Mochila" },
];

/** O que a raça dá, tirado da própria tabela. */
function raceGist(id: RaceId): string {
  const r = raceOf(id);
  const plus = ABILITIES.filter((a) => r.bonus[a]);
  const bonus =
    plus.length === ABILITIES.length
      ? "+1 em todos os atributos"
      : [...plus.map((a) => `+${r.bonus[a]} em ${ABILITY_NAME[a]}`), r.freeBonus && `+1 em ${r.freeBonus} à escolha`].filter(Boolean).join(", ");
  return [bonus, r.darkvision && "Enxerga no escuro", r.speed < 9 && `Anda ${formatMeters(r.speed).replace(" ", "\u00a0")}, menos que os outros`]
    .filter(Boolean)
    .map((t) => `${String(t)}.`)
    .join(" ");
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
  const [tab, setTab] = useState<MakerTab>("quem");
  const changed = from !== null || JSON.stringify(c) !== JSON.stringify(first);
  // Antes de pintar: num aparelho lento, o toque fora da janela pode vir logo atrás da última letra.
  useLayoutEffect(() => onChanged(changed), [changed]);
  const nameField = useRef<HTMLInputElement>(null);
  const tabsTop = useRef<HTMLDivElement>(null);
  const tablistRef = useRef<HTMLDivElement>(null);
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
  // Só cobra pontos de atributo de nível quando há aumento ganho (evita falso aviso ao baixar valores no modo Compra no nível 1).
  const gainedBumps = bumpsOf(c) - (start ? bumpsOf(start) : 0);
  const points = gainedBumps > 0 ? pointsLeft(c, start) : 0;
  const doubles = expertiseOf(c);
  const freeLeft = Math.max(0, (race.freeBonus ?? 0) - c.freeBonus.length);
  const expertLeft = Math.max(0, doubles - (c.expertise?.length ?? 0));
  const hp = sheet ? sheet.data.hp : from ? Math.min(from.character.hp, d.maxHp) : d.maxHp;
  const gains =
    sheet && c.cls === sheet.data.cls
      ? Array.from({ length: Math.max(0, c.level - sheet.data.level) }, (_, i) => gainsAt({ ...c, level: sheet.data.level + i + 1 })).flat()
      : [];
  const activeBg = findBackground(c.background);
  const magic = magicOf(c);
  const counters = countersOf(c);
  const packsSorted = useMemo(
    () =>
      [...ADVENTURE_PACKS].sort(
        (a, b) => Number(b.recommendedFor.includes(c.cls)) - Number(a.recommendedFor.includes(c.cls)),
      ),
    [c.cls],
  );

  useEffect(() => {
    const bar = tablistRef.current;
    const on = bar?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (bar && on) {
      bar.scrollTo({
        left: on.offsetLeft + on.offsetWidth / 2 - bar.clientWidth / 2,
        behavior: isCalm() ? "auto" : "smooth",
      });
    }
  }, [tab]);

  const goTab = (next: MakerTab) => {
    setTab(next);
    const scroller = tabsTop.current?.closest(".overflow-y-auto");
    if (scroller && scroller.scrollTop > 0) {
      scroller.scrollTo({ top: 0, behavior: "auto" });
    }
  };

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
  const applyBgSkills = (skills: readonly SkillId[]) => {
    setChosen(true);
    const merged = [...new Set([...c.skills, ...skills.filter((s) => !rules.given.includes(s))])].slice(0, 18);
    set({ skills: merged });
  };
  const suggestSkills = () => {
    const fresh = draftCharacter("", c.race, c.cls, c.color, c.level);
    setChosen(false);
    set({ skills: fresh.skills, expertise: fresh.expertise });
  };
  const toggleExpert = (s: SkillId) =>
    (setChosen(true), set({ expertise: c.expertise?.includes(s) ? c.expertise.filter((x) => x !== s) : [...(c.expertise ?? []), s].slice(-8) }));
  const toggleFree = (a: Ability) =>
    set({ freeBonus: c.freeBonus.includes(a) ? c.freeBonus.filter((x) => x !== a) : [...c.freeBonus, a].slice(-(race.freeBonus ?? 0)) });
  const fix = (part: NonNullable<Character["fixed"]>) => {
    const { maxHp, ac } = { ...c.fixed, ...part };
    set({ fixed: maxHp || ac ? { ...(maxHp ? { maxHp } : {}), ...(ac ? { ac } : {}) } : undefined });
  };
  const resetGear = () => {
    const k = classOf(c.cls);
    set({ armor: k.armor, shield: k.shield ?? false, weapons: [...k.weapons] });
  };

  const focusName = () => {
    nameField.current?.scrollIntoView({ block: "center", behavior: isCalm() ? "auto" : "smooth" });
    nameField.current?.focus();
  };

  const bag = c.items ?? [];
  const carry = (these: NewItem[], on: boolean) => {
    const items = on ? stash(bag, these, () => crypto.randomUUID()) : unstash(bag, these);
    if (items) set({ items: items.length ? items : undefined });
  };

  const save = async () => {
    // O botão fica longe do nome: o foco leva a pessoa até o que falta.
    if (!c.name.trim()) return setError("Dê um nome ao personagem."), focusName();
    setBusy(true);
    const subclass = c.subclass?.trim();
    const data: Character = {
      ...c,
      name: c.name.trim(),
      hp,
      // O mestre pode ter entregado ouro com o montador aberto: quem não mexeu no número não o apaga.
      gold: sheet && c.gold === first.gold ? sheet.data.gold : c.gold,
      // Em branco ou com o nome da do SRD, é a que o site conhece.
      subclass: subclass && c.level >= sub.level && plain(subclass) !== plain(sub.name) ? subclass : undefined,
      background: c.background?.trim() || undefined,
      expertise: c.expertise?.length ? c.expertise : undefined,
    };
    const ok = await run({ t: "ficha.salvar", ...(sheet ? { sheetId: sheet.id } : {}), data });
    setBusy(false);
    if (ok) onClose();
  };

  // No celular o retrato encolhe para o lado do nome: grande, ele escondia que se escolhe raça e classe.
  const tight = typeof window !== "undefined" && window.innerWidth < 760;
  const trained = SKILL_IDS.filter((s) => c.skills.includes(s) || rules.given.includes(s));
  const tabIndex = MAKER_TABS.findIndex((t) => t.id === tab);
  const prevTab = tabIndex > 0 ? MAKER_TABS[tabIndex - 1] : undefined;
  const nextTab = tabIndex < MAKER_TABS.length - 1 ? MAKER_TABS[tabIndex + 1] : undefined;

  const pending: { label: string; action: () => void }[] = [];
  if (!c.name.trim()) pending.push({ label: "Dar um nome", action: focusName });
  if (points > 0) pending.push({ label: `${points} ${points === 1 ? "pt" : "pts"} de nível`, action: () => goTab("atributos") });
  if (freeLeft > 0) pending.push({ label: `+${freeLeft} livre (${race.name})`, action: () => goTab("atributos") });
  if (left.own > 0 || left.free > 0) pending.push({ label: `Escolher perícias`, action: () => goTab("pericias") });
  if (expertLeft > 0) pending.push({ label: `${expertLeft} prof. em dobro`, action: () => goTab("pericias") });
  if (c.weapons.length + (c.arms?.length ?? 0) === 0) pending.push({ label: "Sem arma", action: () => goTab("equipamento") });

  const tabBadge = (id: MakerTab): string | null => {
    if (id === "atributos" && points + freeLeft > 0) return String(points + freeLeft);
    if (id === "pericias" && left.own + Math.max(0, left.free) + expertLeft > 0) return String(left.own + Math.max(0, left.free) + expertLeft);
    if (id === "equipamento") return String(c.weapons.length + (c.arms?.length ?? 0));
    return null;
  };

  const raceBonuses = ABILITIES.filter((a) => race.bonus[a]).map((a) => `+${race.bonus[a]} ${ABILITY_NAME[a].slice(0, 3).toUpperCase()}`);
  const colorIdx = PENCILS.indexOf(c.color);

  const skillCard = (s: SkillId) => {
    const on = c.skills.includes(s);
    const mod = d.skills[s].mod;
    const fromBg = activeBg?.skills.includes(s);
    return (
      <button
        key={s}
        type="button"
        aria-pressed={on}
        onClick={() => toggleSkill(s)}
        className="gear-card flex items-start gap-2.5 p-2.5 text-left"
      >
        <i
          aria-hidden
          className={`mt-1 size-3 shrink-0 rounded-full border-[1.8px] border-pen ${on ? "bg-pen" : "bg-paper"} ${c.expertise?.includes(s) ? "outline-[1.6px] outline-offset-[1.6px] outline-pen" : ""}`}
        />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 leading-tight">
            <span className={`font-semibold ${on ? "text-pen" : "text-ink"}`}>
              {SKILLS[s].name}{" "}
              <span className="text-[0.72rem] font-normal text-graphite">{ABILITY_NAME[SKILLS[s].ability].slice(0, 3).toUpperCase()}</span>
            </span>
            <strong className="font-title text-lg leading-none font-black text-pen tabular-nums">{signed(mod)}</strong>
          </span>
          <span className="mt-0.5 block text-xs leading-snug text-graphite">{SKILL_RULES[s].text}</span>
          {fromBg && <span className="marked mt-1 inline-block px-1 font-hand text-[0.7rem] font-semibold text-pen">Do antecedente</span>}
        </span>
      </button>
    );
  };

  return (
    <>
      <div className="grid gap-x-7 gap-y-4 pt-1.5 min-[760px]:grid-cols-[224px_1fr]">
        {from && <Came from={from} />}

        {/* Coluna esquerda: Cartão vivo do personagem */}
        <aside
          aria-label="Resumo do personagem"
          className="flex flex-col gap-2 max-[759px]:grid max-[759px]:grid-cols-[108px_minmax(0,1fr)] max-[759px]:items-start max-[759px]:gap-x-3 max-[759px]:gap-y-2 min-[760px]:sticky min-[760px]:top-1.5 min-[760px]:self-start"
        >
          <div
            className="portrait relative !m-[5px] !w-[calc(100%-10px)] place-items-end justify-center overflow-hidden pt-2 max-[759px]:row-span-2 max-[759px]:h-[126px] max-[759px]:self-start min-[760px]:h-[132px]"
            style={{ "--hue": c.color } as CSSProperties}
          >
            <span key={`${c.race}${c.cls}`} className="animate-drop-in">
              <Cutout of={{ ...c, name: c.name || "?" }} h={tight ? 106 : 118} maxW={tight ? 88 : 148} label={`${race.name}, ${cls.name}`} />
            </span>
          </div>

          <div>
            <div className="mb-0.5 flex items-baseline justify-between gap-2">
              <label className="label text-sm" htmlFor="maker-name">
                Nome
              </label>
              <button
                type="button"
                className="link reach inline-flex items-center gap-1 text-xs"
                title={`Sortear um nome de ${race.name.toLowerCase()}`}
                onClick={() => {
                  set({ name: suggestName(c.race, c.name) });
                  setError(null);
                }}
              >
                <Dices size={13} strokeWidth={2.4} aria-hidden /> Sugerir
              </button>
            </div>
            <input
              id="maker-name"
              ref={nameField}
              className="field field-sm"
              data-autofocus={!sheet && !from || undefined}
              maxLength={40}
              value={c.name}
              aria-invalid={error ? true : undefined}
              placeholder={`Ex.: ${suggestName(c.race, "", () => 1)}`}
              onChange={(e) => (set({ name: e.target.value }), setError(null))}
              autoComplete="off"
            />
            {error && <p className="mt-1 text-xs font-semibold text-red">{error}</p>}
          </div>

          <fieldset>
            <legend className="label mb-1 text-sm">
              Lápis <span className="text-xs font-normal text-graphite">({COLOR_NAME[colorIdx] ?? "azul"})</span>
            </legend>
            <div className="flex flex-wrap gap-1.5 min-[760px]:gap-1">
              {PENCILS.map((p, i) => (
                <button
                  key={p}
                  type="button"
                  aria-label={COLOR_NAME[i]}
                  aria-pressed={c.color === p}
                  onClick={() => set({ color: p })}
                  className={`size-[23px] rounded-full border-[1.8px] border-pen max-[759px]:size-8 pointer-coarse:size-9 ${c.color === p ? "outline-[2.5px] outline-offset-1 outline-pen" : ""}`}
                  style={{ background: `repeating-linear-gradient(128deg, ${p} 0 4px, color-mix(in oklab, ${p} 74%, white) 4px 6px)` }}
                />
              ))}
            </div>
          </fieldset>

          {/* Resumo vivo no desktop */}
          <div className="hidden flex-col gap-1.5 min-[760px]:flex">
            <dl className="grid grid-cols-3 gap-x-1 gap-y-0.5 border-y-[1.6px] border-pen py-1.5 text-center">
              {[
                ["PV", hp < d.maxHp && from ? `${hp}/${d.maxHp}` : String(d.maxHp)],
                ["CA", String(d.ac)],
                ["Inic.", signed(d.initiative)],
                ["Anda", formatMeters(d.speed).replace(" m", "\u00a0m")],
                ["Perc.", String(d.passivePerception)],
                ["Prof.", signed(d.proficiency)],
              ].map(([label, val]) => (
                <div key={label} className="leading-none">
                  <dd className="font-title text-[1.2rem] font-black text-ink tabular-nums">{val}</dd>
                  <dt className="font-hand text-[0.7rem] font-semibold text-pen">{label}</dt>
                </div>
              ))}
            </dl>

            {d.spell && (
              <p className="rounded-[3px] bg-paper-2 px-2 py-0.5 text-center text-[0.74rem] text-graphite">
                Magia ({ABILITY_NAME[d.spell.ability].slice(0, 3).toUpperCase()}): CD <strong className="text-pen">{d.spell.dc}</strong> · <strong className="text-pen">{signed(d.spell.attack)}</strong>
              </p>
            )}

            <button
              type="button"
              className="roll border border-grid bg-paper-2/70 px-2 py-1 text-left text-xs leading-snug"
              onClick={() => goTab("equipamento")}
            >
              <span className="block font-hand font-semibold text-pen">
                Equipamento: <span className="font-body font-normal text-ink">{armorOf(c.armor).name}{c.shield ? " + esc." : ""}</span>
              </span>
              <span className="block truncate text-[0.72rem] text-graphite">
                {[...(c.arms ?? []).map(armName), ...c.weapons.map((id) => weaponOf(id).name)].join(", ") || "Nenhuma arma"}
              </span>
            </button>

            {pending.length > 0 && (
              <div className="flex flex-col gap-1 border-t border-dashed border-pen-soft pt-1.5">
                <p className="font-hand text-[0.72rem] font-semibold text-graphite">Vale conferir:</p>
                <div className="flex flex-wrap gap-1">
                  {pending.map((item) => (
                    <button key={item.label} type="button" className="marked roll reach px-1.5 py-0.5 font-hand text-[0.72rem] font-semibold text-pen" onClick={item.action}>
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Coluna direita: divisórias de caderno */}
        <div className="flex min-w-0 flex-col gap-4" ref={tabsTop}>
          <div className="sticky top-0 z-10 -mx-0.5 bg-paper px-0.5 pt-1 shadow-[inset_0_-1.8px_0_var(--color-pen)]">
            <div
              ref={tablistRef}
              role="tablist"
              aria-label="Partes da criação"
              className="no-bar flex gap-1 overflow-x-auto max-[759px]:pr-7 max-[759px]:[mask-image:linear-gradient(90deg,#000_calc(100%-26px),transparent)]"
            >
              {MAKER_TABS.map((t) => {
                const badge = tabBadge(t.id);
                const alert = (t.id === "atributos" && points + freeLeft > 0) || (t.id === "pericias" && left.own + Math.max(0, left.free) + expertLeft > 0);
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    id={`maker-tab-${t.id}`}
                    aria-selected={tab === t.id}
                    aria-controls="maker-panel"
                    className="maker-tab"
                    onClick={() => goTab(t.id)}
                  >
                    {t.label}
                    {badge && (
                      <span className={`ml-1.5 inline-block rounded-full px-1.5 font-body text-[0.72rem] leading-[1.35] font-bold tabular-nums ${alert ? "bg-marker text-pen" : "bg-paper-2 text-graphite"}`}>
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div id="maker-panel" role="tabpanel" aria-labelledby={`maker-tab-${tab}`} className="flex min-w-0 flex-col gap-5 pb-2">
            {/* ---------- ABA 1: QUEM É ---------- */}
            {tab === "quem" && (
              <>
                {!start && (
                  <p className="text-sm">
                    Já tem uma ficha pronta?{" "}
                    <button type="button" className="link" onClick={onBring}>
                      Trazer de um PDF, do Foundry ou de um texto
                    </button>
                  </p>
                )}

                <Picks
                  legend="Raça"
                  about={raceGist(c.race)}
                  ids={RACE_IDS}
                  current={c.race}
                  onPick={pickRace}
                  name={(id) => raceOf(id).name}
                  art={(id) => ({ name: c.name || "?", race: id, cls: c.cls, level: 1, color: c.color })}
                />
                <section aria-label={`Detalhes de ${race.name}`} className="rounded-[4px] border-[1.6px] border-grid bg-paper-2/70 px-3.5 py-2.5 text-sm">
                  <div className="mb-1.5 flex flex-wrap gap-1.5">
                    {raceBonuses.map((b) => (
                      <span key={b} className="marked px-1.5 font-hand text-xs font-semibold text-pen">
                        {b}
                      </span>
                    ))}
                    {race.freeBonus && (
                      <span className="marked px-1.5 font-hand text-xs font-semibold text-pen">
                        +1 em {race.freeBonus} à escolha
                      </span>
                    )}
                    <span className="rounded-[2px] border border-grid bg-paper px-1.5 text-xs text-graphite">Anda {formatMeters(race.speed)}</span>
                    <span className="rounded-[2px] border border-grid bg-paper px-1.5 text-xs text-graphite">Tamanho {race.size}</span>
                    {race.darkvision && <span className="rounded-[2px] border border-grid bg-paper px-1.5 text-xs text-graphite">Visão no escuro 18 m</span>}
                    {race.skills?.map((s) => (
                      <span key={s} className="rounded-[2px] border border-grid bg-paper px-1.5 text-xs text-graphite">
                        Perícia: {SKILLS[s].name}
                      </span>
                    ))}
                  </div>
                  <ul className="space-y-1 leading-snug text-ink">
                    {race.traits.map((t) => (
                      <li key={t.name}>
                        <strong className="text-pen">{t.name}.</strong> {t.text}
                      </li>
                    ))}
                  </ul>
                </section>

                <Picks
                  legend="Classe"
                  about={CLASS_GIST[c.cls]}
                  ids={CLASS_IDS}
                  current={c.cls}
                  onPick={pickClass}
                  name={(id) => classOf(id).name}
                  art={(id) => ({ name: c.name || "?", race: c.race, cls: id, level: 1, color: c.color })}
                />
                <section aria-label={`Detalhes de ${cls.name}`} className="rounded-[4px] border-[1.6px] border-grid bg-paper-2/70 px-3.5 py-2.5 text-sm">
                  <div className="mb-1 flex flex-wrap gap-1.5">
                    <span className="marked px-1.5 font-hand text-xs font-semibold text-pen">Vida: d{cls.hitDie}</span>
                    <span className="rounded-[2px] border border-grid bg-paper px-1.5 text-xs text-ink">
                      Prioridade: {cls.priority.slice(0, 2).map((a) => ABILITY_NAME[a]).join(" e ")}
                    </span>
                    <span className="rounded-[2px] border border-grid bg-paper px-1.5 text-xs text-ink">
                      Resistências: {cls.saves.map((a) => ABILITY_NAME[a]).join(" e ")}
                    </span>
                    {cls.casting && (
                      <span className="rounded-[2px] border border-pen-soft bg-paper px-1.5 text-xs font-semibold text-pen">
                        Conjuração: {ABILITY_NAME[cls.casting.ability]}{cls.casting.from > 1 ? ` (nível ${cls.casting.from}+)` : ""}
                      </span>
                    )}
                  </div>
                  <p className="text-xs leading-snug text-graphite">{classProficiencySummary(c)}</p>
                </section>

                {/* Nível */}
                <div className="flex flex-col gap-2">
                  <fieldset className="flex flex-wrap items-center gap-3">
                    <legend className="sr-only">Nível</legend>
                    <span className="label">Nível</span>
                    <Stepper value={c.level} min={1} max={20} label="nível" onChange={pickLevel} />
                    <span className="text-sm text-graphite">Bônus de proficiência: <strong className="text-pen">{signed(d.proficiency)}</strong></span>
                  </fieldset>
                  {points > 0 && (
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
                      <span>
                        <span className="marked px-1 font-semibold">{points === 1 ? "Falta 1 ponto" : `Faltam ${points} pontos`}</span> de atributo que vieram com os níveis.
                      </span>
                      <Btn small onClick={() => set({ base: spendPoints(c, points) })}>
                        Somar por mim
                      </Btn>
                      <button type="button" className="link text-sm" onClick={() => goTab("atributos")}>
                        Distribuir
                      </button>
                    </p>
                  )}
                  {c.feats?.length ? (
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                      <span className="label">Talentos</span>
                      {c.feats.map((f, i) => (
                        <span key={i}>
                          {f}{" "}
                          <button type="button" className="link" aria-label={`Tirar o talento ${f}`} onClick={() => set({ feats: c.feats!.length > 1 ? c.feats!.filter((_, j) => j !== i) : undefined })}>
                            tirar
                          </button>
                        </span>
                      ))}
                    </p>
                  ) : null}
                  {gains.length > 0 ? (
                    <section aria-label="O que chega agora">
                      <h3 className="mt-1 text-xl text-pen">{c.level - sheet!.data.level === 1 ? `Chega no nível ${c.level}` : `Chega do nível ${sheet!.data.level + 1} ao ${c.level}`}</h3>
                      <Gains list={gains} />
                    </section>
                  ) : (
                    <details className="rounded-[4px] border border-grid px-3 py-2">
                      <summary className="link w-fit text-sm">O que um {cls.name.toLowerCase()} de nível {c.level} sabe fazer</summary>
                      {(magic || counters.length > 0) && (
                        <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                          {magic && (
                            <span className="rounded-[2px] border border-pen-soft bg-paper-2 px-1.5 py-0.5 font-semibold text-pen">
                              {[magic.cantrips && `${magic.cantrips} truques`, magic.known ? `${magic.known} conhecidas` : "prepara magias"].filter(Boolean).join(" · ")}
                            </span>
                          )}
                          {counters.map((k) => (
                            <span key={k.id} className="rounded-[2px] border border-grid bg-paper-2 px-1.5 py-0.5 text-ink">
                              {k.label}: <strong>{k.value}</strong>
                            </span>
                          ))}
                        </div>
                      )}
                      <Gains list={featuresOf(c)} />
                    </details>
                  )}
                </div>

                {/* Subclasse */}
                {c.level >= sub.level && (
                  <Field
                    label={sub.kind}
                    maxLength={40}
                    placeholder={sub.name}
                    value={c.subclass ?? ""}
                    onChange={(e) => set({ subclass: e.target.value || undefined })}
                    hint={c.subclass && plain(c.subclass) !== plain(sub.name) ? "O site guarda o nome. O que ela dá, anote na ficha." : `Em branco, é ${sub.name}, com as regras prontas.`}
                    autoComplete="off"
                  />
                )}

                {/* Antecedente */}
                <fieldset className="flex flex-col gap-2 border-t-[1.6px] border-dashed border-pen-soft pt-3">
                  <legend className="label mb-1">Antecedente</legend>
                  <Field
                    label="Escolha abaixo ou escreva o seu"
                    maxLength={40}
                    placeholder="Acólito, forasteiro, marinheiro…"
                    value={c.background ?? ""}
                    onChange={(e) => set({ background: e.target.value || undefined })}
                    hint="Conta a história antes da aventura e costuma dar duas perícias."
                    autoComplete="off"
                  />
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Antecedentes sugeridos">
                    {BACKGROUNDS.map((bg) => (
                      <Btn
                        key={bg.id}
                        small
                        aria-pressed={activeBg?.id === bg.id}
                        onClick={() => set({ background: activeBg?.id === bg.id ? undefined : bg.name })}
                      >
                        {bg.name}
                      </Btn>
                    ))}
                  </div>
                  {activeBg && (
                    <div className="rounded-[4px] border-[1.4px] border-pen-soft bg-paper-2 px-3 py-2 text-sm">
                      <p className="leading-snug">
                        <strong className="text-pen">{activeBg.name}.</strong> {activeBg.about}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="text-xs text-graphite">
                          Perícias sugeridas: <strong className="text-ink">{activeBg.skills.map((s) => SKILLS[s].name).join(" e ")}</strong>
                        </span>
                        {activeBg.skills.some((s) => !c.skills.includes(s) && !rules.given.includes(s)) && (
                          <Btn small onClick={() => applyBgSkills(activeBg.skills)}>
                            Marcar {activeBg.skills.map((s) => SKILLS[s].name).join(" e ")}
                          </Btn>
                        )}
                      </div>
                    </div>
                  )}
                </fieldset>
              </>
            )}

            {/* ---------- ABA 2: ATRIBUTOS ---------- */}
            {tab === "atributos" && (
              <AbilityPicker
                c={c}
                start={start}
                points={points}
                onSpendPoints={() => set({ base: spendPoints(c, points) })}
                onChangeBase={(base) => set({ base })}
                onToggleFree={toggleFree}
              />
            )}

            {/* ---------- ABA 3: PERÍCIAS ---------- */}
            {tab === "pericias" && (
              <div className="flex flex-col gap-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-[1.6px] border-grid bg-paper-2 px-3 py-2">
                  <p className="text-sm" role="status">
                    {left.own > 0 ? (
                      <>
                        <span className="marked px-1 font-semibold">Faltam {left.own}</span> da classe.{" "}
                      </>
                    ) : null}
                    {left.free > 0 ? (
                      <>
                        <span className="marked px-1 font-semibold">Faltam {left.free}</span> de qualquer lista.
                      </>
                    ) : left.free < 0 ? (
                      `${-left.free} além da conta. Vale se veio de um talento ou do mestre.`
                    ) : left.own ? null : (
                      <strong className="text-ok">Tudo escolhido.</strong>
                    )}
                  </p>
                  <Btn small onClick={suggestSkills}>
                    Sugerir para {cls.name.toLowerCase()}
                  </Btn>
                </div>

                {rules.given.length > 0 && (
                  <p className="text-sm text-graphite">
                    <strong className="text-pen">{race.name}</strong> já vem com{" "}
                    {rules.given.map((s) => `${SKILLS[s].name} (${signed(d.skills[s].mod)})`).join(" e ")}.
                  </p>
                )}

                <fieldset>
                  <legend className="label mb-2">
                    {rules.count} da lista de {cls.name.toLowerCase()}
                  </legend>
                  <div className="grid gap-2 min-[560px]:grid-cols-2">{rules.own.map(skillCard)}</div>
                </fieldset>

                {rules.own.length + rules.given.length < SKILL_IDS.length && (
                  <fieldset className="border-t-[1.6px] border-dashed border-pen-soft pt-4">
                    <legend className="label mb-2">
                      {rules.free} de qualquer lista: do antecedente{rules.free > 2 ? ", da raça ou da classe" : ""}
                    </legend>
                    <div className="grid gap-2 min-[560px]:grid-cols-2">
                      {SKILL_IDS.filter((s) => !rules.own.includes(s) && !rules.given.includes(s)).map(skillCard)}
                    </div>
                  </fieldset>
                )}

                {(doubles > 0 || Boolean(c.expertise?.length)) && (
                  <fieldset className="rounded-[4px] border-[1.6px] border-dashed border-pen-soft bg-paper-2/60 p-3">
                    <legend className="px-1 font-hand text-sm font-semibold text-pen">
                      Proficiência em dobro ({c.expertise?.length ?? 0} de {doubles})
                    </legend>
                    <p className="mb-2 text-xs text-graphite">Escolha entre as perícias treinadas para somar o bônus de proficiência duas vezes ({signed(d.proficiency * 2)}).</p>
                    <div className="flex flex-wrap gap-1.5">
                      {trained.map((s) => {
                        const isExp = c.expertise?.includes(s) ?? false;
                        const baseMod = d.skills[s].mod;
                        const target = isExp ? `${signed(baseMod)}` : `${signed(baseMod)} → ${signed(baseMod + d.proficiency)}`;
                        return (
                          <Btn key={s} small aria-pressed={isExp} onClick={() => toggleExpert(s)}>
                            {SKILLS[s].name} <span className="text-xs opacity-80 tabular-nums">{target}</span>
                          </Btn>
                        );
                      })}
                    </div>
                  </fieldset>
                )}
              </div>
            )}

            {/* ---------- ABA 4: EQUIPAMENTO ---------- */}
            {tab === "equipamento" && (
              <GearPicker
                c={c}
                onChangeArmor={(armor) => set({ armor })}
                onChangeShield={(shield) => set({ shield })}
                onToggleWeapon={(w) =>
                  set({ weapons: c.weapons.includes(w) ? c.weapons.filter((x) => x !== w) : [...c.weapons, w].slice(0, 6) })
                }
                onChangeArms={set}
                onResetStarter={resetGear}
              />
            )}

            {/* ---------- ABA 5: MOCHILA ---------- */}
            {tab === "mochila" && (
              <div className="flex flex-col gap-5">
                <div className="max-w-[200px]">
                  <Field
                    label="Peças de ouro (PO)"
                    inputMode="numeric"
                    className="tabular-nums"
                    value={c.gold}
                    onChange={(e) => set({ gold: Math.min(999_999, Number(e.target.value.replace(/\D/g, "")) || 0) })}
                    hint="Você pode mudar depois, direto na ficha."
                    autoComplete="off"
                  />
                </div>

                {/* Com a ficha na mesa, quem guarda e entrega itens é a própria ficha: aqui seria uma segunda mochila, já velha. */}
                {sheet && (
                  <p className="text-sm">
                    {c.items?.length ? `Na mochila: ${haul(c.items)}. ` : ""}
                    <span className="text-graphite">Os itens ficam na ficha, em “Mochila”: lá dá para guardar, usar e passar adiante.</span>
                  </p>
                )}
                {!sheet && (
                <>
                <fieldset className="flex flex-col gap-2">
                  <legend className="label mb-1">Pacotes iniciais (SRD)</legend>
                  <p className="text-xs text-graphite">Cada coisa entra na mochila com a sua quantidade. Os indicados para {cls.name.toLowerCase()} vêm primeiro.</p>
                  <div className="grid gap-2 min-[560px]:grid-cols-2">
                    {packsSorted.map((pack) => {
                      const rec = pack.recommendedFor.includes(c.cls);
                      const inside = packItems(pack);
                      const added = holds(bag, inside);
                      return (
                        <article key={pack.id} className="gear-card flex flex-col justify-between gap-2 p-3" data-on={added || undefined}>
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-1">
                              <strong className="leading-tight text-pen">{pack.name}</strong>
                              <span className="text-xs text-graphite">{pack.cost}</span>
                            </div>
                            <p className="mt-0.5 text-xs text-ink">
                              {rec && <span className="marked mr-1.5 px-1 font-hand font-semibold text-pen">Indicado</span>}
                              {pack.about}
                            </p>
                            <p className="mt-1 text-[0.75rem] leading-snug text-graphite">{pack.items.join(", ")}.</p>
                          </div>
                          <div>
                            <Btn small aria-pressed={added} title={added ? "Clique para tirar" : undefined} onClick={() => carry(inside, !added)}>
                              {added ? "Na mochila" : "Pôr na mochila"}
                            </Btn>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </fieldset>

                <fieldset className="flex flex-col gap-2">
                  <legend className="label mb-1">Itens úteis avulsos</legend>
                  <div className="grid gap-1.5 min-[560px]:grid-cols-2">
                    {USEFUL_ITEMS.map((item) => {
                      const added = holds(bag, [item.gives]);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-pressed={added}
                          title={added ? "Clique para tirar" : undefined}
                          onClick={() => carry([item.gives], !added)}
                          className="gear-card flex items-baseline justify-between gap-2 px-3 py-2 text-left"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold leading-tight text-ink">{item.name}</span>
                            <span className="block text-xs leading-snug text-graphite">{item.about}</span>
                          </span>
                          <span className={`shrink-0 text-xs font-semibold ${added ? "marked px-1 text-pen" : "text-pen-soft"}`}>
                            {added ? "Na mochila" : `+ ${item.cost}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {bag.length > 0 && <p className="text-sm text-graphite">Na mochila: {haul(bag)}.</p>}
                </fieldset>
                </>
                )}

                <label className="block">
                  <span className="label mb-1 flex items-baseline justify-between gap-2">
                    <span>Anotações</span>
                    <span className="font-body text-xs font-normal text-graphite tabular-nums">
                      {c.notes.length}/{NOTES_LIMIT}
                    </span>
                  </span>
                  {activeBg && <span className="mb-1.5 block text-xs text-graphite italic">Ideia ({activeBg.name}): {activeBg.prompt}</span>}
                  <textarea
                    className="block min-h-36 w-full resize-y border-[1.6px] border-pen bg-paper bg-[linear-gradient(transparent_calc(100%-1px),var(--color-grid)_1px)] bg-[size:100%_1.75rem] bg-local px-3 leading-7"
                    maxLength={NOTES_LIMIT}
                    placeholder="Segredos, dívidas, aparência…"
                    value={c.notes}
                    onChange={(e) => set({ notes: e.target.value })}
                  />
                </label>

                <fieldset className="border-t-[1.6px] border-dashed border-pen-soft pt-3">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <legend className="label">Acertar à mão</legend>
                    {c.fixed && (
                      <button type="button" className="link text-xs" onClick={() => set({ fixed: undefined })}>
                        Voltar à conta do site
                      </button>
                    )}
                  </div>
                  <p className="mb-2 text-xs text-graphite">Para PV rolados nos dados e itens mágicos. Em branco, vale a conta automática do site.</p>
                  <div className="grid max-w-sm grid-cols-2 gap-4">
                    <Fixed label="PV máximo" value={c.fixed?.maxHp} site={site.maxHp} max={999} onChange={(maxHp) => fix({ maxHp })} />
                    <Fixed label="CA" value={c.fixed?.ac} site={site.ac} max={40} onChange={(ac) => fix({ ac })} />
                  </div>
                </fieldset>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Preso embaixo: o botão de salvar e o guia de passos ficam sempre ao alcance. */}
      <div data-foot className="sticky bottom-0 z-10 -mx-6 mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t-[1.6px] border-pen-soft bg-paper px-6 pt-3 pb-4 max-[759px]:pt-2">
        <p className="w-full text-sm min-[760px]:hidden">
          {race.name}, {cls.name.toLowerCase()} · <strong>{d.maxHp}</strong> PV · CA <strong>{d.ac}</strong>
          {pending.length > 0 && (
            <>
              {" "}
              ·{" "}
              <button type="button" className="link text-xs" onClick={pending[0]!.action}>
                {pending[0]!.label}
              </button>
            </>
          )}
        </p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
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

        <div className="flex items-center gap-2">
          {prevTab && (
            <Btn small onClick={() => goTab(prevTab.id)} aria-label={`Anterior: ${prevTab.label}`}>
              <ArrowLeft size={15} strokeWidth={2.4} aria-hidden /> <span className="max-[480px]:hidden">{prevTab.label}</span>
            </Btn>
          )}
          {nextTab && (
            <Btn small onClick={() => goTab(nextTab.id)}>
              Próximo: {nextTab.label} <ArrowRight size={15} strokeWidth={2.4} aria-hidden />
            </Btn>
          )}
        </div>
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
  <ul className="mt-2 space-y-1 leading-snug text-sm">
    {list.map((f) => (
      <li key={`${f.level}${f.name}`}>
        <strong className="text-pen">{f.name}</strong>
        {f.sub && <span className="ml-1 rounded-[2px] bg-paper-2 px-1 font-hand text-[0.7rem] text-pen-soft">subclasse</span>}
        <strong>.</strong> {f.text}
      </li>
    ))}
  </ul>
);

function Fixed({ label, value, site, max, onChange }: { label: string; value: number | undefined; site: number; max: number; onChange: (n: number | undefined) => void }) {
  return (
    <Field
      label={label}
      inputMode="numeric"
      className="tabular-nums"
      placeholder={String(site)}
      value={value ?? ""}
      onChange={(e) => onChange(Math.min(max, Number(e.target.value.replace(/\D/g, ""))) || undefined)}
      hint={value && value !== site ? `A conta do site dá ${site}.` : ""}
      autoComplete="off"
    />
  );
}

function Picks<T extends string>({
  legend,
  about,
  ids,
  current,
  onPick,
  name,
  art,
}: {
  legend: string;
  /** Uma frase sobre a escolhida. */
  about: string;
  ids: T[];
  current: T;
  onPick: (id: T) => void;
  name: (id: T) => string;
  art: (id: T) => CharacterSummary;
}) {
  const titleId = useId();
  return (
    // No computador a frase fica ao lado do título, para tudo caber numa tela; no celular, embaixo das figuras, para não as empurrar.
    <div role="group" aria-labelledby={titleId} className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 gap-y-1.5">
      <span id={titleId} className="label max-[759px]:col-span-2">
        {legend}
      </span>
      <p className="text-sm leading-snug max-[759px]:order-3 max-[759px]:col-span-2" aria-live="polite">
        <strong className="text-pen">{name(current)}.</strong> {about}
      </p>
      <div className="col-span-2 grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-1.5 max-[480px]:grid-cols-4 max-[480px]:gap-1">
        {ids.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === current}
            onClick={() => onPick(id)}
            className={`flex flex-col items-center justify-end gap-1 border-[1.6px] px-0.5 pt-1.5 pb-1 transition-transform hover:-translate-y-0.5 ${id === current ? "border-pen bg-marker" : "border-grid hover:border-pen-soft"}`}
          >
            <Cutout of={art(id)} h={60} maxW={74} />
            <span className="max-w-full font-hand text-[0.8rem] leading-tight font-semibold text-pen max-[480px]:text-[0.72rem]">{name(id)}</span>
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
