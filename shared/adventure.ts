/**
 * Aventuras prontas: vários mapas na ordem de jogo, com gente, monstros, folhas e o guia de quem mestra.
 * História, nomes, textos e mapas inventados aqui. Nada vem de livro ou campanha publicada.
 */
import { ADVENTURE_LEAVES, ADVENTURE_SCRIPTS } from "./adventure.text";
import { HAUNTED } from "./haunted";
import { HOUSE_LEAVES, UNDER_LEAVES } from "./haunted.text";
import { TERRAINS } from "./map";
import { PAPERS_MAX, type Draft } from "./papers";
import type { RoomState } from "./room";
import { drawing, layMap, linked, type Link, type Sample } from "./sample";

/** Cada terreno na altura de sempre; o que for diferente vai em `raised`. */
const LEVELS = Object.fromEntries(Object.entries(TERRAINS).map(([t, { height }]) => [t, String(height)]));

/** A vila que se reergue: paliçada pela metade, praça, salão, capela, loja, colonos e a baía. */
const VILLAGE: Sample = {
  name: "1. Vila de Pedramarga",
  about: "Uma vila costeira em obras, com paliçada pela metade e um sino mudo.",
  rows: drawing(`
gggghhhhghhhgghghgh>>hhghhgggghhghghhghh
ghhhghghgghhhgggggg>>hgghhhghgghghhggghh
hhhghggggghgghhhhgh>>ggghhgggggghhhghhgh
gg|||||||||||||||||>>|||||||||$$$$||||gg
gg|êêêêêêêêêêêêêêêê>>êêêêêêêêêttttêêê|gg
gg|gggggggggggggggg>>gggggggggggggggg|gg
gg|gg:::::::::gggggddggggggIIIIIIIIIg|gg
gg|gg:mmmmmmm:gggggddggggggIMMMMMMMIg|gg
gg|gg:mmmmmmm:dddddddçddççdIMcccccMIg|gg
gg|gg:mmmmmmmmddddddddçddddMMcccccMIg|gg
gg|gg:mmmmmmm:dddddddddddddIMMMMMMMIg|gg
gg|gg:::::::::dddddddçdddddIIIIIIIIIg|gg
gg|tttttttttttdddddddddddddtttttttttt|gg
gg|tttttttttttdddddddddddddtttttttttt|gg
gg|ggkkkkkkkkgdddddddddddddggggggéééé|gg
gg|éékmmmmmmkgdddçdddddddddgãããggéééé|gg
gg|éékmccccmmgddçdçdçddddddgãããgggggg|gg
gg|éékmmmmmmkggggggttgggggggggggãããgg|gg
gg|éékkkkkkkkggggggttgggggggggggãããgg|gg
SSSNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNSSS
UUUUUUUUUUNNUUUUU<<UUUUUNNUUUUUUUUUUUUUU
aaaaaaaaaaNNaaaaa<<aaaaaNNaaaaaaaaaaaaaa
aaaaaaaaaaNNaaaaaaaaaaaaNNaaaaaaú$SSSúaa
DDDDDDDDDDNNDDDDDDDDDDDDNNDDDDDPSSSS$SPD
DDDDDDPPPDDDDDDDDDDDDDDDNNDDDDDPSS$SSúDD
DDDDDDPPPDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD`),
  heights: LEVELS,
  raised: [[29, 8, 33, 9, 2]],
  props: [
    // Praça e cais
    ["torresino", 20, 10], ["quadroavisos", 17, 9], ["banca", 15, 14], ["banca", 24, 14], ["poco", 23, 10], ["placa", 21, 6], ["fogareu", 9, 19], ["fogareu", 30, 19, false],
    ["guincho", 23, 19], ["barril", 12, 19], ["caixote", 13, 19], ["redepesca", 7, 19], ["andaime", 30, 5], ["escadamao", 29, 5], ["toras", 32, 5], ["toras", 34, 5], ["estacas", 32, 4],
    ["barcaca", 12, 22], ["bote", 23, 22], ["monteentulho", 18, 18], ["tocha", 18, 6], ["andaime", 17, 19],
    // Salão da Pesca
    ["porta", 13, 9], ["escrivaninha", 7, 7], ["cadeira", 8, 7], ["mesaconselho", 9, 9], ["banqueta", 7, 9], ["banqueta", 11, 9], ["lareira", 6, 10], ["bau", 12, 7], ["redepesca", 12, 10],
    // Capela Branca
    ["porta", 27, 9], ["altar", 33, 8], ["candelabro", 34, 7], ["candelabro", 34, 10, false], ["banco", 30, 7], ["banco", 31, 7], ["banco", 30, 10], ["banco", 31, 10],
    // Loja de Curiosidades
    ["porta", 12, 16], ["balcao", 10, 15], ["estante", 6, 15], ["estante", 7, 15], ["caixarunica", 6, 17], ["globo", 8, 17], ["lanterna", 11, 17], ["espelho", 6, 16],
    // Acampamento dos Colonos
    ["tenda", 29, 15], ["tenda", 33, 17], ["carroca", 31, 14], ["carroca", 28, 18], ["fogueira", 31, 17], ["caldeirao", 32, 16], ["barril", 36, 17], ["toras", 36, 18],
    // Baía
    ["estatuaquebrada", 34, 22], ["estatuaquebrada", 36, 24], ["tridente", 35, 23], ["destrocos", 8, 23], ["concha", 33, 24],
    // Estrada
    ["pinheiro", 2, 1], ["pinheiro", 7, 0], ["arvore", 13, 1], ["arvore", 27, 1], ["pinheiro", 34, 0], ["treno", 22, 1], ["arbusto", 37, 2],
  ],
  foes: [["gatuno-veterano", 8, 15], ["caranguejo-rochedo", 27, 22], ["laco-dagua", 13, 23], ["gaivotano", 5, 1], ["gaivotano", 36, 1], ["mimico", 11, 15, "bau"]],
  folk: [
    ["prefeito", 18, 11, "Prefeito Anselmo Quina"], ["mestraobras", 31, 5, "Mestra Dorna Calço"], ["sargento", 21, 5, "Sargento Belmiro"], ["soldado", 18, 5], ["soldado", 15, 19],
    ["fiscal", 9, 8, "Fiscal Iraê"], ["clerigo", 32, 9, "Irmão Tico Alvorada"], ["acolita", 29, 10, "Acólita Sharrak"], ["antiquario", 9, 16, "Seu Malaquias"],
    ["barqueira", 10, 21, "Vovó Bruna"], ["pescador", 11, 20, "Zé Arrais"], ["pedreira", 19, 17, "Urga"], ["crianca", 22, 12, "Nina"], ["capita", 24, 21, "Capitã Lourdes Vau"], ["pedreira", 33, 13], ["pescador", 30, 18],
  ],
  rooms: [
    ["Praça e Cais", [[14, 4, 26, 19], [3, 4, 13, 5], [27, 4, 36, 5], [3, 6, 4, 19], [36, 6, 36, 13], [3, 12, 13, 13], [27, 12, 36, 13], [13, 13, 13, 19], [5, 19, 36, 19], [10, 20, 11, 23], [24, 20, 25, 24], [17, 20, 18, 21]]],
    ["Salão da Pesca", [[5, 6, 13, 11]]],
    ["Capela Branca", [[27, 6, 35, 11]]],
    ["Loja de Curiosidades", [[5, 14, 12, 18]]],
    ["Acampamento dos Colonos", [[27, 14, 36, 18]]],
    ["Baía e Ilha Quebrada", [[0, 20, 39, 25], [0, 19, 2, 19], [37, 19, 39, 19]]],
  ],
  rest: "Estrada e Paliçada",
  dark: { rooms: [], terrain: "" },
  weather: "chuva",
  sounds: ["mar", "vento"],
};

