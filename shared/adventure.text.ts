import type { Draft } from "./papers";

type Scripts = Record<string, readonly [aloud: string, notes: string]>;

/* ---------- 1. Vila de Pedramarga ---------- */
const VILLAGE: Scripts = {
  "Praça e Cais": [
    "Martelo, gaivota, chuva fina. Metade da vila é parede nova e a outra metade é marca d'água na altura do ombro. No meio da praça há uma torre de sino, e todo mundo que passa por ela olha para cima e depois para o mar. O sino está lá. O badalo, não.",
    "O prefeito Anselmo contrata o grupo: 200 po por cabeça para trazer o badalo. Sem ele o sino não toca, e sem o sino o mar sobe um palmo por noite.\nNina viu \"gente de capuz azul com um trenó\" sair pela estrada do norte. Ganha a confiança dela quem perguntar da pipa.\nA capitã Lourdes leva o grupo de barco até a torre, se alguém vencer a teimosia dela (Persuasão CD 14) ou pagar 20 po.\nO relógio \"A tormenta acorda\" anda 1 a cada descanso longo.",
  ],
  "Salão da Pesca": [
    "Cheira a sal e a tinta fresca. Uma mesa comprida, redes penduradas para secar e uma pessoa de cabelo preso que pesa um peixe, anota, e pesa o mesmo peixe outra vez.",
    "Iraê cuida das contas do porto e achou o erro: três barcos pagam taxa e nunca chegam. Atracam nas grutas da falésia, na maré baixa.\nInvestigação CD 13 no livro: as entregas são de cobre e corda, sempre pagas pela Estalagem do Galo Molhado.\nO baú tem a caixa da vila. Quem mexer nele perde a boa vontade de todo mundo.",
  ],
  "Capela Branca": [
    "Mármore limpo e velas acesas em pleno dia. Um halfling de túnica amarela canta baixinho enquanto varre, e uma draconata acende uma vela para cada nome escrito na parede. São muitos nomes.",
    "Irmão Tico cura de graça uma vez por dia (2d8+3) e vende três poções de cura a 50 po.\nSharrak sabe a história do sino: foi fundido com o metal de um ídolo derrubado. O badalo é o coração dele. Quem o devolver à pedra acorda o resto.\nReligião CD 15: a canção que o halfling varre cantando é a mesma do sino, e serve para acalmar o ídolo na luta final.",
  ],
  "Loja de Curiosidades": [
    "Uma sineta, e o cheiro de couro velho. Globos, espelhos, caixas sem tampa. Atrás do balcão, um tiefling de barba cinza levanta uma lente e observa primeiro as botas de vocês, depois o rosto.",
    "Seu Malaquias compra e vende qualquer coisa a preço quase justo. Não sabe que o depósito dele foi arrombado: o gatuno está atrás da prateleira, à procura do mapa da torre. Percepção passiva 16 ouve a respiração.\nO baú perto do balcão é o mímico. Malaquias o comprou \"de uma moça muito apressada\".\nO mapa da torre (20 po, ou de graça se pegarem o gatuno) mostra a entrada pela biblioteca.",
  ],
  "Acampamento dos Colonos": [
    "Lonas amarradas em carroças, uma horta do tamanho de um lençol, um caldeirão que não para. São os que perderam a casa na enchente e os que vieram ajudar a levantar outra. Abrem espaço na roda antes de perguntar o nome.",
    "Comer aqui vale um descanso curto com vantagem nos dados de vida.\nUrga, no cais, paga uma rodada a quem carregar pedra: Atletismo CD 12, três sucessos, e a paliçada fica pronta antes do ataque (veja Estrada e Paliçada).\nChico Tarrafa não voltou da pesca há três dias. A família está aqui.",
  ],
  "Baía e Ilha Quebrada": [
    "A água bate cinza no cais. Mais ao largo, uma ilhota com pedaços de estátua: uma mão, um ombro, meio rosto de pedra virado para a vila. A espuma em volta dele não acompanha a onda.",
    "Os pedaços são do ídolo. Arcanismo CD 14: estão mornos, e mais perto uns dos outros do que ontem.\nO caranguejo dorme sob o cais do leste e parece rocha até alguém pisar. Foge com menos de 40 PV.\nO laço d'água só ataca quem entra na água ou rema até a ilha.\nO tridente fincado na areia é mágico (+1) para quem o tirar sem raiva: Carisma CD 13.",
  ],
  "Estrada e Paliçada": [
    "Troncos apontados para o céu, um barranco de terra socada e, no canto nordeste, um buraco por onde passa uma carroça. Uma anã de capacete amarelo olha o buraco, olha a planta, e dobra a planta com muita calma.",
    "Dorna precisa de mais um dia. Se o grupo não ajudar, na primeira noite os dois homens-gaivota guiam um bando de quatro cultistas pelo buraco (use os do mapa 5). Com a obra pronta, eles desistem.\nSobrevivência CD 12: sulcos de trenó, fundos na ida e rasos na volta, rumo à encruzilhada.\nBelmiro cede dois soldados a quem devolver o respeito dele: basta pedir o plano em vez de dar ordens.",
  ],
};

