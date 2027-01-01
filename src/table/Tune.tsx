/** O ajuste de uma criatura só: o chefe com mais vida, o capanga com menos, o golpe que o livro não tem. */
import { useId, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { DAMAGE_TYPES } from "../../shared/character";
import { FOE_AC_MAX, FOE_ATTACKS_MAX, FOE_HP_MAX, FoeAttackSchema, acOf, attacksOf } from "../../shared/foes";
import { ABILITY_NAME, STRIKES, monsterOf, reachOf, type MonsterAttack, type Strike } from "../../shared/srd";
import type { TokenView } from "../../shared/view";
import { Btn } from "../ui/kit";
import { CloseX } from "./Notices";
import { useTable } from "./ctx";

const STRIKE_NAME: Record<Strike, string> = { corte: "Corte", estocada: "Estocada", impacto: "Pancada", mordida: "Mordida", garra: "Garra", flecha: "Flecha", arremesso: "Arremesso", magia: "Magia", sopro: "Sopro" };

type Draft = { key: number; /** O que a linha não deixa mudar: área, atributo da resistência, alcance longo. */ base: MonsterAttack; name: string; hit: string; dmg: string; type: string; strike: Strike; far: string; dc: string };
const text = (n: number | undefined): string => (n === undefined ? "" : String(n).replace(".", ","));
const number = (s: string): number | undefined => {
  const n = Number(s.trim().replace(",", ".").replace(/^[−–]/, "-"));
  return s.trim() === "" || !Number.isFinite(n) ? undefined : n;
};
const farOf = (k: MonsterAttack): number => k.area?.size ?? k.range?.[0] ?? reachOf(k);
const draftOf = (k: MonsterAttack, key: number): Draft => ({ key, base: k, name: k.name, hit: text(k.hit), dmg: k.dmg, type: k.type, strike: k.strike, far: text(farOf(k)), dc: text(k.save?.dc) });
/** `null` = tem conta que não dá para ler. */
function attackOf(d: Draft): MonsterAttack | null {
  const { area, save, range, reach: _, hit: __, ...rest } = d.base;
  const far = number(d.far);
  const shoots = d.strike === "flecha" || d.strike === "arremesso" || (range !== undefined && d.strike === d.base.strike);
  const hit = number(d.hit);
  // O alcance longo acompanha o curto na mesma proporção; num ataque novo, o quádruplo.
  const long = range && range[0] ? range[1] / range[0] : 4;
  const distance: Partial<MonsterAttack> = area ? { area: { ...area, size: far ?? area.size } } : shoots && far ? { range: far === range?.[0] ? range : [far, Math.round(far * long)] } : far !== undefined && far !== reachOf({ ...rest, strike: d.strike }) ? { reach: far } : {};
  const out = FoeAttackSchema.safeParse({ ...rest, name: d.name, dmg: d.dmg.replace(/\s+/g, "").toLowerCase(), type: d.type, strike: d.strike, ...(hit !== undefined ? { hit } : {}), ...distance, ...(save ? { save: { ...save, dc: number(d.dc) ?? save.dc } } : {}) });
  return out.success ? (out.data as MonsterAttack) : null;
}
const NAMELESS = "Falta o nome de um ataque.";
const FRESH: MonsterAttack = { name: "", hit: 4, dmg: "1d6+2", type: "cortante", strike: "corte" };

/** Some quando a peça é um objeto. Em gente, serve para quem resolveu brigar. */
export function Tune({ t }: { t: TokenView }) {
  const [open, setOpen] = useState(false);
  const tuned = t.ac !== undefined || t.attacks !== undefined || (t.monster !== undefined && t.maxHp !== monsterOf(t.monster).hp);
  if (open) return <TuneForm t={t} tuned={tuned} onClose={() => setOpen(false)} />;
  return (
    <p className="mt-2">
      <button type="button" className="link" onClick={() => setOpen(true)}>
        Ajustar PV, CA e ataques
      </button>
      {tuned && t.monster && <span className="ml-2 text-sm text-graphite">No livro: {monsterOf(t.monster).hp} PV, CA {monsterOf(t.monster).ac}.</span>}
    </p>
  );
}

function TuneForm({ t, tuned, onClose }: { t: TokenView; tuned: boolean; onClose: () => void }) {
  const { run } = useTable();
  const id = useId();
  const book = t.monster ? monsterOf(t.monster) : null;
  const [hp, setHp] = useState(text(t.maxHp));
  const [ac, setAc] = useState(text(acOf(t)));
  const [rows, setRows] = useState<Draft[]>(() => attacksOf(t).map((k, i) => draftOf(k, i)));
  const set = (key: number, part: Partial<Draft>) => setRows((old) => old.map((r) => (r.key === key ? { ...r, ...part } : r)));
  const attacks = rows.map(attackOf);
  const [maxHp, armor] = [number(hp), number(ac)];
  const wrong = !maxHp || maxHp < 1 || maxHp > FOE_HP_MAX || !Number.isInteger(maxHp) ? `PV vão de 1 a ${FOE_HP_MAX}.` : ac.trim() && (!armor || armor < 1 || armor > FOE_AC_MAX || !Number.isInteger(armor)) ? `A CA vai de 1 a ${FOE_AC_MAX}.` : rows.some((r) => !r.name.trim()) ? NAMELESS : attacks.includes(null) ? "Escreva o dano assim: 2d6+3." : null;
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (wrong) return;
    void run({ t: "peca.ajustar", tokenId: t.id, maxHp: maxHp!, ac: armor ?? null, attacks: attacks as MonsterAttack[] }).then((ok) => ok && onClose());
  };
  const reset = () => void run({ t: "peca.ajustar", tokenId: t.id, ...(book ? { maxHp: book.hp } : {}), ac: null, attacks: null }).then((ok) => ok && onClose());
  const times = (k: number) => Math.max(1, Math.floor((book?.hp ?? t.maxHp ?? 1) * k));
  return (
    <form onSubmit={save} className="mt-3 border-[1.6px] border-pen-soft bg-paper px-3 py-2.5" aria-label={`Ajustar ${t.name}`}>
      <p className="flex items-center gap-2 text-sm">
        <span className="min-w-0 flex-1">Muda só {t.name}. Os jogadores não veem nada disso.</span>
        <CloseX label="Fechar sem salvar" onClick={onClose} />
      </p>
      <div className="mt-2 flex flex-wrap items-end gap-x-3 gap-y-2">
        <label className="w-20">
          <span className="label text-sm">PV máximo</span>
          <input className="field field-sm" inputMode="numeric" autoComplete="off" maxLength={4} value={hp} onChange={(e) => setHp(e.target.value)} />
        </label>
        <div className="flex gap-1" role="group" aria-label="PV a partir do livro">
          {([["Metade", 0.5], [book ? "Livro" : "Igual", 1], ["Dobro", 2]] as const).map(([name, k]) => (
            <Btn key={name} small className="!px-2" aria-pressed={maxHp === times(k)} title={`${times(k)} PV`} onClick={() => setHp(String(times(k)))}>
              {name}
            </Btn>
          ))}
        </div>
        <label className="w-16">
          <span className="label text-sm">CA</span>
          <input className="field field-sm" inputMode="numeric" autoComplete="off" maxLength={2} placeholder="10" value={ac} onChange={(e) => setAc(e.target.value)} />
        </label>
      </div>
      {rows.map((r) => (
        <fieldset key={r.key} className="mt-3 grid grid-cols-6 gap-x-2 gap-y-1.5 border-t-[1.6px] border-dashed border-grid pt-2">
          <legend className="sr-only">{r.name || "Ataque novo"}</legend>
          <label className="col-span-4">
            <span className="label text-sm">Ataque</span>
            <input className="field field-sm" autoComplete="off" maxLength={30} placeholder="Martelada" autoFocus={r.base === FRESH} value={r.name} onChange={(e) => set(r.key, { name: e.target.value })} />
          </label>
          <span className="col-span-2 flex items-end justify-end pb-1">
            <button type="button" className="link text-sm !text-red" aria-label={`Tirar ${r.name || "o ataque novo"}`} onClick={() => setRows((old) => old.filter((x) => x !== r))}>
              Tirar
            </button>
          </span>
          {/* Quem só pede resistência não rola ataque: aí o que se ajusta é a CD. */}
          {r.base.hit !== undefined && (
            <label className={r.base.save ? "col-span-1" : "col-span-2"}>
              <span className="label text-sm">Acerto</span>
              <input className="field field-sm" autoComplete="off" maxLength={3} value={r.hit} onChange={(e) => set(r.key, { hit: e.target.value })} />
            </label>
          )}
          {r.base.save && (
            <label className={r.base.hit !== undefined ? "col-span-1" : "col-span-2"} title={`Resistência de ${ABILITY_NAME[r.base.save.ability]}`}>
              <span className="label text-sm">CD</span>
              <input className="field field-sm" inputMode="numeric" autoComplete="off" maxLength={2} value={r.dc} onChange={(e) => set(r.key, { dc: e.target.value })} />
            </label>
          )}
          <label className="col-span-2">
            <span className="label text-sm">Dano</span>
            <input className="field field-sm" autoComplete="off" maxLength={40} placeholder="Nenhum" value={r.dmg} onChange={(e) => set(r.key, { dmg: e.target.value })} />
          </label>
          <label className="col-span-2">
            <span className="label text-sm">{r.base.area ? "Área (m)" : "Alcance (m)"}</span>
            <input className="field field-sm" inputMode="decimal" autoComplete="off" maxLength={4} value={r.far} onChange={(e) => set(r.key, { far: e.target.value })} />
          </label>
          <label className="col-span-3">
            <span className="label text-sm">Tipo</span>
            <input className="field field-sm" list={`${id}-tipos`} autoComplete="off" maxLength={120} value={r.type} onChange={(e) => set(r.key, { type: e.target.value })} />
          </label>
          {!r.base.area && (
            <label className="col-span-3">
              <span className="label text-sm">Jeito</span>
              <select className="field field-sm" value={r.strike} onChange={(e) => set(r.key, { strike: e.target.value as Strike, ...(e.target.value === "flecha" && !r.base.range ? { far: "24" } : {}) })}>
                {STRIKES.map((s) => (
                  <option key={s} value={s}>
                    {STRIKE_NAME[s]}
                  </option>
                ))}
              </select>
            </label>
          )}
        </fieldset>
      ))}
      <datalist id={`${id}-tipos`}>
        {DAMAGE_TYPES.map((d) => (
          <option key={d} value={d} />
        ))}
      </datalist>
      {rows.length < FOE_ATTACKS_MAX && (
        <Btn small className="mt-3 !gap-1" onClick={() => setRows((old) => [...old, draftOf(FRESH, Math.max(0, ...old.map((r) => r.key)) + 1)])}>
          <Plus size={15} strokeWidth={2.8} /> Outro ataque
        </Btn>
      )}
      {wrong && (
        // Acabou de abrir a linha: ainda não há o que corrigir.
        <p className={`mt-2 text-sm ${wrong === NAMELESS ? "text-graphite" : "font-semibold text-red"}`} role="status">
          {wrong}
        </p>
      )}
      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Btn small look="main" type="submit" disabled={wrong !== null}>
          Salvar
        </Btn>
        {tuned && book && (
          <button type="button" className="link text-sm" onClick={reset}>
            Voltar ao do livro
          </button>
        )}
      </p>
    </form>
  );
}
