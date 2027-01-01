/** O que a pessoa tem na mão agora: a peça da vez, quanto ela anda, com o que ataca e quem vem depois. */
import { derive, type Derived } from "../../shared/character";
import { guessEffectKind, monsterAttackEffect, type AbilityAction } from "../../shared/effects";
import { PROPS, monsterOf, reachOf, type MonsterAttack, type MonsterId } from "../../shared/srd";
import { attacksOf } from "../../shared/foes";
import { bodiesIn, closedDoors } from "../../shared/aim";
import { isProp } from "../../shared/room";
import type { LogView, TokenView, View, ZoneView } from "../../shared/view";
import { onFoot } from "../../shared/walk";
import { zoneCells } from "../../shared/zones";
import type { AttackAsk, AttackRow } from "./ctx";

/** Quem está dentro da área agora, com o mapa e as peças que esta tela conhece. A aura não pega quem a carrega. */
export function insideOf({ map, tokens }: View, z: ZoneView): TokenView[] {
  if (!map) return [];
  const cells = new Set(zoneCells({ ...map, doors: closedDoors(map, tokens) }, z, z.on ? tokens.find((t) => t.id === z.on) : undefined));
  return bodiesIn(map, cells, tokens).filter((t) => !isProp(t.look) && t.id !== z.on);
}

/** As linhas do diário que puseram algo na mochila deste personagem. */
export const giftsTo = (lines: readonly LogView[], name: string): LogView[] => lines.filter((l) => l.kind === "tesouro" && (l.text.startsWith("ganhou ") ? l.who === name : l.text.endsWith(` a ${name}.`)));

/** Quem não está no bestiário anda como gente. */
const USUAL = 9;

/** Uma vez é a rodada e quem joga nela. Vazio fora do combate. */
export const momentOf = (view: View | null): string => (view?.turn ? `${view.turn.round}|${view.turn.current}` : "");

/** Deslocamento em metros. Sem a ficha inteira à vista, o site não sabe e não opina. */
export function speedOf(view: View, t: TokenView): number | undefined {
  if (t.kind === "objeto") return undefined;
  if (t.charId) {
    const s = view.sheets.find((q) => q.id === t.charId);
    return s?.full ? derive(s.data).speed : undefined;
  }
  return t.monster ? onFoot(monsterOf(t.monster).speed) : USUAL;
}

export const sheetRows = (d: Derived, tokenId?: string): AttackRow[] =>
  d.attacks.map(({ name, hit, damage, strike, reach, range, type, magic, note }) => ({ ...(tokenId ? { tokenId } : {}), name, hit, damage, strike, reach, ...(range ? { range } : {}), ...(magic ? { kind: guessEffectKind(magic) } : {}), detail: note ? `${type}, ${note}` : type }));
export const monsterRows = (id: MonsterId, tokenId: string): AttackRow[] => foeRows(monsterOf(id).attacks, tokenId);
/** `attacks`: os do livro, ou os que o mestre mudou nesta peça. */
export const foeRows = (attacks: readonly MonsterAttack[], tokenId: string): AttackRow[] =>
  attacks.map(({ dmg, type, ...k }) => {
    const fx = monsterAttackEffect({ ...k, dmg, type });
    return { ...k, tokenId, damage: dmg, detail: type, ...(k.area ? {} : { reach: reachOf({ ...k, dmg, type }) }), ...(fx ? { kind: fx.kind, form: fx.form } : {}) };
  });

/** Converte uma ação de talento, traço ou recurso em um disparo pronto para `attack()`. */
export function actionToAsk(name: string, a: AbilityAction, tokenId?: string): AttackAsk {
  return {
    ...(tokenId ? { tokenId } : {}),
    name: name.slice(0, 30),
    strike: a.area ? "sopro" : "magia",
    damage: a.roll?.formula ?? "",
    kind: a.effect.kind,
    form: a.effect.form,
    ...(a.effect.self ? { self: true } : {}),
    ...(a.effect.instant && !a.area ? { instant: true } : {}),
    ...(a.roll?.part === "dano" ? { cast: true } : {}),
    ...(a.area ? { area: a.area } : {}),
    ...(a.save ? { save: a.save } : {}),
    verb: "usou",
  };
}

