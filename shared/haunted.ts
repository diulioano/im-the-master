/**
 * A Casa do Penhor em três folhas: a vila, a casa com os quatro andares lado a lado, e o que há embaixo dela.
 * Andar e nível dividem a mesma folha porque só um mapa fica aberto para a mesa, e este grupo se separa.
 * História, nomes e plantas inventados aqui. Os monstros são os do SRD 5.1.
 */
import { HOUSE_LEAVES, HOUSE_SCRIPT, UNDER_LEAVES, UNDER_SCRIPT, VILLAGE_SCRIPT } from "./haunted.text";
import type { Own, Sample } from "./sample";

const drawing = (text: string): string[] => text.trim().split("\n");

/** Uma vassoura não corta: bate. O corpo é o da espada voadora. */
const BROOM: Own = { as: "vassoura", attacks: [{ name: "Cabo", hit: 3, dmg: "1d8+1", type: "concussão", strike: "impacto" }] };

const VILLAGE: Sample = {
  name: "Vila do Fiado",
  about: "Uma vila que fecha as janelas uma noite por ano, e a casa de penhores que só abre nela.",
  rows: drawing(`
''''''''''''''''''''''''''''''''''''''''''''
'ggggh'''''''''hhh''''''ttt'''tttttF'''ggF''
'ghhhggghhhFFFhhhhtttttttttttFFFkkkkkkktttt'
'ghhhggghhhFFFhhhhtttttttttttFFFkkkkkkktttt'
'hhFFFFFFgggFFFhhhtttgggtttFFFttkkkkkkktttt'
'hFFFFFFgggFFFhhhFttgggtttFFFt//kkkkkkk///t'
'FhhhhhhhhhFFFFFFhtttttt/////g//kkkkkkk///g'
'FFhhhhhhhhhFFFFFF/////t/////t//kkkkkkk///g'
'hhhhhgggFFFhhhggg/////t/////t//kkkkkkk///t'
'hhhhhgggFFFhhhggg/////t/////t//kkpppkk///t'
'FFFFFggghhhgggggg:::::g:::::t::kkpppkk:::F'
'FFFFggghhhggggggFddddddddddddddkk#p#kkdddF'
'hhhhggghhhFFFhhhHHHHHHHHHHHHHHHHHHHHHHHHHH'
'hhhhhggghhhFFFHHHHHHHHHHHHHHHHHHHHHHHHHHHH'
'hhFFFgggggghHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH'
'hFFFggggggHHHHHHhddddddddddddddddddddddddt'
'hhFFFgggHHHHHHhhhgggtttFFFtttttttttttttttt'
'hFFFggHHHHHHhhhhFggtttFFFt//////tttttttttt'
'hhhhHHHHHHhhhhFFFt//////tt//////gg//////tt'
'hHHHHHHHhhhhhhFFFt//////tt//////gg//////tt'
'HHHHHHgggggggghhht//////tt//////tt//////tg'
'HHHHhggggggggghhht::::::tt::::::tt::::::tg'
'HhhhhggghhhhhhFFFtttttttttFFFtttFFFttttttt'
'hhhhhggghhhhhhFFFtttttttttFFFtttFFFttttttt'
'''FFggghhhg''''''tttttt'''''''''ttttttttg''
''''''''''''''''''''''''''''''''''''''''''''`),
  heights: { k: "5", "/": "4", ":": "3", "#": "3" },
  raised: [
    [1, 2, 4, 5, 2, "hgF"], [1, 2, 2, 3, 3, "hgF"], [11, 1, 14, 4, 2, "hgF"], [12, 20, 16, 23, 2, "hgF"], [14, 22, 16, 23, 3, "hgF"],
    // O pórtico é mais baixo que a fachada.
    [33, 9, 33, 11, 3, "k"], [37, 9, 37, 11, 3, "k"], [32, 9, 32, 11, 4, "k"], [38, 9, 38, 11, 4, "k"],
  ],
  props: [
    // Estrada
    ["pinheiro", 2, 2], ["pinheiro", 5, 3], ["pinheiro", 8, 2], ["pinheiro", 12, 2], ["pinheiro", 14, 4], ["pinheiro", 3, 6], ["pinheiro", 7, 7], ["pinheiro", 11, 6], ["pinheiro", 2, 11], ["pinheiro", 5, 13],
    ["pinheiro", 9, 10], ["pinheiro", 15, 8], ["pinheiro", 13, 9], ["pinheiro", 2, 16], ["pinheiro", 10, 20], ["pinheiro", 13, 21], ["pinheiro", 15, 18], ["pinheiro", 6, 23], ["pinheiro", 16, 22],
    ["arvoremorta", 4, 9], ["arvoremorta", 12, 12], ["arvoremorta", 8, 22], ["arvoremorta", 3, 14],
    ["tronco", 10, 19], ["pedra", 7, 10], ["pedra", 14, 17], ["placa", 11, 14, { name: "Placa: FIADO, 1 légua" }],
    // Vila
    ["tabuleta", 27, 15, { name: "Taverna Volto Já" }], ["lampiao", 32, 15, false], ["barricada", 20, 11, { name: "Janela pregada" }], ["barricada", 26, 11, { name: "Porta pregada" }],
    ["carroca", 20, 16, { name: "Carroça sem roda" }], ["barril", 25, 20], ["caixote", 25, 21], ["poco", 23, 9, { name: "Poço da vila" }], ["arvoremorta", 29, 8], ["arvoremorta", 21, 4], ["arvoremorta", 26, 23], ["lapide", 20, 23], ["lapide", 22, 23], ["lapide", 24, 23], ["pinheiro", 27, 3],
    // Diante da casa
    ["portaoferro", 35, 11, { name: "Portão da casa de penhores" }], ["porta", 35, 9, { name: "Porta da frente" }], ["lampiao", 34, 9, false], ["lampiao", 36, 9, false], ["placa", 33, 12, { name: "Tabuleta: uma mão aberta" }],
    ["barricada", 31, 11, { name: "Casa vizinha, pregada" }], ["barricada", 40, 11, { name: "Casa vizinha, pregada" }], ["arvoremorta", 42, 9], ["arvoremorta", 34, 19], ["arvoremorta", 41, 21],
  ],
  foes: [],
  folk: [
    ["menina", 31, 13, { name: "Inês" }], ["menino", 32, 14, { name: "Tomé" }],
    ["cavalheiro", 41, 13, { name: "O Avalista", hidden: true }],
  ],
  rooms: [
    ["Estrada na mata", [[0, 0, 16, 25]]],
    ["Rua do Fiado", [[17, 0, 29, 25]]],
    ["Diante da casa", [[30, 0, 43, 25]]],
  ],
  dark: { rooms: [], terrain: "" },
  weather: "folhas",
  sounds: ["vento"],
  script: VILLAGE_SCRIPT,
  leaves: [],
};

