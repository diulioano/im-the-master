/**
 * O que cada condição, ação e perícia faz, em poucas frases, do SRD 5.1. É só para ler:
 * o site mostra na hora em que a dúvida aparece, e quem aplica é a mesa.
 * `words`: outros nomes pelos quais alguém procura, inclusive os do livro em inglês.
 */
import type { Ability, ConditionId, SkillId } from "./srd";

export type Rule = { name: string; text: string; words: string };

export const CONDITION_RULES: Record<ConditionId, { text: string; words: string }> = {
  caido: { text: "Só anda rastejando, e cada metro custa dois. Levantar gasta metade do deslocamento. Ataca com desvantagem. Quem ataca a até 1,5 m tem vantagem; de mais longe, desvantagem.", words: "prone derrubado deitado levantar rastejar" },
  envenenado: { text: "Desvantagem nos ataques e nos testes de atributo.", words: "poisoned veneno" },
  amedrontado: { text: "Desvantagem nos ataques e nos testes de atributo enquanto vê o que causa o medo. Não chega mais perto dele por vontade própria.", words: "frightened medo assustado" },
  agarrado: { text: "Deslocamento 0. Acaba se quem agarra ficar incapacitado, ou se algo separar os dois.", words: "grappled preso segurado" },
  impedido: { text: "Deslocamento 0. Ataca com desvantagem e é atacado com vantagem. Desvantagem nas resistências de Destreza.", words: "restrained contido preso teia rede" },
  atordoado: { text: "Não age, não reage, não anda e mal fala. Falha nas resistências de Força e Destreza. É atacado com vantagem.", words: "stunned tonto" },
  paralisado: { text: "Não age, não reage, não anda nem fala. Falha nas resistências de Força e Destreza. É atacado com vantagem, e todo acerto a até 1,5 m é crítico.", words: "paralyzed paralisia" },
  cego: { text: "Não enxerga e falha no que depende da visão. Ataca com desvantagem e é atacado com vantagem.", words: "blinded cegueira" },
  invisivel: { text: "Ninguém vê sem magia ou sentido especial, mas barulho e pegadas entregam. Ataca com vantagem e é atacado com desvantagem.", words: "invisible invisibilidade" },
  enfeiticado: { text: "Não ataca nem prejudica quem enfeitiçou, que tem vantagem em testes sociais com a vítima.", words: "charmed encantado seduzido" },
  incapacitado: { text: "Não usa ações nem reações.", words: "incapacitated" },
  inconsciente: { text: "Caído, larga o que segura e não percebe nada. Falha nas resistências de Força e Destreza. É atacado com vantagem, e todo acerto a até 1,5 m é crítico.", words: "unconscious desmaiado dormindo sono" },
  surdo: { text: "Não ouve e falha no que depende da audição.", words: "deafened surdez" },
  petrificado: { text: "Virou pedra: não age, não anda e não percebe nada. É atacado com vantagem e falha nas resistências de Força e Destreza. Resiste a todo dano e é imune a veneno e doença.", words: "petrified pedra" },
  concentrando: { text: "Levou dano? Resistência de Constituição, CD 10 ou metade do dano, o que for maior. Falhou, a magia acaba. Outra magia de concentração, ou ficar incapacitado, também encerra.", words: "concentration concentracao magia" },
};

