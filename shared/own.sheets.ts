/** As fichas por extenso dos monstros de own.ts. Só descem quando o mestre abre uma. Os números saem do catálogo. */
import type { Beast, Told } from "./book";
import { parseFormula } from "./dice";
import { XP } from "./encounter";
import { OWN_MONSTERS, type OwnMonsterId } from "./own";
import { ABILITIES, ABILITY_NAME, type Ability, type Monster, type MonsterAttack } from "./srd";

type Six = [number, number, number, number, number, number];
type Sheet = {
  kind: string;
  /** De onde vem a CA. */
  wears: string;
  hp: string;
  scores: Six;
  senses: string;
  tongues: string;
  facts?: Told[];
  traits: Told[];
  /** Quantos ataques faz, e o que cada um tem além do dano. A chave é o nome do ataque. */
  many?: string;
  extra?: Record<string, string>;
  more?: Told[];
  reactions?: Told[];
  about: string;
};

const SPIRIT = "agarrado, caído, enfeitiçado, envenenado, impedido, paralisado, petrificado, exaustão";
const WEAPONS = "concussão, perfurante e cortante de armas não mágicas";

const SHEETS: Record<OwnMonsterId, Sheet> = {
  "voz-tormenta": {
    kind: "Humanoide, tamanho médio, caótico e mau", wears: "meia armadura", hp: "15d8+45", scores: [14, 14, 16, 12, 18, 18],
    senses: "Percepção passiva 17", tongues: "Comum, Primordial",
    facts: [["Perícias", "Percepção +7, Persuasão +7, Religião +4"], ["Resiste a", "elétrico, trovejante"]],
    traits: [["Olho do furacão", "Criaturas hostis a até 3 m dela têm desvantagem em ataques à distância."], ["Última nota", "Quando cai a 0 pontos de vida, o corpo se desfaz num raio. Se houver um Ídolo da tormenta a até 36 m, ele desperta no começo da próxima rodada."]],
    many: "faz três ataques, em qualquer combinação de cajado e relâmpago, com no máximo um relâmpago.",
    extra: { "Grito do céu": "Quem falha também cai. Recarrega com 5–6." },
    reactions: [["Trocar de lugar com o raio", "Ao ser acertada, ela se teleporta até 9 m para um espaço livre que possa ver. Usa uma vez por descanso curto."]],
    about: "Quem rege o Coro do Trovão. Fala baixo; o céu é que responde alto.",
  },
  "arqueiro-coro": {
    kind: "Humanoide, tamanho médio, neutro e mau", wears: "couro batido", hp: "9d8+18", scores: [11, 18, 14, 10, 13, 10],
    senses: "Percepção passiva 15", tongues: "Comum", facts: [["Perícias", "Furtividade +6, Percepção +5"]],
    traits: [["Corda do trovão", "Uma vez por turno, quando acerta com o arco, causa mais 7 (2d6) de dano elétrico."]],
    many: "faz dois ataques com a espada ou dois com o arco.",
    about: "Atira no intervalo entre o clarão e o estrondo, quando ninguém está ouvindo.",
  },
  "duelista-cais": {
    kind: "Humanoide, tamanho médio, qualquer tendência", wears: "couro, destreza e pose", hp: "11d8+11", scores: [12, 18, 12, 12, 10, 16],
    senses: "Percepção passiva 10", tongues: "Comum e mais um", facts: [["Perícias", "Acrobacia +8, Atletismo +5, Persuasão +5"]],
    traits: [["Pé leve", "Depois de atacar uma criatura corpo a corpo, não provoca ataque de oportunidade dela até o fim do turno."], ["Sem peso", "Sem armadura média ou pesada e sem escudo, soma o Carisma na CA. Já está na conta."]],
    many: "faz três ataques: dois com a rapieira e um com a adaga.",
    about: "Luta por dinheiro, por aposta ou por tédio. Costuma parar quando deixa de ser divertido.",
  },
  "gatuno-veterano": {
    kind: "Humanoide, tamanho médio, qualquer tendência", wears: "couro batido", hp: "12d8+24", scores: [11, 18, 14, 13, 12, 14],
    senses: "Percepção passiva 14", tongues: "Comum e gíria de ladrão", facts: [["Perícias", "Acrobacia +7, Furtividade +10, Percepção +4, Prestidigitação +7"]],
    traits: [["Ação esperta", "Como ação bônus, pode disparar, desengajar ou se esconder."], ["Golpe baixo", "Uma vez por turno, causa mais 10 (3d6) de dano em quem acertar com vantagem ou que tenha um aliado dele a até 1,5 m."], ["Evasão", "Em resistência de Destreza para metade do dano, não sofre nada se passar e metade se falhar."]],
    many: "faz três ataques, com a espada ou com a besta.",
    reactions: [["Esquiva no susto", "Reduz à metade o dano de um ataque que o acertou, se puder ver quem atacou."]],
    about: "Vivo depois dos quarenta nesse ofício: é toda a recomendação de que precisa.",
  },
  "lamina-fenda": {
    kind: "Humanoide (elfo), tamanho médio, neutro e mau", wears: "armadura de escamas de aranha e escudo curto", hp: "11d8+22", scores: [13, 18, 14, 11, 14, 12],
    senses: "visão no escuro 36 m, Percepção passiva 15", tongues: "Comum, Élfico, Subcomum", facts: [["Perícias", "Furtividade +10, Percepção +5"]],
    traits: [["Sangue élfico", "Tem vantagem para não ser enfeitiçada, e magia não a faz dormir."], ["Sensível ao sol", "Na luz do sol, tem desvantagem nos ataques e em Percepção que dependa da visão."]],
    many: "faz três ataques com a espada, ou dois com a besta.",
    extra: { "Espada curta gêmea": "O alvo sofre mais 7 (2d6) de dano de veneno." },
    reactions: [["Aparar", "Soma 3 na CA contra um ataque corpo a corpo que a acertaria."]],
    about: "Mercenária das cidades de baixo. Aceita pagamento em mapa de caverna.",
  },
  "cantor-fundo": {
    kind: "Humanoide, tamanho médio, neutro e mau", wears: "escamas sob a pele", hp: "11d8+33", scores: [12, 10, 16, 10, 16, 14],
    senses: "visão no escuro 18 m, Percepção passiva 16", tongues: "Comum, Primordial", facts: [["Perícias", "Intuição +6, Percepção +6, Religião +3"], ["Resiste a", "frio, psíquico"]],
    traits: [["Anfíbio", "Respira no ar e na água."], ["Ouvido da maré", "Sabe o que toca a água do mar a até 90 m dele, mas não quem é."]],
    extra: { "Maré chamada": "Quem falha também é empurrado 6 m para longe. Recarrega com 5–6." },
    about: "Passou uma noite inteira no fundo e voltou cantando. Ninguém perguntou para quem.",
  },
  "kobold-escama": {
    kind: "Humanoide (kobold), tamanho pequeno, leal e neutro", wears: "escamas de dragão costuradas e escudo", hp: "5d6+15", scores: [12, 15, 16, 8, 13, 10],
    senses: "visão no escuro 18 m, Percepção passiva 11", tongues: "Comum, Dracônico",
    traits: [["Tática de matilha", "Tem vantagem no ataque se um aliado de pé estiver a até 1,5 m do alvo."], ["Coragem emprestada", "Não pode ser amedrontado enquanto outro kobold estiver a até 9 m."]],
    many: "faz dois ataques com a lança.",
    about: "Herdou um escudo do tamanho dele e, com ele, a obrigação de ir na frente.",
  },
  "cacique-charco": {
    kind: "Humanoide (povo lagarto), tamanho médio, neutro", wears: "casco de crocodilo e escudo", hp: "10d8+40", scores: [17, 12, 18, 11, 14, 13],
    senses: "visão no escuro 9 m, Percepção passiva 14", tongues: "Comum, Dracônico", facts: [["Perícias", "Furtividade +5, Percepção +4, Sobrevivência +6"]],
    traits: [["Fôlego longo", "Prende a respiração por 15 minutos."], ["Palavra de ninho", "Não quebra acordo fechado sobre comida ou filhotes, nem com inimigo."]],
    many: "faz dois ataques: um com o tridente e um com a mordida, ou dois com o tridente.",
    more: [["Chamado do charco (1/descanso curto)", "Cada aliado a até 18 m que o ouça tem vantagem no próximo ataque que fizer até o começo do próximo turno dele."]],
    about: "Chefia porque o bando come. No dia em que não comer, chefia outro.",
  },
  "lagarto-laminas": {
    kind: "Humanoide (povo lagarto), tamanho médio, neutro e mau", wears: "armadura natural", hp: "7d8+14", scores: [16, 14, 15, 7, 12, 8],
    senses: "visão no escuro 9 m, Percepção passiva 13", tongues: "Dracônico", facts: [["Perícias", "Furtividade +6, Percepção +3"]],
    traits: [["Fôlego longo", "Prende a respiração por 15 minutos."], ["Cheiro de sangue", "Causa mais 3 (1d6) de dano em quem já estiver abaixo do máximo de pontos de vida."]],
    many: "faz dois ataques: um com as garras e um com a mordida.",
    about: "Lascas de obsidiana amarradas nos dedos com tendão. Ele mesmo afia, à noite, perto de quem está tentando dormir.",
  },
  gaivotano: {
    kind: "Humanoide (povo ave), tamanho médio, neutro e bom", wears: "destreza", hp: "3d8", scores: [10, 14, 10, 11, 12, 11],
    senses: "Percepção passiva 15", tongues: "Auran, Comum", facts: [["Perícias", "Percepção +5"]],
    traits: [["Mergulho", "Se voar pelo menos 9 m em linha reta até o alvo e acertar no mesmo turno, causa mais 3 (1d6) de dano."]],
    about: "Mora no alto da falésia e sabe o que todo navio leva. Conta em troca de peixe.",
  },
  "cavaleiro-afogado": {
    kind: "Morto-vivo, tamanho médio, leal e mau", wears: "placas", hp: "13d8+39", scores: [18, 11, 16, 10, 12, 14],
    senses: "visão no escuro 18 m, Percepção passiva 11", tongues: "os que sabia em vida", facts: [["Imune a", "veneno"], ["Resiste a", "frio, necrótico"], ["Não fica", "amedrontado, envenenado, exaustão"]],
    traits: [["A maré devolve", "Uma vez por dia, se cair a 0 pontos de vida com os pés na água, levanta com 20 no começo do próximo turno."], ["Passo encharcado", "O chão a até 3 m dele é terreno difícil para os inimigos."]],
    many: "faz dois ataques com o montante.",
    extra: { "Montante encharcado": "O alvo sofre mais 4 (1d8) de dano necrótico.", "Onda negra": "Recarrega com 6." },
    about: "Jurou guardar o porto até o último navio sair. O último navio afundou com ele.",
  },
  lamentosa: {
    kind: "Morto-vivo, tamanho médio, neutro e mau", wears: "destreza", hp: "12d8", scores: [6, 16, 10, 16, 12, 16],
    senses: "visão no escuro 18 m, Percepção passiva 11", tongues: "os que sabia em vida", facts: [["Imune a", "frio, necrótico, veneno"], ["Resiste a", `ácido, elétrico, fogo, trovejante; ${WEAPONS}`], ["Não fica", SPIRIT]],
    traits: [["Incorpórea", "Atravessa criaturas e objetos como se fossem terreno difícil. Sofre 5 (1d10) de dano de força se terminar o turno dentro de um objeto."], ["Presa ao que não disse", "Se alguém disser em voz alta o segredo que a matou, ela perde as resistências até o fim da luta."]],
    extra: { "Coro de segredos": "Quem falha também fica incapacitado até o fim do próximo turno. Recarrega com 5–6." },
    about: "Morreu sem contar o que sabia. Agora conta tudo, ao mesmo tempo, sem parar.",
  },
  "caveira-faisca": {
    kind: "Morto-vivo, tamanho miúdo, neutro e mau", wears: "destreza", hp: "8d4+8", scores: [1, 18, 12, 9, 10, 11],
    senses: "visão no escuro 18 m, Percepção passiva 12", tongues: "Comum", facts: [["Perícias", "Percepção +2"], ["Imune a", "elétrico, veneno"], ["Não fica", "agarrado, caído, envenenado, exaustão, paralisado"]],
    traits: [["Luz própria", "Dá luz plena a até 3 m e penumbra por mais 3 m."], ["Estalo final", "Ao cair a 0 pontos de vida, causa 3 (1d6) de dano elétrico em cada criatura a até 1,5 m."]],
    about: "O que sobra de quem levou o raio de frente. Ri quando chove.",
  },
  "caramujo-malho": {
    kind: "Besta, tamanho grande, sem tendência", wears: "concha", hp: "8d10+16", scores: [16, 5, 15, 2, 10, 3],
    senses: "percepção às cegas 9 m, Percepção passiva 10", tongues: "nenhum", facts: [["Resiste a", "ácido"]],
    traits: [["Antenas que caem", "Tem três antenas-malho. A cada 20 pontos de vida perdidos, uma delas cai e ele faz um ataque a menos."], ["Gosma firme", "Anda por parede e teto sem teste."]],
    many: "ataca uma vez com cada antena que ainda tiver.",
    more: [["Recolher", "Entra na concha. Até sair, com uma ação bônus, a CA sobe para 20, o deslocamento vai a 0 e ele não ataca."]],
    about: "Bate nas pedras para achar o oco. Armadura, para ele, também soa oca.",
  },
  "caranguejo-rochedo": {
    kind: "Besta, tamanho enorme, sem tendência", wears: "carapaça", hp: "12d12+60", scores: [22, 10, 20, 1, 9, 3],
    senses: "percepção às cegas 9 m, Percepção passiva 9", tongues: "nenhum", facts: [["Perícias", "Furtividade +3"]],
    traits: [["Anfíbio", "Respira no ar e na água."], ["Parece pedra", "Parado, não se distingue de um rochedo coberto de craca."]],
    many: "faz dois ataques de pinça.",
    extra: { Pinça: "O alvo fica agarrado (CD 17 para escapar). Cada pinça segura uma criatura." },
    about: "Os pescadores amarraram o barco nele por onze anos.",
  },
  "mastim-gelo": {
    kind: "Monstruosidade, tamanho médio, neutro e mau", wears: "armadura natural", hp: "5d8+10", scores: [14, 14, 14, 5, 12, 7],
    senses: "visão no escuro 18 m, Percepção passiva 13", tongues: "entende Comum, não fala", facts: [["Perícias", "Furtividade +4, Percepção +3"], ["Imune a", "frio"]],
    traits: [["Faro e ouvido", "Tem vantagem em Percepção que dependa de cheiro ou som."], ["Passo de geada", "Gelo e neve não são terreno difícil para ele."]],
    extra: { Mordida: "Metade do dano é de frio.", "Bafo gelado": "Recarrega com 5–6." },
    about: "Cão de guarda de quem não quer visita no inverno. O pelo estala quando ele corre.",
  },
  "mae-serpente": {
    kind: "Monstruosidade, tamanho grande, neutro e mau", wears: "armadura natural", hp: "14d10+42", scores: [18, 16, 17, 16, 14, 18],
    senses: "visão no escuro 18 m, Percepção passiva 15", tongues: "Comum, Dracônico", facts: [["Perícias", "Furtividade +6, Percepção +5"], ["Imune a", "veneno"], ["Não fica", "envenenado"]],
    traits: [["Resistência à magia", "Tem vantagem nas resistências contra magias e efeitos mágicos."], ["Ama do ninho", "Cobras a até 18 m obedecem a ela sem teste."]],
    many: "faz dois ataques: um com a mordida e um com a cauda.",
    extra: { Mordida: "O alvo faz resistência de Constituição CD 14: sofre 14 (4d6) de dano de veneno se falhar, metade se passar.", Cauda: "O alvo fica agarrado (CD 15 para escapar) e impedido." },
    about: "Cria víboras como quem cria galinhas, e dá nome a cada uma.",
  },
  "troll-lodo": {
    kind: "Gigante, tamanho grande, caótico e mau", wears: "armadura natural", hp: "12d10+60", scores: [18, 13, 20, 6, 10, 6],
    senses: "visão no escuro 18 m, Percepção passiva 13", tongues: "Gigante", facts: [["Perícias", "Percepção +3"], ["Resiste a", "necrótico"]],
    traits: [["Fedor de brejo", "Quem começa o turno a até 1,5 m dele sofre 4 (1d8) de dano necrótico."], ["Carne que não fecha", "Diferente dos outros trolls, não se regenera. Curar ele dói: cura mágica causa dano radiante em vez de devolver vida."]],
    many: "faz três ataques: um com a mordida e dois com as garras.",
    extra: { Mordida: "Metade do dano é necrótico." },
    about: "Afundou no pântano e o pântano não aceitou.",
  },
  "rastejante-vazio": {
    kind: "Aberração, tamanho médio, caótico e mau", wears: "destreza e o que ele não mostra", hp: "14d8+14", scores: [8, 18, 12, 10, 12, 6],
    senses: "visão no escuro 18 m, Percepção passiva 14", tongues: "fala Subterrâneo ao contrário", facts: [["Perícias", "Furtividade +10, Percepção +4"], ["Resiste a", "frio, psíquico"]],
    traits: [["Chegada errada", "No primeiro turno da luta, se ninguém o percebeu, faz seis ataques em vez de quatro."], ["Dobra de sombra", "Em penumbra ou escuridão, pode se esconder como ação bônus."]],
    many: "faz quatro ataques de garra.",
    extra: { Garra: "Metade do dano é psíquico." },
    about: "Tem o número certo de braços. É a ordem deles que incomoda.",
  },
  "couraca-vendaval": {
    kind: "Elemental, tamanho médio, neutro", wears: "placas vazias", hp: "15d8+45", scores: [18, 18, 16, 10, 10, 10],
    senses: "visão no escuro 18 m, Percepção passiva 10", tongues: "Auran, Comum", facts: [["Resiste a", `elétrico, trovejante; ${WEAPONS}`], ["Imune a", "veneno"], ["Não fica", "caído, envenenado, paralisado, petrificado"]],
    traits: [["Armas mágicas", "Os ataques dele contam como mágicos."], ["Vento preso", "Quando cai a 0 pontos de vida, a armadura se abre e empurra 3 m cada criatura ao lado que falhar em Força CD 13."]],
    many: "faz três ataques com o mangual.",
    extra: { "Mangual de vento": "Metade do dano é trovejante.", Descarga: "Recarrega com 6." },
    about: "Uma tempestade pequena que alguém vestiu de ferro para poder mandar nela.",
  },
  "laco-dagua": {
    kind: "Elemental, tamanho grande, neutro", wears: "destreza", hp: "8d10+8", scores: [17, 16, 13, 10, 10, 10],
    senses: "percepção às cegas 9 m, Percepção passiva 10", tongues: "entende Aquan, não fala", facts: [["Resiste a", `fogo; ${WEAPONS}`], ["Imune a", "veneno"], ["Não fica", SPIRIT]],
    traits: [["Feito de água", "Enquanto está dentro d'água, é invisível. Fora dela, morre em 1 minuto."], ["Água limpa, água suja", "Magia que purifica água causa 14 (4d6) de dano radiante nele."]],
    extra: { Aperto: "O alvo fica agarrado (CD 13 para escapar) e é puxado 1,5 m para a água. Debaixo dela, não respira." },
    about: "Guarda poças fundas, fontes e qualquer um que se debruce nelas.",
  },
  "idolo-tormenta": {
    kind: "Constructo, tamanho enorme, sem tendência", wears: "pedra", hp: "16d12+80", scores: [24, 9, 20, 5, 11, 8],
    senses: "visão no escuro 36 m, Percepção passiva 10", tongues: "entende quem o esculpiu, não fala", facts: [["Imune a", "elétrico, psíquico, veneno; " + WEAPONS + " que não sejam de adamante"], ["Não fica", "amedrontado, enfeitiçado, envenenado, exaustão, paralisado, petrificado"]],
    traits: [["Bebe relâmpago", "Dano elétrico não o fere: devolve a ele a mesma quantidade em pontos de vida."], ["Para-raios", "Cada para-raios derrubado a até 36 m baixa a CA dele em 2. Sem nenhum de pé, o raio dos olhos não recarrega mais."], ["Forma imutável", "É imune a qualquer efeito que mude a forma dele."]],
    many: "faz dois ataques de punho.",
    extra: { "Raio dos olhos": "Recarrega com 5–6." },
    about: "Os antigos o ergueram para pedir chuva. Nunca combinaram como se pedia para parar.",
  },
};

