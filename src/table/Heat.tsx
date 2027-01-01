/** O termômetro do encontro: só o mestre vê, e é um palpite, não uma trava. */
import { TIERS, encounterOf } from "../../shared/encounter";
import { deathState } from "../../shared/life";
import { monsterOf } from "../../shared/srd";
import type { TokenView, View } from "../../shared/view";
import { useTable } from "./ctx";

/** Quem está no mapa; se ainda não há ninguém (o mestre preparando outro), todos os da mesa. */
export function partyOf({ tokens, sheets, table }: View): number[] {
  const here = new Set(tokens.flatMap((t) => t.charId ?? []));
  const alive = sheets.filter((s) => !s.death || deathState(s.death) !== "morto");
  const on = alive.filter((s) => here.has(s.id));
  const seated = new Set(table.members.map((m) => m.userId));
  return (on.length ? on : alive.filter((s) => seated.has(s.ownerId))).map((s) => s.data.level);
}

const INK = ["#3f9b52", "#f2c230", "#f08a24", "#d8262f"];
const number = (n: number) => n.toLocaleString("pt-BR");

/** `tokens`: de quem é a conta. Some quando não há monstro de pé entre eles, ou não há grupo. */
export function Heat({ tokens, className = "" }: { tokens: readonly TokenView[]; className?: string }) {
  const { view, gm } = useTable();
  const foes = tokens.filter((t) => t.monster && !t.down);
  const levels = partyOf(view);
  const e = gm ? encounterOf(foes.map((t) => t.monster!), levels) : null;
  if (!e) return null;
  const [low, high] = [Math.min(...levels), Math.max(...levels)];
  const party = `${levels.length} de ${low === high ? `nível ${low}` : `níveis ${low} a ${high}`}`;
  const tuned = foes.some((t) => t.ac !== undefined || t.attacks || t.maxHp !== monsterOf(t.monster!).hp);
  return (
    <div className={className} title="Conta das regras de 2014, só para você. Não sabe de terreno, surpresa nem do cansaço do grupo.">
      <p className="flex items-center gap-2">
        <span className="flex gap-[3px]" aria-hidden>
          {INK.map((c, i) => (
            <i key={c} className="h-3 w-4 rounded-[2px] border-[1.6px] border-pen bg-paper-2" style={i < e.tier ? { background: `repeating-linear-gradient(112deg, ${c} 0 4px, color-mix(in oklab, ${c} 72%, white) 4px 6px)` } : undefined} />
          ))}
        </span>
        <span>
          <strong className="text-pen">{TIERS[e.tier]}</strong> para {party}
        </span>
      </p>
      <p className="mt-0.5 text-sm text-graphite">
        {e.foes === 1 ? "1 inimigo" : `${e.foes} inimigos`}, {number(e.xp)} XP{e.counts !== e.xp && `, que pesam como ${number(e.counts)}`}.{tuned && " Conta o ND do livro, sem os seus ajustes."}
      </p>
    </div>
  );
}
