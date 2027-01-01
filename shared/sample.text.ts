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

  /* ---------- Estalagem do Javali Caolho ---------- */
  "Praça da Vila": [
    "Folhas secas varrem o calçamento em volta do poço. À frente, a fachada de enxaimel e telhas de barro ostenta a tabuleta pintada de um javali caolho, e o cheiro de ensopado chega até a estrada. Perto do quadro de avisos, o estalajadeiro conversa baixo com uma mensageira de botas empoeiradas.",
    "O estalajadeiro conta que tonéis e sacas de grão somem da adega há duas semanas sem nenhuma tranca forçada. Persuasão CD 11: ele entrega a chave da cozinha e pede discrição para não assustar os hóspedes.\nNo quadro de avisos está pregado o cartaz de recompensa (30 PO). A mensageira viu gente estranha entrando pelo trigal ao oeste depois da meia-noite.",
  ],
  "Salão da Estalagem": [
    "Fogo vivo na lareira, prateleiras cheias atrás do balcão e bancos gastos de tanto uso. No canto elevado, um pequeno palco vazio espera música; do outro lado, junto a um tonel grande, um alçapão fechado divide o piso de madeira com mesas redondas e castiçais. A taverneira enxuga canecas sem tirar os olhos da porta.",
    "Dois fregueses nas mesas do canto são um bandido e um capanga de olho em quem faz perguntas demais. Intuição CD 13: nenhum dos dois tocou na bebida há meia hora.\nO alçapão atrás do balcão está trancado por dentro (Força CD 14 ou Ferramentas de ladrão CD 13) e leva à adega, mas o caminho mais silencioso é pela cozinha.\nUm dos castiçais do fundo está apagado de propósito: é o sinal de que a casa está cheia.",
  ],
  Cozinha: [
    "Calor de lenha e vapor de caldo. O fogão crepita junto ao caldeirão, e há farinha nos ladrilhos de barro até a porta do leste. O cozinheiro pica cebolas depressa, com cara de quem não dorme há duas noites.",
    "O cozinheiro ouve arranhões atrás da parede de tijolos da adega toda madrugada. Persuasão CD 10: admite que o irmão do estalajadeiro pediu cera de vela dias atrás — o suficiente para tirar o molde de uma chave.\nUm barril de óleo perto da porta pode ser rolado para atrasar quem vier da adega.",
  ],
  Adega: [
    "O ar esfria de repente e cheira a malte azedo e grão mofado. Tonéis pesados alinham-se contra o tijolo úmido; um castiçal aceso treme junto à entrada, enquanto o lampião do fundo está apagado. Entre os caixotes, algo raspa a madeira no escuro.",
    "Dois ratos gigantes e um enxame de ratos roem as sacas derrubadas.\nInvestigação CD 13 na parede de tijolos do leste: argamassa solta disfarça a porta que dá no túnel.\nSe o lampião do fundo for aceso, os ratos recuam para os cantos na primeira rodada.",
  ],
  "Túnel dos Contrabandistas": [
    "Os tijolos acabam e dão lugar a terra batida, lama e teias no teto baixo. Uma tocha fincada na parede ilumina barricadas de madeira apontadas para a entrada, caixotes empilhados e, lá no fundo, um baú limpo ao lado de um monte de moedas e sacas.",
    "Dois homens-rato e um capitão bandido usam o túnel como esconderijo. Estão prontos atrás das barricadas (meia cobertura).\nO baú mais ao sul é um mímico trazido para guardar o saque; o do norte é de verdade e guarda 85 PO e o recibo rasgado.\nCapturar o capitão vivo rende o dobro com a guarda da vila.",
  ],
  "Quartos dos Hóspedes": [
    "Um corredor estreito de madeira separa dois quartos modestos, de camas arrumadas e janelas fechadas. No quarto do norte, o castiçal ficou apagado, mas a cadeira está virada para a porta.",
    "Um espião alugou o quarto do norte sob nome falso e observa quem entra na estalagem. Furtividade CD 13 para ouvir pela porta antes que ele note.\nNo baú do quarto: roupas de viagem, um frasco de tinta invisível e o mapa rabiscado das carroças da semana.",
  ],
  Estábulo: [
    "Palha fresca, cheiro de cavalo e arreios pendurados nas vigas de enxaimel. O lampião acima das baias está apagado, mas um fardo de feno no canto mexe de leve, como se alguém prendesse a respiração.",
    "Um bandido de vigia escondeu-se atrás dos fardos para avisar o túnel caso a guarda chegue. Se escapar pela porta da praça, alerta o quintal.\nDebaixo do cocho de água há um saco escondido com três adagas e 25 PO.",
  ],
  "Quintal e Trigal": [
    "Nos fundos da estalagem, o calçamento vira terra úmida, mato alto e um trigal dourado que balança com o vento de outono. Árvores velhas fecham a cerca viva, e pegadas de botas afundam na lama perto do muro de pedra.",
    "Um batedor vigia o trigal ao oeste, e um mastim ronda o beco atrás dos estábulos.\nSobrevivência CD 12 nas pegadas da lama: seguem até a rocha do nordeste, onde uma chaminé de ventilação sobe do túnel dos contrabandistas.",
  ],

  /* ---------- Forja de Cinza e Ferro ---------- */
  "Patamar das Cinzas": [
    "Brasas sobem das fendas do basalto e se apagam no ar seco. Uma vagoneta carregada de minério parou sobre os trilhos diante do portão de obsidiana. Junto à fogueira, um ferreiro e uma mineira anões limpam a fuligem do rosto enquanto escutam um compasso lento de marteladas vindo de dentro da montanha.",
    "O ferreiro e a mineira fugiram quando um veio profundo rompeu numa câmara de fogo. Contam que o engenhoqueiro da guilda ficou preso na Casa das Engrenagens.\nAs fendas incandescentes ao redor queimam quem pisar nelas (1d6 de fogo).\nOs anões sabem que as duas alavancas do norte travam a ponte sobre o magma.",
  ],
  "Galeria dos Trilhos": [
    "O túnel de pedra e basalto cheira a enxofre. Os trilhos seguem retos para o leste, interrompidos por uma vagoneta tombada e fileiras de estalagmites onde brilham veios de minério. Uma única tocha arde perto da bifurcação.",
    "Dois duergars vasculham os veios de minério enquanto dois mephits de magma se escondem atrás das pedras.\nDuas armadilhas de espinhos no chão da galeria (Percepção CD 13; Destreza CD 12 ou 2d4 perfurante).\nOs duergars não são aliados das criaturas de fogo: se alguém provocar barulho para o leste, recuam.",
  ],
  "Casa das Engrenagens": [
    "Grades metálicas vibram sob os pés. Três engrenagens gigantes giram devagar, puxando correntes grossas entre duas alavancas de ferro e uma pedra rúnica acesa. No canto, atrás de uma roda parada, um gnomo de óculos acena pedindo silêncio.",
    "O engenhoqueiro sobreviveu se escondendo entre as máquinas. Um duergar e um magmin disputam as peças soltas, e a estátua do canto leste é uma gárgula imóvel.\nVirar as duas alavancas (Força CD 13 cada) recolhe parte das grades ou desacelera o fole da câmara de fundição.\nHá uma armadilha de espinhos diante da saída sul.",
  ],
  "Salão das Bigornas": [
    "Duas bigornas enormes encaram um estrado de pedra onde uma fornalha ruge de calor e a outra está fria. Foles, tinas de água fumegante, pilhas de lingotes e suportes cheios de lâminas recém-temperadas alinham-se nas paredes. Perto do canto, um conjunto de placas de metal reflete o clarão do fogo.",
    "Dois azeres batem armas sem descanso sob a ordem antiga da forja. A armadura no canto sudoeste é animada e protege as bigornas.\nSe alguém exibir a inscrição da pedra rúnica e acender a terceira runa sem atacar, os azeres param de lutar e aceitam negociar.\nMergulhar uma arma comum na tina de têmpera encantada dá +1 de dano de fogo por um minuto (uma vez por arma).",
  ],
  "Ponte sobre o Magma": [
    "O calor bate no rosto como uma porta de forno. Uma passarela larga de grade metálica atravessa um rio lento de lava e brasas vivas, iluminada por uma tocha acesa de um lado e outra apagada do outro. O metal estala a cada passo.",
    "Dois cães infernais patrulham a cabeceira leste da ponte e atacam quem cruzar sem cobertura.\nQualquer criatura empurrada para fora da grade cai na lava (4d10 de fogo por rodada).\nAcender a tocha do leste revela os sulcos onde o minério escorre até a câmara seguinte.",
  ],
  "Câmara de Fundição": [
    "Um poço de magma cercado por grades sustenta dois cadinhos de ferro: um transborda metal líquido incandescente; o outro esfriou em cinza dura. O barulho da fornalha ao norte abafa os passos, e faíscas dançam no teto alto.",
    "Uma salamandra comanda a fundição junto de um azer e um magmin.\nDerrubar o cadinho aceso (Força CD 16) derrama metal derretido num raio de 3 m (3d6 de fogo, Destreza CD 13 metade) e força a salamandra a recuar.\nNa pilha de lingotes ao sul há duas barras de prata pura (50 PO cada).",
  ],
  "Cofre das Runas": [
    "O ar aqui é mais limpo, cortado por um zumbido grave que vem dos cristais e do piso arcano elevado. Sobre o estrado, um altar ladeado por duas pedras rúnicas — uma acesa, outra apagada. Ao fundo, lingotes, moedas e um baú fechado esperam sob a poeira.",
    "Um elemental da terra repousa fundido ao piso de pedra perto do tesouro, e o baú ao sul é um mímico.\nAcender a pedra rúnica apagada (Arcanismo CD 13 ou toque de fogo mágico) cumpre a inscrição da bigorna-mãe e faz o elemental obedecer por uma hora.\nNo baú verdadeiro há 180 PO e um martelo de guerra +1.",
  ],
  "Fendas de Obsidiana": [
    "Fora das muralhas negras, o chão de basalto e cinza desaba em fendas incandescentes e abismos sem fundo. Estalagmites pontiagudas guardam veios metálicos onde pontinhos alaranjados se movem devagar na penumbra.",
    "Dois besouros de fogo gigantes se alimentam do calor nas fendas ao norte e ao sul do patamar.\nEscalar o basalto até o alto das rochas (Atletismo CD 13) dá vista para o fumo que escapa pelas chaminés da fundição.",
  ],

  /* ---------- Santuário das Areias Esquecidas ---------- */
  "Oásis da Caravana": [
    "A água clara do oásis corta a areia dourada à sombra de coqueiros e cactos. Duas tendas listradas cercam uma fogueira baixa, onde uma comerciante e uma batedora observam a calçada de arenito que sobe até os muros altos do santuário. Ao lado do caminho, uma placa torta avisa sobre a areia lisa demais.",
    "A comerciante paga 100 PO pelo selo solar da cripta; a batedora oferece suas anotações sobre o pátio se o grupo dividir o que achar.\nAs manchas lisas de areia ao sul e ao norte são areia movediça (Força CD 12 para sair sem afundar).\nNão há vigias no portão, mas a batedora jura que a estátua do pátio se mexeu ontem.",
  ],
  "Pátio dos Obeliscos": [
    "O sol bate forte nas lajes de arenito. Dois obeliscos altos emolduram uma bacia seca e um disco de bronze polido que aponta para o leste. Piras sagradas queimam em silêncio diante de duas estátuas de esfinge voltadas uma para a outra.",
    "A esfinge do sul é uma gárgula imóvel, e dois mephits de poeira se escondem atrás dos obeliscos.\nEncher a bacia ritual com água do oásis (ou magia) limpa o disco solar e gira um feixe de luz que destranca o ferrolho interno da porta leste sem barulho.\nReligião CD 12 nos obeliscos: contam o aviso gravado nos selos da cripta.",
  ],
  "Galeria das Serpentes": [
    "O corredor esfria na penumbra. Teias pendem sobre canais de líquido verde-amarelado que correm rentes às paredes, enquanto duas estátuas de serpente encaram uma bacia de pedra. Um incensário solta fumaça doce; o outro está apagado.",
    "Duas cobras venenosas gigantes e um basilisco usam a galeria como ninho.\nOs canais laterais são de ácido (2d6 ao cair). Uma armadilha de espinhos guarda a passagem sul (Percepção CD 14).\nA porta escondida a leste liga direto à Câmara das Urnas, contornando o salão central.",
  ],
  "Salão do Disco Solar": [
    "Um mosaico dourado ergue-se no centro da sala, cercado por discos de bronze e piras — uma acesa, outra apagada. Uma sacerdotisa de vestes empoeiradas reza de costas perto da saída, enquanto velas e pilhas de ossos ocupam os cantos.",
    "A sacerdotisa é prisioneira forçada de um fanático de culto e dois acólitos que preparam o ritual para despertar a tumba. Uma das pilhas de ossos ao sul é um esqueleto pronto para erguer.\nSe libertada, a sacerdotisa cura o grupo (Palavra curativa) e explica como alinhar os três discos solares para enfraquecer o guardião da cripta.",
  ],
  "Câmara das Urnas": [
    "Lajes escuras de cripta e teias grossas cobrem fileiras de urnas funerárias pintadas de ouro. Um incensário apagado pende no meio do salão, e contra a parede do fundo repousam um caixão de madeira e um baú antigo.",
    "Dois enxames de besouros saem das urnas se alguém as quebrar sem derramar água antes, e uma sombra espreita no breu ao sul.\nO baú ao sul é um mímico; o baú do norte guarda 90 PO e duas poções de cura.\nUm dos vasos perto da parede norte contém óleo perfumado para acender as piras apagadas.",
  ],
  "Ossário Soterrado": [
    "O piso desaparece sob camadas de ossos antigos. Caixões encostados às paredes dividem espaço com urnas rachadas e um incensário frio. Da porta do leste sopra um vento seco com cheiro de mirra velha.",
    "Um carniçal e um esqueleto de minotauro guardam a passagem baixa para a cripta.\nTerreno difícil nos quadrados de ossário para quem correr sem cautela.\nFurtividade CD 13 permite alcançar a porta leste enquanto o carniçal remexe os caixões do canto oeste.",
  ],
  "Cripta do Faraó": [
    "Lajes frias cercam um estrado arcano onde repousa um sarcófago dourado, guardado por um segundo túmulo ao sul e uma estátua de serpente. Uma pira arde sozinha diante do altar, e junto à parede do fundo brilha um monte de oferendas e urnas lacradas.",
    "Uma múmia dorme no sarcófago principal, vigiada por um inumano ao sul e um esqueleto escondido na pilha de ossos.\nSe os três discos solares do templo foram alinhados, a pira apagada se acende sozinha e a múmia perde a resistência na primeira rodada.\nNo tesouro há o selo solar prometido à comerciante e 220 PO em peças antigas.",
  ],
  "Dunas e Espinheiros": [
    "Além das muralhas de arenito, o vento apaga qualquer trilha. Dunas altas, moitas de espinheiros e manchas de areia lisa demais cercam um obelisco caído pela metade e um pequeno pátio arruinado ao sul.",
    "Dois chacais rondam as rochas do norte, e um escorpião gigante caça perto dos espinheiros a oeste.\nQuem pisar nos espinheiros leva 1d4 perfurante; a areia movediça segura quem não passar em Força CD 12.\nSobrevivência CD 12 perto do obelisco revela a fresta aberta no muro sul do pátio arruinado.",
  ],
};

