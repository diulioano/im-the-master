import type { Draft } from "./papers";
import type { Script } from "./sample";

/**
 * O roteiro da Casa do Penhor. Como em sample.text.ts, o primeiro texto só conta o que se vê da porta.
 */

/* ---------- a vila ---------- */

export const VILLAGE_SCRIPT: Script = {
  "Estrada na mata": [
    "A estrada é de cascalho, e o cascalho é de tudo: caco de prato, botão, dente de pente, um dedal. Alguém anda jogando fora coisa pequena por aqui faz muitos anos. Entre os pinheiros a neblina está parada, à altura do joelho, como se esperasse a vez.",
    "A Casa do Penhor é para personagens de 1º nível, que terminam no 3º. O 2º nível chega quando descem pelo cofre; o 3º, quando saem da casa.\nA HISTÓRIA EM QUATRO LINHAS: há oitenta anos, num inverno de fome, Baltazar Quaresma abriu uma casa de penhores. Quando acabou a prata da vila, um cavalheiro de cartola ensinou a ele que dava para penhorar outras coisas: um riso, uma voz, o caminho de casa. A casa abre uma noite por ano. Hoje.\nSão três folhas: esta, a dos quatro andares e a do subsolo. Abra a segunda quando passarem do portão.",
  ],
  "Rua do Fiado": [
    "A Vila do Fiado tem uma rua só, e nela não há uma janela acesa. As portas estão pregadas por dentro. Na taverna, um cartão pendurado diz \"Volto já\", e o cartão está amarelo de velho. Vocês ouvem alguém contar até cem atrás de uma parede, baixinho, e recomeçar do um.",
    "Ninguém abre: nesta noite, quem atende a porta pode ser cobrado. Por uma fresta, Persuasão CD 12 arranca uma das frases:\n• \"Não assine nada. Nem o nome. Nem de brincadeira.\"\n• \"Meu avô não ri desde moço. Ele sabe contar a piada. Ele não sabe rir.\"\n• \"Lá dentro tudo tem etiqueta. Se achar uma com o seu nome, corra.\"\nO poço, as lápides e a carroça são só paisagem. Revele a sala seguinte quando seguirem a rua.",
  ],
  "Diante da casa": [
    "No fim da rua, a única luz da vila: uma tabuleta com uma mão aberta, pintada de um amarelo que brilha sozinho. Atrás dela, uma casa alta de tijolo. O portão de ferro está encostado. Duas crianças esperam na calçada, uma menina de cachecol com um papel na mão e um menino de boina com um barquinho de papel. A menina já ensaiou o que vai dizer.",
    "Inês, 11 anos, e Tomé, 6. São gente viva, da vila. No ano passado a mãe deles, Rute, entrou na casa para pagar o remédio de Tomé e saiu muda. O papel é a cautela nº 7: \"uma voz de mulher, boa para cantar\". Inês quer a voz de volta e oferece o que tem: 3 PP e o barquinho. Empresta a cautela a quem aceitar (ponha a folha \"Cautela nº 7\" na mesa).\nEla sabe as regras, porque a mãe as escreveu: quem entra tem o nome anotado e só sai com a conta fechada. Por isso os dois não entram. Esperam no pórtico (na folha da casa estão lá, escondidos).\nSe o grupo hesitar, diga a verdade: dá para ir embora. A estrada está aberta, e Inês vai entrar sozinha.\nO AVALISTA está escondido no fim da rua. Mostre a peça por um instante, tirando a cartola. Ele não ataca, não mente e não aceita ser tocado: só garante contratos.",
  ],
};

/* ---------- os quatro andares ---------- */