/** Em cima, o terceiro andar e o sótão; embaixo, o térreo e o segundo, como num corte da casa. */
const HOUSE: Sample = {
  name: "Casa do Penhor: os quatro andares",
  about: "A loja, a sala de leilão, os quartos de quem morava em cima e um sótão de coisas que ninguém veio buscar.",
  rows: drawing(`
kkkJJkkkkJJkkkkk#####...kkkJkkkkkkkkkkkkk....
k,,,,,,,,,,,,,,kmmmm#...k,,,,,|,,,,,,,,,k....
k,,,,,,,,,,,,,,kmmmm#...k,,,,T|,,,,,,,,,k....
k,,,,,,,,,,,,,,kmmmm#...k,,,,,|,,,,,,,,,k....
k,,,,,,,,,,,,,,kk,kkk...k,,,,,|T,,,,,,,Tk....
k,,,,,,,,,,,,,,,,,,,k...kT,,,,|,,,,,,,,,k....
k,,,,,,,,,,,,,,,,,,,k...k,,,,T|,,,,,,,,,k....
k,,,,,,,,,,,,,,,,,,,k...k||||,|||||,|||||kkkk
kkkk|||,|||,||,,,,,,k...kT,T|T,,,,,,,,,,,,,Tk
kkkk,,,,,|,,,|,,,,,,k...k,,,,,,,,,,,,,,,,,,,k
kkkk,,,,,|,,,|,,,,,,k...kT,,|T,,,,,,,,,,,,,,k
k||||,|,,|||||||||||k...k|||||,||||,,,,,,,,,k
k,,,,,|,,,,,,<<<<<<<k...k,,,,,,,,,|,,,,,||,|k
k,,,,,|,,,,,,<<<<<<<k...k,,,,,,,,,|,,,,,|,,,k
k,,,,,|,,,,,,<<xx<<<k...k,,,,,,,,,|,,,,,|,,,k
k||||||,,,,,,<<xx<<<k...k,,,,,,,,,|,,,,,|BBBk
k,,,,,,,,,,,,<<<<<<<k...k,,,,,,,,,|,,,,,|BBBk
k,,,,,|,,,,,,<<<<<<<k...k,,,,,,,,,||,|||||||k
k||||||,||,|||||||||k...k,,,,,,,,,|T,,,,,,,Tk
k,,,,,|,,|TTBBBBBBBBk...k,,,,,,,,,|,,,,,,,,,k
k,,,,,|,,||,||||||||k...kT,,,,,,,T|,,,,,,,,,k
k,,,,,,,,,,,,,,,,,,,k...kkkkkkkkkkk,,,,,,,,,k
kkkkkkk,,,,,,,,,,,,,k.............k,,,,,,,,,k
#mmmmmk,,,,,,,,,,,,,k.............k,,,,,,,,,k
#mmmmm,,,,,,,,,,,,,,k.............kkkkJJJkkkk
#mmmmmk,,,,,,,,,,,,,k........................
######kkkJJkkkkkJJkkk........................
.............................................
.............................................
kkkJkkJkkJkkkkkJJkkkk...kkkJJkkJJkkkkkkkkkkkk
k===========|mmmmmmmk...k===========|mmmmmmmk
k===========|mmmmmmmk...k============mmmmmmmk
k===========|||m||||k...k===========||||||||k
J===========|+++++++k...J===========|mmmmmmmk
k===========|+++++++k...k===========|mmmmmmmk
k===========|+++++++k...k===========|mmmmmmmk
k===========|+++++++k...k===========|mmmmmmmk
kkkk==||||=||+++++++k...kkkk====|||||mmmmmmmk
kkkk==|mm|==|+++++++k...kkkk====|mmm|mmmmmmmk
kkkk==|mm|===+++++++k...kkkk====|mmmmmmmmmmmk
k||||=||m|==||||||||k...k||||=|||||||||m||||k
k============<<<<<<<k...k==========cc<<<<<<<k
k==============<<<<<k...k==========cc<<<<<<<k
k==cccccccccc====<<<k...k==========cc<<xx<<<k
k==cccccccccc====<<<k...k==========cc<<xx<<<k
k==============<<<<<k...k==========cc<<<<<<<k
k============<<<<<<<k...k==========cc<<<<<<<k
k||=|||||=||||||||||k...k||||||=||||||||||||k
k======|============k...k===================k
k===================k...k===================k
k======|============k...k===================k
k======|============k...k===================k
kkk=kkkk============k...k===================k
kpppppp|============k...k===================k
kpppppp|============k...k===================k
kk#p#kkkkkJJkkkkJJkkk...kkkJJkkkkkJJkkkkkJJkk
'''''''''''''''''''''........................
'''''''''''''''''''''........................`),
  heights: { k: "3", "|": "3", J: "3", "#": "3", x: "0" },
  raised: [
    // Térreo para o segundo: sobe encostada na parede, de baixo para cima.
    [13, 46, 14, 46, 1, "<"], [15, 45, 19, 46, 2, "<"], [17, 43, 19, 44, 3, "<"], [13, 41, 19, 42, 4, "<"],
    // Segundo: metade desce, metade sobe. Na sala de leilão, o estrado.
    [41, 44, 43, 46, 0, "<"], [39, 41, 40, 42, 2, "<"], [41, 41, 43, 43, 3, "<"], [25, 48, 28, 54, 2, "="],
    // Terceiro: a boca da escada.
    [15, 12, 19, 13, 0, "<"], [17, 14, 19, 15, 0, "<"],
    // Do terceiro para o sótão.
    [14, 19, 16, 19, 2, "B"], [17, 19, 19, 19, 3, "B"], [41, 15, 43, 16, 0, "B"],
  ],
  stairs: [[14, 41, 42, 45], [42, 43, 18, 14], [18, 19, 42, 16]],
  props: [
    // Pórtico e vestíbulo
    ["portaoferro", 3, 55, { name: "Portão da casa de penhores" }], ["lampiao", 1, 53, false], ["lampiao", 6, 53, false],
    ["porta", 3, 52, { name: "Porta da frente" }], ["escrivaninha", 1, 50, { name: "Mesa com o livro de entrada" }], ["quadro", 1, 48, { name: "Quadro das condições da casa" }], ["banqueta", 5, 51],
    ["porta", 7, 49, { name: "Porta de vidro: LOJA" }],
    // Loja de penhores
    ["balcao", 12, 49, { name: "Balcão da loja" }], ["balcao", 12, 50, { name: "Balcão da loja" }], ["balcao", 12, 51, { name: "Balcão da loja" }], ["balcao", 12, 52, { name: "Balcão da loja" }],
    ["loboempalhado", 9, 54, { name: "Lobo empalhado, nº 88" }], ["relogio", 11, 48, { name: "Relógio parado, nº 61" }], ["armadura", 19, 48, { name: "Armadura de um cavaleiro, nº 12" }], ["harpa", 17, 48, { name: "Harpa sem cordas, nº 40" }],
    ["estante", 15, 48, { name: "Estante de etiquetas" }], ["prateleira", 14, 54, { name: "Prateleira de panelas e sapatos" }], ["prateleira", 16, 54, { name: "Prateleira de anéis falsos" }], ["banqueta", 14, 50, { name: "Banco do avaliador" }], ["lareira", 19, 50, false], ["lustre", 10, 51, false],
    ["alcapao", 18, 53, { name: "Alçapão do estoque" }],
    // Salão de entrada e guarda-sombras
    ["porta", 3, 47], ["porta", 9, 47], ["lareira", 1, 43, false], ["quadro", 1, 42, { name: "Baltazar e Leonor Quaresma" }], ["lampiao", 6, 41, false], ["lampiao", 12, 46, false], ["vaso", 1, 46],
    ["porta", 8, 40], ["manequim", 7, 38, { name: "Cabide sem casaco" }],
    // Cozinha e despensa
    ["porta", 12, 39], ["porta", 15, 32], ["fogao", 18, 33, { lit: false, name: "Fogão de lenha" }], ["mesa", 16, 36, { name: "Mesa da cozinha" }], ["prateleira", 14, 33, { name: "Louça com etiqueta" }], ["montacargas", 19, 39], ["barril", 19, 35],
    ["prateleira", 13, 30, { name: "Potes de biscoito" }], ["prateleira", 18, 30, { name: "Potes vazios" }], ["barril", 19, 31], ["caixote", 13, 31],
    // Sala de espera
    ["porta", 5, 40], ["porta", 10, 37], ["cadeira", 2, 33], ["cadeira", 4, 33], ["cadeira", 6, 33], ["cadeira", 8, 33], ["cadeira", 2, 35], ["cadeira", 4, 35], ["cadeira", 6, 35], ["cadeira", 8, 35],
    ["lareira", 1, 31, false], ["relogio", 4, 30, { name: "Relógio sem ponteiro" }], ["quadro", 7, 30, { name: "Painel da senha: 14" }], ["mesaredonda", 10, 34, { name: "Mesinha com jarro e copos" }], ["lustre", 6, 31, false],
    // Salão de cima
    ["lareira", 25, 43, false], ["quadro", 25, 42, { name: "Retrato de duas crianças e um cachorro" }], ["lampiao", 33, 41, false], ["lampiao", 26, 46, false], ["vaso", 28, 41], ["estatua", 32, 46, { name: "Busto comprado a metro" }], ["tapecaria", 29, 41, { name: "Tapeçaria: a mão aberta" }],
    // Quarto dos avaliadores e rouparia
    ["porta", 39, 40], ["cama", 38, 33], ["cama", 41, 33], ["bau", 38, 35, { name: "Arca com um par de botas" }], ["bau", 41, 35, { name: "Arca vazia" }], ["montacargas", 43, 39],
    ["porta", 36, 39], ["manequim", 33, 38, { name: "Uniforme de cobrador" }],
    // Escritório
    ["porta", 29, 40], ["lareira", 25, 33, false], ["escrivaninha", 28, 33, { name: "Escrivaninha de Baltazar" }], ["cadeira", 28, 32], ["cadeira", 25, 36, { name: "Poltrona" }], ["globo", 26, 30],
    ["estante", 31, 30, { name: "Livros-caixa" }], ["estante", 32, 30, { name: "Livros-caixa" }], ["estante", 33, 30, { name: "Livros-caixa" }], ["estante", 34, 30, { name: "Livros-caixa" }], ["estante", 35, 30, { name: "Livros-caixa" }], ["estante", 35, 34, { name: "Livros-caixa" }], ["estante", 35, 35, { name: "Livros-caixa" }], ["escada", 33, 31, { name: "Escada de biblioteca" }],
    ["porta", 36, 31, { name: "Porta do cofre, forrada de livros", hidden: true }],
    // Cofre
    ["caracol", 42, 30], ["bauaberto", 38, 30, { name: "Arca de moedas" }], ["estante", 40, 30, { name: "Gavetas numeradas" }],
    // Sala de leilão: o estrado de um lado, a plateia do outro
    ["porta", 31, 47], ["cravo", 26, 53], ["banqueta", 27, 54], ["escrivaninha", 27, 50, { name: "Púlpito do leiloeiro" }], ["lareira", 43, 51, false], ["lustre", 34, 51, false],
    ["cadeira", 32, 49], ["cadeira", 32, 51], ["cadeira", 32, 53], ["cadeira", 35, 49], ["cadeira", 35, 51], ["cadeira", 35, 53], ["cadeira", 38, 49], ["cadeira", 38, 51], ["cadeira", 38, 53], ["tapecaria", 36, 48, { name: "Faixa: TUDO TEM PREÇO" }],
    // Patamar
    ["lampiao", 8, 9, false], ["lampiao", 9, 17, false], ["porta", 10, 18, { name: "Porta do sótão" }],
    // Quarto do casal
    ["porta", 7, 8], ["camadossel", 8, 1], ["lareira", 1, 3, false], ["cadeira", 2, 1, { name: "Poltrona" }], ["buffet", 12, 1, { name: "Guarda-roupa" }],
    ["espelho", 2, 7, { name: "Penteadeira de Leonor" }], ["cadeira", 3, 7], ["mesaredonda", 17, 8], ["cadeira", 16, 8], ["cadeira", 18, 8], ["montacargas", 19, 10], ["porta", 11, 8], ["porta", 17, 4],
    // Banheiro e depósito
    ["porta", 5, 11], ["banheira", 4, 13], ["fogao", 1, 14, { lit: false, name: "Fogareiro" }], ["barril", 1, 12, { name: "Barril de água" }],
    ["porta", 6, 16], ["prateleira", 2, 16, { name: "Panos e sabão" }], ["prateleira", 4, 16, { name: "Panos e sabão" }],
    // Quarto da ama e quarto do berço
    ["porta", 7, 18], ["cama", 14, 24], ["banqueta", 13, 25, { name: "Mesinha com um caderno" }], ["buffet", 15, 21, { name: "Guarda-roupa" }], ["espelho", 12, 21], ["lareira", 19, 23, false],
    ["porta", 11, 20, { name: "Painel da escada", hidden: true }], ["porta", 6, 21], ["berco", 2, 20], ["porta", 6, 24, { name: "Porta da sacada" }],
    // Sótão: vidros, coisas cobertas e etiquetas
    ["porta", 42, 12], ["porta", 36, 17], ["prateleira", 36, 20, { name: "Vidros que cochicham" }], ["prateleira", 38, 20, { name: "Vidros que cochicham" }], ["prateleira", 41, 20, { name: "Vidros que cochicham" }], ["prateleira", 36, 23, { name: "Vidros vazios" }], ["prateleira", 41, 23, { name: "Vidros vazios" }], ["banqueta", 39, 22], ["escada", 43, 19, { name: "Escada de mão" }],
    ["porta", 30, 11], ["moveiscobertos", 26, 13], ["moveiscobertos", 29, 14], ["moveiscobertos", 32, 13], ["moveiscobertos", 27, 16], ["moveiscobertos", 30, 17], ["moveiscobertos", 32, 19], ["moveiscobertos", 28, 19], ["manequim", 32, 16], ["espelho", 25, 18, { name: "Espelho coberto" }], ["bau", 25, 16, { name: "Arca nº 200" }],
    ["porta", 29, 7], ["escrivaninha", 26, 2, { name: "Mesa das etiquetas" }], ["banqueta", 26, 3], ["estante", 25, 1, { name: "Carretéis de barbante" }], ["fogao", 25, 6, { lit: false, name: "Fogareiro da cola" }],
    // Quarto das crianças e o esconderijo
    ["porta", 35, 7], ["cama", 31, 1, { name: "Cama de criança" }], ["cama", 39, 1, { name: "Cama de criança" }], ["casadeboneca", 33, 5], ["baubrinquedos", 37, 5], ["ossinhos", 35, 5, { name: "Tostão" }],
    ["porta", 28, 9, { name: "Tábua solta", hidden: true }], ["balcao", 26, 9, { name: "Lojinha de brinquedo" }],
    // Quando a casa entra em liquidação: o mestre mostra estas na fuga.
    ["foices", 9, 46, { hidden: true }], ["foices", 8, 49, { hidden: true }], ["foices", 3, 51, { hidden: true }], ["foices", 15, 51, { hidden: true }],
  ],
  foes: [
    ["animated-armor", 9, 13, { as: "armadura", name: "O Porteiro" }],
    ["flying-sword", 1, 17, BROOM],
    ["specter", 9, 23, { name: "Ama Zulmira", look: "ama" }],
    ["ghost", 34, 3, { name: "Clara", look: "meninafantasma" }], ["ghost", 36, 3, { name: "Bento", look: "meninofantasma" }],
    // Saem das paredes na liquidação.
    ["swarm-of-rats", 15, 53], ["swarm-of-rats", 5, 44], ["swarm-of-rats", 9, 50],
  ],
  folk: [["menina", 5, 54, { name: "Inês", hidden: true }], ["menino", 4, 54, { name: "Tomé", hidden: true }]],
  rooms: [
    ["Pórtico", [[0, 52, 7, 55], [0, 56, 20, 57]]],
    ["Vestíbulo", [[0, 47, 7, 52]]],
    ["Loja de penhores", [[7, 47, 20, 55]]],
    ["Salão de entrada", [[0, 40, 20, 47], [9, 37, 12, 40]]],
    ["Guarda-sombras", [[6, 37, 9, 40]]],
    ["Cozinha", [[12, 32, 20, 40]]],
    ["Despensa", [[12, 29, 20, 32]]],
    ["Sala de espera", [[0, 29, 12, 37], [0, 37, 6, 40]]],
    ["Salão de cima", [[24, 40, 44, 47]]],
    ["Quarto dos avaliadores", [[36, 32, 44, 40]]],
    ["Rouparia", [[32, 37, 36, 40]]],
    ["Escritório", [[24, 29, 36, 37], [24, 37, 32, 40]]],
    ["Cofre", [[36, 29, 44, 32]]],
    ["Sala de leilão", [[24, 47, 44, 55]]],
    ["Patamar", [[0, 8, 9, 11], [6, 11, 20, 18]]],
    ["Quarto do casal", [[0, 0, 15, 8], [15, 4, 20, 11], [13, 8, 20, 11]]],
    ["Closet", [[9, 8, 13, 11]]],
    ["Sacada dos fundos", [[15, 0, 20, 4]]],
    ["Banheiro", [[0, 11, 6, 15]]],
    ["Depósito", [[0, 15, 6, 18]]],
    ["Quarto da ama", [[6, 18, 9, 21], [6, 20, 20, 26]]],
    ["Quarto do berço", [[0, 18, 6, 22]]],
    ["Sacada da frente", [[0, 22, 6, 26]]],
    ["Escada do sótão", [[9, 18, 20, 20], [40, 12, 44, 17]]],
    ["Corredor do sótão", [[28, 7, 44, 12], [34, 11, 40, 17]]],
    ["Sala dos vidros", [[34, 17, 44, 24]]],
    ["Coisas sem dono", [[24, 11, 34, 21]]],
    ["Ateliê das etiquetas", [[24, 0, 30, 7]]],
    ["Quarto das crianças", [[30, 0, 40, 7]]],
    ["Esconderijo", [[24, 7, 28, 11]]],
  ],
  dark: {
    rooms: [
      "Vestíbulo", "Loja de penhores", "Salão de entrada", "Guarda-sombras", "Cozinha", "Despensa", "Sala de espera", "Salão de cima", "Quarto dos avaliadores", "Rouparia", "Escritório", "Cofre", "Sala de leilão",
      "Patamar", "Quarto do casal", "Closet", "Banheiro", "Depósito", "Quarto da ama", "Quarto do berço", "Escada do sótão", "Corredor do sótão", "Sala dos vidros", "Coisas sem dono", "Ateliê das etiquetas", "Quarto das crianças", "Esconderijo",
    ],
    terrain: "=,m+cB<Tx",
  },
  sounds: ["vento"],
  script: HOUSE_SCRIPT,
  leaves: HOUSE_LEAVES,
};

