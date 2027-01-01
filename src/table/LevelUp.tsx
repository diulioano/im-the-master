/** Subir de nível: o que a pessoa decide agora, o que chega sozinho e, no fim, as magias que couberam. */
import { useState, type ReactNode } from "react";
import { derive, modOf, finalAbilities, skillRules, skillsLeft } from "../../shared/character";
import { SUBCLASSES, expertiseOf } from "../../shared/classes";
import { signed } from "../../shared/dice";
import { plain } from "../../shared/import";
import { bumpAt, canRaise, changesOf, choosesPath, grow, hitDieOf, newsAt, suggestRaise } from "../../shared/levelup";
import { roomLeft } from "../../shared/spells";
import { ABILITIES, ABILITY_NAME, SKILLS, SKILL_IDS, classOf, type Ability, type SkillId } from "../../shared/srd";
import { Btn, Dialog, Field } from "../ui/kit";
import type { FullSheet } from "./Sheet";
import { SpellPicker, lack, spellShelf } from "./Spells";
import { useTable } from "./ctx";

const Step = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="border-t-[1.6px] border-dashed border-pen-soft py-3.5 first:border-t-0 first:pt-0">
    <h3 className="mb-1.5 text-[1.35rem] leading-tight text-pen">{title}</h3>
    {children}
  </section>
);

const pv = (n: number) => `${signed(n)} PV`;

export function LevelUp({ sheet, onClose }: { sheet: FullSheet; onClose: () => void }) {
  /** O que subiu, para contar depois: a ficha já chega com o nível novo. */
  const [rose, setRose] = useState<{ gain: number; rolled: boolean } | null>(null);
  const [picking, setPicking] = useState(false);
  if (picking) return <SpellPicker sheet={sheet} onClose={onClose} />;
  return rose ? <Rose sheet={sheet} {...rose} onPick={() => setPicking(true)} onClose={onClose} /> : <Rising sheet={sheet} onRose={(gain, rolled) => setRose({ gain, rolled })} onClose={onClose} />;
}