export const HOUSE_SCRIPT: Script = {
  "Pórtico": [
    "O portão abre sem barulho nenhum, o que é pior. Embaixo do arco há dois lampiões apagados e uma porta de madeira com um postigo na altura dos olhos. Num cordão, pendurado na maçaneta, um cartão: ENTRE. ESTAMOS ABERTOS.",
    "Mostre Inês e Tomé se eles ficaram esperando aqui.\nCOMO ESTA FOLHA FUNCIONA: em cima ficam o terceiro andar e o sótão; embaixo, o térreo e o segundo. Para trocar de andar, pare a peça na escada: ela aparece ao lado da outra ponta, e o site oferece revelar a chegada. Clicando na escada você leva o grupo todo. Nas notas, \"à direita\" e \"em cima\" são como no mapinha do caderno.\nAs luzes estão apagadas, mas funcionam. Tudo na casa tem uma etiqueta de barbante, com número e preço.\nPorta secreta aparece para os jogadores como parede até você abrir.",
  ],
  "Vestíbulo": [
    "Uma mesa, um banco e um livro aberto. A pena está no tinteiro, e a tinta está fresca. Um quadro na parede traz as condições da casa em letra bem-feita. À direita, uma porta de vidro com a palavra LOJA; adiante, outra, sem palavra nenhuma.",
    "O nome de cada pessoa que entra aparece sozinho no livro, com a letra dela. Ponha a folha \"Condições da casa\" na mesa.\nA partir daqui, quem sair pelo portão dá três passos na rua e está entrando de novo. Vale até a conta fechar, na câmara da balança.\nArrancar a página: a página volta, com a assinatura um pouco maior.\nReligião ou Arcanismo CD 13: é contrato, não maldição. Contrato tem cláusula de saída.",
  ],
  "Loja de penhores": [
    "Um balcão comprido separa vocês de uma montanha de coisas: sapatos, panelas, uma harpa sem cordas, um lobo empalhado, a armadura de alguém importante. Cada uma com sua etiqueta. Atrás do balcão há um banco de avaliador e, no chão, um alçapão com o ferrolho do outro lado.",
    "Os preços são honestos. Quem deixar moedas no balcão leva o que pagou: trate como uma loja de itens comuns do livro, pelo preço normal. Quem levar sem pagar ouve uma campainha, e O Porteiro (no patamar) passa a atacar sem conversa.\nNa estante, Investigação CD 12: o fichário dos penhores \"especiais\". São treze. Onze estão \"embaixo\"; o nº 12, \"em uso, 3º andar\"; o nº 13, \"no cravo\".\nO alçapão só abre por baixo, na escada de serviço do subsolo. Depois de aberto, é a saída mais curta.",
  ],
  "Salão de entrada": [
    "Uma passadeira vermelha, uma escada larga encostada na parede e, por cima da lareira, um casal: ele de colete, com um lápis atrás da orelha; ela olhando para fora do quadro, como se alguém tivesse acabado de chamar. Vocês contam as próprias sombras no chão. Falta uma.",
    "A sombra que falta é de quem entrou por último. Ela está no guarda-sombras, a porta pequena ali ao lado. Por enquanto é só um susto.\nRetrato, Intuição CD 11: pintaram duas crianças entre os dois, e depois cobriram. Dá para ver o contorno.\nA escada leva ao segundo andar. De lá, outra sobe ao terceiro.",
  ],
  "Guarda-sombras": [
    "Um armário de casacos sem casaco nenhum. Nos ganchos há manchas compridas e escuras, penduradas pelo ombro, que se mexem quando a porta abre.",
    "São as sombras das visitas. A que falta está no primeiro gancho: é só vestir.\nQuem deixar a sua aqui de propósito ganha vantagem em Furtividade dentro da casa, e desvantagem em testes de Carisma. Precisa buscar antes de sair, ou ela vira o sexto vulto da sala do Avalista.\nOutras cinco etiquetas estão vazias, com nomes: Amaro, Dita, Firmino, Joana, Quirino. Anote: esses nomes servem no subsolo.",
  ],
  "Cozinha": [
    "Uma cozinha de casa de gente, com a mesa riscada de faca e um cheiro leve de canela. Até o ralador tem etiqueta. Num canto, a portinhola de um elevador de comida.",
    "O monta-cargas liga a cozinha, o quarto dos avaliadores e o quarto do casal. Cabe alguém Pequeno, ou uma carga de até 60 kg. Faz barulho: o andar de destino escuta.\nNa mesa, com canivete e letra de criança: \"Loja da Clara. Troco irmão por biscoito.\" É a pista mais importante da casa, e parece brincadeira.",
  ],
  "Despensa": [
    "Potes, potes e potes. Quase todos vazios. Um deles, na prateleira da esquerda, ainda está pela metade: biscoitos de canela, duros como telha.",
    "Os biscoitos são de oitenta anos atrás e ainda servem, para quem não precisa comê-los. Um basta para libertar Bento (quarto das crianças). Qualquer outro doce também serve, mas este vale em dobro: Clara reconhece.",
  ],
  "Sala de espera": [
    "Oito cadeiras de frente para uma parede. Um relógio sem ponteiro. Um painel com um número: 14. Em cima da mesinha, um jarro de água e copos virados para baixo. O assento da última cadeira ainda está morno.",
    "Há treze penhores especiais. O número 14 é o grupo.\nQuem se sentar ouve chamarem seu nome, com educação, do andar de cima. Não é nada: a casa só quer que subam.\nA água é boa. É um lugar seguro para um descanso curto. No fim dele, o painel mostra: \"14. SUA VEZ.\"",
  ],
  "Salão de cima": [
    "O corredor de cima é de gente rica que enriqueceu depressa: muito vaso, muito busto, nenhum combinando. Sobre a lareira há um retrato que ninguém etiquetou. Duas crianças e um cachorrinho de coleira vermelha.",
    "É a única coisa sem preço da casa. Clara, Bento e Tostão, os filhos dos Quaresma e o cachorro. Atrás da moldura, a letra de Leonor: \"Este não.\"\nDuas escadas, na parede do alto: a da esquerda desce ao térreo, a da direita sobe ao terceiro.",
  ],
  "Quarto dos avaliadores": [
    "Duas camas muito bem-feitas, duas arcas, nenhuma janela. Em cima de um travesseiro há uma lupa.",
    "Lupa de avaliador: 50 PO, e mostra o preço verdadeiro de qualquer coisa. Apontada para uma pessoa, mostra o que a casa pediria dela. Invente, e seja cruel com carinho.\nNa arca, um par de botas com a etiqueta \"meu, não vender\".",
  ],
  "Rouparia": [
    "Casacos cinza num cabide, todos com um bolso só, enorme, do lado de dentro.",
    "Uniformes de cobrador. Quem entrar no refeitório do subsolo vestido com um é tomado por colega: os que estão lá só levantam se alguém falar ou se sentar.",
  ],
  "Escritório": [
    "Livros-caixa do chão ao teto, todos da mesma cor, e uma escada para alcançar os de cima. A escrivaninha está arrumada como a de quem saiu para almoçar. Numa folha solta, uma conta de somar que não fecha.",
    "A conta soma treze parcelas, e o total dá zero. Inteligência (Investigação) CD 12: Baltazar descobriu que, se tudo fosse devolvido, ninguém deveria nada. Escreveu embaixo: \"Não contar a L.\"\nA PORTA DO COFRE é forrada de lombadas falsas, na parede da direita. Percepção CD 14 vê que um dos livros não tem pó. Está trancada: abre com a chave de Clara (sótão) ou com Ferramentas de ladrão CD 16. Errou por 5 ou mais, e O Porteiro desce.",
  ],
  "Cofre": [
    "Atrás dos livros há uma sala estreita. Uma arca de moedas, gavetas com número, e, no canto, uma escada em caracol que fura o chão. Sobe dela um ar frio, com um barulho de papel: alguém está virando páginas lá embaixo.",
    "MARCO: quem desce passa para o 2º nível.\nNa arca há 120 PO. Podem levar: é dinheiro de verdade. Mas a soma de tudo aparece no livro de entrada, e a casa vai pedir de volta na balança.\nGavetas 1 a 11, vazias, com uma seta para baixo. Nas 12 e 13, bilhetes: \"emprestado ao berço\" e \"guardado no cravo\".\nA escada desce 15 m por dentro da casa. Clique nela e em \"Levar o grupo\": a mesa vai junto para o subsolo.\n\nNA VOLTA, se quebraram o contrato: crie um relógio de 6 fatias chamado LIQUIDAÇÃO e encha uma por rodada.\n• 1: uma voz conta: \"Dou-lhe uma.\" As luzes se apagam.\n• 2: os enxames de ratos saem das paredes (três peças escondidas no térreo).\n• 3: \"Dou-lhe duas.\" As portas do térreo viram lâminas (mostre as peças): Destreza CD 13, ou 2d6 cortante ao passar.\n• 5: os andares de cima somem. Quem está neles cai no térreo: 2d6 de concussão.\n• 6: \"Vendida.\" A casa se fecha com quem estiver dentro, que acorda amanhã de uniforme cinza.",
  ],
  "Sala de leilão": [
    "Nove cadeiras de frente para um estrado. Em cima dele, um púlpito com um martelo e um cravo de tampa erguida. Uma faixa diz: TUDO TEM PREÇO. Quando vocês entram, o martelo bate uma vez, sozinho.",
    "O leilão começa. Uma voz sem dono oferece coisas do grupo: \"A lembrança do primeiro dia de chuva daquela moça ali. Quem dá mais?\" Se ninguém responder, nada é vendido. Se alguém der um lance, paga e fica com a lembrança do outro. Devolver é de graça.\nPENHOR Nº 13: a voz da ama. Está dentro do cravo, presa numa corda. Quem tocar qualquer música a ouve cantar junto. Desempenho ou Ferramentas CD 12 solta a corda, e a voz sai enrolada nela. Leve-a à dona (quarto da ama), ou à balança.",
  ],
  "Patamar": [
    "Daqui para cima, ninguém varre. O pó é grosso e as pegadas de vocês são as primeiras. Uma armadura de pé guarda o corredor, com a mão de ferro estendida, a palma para cima. Alguém pendurou no peito dela uma plaquinha: SUA CAUTELA, POR FAVOR.",
    "O Porteiro é uma armadura animada. Ponha na mão dele uma cautela qualquer (a de Inês serve, e ele devolve) e ele dá um passo para o lado, e cumprimenta. Dinheiro ele deixa cair. Uma cautela escrita na hora: Enganação CD 13.\nQuem passar sem entregar nada é atacado. Ele não sai deste andar, a não ser que a campainha da loja ou o cofre o chamem.\nA porta de baixo dá na escada do sótão.",
  ],
  "Quarto do casal": [
    "Uma cama enorme, com um lado afundado e o outro liso. Na penteadeira há um espelho, um pente e um vidrinho de perfume sem perfume. O guarda-roupa está entreaberto.",
    "Só Leonor dormia aqui. No vidrinho, a etiqueta: \"cheiro de casa, L.Q.\". Ela penhorou o próprio, para provar que não doía.\nPenteadeira, Investigação CD 12: um fundo falso com um par de brincos (60 PO) e a folha \"Carta que Leonor não mandou\".\nO monta-cargas do canto desce até a cozinha.",
  ],
  "Closet": ["Cabides vazios, todos virados para o mesmo lado, menos um.", "No cabide torto está pendurada uma chave de corda. Serve no relógio parado da loja, que passa a andar para trás. Não faz nada além disso, e é ótimo."],
  "Sacada dos fundos": [
    "Uma sacada de tábuas. Lá embaixo devia haver um quintal. Há a mesma rua da frente, com a mesma tabuleta amarela.",
    "Descer por aqui é chegar ao portão e entrar de novo. Quem olhar bem vê as próprias costas, lá na calçada, entrando.",
  ],
  "Banheiro": [
    "Uma banheira cheia até a borda, de água parada e limpa. No fundo há moedas.",
    "São 14 PP, de gente que fez pedido. Quem tirar uma ouve o pedido: \"que ele volte\", \"que chova\", \"que não seja hoje\". Quem devolver, ou puser a sua, ganha 1d4 para somar a um teste desta noite.",
  ],
  "Depósito": [
    "O único canto limpo do andar. As prateleiras brilham, o chão brilha, e uma vassoura trabalha sozinha, com capricho, indo e voltando pelas mesmas quatro tábuas.",
    "Ela ataca quem pisar onde já varreu com pé sujo. Limpar as botas na entrada resolve, e Intuição CD 10 entende isso. Use a peça da vassoura: os números já estão nela.\nDerrotada ou respeitada, na prateleira há um frasco de óleo que tira qualquer mancha, até a de tinta de contrato. Dá para apagar um nome do livro de entrada, só um: essa pessoa não deve nada e pode sair quando quiser.",
  ],
  "Quarto da ama": [
    "Um quarto pequeno e quente, com uma cama, um espelho e um caderno na mesinha. Alguém está de pé ao lado da porta do outro quarto, de touca e avental. Ela põe um dedo sobre a boca. Depois ergue um sininho, devagar, como quem avisa.",
    "Ama Zulmira (mostre a peça). Penhorou a voz para que não levassem o sono do bebê. Levaram assim mesmo. Não fala: aponta, e escreve no caderno com letra tremida.\nEla só ataca quem fizer barulho alto ou tocar no berço. Furtividade CD 10 do grupo passa.\nCom a voz de volta (sala de leilão), canta uma vez, sorri e some. Antes, mostra o painel ao lado do espelho, que dá na escada do sótão, e diz onde está a chave do cofre: \"A Clara guarda. Peça por favor.\"",
  ],
  "Quarto do berço": [
    "Um berço coberto por um véu, balançando de leve. Não há ninguém nele. Mesmo assim, vocês falam mais baixo sem perceber.",
    "PENHOR Nº 12: o sono. É o de um bebê da vila que hoje tem oitenta anos e nunca mais dormiu direito. Está dobrado no berço, como uma manta.\nQuem o pega na mão testa Sabedoria CD 13. Falhou, dorme 1 minuto, e sonha com a própria casa. Enrolado em pano, não faz nada.\nLeve-o para a balança.",
  ],
  "Sacada da frente": [
    "Daqui se vê a calçada. Inês está contando alguma coisa nos dedos. Tomé acena com o barquinho.",
    "Dá para conversar com eles. Inês conhece a vila e responde perguntas: o velho que não dorme mora na última casa; o padeiro que não ri, na primeira.\nSe o grupo já tem a cautela de outra pessoa, ela sabe de quem é.",
  ],
  "Escada do sótão": ["Uma escada apertada entre duas paredes. Em cada degrau, uma etiqueta: \"1 degrau\", \"1 degrau\", \"1 degrau\".", "Liga o terceiro andar ao sótão. Há duas entradas embaixo: a porta do patamar e o painel do quarto da ama.\nFalta a etiqueta de um degrau. Ele range."],
  "Corredor do sótão": [
    "O telhado é baixo e o vento passa por baixo das telhas. Há quatro portas. Atrás de uma delas, vozes: muitas, todas cochichando. Atrás de outra, um latido fino, de cachorro pequeno.",
    "As vozes são da sala dos vidros, a de baixo. O latido vem do quarto das crianças, a de cima.\nO esconderijo fica atrás de uma tábua solta, na ponta esquerda do corredor: Percepção CD 15, ou peça para brincar com Clara.",
  ],
  "Sala dos vidros": [
    "Prateleiras de vidros tampados, com uma luzinha em cada um. Eles cochicham todos ao mesmo tempo. Quando vocês chegam perto, param.",
    "São penhores pequenos, vencidos e sem dono: um espirro, um assobio, a palavra que estava na ponta da língua. Cada pessoa pode abrir um. Role 1d6:\n1: um soluço que dura até o amanhecer.\n2: um assobio: imita qualquer pássaro, para sempre.\n3: uma coragem velha: vantagem contra medo nesta noite.\n4: um segredo: o mestre conta uma coisa sobre o Refugo (ele não enxerga, só escuta).\n5: uma gargalhada: 1d4 PV temporários a quem ouvir.\n6: nada. Alguém já abriu este.",
  ],
  "Coisas sem dono": [
    "Um quarto cheio de gente parada. Depois os olhos se acostumam: são móveis debaixo de lençóis. Cada lençol tem um número e a mesma palavra, carimbada em vermelho: VENCIDO.",
    "Nada aqui ataca. Deixe que desconfiem de cada lençol, e peça que escolham um para levantar.\nArca nº 200, destrancada: um escudo com uma mão pintada, duas poções de cura e um bilhete: \"Fica para quem vier desfazer isto. R.\" É a letra de Rute: ela chegou até aqui.",
  ],
  "Ateliê das etiquetas": [
    "Barbante, tesoura, cola seca. Em cima da mesa há uma fileira de etiquetas novas, com a tinta ainda molhada. Vocês leem a primeira e conhecem o nome.",
    "Há uma etiqueta para cada personagem. No lugar do preço, uma pergunta: \"quanto?\". Peça a cada jogador que responda, em segredo, o que o personagem nunca venderia. Guarde as respostas: é o que a balança vai pedir.\nRasgar a etiqueta não desfaz nada, mas dá vantagem no primeiro teste contra a casa.",
  ],
  "Quarto das crianças": [
    "Duas camas pequenas, um baú de brinquedos e uma casa de boneca com quatro janelinhas acesas, bem embaixo. Um cachorrinho feito só de osso, de coleira vermelha, abana o rabo para vocês. No tapete, uma menina e um menino azulados jogam um jogo sem levantar os olhos. \"Estamos fechados\", diz ela. \"Hoje só vendemos à vista.\"",
    "Clara, 10, e Bento, 6. Brincavam de loja: ela penhorou o irmão por um biscoito, o Avalista passou e carimbou. Brincadeira assinada vale. Sumiram os dois. Use a ficha de fantasma só se alguém os atacar; eles preferem se esconder.\nPARA LIBERTÁ-LOS: paguem um biscoito e digam que resgatam Bento. O da despensa serve, qualquer doce também. Clara rasga a cautelinha, entrega a CHAVE DO COFRE e chora pela primeira vez em oitenta anos.\nSem o biscoito, ela troca a chave por um segredo de verdade, contado no ouvido. Mas continua presa.\nCasa de boneca: só acende janela de cômodo com alguém acordado dentro. As quatro luzes de baixo são os cobradores, à mesa. Quem olhar pela do sótão vê o próprio olho, enorme.\nClara mostra portas escondidas jogando \"quente ou frio\", e só se ganhar às vezes.\nTostão é só um cachorrinho morto muito contente. Ele segue quem lhe fizer carinho.",
  ],
  "Esconderijo": [
    "Um vão debaixo do telhado, do tamanho de duas crianças e um cachorro. Há uma lojinha de brinquedo com balcão e tudo, moedas de papel e uma pilha de cautelas escritas a lápis.",
    "Aqui está a cautelinha de Bento, com carimbo de verdade por cima do lápis: \"1 irmão. Por 1 biscoito.\" Está na folha \"Cautela da Loja da Clara\".\nNo fundo da caixa de moedas de papel há uma de ouro (1 PO) e um dado de marfim que sempre cai no número que a criança queria. Para os outros, é só um dado.",
  ],
};