/** A parada no cruzamento das duas estradas, com um porão que ninguém menciona. */
const CROSSING: Sample = {
  name: "2. Estalagem do Galo Molhado",
  about: "Uma estalagem de encruzilhada, com estábulo, ferraria e um porão que troveja.",
  rows: drawing(`
gggt>>tgggggghghgggggggtggggggghgggg
gggt>>thgggggggggggggggtggggghghgggg
gggt>>tg:::::::::::::::tkkkkkkkkkkgg
gggt>>tg:mmmmmmmm:____:tk!!ppppppkgg
gggt>>tg:mmmmmmmm:____:tkppppppppkgg
gggt>>tg:mmccccmmm____:tpppppppppkgg
gggt>>tgmmmccccmm:____:tkppppppppkgg
gggt>>tg:mmccccmm:____:tkkkkkkkkkkgg
gggt>>tg:mmmmmmmm::::::tgggggggggggg
gggt>>tg:mmmmmmmm:mmmm:trrrrrrrrrrrg
gggt>>tg::::m:::::mmmm:truuuur;';;rg
gggt>>tg:mmmmmmmm:mmmm:tu@uuuu;;;;rg
gggt>>tg:mmmmmmmmmmmmm:truuuur;';'rg
gggt>>tg:mmmmmmmm:mmmm:trrrrrrrrrrrg
gggt>>tg:::::m:::::::::tggggggghgggg
gggt>>tgdddzdddddddddçdt::::::::::gg
gggt>>tgddddçddddddddddt:%%%%%%%%:gg
gggt>>tgçddddzddçddddddt:%%%%%%%%:gg
gght>>tgddddzçdddddddddt%%%%%%%%%:gg
gggt>>tgdçdddddddddddzdt:%%%%%%%%:gg
gggt>>tgddddddddddzdddzt::::::::::gg
gggt>>tgddçddzdddddzdddtgggggggggggg
ttttddtttttttttttttttttttttttttttttt
ttttddtttttttttttttttttttttttttttttt
gggt>>tgggggggggghgggghghgggéééééégg
gggt>>tgggggggggggggggggggggéééééégg`),
  heights: LEVELS,
  raised: [[30, 10, 33, 12, 2]],
  props: [
    // Encruzilhada
    ["placa", 6, 21], ["tabuleta", 7, 5], ["lanterna", 7, 7], ["treno", 3, 15], ["arvore", 1, 3], ["arvore", 1, 10], ["pinheiro", 1, 18], ["pedra", 12, 25],
    // Salão Comum
    ["porta", 8, 6], ["balcao", 15, 3], ["balcao", 15, 4], ["prateleira", 16, 3], ["tonel", 16, 9], ["mesaredonda", 10, 4], ["banqueta", 9, 4], ["banqueta", 11, 4], ["mesaredonda", 10, 8], ["banqueta", 9, 8], ["banqueta", 11, 8], ["lareira", 13, 3], ["palco", 14, 8], ["castical", 12, 4], ["castical", 12, 9, false],
    // Cozinha
    ["porta", 17, 5], ["fogao", 21, 3], ["mesa", 19, 5], ["barril", 21, 7], ["caldeirao", 20, 3], ["estante", 18, 7],
    // Quartos
    ["porta", 12, 10], ["beliche", 9, 11], ["beliche", 9, 13], ["beliche", 15, 11], ["beliche", 15, 13], ["bau", 12, 13], ["porta", 17, 12], ["cama", 20, 9], ["escrivaninha", 21, 11], ["bau", 21, 13], ["fioalarme", 18, 11],
    // Pátio
    ["porta", 13, 14], ["poco", 16, 18], ["toras", 9, 20], ["carroca", 20, 20], ["barril", 9, 15], ["fogareu", 21, 16], ["cocho", 21, 18],
    // Estábulo
    ["porta", 24, 18], ["feno", 26, 16], ["feno", 32, 16], ["cocho", 29, 16], ["treno", 31, 19], ["lanterna", 26, 19, false],
    // Ferraria
    ["porta", 24, 5], ["fornalha", 27, 3], ["bigorna", 28, 5], ["fole", 29, 3], ["tina", 30, 5], ["armeria", 32, 3], ["caixote", 32, 6],
    // Porão
    ["porta", 24, 11], ["tonel", 26, 10], ["tonel", 27, 10], ["caixote", 26, 12], ["porta", 29, 11], ["estatuatormenta", 32, 10], ["pararaios", 30, 12, false], ["caixarunica", 32, 12],
  ],
  foes: [["duelista-cais", 10, 5], ["arqueiro-coro", 28, 10], ["lamina-fenda", 32, 11], ["cultist", 30, 11], ["mastim-gelo", 28, 18], ["mastim-gelo", 30, 17], ["bandido", 31, 23], ["bandido", 33, 22], ["caveira-faisca", 30, 10]],
  folk: [
    ["soldado", 5, 20, "Juvenal, o carteiro"], ["estalajadeira", 14, 5, "Marta Galo"], ["copeiro", 16, 4, "Cosme"], ["quituteira", 19, 4, "Dona Pitanga"], ["barda", 14, 7, "Rosalva Três-Cordas"], ["veterana", 9, 6, "Sargenta Odila"], ["corsario", 11, 9, "Vrakk Meia-Vela"], ["espia", 20, 12, "Hóspede do quarto do fundo"],
    ["criada", 13, 12, "Lúmen"], ["pastor", 27, 16, "Nhô Firmino"], ["ferreira", 29, 5, "Joana Cravo"],
  ],
  rooms: [
    ["Encruzilhada", [[0, 0, 7, 25], [8, 22, 35, 25]]],
    ["Salão Comum", [[8, 2, 17, 10]]],
    ["Cozinha do Galo", [[17, 2, 22, 8]]],
    ["Quartos de Aluguel", [[8, 10, 22, 14], [17, 8, 22, 14]]],
    ["Estábulo do Galo", [[24, 15, 33, 20]]],
    ["Ferraria da Joana", [[24, 2, 33, 7]]],
    ["Adega", [[24, 9, 29, 13]]],
    ["Altar Escondido", [[29, 9, 34, 13]]],
  ],
  rest: "Pátio da Estalagem",
  dark: { rooms: ["Adega", "Altar Escondido", "Estábulo do Galo"], terrain: "u@;'%" },
  weather: "chuva",
  sounds: ["fogueira", "chuva"],
};

