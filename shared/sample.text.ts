import type { Draft } from "./papers";

/**
 * O roteiro das salas dos mapas prontos: o que se lê em voz alta e o que só o mestre sabe.
 * O primeiro texto conta só o que se vê da porta: bicho escondido e armadilha ficam no segundo.
 */
export const SCRIPTS: Record<string, readonly [aloud: string, notes: string]> = {
  /* ---------- Mina do Uivo ---------- */
  Acampamento: [
    "A neve cobre tudo, menos o círculo em volta da fogueira. Uma tenda, um barril e um velho de mãos enfiadas nas mangas, que olha vocês como quem conta quantos são. Atrás dele, a montanha tem uma boca, e a boca respira: um vento morno, que vai e volta, com um som de uivo no fundo.",
    "O ancião viu o filho entrar há três dias e não teve coragem de ir atrás. Carisma CD 10: conta que o uivo começou depois que mexeram na capela.\nSobrevivência CD 12: pegadas pequenas, de goblin, entram e saem. Umas maiores, de um pé só arrastado, só entram.\nA água congelada aguenta uma pessoa de cada vez.",
  ],
  "Boca da mina": [
    "A madeira da entrada range com o vento. A neve acaba de repente e vira lama pisada. Lá dentro, uma tocha acesa, e ninguém por perto que pudesse ter acendido.",
    "O lobo dorme no corredor do sul. Furtividade em grupo CD 12 para passar; se ele uivar, o refeitório fica de sobreaviso.\nNo teto, quem olhar com atenção (Percepção CD 13) vê de onde vem o som: o vento passa por furos abertos de propósito, como numa flauta.",
  ],
  "Refeitório": [
    "Cheiro de gordura velha. Uma mesa comprida, com restos de pelo menos três jantares, e um barril que alguém usa de banco. Há ossos no chão, e eles estão separados por tamanho.",
    "Dois goblins e um kobold, discutindo de quem é a vez de levar comida ao lago. Querem viver: com metade caída, o resto se rende.\nSe negociarem: Persuasão CD 13. Eles entregam a comida do ogro em troca de não precisar mais voltar lá.\nA porta do leste está só encostada.",
  ],
  "Capela soterrada": [
    "O ar muda: aqui é frio e parado. Cristais azuis crescem das paredes em volta de um altar de pedra, sem poeira nenhuma em cima. No canto, um baú, limpo demais para este lugar.",
    "O baú é um mímico. Investigação CD 15 antes de encostar: não há marca de arrasto no chão.\nAltar, Religião CD 12: é de uma divindade do inverno, e falta a estatueta que ficava no meio. Sem ela, o uivo não para.\nA estatueta está com o ogro, no lago.",
  ],
  "Lago fundo": [
    "O túnel se abre numa caverna, e a água negra devolve a luz de vocês. Na margem, alguma coisa enorme está de costas, cantarolando baixinho para um objeto na palma da mão.",
    "O ogro acha que a estatueta é uma filha. Não a entrega por ouro, mas troca por outra boneca, ou por comida e uma promessa (Persuasão CD 14).\nO orc no corredor é quem manda nele, e ataca quem conversar demais.\nDevolvida ao altar, o vento para. Lá fora, a neve também.",
  ],

  /* ---------- Naufrágio da Andorinha ---------- */
  Praia: [
    "A maré baixou e deixou a praia cheia de coisas que não deviam estar ali: tábuas, um sapato, uma gaiola aberta. Mais ao longe, preso no recife, um navio partido ao meio. Perto da água, um homem de casaco encharcado tenta acender um cachimbo molhado.",
    "O capitão perdeu a tripulação e o juízo para mentir: se perguntarem, conta tudo, menos o que há no paiol.\nCaranguejos gigantes enterrados na areia, um perto das pedras e outro ao sul. Percepção CD 13 vê a areia respirar.\nA maré volta em duas horas. Depois disso, só se chega ao navio nadando.",
  ],
  Recife: [
    "A pedra aqui corta a bota. Cada onda sobe, espera um instante e desce, e no espelho que ela deixa dá para ver o fundo, muito mais fundo do que parecia.",
    "Atletismo CD 11 para atravessar com a onda. Quem falha leva 1d4 cortante e escorrega um quadrado.\nA harpia canta do alto da pedra, ao norte do navio. De ouvido tapado, o canto não pega.",
  ],
  "Convés da popa": [
    "O convés está inclinado, mas seco. O sino ainda bate, devagar, no ritmo das ondas. Dois marinheiros continuam no posto, de costas, balançando com o navio.",
    "Os marinheiros são zumbis, e os restos perto do mastro se levantam quando alguém chega ao leme.\nA escotilha está emperrada: Força CD 13, e faz barulho.\nTocar o sino três vezes, como no fim de turno, faz os zumbis descerem sem lutar. O capitão sabe disso, se perguntarem da rotina.",
  ],
  "Cabine do capitão": [
    "Tudo no lugar, como se o navio não tivesse afundado: a cama feita, cartas abertas na mesa, uma cadeira puxada. Só que faz frio, e a tinta das cartas ainda brilha.",
    "O espectro é o imediato, que foi trancado aqui. Ataca quem sentar na cadeira ou mexer nas cartas.\nCartas, Investigação CD 12: a rota foi desviada de propósito para o recife. A letra é do capitão.\nMostrar isso ao espectro o acalma: ele quer que alguém saiba.",
  ],
  "Rombo no casco": [
    "As costelas do navio estão à mostra, e o mar entra e sai por elas. Um mastro caído faz as vezes de ponte. Alguém andou por aqui depois do naufrágio: há redes estendidas para secar.",
    "Dois sahuagins e um merrow montaram acampamento. Estão pescando a carga, e não os marinheiros.\nAndar no mastro: Acrobacia CD 10, ou 1,5 m de queda na água.\nFalam o próprio idioma. Por um tonel do porão, deixam passar.",
  ],
  "Porão alagado": [
    "A água bate na cintura e está parada. Caixotes boiam devagar, batendo uns nos outros, e cada batida parece um passo. Uma escada sobe para a escuridão.",
    "Terreno difícil em toda a água.\nAs ânforas têm óleo: uma tocha perto de uma quebrada é 2d6 de fogo em quem estiver a 3 m.\nPercepção CD 14: uma batida não é dos caixotes. Vem de trás da porta do leste, e para quando alguém fala.",
  ],
  Alojamento: [
    "Redes de dormir penduradas, todas cheias. Ninguém se mexe. O cheiro chega antes da luz.",
    "Dois carniçais comem devagar, no fundo. Um terceiro corpo, perto da mesa, é um esqueleto que só levanta se pisarem nele.\nResistência de Constituição CD 10 pelo cheiro, uma vez, ou a pessoa fica sem reação na primeira rodada.\nNuma das redes, debaixo de um cobertor, está a chave do paiol.",
  ],
  Paiol: [
    "Está seco. Seco e arrumado, com a figura de proa encostada na parede, olhando a porta: uma andorinha de asas abertas. Na frente dela, um monte de moedas que ninguém veio buscar.",
    "O baú aberto é um mímico. O outro é de verdade: Ferramentas de ladrão CD 15, ou a chave do alojamento.\nAs moedas são o pagamento de quem encomendou o naufrágio, 240 PO num selo de cera que o grupo pode reconhecer mais tarde.\nA figura de proa quer ir para o mar. Quem a soltar na água ganha Inspiração.",
  ],
  "Mar aberto": [
    "Longe da pedra, a água muda de cor, e o fundo some. Embaixo de vocês passa uma sombra, comprida, sem pressa nenhuma.",
    "Dois tubarões de recife e um polvo gigante ao sul. Os tubarões só atacam quem sangra, ou quem bate na água.\nNadar com armadura pesada: Atletismo CD 15 por rodada.",
  ],

  /* ---------- Palácio da Rosa Dourada ---------- */
  "Jardins da Entrada": [
    "A alameda é tão limpa que dá vergonha pisar. Fontes, roseiras amarelas podadas na mesma altura, e um homem de faixa no peito que anda de um lado para o outro ensaiando um cumprimento. As portas do palácio estão abertas. Não há guarda nenhum nelas.",
    "O diplomata espera há dois dias para ser recebido, e troca qualquer coisa por um convite.\nIntuição CD 12: ele sabe que a rainha não aparece desde o último baile.\nAs roseiras têm espinho de verdade: quem se esconder nelas leva 1 de dano.",
  ],
  "Saguão de Mármore": [
    "O barulho das botas volta do teto. O mármore é um tabuleiro preto e branco, e dois guardas perfeitamente parados olham para um ponto logo acima da cabeça de vocês. Uma armadura vazia completa a fileira.",
    "Os guardas barram quem estiver armado à vista. Persuasão ou Enganação CD 13 para seguir; com o diplomata junto, CD 8.\nA armadura é animada, e acompanha com o elmo quem carrega magia. Só age se um guarda der a ordem.",
  ],
  "Salão do Trono": [
    "As velas estão acesas, e a música parou no meio. O trono está vazio, com um manto dobrado em cima. Diante dele, um nobre ajoelhado fala baixo, como se alguém estivesse sentado ali.",
    "O nobre fala com a rainha porque a ouve: a voz vem do manto. Arcanismo CD 14: ilusão com efeito duradouro, e a fonte fica ao norte, no observatório.\nOs dois cavaleiros protegem o trono, não a rainha. Atacam quem tocar no manto.\nA panóplia atrás do trono guarda uma espada voadora.",
  ],
  "Salão de Banquetes": [
    "A mesa está posta para trinta, e a comida ainda solta vapor. Um menestrel toca sozinho, sem olhar as cordas. Um único convidado come, e sorri quando vocês entram.",
    "O convidado é um doppelganger. O criado perto da parede é um espião da corte vizinha, e sabe disso.\nA comida é boa. Quem comer recupera 1d4 PV, e passa a ouvir a voz do manto.\nO menestrel só para de tocar se alguém cantar junto: Atuação CD 12. Então conta quem encomendou a música.",
  ],
  "Galeria dos Retratos": [
    "Reis e rainhas dos dois lados, cada um com a mesma rosa na mão. No último quadro, a tinta ainda está molhada. O relógio marca uma hora que não é esta.",
    "O tapete é vivo e abafa quem chegar ao meio da sala (Percepção CD 15: ele está esticado demais).\nA armadura do canto se levanta junto.\nO último retrato é de alguém do grupo. O espectro é o pintor, e só quer terminar: posar por um minuto o acalma.",
  ],
  "Jardim de Inverno": [
    "Calor, de repente, e cheiro de terra molhada. Uma fonte no meio, um caramanchão e animais de arbusto tão bem cortados que parecem ter parado agora.",
    "O leão de pedra é uma gárgula, e um dos arbustos anda.\nNo fundo da fonte, uma chave pequena. Pegar com a mão é fácil; pegar sem acordar a gárgula é Prestidigitação CD 14.\nA chave abre o cofre dos aposentos.",
  ],
  "Cofre da Coroa": [
    "Ouro dos dois lados, e ninguém olha para ele: no centro, sob uma redoma, uma coroa fina como um galho. Entre vocês e ela, uma estátua de metal com uma cavidade no peito, do tamanho de um amuleto.",
    "O guardião-escudo obedece a quem tiver o amuleto, e o amuleto está com a maga do observatório.\nUm dos baús da direita é um mímico. Na panóplia, uma espada voadora.\nSem a coroa, a voz do manto perde a força em uma hora.",
  ],
  "Câmara do Conselho": [
    "Quatro cadeiras em volta de um mapa do reino, e uma delas caída. As marcas no mapa foram mudadas há pouco: dá para ver onde a cera antiga saiu.",
    "O veterano e o guarda têm ordem de não deixar ninguém ler o mapa. O sábio, no canto, finge que dorme.\nInvestigação CD 12: as tropas saíram da fronteira e estão em volta do palácio.\nO sábio fala, se ficar sozinho com o grupo: a ordem foi assinada pela rainha, e a letra não é dela.",
  ],
  "Aposentos Reais": [
    "A lareira acesa, um vestido estendido na cama, um livro aberto com a página para baixo. Alguém saiu daqui por um minuto. A poeira no livro diz que faz meses.",
    "O assassino espera atrás do biombo de quem vier procurar. Percepção CD 16, ou ele age primeiro.\nO diabrete no espelho conta tudo ao observatório.\nNo cofre, com a chave da fonte: o diário da rainha, e 120 PO. A última linha diz onde ela está: embaixo da própria coroa, pequena demais para ser vista.",
  ],
  "Observatório Arcano": [
    "Um globo gira sozinho, e as estrelas do teto não são as de hoje. Uma mulher de costas ajusta uma lente. “Vocês demoraram”, ela diz, e a voz é a mesma do trono.",
    "A maga encolheu a rainha por ordem do conselho, e mantém a voz dela até a coroação do herdeiro. Não quer morrer por isso: com metade dos PV, oferece desfazer tudo.\nO amuleto do guardião está no pescoço dela.\nQuebrar os dois cristais apaga a voz na hora, e faz 4d6 de dano de energia em quem estiver a 3 m (Destreza CD 14, metade).",
  ],
  "Muralhas e jardins": [
    "Do lado de fora, o palácio é só parede e sombra. Cheira a folha cortada. Em algum lugar perto, uma corrente se arrasta na pedra.",
    "Dois mastins soltos de noite. Comida os distrai por três rodadas.\nEscalar até uma janela: Atletismo CD 14. De cima do muro, dá para ver luz no observatório.",
  ],
};