export const HOUSE_LEAVES: readonly Draft[] = [
  {
    title: "Condições da casa",
    look: "cartaz",
    text: "1. Tudo o que entra é anotado.\n2. Tudo o que é anotado tem preço.\n3. Ninguém sai devendo.\n4. A casa não aceita devolução de dinheiro.\n5. Brincadeira assinada vale.\n6. Quem devolve o que não é seu não deve nada.\n\nA Direção\n\n(A sexta linha foi riscada a tinta, mas ainda dá para ler.)",
  },
  {
    title: "Cautela nº 7",
    look: "carta",
    art: "menina",
    text: "CASA DO PENHOR\nBaltazar Quaresma & Senhora\n\nRecebemos de: Rute, costureira\n1 (uma) voz de mulher, boa para cantar.\n\nDemos em troca: remédio para 1 criança.\n\nPrazo: uma noite.\nVencida, a casa dispõe.\n\nGarante: O AVALISTA",
  },
  {
    title: "Carta que Leonor não mandou",
    look: "carta",
    text: "Baltazar,\n\nAs camas continuam feitas. Eu ouço os dois rindo lá em cima e, quando subo, é só o cachorro.\n\nVocê diz que não há o que fazer, que está assinado. Eu li o livro inteiro. Não precisa pagar. Precisa devolver. Os treze, todos, na mesma noite, no prato vazio.\n\nVocê sabia. A conta está na sua letra.\n\nEu não consigo sozinha: também assinei. Se alguém achar esta carta, faça por nós. E perdoe se eu estiver sentada à mesa, escrevendo, e não levantar os olhos.\n\nLeonor",
  },
  { title: "Cautela da Loja da Clara", look: "carta", text: "LOJA DA CLARA\n\n1 irmão.\nPor 1 biscoito.\n\nEle deixou.\n\n(Por cima do lápis, um carimbo a tinta: GARANTIDO.)" },
];

