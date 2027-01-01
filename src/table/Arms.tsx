/** As armas da própria pessoa: mágicas, com nome, ou um ataque que o livro não tem. Vale na ficha e no montador. */
import { useId, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { ARMS_MAX, DAMAGE_TYPES, armName, derive, isDice, type Arm, type Character, type DamageType } from "../../shared/character";
import { signed } from "../../shared/dice";
import { ABILITIES, ABILITY_NAME, WEAPON_IDS, weaponOf, type Ability, type WeaponId } from "../../shared/srd";
import { Btn, InkIcon } from "../ui/kit";
import { CloseX } from "./Notices";

/** Como a ficha mostra esta arma, com a conta feita. */
const lineOf = (c: Character, arm: Arm) => derive({ ...c, arms: [arm], weapons: [] }).attacks[0]!;

type Draft = { base: WeaponId; name: string; bonus: number; extra: string; extraType: DamageType; die: string; type: DamageType | ""; ability: Ability | ""; hit: string };
const draftOf = (a: Arm): Draft => ({ base: a.base, name: a.name ?? "", bonus: a.bonus ?? 0, extra: a.extra?.dice ?? "", extraType: a.extra?.type ?? "fogo", die: a.die ?? "", type: a.type ?? "", ability: a.ability ?? "", hit: a.hit ? String(a.hit) : "" });
/** `null` = tem conta que não dá para ler. */
function armOf(d: Draft): Arm | null {
  const [extra, die] = [d.extra, d.die].map((t) => t.replace(/\s+/g, "").toLowerCase());
  const hit = Number(d.hit.replace(/[−–]/, "-"));
  if ((extra && !isDice(extra)) || (die && !isDice(die)) || !Number.isInteger(hit) || Math.abs(hit) > 10) return null;
  return {
    base: d.base,
    ...(d.name.trim() ? { name: d.name.trim() } : {}),
    ...(d.bonus ? { bonus: d.bonus } : {}),
    ...(hit ? { hit } : {}),
    ...(extra ? { extra: { dice: extra, type: d.extraType } } : {}),
    ...(die && die !== weaponOf(d.base).die ? { die } : {}),
    ...(d.type && d.type !== weaponOf(d.base).damage ? { type: d.type } : {}),
    ...(d.ability ? { ability: d.ability } : {}),
  };
}

type FormProps = { c: Character; arm: Arm; /** Nomes que já estão em uso. */ taken: readonly string[]; fresh: boolean; onSave: (a: Arm) => void; onDrop: () => void; onCancel: () => void };
function ArmForm({ c, arm, taken, fresh, onSave, onDrop, onCancel }: FormProps) {
  const id = useId();
  const [d, setD] = useState(() => draftOf(arm));
  const [more, setMore] = useState(Boolean(arm.die || arm.type || arm.ability || arm.hit));
  const set = (part: Partial<Draft>) => setD((old) => ({ ...old, ...part }));
  const made = armOf(d);
  const line = made && lineOf(c, made);
  const twin = made !== null && taken.includes(armName(made));
  /** Acabou de abrir: ainda não há o que corrigir. */
  const blank = twin && !d.name.trim() && !d.bonus;
  const odd = (text: string) => text.trim() !== "" && !isDice(text.trim());
  const submit = (e: FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (made && !twin) onSave(made);
  };
  const types = DAMAGE_TYPES.map((t) => (
    <option key={t} value={t}>
      {t}
    </option>
  ));
  return (
    <form onSubmit={submit} className="my-2 grid grid-cols-2 gap-x-3 gap-y-2.5 border-[1.6px] border-pen-soft bg-paper p-3" aria-label={fresh ? "Nova arma" : `Mudar ${armName(arm)}`}>
      <label className="col-span-2">
        <span className="label text-sm">Nome</span>
        <input className="field field-sm" maxLength={30} autoComplete="off" autoFocus={fresh} placeholder={made ? armName({ ...made, name: undefined }) : "Espada do Gelo"} value={d.name} onChange={(e) => set({ name: e.target.value })} />
      </label>
      <label>
        <span className="label text-sm">Feita de</span>
        <select className="field field-sm" value={d.base} onChange={(e) => set({ base: e.target.value as WeaponId })}>
          {WEAPON_IDS.map((w) => (
            <option key={w} value={w}>
              {weaponOf(w).name}
            </option>
          ))}
        </select>
      </label>
      <div role="group" aria-labelledby={`${id}-b`}>
        <span id={`${id}-b`} className="label block text-sm">
          Bônus mágico
        </span>
        <div className="flex gap-1">
          {[0, 1, 2, 3].map((n) => (
            <Btn key={n} small className="flex-1 !px-0" aria-pressed={d.bonus === n} title={n ? `${signed(n)} no acerto e no dano` : "Sem bônus"} onClick={() => set({ bonus: n })}>
              {n ? `+${n}` : "0"}
            </Btn>
          ))}
        </div>
      </div>
      <label>
        <span className="label text-sm">Dano extra</span>
        <input className={`field field-sm ${odd(d.extra) ? "border-red" : ""}`} placeholder="1d6" autoComplete="off" maxLength={12} value={d.extra} aria-invalid={odd(d.extra) || undefined} onChange={(e) => set({ extra: e.target.value })} />
      </label>
      <label>
        <span className="label text-sm">Tipo do extra</span>
        <select className="field field-sm" value={d.extraType} disabled={!d.extra.trim()} onChange={(e) => set({ extraType: e.target.value as DamageType })}>
          {types}
        </select>
      </label>
      {more ? (
        <>
          <label>
            <span className="label text-sm">Dado da arma</span>
            <input className={`field field-sm ${odd(d.die) ? "border-red" : ""}`} placeholder={weaponOf(d.base).die} autoComplete="off" maxLength={12} value={d.die} aria-invalid={odd(d.die) || undefined} onChange={(e) => set({ die: e.target.value })} />
          </label>
          <label>
            <span className="label text-sm">Tipo do dano</span>
            <select className="field field-sm" value={d.type} onChange={(e) => set({ type: e.target.value as DamageType })}>
              <option value="">{weaponOf(d.base).damage}, da arma</option>
              {types}
            </select>
          </label>
          <label>
            <span className="label text-sm">Atributo</span>
            <select className="field field-sm" value={d.ability} onChange={(e) => set({ ability: e.target.value as Ability })}>
              <option value="">O da arma</option>
              {ABILITIES.map((a) => (
                <option key={a} value={a}>
                  {ABILITY_NAME[a]}
                </option>
              ))}
            </select>
          </label>
          <label title="Estilo de luta, ou arma que o personagem não sabe usar">
            <span className="label text-sm">Só no acerto</span>
            <input className="field field-sm" inputMode="text" placeholder="0" autoComplete="off" maxLength={3} value={d.hit} onChange={(e) => set({ hit: e.target.value })} />
          </label>
        </>
      ) : (
        <button type="button" className="link col-span-2 w-fit text-sm" onClick={() => setMore(true)}>
          Mudar o dado, o tipo ou o atributo
        </button>
      )}
      <p className={`col-span-2 text-sm ${!line || (twin && !blank) ? "font-semibold text-red" : ""}`} role="status">
        {!line ? (
          "Escreva os dados assim: 1d6."
        ) : blank ? (
          "Dê um nome ou um bônus, para não confundir com a comum."
        ) : twin ? (
          "Já tem uma arma com esse nome. Dê outro a esta."
        ) : (
          <>
            {line.name}: <strong className="tabular-nums">{signed(line.hit)}</strong>, <strong className="tabular-nums">{line.damage}</strong> {line.type}
          </>
        )}
      </p>
      <p className="col-span-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Btn small look="main" type="submit" disabled={!made || twin}>
          {fresh ? "Guardar arma" : "Salvar"}
        </Btn>
        <button type="button" className="link text-sm" onClick={onCancel}>
          Cancelar
        </button>
        {!fresh && (
          <button type="button" className="link ml-auto text-sm !text-red" onClick={onDrop}>
            Tirar da ficha
          </button>
        )}
      </p>
    </form>
  );
}

/**
 * `bare`: na ficha as armas já estão na lista de ataques, e aqui fica só o que muda.
 * A arma do livro que ganha algo sai da lista comum: seriam duas da mesma.
 */
export function Arms({ c, onChange, bare }: { c: Character; onChange: (part: Pick<Character, "arms" | "weapons">) => void; bare?: boolean }) {
  const arms = c.arms ?? [];
  /** Posição em `arms`, ou a arma do livro que vai virar uma. */
  const [edit, setEdit] = useState<number | WeaponId | "nova" | null>(null);
  const close = () => setEdit(null);
  const taken = (but: Arm | WeaponId | null) => [...arms.filter((a) => a !== but).map(armName), ...c.weapons.filter((w) => w !== but).map((w) => weaponOf(w).name)];
  const keep = (next: Arm[], weapons = c.weapons) => (onChange({ arms: next.length ? next : undefined, weapons }), close());
  const full = arms.length >= ARMS_MAX;
  const now = typeof edit === "number" ? arms[edit] : undefined;
  return (
    <div>
      {edit === null ? (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {arms.map((a, i) => {
            const line = lineOf(c, a);
            return (
              <Btn key={i} small className="!gap-1.5" title={`${signed(line.hit)}, ${line.damage} ${line.type}. Clique para mudar.`} onClick={() => setEdit(i)}>
                <InkIcon name={line.strike} size={17} /> {line.name}
                {!bare && (
                  <span className="text-xs tabular-nums opacity-80">
                    {signed(line.hit)}, {line.damage}
                  </span>
                )}
              </Btn>
            );
          })}
          {!full &&
            c.weapons.map((w) => (
              <Btn key={w} small className="!gap-1.5 !border-dashed" title={`Dar nome, bônus ou dano extra a ${weaponOf(w).name}`} onClick={() => setEdit(w)}>
                {weaponOf(w).name}
              </Btn>
            ))}
          {!full && (
            <Btn small className="!gap-1" onClick={() => setEdit("nova")}>
              <Plus size={15} strokeWidth={2.8} /> Outra
            </Btn>
          )}
          {full && <span className="text-sm text-graphite">Cabem {ARMS_MAX} na ficha.</span>}
        </div>
      ) : (
        <ArmForm
          key={String(edit)}
          c={c}
          arm={now ?? { base: edit === "nova" || typeof edit === "number" ? (c.weapons[0] ?? "espadalonga") : edit }}
          fresh={!now}
          taken={taken(now ?? (typeof edit === "string" && edit !== "nova" ? edit : null))}
          onSave={(a) => (now ? keep(arms.map((x) => (x === now ? a : x))) : keep([...arms, a], c.weapons.filter((w) => w !== edit)))}
          onDrop={() => keep(arms.filter((x) => x !== now))}
          onCancel={close}
        />
      )}
    </div>
  );
}

/** Na ficha, embaixo dos ataques: abre só quando alguém quer mexer. */
export function ArmsFold({ c, onChange }: { c: Character; onChange: (part: Pick<Character, "arms" | "weapons">) => void }) {
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <button type="button" className="link mt-2 text-sm" onClick={() => setOpen(true)}>
        Arma mágica ou ataque próprio
      </button>
    );
  return (
    <section className="mt-3 border-[1.6px] border-grid bg-paper-2/60 px-3 py-2" aria-label="Arma mágica ou ataque próprio">
      <p className="flex items-center gap-2 text-sm">
        <span className="min-w-0 flex-1">Escolha qual ganhou algo, ou crie outra.</span>
        <CloseX label="Fechar" onClick={() => setOpen(false)} />
      </p>
      <Arms bare c={c} onChange={onChange} />
    </section>
  );
}
