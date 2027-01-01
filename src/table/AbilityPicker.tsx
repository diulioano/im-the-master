/** Escolher os seis atributos: conjunto padrão, compra de pontos, 4d6 ou livre, com a conta à vista. */
import { useState } from "react";
import { Dices } from "lucide-react";
import { finalAbilities, modOf, type Character } from "../../shared/character";
import { bumpsOf } from "../../shared/classes";
import { signed } from "../../shared/dice";
import { ABILITY_RULES } from "../../shared/rules";
import {
  POINT_BUY_BUDGET,
  assignScoresByClass,
  isStandardArray,
  nextPointCost,
  pointBuySpent,
  roll4d6Set,
  standardArrayForClass,
  swapStandardScore,
  type RolledScore,
} from "../../shared/sheet-guide";
import { ABILITIES, ABILITY_NAME, SKILLS, SKILL_IDS, STANDARD_ARRAY, classOf, raceOf, type Abilities, type Ability } from "../../shared/srd";
import { Btn } from "../ui/kit";

type Mode = "padrao" | "compra" | "rolar" | "livre";

const MODES: readonly [Mode, string, string][] = [
  ["padrao", "Conjunto padrão", "Os seis valores 15, 14, 13, 12, 10 e 8. Trocar um número troca de lugar com o outro atributo."],
  ["compra", "Compra (27 pts)", "Personalize entre 8 e 15. Até 13 custa 1 ponto; 14 e 15 custam 2 pontos cada."],
  ["rolar", "Rolar 4d6", "Rola quatro dados de 6 lados e descarta o menor, seis vezes. O maior vai para o atributo principal."],
  ["livre", "Livre", "Ajuste qualquer valor de 1 a 30 — bom para ficha já rolada na mesa ou item mágico."],
];

const skillsFor = (a: Ability): string => {
  if (a === "con") return "Define seus PV e a concentração em magias.";
  const names = SKILL_IDS.filter((s) => SKILLS[s].ability === a).map((s) => SKILLS[s].name);
  if (!names.length) return "";
  return `Perícias: ${names.join(", ")}.`;
};

type Props = {
  c: Character;
  start: Character | undefined;
  points: number;
  onSpendPoints: () => void;
  onChangeBase: (base: Abilities) => void;
  onToggleFree: (a: Ability) => void;
};