/* ---------- o subsolo ---------- */

export const UNDER_SCRIPT: Script = {
  "Pé da escada": [
    "A escada termina em barro batido e vigas de madeira. O túnel se divide em três, e em cada boca há uma placa de latão: ARQUIVO, PESSOAL, FAMÍLIA. O barulho de páginas virando vem de longe, sempre no mesmo ritmo.",
    "Nada aqui embaixo tem luz própria.\nARQUIVO: a porta do alto, à direita. FAMÍLIA: as duas lajes com uma chave gravada, uma de cada lado do túnel. PESSOAL: à esquerda, o alojamento, e em frente, o resto.\nEsta folha tem dois níveis. O de baixo fica no canto esquerdo, depois da escada comprida.\nO que procuram está lá: os onze penhores, e a balança.",
  ],
  "Arquivo morto": [
    "Uma sala inteira de livros-caixa. As lombadas têm anos, e os anos começam muito antes da casa. Há um farelo claro em cima de tudo, e um barulho seco, de coisa mastigando papel.",
    "O farelo é das traças: um enxame de insetos, que ataca quem tirar um livro do lugar. Fumaça as espanta.\nInvestigação CD 13: o Avalista aparece em todos os livros, em outras cidades, com outros donos. A casa muda; ele, não. Em três casos a conta foi fechada, sempre do mesmo jeito: \"tudo devolvido\".\nNuma gaveta há um pergaminho de proteção contra o bem e o mal e 25 PO em moedas antigas.",
  ],
  "Jazigo dos Quaresma": [
    "Atrás da laje, dois caixões de gente rica, com alças de bronze. As tampas estão no chão. Os travesseiros nunca foram usados.",
    "Mover a laje: Atletismo CD 15, com vantagem para quem usar uma alavanca. Abra como uma porta.\nBaltazar e Leonor penhoraram a própria morte, para ter tempo de pagar. Por isso os caixões estão vazios e eles estão na contadoria. Nos dois caixões há uma cautela: \"1 morte. Retirar quando a casa fechar.\" Mostrar a cautela a Leonor faz com que ela pare de lutar.",
  ],
  "Jazigo sem nome": [
    "A laje está encostada de lado, e não há nome nela. Lá dentro, dois caixões pequenos, cheios até a borda: peão, pipa, livro de figura, uma bola de meia. Alguém enterrou os brinquedos, já que não tinha mais o que enterrar.",
    "Foi Leonor. No meio dos brinquedos há um apito de prata (25 PO) que só cachorro ouve: Tostão vem de onde estiver, atravessando o que for preciso.\nSe o grupo escrever CLARA e BENTO na laje depois de libertá-los, cada personagem ganha Inspiração.",
  ],
  "Alojamento dos cobradores": [
    "Catres em buracos cavados na parede, e uma mesa com um jogo de dominó pela metade. Em cada catre, um casaco cinza dobrado. Os casacos têm nome bordado. Os nomes foram cortados fora.",
    "Cobrador é quem a casa \"comprou\" quando a conta não fechou. Não há ninguém agora: estão no refeitório.\nDominó: a próxima jogada é óbvia. Quem a fizer ouve, do corredor, um \"ah!\" satisfeito, e os do refeitório não atacam na primeira rodada.",
  ],
  "Poço": [
    "O túnel se abre em volta de um poço de borda baixa. Há um balde na corda, e a corda está molhada. O chão em volta também, num rastro largo que vai e volta.",
    "Um grick mora no poço, e sai para caçar. Está encolhido atrás da borda: surpreende quem tiver Percepção passiva menor que 13. Ataca quem puxar a corda ou chegar a 1,5 m. Com metade dos PV, volta para a água.\nDentro do balde há um vidro rachado, vazio, e um anel de cobre com a palavra \"sim\".\nAs entradas de cima e da esquerda são as celas dos escrivães; as de baixo, a oficina.",
  ],
  "Celas dos escrivães": [
    "Uma cama mofada, uma arca e tinta por toda parte: no travesseiro, na parede, no teto. Quem dormia aqui escrevia até dormindo.",
    "São três celas iguais. Cada arca tem cadeado: Ferramentas de ladrão CD 14, ou Atletismo CD 16.\n• PRIMEIRO escrivão: 15 PO, 40 PP e um pergaminho de identificação.\n• SEGUNDO: um par de óculos que lê qualquer letra ruim (40 PO) e uma poção de escalada.\n• TERCEIRO: pena que nunca seca (30 PO) e a frase \"ELE NÃO PODE RECUSAR UMA DEVOLUÇÃO\", escrita cem vezes.",
  ],
  "Oficina de vidro": [
    "Um forno de vidro apagado, uma bancada e caixotes de palha com vidros novos, sem tampa. Num deles alguém soprou um formato errado, e deixou ali: parece um coração.",
    "Vidro para guardar penhor. Levem um: serve para transportar o nº 12 (o sono) e o nº 13 (a voz) sem perigo.\nO vidro em forma de coração aguenta uma queda. Os outros, não.",
  ],
  "Corredor do fosso": [
    "Um corredor comprido e reto, varrido, com uma placa na entrada: SÓ FUNCIONÁRIOS. No meio dele o barro é de outra cor.",
    "As tábuas cobertas de barro escondem um fosso de 3 m com estacas: duas peças, na parte do meio. Percepção CD 13 vê; para quem reparou na cor, não precisa de teste.\nQuem pisar testa Destreza CD 13. Falhou, 1d6 de concussão e 1d10 perfurante, e fica no fundo.\nDá para saltar (3 m), ou passar encostado na parede com Acrobacia CD 10.",
  ],
  "Refeitório": [
    "Quatro pessoas de casaco cinza sentadas à mesa, duas de cada lado, com as mãos ao lado de pratos vazios. Estão muito magras, e não piscam. Uma delas vira a cabeça para vocês e pergunta, com educação: \"É o jantar?\"",
    "São carniçais, e esperam o jantar há oitenta anos. Mostre as quatro peças.\n• Se alguém servir comida (quatro rações), eles comem em silêncio, agradecem e dormem. Só vale uma vez.\n• De uniforme cinza e calado, dá para atravessar.\n• \"Não\" é a resposta errada: atacam.\nUm grupo de 2º nível sofre contra os quatro. Se o dado for cruel, dois continuam sentados, esperando a sobremesa.\nA porta da direita dá na escada de serviço, a saída mais curta.",
  ],
  "Encruzilhada": [
    "Quatro caminhos e um banco. Em cima do banco, um chapéu, como se alguém guardasse lugar. O barulho de páginas vem de baixo. Do lado direito vem um cheiro de vela.",
    "PARA CIMA, o refeitório. À ESQUERDA, o fosso e a escada comprida. À DIREITA, a sala do Avalista. PARA BAIXO, a contadoria.\nÉ um bom lugar para o Avalista aparecer, se vocês ainda não o viram de perto: sentado no banco, de cartola no joelho. Ele responde a três perguntas, e diz a verdade nas três. Não diz que a resposta estava incompleta.",
  ],
  "Escada comprida": [
    "Uma escada que desce mais do que devia. Nas paredes, riscos de quem contou os degraus. As contas não batem.",
    "São 6 m de descida. A outra ponta está no canto esquerdo desta folha, ao lado da sala dos penhores: quem para na escada aparece lá.",
  ],
  "Sala do Avalista": [
    "Uma capela sem santo. No fundo, numa reentrância, uma estátua de manto, sem rosto, segura uma balança torta. O prato de baixo está cheio de moedas; o de cima, vazio. Na parede, um contrato emoldurado, e no chão, em volta da estátua, cinco manchas escuras que não são de ninguém.",
    "As manchas são sombras penhoradas. Tirar moedas do prato cheio (45 PO) solta as cinco, e elas atacam.\n• Pôr 5 PO no prato de cima equilibra a balança: elas vão embora em paz, e as moedas do outro prato ficam livres.\n• Chamar uma delas pelo nome (Amaro, Dita, Firmino, Joana, Quirino, do guarda-sombras) faz com que pare de lutar.\nA Força perdida volta num descanso curto ou longo.\nContrato, História ou Arcanismo CD 12: na letra miúda, \"o garantidor não pode recusar devolução\".",
  ],
  "Escada de serviço": [
    "Degraus de pedra, gastos no meio, sobem até um teto de tábuas com um alçapão. O ferrolho está deste lado.",
    "Abre atrás do balcão da loja, no térreo: clique na escada e em \"Levar o grupo\". Daí até o portão são duas portas. Na fuga, é por aqui.\nEm cima do último degrau, alguém esqueceu a marmita. Ainda está quente.",
  ],
  "Contadoria": [
    "Duas escrivaninhas, uma atrás da outra, e em cada uma alguém que escreve sem parar. A pele deles tem cor de papel velho. As páginas que vocês ouviam são estas. Há um relógio alto encostado na parede do fundo, e ele não faz tique-taque. O homem molha a pena e diz, sem virar: \"Número catorze. Sentem-se.\"",
    "Baltazar e Leonor Quaresma são lívidos. Mostre as peças. Ele quer fechar negócio: oferece 100 PO a cada um por \"uma coisa sem importância\" (use as respostas do ateliê). Ela não fala.\n• Conversa: três recusas, e Baltazar se levanta e ataca. Aceitou, recebe o ouro, e a coisa some na hora.\n• Leonor só luta se for atacada. A carta dela, a cautela do jazigo ou a notícia de que as crianças estão livres a fazem parar. Ela segura o marido por uma rodada.\nO RELÓGIO é um mímico, e funcionário antigo. Ataca quem encostar nele ou tentar sair sem assinar. Investigação CD 14: os ponteiros são desenhados.",
  ],
  "Quarto de baixo": [
    "Um quarto de casal copiado do lá de cima, com a mesma cama, e de novo um lado afundado e o outro liso. O espelho está virado para a parede.",
    "Arca do casal, destrancada: duas poções de cura, 30 PO e um anel de natação com a etiqueta \"presente de B. para L., não aceito\". Serve na câmara da balança, que é quase toda água.\nO espelho: quem o desvira vê a câmara da balança como ela está agora, e conta os vultos. São treze.\nSó há a entrada pela contadoria.",
  ],
  "Sala dos penhores": [
    "Nichos cavados na parede, onze deles, e em cada um um vidro aceso. Não cochicham, como os do sótão. Estes respiram. Embaixo de cada um há um número e um nome.",
    "São os penhores nº 1 a 11. A lista está na folha \"Os treze penhores\". Cada um é uma peça: pegue-a e dê a quem a levar.\nO nº 7 é a voz de Rute. Perto dele dá para ouvi-la cantarolar.\nTirar um vidro daqui não dispara nada. Derrubar, sim: quem levou dano com um vidro na mão testa Destreza CD 10, ou ele quebra. O que estava dentro volta para o dono, menos um pedaço.\nDois caminhos até a balança: a cadeia, à esquerda, e a comporta, à direita.",
  ],
  "Cadeia dos devedores": [
    "Dois lados de celas sem porta, com argolas de ferro na parede. Não precisava de porta: cada cela tem uma tabuleta com o valor da dívida, e o valor sobe enquanto vocês olham.",
    "Num canto da cela comprida, uns ossos seguram uma colher gasta até o cabo. Percepção CD 13, ou seguir o rumo da colher: na cela em frente, do outro lado do corredor, uma pedra foi cavada a vida inteira e sai do lugar. Dá na beirada da câmara da balança.\nO preso fez o túnel e não fugiu: voltou para buscar os outros. Quem levar a colher tem vantagem no primeiro teste na balança.",
  ],
  "Comporta": [
    "O túnel desce e entra na água, preta e parada. Uma grade de ferro fecha a passagem. Atrás dela, longe, uma corrente range devagar, como um balanço.",
    "A água bate no joelho: terreno difícil.\nErguer a comporta: Atletismo CD 18, e faz barulho. Do outro lado há uma roda que a levanta com uma ação. Alguém Pequeno passa por baixo com Acrobacia CD 12.",
  ],
  "Câmara da balança": [
    "O chão é uma balança. Dois pratos de pedra do tamanho de uma carroça, presos por correntes, pendem sobre a água escura, com um travessão entre eles e uma mesa no meio. Na mesa, um livro aberto. O prato da esquerda está no alto, vazio. O da direita está lá embaixo, e não há nada nele. Nada que se veja.",
    "No travessão está o LIVRO-MESTRE. Quando alguém sobe, mostre os treze devedores: capuz, nenhum rosto, uma cautela na mão. Não atacam. O Avalista tira a cartola: \"Como desejam pagar?\"\n\n• DEVOLVER: cada penhor posto no prato vazio chama o dono, que pega o que é seu e some. Com os treze, os pratos se alinham, o livro fica em branco e a casa vira só uma casa. Faltou algum? Para cada um que falta, alguém testa Carisma CD 13 e promete trazê-lo. O Avalista aceita, e vai cobrar.\n• PAGAR: cada personagem sobe no prato e entrega o que escreveu no ateliê. A conta deles fecha. A dos outros, não. Rute segue muda.\n• QUEBRAR: queimar ou roubar o livro liberta todos de uma vez, e acorda O REFUGO, o monte no vão da direita: tudo o que a casa jogou fora em oitenta anos. É um montículo errante. Começa a LIQUIDAÇÃO (notas do cofre).\n\nO Refugo é luta para fugir, não para vencer: 136 PV contra um grupo de 2º nível. Ele não enxerga, só escuta.\nA roda do canto abre a comporta com uma ação.\nMARCO: 3º nível na calçada. Se trouxeram o nº 7, Rute diz os nomes dos filhos. É a última cena. Não tenha pressa.",
  ],
};

