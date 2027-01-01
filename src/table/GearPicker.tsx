/** Escolher armadura, escudo e armas com a CA, o acerto e o dano calculados para este personagem. */
import { useState } from "react";
import { X } from "lucide-react";
import { derive, type Character } from "../../shared/character";
import { signed } from "../../shared/dice";
import {
  ARMOR_KINDS,
  SHIELD_COST,
  SHIELD_WEIGHT,
  WEAPON_PROPS,
  armorPreview,
  classProficiencySummary,
  formatWeight,
  hasWeaponProficiency,
  shieldPreview,
  weaponPreview,
} from "../../shared/sheet-guide";
import {
  ARMOR_IDS,
  WEAPON_IDS,
  armorOf,
  classOf,
  strikeOf,
  weaponOf,
  type ArmorId,
  type ArmorKind,
  type WeaponId,
} from "../../shared/srd";
import { Btn, InkIcon } from "../ui/kit";
import { Arms } from "./Arms";

type ArmorFilter = "todas" | ArmorKind;
type WeaponFilter = "todas" | "classe" | "perto" | "longe" | "acuidade";

const ARMOR_FILTERS: readonly [ArmorFilter, string][] = [
  ["todas", "Todas"],
  ["nenhuma", "Sem armadura"],
  ["leve", "Leves"],
  ["media", "Médias"],
  ["pesada", "Pesadas"],
];

const WEAPON_FILTERS: readonly [WeaponFilter, string][] = [
  ["todas", "Todas"],
  ["classe", "Da classe"],
  ["perto", "Corpo a corpo"],
  ["longe", "À distância"],
  ["acuidade", "Acuidade"],
];

const CATEGORY_LABEL = { simples: "Simples", marcial: "Marcial", natural: "Natural" } as const;

type Props = {
  c: Character;
  onChangeArmor: (id: ArmorId) => void;
  onChangeShield: (on: boolean) => void;
  onToggleWeapon: (id: WeaponId) => void;
  onChangeArms: (part: Pick<Character, "arms" | "weapons">) => void;
  onResetStarter: () => void;
};