/** A torre do mago que ficou aberta ao céu. */
const TOWER: Sample = {
  name: "3. Torre do Vidro Partido",
  about: "A torre de um mago, aberta ao meio, num promontório batido de mar.",
  rows: drawing(`
DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD
DooD}}}}}}}}}}}}}}}}}}}}}}}}DooD
Doo}}}}}}}}}}}}}}}}}}}}}}}}}DooD
Doo}}HHúúúúúúúúúúúúúúúúúúHH}}ooD
Doo}}HHúee$ee$eúmmmmmmmmúHH}}ooD
Doo}}HHúe$eee$eúmmcccmmmúHH}}ooD
Doo}}HHú$eeeeeeúmmmmmmmmúHH}}ooD
Doo}}HHúee$$eeeúúúúmúúúúúHH}}ooD
Doo}}HHúeeeeeeeúeçee'eeeúHH}}ooD
Doo}}HHúeeeeeeeúee'eee'eúHH}}ooD
Doo}}HHúeee$eeeúçeeeeeeeúHH}}ooD
Doo}}HHúúúúúúúpúúúúúpúúúúHH}}ooD
Doo}}HHúTLLLú<<<<<$$$p$púHH}}ooD
Doo}}HHúTLLLp$$pp<BBBBBpúHH}}ooD
Doo}}HHúLLLLúpppp<BBxxBpúHH}}ooD
Doo}}HHúúúLúúpp$p<ppp$pp$HH}}ooD
Doo}}HHúLLLLúpp$p<p$p$pp$HH}}ooD
Doo}}HHúLLLLú$pppppppp$$úHH}}ooD
Doo}}HHúTLLTú$p$ppppppppúHH}}ooD
Doo}}HHúúúúúúúúpúúúúúúúúúHH}}ooD
Doo}}HgHgHggggg>>ggggggHggg}}ooD
Doo}}gggggggggg>>HgggggHggg}}ooD
Doo}}gggHgggggg>>ggggHgHggg}}ooD
DooD}}}}}}}gHgH>>ggggg}}}}}}}ooD
DooD}}}}}}}HgHH>>HHHgg}}}}}}DooD
DDDDDDDDDDDDDHH>>HHDDDDDDDDDDDDD
DDDDDDDDDDDDDHH>>HHDDDDDDDDDDDDD
DDDDDDDDDDDDDHH>>HHDDDDDDDDDDDDD`),
  heights: LEVELS,
  raised: [[16, 8, 23, 10, 2], [13, 12, 17, 12, 2, "<"]],
  props: [
    // Promontório
    ["andaime", 13, 20], ["guincho", 19, 21], ["toras", 11, 21], ["tenda", 22, 21], ["fogueira", 21, 22], ["monteentulho", 9, 21], ["treno", 17, 23], ["arbusto", 6, 21], ["pedra", 25, 20],
    // Salão Desabado
    ["porta", 15, 19], ["andaime", 15, 13], ["escadamao", 18, 12], ["monteentulho", 22, 17], ["monteentulho", 14, 17], ["coluna", 19, 16], ["estatuaquebrada", 23, 12], ["tocha", 17, 18, false],
    // Biblioteca
    ["porta", 14, 11], ["estante", 8, 4], ["estante", 10, 4], ["estante", 12, 4], ["estante", 14, 4], ["escrivaninha", 11, 7], ["globo", 8, 9], ["atril", 14, 7], ["caixarunica", 8, 7],
    // Quarto Selado
    ["porta", 19, 7], ["camadossel", 22, 4], ["espelho", 16, 5], ["bau", 23, 6], ["castical", 17, 4, false],
    // Farol
    ["porta", 20, 11], ["lentefarol", 20, 9, false], ["pararaios", 16, 8], ["pararaios", 23, 8, false], ["alavanca", 23, 10],
    // Celas
    ["porta", 12, 13], ["jaula", 8, 16], ["restos", 9, 17], ["gaiolamadeira", 11, 16],
  ],
  foes: [["couraca-vendaval", 21, 10], ["caveira-faisca", 17, 10], ["caveira-faisca", 22, 8], ["lamentosa", 18, 4], ["rastejante-vazio", 12, 9], ["caramujo-malho", 16, 14], ["gargoyle", 20, 17, "estatua"], ["specter", 9, 13], ["gaivotano", 5, 20]],
  folk: [["aprendiz", 20, 22, "Pipa Lamparina"], ["escriba", 9, 12, "Mestre Oriel"]],
  rooms: [
    ["Promontório", [[0, 20, 31, 27], [0, 0, 6, 19], [25, 0, 31, 19], [7, 0, 24, 2], [7, 19, 24, 19]]],
    ["Salão Desabado", [[12, 11, 24, 19]]],
    ["Biblioteca Rachada", [[7, 3, 15, 11]]],
    ["Quarto Selado", [[15, 3, 24, 7]]],
    ["Farol a Céu Aberto", [[15, 7, 24, 11]]],
    ["Celas Tortas", [[7, 11, 12, 19]]],
  ],
  dark: { rooms: ["Salão Desabado", "Biblioteca Rachada", "Quarto Selado", "Celas Tortas"], terrain: "p$B<exmcLT" },
  weather: "chuva",
  sounds: ["mar", "vento"],
};