export const UNDER_LEAVES: readonly Draft[] = [
  {
    title: "Os treze penhores",
    look: "pergaminho",
    art: "nicho",
    text: "1. O riso de Amâncio, padeiro\n2. O cheiro de chuva, da viúva Eulália\n3. O nome do meio de um soldado\n4. A coragem do sineiro\n5. O caminho de casa, de uma tropeira\n6. O medo do escuro, de um menino que depois se perdeu\n7. A voz de Rute, costureira\n8. A última conversa de um filho com o pai\n9. A mão boa de um entalhador\n10. O gosto do sal\n11. Um primeiro beijo (o dono não quis assinar)\n12. O sono. Emprestado ao berço\n13. A voz da ama. Guardada no cravo",
  },
  { title: "Livro-mestre, última página", look: "pergaminho", text: "Nº 14.\n\nRecebemos de:\n\n\nDemos em troca: a saída.\n\nGarante: O AVALISTA\n\n(O espaço em branco tem exatamente o tamanho dos nomes de vocês.)" },
  { title: "Placa da sala do Avalista", look: "pedra", text: "QUEM GARANTE\nNÃO EMPRESTA\n\nQUEM EMPRESTA\nNÃO ESQUECE\n\nQUEM DEVOLVE\nNÃO DEVE" },
];