/* ---------- 2. Estalagem do Galo Molhado ---------- */
const CROSSING: Scripts = {
  Encruzilhada: [
    "Duas estradas se cruzam na lama. A placa aponta para quatro lados e três deles foram riscados. Logo adiante, uma casa grande de janelas acesas, com um galo de ferro no telhado que gira devagar. Não há vento nenhum.",
    "O galo gira por causa do altar no porão: aponta para onde está o badalo. Natureza CD 13 percebe que ele não segue o vento.\nJuvenal, o carteiro, espera a chuva passar e avisa: à noite, a estalagem troveja por baixo.\nO trenó largado na beira da estrada tem marcas de cobre e um guizo cortado.\nDaqui, o norte leva à torre e o leste ao charco, um dia de viagem cada.",
  ],
  "Salão Comum": [
    "Calor, fumaça e uma viola desafinada de propósito. A dona serve sem perguntar. Numa mesa, um draconato de chapéu de capitão ri alto sozinho. Perto da porta, uma mulher de tapa-olho não tira o outro olho de vocês.",
    "Marta Galo é honesta e tem medo: alguém aluga a adega há um mês e paga demais.\nO duelista, em cima do banco perto da lareira, é do Coro e puxa briga se ouvir a palavra \"badalo\". Com metade dos PV ele se rende e fala da chave.\nVrakk vende a rota das grutas por 50 po ou por uma boa mentira (Enganação CD 15).\nOdila persegue o Coro e luta ao lado do grupo uma vez.\nRosalva conhece o segundo verso da canção do sino.",
  ],
  "Cozinha do Galo": [
    "Panelas penduradas por tamanho, farinha no ar e uma gnoma de touca que aponta a colher para vocês como quem aponta uma besta. \"Pé. Limpa. O pé.\"",
    "Dona Pitanga desce comida à adega três vezes por dia, para \"cinco bocas que nunca devolvem os pratos\". Aceita esconder alguém no carrinho: vantagem em Furtividade para entrar na adega.\nUma torta dela cura 1d6 e vale como presente para os mastins.",
  ],
  "Quartos de Aluguel": [
    "Um corredor de beliches com cobertas dobradas em quatro. No fundo, uma porta fechada e, na altura do tornozelo, um fio esticado com guizos do tamanho de ervilhas.",
    "A hóspede do quarto do fundo vigia a estalagem para o prefeito, e não confia em ninguém. Percepção CD 14 vê o fio; quem tropeça a encontra de adaga na mão.\nEla já sabe que há um altar lá embaixo e quantos são. Troca isso pela carta na escrivaninha (folha \"Ordem do Coro\").\nLúmen, a criada, tem a cópia da chave da adega e a entrega a quem a tratar pelo nome.",
  ],
  "Estábulo do Galo": [
    "Palha até o joelho e um frio que não combina com o resto da casa. O cocho está coberto por uma casca de gelo. Um gnomo velho abraça uma ovelha e faz sinal de silêncio.",
    "Os dois mastins de gelo puxam o trenó do Coro e estão sob a palha. Atacam quem encostar no trenó; Adestrar Animais CD 15, com comida, os deixa quietos.\nFirmino viu o trenó chegar: \"veio pesado do leste, do charco, e cantava\".\nSob o assento do trenó há 60 po e um mapa do vau.",
  ],
  "Ferraria da Joana": [
    "A forja está no máximo e a ferreira trabalha de costas para a porta. Sobre a bancada, uma fileira de hastes de cobre, todas iguais, todas com a ponta derretida.",
    "Joana faz para-raios \"para um farol\". Cobraram pressa e pagaram adiantado. Já desconfia, e fala se alguém perguntar o que derrete cobre assim.\nDá a cada personagem um amuleto de borracha de seringa: resistência a elétrico contra um único ataque.\nConserta qualquer armadura por 10 po.",
  ],
  Adega: [
    "A escada desce para o cheiro de vinho e de chuva. Chuva, aqui embaixo. Os tonéis foram empurrados contra a parede, e por baixo da porta do fundo passa uma luz azul que pisca sem ritmo.",
    "O arqueiro do Coro vigia de trás dos tonéis e bate duas vezes na parede antes de atirar: o altar fica avisado.\nA porta do fundo está trancada (Ferramentas de Ladrão CD 15 ou a chave da Lúmen).\nUm tonel é falso e guarda quatro poções de cura.",
  ],
  "Altar Escondido": [
    "Um salão redondo que ninguém contou que existia. Uma estátua de barba e coroa ergue um raio de pedra. Aos pés dela o chão estala e solta faísca. Há uma caixa coberta de runas, aberta e vazia, do tamanho exato de um badalo.",
    "A lâmina da Fenda comanda a entrega e foge para as grutas com menos de 30 PV. Os outros lutam até o fim.\nChão eletrizado: 2d6 elétrico ao entrar ou começar o turno (Destreza CD 13, metade). Apagar o para-raios (ação, Arcanismo CD 13) desliga tudo.\nO badalo já partiu. A caixa dá a pista: as runas são da Torre do Vidro Partido, e o barro nela é do charco.",
  ],
  "Pátio da Estalagem": [
    "Um poço, toras empilhadas, roupa esquecida no varal. Um portão lateral bate, bate, e para no meio.",
    "Dois bandidos esperam na horta do sul para roubar quem sair bêbado. Correm se um cair.\nO poço desce até um cano que dá na adega: Atletismo CD 14, e chega-se atrás do arqueiro.",
  ],
};

