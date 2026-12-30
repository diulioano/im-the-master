/** O monte de avisos: quais ficam à vista e quais esperam embaixo. */
export type Slab = {
  h: number;
  /** Some sozinho, ou é a resposta do que a pessoa acabou de fazer. Embaixo ninguém o veria a tempo, e contando ele tiraria da vista o próximo a resolver. */
  keep: boolean;
};

const GAP = 8;
/** A beirada com os nomes de quem espera. Se o que sobra cabe neste lugar, não vale a pena esconder. */
const EDGE = 40;

/**
 * O primeiro aparece sempre, mesmo sem caber. Dali em diante a ordem manda: o que não
 * coube fecha a fila, para um aviso pequeno e sem pressa não passar na frente de um urgente.
 */
export function onTop(all: readonly Slab[], limit: number): boolean[] {
  const line = all.filter((c) => !c.keep);
  if (line.length < 2 || line.reduce((s, c) => s + c.h + GAP, -GAP) <= limit + EDGE) return all.map(() => true);
  let used = -GAP;
  let full = false;
  return all.map((c) => {
    if (c.keep) return true;
    full ||= used >= 0 && used + GAP + c.h > limit;
    if (!full) used += GAP + c.h;
    return !full;
  });
}