export function GearPicker({ c, onChangeArmor, onChangeShield, onToggleWeapon, onChangeArms, onResetStarter }: Props) {
  const [armorFilter, setArmorFilter] = useState<ArmorFilter>("todas");
  const [weaponFilter, setWeaponFilter] = useState<WeaponFilter>("todas");
  const [openWeapon, setOpenWeapon] = useState<WeaponId | null>(null);

  const cls = classOf(c.cls);
  const currentAc = derive({ ...c, fixed: undefined }).ac;
  const shield = shieldPreview(c);
  const acNoShield = derive({ ...c, shield: false, fixed: undefined }).ac;
  const acWithShield = derive({ ...c, shield: true, fixed: undefined }).ac;

  const armors = ARMOR_IDS.filter((id) => armorFilter === "todas" || armorOf(id).kind === armorFilter);
  const weapons = WEAPON_IDS.filter((id) => {
    const w = weaponOf(id);
    if (weaponFilter === "classe") return hasWeaponProficiency(c, id).proficient;
    if (weaponFilter === "perto") return !w.ranged;
    if (weaponFilter === "longe") return Boolean(w.ranged || w.range);
    if (weaponFilter === "acuidade") return w.props.includes("acuidade");
    return true;
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-start gap-2 border-[1.6px] border-grid bg-paper-2 px-3 py-2.5 text-sm min-[560px]:flex-row min-[560px]:items-center min-[560px]:justify-between">
        <p className="min-w-0 leading-snug">
          <strong className="text-pen">{classProficiencySummary(c)}</strong>
        </p>
        <Btn small className="shrink-0" onClick={onResetStarter}>
          Restaurar padrão de {cls.name.toLowerCase()}
        </Btn>
      </div>

      {/* ---------- ARMADURAS E ESCUDO ---------- */}
      <section aria-label="Armadura e escudo" className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="font-title text-[1.45rem] text-pen">Armadura</h4>
          <span className="text-sm text-graphite tabular-nums">
            Atual: <strong className="text-ink">CA {currentAc}</strong>
            {c.fixed?.ac !== undefined && ` (acertada à mão: ${c.fixed.ac})`}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar armaduras">
          {ARMOR_FILTERS.map(([id, label]) => (
            <Btn key={id} small aria-pressed={armorFilter === id} onClick={() => setArmorFilter(id)}>
              {label}
            </Btn>
          ))}
        </div>
        {armorFilter !== "todas" && <p className="text-sm text-graphite">{ARMOR_KINDS[armorFilter].about}</p>}

        <div className="grid gap-2.5 min-[560px]:grid-cols-2">
          {armors.map((id) => {
            const a = armorOf(id);
            const p = armorPreview(c, id, c.shield);
            const selected = c.armor === id;
            const delta = p.ac - currentAc;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={selected}
                onClick={() => onChangeArmor(id)}
                className={`gear-card flex flex-col gap-1 p-3 text-left ${!p.proficient && !selected ? "opacity-85" : ""}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className={`block leading-tight font-semibold ${selected ? "text-pen" : "text-ink"}`}>{a.name}</span>
                    <span className="mt-0.5 inline-flex flex-wrap items-center gap-1.5 text-xs text-graphite">
                      <span className="rounded-[2px] border border-grid bg-paper px-1.5 font-hand font-semibold text-pen-soft">{ARMOR_KINDS[a.kind].short}</span>
                      {a.cost && <span>{a.cost}</span>}
                      {a.weight !== undefined && <span>· {formatWeight(a.weight)}</span>}
                    </span>
                  </div>
                  <div className="shrink-0 text-right leading-none">
                    <span className="block font-title text-[1.6rem] font-black text-pen tabular-nums">CA {p.ac}</span>
                    <span
                      className={`mt-0.5 inline-block text-xs font-semibold tabular-nums ${
                        selected ? "marked px-1 text-pen" : delta > 0 ? "text-ok" : delta < 0 ? "text-graphite" : "text-graphite"
                      }`}
                    >
                      {selected ? "Vestida" : delta > 0 ? `+${delta} CA` : delta < 0 ? `−${Math.abs(delta)} CA` : "igual"}
                    </span>
                  </div>
                </div>
                <p className="text-xs font-semibold text-pen-soft tabular-nums">{p.formula}</p>
                <p className="text-xs leading-snug text-graphite">{a.about}</p>
                {p.note && <p className="text-xs font-semibold text-ok">{p.note}</p>}
                {p.warnings.length > 0 && (
                  <ul className="mt-0.5 flex flex-wrap gap-1">
                    {p.warnings.map((w) => (
                      <li
                        key={w}
                        className={`rounded-[2px] border px-1.5 py-0.5 text-[0.72rem] leading-tight ${
                          /Força|Sem proficiência|impede/.test(w)
                            ? "border-red/60 bg-paper text-red font-semibold"
                            : "border-grid bg-paper-2 text-graphite"
                        }`}
                      >
                        {w.includes("Força ") ? w.split(":")[0] : w.includes("Desvantagem em Furtividade") ? "Desv. Furtividade" : w.includes("Sem proficiência") ? "Sem proficiência" : w}
                      </li>
                    ))}
                  </ul>
                )}
              </button>
            );
          })}
        </div>

        {/* Cartão do Escudo */}
        <button
          type="button"
          aria-pressed={c.shield}
          onClick={() => onChangeShield(!c.shield)}
          className="gear-card flex items-start gap-3 p-3 text-left"
        >
          <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-[4px] border border-grid bg-paper-2">
            <InkIcon name="escudo" size={28} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-semibold text-pen">
                Escudo{" "}
                <span className="text-xs font-normal text-graphite">
                  · {SHIELD_COST} · {formatWeight(SHIELD_WEIGHT)}
                </span>
              </span>
              <span className={`text-sm font-semibold tabular-nums ${c.shield ? "marked px-1 text-pen" : "text-ok"}`}>
                {c.shield ? `Usando (+2 CA)` : `+2 CA (${acNoShield} → ${acWithShield})`}
              </span>
            </div>
            <p className="mt-0.5 text-xs leading-snug text-graphite">Empunhado em uma mão, soma +2 na CA. Deixa só a outra mão livre para armas de uma mão.</p>
            {shield.warnings.length > 0 && (
              <ul className="mt-1 flex flex-wrap gap-1">
                {shield.warnings.map((w) => (
                  <li key={w} className="rounded-[2px] border border-red/60 bg-paper px-1.5 py-0.5 text-[0.72rem] leading-tight font-semibold text-red">
                    {w}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </button>
      </section>

      {/* ---------- ARMAS ---------- */}
      <section aria-label="Armas" className="flex flex-col gap-2.5 border-t-[1.6px] border-dashed border-pen-soft pt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="font-title text-[1.45rem] text-pen">Armas</h4>
          <span className={`text-sm tabular-nums ${c.weapons.length >= 6 ? "marked px-1 font-semibold text-pen" : "text-graphite"}`}>
            {c.weapons.length} de 6 escolhidas
          </span>
        </div>

        {/* Na mão */}
        {c.weapons.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5 rounded-[4px] border-[1.4px] border-grid bg-paper-2 px-2.5 py-2" aria-label="Armas equipadas">
            <span className="mr-1 font-hand text-xs font-semibold text-pen">Na mão:</span>
            {c.weapons.map((id) => {
              const w = weaponOf(id);
              const wp = weaponPreview(c, id);
              return (
                <span key={id} className="inline-flex items-center gap-1 rounded-[3px] border-[1.4px] border-pen bg-paper px-1.5 py-0.5 text-xs">
                  <InkIcon name={strikeOf(w)} size={16} />
                  <strong className="text-ink">{w.name}</strong>
                  <span className="text-graphite tabular-nums">
                    {signed(wp.hit)} · {wp.damage}
                  </span>
                  <button
                    type="button"
                    aria-label={`Tirar ${w.name}`}
                    className="reach ml-0.5 grid size-5 place-items-center text-graphite hover:text-red"
                    onClick={() => onToggleWeapon(id)}
                  >
                    <X size={13} strokeWidth={2.6} />
                  </button>
                </span>
              );
            })}
          </div>
        ) : c.arms?.length ? null : (
          <p className="text-sm text-graphite">Nenhuma arma selecionada. Você ainda pode lutar desarmado ou com magias.</p>
        )}

        <div className="rounded-[4px] border-[1.4px] border-dashed border-pen-soft px-3 py-2">
          <p className="text-sm">
            <strong className="text-pen">Arma mágica ou ataque próprio.</strong> Dê bônus, dano extra ou nome a uma destas, ou crie outra.
          </p>
          <Arms c={c} onChange={onChangeArms} />
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar armas">
          {WEAPON_FILTERS.map(([id, label]) => (
            <Btn key={id} small aria-pressed={weaponFilter === id} onClick={() => setWeaponFilter(id)}>
              {label}{id === "todas" ? ` (${WEAPON_IDS.length})` : ""}
            </Btn>
          ))}
        </div>

        <div className="grid gap-2.5 min-[560px]:grid-cols-2">
          {weapons.map((id) => {
            const w = weaponOf(id);
            const wp = weaponPreview(c, id);
            const selected = c.weapons.includes(id);
            const full = !selected && c.weapons.length >= 6;
            const expanded = openWeapon === id;
            const rangeText = w.range ? `${w.range[0]}/${w.range[1]} m` : "";
            return (
              <article
                key={id}
                data-on={selected || undefined}
                className={`gear-card flex flex-col ${!wp.proficient && !selected ? "opacity-85" : ""} ${full ? "opacity-65" : ""}`}
              >
                <button
                  type="button"
                  aria-pressed={selected}
                  disabled={full}
                  onClick={() => onToggleWeapon(id)}
                  className="flex flex-1 flex-col gap-1.5 p-3 pb-2 text-left disabled:cursor-not-allowed"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 shrink-0">
                      <InkIcon name={strikeOf(w)} size={28} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className={`leading-tight font-semibold ${selected ? "text-pen" : "text-ink"}`}>{w.name}</span>
                        {selected ? (
                          <span className="marked px-1 font-hand text-[0.72rem] font-semibold text-pen">Equipada</span>
                        ) : wp.recommended ? (
                          <span className="rounded-[2px] border border-pen-soft px-1 font-hand text-[0.72rem] text-pen-soft">Indicada</span>
                        ) : null}
                      </div>
                      <span className="block text-xs text-graphite">
                        {CATEGORY_LABEL[w.category]}
                        {w.cost && ` · ${w.cost}`}
                        {w.weight !== undefined && ` · ${formatWeight(w.weight)}`}
                      </span>
                    </div>
                  </div>

                  {/* Linha de combate calculada para este personagem */}
                  <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 border-y border-grid/70 py-1 text-sm leading-tight tabular-nums">
                    <strong className="font-title text-[1.25rem] font-black text-pen">{signed(wp.hit)}</strong>
                    <span>
                      <strong>{wp.damage}</strong> {w.damage}
                    </span>
                    <span className="text-xs text-graphite">
                      {wp.abilityUsed.toUpperCase()}
                      {wp.usedReason && ` (${wp.usedReason})`}
                    </span>
                    {wp.versatileDamage && <span className="text-xs text-graphite">2 mãos: {wp.versatileDamage}</span>}
                    {rangeText && <span className="text-xs text-graphite">{w.ranged ? `alcance ${rangeText}` : `arremesso ${rangeText}`}</span>}
                  </p>

                  {/* Propriedades e avisos */}
                  <div className="flex flex-wrap gap-1">
                    {w.props.map((prop) => (
                      <span key={prop} className="rounded-[2px] bg-paper-2 px-1.5 py-0.5 font-hand text-[0.72rem] leading-tight text-pen-soft">
                        {WEAPON_PROPS[prop].name}
                      </span>
                    ))}
                    {wp.warnings.map((msg) => (
                      <span key={msg} className="rounded-[2px] border border-red/60 bg-paper px-1.5 py-0.5 text-[0.72rem] leading-tight font-semibold text-red">
                        {msg.includes("Fora da proficiência") ? "Fora da classe" : msg.includes("Pequenas") ? "Desv. para raça Pequena" : msg}
                      </span>
                    ))}
                  </div>
                </button>

                <div className="flex items-center justify-between gap-2 border-t border-grid/60 px-3 py-1.5">
                  <span className="truncate text-xs text-graphite">
                    {wp.proficient ? (wp.profSource ? `Prof.: ${wp.profSource}` : "Sempre disponível") : "Sem proficiência"}
                  </span>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    className="link reach shrink-0 text-xs"
                    onClick={() => setOpenWeapon(expanded ? null : id)}
                  >
                    {expanded ? "Fechar" : "Detalhes"}
                  </button>
                </div>

                {expanded && (
                  <div className="border-t border-dashed border-grid bg-paper-2/75 px-3 py-2 text-xs leading-snug">
                    <p className="text-ink">{w.about}</p>
                    {w.props.length > 0 && (
                      <ul className="mt-1.5 space-y-1 text-graphite">
                        {w.props.map((prop) => (
                          <li key={prop}>
                            <strong className="text-pen">{WEAPON_PROPS[prop].name}:</strong> {WEAPON_PROPS[prop].text}
                          </li>
                        ))}
                      </ul>
                    )}
                    {wp.warnings.length > 0 && (
                      <ul className="mt-1.5 space-y-0.5 font-semibold text-red">
                        {wp.warnings.map((msg) => (
                          <li key={msg}>• {msg}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