/* ---------- 3. Torre do Vidro Partido ---------- */
const TOWER: Scripts = {
  Promontório: [
    "A terra acaba e a torre continua, rachada ao meio como um copo. Andaimes sobem por um lado. O mar bate lá embaixo e a espuma chega aqui em cima. Ao lado de uma fogueira teimosa, uma gnoma de cabelo rosa segura dois livros e nenhuma esperança.",
    "Pipa era aprendiz de Oriel, o mago que fez a caixa de runas. Ele subiu para apagar o farol há quatro dias. Ela sabe a senha dos livros: \"com licença\".\nO homem-gaivota só observa. Avisa o Coro, a menos que receba algo brilhante.\nEscalar a falésia por fora: Atletismo CD 16, queda de 9 m.\nA lente do farol, acesa, mostra o caminho até as grutas.",
  ],
  "Salão Desabado": [
    "O andar de cima está no de baixo. Passarelas de madeira atravessam um monte de pedra, e a chuva cai dentro de casa. Uma estátua de asas curtas ficou de pé no meio do entulho, limpa demais para quem tomou tanta poeira.",
    "A estátua é uma gárgula, e espera que passem por ela.\nO caramujo-malho rói cal sob a passarela. É lento: dá para contornar com Furtividade CD 12. Luz forte o faz recolher os tentáculos por uma rodada.\nPassarela: quem correr sobre ela faz Destreza CD 12 ou cai 1,5 m no entulho.",
  ],
  "Biblioteca Rachada": [
    "As estantes se inclinam umas para as outras, como quem cochicha. Não há pó. Um livro vira a página sozinho, devagar, e fica esperando.",
    "Um rastejante do vazio se agarra ao teto, entre duas dimensões. Ataca quem ler em voz alta ou ficar sozinho. Recua para o Éter com metade dos PV.\nDizer \"com licença\" acalma as estantes: vantagem em Investigação.\nInvestigação CD 14 acha as \"Notas do mago Oriel\" (folha) e um pergaminho de Voo.",
  ],
  "Quarto Selado": [
    "A porta cede com um suspiro. O quarto está inteiro: cama feita, tapete, um espelho coberto. Alguém chora aqui. Alguém chora em vários lugares ao mesmo tempo.",
    "A lamentosa foi a companheira de Oriel e repete as últimas palavras de quem ela ouviu morrer. Não ataca se alguém responder à pergunta dela: \"ele apagou a luz?\".\nA verdade (não) a enfurece; prometer apagar o farol lhe dá paz e rende a pérola da cama, 500 po.\nNo baú: capa de resistência elétrica, sintonização.",
  ],
  "Farol a Céu Aberto": [
    "Não sobrou teto. No centro, uma lente maior que uma pessoa, rachada. Dois mastros de cobre zumbem dos lados, e cada relâmpago no horizonte parece escolher este lugar.",
    "A couraça e duas caveiras de faísca protegem a lente e só notam quem chega perto dos mastros.\nTodo fim de rodada, com um mastro ligado, um raio cai num ponto ao acaso: 3d10, Destreza CD 14. A alavanca desliga os dois.\nAcender a lente (ação, Arcanismo CD 14) aponta a luz para a falésia e revela a entrada das grutas. Tire 1 do relógio se destruírem os mastros.",
  ],
  "Celas Tortas": [
    "Três celas tão inclinadas que tudo o que havia nelas escorregou para o mesmo canto. Numa, ossos. Na outra, um elfo de óculos tortos que levanta um dedo e diz: \"Já vou atender.\"",
    "Oriel foi trancado pelo Coro depois de terminar a caixa. Está arrependido e faminto.\nConta que o ídolo precisa do badalo e de três cantores; calar dois deles atrasa o ritual.\nO espectro na cela ao lado é o carcereiro antigo. Só aparece se abrirem a porta à força; com chave ou gazua (CD 15) ele deixa passar.",
  ],
};