function Rising({ sheet, onRose, onClose }: { sheet: FullSheet; onRose: (gain: number, rolled: boolean) => void; onClose: () => void }) {
  const { run, client } = useTable();
  const c = sheet.data;
  const to = c.level + 1;
  const cls = classOf(c.cls);
  const sub = SUBCLASSES[c.cls];
  const bump = bumpAt(c, to);
  const [hp, setHp] = useState<"media" | "dado">("media");
  const [raise, setRaise] = useState<Ability[]>(() => (bump ? suggestRaise(c) : []));
  const [asFeat, setAsFeat] = useState(false);
  const [feat, setFeat] = useState("");
  const [subclass, setSubclass] = useState("");
  const [learned, setLearned] = useState<SkillId[]>([]);
  const [doubled, setDoubled] = useState<SkillId[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const other = subclass.trim() && plain(subclass) !== plain(sub.name) ? subclass.trim() : undefined;
  const choices = {
    ...(bump && !asFeat && raise.length ? { raise } : {}),
    ...(bump && asFeat && feat.trim() ? { feat: feat.trim() } : {}),
    ...(learned.length ? { skills: [...c.skills, ...learned] } : {}),
    ...(doubled.length ? { expertise: [...(c.expertise ?? []), ...doubled] } : {}),
    ...(other ? { subclass: other } : {}),
  };
  const next = grow(c, choices);
  const now = derive(c).maxHp;
  const gain = (die?: number) => derive(grow(c, choices, die)).maxHp - now;
  const die = hitDieOf(c);

  // Só o que este nível abriu: perícia que já faltava é assunto do montador.
  const rules = skillRules(next);
  const before = skillsLeft(skillRules(c), c.skills);
  const after = skillsLeft(rules, c.skills);
  const newSkills = Math.max(0, after.own + after.free - Math.max(0, before.own + before.free));
  const newDoubles = Math.max(0, expertiseOf(next) - expertiseOf(c));
  const known = [...rules.given, ...c.skills, ...learned];

  const add = (a: Ability) => setRaise((old) => [...old, a]);
  const drop = (a: Ability) => setRaise((old) => old.filter((r, i) => r !== a || i !== old.indexOf(a)));
  const pick = (list: SkillId[], set: (l: SkillId[]) => void, max: number) => (s: SkillId) => set(list.includes(s) ? list.filter((x) => x !== s) : [...list, s].slice(-max));

  const save = async () => {
    if (bump && asFeat && !feat.trim()) return setError("Escreva o nome do talento, ou volte ao aumento de atributo.");
    setBusy(true);
    const ok = await run({ t: "ficha.subir", sheetId: sheet.id, to, hp, ...choices });
    setBusy(false);
    if (!ok) return;
    const fresh = client.snapshot().view?.sheets.find((s) => s.id === sheet.id)?.data;
    onRose(fresh && "base" in fresh ? derive(fresh).maxHp - now : gain(), hp === "dado");
  };

  const changes = changesOf(c, next);
  const news = newsAt(next);
  const points = 2 - raise.length;
  return (
    <Dialog open onClose={onClose} title={`${c.name}, nível ${to}`} seed={31}>
      <Step title="Pontos de vida">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Como ganhar os pontos de vida">
          <Btn small aria-pressed={hp === "media"} onClick={() => setHp("media")}>
            Média: {pv(gain())}
          </Btn>
          <Btn small aria-pressed={hp === "dado"} onClick={() => setHp("dado")}>
            Rolar 1d{die}: de {signed(gain(1))} a {pv(gain(die))}
          </Btn>
        </div>
        <p className="mt-1.5 text-sm text-graphite">{hp === "dado" ? "O dado rola ao confirmar, e vai para o diário." : "Algumas mesas rolam o dado. Na dúvida, pergunte ao mestre."}</p>
      </Step>

      {bump && (
        <Step title="Atributo ou talento">
          <div className="mb-2.5 flex flex-wrap gap-2" role="group" aria-label="Aumento de atributo ou talento">
            <Btn small aria-pressed={!asFeat} onClick={() => (setAsFeat(false), setError(null))}>
              Dois pontos de atributo
            </Btn>
            <Btn small aria-pressed={asFeat} onClick={() => setAsFeat(true)}>
              Um talento
            </Btn>
          </div>
          {asFeat ? (
            <Field label="Nome do talento" maxLength={40} value={feat} onChange={(e) => (setFeat(e.target.value), setError(null))} error={error ?? undefined} hint="O SRD traz só um, Agarrador: dá para ler na busca. O site guarda o nome; o que ele dá, anote na ficha." autoComplete="off" />
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2 max-[420px]:grid-cols-2">
                {ABILITIES.map((a) => {
                  const mine = raise.filter((r) => r === a).length;
                  const value = finalAbilities(next)[a];
                  const was = finalAbilities({ ...c, level: to })[a];
                  return (
                    <div key={a} role="group" aria-label={ABILITY_NAME[a]} className={`rounded-[4px] border-[1.6px] px-1.5 pt-1 pb-1.5 text-center ${mine ? "border-pen bg-paper-2" : "border-grid"}`}>
                      <p className="font-hand text-[0.85rem] leading-tight font-semibold text-pen">{ABILITY_NAME[a]}</p>
                      <div className="mt-0.5 flex items-center justify-between">
                        <Btn small icon disabled={!mine} aria-label={`Tirar um ponto de ${ABILITY_NAME[a]}`} onClick={() => drop(a)}>
                          −
                        </Btn>
                        <strong className={`tabular-nums ${mine ? "marked px-1" : ""}`} aria-live="polite">
                          {value}
                        </strong>
                        <Btn small icon disabled={!points || !canRaise(next, a)} aria-label={`Somar um ponto em ${ABILITY_NAME[a]}`} onClick={() => add(a)}>
                          +
                        </Btn>
                      </div>
                      <p className="mt-0.5 text-xs text-graphite">
                        {signed(modOf(value))}
                        {modOf(value) !== modOf(was) && `, era ${signed(modOf(was))}`}
                      </p>
                    </div>
                  );
                })}
              </div>
              <p className="mt-1.5 text-sm text-graphite" aria-live="polite">
                {points ? (points === 1 ? "Falta 1 ponto." : "Faltam 2 pontos.") : `Um ${cls.name.toLowerCase()} costuma somar em ${ABILITY_NAME[cls.priority[0]!]}. Dá para mudar.`}
              </p>
            </>
          )}
        </Step>
      )}

      {choosesPath(next) && (
        <Step title={sub.kind}>
          <Field label="Qual?" maxLength={40} placeholder={sub.name} value={subclass} onChange={(e) => setSubclass(e.target.value)} hint={other ? "O site guarda o nome. O que ela dá, anote na ficha." : `Em branco, é ${sub.name}, com as regras prontas.`} autoComplete="off" />
        </Step>
      )}

      {newSkills > 0 && (
        <Step title={newSkills === 1 ? "Uma perícia nova" : `${newSkills} perícias novas`}>
          <Chips ids={SKILL_IDS.filter((s) => !rules.given.includes(s) && !c.skills.includes(s))} on={learned} onPick={pick(learned, setLearned, newSkills)} />
        </Step>
      )}
      {newDoubles > 0 && (
        <Step title={`Proficiência em dobro em ${newDoubles}`}>
          <Chips ids={SKILL_IDS.filter((s) => known.includes(s) && !c.expertise?.includes(s))} on={doubled} onPick={pick(doubled, setDoubled, newDoubles)} />
        </Step>
      )}

      {(changes.length > 0 || news.length > 0) && (
        <Step title="O que chega">
          {changes.length > 0 && (
            <ul className="mb-2 flex flex-wrap gap-1.5 text-sm">
              {changes.map((k) => (
                <li key={k.label} className="rounded-[3px] border border-grid bg-paper-2 px-1.5 py-0.5">
                  {k.label}:{" "}
                  <span className="text-graphite">
                    <span className="sr-only">de </span>
                    {k.from} <span aria-hidden>→</span>
                    <span className="sr-only"> para </span>{" "}
                  </span>
                  <strong className="text-pen">{k.to}</strong>
                </li>
              ))}
            </ul>
          )}
          <ul className="space-y-1.5 leading-snug">
            {news.map((f) => (
              <li key={f.key}>
                <strong className="text-pen">{f.name}.</strong> {f.text}
              </li>
            ))}
          </ul>
        </Step>
      )}

      <div data-foot className="sticky bottom-0 z-10 -mx-6 mt-2 flex flex-wrap items-center gap-3 border-t-[1.6px] border-pen-soft bg-paper px-6 pt-3 pb-4">
        <Btn look="main" disabled={busy} onClick={() => void save()}>
          Subir para o nível {to}
        </Btn>
        <button type="button" className="link" onClick={onClose}>
          Agora não
        </button>
      </div>
    </Dialog>
  );
}

const Chips = ({ ids, on, onPick }: { ids: SkillId[]; on: SkillId[]; onPick: (s: SkillId) => void }) => (
  <div className="flex flex-wrap gap-1.5">
    {ids.map((s) => (
      <Btn key={s} small aria-pressed={on.includes(s)} onClick={() => onPick(s)}>
        {SKILLS[s].name}
      </Btn>
    ))}
  </div>
);

function Rose({ sheet, gain, rolled, onPick, onClose }: { sheet: FullSheet; gain: number; rolled: boolean; onPick: () => void; onClose: () => void }) {
  const c = sheet.data;
  const { all } = spellShelf.use();
  const fits = all ? lack(roomLeft(all, c, new Set(c.spells))) : "";
  return (
    <Dialog open onClose={onClose} title={`${c.name} chegou ao nível ${c.level}`} seed={31}>
      <p className="text-lg">
        <span className="marked px-1 font-semibold">{pv(gain)}</span> {rolled ? "no dado" : "na média"}: agora são {derive(c).maxHp}.
      </p>
      {fits && <p className="mt-2">Cabem mais {fits}.</p>}
      <div className="mt-5 flex flex-wrap items-center gap-3 pb-4">
        {fits && (
          <Btn look="main" onClick={onPick}>
            Escolher magias
          </Btn>
        )}
        <Btn look={fits ? "plain" : "main"} onClick={onClose}>
          Ver a ficha
        </Btn>
      </div>
    </Dialog>
  );
}
