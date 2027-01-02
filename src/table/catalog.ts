/**
 * O que a busca acha, e o que acontece ao escolher. Só lê a visão de quem procura: o que
 * ela não traz não aparece. Nada daqui apaga nem encerra: um Enter errado tem que ter volta.
 */
import { topicsOf, type Page, type Rule } from "../../shared/book";
import { derive, type CharacterSummary } from "../../shared/character";
import { parseFormula, signed, withMod } from "../../shared/dice";
import { acOf } from "../../shared/foes";
import { formatMeters, roomRevealed } from "../../shared/map";
import { PAPER_LOOKS } from "../../shared/papers";
import type { BookItem } from "../../shared/items";
import { ABILITY_RULES, COMBAT_RULES, CONDITION_RULES, SKILL_RULES } from "../../shared/rules";
import { ABILITIES, ABILITY_NAME, CONDITIONS, CONDITION_IDS, MONSTER_IDS, MONSTER_KINDS, NPCS, NPC_IDS, NPC_RACE, PROPS, PROP_IDS, RACE_LABEL, SKILLS, SKILL_IDS, classOf, isCoastProp, isForgeProp, isHauntedProp, isPalaceProp, isSeaProp, isTavernProp, isTempleProp, monsterOf, raceOf, type ConditionId } from "../../shared/srd";
import type { Spell } from "../../shared/spells";
import { trialName, type TrialWhat } from "../../shared/trial";
import type { TokenView, View } from "../../shared/view";
import type { What, Verb } from "./Ruler";
import type { AttackRow } from "./ctx";
import { plain, ranked } from "./search";
import { rowsOf, sheetRows } from "./hand";

export type Act =
  | { do: "por"; what: What; name: string }
  | { do: "peca"; tokenId: string }
  | { do: "ficha"; sheetId: string }
  | { do: "sala"; roomId: string }
  | { do: "mapa"; mapId: string }
  | { do: "pedir"; what: TrialWhat }
  | { do: "rolar"; formula: string; label: string; tokenId?: string }
  | { do: "atacar"; row: AttackRow }
  | { do: "condicao"; condition: ConditionId }
  | { do: "ferramenta"; verb: Verb }
  | { do: "item"; sheetId: string; itemId: string }
  | { do: "ler"; page: Page }
  | { do: "narrar"; text: string }
  | { do: "folha"; paperId: string }
  | { do: "mesa"; what: Deed };
/** O que se faz sem procurar por nome de coisa. */
export type Deed = "iniciativa" | "passar" | "voltar" | "curto" | "longo" | "teste" | "travar" | "apontar" | "diario" | "bilhete" | "guia" | "camera" | "enquadrar" | "medir" | "tesouro" | "guardar" | "folha";
export type Art = { look: string } | { of: CharacterSummary } | { icon: string };
export type Found = {
  id: string;
  name: string;
  /** Outros nomes pelos quais alguém procura. */
  words?: string;
  /** Que tipo de coisa é. */
  kind: string;
  /** O número que decide, ao lado do nome. */
  value?: string;
  text?: string;
  art: Art;
  act?: Act;
  /** O que o botão diz. Sem `act`, é só para ler. */
  verb?: string;
  /** A página do livro que fala disto, quando o Enter já faz outra coisa. */
  page?: Page;
};

const deed = (what: Deed, name: string, icon: string, verb: string, text: string, words = ""): Found => ({ id: `mesa:${what}`, name, words, kind: "na mesa", text, art: { icon }, act: { do: "mesa", what }, verb });

function rules(gm: boolean, picked: readonly TokenView[]): Found[] {
  const able = gm ? picked.filter((t) => t.kind !== "objeto") : [];
  const whom = able.length === 1 ? able[0]!.name : `${able.length} peças`;
  return [
    ...CONDITION_IDS.map((c): Found => {
      const on = able.length > 0 && able.every((t) => t.conditions.includes(c));
      return { id: `condicao:${c}`, name: CONDITIONS[c], words: `condicao ${CONDITION_RULES[c].words}`, kind: "condição", text: CONDITION_RULES[c].text, art: { icon: "livro" }, ...(able.length ? { act: { do: "condicao", condition: c }, verb: `${on ? "Tirar de" : "Pôr em"} ${whom}` } : {}) };
    }),
    ...COMBAT_RULES.map((r): Found => ({ id: `regra:${r.name}`, name: r.name, words: `regra ${r.words}`, kind: "regra", text: r.text, art: { icon: "livro" } })),
  ];
}