/* ---------- 4. Charco dos Afogados ---------- */
const MARSH: Scripts = {
  "Trilha dos Trenós": [
    "A estrada vira trilha e a trilha vira dois sulcos cheios de água. Névoa na altura da cintura. Num pedaço de chão firme, um drow de capuz assa um sapo e não parece surpreso. \"Mais gente atrás do trenó. Sentem. Falem baixo.\"",
    "Ilvaris deixou o povo dele quando a Fenda se aliou ao Coro. Guia o grupo se prometerem poupar os lagartos, que foram enganados.\nEle sabe: o cacique recebeu moedas e a promessa de que a água nunca mais baixaria.\nFora dos sulcos o pântano é terreno difícil, e a cada hora: Constituição CD 11 ou um nível de exaustão.",
  ],
  "Vau das Bolhas": [
    "A água ferve sem calor. Cada bolha solta um bafo verde que fica parado no ar. Do outro lado, uma lanterna apagada balança num galho, e os sulcos do trenó passam bem pelo meio.",
    "Gás de pântano: Constituição CD 13 ao começar o turno nele, ou envenenado até o fim do turno seguinte. Fogo explode um trecho de 3 m: 3d6, Destreza CD 13.\nDois zumbis levantam do lodo quando metade do grupo tiver passado.\nA lanterna acesa afasta o gás em 3 m.",
  ],
  "Ninho de Pedra": [
    "Ruínas de um tanque redondo, e dentro dele um poço de sombra que se mexe. Ovos do tamanho de melões, em ninhos bem cuidados. Alguém varreu o chão em volta hoje.",
    "A mãe-serpente ouve tudo o que o charco diz e prefere conversa a briga. Cobra um segredo verdadeiro por pergunta, até três.\nEla odeia o Coro: o trovão quebra os ovos. Se o grupo jurar calá-lo, ela empresta a cobra constritora para o acampamento.\nTocar num ovo começa a luta. O poço tem 9 m e muitas cobras: 2d6 perfurante e 2d6 de veneno por turno.",
  ],
  "Acampamento Escamado": [
    "Uma paliçada torta, totens de osso e cheiro de peixe na brasa. O trenó está ali, vazio, entre tendas de couro. Um lagarto enorme de cocar vermelho conta moedas uma a uma e morde cada uma delas.",
    "O cacique só respeita quem o desafia de frente. Um duelo até o primeiro a cair com metade dos PV vale a passagem e a amizade dele.\nProva de que as moedas são falsas (Iraê, Ilvaris ou Investigação CD 12): ele muda de lado e cede dois guerreiros para o mapa 5.\nCabo Tenório está preso nas gaiolas do leste. Viu levarem o badalo para a ruína e dela, por água, às grutas.\nO lagarto de lâminas é do Coro e não aceita trégua.",
  ],
  "Ruína Alagada": [
    "Um salão sem teto e com água pela canela. Colunas caídas, um sarcófago aberto, um tridente em pé. No meio, a água é funda e parada demais, e reflete um céu sem nuvens.",
    "Aqui o ídolo foi derrubado pela primeira vez. O cavaleiro afogado jurou guardar o lugar e falhou: quer ser vencido em combate justo, e então entrega a espada (folha \"Juramento do cavaleiro\").\nOs carniçais comem o que sobra e não obedecem a ninguém.\nO reflexo mostra o santuário do Coro por um minuto: quem olhar sabe onde cada inimigo está no mapa 5.\nO baú já foi saqueado, mas o fundo falso (CD 15) tem 300 po.",
  ],
  "Pântano Morto": [
    "Árvores sem casca, água sem peixe. De vez em quando alguma coisa grande se acomoda no lodo, e as rãs param. Depois recomeçam, uma por uma.",
    "O troll de lodo dorme no poço do sul. Mexer nos restos perto dele acha um anel de proteção e acorda o dono.\nO crocodilo gigante patrulha o oeste e prefere quem anda sozinho.\nCogumelos do sudeste: Natureza CD 13 colhe três antídotos.",
  ],
};