/** O pântano que engole trenó, com um bando que foi enganado. */
const MARSH: Sample = {
  name: "4. Charco dos Afogados",
  about: "Um pântano de gás e osso, com um acampamento de povo lagarto e uma ruína meio afundada.",
  rows: drawing(`
bGb,b,,A,zRRRRRRRRRRRRzb,bbbbbbbbbb,bb
bzA,,b,AbbRLLLLLLLLLLRzb||||||||||||||
bbbbzb,bb,RL-OOOOOOLLRAb|tããããttããããt|
,bzbzbbbbzRLLOOOOOOLLR,b|tããããttããããt|
,bbbbbbb,bRLLOOOOOOLLRbb|tããããttããããt|
,bzbbb,bbbRLLOOOOOOLLRbG|tttttttttttt|
b,bbbbbbGbRLLLLLLLLLLLzb|tttttttttttt|
bbbbbbb,,bLLLLLLLLLLLL>>>>>>>>>tttttt|
bbbzAbbbbbbbzbbbbAGbb>>>>>>>>>>tttttt|
,bbA,bb,bbbbáábááábz>>bb|tzzztttttttt|
zggggbb,,bbáb-ábbáb>>bbb|tzzztttttttt$
zggggz>>>>bbáááááá>>bbbA|tzzztttttttt|
zzzz>>>>>>>áábááá>>ábbbb||||||||||||||
>>>>>>zzb,>>>ááz>>bá,Gb,,AbbbbbzGbbbAb
>>>>zzzzbbá>>>>>>ábá,bbbAbbbbbbbbbz,,b
zzzzzzzz,bázz>>>bb-ázzzzúúúúúúúúúúúúúb
zzzzzzzzbbá-ábáá-ábbzzzzúLLLLLLúLLLLúb
zbAbbbbb,bbzbbbzábbázzzzúLLLLLLúLLLLúb
bAbbbz,b,AbbbbA,bbbbzzzzúLLLSAAAAALLúb
,bb,AbbbbbbbGb,bAbbbzzzzLLLLAAAAAALLúb
bbz,,bbbzbbbbz,,,,,,zzzzLLLLAAAAAALLúb
bAbbbbzbbb,bbz,OOOOO,bbbúLLLAAAAASLLúb
zbbbzzGbbbbbbz,OOOOO,bbbúLLLLLLúLLLLúb
bbbbbbbbbbbzb,,,,,,,,bbbúLLLLLLúLLLLú,
bbbbbbG,bbbG,bbAbbGbbbbbúúúúúúúúúúúúúz
,bbbbbbb,bbb,GbbbbbbbbbbbbbbAbAbbb,bb,`),
  heights: LEVELS,
  raised: [[13, 2, 18, 5, 2]],
  props: [
    // Trilha
    ["treno", 2, 12], ["placa", 5, 12], ["tronco", 6, 15], ["fogueira", 2, 10], ["arvore", 0, 9],
    // Vau
    ["restos", 15, 15], ["tronco", 11, 11], ["lanterna", 18, 12, false],
    // Ninho
    ["ninho", 14, 3], ["ninho", 17, 4], ["pilhaossos", 11, 5], ["totemosso", 12, 7], ["ninho", 19, 2],
    // Acampamento
    ["totemosso", 25, 6], ["totemosso", 25, 9], ["fogueira", 31, 6], ["gaiolamadeira", 35, 6], ["gaiolamadeira", 35, 8], ["treno", 31, 10], ["treno", 33, 10], ["tenda", 27, 3], ["tenda", 33, 3], ["caldeirao", 32, 7], ["caixote", 35, 10], ["estacas", 24, 7],
    // Ruína
    ["estatuaquebrada", 26, 17], ["coluna", 27, 22], ["coluna", 34, 17], ["sarcofago", 34, 20], ["tridente", 34, 22], ["fogareu", 26, 22, false], ["bauaberto", 35, 16],
    // Pântano Morto
    ["tronco", 3, 20], ["restos", 16, 21], ["lapide", 6, 23], ["arvore", 9, 24], ["cogumelo", 22, 24], ["cogumelo", 3, 2], ["arvore", 7, 5],
  ],
  foes: [
    ["mae-serpente", 15, 2], ["giant-constrictor-snake", 17, 6], ["cacique-charco", 32, 5], ["lagarto-laminas", 29, 9], ["lagarto-laminas", 30, 4], ["lizardfolk", 26, 7], ["lizardfolk", 27, 10], ["kobold-escama", 34, 7], ["kobold-escama", 34, 9],
    ["troll-lodo", 17, 22], ["zumbi", 12, 14], ["zumbi", 17, 11], ["cavaleiro-afogado", 32, 20], ["ghoul", 27, 18], ["ghoul", 30, 22], ["giant-crocodile", 5, 18],
  ],
  folk: [["exilado", 3, 11, "Ilvaris"], ["soldado", 36, 5, "Cabo Tenório"]],
  rooms: [
    ["Trilha dos Trenós", [[0, 9, 9, 16]]],
    ["Vau das Bolhas", [[10, 8, 23, 17]]],
    ["Ninho de Pedra", [[10, 0, 22, 7]]],
    ["Acampamento Escamado", [[23, 0, 37, 13]]],
    ["Ruína Alagada", [[24, 15, 36, 24]]],
  ],
  rest: "Pântano Morto",
  dark: { rooms: ["Ruína Alagada"], terrain: "LAS" },
  sounds: ["vento"],
};