const reachText = (k: AttackRow): string => (k.range ? `alcance ${formatMeters(k.range[0])}, ou ${formatMeters(k.range[1])} com desvantagem` : k.area ? `área de ${formatMeters(k.area.size)}` : k.reach ? `alcance ${formatMeters(k.reach)}` : "");
export const attackText = (k: AttackRow): string => `${[[k.damage, k.detail].filter(Boolean).join(" "), reachText(k)].filter(Boolean).join(", ")}.`;
const attacks = (rows: readonly AttackRow[], kind: string): Found[] =>
  rows.map((row) => ({ id: `ataque:${row.tokenId ?? ""}:${row.name}`, name: row.name, words: `atacar ${kind}`, kind, ...(row.hit !== undefined ? { value: signed(row.hit) } : {}), text: attackText(row), art: { icon: row.strike }, act: { do: "atacar", row }, verb: "Atacar" }));

/** A ficha de quem joga: perícias, resistências e ataques já com a conta feita. */
function own(view: View): Found[] {
  const s = view.sheets.find((q) => q.ownerId === view.you.userId);
  if (!s?.full) return [];
  const d = derive(s.data);
  const token = view.tokens.find((t) => t.charId === s.id);
  const die = (name: string, mod: number, kind: string, text: string, words: string, icon = "dado"): Found => ({ id: `rolar:${name}`, name, words: `rolar ${words}`, kind, value: signed(mod), text, art: { icon }, act: { do: "rolar", formula: withMod("1d20", mod), label: name, ...(token ? { tokenId: token.id } : {}) }, verb: `Rolar ${signed(mod)}` });
  return [
    ...attacks(token ? rowsOf(view, token) : sheetRows(d), "ataque"),
    // Só o que se gasta: o resto da mochila lê-se na ficha.
    ...(s.data.items ?? []).filter((i) => i.once || i.heal).map((i): Found => ({ id: `item:${i.id}`, name: i.name, words: "mochila item usar beber", kind: "mochila", ...(i.qty > 1 ? { value: `× ${i.qty}` } : {}), text: i.heal ? `Rola ${i.heal} de cura e gasta uma.` : "Gasta uma e anota no diário.", art: { icon: "bolsa" }, act: { do: "item", sheetId: s.id, itemId: i.id }, verb: i.heal ? "Beber" : "Usar" })),
    ...SKILL_IDS.map((k) => {
      const { mod, proficient, expert } = d.skills[k];
      return die(SKILLS[k].name, mod, "perícia", `${SKILL_RULES[k].text} Usa ${ABILITY_NAME[SKILLS[k].ability]}${expert ? ", com proficiência em dobro" : proficient ? ", com proficiência" : ""}.`, `pericia teste ${SKILL_RULES[k].words}`);
    }),
    ...ABILITIES.map((a) => die(`Resistência de ${ABILITY_NAME[a]}`, d.saves[a].mod, "resistência", `${ABILITY_RULES[a].save}${d.saves[a].proficient ? " Com proficiência." : ""}`, "salvaguarda saving throw", "escudo")),
    ...ABILITIES.map((a) => die(`Teste de ${ABILITY_NAME[a]}`, d.mods[a], "atributo", ABILITY_RULES[a].check, "atributo ability check")),
    die("Iniciativa", d.initiative, "ficha", "A ordem do combate. Quem costuma rolar por todos é o mestre.", "initiative", "raio"),
    { id: `ficha:${s.id}`, name: s.data.name, words: "minha ficha personagem", kind: "ficha", text: `${classOf(s.data.cls).name} de nível ${s.data.level}. ${s.data.hp} de ${d.maxHp} PV, CA ${d.ac}.`, art: { of: s.data }, act: { do: "ficha", sheetId: s.id }, verb: "Abrir a ficha" },
  ];
}