/** As folhas que o roteiro pede, já escritas. Nenhuma começa à vista. */
export const LEAVES: Record<"mina" | "naufragio" | "palacio", readonly Draft[]> = {
  mina: [
    { title: "Bilhete no bolso do casaco", look: "carta", text: "Pai,\n\nnão é vento. Passei a noite com o ouvido na pedra e agora sei a música de cor. Ela para quando a menina de pedra está no lugar dela.\n\nVou só devolver e volto. Não deixe ninguém entrar atrás de mim.\n\nO café está no barril.\n\n— T." },
    { title: "Inscrição no altar", look: "pedra", text: "AQUI DORME O INVERNO\n\nQUEM O CALA\nNÃO O ACORDE\n\nQUEM O ACORDA\nQUE O CALE" },
  ],
  naufragio: [
    { title: "Última página do diário de bordo", look: "pergaminho", text: "Dia 41. Vento de sudeste, mar bom.\n\nMandei virar o leme quatro pontos para bombordo. O imediato perguntou por quê. Eu disse que era pela corrente.\n\nNão há corrente ali. Há pedra.\n\nQue me perdoem. Era muito dinheiro." },
    { title: "Aviso do porto", look: "cartaz", art: "harpy", text: "QUEM PASSAR PELO RECIFE\nTAPE OS OUVIDOS\n\n50 peças de ouro por uma pena\n100 pelo silêncio\n\nTratar com a capitania" },
  ],
  palacio: [
    { title: "Convite para o baile", look: "pergaminho", text: "Sua Majestade, a Rainha da Rosa Dourada, tem a honra de convidar\n\n________________________\n\npara o baile da última lua do outono.\n\nTraje de gala. Armas ficam na entrada.\nA música não vai parar." },
    { title: "Última página do diário da rainha", look: "carta", text: "As coisas cresceram hoje de manhã. A escova, a cama, o gato.\n\nDepois entendi que não eram elas.\n\nEla fala com a minha voz e assina com o meu nome, e ninguém estranha a letra. Se alguém ler isto: não me procurem no alto. Procurem onde a coroa faz sombra." },
  ],
};