export const COMBAT_RULES: readonly Rule[] = [
  { name: "Disparada", text: "Gasta a ação para andar mais uma vez o seu deslocamento.", words: "dash correr" },
  { name: "Esquivar", text: "Gasta a ação. Até o começo da sua próxima vez, quem você vê ataca você com desvantagem, e você tem vantagem nas resistências de Destreza.", words: "dodge esquiva defender" },
  { name: "Desengajar", text: "Gasta a ação. Até o fim da vez, seu movimento não provoca ataques de oportunidade.", words: "disengage recuar sair fugir" },
  { name: "Ajudar", text: "Gasta a ação. Um aliado tem vantagem no próximo teste da mesma tarefa, ou no próximo ataque contra um inimigo a até 1,5 m de você.", words: "help ajuda" },
  { name: "Esconder-se", text: "Gasta a ação num teste de Furtividade. Não dá enquanto alguém vê você claramente.", words: "hide esconder" },
  { name: "Preparar uma ação", text: "Gasta a ação para combinar um gatilho e uma resposta. Quando ele acontecer, você responde com a reação, até a sua próxima vez.", words: "ready segurar esperar gatilho" },
  { name: "Procurar", text: "Gasta a ação num teste de Percepção ou de Investigação.", words: "search buscar" },
  { name: "Usar um objeto", text: "Uma coisa simples por vez, como abrir uma porta ou sacar a arma, vem junto com o resto. A segunda gasta a ação, e beber uma poção também.", words: "use object item pocao interagir beber" },
  { name: "Agarrar", text: "No lugar de um ataque, com uma mão livre: seu Atletismo contra o Atletismo ou a Acrobacia do alvo. Venceu, ele fica agarrado. Vale até um tamanho acima do seu.", words: "grapple segurar prender" },
  { name: "Empurrar", text: "No lugar de um ataque: seu Atletismo contra o Atletismo ou a Acrobacia do alvo. Venceu, ele cai ou recua 1,5 m. Vale até um tamanho acima do seu.", words: "shove derrubar" },
  { name: "Ataque de oportunidade", text: "Um inimigo que você vê vai sair do seu alcance? Use a reação para um ataque corpo a corpo antes de ele sair. Desengajar evita.", words: "opportunity attack reacao fugir" },
  { name: "Ataque com duas armas", text: "Atacou com uma arma leve numa mão? A ação bônus ataca com outra leve, na outra. Esse dano não soma o atributo.", words: "two weapon fighting dual ambidestro" },
  { name: "Tiro com inimigo perto", text: "Ataque à distância com um inimigo a até 1,5 m tem desvantagem, a não ser que ele não veja você ou esteja incapacitado.", words: "ranged close combat arco besta colado" },
  { name: "Ação bônus", text: "Uma por vez, e só quando um poder ou uma magia der.", words: "bonus action" },
  { name: "Reação", text: "Uma por rodada. Volta no começo da sua vez.", words: "reaction" },
  { name: "Cobertura", text: "Metade do corpo: +2 na CA e nas resistências de Destreza. Três quartos: +5. Coberto por inteiro, não pode ser alvo.", words: "cover abrigo parede meia" },
  { name: "Vantagem e desvantagem", text: "Dois d20: fica o maior, ou o menor. Várias não se somam, e uma de cada lado se anula.", words: "advantage disadvantage" },
  { name: "Inspiração", text: "O mestre dá a quem interpreta bem. Vale vantagem num d20 seu, de ataque, resistência ou teste. Só dá para guardar uma.", words: "inspiration estrela" },
  { name: "Acerto crítico", text: "20 no dado acerta sempre e dobra os dados do dano, não o bônus. 1 no dado erra sempre.", words: "critical hit natural" },
  { name: "Surpresa", text: "Quem foi surpreendido não anda nem age na primeira vez dele, e só ganha a reação depois dela.", words: "surprise emboscada" },
  { name: "A 0 PV", text: "No começo de cada vez sua, um d20: 10 ou mais é sucesso. Três sucessos estabilizam, três falhas matam. 20 levanta com 1 PV e 1 vale duas falhas. Dano no chão é uma falha; crítico, duas.", words: "death saving throw morte morrer caiu zero" },
  { name: "Queda", text: "1d6 de concussão a cada 3 m, até 20d6. A criatura termina caída.", words: "falling cair altura" },
  { name: "Terreno difícil", text: "Cada metro custa dois. O site não faz essa conta: quem diz onde é difícil é o mestre.", words: "difficult terrain lama neve" },
  { name: "Penumbra e escuridão", text: "Na penumbra, desvantagem em Percepção pela visão. No escuro, é como estar cego. Visão no escuro melhora os dois em um degrau.", words: "dim light darkness darkvision luz breu" },
];

/** Para que serve cada uma. "É Percepção ou Investigação?" é a pergunta mais comum de quem começa. */
export const SKILL_RULES: Record<SkillId, { text: string; words: string }> = {
  acrobacia: { text: "Ficar de pé no gelo, na corda bamba, no convés em tempestade.", words: "acrobatics equilibrio" },
  arcanismo: { text: "Lembrar de magias, itens mágicos, símbolos e outros planos.", words: "arcana magia" },
  atletismo: { text: "Escalar, saltar, nadar, agarrar e empurrar.", words: "athletics nadar pular correr" },
  atuacao: { text: "Cantar, tocar, contar uma história e prender a plateia.", words: "performance musica" },
  enganacao: { text: "Esconder a verdade, com palavras ou fingindo.", words: "deception mentir blefar disfarce" },
  furtividade: { text: "Passar sem ser visto nem ouvido.", words: "stealth esconder sorrateiro" },
  historia: { text: "Lembrar de reinos, guerras, povos e lendas.", words: "history" },
  intimidacao: { text: "Conseguir o que quer com uma ameaça.", words: "intimidation assustar" },
  intuicao: { text: "Notar a intenção de alguém. Está mentindo?", words: "insight perceber mentira" },
  investigacao: { text: "Juntar pistas e tirar uma conclusão. Para notar que a pista existe, é Percepção.", words: "investigation procurar deduzir" },
  adestrar: { text: "Acalmar, guiar e entender um animal.", words: "animal handling adestrar cavalo" },
  medicina: { text: "Estabilizar quem está morrendo e reconhecer uma doença.", words: "medicine curar socorro" },
  natureza: { text: "Lembrar de plantas, bichos, clima e terreno.", words: "nature animais" },
  percepcao: { text: "Ver, ouvir e notar o que está em volta. Para entender o que notou, é Investigação.", words: "perception escutar olhar" },
  persuasao: { text: "Convencer com tato e boa-fé.", words: "persuasion diplomacia negociar" },
  prestidigitacao: { text: "Bater carteira, esconder algo na mão, fazer um truque.", words: "sleight of hand furtar roubar" },
  religiao: { text: "Lembrar de deuses, ritos, símbolos e cultos.", words: "religion" },
  sobrevivencia: { text: "Seguir rastro, caçar, achar o caminho e prever o tempo.", words: "survival rastrear pegadas" },
};

export const ABILITY_RULES: Record<Ability, { check: string; save: string }> = {
  for: { check: "Arrombar, levantar, quebrar.", save: "Não ser empurrado, derrubado nem esmagado." },
  des: { check: "Abrir uma fechadura, se soltar das cordas.", save: "Escapar de explosão, sopro e armadilha." },
  con: { check: "Prender o fôlego, marchar sem dormir.", save: "Aguentar veneno e frio, e manter a concentração." },
  int: { check: "Decifrar, calcular, lembrar de um detalhe.", save: "Vencer ilusões e ataques à mente." },
  sab: { check: "Sentir que tem algo errado.", save: "Resistir a medo, encanto e controle." },
  car: { check: "Causar boa impressão, se misturar à multidão.", save: "Resistir a possessão e banimento." },
};