export function AbilityPicker({ c, start, points, onSpendPoints, onChangeBase, onToggleFree }: Props) {
  const [mode, setMode] = useState<Mode>(() => (start !== undefined && !isStandardArray(c.base) ? "livre" : "padrao"));
  const [rolled, setRolled] = useState<RolledScore[] | null>(null);
  const [rollOrder, setRollOrder] = useState<Record<Ability, number> | null>(null);

  const race = raceOf(c.race);
  const cls = classOf(c.cls);
  const totals = finalAbilities(c);
  const spent = pointBuySpent(c.base);
  const left = spent === null ? null : POINT_BUY_BUDGET - spent;
  const modeHint = MODES.find(([id]) => id === mode)?.[2] ?? "";

  const switchMode = (next: Mode) => {
    setMode(next);
    if (next === "compra" && pointBuySpent(c.base) === null) {
      onChangeBase(standardArrayForClass(c.cls));
    }
  };

  const doRoll = () => {
    const set = roll4d6Set();
    const order = Object.fromEntries(cls.priority.map((a, i) => [a, i])) as Record<Ability, number>;
    setRolled(set);
    setRollOrder(order);
    onChangeBase(assignScoresByClass(c.cls, set.map((r) => r.total)));
  };

  const swapRollIndex = (a: Ability, targetIdx: number) => {
    if (!rolled || !rollOrder) return;
    const prevIdx = rollOrder[a];
    if (prevIdx === targetIdx) return;
    const other = ABILITIES.find((k) => k !== a && rollOrder[k] === targetIdx);
    const nextOrder = { ...rollOrder, [a]: targetIdx, ...(other ? { [other]: prevIdx } : {}) };
    setRollOrder(nextOrder);
    onChangeBase(Object.fromEntries(ABILITIES.map((k) => [k, rolled[nextOrder[k]!]!.total])) as Abilities);
  };

  return (
    <div className="flex flex-col gap-4">
      {points > 0 && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-[1.6px] border-pen bg-paper-2 px-3.5 py-2.5">
          <span>
            <span className="marked px-1 font-semibold">{points === 1 ? "Falta 1 ponto" : `Faltam ${points} pontos`}</span> de atributo pelos níveis alcançados.
          </span>
          <Btn
            small
            look="main"
            onClick={() => {
              onSpendPoints();
              setMode("livre");
            }}
          >
            Somar por mim
          </Btn>
        </p>
      )}

      <div className="flex flex-col gap-2">
        <div role="group" aria-label="Modo de distribuir atributos" className="flex flex-wrap gap-1.5">
          {MODES.map(([id, label]) => (
            <Btn key={id} small aria-pressed={mode === id} onClick={() => switchMode(id)}>
              {label}
            </Btn>
          ))}
        </div>
        <p className="text-sm text-graphite">
          {modeHint}
          {bumpsOf(c) > 0 && ` Até o nível ${c.level}, um ${cls.name.toLowerCase()} também ganha +${bumpsOf(c) * 2} pontos de nível.`}
        </p>
      </div>

      {/* Ações rápidas do modo */}
      {mode === "padrao" && (
        <div className="flex flex-wrap items-center gap-2">
          <Btn small onClick={() => onChangeBase(standardArrayForClass(c.cls))}>
            Ordem de {cls.name.toLowerCase()}
          </Btn>
          {!isStandardArray(c.base) && <span className="text-sm text-graphite">Os valores atuais não estão no conjunto padrão — o botão acima restaura.</span>}
        </div>
      )}

      {mode === "compra" && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-[1.6px] border-grid bg-paper-2 px-3 py-2">
          <p className="mr-auto text-sm" role="status">
            {left === null ? (
              <span className="font-semibold text-red">Há valores fora de 8–15.</span>
            ) : left > 0 ? (
              <>
                <span className="marked px-1 font-semibold">Restam {left}</span> de {POINT_BUY_BUDGET} pontos
              </>
            ) : left === 0 ? (
              <>
                <strong className="text-ok">Todos os {POINT_BUY_BUDGET} pontos distribuídos.</strong>
              </>
            ) : (
              <span className="font-semibold text-red">Passou {Math.abs(left)} {Math.abs(left) === 1 ? "ponto" : "pontos"} da conta.</span>
            )}
          </p>
          <Btn small onClick={() => onChangeBase(standardArrayForClass(c.cls))}>
            Sugerir
          </Btn>
          <Btn small onClick={() => onChangeBase({ for: 8, des: 8, con: 8, int: 8, sab: 8, car: 8 })}>
            Zerar (tudo 8)
          </Btn>
        </div>
      )}

      {mode === "rolar" && (
        <div className="flex flex-col gap-2.5 border-[1.6px] border-grid bg-paper-2 px-3 py-2.5">
          <div className="flex flex-wrap items-center gap-3">
            <Btn small look={rolled ? "plain" : "main"} onClick={doRoll}>
              <Dices size={16} strokeWidth={2.4} aria-hidden /> {rolled ? "Rolar de novo" : "Rolar 6 valores"}
            </Btn>
            <span className="text-sm text-graphite">{rolled ? "O menor dado de cada grupo fica riscado. Troque entre os cartões abaixo." : "Ainda não rolou — os dados caem na hora."}</span>
          </div>
          {rolled && (
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6" aria-label="Valores rolados">
              {rolled.map((r, i) => (
                <li key={i} className="flex flex-col items-center rounded-[3px] border-[1.4px] border-pen-soft bg-paper px-1.5 py-1.5">
                  <span className="font-title text-2xl leading-none font-black text-pen tabular-nums">{r.total}</span>
                  <span className="mt-1 flex items-center gap-1 text-xs tabular-nums">
                    {r.dice.map((d, di) => (
                      <span
                        key={di}
                        className={
                          di === r.droppedIndex
                            ? "text-red line-through decoration-[1.8px]"
                            : "text-graphite"
                        }
                        title={di === r.droppedIndex ? "Menor dado (descartado)" : undefined}
                      >
                        {d}
                      </span>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Os 6 cartões de atributo */}
      <div className="grid gap-2.5 min-[540px]:grid-cols-2">
        {ABILITIES.map((a) => {
          const baseVal = c.base[a];
          const total = totals[a];
          const mod = modOf(total);
          const bonus = total - baseVal;
          const isPrimary = cls.priority[0] === a;
          const isSecondary = cls.priority[1] === a;
          const isCasting = cls.casting?.ability === a;
          const isSave = cls.saves.includes(a);
          const oddHint = total % 2 === 1 && total < 20;
          const upCost = nextPointCost(baseVal);
          const skillNote = skillsFor(a);

          return (
            <section
              key={a}
              aria-label={ABILITY_NAME[a]}
              className={`flex flex-col gap-1.5 rounded-[4px] border-[1.8px] px-3 py-2.5 ${isPrimary ? "border-pen bg-paper-2/70" : "border-grid bg-paper"}`}
            >
              <header className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h4 className="font-title text-[1.35rem] leading-none text-pen">{ABILITY_NAME[a]}</h4>
                    {isPrimary && <span className="marked px-1 font-hand text-[0.72rem] font-semibold text-pen">Principal</span>}
                    {!isPrimary && isSecondary && <span className="rounded-[2px] border border-pen-soft px-1 font-hand text-[0.72rem] text-pen-soft">Importante</span>}
                    {isCasting && <span className="rounded-[2px] border border-pen px-1 font-hand text-[0.72rem] font-semibold text-pen">Magia</span>}
                    {isSave && <span className="rounded-[2px] bg-paper-2 px-1 font-hand text-[0.72rem] text-graphite">Resist.</span>}
                  </div>
                </div>
                <span className="flex shrink-0 items-baseline gap-1 text-right leading-none">
                  <span className="font-title text-[2rem] font-black text-ink tabular-nums">{signed(mod)}</span>
                </span>
              </header>

              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 py-0.5">
                <div className="min-w-0 leading-tight tabular-nums">
                  <span className="block text-sm text-graphite">
                    Base <strong>{baseVal}</strong>
                    {bonus > 0 && ` + ${bonus} ${c.cls === "barbaro" && c.level === 20 && (a === "for" || a === "con") ? "bônus" : "raça"}`}
                    {bonus < 0 && ` ${bonus}`} ={" "}
                    <strong className="text-base text-pen">{total}</strong>
                  </span>
                  {oddHint && <span className="block text-[0.72rem] text-graphite">+1 sobe o bônus</span>}
                </div>

                {mode === "padrao" && (
                  <select
                    aria-label={`Valor base de ${ABILITY_NAME[a]}`}
                    className="field field-sm !w-auto tabular-nums"
                    value={STANDARD_ARRAY.includes(baseVal as 15) ? baseVal : ""}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      if (next) onChangeBase(swapStandardScore(c.base, a, next));
                    }}
                  >
                    {!STANDARD_ARRAY.includes(baseVal as 15) && <option value="">{baseVal}</option>}
                    {STANDARD_ARRAY.map((v) => {
                      const owner = ABILITIES.find((k) => k !== a && c.base[k] === v);
                      return (
                        <option key={v} value={v}>
                          {v}{owner ? ` (troca ${ABILITY_NAME[owner].slice(0, 3).toUpperCase()})` : ""}
                        </option>
                      );
                    })}
                  </select>
                )}

                {mode === "compra" && (
                  <span className="inline-flex items-center gap-1" role="group" aria-label={ABILITY_NAME[a]}>
                    <Btn
                      small
                      icon
                      disabled={baseVal <= 8}
                      aria-label={`Diminuir ${ABILITY_NAME[a]}`}
                      onClick={() => onChangeBase({ ...c.base, [a]: Math.max(8, baseVal - 1) })}
                    >
                      −
                    </Btn>
                    <span className="w-7 text-center font-semibold tabular-nums">{baseVal}</span>
                    <Btn
                      small
                      icon
                      disabled={baseVal >= 15 || (left !== null && upCost !== null && upCost > left)}
                      title={upCost ? `Aumentar (custa ${upCost} ${upCost === 1 ? "ponto" : "pontos"})` : "Máximo na compra"}
                      aria-label={`Aumentar ${ABILITY_NAME[a]}`}
                      onClick={() => onChangeBase({ ...c.base, [a]: Math.min(15, baseVal + 1) })}
                    >
                      +
                    </Btn>
                    {upCost !== null && <span className="text-[0.72rem] text-graphite tabular-nums">({upCost} pt)</span>}
                  </span>
                )}

                {mode === "rolar" && rolled && rollOrder && (
                  <select
                    aria-label={`Valor rolado para ${ABILITY_NAME[a]}`}
                    className="field field-sm !w-auto tabular-nums"
                    value={rollOrder[a]}
                    onChange={(e) => swapRollIndex(a, Number(e.target.value))}
                  >
                    {rolled.map((r, idx) => {
                      const owner = ABILITIES.find((k) => k !== a && rollOrder[k] === idx);
                      return (
                        <option key={idx} value={idx}>
                          {r.total}{owner ? ` (troca ${ABILITY_NAME[owner].slice(0, 3).toUpperCase()})` : ""}
                        </option>
                      );
                    })}
                  </select>
                )}

                {mode === "livre" && (
                  <span className="inline-flex items-center" role="group" aria-label={ABILITY_NAME[a]}>
                    <Btn
                      small
                      icon
                      disabled={baseVal <= 1}
                      aria-label={`Diminuir ${ABILITY_NAME[a]}`}
                      onClick={() => onChangeBase({ ...c.base, [a]: baseVal - 1 })}
                    >
                      −
                    </Btn>
                    <span className="w-8 text-center font-semibold tabular-nums">{baseVal}</span>
                    <Btn
                      small
                      icon
                      disabled={baseVal >= 30}
                      aria-label={`Aumentar ${ABILITY_NAME[a]}`}
                      onClick={() => onChangeBase({ ...c.base, [a]: baseVal + 1 })}
                    >
                      +
                    </Btn>
                  </span>
                )}
              </div>

              <p className="border-t border-grid/70 pt-1 text-xs leading-snug text-graphite">
                <strong className="text-ink">{ABILITY_RULES[a].check}</strong> {skillNote}
              </p>
            </section>
          );
        })}
      </div>

      {race.freeBonus && (
        <fieldset className="rounded-[4px] border-[1.6px] border-dashed border-pen-soft bg-paper-2/60 px-3.5 py-2.5">
          <legend className="px-1 font-hand text-sm font-semibold text-pen">
            Bônus de {race.name}: +1 em {race.freeBonus} atributos ({c.freeBonus.length} de {race.freeBonus})
          </legend>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {ABILITIES.filter((a) => !race.bonus[a]).map((a) => (
              <Btn key={a} small aria-pressed={c.freeBonus.includes(a)} onClick={() => onToggleFree(a)}>
                {ABILITY_NAME[a]}
              </Btn>
            ))}
          </div>
          {c.freeBonus.length < race.freeBonus && (
            <p className="mt-1.5 text-sm font-semibold text-red">
              Escolha mais {race.freeBonus - c.freeBonus.length} {race.freeBonus - c.freeBonus.length === 1 ? "atributo" : "atributos"}.
            </p>
          )}
        </fieldset>
      )}
    </div>
  );
}