/** As folhas que o roteiro pede, já escritas. Nenhuma começa à vista. */
export const LEAVES: Record<"mina" | "naufragio" | "palacio" | "estalagem" | "forja" | "templo", readonly Draft[]> = {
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
  estalagem: [
    { title: "Cartaz no quadro da praça", look: "cartaz", art: "quadroavisos", text: "PROCURAM-SE LADRÕES DA ADEGA\n\nSumiram quatro tonéis de cevada e três sacas de trigo sem arrombar uma porta.\n\n30 peças de ouro por pista certa.\n60 pelo bando entregue à guarda.\n\nProcurar o dono do Javali Caolho." },
    { title: "Recibo rasgado da adega", look: "carta", text: "...duas barras de cera virgem\n...um frasco de tinta que some no claro\n...entrega pela chaminé velha do trigal,\nsempre depois da troca do sino.\n\nO javali não apaga o castiçal à toa.\n— M." },
  ],
  forja: [
    { title: "Ordem da guilda dos ferreiros", look: "pergaminho", art: "fornalha", text: "Ao mestre da Forja de Cinza e Ferro,\n\nNão apaguem o cadinho norte até o último lote sair. Se o veio do leste rachar de novo, travem a ponte pelas duas alavancas e aguardem a ronda.\n\nOs azeres só respondem ao sinal rúnico — não ergam arma antes de acender a terceira pedra." },
    { title: "Inscrição da pedra rúnica", look: "pedra", art: "runa", text: "UMA ACESA NO EIXO\nUMA ACESA NO COFRE\n\nQUANDO AS DUAS ARDEREM\nA BIGORNA DESCANSARÁ\nE A PEDRA OUVIRÁ" },
  ],
  templo: [
    { title: "Anotações da batedora", look: "pergaminho", art: "esfinge", text: "A água do oásis serve para mais que matar a sede.\n\nO disco de bronze no pátio tem uma canaleta seca na base, e os três apontam para a mesma direção. Também juro que a estátua da esfinge virou a cabeça quando a lua sumiu.\n\nNão pisem na areia lisa demais." },
    { title: "Selos da cripta real", look: "pedra", art: "sarcofago", text: "QUE A ÁGUA DESPERTE O BRONZE\nQUE O BRONZE ALINHE O SOL\nQUE O SOL ACENDA A PIRA\n\nASSIM VOLTARÁ A DORMIR\nAQUELE QUE USA O SELO DOURADO" },
  ],
};