function people(view: View, gm: boolean): Found[] {
  const mine = (t: TokenView) => !gm && t.mine === true;
  const pieces = view.tokens
    .filter((t) => t.kind !== "objeto" && !mine(t))
    .map((t): Found => {
      const m = t.monster ? monsterOf(t.monster) : null;
      const life = t.hp !== undefined && t.maxHp ? `${t.hp} de ${t.maxHp} PV` : "";
      const about = [acOf(t) !== undefined && `CA ${acOf(t)}`, life, t.hidden ? "escondido dos jogadores" : ""].filter(Boolean).join(", ");
      return { id: `peca:${t.id}`, name: t.name, words: `peca mapa ${m?.name ?? ""}`, kind: "no mapa", ...(life ? { value: life } : {}), ...(about ? { text: `${about}.` } : {}), art: t.doll ? { of: t.doll } : { look: t.look }, act: { do: "peca", tokenId: t.id }, verb: `Ir até ${t.name}`, ...(gm && t.monster ? { page: { of: "monstro", id: t.monster } } : {}) };
    });
  if (!gm) return pieces;
  const placed = new Set(view.tokens.map((t) => t.charId));
  // Quem está no mapa já aparece como peça, e a peça escolhida abre a ficha.
  const sheets = view.sheets.filter((s) => !placed.has(s.id)).map((s): Found => ({ id: `ficha:${s.id}`, name: s.data.name, words: "ficha personagem", kind: "ficha", text: `${classOf(s.data.cls).name} de nível ${s.data.level}, de ${s.owner}. Não está neste mapa.`, art: { of: s.data }, act: { do: "ficha", sheetId: s.id }, verb: "Abrir a ficha" }));
  return [...pieces, ...sheets];
}

