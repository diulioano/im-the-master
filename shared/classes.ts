/** O que cada classe ganha, nível por nível. Números em classes.gen.ts, texto em classes.text.ts. */
import { CLASS_TABLES } from "./classes.gen";
import { FEATURE_TEXT } from "./classes.text";
import type { ClassId } from "./srd";

/** A escolha de cada classe e a única opção que o SRD traz. */
export const SUBCLASSES: Record<ClassId, { kind: string; name: string; level: number }> = {
  barbaro: { kind: "Caminho primitivo", name: "Berserker", level: 3 },
  bardo: { kind: "Colégio", name: "Conhecimento", level: 3 },
  bruxo: { kind: "Patrono", name: "O Ínfero", level: 1 },
  clerigo: { kind: "Domínio", name: "Vida", level: 1 },
  druida: { kind: "Círculo", name: "Terra", level: 2 },
  feiticeiro: { kind: "Origem", name: "Linhagem dracônica", level: 1 },
  guerreiro: { kind: "Arquétipo", name: "Campeão", level: 3 },
  ladino: { kind: "Arquétipo", name: "Ladrão", level: 3 },
  mago: { kind: "Tradição", name: "Evocação", level: 2 },
  monge: { kind: "Tradição", name: "Mão Aberta", level: 3 },
  paladino: { kind: "Juramento", name: "Devoção", level: 3 },
  patrulheiro: { kind: "Arquétipo", name: "Caçador", level: 3 },
};

export type Feature = { key: string; level: number; name: string; text: string; sub: boolean };
type Who = { cls: ClassId; level: number; subclass?: string | undefined };
const at = (list: readonly number[] | undefined, level: number): number => list?.[level - 1] ?? 0;

/** Subclasse de fora do SRD: o site sabe o nome, não as regras. */
const knows = (sub: boolean | undefined, c: Who) => !sub || !c.subclass;

/** Tudo que o personagem já tem. A versão melhorada fica no lugar da antiga, na posição dela. */
export function featuresOf(c: Who): Feature[] {
  const out = new Map<string, Feature>();
  for (const f of CLASS_TABLES[c.cls].features) {
    const text = FEATURE_TEXT[f.key];
    if (!text || f.level > c.level || !knows(f.sub, c)) continue;
    out.set(text[0], { key: f.key, level: out.get(text[0])?.level ?? f.level, name: text[0], text: text[1], sub: f.sub === true });
  }
  return [...out.values()];
}

/** Só o que chega exatamente neste nível, para quem está subindo. */
export function gainsAt(c: Who): Feature[] {
  const out = CLASS_TABLES[c.cls].features.flatMap((f): Feature[] => {
    const text = FEATURE_TEXT[f.key];
    return text && f.level === c.level && knows(f.sub, c) ? [{ key: f.key, level: f.level, name: text[0], text: text[1], sub: f.sub === true }] : [];
  });
  if (CLASS_TABLES[c.cls].bumps.includes(c.level)) out.push({ key: "ability-score-improvement", level: c.level, name: "Aumento de atributo", text: "+2 em um atributo ou +1 em dois, até 20.", sub: false });
  return out;
}

/** Quantos aumentos de atributo já vieram. */
export const bumpsOf = (c: Who): number => CLASS_TABLES[c.cls].bumps.filter((l) => l <= c.level).length;

/** Em quantas perícias a proficiência dobra. */
export const expertiseOf = (c: Who): number => (c.cls === "ladino" ? (c.level >= 6 ? 4 : 2) : c.cls === "bardo" && c.level >= 3 ? (c.level >= 10 ? 4 : 2) : 0);

export type Magic = { /** Espaços do 1º ao 9º círculo. */ slots: number[]; cantrips: number; /** Magias conhecidas; 0 para quem prepara. */ known: number };
export function magicOf(c: Who): Magic | null {
  const t = CLASS_TABLES[c.cls];
  const slots = [...(t.slots?.[c.level - 1] ?? "")].map(Number);
  const [cantrips, known] = [at(t.cantrips, c.level), at(t.known, c.level)];
  return cantrips || slots.some(Boolean) ? { slots, cantrips, known } : null;
}

export const counterOf = (cls: ClassId, name: string, level: number): number => at(CLASS_TABLES[cls].counters[name], level);

const ND: Record<string, string> = { "0.25": "1/4", "0.5": "1/2" };
const COUNTER: Record<string, (n: number) => [label: string, value: string]> = {
  furias: (n) => ["Fúrias por dia", n > 99 ? "sem limite" : String(n)],
  danoFuria: (n) => ["Dano da fúria", `+${n}`],
  inspiracao: (n) => ["Dado de inspiração", `1d${n}`],
  invocacoes: (n) => ["Invocações", String(n)],
  canalizar: (n) => ["Canalizar por descanso", String(n)],
  formaNd: (n) => ["Forma selvagem", `ND até ${ND[n] ?? n}`],
  feiticaria: (n) => ["Pontos de feitiçaria", String(n)],
  metamagias: (n) => ["Metamagias", String(n)],
  surtos: (n) => ["Surtos por descanso", String(n)],
  indomavel: (n) => ["Indomável por dia", String(n)],
  furtivo: (n) => ["Ataque furtivo", `${n}d6`],
  recuperacao: (n) => ["Recuperação arcana", `${n} ${n === 1 ? "nível" : "níveis"} de espaço`],
  ki: (n) => ["Pontos de ki", String(n)],
  arteMarcial: (n) => ["Artes marciais", `1d${n}`],
  // Dez pés são três metros.
  aura: (n) => ["Aura", `${(n / 10) * 3} m`],
};
/** Os contadores da classe: fúrias, ki, dados de furtivo… */
export function countersOf(c: Who): { id: string; label: string; value: string }[] {
  const out = Object.keys(CLASS_TABLES[c.cls].counters).flatMap((name) => {
    const n = counterOf(c.cls, name, c.level);
    const show = COUNTER[name];
    if (!n || !show) return [];
    const [label, value] = show(n);
    return [{ id: name, label, value }];
  });
  if (c.cls === "paladino") out.unshift({ id: "maos", label: "Cura pelas mãos", value: `${5 * c.level} PV por dia` });
  return out;
}