/* ---------- 5. Grutas da Maré Trovejante ---------- */
const CAVES: Scripts = {
  "Praia da Maré": [
    "A maré baixou e deixou uma praia que não existe nos mapas. Um fogareiro aceso, pegadas, um bote virado. Da falésia sai um canto de muitas vozes, e entre um verso e outro o trovão responde do lado certo.",
    "A maré volta em quatro horas e cobre a praia e o túnel. Ande 1 no relógio quando isso acontecer.\nO bandido de vigia puxa o fio de guizos da entrada leste se vir o grupo. Os caranguejos atacam quem chutar pedra.\nVovó Bruna espera no bote o quanto der. Se o relógio encher, ela é a única saída.\nDois caminhos: o túnel ao norte (molhado, sem vigia) e o corredor a leste (seco, vigiado).",
  ],
  "Alojamento do Coro": [
    "Oito beliches, uma mesa e as cartas de um jogo interrompido. Capuzes azuis pendurados em pregos. Em cada travesseiro, uma partitura com a mesma linha sublinhada.",
    "Dois cultistas dormem e um arqueiro finge que não. Furtividade CD 13 para atravessar.\nQuem vestir os capuzes passa por qualquer um, menos pela Voz, até abrir a boca: Atuação CD 14 para cantar junto.\nA partitura mostra a nota que quebra o ritual. Vantagem para quem usar a canção do sino no santuário.",
  ],
  "Depósito de Contrabando": [
    "Caixotes até o teto, todos com a marca de um peixe de dois rabos. Cobre, corda, óleo. Alguém bate de leve numa grade: três batidas, pausa, três batidas.",
    "Chico Tarrafa está preso e conhece cada passagem. Solto, ele abre a saída para a doca.\nOs dois capangas trabalham por dinheiro: 100 po e nunca viram ninguém. A lâmina da Fenda, se fugiu da estalagem, está aqui inteira de novo.\nÓleo: fogo fecha o corredor por três rodadas.\nTudo somado, a carga vale 400 po para a vila.",
  ],
  "Túnel Alagado": [
    "A água bate na cintura e sobe um dedo enquanto vocês olham. Na parede, conchas até a altura dos olhos. O canto chega aqui pela água, não pelo ar.",
    "Um laço d'água se confunde com a correnteza e puxa quem vai por último.\nCom a maré cheia o túnel fica submerso: quatro rodadas de nado até a gruta, Atletismo CD 12.\nRiscos na parede marcam a maré de hoje. Passam do teto.",
  ],
  "Gruta das Duas Marés": [
    "Cogumelos que brilham, um caldeirão, um espelho de moldura de concha. Um soldado encharcado, sentado numa pedra, sorri para vocês. Sorri do mesmo jeito para a parede.",
    "A bruxa do mar encantou Nilo e troca a mente dele por um favor ou por uma lembrança feliz, que some da ficha de quem der.\nEla vendeu a canção ao Coro e já se arrepende: o ídolo de pé não deixa nada para ela. Por isso diz a verdade sobre o ponto fraco: a rachadura no peito (crítico com 19 ou 20 para quem souber).\nO espelho mostra quem olha como era aos sete anos.",
  ],
  "Boca do Sopro": [
    "O chão tem um buraco, e o buraco respira. A cada respiração sobe um jato de espuma que molha o teto. Em volta dele, o coral cresceu em círculos, e os círculos têm letras.",
    "O jato sai no início de cada rodada par: quem estiver no buraco ou colado nele, Força CD 14 ou 3d6 e é jogado 3 m.\nO cantor das profundezas canta a parte grave do ritual: calá-lo vale 1 a menos no relógio. O elemental obedece a ele e para quando ele cai.\nO arco d'água a leste leva de volta à ilha da baía, só de ida.",
  ],
  "Doca Escondida": [
    "Uma caverna do tamanho de uma praça, com um navio dentro. Está sem nome: rasparam as letras do casco. Um guindaste balança sozinho sobre a água preta.",
    "O navio é a fuga da Voz. Cortar as amarras (duas ações) ou furar o casco impede.\nO duelista, se ainda vive, está no convés com um marujo. O cavaleiro afogado daqui é o capitão anterior, e sai da passarela quando alguém tocar o leme.\nSoltar o guindaste: 4d10 em quem estiver embaixo, Destreza CD 14.\nEmbaixo da escotilha, as contas de tudo: prova contra o dono do dinheiro, que fica para a próxima aventura.",
  ],
  "Santuário do Trovão": [
    "O canto para. Um salão de pedra negra, três mastros de cobre e uma escada rasa. No alto, a estátua da ilha, só que inteira. Diante dela, alguém de cabelo branco ergue o rosto, e o cabelo sobe junto. \"Que bom\", diz. \"Faltava plateia.\"",
    "A estátua é o ídolo. Acorda quando o relógio encher, ou na quarta rodada. Com o relógio em 3 ou menos, acorda com metade dos PV.\nCada mastro destruído (CA 15, 20 PV) tira uma ação lendária da Voz ou 30 PV do ídolo.\nA canção do sino, com três personagens (Atuação CD 15 cada), o deixa atordoado por uma rodada.\nA Voz quer ser ouvida: perguntar a história dela custa-lhe um turno.\nChão eletrizado: 2d6, Destreza CD 13.",
  ],
  "Câmara do Badalo": [
    "Uma sala dourada, pequena, sem eco. Moedas, um baú, a cabeça quebrada de uma estátua. No centro, pendurado por uma corda simples, o badalo. Ele balança um pouco, como se alguém tivesse acabado de sair.",
    "Tesouro: 1.800 po, três gemas de 100 po, um item raro à escolha do mestre e um incomum para cada personagem.\nEnquanto o badalo estiver aqui, o ídolo recupera 10 PV por rodada. Tocá-lo uma vez (ação) encerra a tempestade por uma hora.\nDe volta ao sino, ele toca sozinho na primeira noite. Pedramarga inteira sai para ouvir. O mar desce um palmo.",
  ],
  "Corredores da Falésia": [
    "Passagens baixas, úmidas, com uma lâmpada a cada curva e quase todas apagadas. As paredes vibram de leve. Encostando a mão, dá para contar os versos.",
    "Cada dez minutos de descanso aqui: 1d6, e com 1 passa uma patrulha de dois cultistas.\nPercepção CD 13 ouve por onde o canto vem e mostra o santuário.\nFugindo da maré: três testes de Atletismo CD 12 até o alojamento, que fica acima da água.",
  ],
};