function backstage(view: View, picked: readonly TokenView[], ready: boolean): Found[] {
  const ask = (what: TrialWhat, text: string, words: string): Found => ({ id: `pedir:${trialName(what)}`, name: trialName(what), words: `pedir teste ${words}`, kind: "pedir teste", text, art: { icon: what.kind === "resistencia" ? "escudo" : "dado" }, act: { do: "pedir", what }, verb: "Pedir o teste" });
  const put = (what: What, name: string, kind: string, look: string, more: Partial<Found> = {}): Found => ({ id: `por:${look}`, name, words: `por peca ${kind}`, kind, art: { look }, act: { do: "por", what, name }, verb: "Pôr no mapa", ...more });
  const tool = (verb: Verb, name: string, text: string, words: string): Found => ({ id: `ferramenta:${verb}`, name, words: `ferramenta ${words}`, kind: "ferramenta", text, art: { icon: verb }, act: { do: "ferramenta", verb }, verb: "Usar" });
  const { map } = view;
  const one = picked.length === 1 ? picked[0]! : null;
  return [
    ...(one ? attacks(rowsOf(view, one), `ataque de ${one.name}`) : []),
    ...(map?.rooms ?? []).flatMap((r): Found[] => {
      const open = roomRevealed(map!, r);
      const told: Found[] = r.aloud ? [{ id: `narrar:${r.id}`, name: `Ler: ${r.name}`, words: "sala narrar voz alta roteiro descricao", kind: "em voz alta", text: r.aloud, art: { icon: "livro" }, act: { do: "narrar", text: r.aloud }, verb: "Mandar ao diário" }] : [];
      return [{ id: `sala:${r.id}`, name: r.name, words: "sala revelar cobrir", kind: "sala", value: open ? "à vista" : "coberta", text: `${open ? "Os jogadores estão vendo." : "Os jogadores ainda não viram."}${r.notes ? ` ${r.notes}` : ""}`, art: { icon: "revelar" }, act: { do: "sala", roomId: r.id }, verb: open ? "Cobrir" : "Revelar" }, ...told];
    }),
    ...view.maps.map((m): Found => ({ id: `mapa:${m.id}`, name: m.name, words: "mapa trocar", kind: "mapa", ...(m.active ? { value: "na mesa" } : {}), text: m.active ? "É o mapa que todos estão vendo." : "Abre só para você, para preparar. Os jogadores continuam onde estão.", art: { icon: "mapa" }, act: { do: "mapa", mapId: m.id }, verb: "Abrir o mapa" })),
    ...(map
      ? [
          ...MONSTER_IDS.map((id) => put({ kind: "monstro", monster: id }, monsterOf(id).name, "monstro", id, { words: `por peca monstro ${monsterOf(id).en} ${MONSTER_KINDS[monsterOf(id).kind]}`, value: `ND ${monsterOf(id).cr}`, page: { of: "monstro", id } })),
          ...NPC_IDS.map((id) => {
            const race = NPC_RACE[id];
            return put({ kind: "npc", npc: id }, NPCS[id], "gente", id, {
              words: `por peca gente npc ${race} ${RACE_LABEL[race]} ${raceOf(race).name}`,
              text: `${RACE_LABEL[race]}. Entra escondido, com 4 PV.`,
            });
          }),
          ...PROP_IDS.map((id) =>
            put({ kind: "objeto", prop: id }, PROPS[id], "objeto", id, {
              ...(isSeaProp(id)
                ? { words: "por peca objeto navio mar praia pirata naufragio" }
                : isPalaceProp(id)
                  ? { words: "por peca objeto palacio corte castelo real salao nobre trono jardim" }
                  : isTavernProp(id)
                    ? { words: "por peca objeto taverna vila estalagem bar pousada estabulo adega" }
                    : isForgeProp(id)
                      ? { words: "por peca objeto forja masmorra vulcao mina ferreiro anao lava" }
                      : isTempleProp(id)
                        ? { words: "por peca objeto templo cripta deserto tumba ruinas farao oasis" }
                        : isHauntedProp(id)
                          ? { words: "por peca objeto casa assombrada mansao terror sotao porao culto fantasma vampiro" }
                          : isCoastProp(id)
                            ? { words: "por peca objeto costa porto obra vila charco pantano caverna tormenta" }
                            : {}),
              text: "Entra à vista de todos.",
            }),
          ),
          tool("terreno", "Terreno", "Pinta o chão, a água, a parede.", "pintar desenhar chao"),
          tool("altura", "Altura", "Sobe e desce o terreno.", "pintar nivel buraco"),
          tool("revelar", "Revelar", "Abre e cobre salas, ou um pedaço com o pincel.", "nevoa cobrir marcar sala"),
          tool("luz", "Luz", "Escurece uma sala, ou um pedaço com o pincel.", "escurecer clarear escuro noite"),
          tool("area", "Área", "Marca no mapa a névoa, a teia, o óleo em chamas, e deixa lá.", "magia efeito fixar circulo cone linha quadrado zona"),
          tool("pecas", "Peças", "Abre a gaveta com monstros, gente e objetos.", "gaveta monstro npc"),
        ]
      : []),
    ...SKILL_IDS.map((k) => ask({ kind: "pericia", skill: k }, SKILL_RULES[k].text, SKILL_RULES[k].words)),
    ...ABILITIES.map((a) => ask({ kind: "resistencia", ability: a }, ABILITY_RULES[a].save, "salvaguarda saving throw")),
    ...ABILITIES.map((a) => ask({ kind: "atributo", ability: a }, ABILITY_RULES[a].check, "atributo ability check")),
    ...(ready ? [deed("iniciativa", "Rolar a iniciativa", "raio", "Começar o combate", "Entra quem os jogadores estão vendo.", "combate comecar luta initiative")] : []),
    ...(view.turn ? [deed("voltar", "Voltar uma vez", "bota", "Voltar", "Passou sem querer? Volta para quem jogou antes.", "turno anterior")] : []),
    deed("teste", "Pedir um teste", "dado", "Escolher", "Cada jogador recebe um botão, e os números chegam juntos.", "pericia rolar"),
    deed("curto", "Descanso curto", "luz", "Chamar", "Uma hora. Cada um gasta dados de vida se quiser.", "descansar short rest"),
    deed("longo", "Descanso longo", "luz", "Chamar", "Oito horas. Enche os PV e devolve as magias.", "descansar dormir long rest"),
    ...(view.sheets.length ? [deed("tesouro", "Entregar tesouro", "bolsa", "Escolher", "Item do livro, coisa inventada ou ouro, direto na mochila de quem achou.", "dar item pocao ouro recompensa loot mochila")] : []),
    deed("folha", "Escrever uma folha avulsa", "livro", "Escrever", "Carta, cartaz ou enigma, para mostrar na tela de todos quando quiser.", "pergaminho papel handout carta cartaz enigma inscricao"),
    deed("travar", view.table.locked ? "Soltar o movimento" : "Travar o movimento", "mover", view.table.locked ? "Soltar" : "Travar", "Travado, só você move as peças.", "cadeado jogadores"),
  ];
}