/** Tudo com que a peça ataca. Quem conjura ganha o ataque de magia no fim. */
export function rowsOf(view: View, t: TokenView): AttackRow[] {
  const s = view.sheets.find((q) => q.id === t.charId);
  if (s?.full) {
    const d = derive(s.data);
    return [...sheetRows(d, t.id), ...(d.spell ? [{ tokenId: t.id, name: "Magia", strike: "magia" as const, kind: "energia" as const, form: "projetil" as const, hit: d.spell.attack, damage: "", detail: `CD ${d.spell.dc}` }] : [])];
  }
  return foeRows(attacksOf(t), t.id);
}

/**
 * A peça da vez, se é esta pessoa quem joga com ela. O mestre tem os monstros e
 * quem está fora agora; a de quem está à mesa, só quando a escolhe.
 */
export function handOf(view: View, gm: boolean, selection: readonly TokenView[], online?: readonly string[]): TokenView | null {
  const t = view.tokens.find((q) => q.id === view.turn?.current);
  if (!t) return null;
  if (!gm) return view.you.role === "jogador" && t.mine ? t : null;
  const owner = view.sheets.find((s) => s.id === t.charId)?.ownerId;
  const away = online !== undefined && owner !== undefined && !online.includes(owner);
  return t.kind !== "personagem" || t.mine || away || (selection.length === 1 && selection[0]!.id === t.id) ? t : null;
}

export type Pace = { token: TokenView; speed: number; walked: number; left: number; /** Falso = ainda não é a vez: só planeja. */ go: boolean };

/** Quem um clique no chão leva andando, e até onde. */
export function paceOf(view: View, gm: boolean, selection: readonly TokenView[], dash: boolean, online?: readonly string[]): Pace | null {
  const { turn, table } = view;
  if (!gm && (table.locked || view.you.role !== "jogador")) return null;
  const one = selection.length === 1 ? selection[0]! : null;
  const now = handOf(view, gm, selection, online);
  // Com outra peça escolhida, o mestre está cuidando de outra coisa: o clique dele no chão é para largar a seleção.
  const mine = now && (!gm || !selection.length || one?.id === now.id) ? now : null;
  const t = mine ?? (!gm && one?.mine ? one : null);
  if (!t || t.down) return null;
  const base = speedOf(view, t);
  if (!base) return null;
  const speed = base * (mine && dash ? 2 : 1);
  const walked = mine ? (turn?.walk?.meters ?? 0) : 0;
  return { token: t, speed, walked, left: Math.max(0, speed - walked), go: !turn || mine !== null };
}

/** A peça inteira está num pedaço revelado do mapa? */
export function covers(map: { w: number; h: number }, t: TokenView, revealed: string): boolean {
  for (let y = t.y; y < Math.min(map.h, t.y + t.size); y++) for (let x = t.x; x < Math.min(map.w, t.x + t.size); x++) if (revealed[y * map.w + x] !== "1") return false;
  return true;
}

/** O mestre já mostrou, mas está no breu e ninguém do grupo enxerga: a iniciativa não chama. Só a tela do mestre sabe. */
export function inDark({ map, maps, tokens }: View): TokenView[] {
  if (!map || !maps.some((m) => m.active && m.id === map.id)) return [];
  return tokens.filter((t) => t.unseen && !t.hidden && !t.down && t.kind !== "objeto" && !(t.look in PROPS) && covers(map, t, map.revealed));
}

/** Quem joga depois desta vez, do que a tela mostra. Se quem joga agora está escondido, não dá para saber. */
export function nextUp(view: View): TokenView | null {
  const { turn, tokens } = view;
  const at = turn?.order.findIndex((e) => e.tokenId === turn.current) ?? -1;
  if (!turn || at < 0) return null;
  for (let i = 1; i < turn.order.length; i++) {
    const t = tokens.find((q) => q.id === turn.order[(at + i) % turn.order.length]!.tokenId);
    // Monstro caído é pulado; personagem no chão, não: é quando ele rola contra a morte.
    if (t && (t.charId || !t.down)) return t;
  }
  return null;
}