/** As grutas onde o Coro canta. */
const CAVES: Sample = {
  name: "5. Grutas da Maré Trovejante",
  about: "Grutas que enchem com a maré, do esconderijo dos contrabandistas ao santuário do Coro.",
  rows: drawing(`
}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}
}}}}}}}}}}}}}}}}}[[[[[[[[[[[[[[[[[}}}}YYYYY}
}}}}}}}}}}}}}}}}[[[[[eeeeeeeee[[[[[}}YYYXXY}
}}}}}LLLLLLL}}}}[[['[eeeeeeeee['[[[}}YYYXXY}
}}}LLLLLLLLLLL}}[['[[eeeeeeeee[[[[[uuYYYXXY}
}}}L***LLLLLLL}}[[[[[eeeeeeeee[['[[}}YYYYYY}
}}}L***LLLLLLL}}[[['[[[[[[[[[[['[[[}}YYYYYY}
}}}L***LLLLLLL}}[[[[[[[['[['[[[[[[[}}YYYYY}}
}}}LLLLLLLLLLL}}}[[[[[[[[[[[[[[[[[}}}}}}}}}}
}}}LLLLLLLLLLL}}}}}}}}uu}}}}}}}}}}}}}}}}}}}}
}}}LLLLLLLLLLL}}}}}}}}uu}}}}}}}<<aaaaaaaaaa}
}}}}LLLLLLLLL}}}}}LLLLLLLLL}}}}<<aKKKKKKKKa}
}}}}}}}}LL}}}}}}}LLLLLLLLLLL}}}<<aKNNNNNNKa}
}}}}}}}AAAAA}}}}}LLLõõõõõLLL}}}<<BNNBNNNNKa}
}}}}}}}AaaGA}}}}}LLLõâââõLLLLLL<<BNNNNNBNKa}
}}}}}}}GaaaALLLLLLLLõâââõLLLLLL<<aKNNNNNNKa}
}}}}}}}AaGaALLLLLLLLõõõõõLLL}}}<<aKKKKKKKKa}
}}}}}}}AaaaG}}}}}LLLLLLLLLLL}}}<<aaaaaaaaaa}
}}}}}}}AaaaA}}}}}}LLLLLLLLL}}}}<<<<<<<<<<<<}
}}}}}}}AaaaA}}}}}}}}}}uu}}}}}}}<<<<<<<<<<<<}
DDUU{{{{{{{{{}}}}}}}}}uu}}}}}}}}}}}}uu}}}}}}
DDUU{P{{{{{{{}}}}}}}uuuuuuuu}}}}}HHHHHHHH}}}
DDUU{{{{S{{{{{}}}}}uuuuuuuuuu}}}HHHHHHHHHH}}
DDUU{{{{{{{S{{}}}}}uuuããããuuu}}}HHHHHHHHHH}}
DDUU{{{{{S{{{{uuuuuuuuããããuuu}}}HHHHHHHHHH}}
DDUU{{{{{{{{{{uuuuuuuuããããuuuuuuHHHHHHHHHH}}
DDUU{{{{{{S{{{}}}}}uuuããããuuu}}}HHHHHHHHHH}}
DDUU{{{S{{{{{{}}}}}uuuuuuuuuu}}}HHHHHHHHHH}}
DDUUP{{{{{{{{{}}}}}}uuuuuuuu}}}}HHHHHHHHH}}}
DDUU{{{{{{{{}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}`),
  heights: LEVELS,
  raised: [[21, 2, 29, 5, 2], [40, 2, 41, 4, 2]],
  props: [
    // Praia
    ["bote", 5, 25], ["fogareu", 12, 23], ["destrocos", 6, 22], ["fioalarme", 13, 25], ["pedra", 9, 28], ["concha", 7, 29], ["alga", 4, 23],
    // Alojamento
    ["beliche", 20, 22], ["beliche", 20, 27], ["beliche", 27, 22], ["beliche", 27, 27], ["mesa", 23, 24], ["banqueta", 22, 24], ["banqueta", 24, 24], ["lampiao", 24, 23], ["bau", 24, 28],
    // Depósito
    ["porta", 30, 25], ["caixote", 33, 22], ["caixote", 34, 22], ["barril", 40, 22], ["barril", 40, 23], ["treno", 38, 27], ["gaiolamadeira", 33, 27], ["toras", 35, 27], ["pilhaferro", 40, 26], ["lampiao", 37, 24, false],
    // Túnel
    ["alga", 7, 17], ["coral", 11, 15], ["concha", 7, 19],
    // Gruta da bruxa
    ["caldeirao", 9, 6], ["espelho", 12, 5], ["gaiolamadeira", 11, 9], ["pilhaossos", 5, 10], ["cogumelo", 8, 4], ["restos", 4, 9],
    // Boca do Sopro
    ["portalagua", 26, 13], ["coral", 18, 13], ["coral", 25, 17], ["fogareu", 19, 12, false], ["estalagmite", 18, 17],
    // Doca
    ["guincho", 32, 11], ["barcaca", 33, 17], ["mastro", 38, 13], ["leme", 35, 14], ["lampiao", 40, 12], ["escotilha", 37, 14], ["barril", 31, 18], ["corda", 40, 19],
    // Santuário
    ["pararaios", 18, 2], ["pararaios", 32, 2], ["pararaios", 18, 7], ["altar", 28, 6], ["braseiro", 21, 7, false], ["braseiro", 26, 7, false], ["estandarte", 20, 1], ["estandarte", 30, 1],
    // Tesouro
    ["porta", 35, 4], ["tesouro", 41, 3], ["bau", 40, 6], ["sino", 39, 3], ["urna", 37, 2], ["estatuaquebrada", 38, 6],
  ],
  foes: [
    ["bandido", 11, 22], ["giant-crab", 8, 21], ["giant-crab", 5, 27], ["cultist", 22, 22], ["cultist", 25, 27], ["arqueiro-coro", 26, 24], ["thug", 36, 23], ["thug", 38, 24], ["lamina-fenda", 34, 25],
    ["laco-dagua", 8, 15], ["sea-hag", 10, 5], ["cantor-fundo", 25, 12], ["water-elemental", 18, 14], ["duelista-cais", 36, 12], ["bandido", 38, 15], ["cavaleiro-afogado", 31, 13],
    ["voz-tormenta", 27, 6], ["idolo-tormenta", 23, 2, "estatuatormenta"], ["arqueiro-coro", 31, 4], ["cult-fanatic", 22, 6], ["couraca-vendaval", 33, 6],
  ],
  folk: [["barqueira", 6, 24, "Vovó Bruna"], ["pescador", 33, 24, "Chico Tarrafa"], ["soldado", 12, 8, "Soldado Nilo"]],
  rooms: [
    ["Praia da Maré", [[0, 19, 14, 29]]],
    ["Alojamento do Coro", [[18, 20, 29, 29]]],
    ["Depósito de Contrabando", [[30, 20, 42, 29]]],
    ["Túnel Alagado", [[6, 12, 12, 19]]],
    ["Gruta das Duas Marés", [[2, 2, 14, 12]]],
    ["Boca do Sopro", [[16, 10, 28, 19]]],
    ["Doca Escondida", [[30, 9, 43, 20]]],
    ["Santuário do Trovão", [[15, 0, 35, 9]]],
    ["Câmara do Badalo", [[35, 0, 43, 8]]],
  ],
  rest: "Corredores da Falésia",
  dark: { rooms: ["Alojamento do Coro", "Depósito de Contrabando", "Túnel Alagado", "Gruta das Duas Marés", "Boca do Sopro", "Doca Escondida", "Santuário do Trovão", "Câmara do Badalo", "Corredores da Falésia"], terrain: "uãHAaGL*õâ<NKB[e'YX" },
  weather: "chuva",
  sounds: ["caverna", "mar"],
};

