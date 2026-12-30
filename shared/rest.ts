/** O que se gasta e o que cada descanso devolve. Usos e prazos do SRD 5.1. */
import { finalAbilities, modOf, type Character } from "./character";
import { counterOf, magicOf } from "./classes";

export type Rest = "curto" | "longo";
/** Quanto já foi gasto de cada coisa. Fica na ficha, fora de `data`; sem a chave, nada. */
export type Spent = Record<string, number>;
/** `curto` e `longo`: quanto volta em cada descanso. */
export type Pool = { id: string; name: string; max: number; kind: "espaco" | "poder" | "vida" } & Record<Rest, number>;

const ALL = Infinity;
/** O gerador escreve "sem limite" assim. */
const ENDLESS = 9999;
export const HIT_DICE = "vida";
/** Num descanso curto, mago e druida da Terra escolhem espaços para recuperar. */
export const ARCANE = "recuperacao";

type Row = [id: string, name: string, uses: number, back: Rest];

/** Os nomes são os das características, em classes.text.ts: é assim que a pessoa acha a explicação na ficha. */
function powers(c: Character): Row[] {
  const { cls, level } = c;
  const mods = finalAbilities(c);
  const car = modOf(mods.car);
  const from = (min: number, uses = 1) => (level >= min ? uses : 0);
  /** Só de quem segue a subclasse do SRD: das outras o site não sabe as regras. */
  const own = (min: number) => (c.subclass ? 0 : from(min));
  const count = (name: string) => counterOf(cls, name, level);
  switch (cls) {
    case "barbaro":
      return [["furias", "Fúria", count("furias"), "longo"]];
    case "bardo":
      return [["inspiracao", "Inspiração de bardo", Math.max(1, car), level >= 5 ? "curto" : "longo"]];
    case "bruxo":
      return [
        ["sorte", "Sorte do Tenebroso", own(6), "curto"],
        ...([6, 7, 8, 9] as const).map((n, i): Row => [`arcana${n}`, `Arcana mística, ${n}º círculo`, from(11 + i * 2), "longo"]),
        ["inferno", "Lançar no inferno", own(14), "longo"],
        ["mestre", "Mestre místico", from(20), "longo"],
      ];
    case "clerigo":
      return [["canalizar", "Canalizar divindade", count("canalizar"), "curto"]];
    case "druida":
      return [
        ["forma", "Forma selvagem", level >= 20 ? ENDLESS : from(2, 2), "curto"],
        [ARCANE, "Recuperação natural", own(2), "longo"],
      ];
    case "feiticeiro":
      return [["feiticaria", "Pontos de feitiçaria", count("feiticaria"), "longo"]];
    case "guerreiro":
      return [
        ["folego", "Retomar o fôlego", 1, "curto"],
        ["surtos", "Surto de ação", count("surtos"), "curto"],
        ["indomavel", "Indomável", count("indomavel"), "longo"],
      ];
    case "ladino":
      return [["golpe", "Golpe de sorte", from(20), "curto"]];
    case "mago":
      return [
        [ARCANE, "Recuperação arcana", 1, "longo"],
        ["assinatura", "Magias de assinatura", from(20, 2), "curto"],
      ];
    case "monge":
      return [
        ["ki", "Ki", count("ki"), "curto"],
        ["integridade", "Integridade corporal", own(6), "longo"],
      ];
    case "paladino":
      return [
        ["maos", "Cura pelas mãos", 5 * level, "longo"],
        ["sentido", "Sentido divino", 1 + car, "longo"],
        ["canalizar", "Canalizar divindade", from(3), "curto"],
        ["toque", "Toque purificador", from(14, Math.max(1, car)), "longo"],
        ["halo", "Halo sagrado", own(20), "longo"],
      ];
    case "patrulheiro":
      return [];
  }
}

function gifts({ race, level }: Character): Row[] {
  if (race === "draconato") return [["sopro", "Sopro", 1, "curto"]];
  if (race === "meioorc") return [["implacavel", "Resistência implacável", 1, "longo"]];
  if (race === "tiefling")
    return [
      ["repreensao", "Repreensão infernal", level >= 3 ? 1 : 0, "longo"],
      ["escuridao", "Escuridão", level >= 5 ? 1 : 0, "longo"],
    ];
  return [];
}

/** Tudo que esta ficha gasta, na ordem em que aparece nela: espaços, poderes, dados de vida. */
export function poolsOf(c: Character): Pool[] {
  const slots = (magicOf(c)?.slots ?? []).flatMap((max, i): Pool[] =>
    // A magia de pacto volta inteira no descanso curto.
    max ? [{ id: `e${i + 1}`, name: `${i + 1}º círculo`, max, kind: "espaco", curto: c.cls === "bruxo" ? ALL : 0, longo: ALL }] : [],
  );
  const uses = [...powers(c), ...gifts(c)].flatMap(([id, name, max, back]): Pool[] =>
    max > 0 && max < ENDLESS ? [{ id, name, max, kind: "poder", curto: back === "curto" ? ALL : id === "feiticaria" && c.level === 20 ? 4 : 0, longo: ALL }] : [],
  );
  return [...slots, ...uses, { id: HIT_DICE, name: "Dados de vida", max: c.level, kind: "vida", curto: 0, longo: Math.max(1, Math.floor(c.level / 2)) }];
}

/** Subir de nível ou trocar de classe muda o total: o gasto nunca passa dele. */
export const usedOf = (p: Pool, spent: Spent | undefined): number => Math.min(p.max, spent?.[p.id] ?? 0);
export const leftOf = (p: Pool, spent: Spent | undefined): number => p.max - usedOf(p, spent);

/** Soma `by` ao que já foi gasto, sem sair do que a ficha tem hoje. O que zera some. */
export function spend(c: Character, spent: Spent | undefined, by: Spent): Spent {
  const out: Spent = {};
  for (const p of poolsOf(c)) {
    const used = Math.max(0, Math.min(p.max, usedOf(p, spent) + (by[p.id] ?? 0)));
    if (used) out[p.id] = used;
  }
  return out;
}

/** O que o descanso devolve, já com sinal para `spend`. */
export function restored(c: Character, spent: Spent | undefined, rest: Rest): Spent {
  const out: Spent = {};
  for (const p of poolsOf(c)) {
    const back = Math.min(usedOf(p, spent), p[rest]);
    if (back) out[p.id] = -back;
  }
  return out;
}