/** Tudo o que esta pessoa pode achar agora. */
export function catalogOf(view: View, o: { gm: boolean; picked: readonly TokenView[]; /** Dá para começar um combate. */ ready: boolean; /** Tem alguém jogando nesta tela. */ playing: boolean; flat: boolean }): Found[] {
  const player = view.you.role === "jogador";
  return [
    ...(o.playing ? [deed("passar", "Passar a vez", "bota", "Passar", "Quem joga agora terminou.", "turno proximo fim next")] : []),
    ...(player ? own(view) : []),
    ...people(view, o.gm),
    ...(o.gm ? backstage(view, o.picked, o.ready) : []),
    ...rules(o.gm, o.picked),
    ...(view.map
      ? [
          deed("apontar", "Mostrar um lugar", "revelar", "Apontar", "Todos veem uma marca no mapa, no ponto que você escolher.", "olha aqui sinal ping"),
          deed("medir", "Régua", "mapa", "Medir", "Arraste de um ponto ao outro: os metros em linha reta e, com uma criatura na ponta, quanto ela andaria.", "medir distancia metros alcance"),
        ]
      : []),
    ...view.papers.map((p): Found => ({ id: `folha:${p.id}`, name: p.title, words: `folha papel handout ${PAPER_LOOKS[p.look]}`, kind: "folha", ...(o.gm ? { value: p.shown ? "na mesa" : "guardada" } : {}), text: p.text.length > 320 ? `${p.text.slice(0, 320).trimEnd()}…` : p.text, art: p.art ? { look: p.art } : { icon: "livro" }, act: { do: "folha", paperId: p.id }, verb: "Ler" })),
    deed("diario", "Diário", "livro", "Abrir", "Tudo o que foi dito e rolado.", "log historico conversa chat"),
    ...(player && view.sheets.some((s) => s.full && s.ownerId === view.you.userId) ? [deed("guardar", "Pôr na mochila", "bolsa", "Escolher", "Equipamento, item mágico ou coisa inventada.", "item comprar guardar equipamento inventario")] : []),
    ...(player ? [deed("bilhete", "Bilhete para o mestre", "livro", "Escrever", "Só o mestre lê.", "mensagem segredo falar")] : []),
    ...(view.map ? [deed("camera", o.flat ? "Ver em pé" : "Ver de cima", "mapa", "Mudar", "Troca o jeito de ver o mapa.", "camera topo isometrico"), deed("enquadrar", "Mapa inteiro", "mapa", "Enquadrar", "A câmera se afasta até caber tudo.", "camera zoom")] : []),
    deed("guia", "Como usar a mesa", "livro", "Abrir o folheto", "O passo a passo e os atalhos.", "ajuda help atalhos teclado"),
  ];
}

/* ---------- o livro ---------- */

const read = (page: Page, name: string, kind: string, words: string, art: Art, value?: string): Found => ({ id: `ler:${JSON.stringify(page)}`, name, words, kind, ...(value ? { value } : {}), art, act: { do: "ler", page }, verb: "Ler" });