type Adventure = {
  name: string;
  /** Uma frase para quem escolhe. */
  about: string;
  /** Para quem serve. */
  party: string;
  /** Na ordem de jogo. O primeiro abre a mesa. */
  maps: readonly Sample[];
  leaves: readonly Draft[];
  /** O perigo que corre por fora. Nasce escondido. */
  clock?: { name: string; size: 4 | 6 | 8 };
  /** As escadas que passam de um mapa a outro, pela posição de cada um em `maps`. */
  stairs?: readonly [from: number, to: number, ...Link][];
};

const ADVENTURES = {
  coro: {
    name: "O Coro do Trovão",
    about: "Uma vila se reergue depois da enchente, mas roubaram o badalo do sino que acalmava o mar. Agora alguém canta debaixo da falésia, e a tempestade responde.",
    party: "4 ou 5 personagens de nível 7",
    maps: [VILLAGE, CROSSING, TOWER, MARSH, CAVES],
    leaves: ADVENTURE_LEAVES.coro,
    clock: { name: "A tormenta acorda", size: 8 },
  },
  penhor: {
    name: "A Casa do Penhor",
    about: "Uma casa de penhores que abre uma noite por ano e guarda coisas que ninguém devia ter vendido. A vila, os quatro andares e o subsolo.",
    party: "personagens de nível 1 a 3",
    maps: [HAUNTED["penhor-vila"], HAUNTED["penhor-casa"], HAUNTED["penhor-subsolo"]],
    leaves: [...HOUSE_LEAVES, ...UNDER_LEAVES],
    // Do cofre ao pé da escada, e do alçapão da loja à escada de serviço.
    stairs: [[1, 2, 42, 30, 33, 6], [1, 2, 18, 53, 51, 23]],
  },
} as const satisfies Record<string, Adventure>;
export type AdventureId = keyof typeof ADVENTURES;
export const ADVENTURE_IDS = Object.keys(ADVENTURES) as [AdventureId, ...AdventureId[]];
export const adventureInfo = (id: AdventureId) => {
  const { name, about, party, maps, leaves, clock }: Adventure = ADVENTURES[id];
  return { name, about, party, maps: maps.map((m) => m.name), leaves: leaves.length, clock: clock !== undefined };
};

