/** Achar pelo nome do jeito que a pessoa digita: sem acento, pela metade, com uma letra trocada. */

/** Uma letra para uma letra: a posição no texto liso é a mesma do original, e dá para grifar o que casou. */
export const plain = (s: string): string => [...s.normalize("NFC")].map((c) => (c.length > 1 ? c : c.normalize("NFD")[0]!.toLowerCase())).join("");
const wordsOf = (s: string): string[] => plain(s).split(/[^a-z0-9]+/).filter(Boolean);

/** Palavras que ligam as outras e não dizem o que se procura. */
const GLUE = new Set(["a", "o", "e", "de", "da", "do", "em", "no", "na", "um", "uma", "com"]);

/** Uma letra a mais, a menos, trocada, ou duas viradas. */
function near(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1)) return true;
  return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
}
/** O começo da palavra é o que se digita primeiro, e a primeira letra quase nunca sai errada. */
function match(token: string, word: string, typo: boolean): number {
  if (word === token) return 10;
  if (word.startsWith(token)) return 8;
  if (!typo || token.length < 4 || word[0] !== token[0]) return 0;
  return [0, 1, -1].some((d) => near(token, word.slice(0, token.length + d))) ? 3 : 0;
}

/** 0 = não serve. Toda palavra digitada precisa casar com alguma coisa. `typo`: perdoa uma letra. */
export function score(query: string, name: string, words = "", typo = false): number {
  const all = wordsOf(query);
  const useful = all.filter((t) => !GLUE.has(t));
  const tokens = useful.length ? useful : all;
  if (!tokens.length) return 0;
  const [own, other] = [wordsOf(name), wordsOf(words)];
  let sum = 0;
  for (const t of tokens) {
    // No meio da palavra só vale para o nome: num apelido, seria coincidência.
    const inside = t.length >= 3 && own.some((w) => w.includes(t)) ? 8 : 0;
    const best = Math.max(inside, ...own.map((w) => match(t, w, typo) * 2), ...other.map((w) => match(t, w, typo)));
    if (!best) return 0;
    sum += best;
  }
  const [q, n] = [plain(query.trim()), plain(name)];
  // Entre dois que começam igual, o nome mais curto é o que falta menos digitar.
  return sum / tokens.length + (n === q ? 10 : n.startsWith(q) ? 5 : 0) - name.length / 100;
}

/** O erro de digitação só entra em jogo quando nada casou direito: senão a lista enche de parecidos. */
export function rank<T extends { name: string; words?: string }>(query: string, all: readonly T[], limit: number): T[] {
  return ranked(query, all, limit).items;
}
/** `sure`: casou letra por letra, sem precisar perdoar nada. */
export function ranked<T extends { name: string; words?: string }>(query: string, all: readonly T[], limit: number): { items: T[]; sure: boolean } {
  const pass = (typo: boolean) => all.map((item) => ({ item, at: score(query, item.name, item.words, typo) })).filter((x) => x.at > 0);
  const right = pass(false);
  const items = (right.length ? right : pass(true))
    .sort((a, b) => b.at - a.at)
    .slice(0, limit)
    .map((x) => x.item);
  return { items, sure: right.length > 0 };
}

/** Em pedaços, para grifar no nome a parte que a pessoa digitou. */
export function pieces(query: string, name: string): { text: string; hit: boolean }[] {
  const low = plain(name);
  const on = new Array<boolean>(name.length).fill(false);
  if (low.length === name.length)
    for (const t of wordsOf(query)) {
      const at = [...low.matchAll(/[a-z0-9]+/g)].find((w) => w[0].startsWith(t))?.index ?? (t.length >= 3 ? low.indexOf(t) : -1);
      if (at >= 0) on.fill(true, at, at + t.length);
    }
  const out: { text: string; hit: boolean }[] = [];
  for (let i = 0; i < name.length; i++) {
    const last = out.at(-1);
    if (last && last.hit === on[i]) last.text += name[i];
    else out.push({ text: name[i]!, hit: on[i]! });
  }
  return out;
}