/**
 * O roteiro das aventuras, no mesmo trato dos mapas prontos: primeiro o que se lê em voz alta, sem
 * entregar quem está escondido; depois o que só o mestre sabe.
 */
export const ADVENTURE_SCRIPTS: Scripts = { ...VILLAGE, ...CROSSING, ...TOWER, ...MARSH, ...CAVES };

export const ADVENTURE_LEAVES: Record<"coro", readonly Draft[]> = {
  coro: [
    { title: "Guia do mestre: O Coro do Trovão (1 de 2)", look: "pergaminho", art: "voz-tormenta", text: "SÓ PARA QUEM MESTRA. NÃO MOSTRE.\n\nA história: há cem anos, Pedramarga derrubou o ídolo de uma tormenta e fez do coração dele o badalo de um sino. Enquanto o sino toca, o mar dorme. O Coro do Trovão roubou o badalo e canta nas grutas para pôr o ídolo de pé. Quem rege é a Voz da Tormenta, que perdeu tudo na enchente e decidiu ficar do lado da água.\n\nPara quem: 4 ou 5 personagens de nível 7. Suba para o 8 depois da torre e do charco. Três a cinco sessões.\n\nO caminho:\n1. Vila: o contrato e as primeiras pistas.\n2. Estalagem: o altar no porão. Dali saem duas pistas.\n3. Torre e 4. Charco, em qualquer ordem. Dá para pular um dos dois.\n5. Grutas: resgate, badalo e a luta final.\n\nTroque de mapa em Mapas. As salas já têm o que ler em voz alta e o que só você sabe." },
    { title: "Guia do mestre: O Coro do Trovão (2 de 2)", look: "pergaminho", art: "idolo-tormenta", text: "SÓ PARA QUEM MESTRA. NÃO MOSTRE.\n\nO relógio \"A tormenta acorda\" tem 8 partes e está escondido. Anda 1 a cada descanso longo, a cada alarme nas grutas e quando a maré sobe. Volta 1 se quebrarem os mastros da torre ou calarem o cantor da Boca do Sopro. Cheio, o ídolo levanta.\n\nSe estiver difícil: Odila, o cacique ou Ilvaris chegam na rodada seguinte. Se estiver fácil: o relógio anda.\n\nSe desistirem: o mar sobe um palmo por noite. Na quinta, a praça alaga.\n\nFinais:\n• Badalo de volta: a vila fica, e a paliçada ganha o nome do grupo.\n• Ídolo destruído: o mar fica livre, calmo ou bravo como qualquer outro. O sino vira só um sino.\n• A Voz ouvida e poupada: entrega quem pagou pelo navio sem nome.\n\nGanchos: o dono do dinheiro, a Fenda de Ilvaris, a pérola da torre." },
    { title: "Aviso na praça de Pedramarga", look: "cartaz", art: "torresino", text: "LEVARAM O BADALO\n\nQuem trouxer de volta a voz do sino recebe 200 peças de ouro, casa e peixe.\n\nQuem levou, devolva.\nNão perguntaremos nada.\n\nO mar já perguntou.\n\n— Anselmo Quina, prefeito" },
    { title: "Ordem do Coro", look: "carta", text: "O galo já aponta para o lugar certo.\n\nMandem o cobre pela estrada do norte e o coração pela água, na lua que não se vê. Paguem os lagartos com as moedas pintadas. Eles não sabem contar e, quando souberem, já não vai importar.\n\nDecorem o terceiro verso. Da última vez alguém desafinou e perdemos o telhado.\n\n— V." },
    { title: "Notas do mago Oriel", look: "pergaminho", art: "caixarunica", text: "A caixa segura o som, não o objeto. Eles disseram que era para um sino. Não perguntei de quem.\n\nTrês vozes: a grave, na boca que respira. A média, entre as camas. A alta, aos pés dele. Sem duas delas, a pedra só sonha.\n\nSe eu não descer até sexta, Pipa, não suba. Dê comida aos livros e diga com licença." },
    { title: "Canção do sino", look: "pedra", art: "sino", text: "DORME, MAR, QUE A PEDRA É FRIA\nDORME, VENTO, QUE É DE DIA\n\nQUEM TE TIROU O CORAÇÃO\nFEZ DELE A TUA CANÇÃO\n\nDORME. NÓS FICAMOS." },
    { title: "Juramento do cavaleiro", look: "pedra", art: "cavaleiro-afogado", text: "JUREI QUE ELE NÃO PASSARIA\n\nA ÁGUA PASSOU\nE ELE ERA A ÁGUA\n\nQUEM ME VENCER DE PÉ\nLEVE A ESPADA E O JURAMENTO" },
  ],
};