/** Quantas folhas da aventura ainda não estão na mesa. */
const missing = (state: RoomState, leaves: readonly Draft[]): number => leaves.filter((l) => !Object.values(state.papers).some((p) => p.title === l.title && p.text === l.text)).length;
/** As folhas são metade da aventura: sem lugar para todas, melhor não trazer nenhuma. */
export const papersFit = (state: RoomState, id: AdventureId): boolean => Object.keys(state.papers).length + missing(state, ADVENTURES[id].leaves) <= PAPERS_MAX;

/** Põe a aventura inteira na mesa: mapas em ordem, peças, folhas, escadas entre mapas e o relógio. Só abre o primeiro mapa se não havia nenhum. */
export function withAdventure(state: RoomState, newId: () => string, id: AdventureId, clocksMax = Infinity): RoomState {
  const { maps, leaves, clock, stairs = [] }: Adventure = ADVENTURES[id];
  const placed: string[] = [];
  const laid = maps.reduce((s, map, i) => {
    const next = layMap(s, newId, map, ADVENTURE_SCRIPTS, i ? [] : leaves);
    placed.push(Object.keys(next.maps).find((m) => !(m in s.maps))!);
    return next;
  }, state);
  const next = { ...laid, tokens: stairs.reduce((tokens, [from, to, ...link]) => linked(tokens, placed[from]!, placed[to]!, link), laid.tokens) };
  if (!clock || next.clocks.length >= clocksMax || next.clocks.some((c) => c.name === clock.name)) return next;
  return { ...next, clocks: [...next.clocks, { id: newId(), ...clock, filled: 0, hidden: true }] };
}