/** Média arredondada para baixo, como o livro escreve. */
export const averageOf = (formula: string): number => Math.floor((parseFormula(formula) ?? []).reduce((n, t) => n + t.sign * ("count" in t ? (t.count * (t.sides + 1)) / 2 : t.flat), 0));

const number = new Intl.NumberFormat("pt-BR");
const meters = (n: number): string => `${String(n).replace(".", ",")} m`;
const SHAPE = { circulo: "num círculo de", quadrado: "num quadrado de", cone: "num cone de", linha: "numa linha de" } as const;

function strikeOf(k: MonsterAttack, extra?: string): Told {
  const more = extra ? ` ${extra}` : "";
  const [kind = ""] = k.type.split(/, metade| \(/);
  const hurt = `${averageOf(k.dmg)} (${k.dmg.replace(/([+-])/, " $1 ")}) de dano ${kind.startsWith("concussão") || kind === "veneno" || kind === "frio" ? "de " : ""}${kind}`;
  if (k.area && k.save) return [k.name, `Cada criatura ${SHAPE[k.area.shape]} ${meters(k.area.size)} faz resistência de ${ABILITY_NAME[k.save.ability as Ability]} CD ${k.save.dc}. Sofre ${hurt} se falhar, metade se passar.${more}`];
  const spell = k.strike === "magia";
  const how = k.range ? `à distância com ${spell ? "magia" : "arma"}: +${k.hit} para acertar, alcance ${k.range[0] === k.range[1] ? meters(k.range[0]) : `${k.range[0]}/${meters(k.range[1])}`}` : `corpo a corpo com ${spell ? "magia" : "arma"}: +${k.hit} para acertar, alcance ${meters(k.reach ?? 1.5)}`;
  return [k.name, `Ataque ${how}, um alvo. Acerto: ${hurt}.${more}`];
}

const sheets = (Object.keys(SHEETS) as OwnMonsterId[]).map((id): Beast => {
  const m: Monster = OWN_MONSTERS[id];
  const s = SHEETS[id];
  const xp = XP[m.cr] ?? 0;
  const firm = ABILITIES.flatMap((a, i) => (m.saves![i]! > Math.floor((s.scores[i]! - 10) / 2) ? [`${ABILITY_NAME[a]} +${m.saves![i]!}`] : []));
  return {
    en: m.en,
    kind: s.kind,
    ac: `${m.ac} (${s.wears})`,
    hp: `${m.hp} (${s.hp})`,
    speed: m.speed,
    scores: s.scores,
    facts: [...(firm.length ? [["Resistências", firm.join(", ")] as const] : []), ...(s.facts ?? []), ["Sentidos", s.senses], ["Idiomas", s.tongues], ["Desafio", `${m.cr} (${number.format(xp)} XP)`]],
    xp,
    traits: s.traits,
    actions: [...(s.many ? [["Ataque múltiplo", `${m.name} ${s.many}`] as const] : []), ...m.attacks.map((k) => strikeOf(k, s.extra?.[k.name])), ...(s.more ?? [])],
    ...(s.reactions ? { reactions: s.reactions } : {}),
    about: s.about,
  };
});
export default sheets;