/** O que dá para ler no livro. Os textos de monstro são do mestre: quem joga descobre na mesa. */
export function bookOf({ spells, items, rules, gm }: { spells: readonly Spell[] | null; items: readonly BookItem[] | null; rules: readonly Rule[] | null; gm: boolean }): Found[] {
  return [
    ...(spells ?? []).map((s) => read({ of: "magia", id: s.id }, s.name, "magia", `magia ${s.en} ${s.school}`, { icon: "magia" }, s.level ? `${s.level}º` : "truque")),
    ...(items ?? []).map((b) => read({ of: "item", name: b.name }, b.name, b.rarity ? "item mágico" : "equipamento", `item ${b.en} ${b.kind}`, { icon: "bolsa" }, b.cost)),
    ...(rules ?? []).flatMap((r) => [
      read({ of: "regra", name: r.name }, r.name, r.part, `regra ${r.en}`, { icon: "livro" }),
      ...topicsOf(r).flatMap((t, topic) => (t.text && t.name !== r.name ? [read({ of: "regra", name: r.name, topic }, t.name, r.name, "regra", { icon: "livro" })] : [])),
    ]),
    ...(gm ? MONSTER_IDS.map((id) => read({ of: "monstro", id }, monsterOf(id).name, "ficha de monstro", `monstro ${monsterOf(id).en} ${MONSTER_KINDS[monsterOf(id).kind]}`, { look: id }, `ND ${monsterOf(id).cr}`)) : []),
  ];
}

/** Escreveu dados em vez de um nome: rola. */
export function diceIn(query: string, tokenId?: string): Found | null {
  const formula = query.trim().replace(/\s+/g, "");
  if (!/\dd\d|^d\d/i.test(formula) || !parseFormula(formula)) return null;
  return { id: "dados", name: `Rolar ${formula}`, kind: "dados", text: "Cai na mesa, à vista de todos.", art: { icon: "dado" }, act: { do: "rolar", formula, label: "", ...(tokenId ? { tokenId } : {}) }, verb: "Rolar" };
}

export type Pile = { title: string; items: Found[] };
const LIMIT = 9;

/** Antes de digitar: o que a pessoa usou há pouco e o que costuma vir em seguida. */
export function openingPiles(all: readonly Found[], recent: readonly string[], gm: boolean): Pile[] {
  const used = recent.flatMap((id) => all.find((f) => f.id === id) ?? []).slice(0, 4);
  const rest = (list: Found[]) => list.filter((f) => !used.includes(f)).slice(0, LIMIT - used.length);
  const next: Pile = gm
    ? { title: "À mão", items: rest(all.filter((f) => f.act?.do === "mesa" ? ["passar", "iniciativa", "teste", "curto", "longo"].includes(f.act.what) : f.kind === "sala" && f.value === "coberta")) }
    : { title: "Dá para fazer na sua vez", items: rest(all.filter((f) => f.act?.do === "atacar" || f.kind === "regra")) };
  return [{ title: "Usado há pouco", items: used }, next].filter((p) => p.items.length > 0);
}

export function searchPiles(all: readonly Found[], query: string, tokenId?: string, book: readonly Found[] = []): Pile[] {
  const dice = diceIn(query, tokenId);
  const [here, there] = [ranked(query, all, LIMIT), ranked(query, book, LIMIT)];
  // Um parecido não passa na frente de quem tem o nome certo, de um lado ou do outro.
  const mesa = here.sure || !there.sure ? here.items : [];
  const livro = there.sure || !here.sure ? there.items : [];
  // Com os dois cheios, o livro precisa aparecer sem rolar a lista.
  const top = [...(dice ? [dice] : []), ...mesa.slice(0, livro.length ? 6 : LIMIT)];
  // "Teia" inteira é a magia, não a condição que fala em teia.
  const named = (items: readonly Found[]) => items[0] !== undefined && plain(items[0].name) === plain(query.trim());
  const swap = named(livro) && !named(top);
  const piles = [
    { title: swap ? "Na mesa" : "", items: top },
    { title: "No livro", items: livro },
  ];
  return (swap ? piles.reverse() : piles).filter((p) => p.items.length > 0);
}