/** Os dois níveis na mesma folha: o de baixo fica no canto esquerdo, depois da escada comprida. */
const UNDER: Sample = {
  name: "Casa do Penhor: o subsolo",
  about: "Túneis de barro, a cadeia dos devedores, treze coisas que ninguém devia ter vendido e uma balança do tamanho de uma sala.",
  rows: drawing(`
......................{{{{{{{{{...........{{{{{{{{{{{.......
......................{}}}}}}}{{{{{{{{{{..{}}{}}}}}}{.......
.................{{{{{{}}}}}}}}}}}}}}}}{..{}}}}}}}}}{.......
.................{}}}}}}}}}}}}}}}}}}}}}{{{{}}{}}}}}}{.......
.................{}}}}}}}}}}}}{{{{{{{}}}}}}}}{}}}}}}{.......
.....{{{{{{{{{{{{{}}{{{}}}}}}}{.{{{{{}}}}}}}}{}}}}}}{.......
.....{}}}}{{}}}}{{}}{}}}}}}}}}{{{BB}}}}{{{{}}{}}}}}}{.......
.....{}}}}{{}}}}{{}}{}}}}}}}}}}}{BB}}}}{..{}}{}}}}}}{.......
.....{}}}}{{}}}}{{}}{{{}}}}}}}}}{{{{{}}{..{}}{}}}}}}{.......
.....{{}{{{{{}{{{{}}{}}}}}}}}}{{{...{}}{..{{{{{{{{{{{.......
.....{}}}}}}}}}}}}}}{}}{{}}}{{{.....{}}{..{}}{}}}}}}{.......
{{{{{{}}}}}}}}}}}}}}{{{{{}}}{.......{}}{..{}}}}}}}}}{.......
{}}}}{}}}}}}}}}}}{{{{...{{{{{{{{{{{{{}}{{{{}}{}}}}}}{.......
{}}}}{}}}}}}}}}}}{........{}}}}}}{}}{}}}}}}}}{}}}}}}{.......
{}}}}}}}}}}}}}}}}{........{}}}}}}}}}{}}}}}}}}{}}}}}}{.......
{}}}}{}}}}}}}}}}}{........{}}}}}}{}}{}}{{{{}}{}}}}}}{.......
{{{{{{}}}}}}}}}}}{{{{.....{}}}}}}{}}}}}{..{}}{}}}}}}{.......
.....{}}}}}}}}}}}}}}{.....{}}}}}}{}}{}}{..{}}{}}}}}}{.......
.....{}}}}}}}}}}}}}}{.....{}}}}}}{}}{}}{..{{{{{{{{{{{.......
.....{{}{{{{{}{{{{}}{.....{}}}}}}{}}{}}{....................
.....{}}}}}}}}}}{{}}{.....{{{{{{{{{{{}}{....................
.....{}}}}}}}}}}{{}}{{{{{{{{{{{{{{{{{}}{{{{{{{..............
.....{}}}}}}}}}}{{}}}}}}}}}}}}}}}}}}}}}}}}}}}{....{{{{......
.....{{{{{{{{{{{{{}}}}}}}}}}}}}}}}}}}}}}}}}}}{....{BB{......
.................{{{{{{{}}{{{{{{{{{{}}}}}}}}}{{{{.{BB{......
.......................{}}{........{}}}}}}}}}}}}{{{BB{......
......{{{{{{{{{{{......{}}{........{}}}}}}}}}}}}}}}BB{......
......{}{}{}{}{}{{{....{}}{........{}}}}}}}}}{{{{{{BB{......
.{{{{{{}}}}}}}}}}}{....{}}{........{}}}}}}}}}{....{BB{......
.{}}}}}}}}}}}}}}}{{....{}}{........{{}}{{{{{{{.{{{{}{{{{{{..
.{}}}}}}}}}}}}}}}}{....{}}{.........{}}{.......{}}}}}}}}}{..
.{BB{{{}}}}}}}}}}{{....{}}{{{{{{{{{{{}}{{{{{{{{{}}}}}}}}}{..
.{BB{{}}}}}}}}}}}}{....{}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}{..
.{BB{{{}}}}}}}}}}{{....{}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}{{{
.{BB{.{}}{}{}{{}}{.....{}}{{{{{{{{{{{}}{{{{{{{{{}}}}}}}}}}}{
.{BB{{{}}{{{{{{}}{.....{BB{.........{}}{.......{}}}}}}}}}}}{
.{{{{{{}}{....{}}{.....{BB{.........{}}{.......{}}}}}}}}}}}{
....{{}}}{....{}}{.....{BB{.........{}}{.......{}}}}}}}}}}}{
{{{{{{}}}{{{{.{}}{.....{BB{.........{}}{.......{}}}}}}}}}{{{
{}}}}}}}}}}}{.{>>{.....{{{{.........{}}{.......{}}}}}}}}}{..
{}}}}{}}}{}}{.{>>{..................{}}{.......{}}}}}}}}}{..
{{{{{{}}}{{{{.{>>{..................{}}{{{{{{{{{}}}}}}}}}{..
{}}}}}}}}}}}kkk>kkkkkkkkkkkkkkk.....{{}}}}}}}}}{{}}{{{{{{{..
{}}}}{}}}{}}kpp>>pppppppppppppk......{}}}}}}}}}{{}}{........
{{{{{{}}}{{{kpp>>pppppppppppppk......{}}}}}}}}}{{}}{........
{}}}}{}}}{}}kpp>>>>>>>>>>>>>ppk......{}}}}}}}}}{}}}{........
{}}}}{}}}{}}kpp>>>>>>>>>>>>>ppk{{{{{.{}}}}}}}}}}}}}{........
{}}}}}}}}}}}}ppp>>>>>>>>>>>pppk>>>>{.{}}}}}}}}}{}}}{........
{}}}}{}}}{}}kppp;;;>>>>>;;;pppk>>>>{.{}}}}}}}}}{{{{{{{{{{{{{
{}}}}{}}}{}}kpp>;;;>;;;>;;;>>>>>>>>{.{}}}}}}}}}}}}}}}}}}}}}{
{{{{{{}}}{{{kpp>;;;;;;;;;;;>>>>>>>>{.{}}}}}}}}}}}}}}}}}}}}}{
{}}}}}}}}}}}kpp>;;;>;;;>;;;>>>>>>>>{.{{{{{{{{{{{{{{}}}}}}}}{
{}}}}{}}}{}}kpp>;;;>>>>>;;;>ppk>>>>{..............{}}}}}}}}{
{{{{{{}}}{{{kpp>>>>>>>>>>>>>ppk>>>>{..............{}}}}}}}}{
{}}}}}}}}}}}kpp>>>>>>>>>>>>>ppk{{{{{..............{}}}}}}}}{
{}}}}{}}}{}}kpp>>>>>ppp>>>>>ppk...................{}}}}}}}}{
{{{{{{}}}{{{kpppppppppppppppppk...................{}}}}}}}}{
.....{{{{{..kpppppppppppppppppk...................{}}}}}}}}{
............kkkkkkkkkkkkkkkkkkk...................{{{{{{{{{{
............................................................`),
  heights: { "{": "3", k: "4", ">": "0" },
  raised: [
    [33, 6, 34, 7, 2, "B"],
    [24, 37, 25, 38, 0, "B"], [2, 32, 3, 33, 2, "B"], [2, 34, 3, 35, 3, "B"],
    [51, 25, 52, 26, 2, "B"], [51, 23, 52, 24, 3, "B"],
    // Beiradas, degraus, e a balança: os pratos baixos e o travessão mais alto.
    [13, 43, 29, 57, 2, "p"], [15, 47, 15, 48, 1, "p"], [27, 47, 27, 48, 1, "p"], [20, 55, 22, 55, 1, "p"],
    [16, 48, 23, 52, 2, ";"],
  ],
  stairs: [[24, 38, 3, 35]],
  props: [
    // Chegada, arquivo e jazigos
    ["caracol", 33, 6],
    ["porta", 45, 2, { name: "Porta do arquivo" }], ["estante", 47, 1, { name: "Livros-caixa de outro século" }], ["estante", 49, 1, { name: "Livros-caixa de outro século" }], ["estante", 51, 2, { name: "Livros-caixa de outro século" }], ["estante", 47, 5, { name: "Cautelas em maços" }], ["estante", 49, 5, { name: "Cautelas em maços" }], ["escada", 51, 7, { name: "Escada de mão" }],
    ["lajecripta", 45, 11, { name: "Laje dos Quaresma" }], ["caixao", 49, 12, { name: "Caixão de Baltazar, vazio" }], ["caixao", 49, 15, { name: "Caixão de Leonor, vazio" }],
    ["lajecripta", 33, 14, { name: "Laje sem nome", open: true }], ["caixao", 29, 14, { name: "Caixão pequeno" }], ["caixao", 29, 18, { name: "Caixão pequeno" }],
    // Alojamento dos cobradores
    ["mesa", 26, 3], ["cadeira", 25, 3], ["cadeira", 27, 3], ["catre", 21, 7], ["catre", 21, 10], ["catre", 31, 7], ["catre", 26, 11],
    // Poço, celas dos escrivães e oficina
    ["poco", 11, 14], ["cama", 14, 6, { name: "Cama mofada" }], ["bau", 12, 7, { name: "Arca do primeiro escrivão" }], ["cama", 6, 6, { name: "Cama mofada" }], ["bau", 9, 7, { name: "Arca do segundo escrivão" }], ["cama", 1, 12, { name: "Cama mofada" }], ["bau", 1, 15, { name: "Arca do terceiro escrivão" }],
    ["mesa", 8, 21, { name: "Bancada de vidraceiro" }], ["fogao", 15, 21, { lit: false, name: "Forno de vidro" }], ["caixote", 11, 22, { name: "Vidros na palha" }], ["caixote", 12, 22, { name: "Vidros na palha" }],
    // Corredor e refeitório
    ["espinhos", 28, 22, { name: "Fosso de estacas", hidden: true }], ["espinhos", 28, 23, { name: "Fosso de estacas", hidden: true }],
    ["mesa", 39, 25, { name: "Mesa comprida" }], ["mesa", 40, 25, { name: "Mesa comprida" }], ["mesa", 41, 25, { name: "Mesa comprida" }], ["pilhaossos", 37, 28], ["pilhaossos", 43, 23], ["porta", 48, 26, { name: "Porta da escada de serviço" }],
    // Sala do Avalista e escada de serviço
    ["estatuabalanca", 57, 35], ["candelabro", 54, 33, false], ["candelabro", 54, 38, false], ["banqueta", 50, 34, { name: "Genuflexório" }], ["banqueta", 50, 37, { name: "Genuflexório" }], ["quadro", 49, 30, { name: "Contrato emoldurado" }],
    ["porta", 51, 29], ["alcapao", 51, 23, { name: "Alçapão do estoque, por baixo" }],
    // Contadoria e quarto de baixo
    ["escrivaninha", 41, 45, { name: "Mesa de Baltazar" }], ["escrivaninha", 41, 48, { name: "Mesa de Leonor" }], ["cadeira", 40, 45], ["cadeira", 40, 48], ["lustre", 43, 44, false], ["candelabro", 46, 43, false], ["candelabro", 38, 50, false], ["porta", 47, 46],
    ["cama", 55, 56, { name: "Cama que ninguém usa" }], ["bau", 55, 54, { name: "Arca do casal" }], ["buffet", 58, 53, { name: "Guarda-roupa" }], ["candelabro", 52, 57, false], ["espelho", 52, 50, { name: "Espelho virado para a parede" }],
    // Sala dos penhores
    ["nicho", 7, 27, { name: "Penhor nº 1" }], ["nicho", 9, 27, { name: "Penhor nº 2" }], ["nicho", 11, 27, { name: "Penhor nº 3" }], ["nicho", 13, 27, { name: "Penhor nº 4" }], ["nicho", 15, 27, { name: "Penhor nº 5" }], ["nicho", 17, 28, { name: "Penhor nº 6" }], ["nicho", 17, 30, { name: "Penhor nº 7" }], ["nicho", 17, 32, { name: "Penhor nº 8" }], ["nicho", 12, 34, { name: "Penhor nº 9" }], ["nicho", 10, 34, { name: "Penhor nº 10" }], ["nicho", 6, 32, { name: "Penhor nº 11" }],
    // Cadeia dos devedores
    ["grilhoes", 1, 39], ["grilhoes", 1, 42], ["grilhoes", 1, 46], ["grilhoes", 1, 51], ["grilhoes", 1, 54], ["grilhoes", 11, 39], ["grilhoes", 11, 42], ["grilhoes", 11, 51], ["grilhoes", 11, 54], ["restos", 1, 48, { name: "Ossos com uma colher na mão" }], ["porta", 12, 47, { name: "Pedra cavada a colher", hidden: true }],
    // Comporta e câmara da balança
    ["levadica", 15, 42, { name: "Comporta de ferro" }], ["rodadeferro", 17, 43, { name: "Roda da comporta" }], ["altarsangue", 21, 50, { name: "Mesa do livro-mestre" }], ["grilhoes", 17, 50, { name: "Correntes do prato" }], ["grilhoes", 25, 50, { name: "Correntes do prato" }],
    ["coluna", 14, 45], ["coluna", 14, 50], ["coluna", 14, 55], ["coluna", 28, 45], ["coluna", 28, 54], ["coluna", 19, 44], ["coluna", 25, 44], ["coluna", 18, 56], ["coluna", 25, 56],
  ],
  foes: [
    ["swarm-of-insects", 50, 3],
    ["grick", 9, 16],
    ["ghoul", 39, 24], ["ghoul", 41, 24], ["ghoul", 39, 26], ["ghoul", 41, 26],
    ["shadow", 55, 33], ["shadow", 56, 34], ["shadow", 55, 35], ["shadow", 56, 37], ["shadow", 55, 38],
    ["mimico", 44, 42, "relogio"],
    ["ghast", 40, 46, { name: "Baltazar Quaresma", look: "senhor" }], ["ghast", 40, 49, { name: "Leonor Quaresma", look: "senhora" }],
    ["shambling-mound", 32, 49, { as: "monturo", name: "O Refugo" }],
  ],
  folk: [
    ...([[20, 43], [22, 43], [24, 43], [27, 43], [13, 45], [13, 50], [13, 54], [29, 45], [29, 54], [16, 57], [20, 57], [23, 57], [27, 57]] as const).map(([x, y], i): Sample["folk"][number] => ["vulto", x, y, { name: `Devedor nº ${i + 1}`, hidden: true }]),
    ["cavalheiro", 18, 49, { name: "O Avalista", hidden: true }],
  ],
  rooms: [
    ["Pé da escada", [[32, 5, 36, 8], [36, 1, 39, 21], [39, 3, 42, 6], [39, 12, 42, 15], [42, 9, 45, 18], [42, 0, 45, 9], [33, 12, 36, 20]]],
    ["Arquivo morto", [[45, 0, 52, 9]]],
    ["Jazigo dos Quaresma", [[45, 9, 52, 18]]],
    ["Jazigo sem nome", [[26, 12, 33, 20]]],
    ["Alojamento dos cobradores", [[22, 0, 30, 12], [20, 5, 23, 11], [30, 1, 36, 4], [29, 6, 32, 9]]],
    ["Poço", [[5, 9, 17, 19], [17, 2, 20, 12], [20, 2, 22, 5], [16, 9, 20, 12]]],
    ["Celas dos escrivães", [[11, 5, 16, 9], [5, 5, 10, 9], [0, 11, 5, 16]]],
    ["Oficina de vidro", [[5, 19, 16, 23]]],
    ["Corredor do fosso", [[17, 16, 20, 24], [20, 21, 35, 24], [23, 24, 26, 32]]],
    ["Refeitório", [[35, 21, 45, 29], [45, 24, 48, 27]]],
    ["Encruzilhada", [[26, 31, 47, 34], [36, 29, 39, 42]]],
    ["Escada comprida", [[23, 32, 26, 39]]],
    ["Sala do Avalista", [[47, 29, 57, 42], [56, 33, 59, 38], [47, 42, 51, 48]]],
    ["Escada de serviço", [[50, 22, 53, 29], [48, 25, 50, 27]]],
    ["Contadoria", [[37, 41, 47, 51]]],
    ["Quarto de baixo", [[50, 48, 59, 58], [46, 48, 51, 51]]],
    ["Sala dos penhores", [[1, 28, 6, 36], [5, 26, 18, 35]]],
    ["Cadeia dos devedores", [[4, 34, 9, 38], [0, 38, 12, 57]]],
    ["Comporta", [[14, 34, 17, 42]]],
    ["Câmara da balança", [[12, 42, 35, 58]]],
  ],
  dark: {
    rooms: [
      "Pé da escada", "Arquivo morto", "Jazigo dos Quaresma", "Jazigo sem nome", "Alojamento dos cobradores", "Poço", "Celas dos escrivães", "Oficina de vidro", "Corredor do fosso", "Refeitório",
      "Encruzilhada", "Escada comprida", "Sala do Avalista", "Escada de serviço", "Contadoria", "Quarto de baixo", "Sala dos penhores", "Cadeia dos devedores", "Comporta", "Câmara da balança",
    ],
    terrain: "}B>p;",
  },
  sounds: ["caverna"],
  script: UNDER_SCRIPT,
  leaves: UNDER_LEAVES,
};

export const HAUNTED = { "penhor-vila": VILLAGE, "penhor-casa": HOUSE, "penhor-subsolo": UNDER } satisfies Record<string, Sample>;
