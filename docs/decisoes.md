# Decisões de construção

O briefing deixou a stack em aberto. Estas decisões saíram de duas rodadas de discussão entre dois agentes: um propôs, o outro contestou. Onde houve discordância, está anotado quem cedeu e por quê.

## Stack

| Peça | Escolha | Motivo |
|---|---|---|
| Hospedagem | Cloudflare Workers + D1 | A mesma do No Bet No Life: login, deploy e ferramentas já conhecidos |
| Tempo real | Um Durable Object por mesa, WebSocket com hibernação | Uma mesa é uma sala com um dono só do estado; dados, névoa e permissão ficam num lugar |
| Tela | React 19, Vite, Tailwind 4 | Igual ao outro projeto |
| Mapa | Canvas 2D puro | Não é 3D: a câmera é ortográfica e cada face é uma textura com transformação afim |

## Como as peças conversam

- `shared/room.ts` tem as regras da mesa num reducer puro. O Durable Object e o modo demonstração usam o mesmo arquivo.
- `shared/view.ts` monta o que cada pessoa recebe, **campo a campo**. Um campo novo no estado só chega ao jogador se alguém escrever ali.
- O servidor compara a visão de antes com a de depois, por pessoa, e manda só as seções que mudaram, num frame só. Se nada mudou para aquela pessoa, nada é enviado.
- `shared/persist.ts` grava uma linha por mapa, peça e ficha. Só o que mudou é regravado.

## O que mudou na discussão

| Proposta inicial | Contestação | Ficou |
|---|---|---|
| Área não revelada só a lápis também para o mestre | A preparação inteira ficaria sem cor | Mestre em cor plena, com papel vegetal hachurado sobre o que está coberto |
| Névoa = papel em branco | Some em mapa de neve, e a primeira campanha é no gelo | Papel quadriculado, borda rasgada; neve tem hachura azul |
| Fonte manuscrita em tudo | Cansa em quatro horas de sessão | Manuscrita só em rótulos e bilhetes; ficha e diário em Atkinson Hyperlegible |
| Ferramentas como estojo (borracha, tesoura…) | "Borracha" sugere apagar, mas revela | Verbos com atalho: Terreno, Altura, Revelar, Peças |
| Revelar pintando quadrados | O briefing fala em salas | Salas nomeadas, reveladas num clique, além do pincel |
| Monstro aparece quando o quadrado é revelado | Mostrar emboscada não tem volta | Monstro e NPC nascem escondidos; ao revelar a área, o site oferece mostrar |
| Diário numa aba | Esconde a rolagem de todo mundo | As últimas linhas ficam sempre à vista sobre o mapa |
| Sem iniciativa | A primeira missão precisa | Iniciativa mínima: rolar, próximo, encerrar. Condições sem regra automática |
| Transmitir o tamanho do mapa | Entrega quanto falta explorar | **Mantido.** A folha está na mesa e o tamanho dela é visível, como numa mesa física |

## A tela é a noite de jogo

Antes, tudo que não era mapa era um retângulo branco de mesmo peso. Agora cada parte da tela é um objeto que estaria em cima da mesa, e o objeto diz para que serve antes de alguém ler.

| Objeto | O que é | Por quê |
|---|---|---|
| Escrivaninha e tapete de corte | O fundo do mapa | O tapete tem fim e régua na beira: dá escala e diz onde o mundo acaba |
| Etiqueta escolar | Nome da mesa, mapa, sessão e trava | Texto sobre papel continua legível com o mapa aproximado por baixo |
| Varal | O grupo; no combate, a ordem de iniciativa | A vida do grupo não aparecia em lugar nenhum. Sai de `view`, então mostra a cada um só o que ele já podia ver |
| Tira de papel | As cinco ferramentas do mestre, com ícone e nome | Igual à tira da câmera, do outro lado. Já foi um estojo de lápis de cor: o formato chamava mais atenção que a ferramenta. Os nomes continuam sendo verbos |
| Tampa da caixa | Os dados, com o d20 em destaque | É o dado de quase toda rolagem. Vantagem e desvantagem ficam encostadas nele, e com elas o botão mostra dois |
| Caderno espiral | Ficha, grupo e diário | Capa azul para quem joga, vermelha para quem mestra: dá para saber em que papel se está |
| Caixas de jogo | A lista de mesas | Cada mesa tem capa e cor próprias |

| Dúvida | Risco | Ficou |
|---|---|---|
| O mestre sem peça selecionada via uma folha quase vazia | Metade da tela sem uso | Planta em miniatura com as salas numeradas e quem está em cada uma. Clicar revela ou cobre, com Ctrl+Z |
| Um campo só para dano e cura, com sinal | Quem esquece o "+" machuca em vez de curar | Botões Dano e Cura. Pelo teclado o sinal continua valendo: 7 tira, +5 devolve |
| Resistências numa lista separada | Repetia os seis atributos | Cada atributo tem o teste em cima e a resistência embaixo |
| Aviso novo empurra o mapa | O tabuleiro pula no meio da jogada | O enquadramento segue o formato da tela e o caderno aberto ou fechado; aviso que entra e sai não mexe nele |
| A mesma tela no celular | Botões demais em volta de um mapa pequeno | Barra embaixo com o d20 no meio; o caderno abre por cima. Deitado, o varal só aparece no combate |

## Ataques, mira e animações

As regras vêm do SRD 5.1: corpo a corpo alcança 1,5 m; à distância há alcance normal e longo, e o longo tem desvantagem; 20 natural sempre acerta e 1 natural sempre erra; a largura do cone é igual à distância da origem; parede inteira corta a área; o que o livro dá em cubo (Teia, Graxa, Constrição vegetal, Onda trovejante) pega um quadrado de lados iguais aos da quadrícula. Nas magias em que o cubo é o tamanho do objeto (Desintegrar, Criação, Teletransporte), a ficha pede o alvo.

| Proposta inicial | Contestação | Ficou |
|---|---|---|
| O site anuncia "acertou" ou "errou" para a mesa | Ele não conhece cobertura, magia Escudo nem item mágico, e a CA do monstro é segredo | Só o mestre lê "CA 13: acerta". O golpe é neutro; quem confirma o acerto é o dano |
| Pedir o alvo em todo ataque | Três ataques por turno viram seis cliques | O alvo fica guardado por peça até cair, sumir ou alguém trocar |
| Bloquear ataque fora de alcance | O mestre pode ter motivo que o site não sabe | Avisa em vermelho e deixa rolar |
| Aplicar todas as desvantagens sozinho | "Inimigo colado" tem exceções demais | Tiro longo aplica, com botão para desligar; inimigo colado só avisa |
| Pintar todo quadrado ao alcance | Um arco pinta o mapa inteiro | Quadrados até 9 m; além disso, contorno e anéis em quem dá para atingir |
| Peça tomba de lado ao cair | Deitada, cobre o vizinho | Encolhe até o chão com o X; de cima, só o X |
| Rolagem de monstro escondido sai como "Mestra: Rolagem" | Já diz que tem alguém ali | Só o mestre vê |

O que o tabuleiro não pode contar:

- Mirar num baú funciona igual para o de verdade e para o mímico. O falso também não mostra condição, queda nem dano ao jogador, e só criatura de um quadrado pode se disfarçar.
- Avisos de parede e de inimigo colado usam apenas o que aquela pessoa vê.
- Numa área, cada tela calcula os quadrados com o mapa que tem. Explosão com centro na névoa só aparece para o mestre.

Como foi feito: o servidor manda no diário quem atacou ou usou uma magia/habilidade, com o tema e a forma (`fx` em `shared/room.ts`, pelo comando `rolar` ou por `efeito` quando não há dados), e cada tela encena. `shared/effects.ts` mapeia todas as 319 magias, características de classe, traços raciais, poderes contados e sopros de monstros em 19 temas desenhados à mão × 7 formas no tabuleiro (`src/board/fx.ts` e `src/board/textures.ts`), cada um com seu som sintetizado em `src/ui/sound.ts`. A pose do golpe muda a pintura, nunca a posição, o clique ou o balão; curas e bênçãos nunca sobrescrevem o alvo de combate guardado, e lançar continua separado de gastar espaço ou bolinha. Com movimento reduzido (do sistema ou do menu da mesa), sobram o número e o desenho parado.

## Concentração

É o que mais se esquece no 5e: a magia que continua valendo, e o teste que o dano cobra.

| Dúvida | Risco | Ficou |
|---|---|---|
| Usar o pedido de teste que já existe | Só há um por vez, e o dano cai no meio da resistência de outra magia | Cada peça guarda os testes que deve. A linha do dano é a chave: desfeito o dano, o teste sai junto |
| A magia acaba sozinha quando a pessoa cai | O mestre pode desfazer o dano, e a magia não voltaria | O papel diz que acabou e traz "Encerrar". Fica à vista até alguém clicar |
| Lançar outra por engano derruba a primeira | Só se descobre depois | A ficha avisa embaixo do botão, antes do clique: "Lançar encerra a concentração em Teia" |
| Lançar de novo a mesma magia | Contaria como trocar, e sairia uma linha à toa no diário | É a mesma: nada muda, e o teste que faltava continua faltando |
| Quem rola o teste do personagem | O mestre rola por hábito, e o jogador perde o dado dele | O botão amarelo é do dono. O mestre tem "Rolar daqui", discreto, e o X dele dispensa o teste |
| Monstro que se concentra | O nome da magia entrega o plano do mestre | O jogador vê que ele se concentra e se manteve ou perdeu. O nome é só do mestre |
| Selo vermelho, como as outras condições | Concentrar não é mal nenhum | Estrela roxa, fora da conta vermelha do varal |

Regras do SRD 5.1 usadas: resistência de Constituição com CD 10 ou metade do dano, o que for maior, uma para cada golpe; outra magia de concentração, ficar incapacitado ou morrer encerram; largar não gasta ação. O 20 natural não salva, porque resistência não tem acerto automático. Dano que os PV temporários seguraram também cobra o teste.

`shared/focus.ts` tem a conta; `src/table/Focus.tsx`, os papéis.

## Áreas que ficam no mapa

A animação mostra a magia acontecer; o que faltava era lembrar, três turnos depois, onde estava a teia.

| Dúvida | Risco | Ficou |
|---|---|---|
| Um botão "Fixar no mapa" depois de lançar | Mais um clique, esquecido no meio do combate | Magia que dura já fica. A caixa "Fica no mapa", na mira, desliga para aquela vez |
| O site apaga a área quando o prazo ou a concentração acaba | A mesa pode ter decidido outra coisa, e o que some sozinho ninguém vê sumir | A etiqueta diz "acabou" e um papel oferece "Apagar" ou "Deixar no mapa" |
| Quando passa uma rodada | No fim da lista, a magia de quem joga por último duraria menos | Quando a vez volta a quem jogava no momento em que a área entrou. Fora do combate ninguém conta, e o que faltava continua faltando |
| Lançar de novo para mudar de lugar | Duas esferas flamejantes no mapa, e a contagem do zero | Enquanto a pessoa segura a mesma magia, a área só muda de lugar |
| Arrastar pelo desenho | A área cobre meio mapa, e mover a vista viraria mover a névoa | Só pela etiqueta, que fica sempre à vista na beira da tela |
| Aura em volta de alguém (Guardiões espirituais, Campo antimagia) | Apontar o centro em si mesmo, e arrastar a cada passo | Nasce em volta de quem lança, conta da borda da criatura e anda com ela. Cabana e globo ficam parados, como no livro |
| O site tira os PV de quem entra | Cada magia cobra de um jeito, na entrada ou no começo da vez | O bilhete da vez diz "dentro de Teia". O balão da área seleciona quem está nela, e o mestre aplica |
| Névoa que atrapalha a visão | Cegueira em área tem exceções demais, e o mapa do jogador apagaria no meio da luta | É desenho. Quem vê o quê, ali dentro, é da mesa |

O que o tabuleiro não pode contar:

- O jogador recebe a área lançada por um personagem, a que anda com uma peça que ele vê e a que nasce em lugar revelado. A que está na névoa diria que ali tem algo.
- Magia de quem está escondido, e não é personagem, nasce escondida.
- Quantas rodadas faltam numa área que não veio de um personagem, e qual concentração a mantém, só o mestre sabe.

São até 40 por mapa. `shared/zones.ts` tem o lugar, a contagem e a lista das 44 magias que ficam; `src/table/Zones.tsx`, o balão, o papel e a ferramenta; o desenho está em `src/board/board.ts` e entra na imagem do chão parado, sem custo por quadro.

## Inspiração

| Dúvida | Risco | Ficou |
|---|---|---|
| Quando ela se gasta | Clicou sem querer e perdeu | O clique só prepara. Ela sai junto com o próximo d20, no mesmo comando, e até lá dá para guardar |
| Dois cliques, ou duas abas | Duas rolagens com uma Inspiração só | O servidor confere e recusa a segunda |
| Com desvantagem | A conta do livro é fácil de esquecer | Uma anula a outra: um d20 só, e a Inspiração se gasta |
| Quem vê | Segredo aqui só atrapalha | A mesa toda: a estrela está no papel do varal e o diário diz em que rolagem ela saiu |
| Jogador dar a sua a outro, que o livro permite | Mais um botão para um caso raro | O mestre recolhe de um e dá ao outro |

## A vez, o caminho e o bilhete

Na vez, a pessoa fazia três viagens: arrastava a peça no mapa, abria a ficha para achar o ataque e esperava o mestre clicar em "Próximo". Agora o que ela precisa está num papel só, perto da mão, e o mapa mostra o resto.

| Dúvida | Risco | Ficou |
|---|---|---|
| O caminho desvia de quem está escondido | O desvio num quadrado vazio denuncia a emboscada | A conta usa só o que está na tela de quem move. O escondido não entra nela |
| Um clique no mapa anda | Dedo e mouse erram, e o movimento se gasta | No toque, o primeiro mostra e o segundo confirma. Voltar devolve a peça e os metros ao começo da vez |
| Passou do deslocamento | Proibir atrapalha magia, montaria e regra da casa | O bilhete diz quanto passou, em vermelho. Arrastar continua livre |
| Contar os metros em linha reta | Dar a volta na parede sairia de graça | O comando leva o caminho, e o servidor conta os passos. Caminho que não encaixa vale como linha reta |
| Andar por lava, morro ou terreno difícil | O site não sabe o que atrapalha cada um | O clique não leva ninguém para a lava nem sobe parede; quem quiser, arrasta. Terreno difícil é com o mestre |
| Só o mestre passa a vez | Todos esperam ele voltar do livro | Quem joga passa a própria. Se os dois clicam juntos, passa uma vez só |
| A tecla N passa a vez | Quem digita achando que está em outra janela passa sem querer, e só o mestre volta | Para quem joga, o primeiro N avisa e o segundo passa |
| Quem caiu da conexão na própria vez | A mesa para | A vez dele aparece na mão do mestre, e o papel no varal diz "fora" |
| Metros que o monstro andou | Contam o que o mestre faz com quem está escondido | Só o mestre e o dono da peça recebem |
| Condição muda a conta sozinha | Ver "Condições sem regra automática", no começo | O bilhete mostra a condição e a regra. Os números não mudam |
| "Se eu for até a pilastra, o dragão me alcança?" | A linha reta atravessa parede, e a resposta sai errada | A régua dá a linha reta e, do lado, quanto a criatura anda a pé até encostar |
| Medir a partir de um monstro | O número de vezes diria ao jogador o deslocamento dele | Em quantas vezes chega, só para a própria peça ou para o mestre. O jogador lê os metros |
| Régua à vista de todos | Mostra o plano de quem ainda está pensando | Só quem mede vê, e nada vai para o servidor |
| Ação, bônus e reação | Contar sozinho erra com surto de ação, ataque extra e poder de classe | Três marcas que a pessoa risca se quiser. O site não deduz nem bloqueia |
| Marcas dos outros na tela | Mais uma coisa para todo mundo acompanhar, e o mestre contaria a reação do monstro | Ficam só na tela de quem marcou e somem se a página recarregar |
| Mapa inteiro no celular | A peça fica do tamanho de uma formiga | Na vez da pessoa a câmera chega perto dela, e volta quando a vez acaba |

`shared/walk.ts` acha o caminho; `src/table/hand.ts` diz o que cada pessoa tem na mão. Quem está na mira ou respondendo ao dano usa o mesmo lugar do bilhete: um papel por vez.

## Chamar quem está longe

A mesa joga à distância. Quem espera a vez abre outra aba, e o combate parava até alguém chamar por voz.

| Dúvida | Risco | Ficou |
|---|---|---|
| Pedir permissão de aviso ao entrar | Quem nega sem entender não é perguntado de novo pelo navegador | O nome e o ícone da aba chamam todos, sem permissão. O aviso do sistema só liga quando a pessoa pede, no menu da mesa |
| O nome da aba aparece em tela compartilhada | Conta segredo para quem assiste | Sai só do que a tela da pessoa já mostra. De bilhete, diz de quem é, e não o que está escrito |
| Vários chamados juntos | A aba pisca | Um por vez. O que faz a mesa esperar vem antes |
| Celular apaga a tela no meio da cena | Ao voltar, a conexão caiu | A tela fica acesa enquanto a sessão está aberta |

## Achar pelo nome

| Dúvida | Risco | Ficou |
|---|---|---|
| A busca acha o que o jogador não devia saber | Digitar "gob" revelaria a emboscada | Ela lê a mesma visão que desenha a tela. Nome de mapa, de sala e de escondido nem chega ao navegador de quem joga |
| Enter apressado | Apaga ou encerra sem querer | Nada na busca apaga nem encerra. Regra é só para ler |
| Perdoar erro de digitação | Com perdão sempre, "cor" traz "Medicina" | Só vale quando nada combinou de verdade |
| Peça escolhida na busca | A gaveta de peças abriria por cima do lugar dela | Uma tira diz onde clicar, e o mapa fica livre |
| Mais um botão no celular do mestre | Já não cabia nenhum | A lupa fica no menu do nome da mesa |
| Abrir o livro inteiro junto com a mesa | 1,4 MB de texto para quem talvez nunca procure | Magias, itens e regras descem na terceira letra digitada; a ficha de monstro, só quando o mestre abre uma |
| Mostrar o livro misturado com a mesa | "Goblin" traria a ficha antes do goblin que está no mapa | Uma pilha à parte, "No livro", depois do que é da mesa. Só passa na frente quem tem o nome exato: "teia" é a magia, não a condição que fala em teia |
| Abrir a seção de regra inteira | "Agarrar" fica no meio de duas páginas sobre ataque | Cada título abre só o seu pedaço, com um atalho para a seção toda |
| Esconder do jogador a ficha do monstro | O SRD é público, e quem quiser acha fora daqui | Não aparece na busca nem por atalho para quem joga. Não é segredo, é não estragar a surpresa sem querer |

As regras em `shared/rules.ts` são nossas, resumidas do SRD 5.1, com menos de 230 letras cada: cabem na ficha sem rolar.

## Chegar à mesa

| Dúvida | Risco | Ficou |
|---|---|---|
| Convite só no menu do nome da mesa | O mestre novo não acha, e a primeira noite para ali | Com o varal vazio, "Convidar jogadores" está nele. Chegando gente, volta a morar só no menu |
| Ficha pronta entra sozinha no mapa | Cai no meio da emboscada que o mestre está montando | O mestre põe, com um clique num papel que chama por nome. O grupo inteiro vai de uma vez |
| Quem terminou a ficha não se vê no mapa | Parece defeito, e a pessoa recarrega a página | Ela lê que quem põe é o mestre |
| Avisar toda vez que alguém está fora do mapa | Personagem que o mestre tirou de propósito viraria cobrança | Chama uma vez por mapa. Quem já esteve ali, ou foi dispensado no X, não chama de novo |
| Celular começa com o caderno fechado | Quem entra vê só o mapa e não sabe por onde começar | Um papel oferece recortar ou trazer a ficha, e o "?" da própria pessoa no varal abre o montador |
| Clique fora fecha o montador | No celular, um toque errado jogava a ficha fora | Com algo mudado, sair pergunta antes. Sem mudança, fecha direto |
| "Continuar" e depois "Sentar à mesa", para quem só veio pelo convite | Dois botões para uma decisão que a pessoa já tomou ao abrir o link | Dizer o nome já senta |
| Link de entrada aberto em outro aparelho | A pessoa pede no computador, abre no celular e entra só lá | A tela diz para abrir no mesmo aparelho, e manda olhar no spam |
| Escolher raça e classe só pela figura | Quem nunca jogou não sabe o que está escolhendo | Uma frase sobre a escolhida: o que a raça dá, tirado da tabela, e como é jogar com a classe (`CLASS_GIST`) |
| Retrato grande no alto do montador, no celular | Tomava a primeira tela e escondia que havia mais a escolher | Encolhe para o lado do nome. Raça, classe, PV e CA ficam presos junto do botão |
| Conjurador recém-criado não tem magia nenhuma | A escolha mora três telas abaixo na ficha, e a pessoa descobria na primeira vez de jogar | Um papel oferece escolher. Dispensado, não volta: há quem deixe as magias no papel |

## Avisos e esperas

| Dúvida | Risco | Ficou |
|---|---|---|
| Vários avisos ao mesmo tempo | No celular cobriam o mapa, e o botão do último ficava fora da tela | Um monte: os mais urgentes à vista, os outros embaixo, com o nome na beirada. Resolvido o de cima, o próximo sobe |
| Aviso que some sozinho | Embaixo do monte ninguém o veria | Está sempre à vista, e não tira o lugar de quem espera resposta |
| Recado de erro no alto da tela | Tampava o varal e o "Próximo" | Vem embaixo dos avisos, sem empurrar nenhum, e sai quando a pessoa faz outra coisa |
| Monstro mostrado, mas no breu | A iniciativa só chama quem o grupo vê, e ele sumia da ordem sem explicação | A regra fica. O mestre lê quem está no breu ao mostrar, e quem ficou fora ao começar o combate, com um botão para pôr na ordem |
| Ficha comprida | Rolar até as perícias tirava os PV da tela | Uma fita no alto acompanha: nome, vida e um atalho para cada parte. Nada desce quando ela entra |
| Tela vazia enquanto carrega | Parece que travou | O d20 rola no lugar. Só aparece se demorar, para a espera curta não piscar |

## Lugar para o que importa

| Dúvida | Risco | Ficou |
|---|---|---|
| "Próximo", voltar e "Encerrar" dentro do varal | Num notebook sobravam dois papéis da ordem para o mestre ver | Descem para baixo dos botões do alto. No celular, onde o varal tem a linha dele, continuam no fim |
| A rodada só no varal | O papel rola para fora assim que a vez anda | Fica também na etiqueta, no lugar do número da sessão |
| "Magia +5" no bilhete da vez | Rola o ataque sem nome, sem dano e sem gastar espaço, com a lista certa três telas abaixo | "Magias" abre a ficha já nas magias. O ataque sem nome continua lá e na busca |
| Balão de vida no celular | Não cabia ao lado: tampava a ferramenta e a própria peça | Vai por cima da peça, ou por baixo. Cobre um pouco do varal, nunca o bilhete da vez |
| Ponta do chapéu, asa e galhada | A caixa do desenho diz o tamanho da peça, e a tesoura cortava o que passava dela | O papel é medido pelo desenho (`paperOf`). A peça no mapa não muda de tamanho |
| Todo personagem é bolinha na planta | Herói de lápis vermelho parecia monstro | Monstro é losango |
| CA e percepção passiva só na ficha aberta | O mestre pergunta isso a noite inteira | Aparecem na lista de fichas, para quem pode ler a ficha |
| Nome comprido na caixa da mesa | Empurrava a figura e o selo para fora | O nome encolhe e para na terceira linha; a figura se ajusta ao que sobra |

## Desfazer, morte, portas, bilhetes, sinal e sons

A mesa joga normalmente on-line. Por isso não há modo de digitar dado físico, e o que chama a atenção de alguém (vez, bilhete, sinal) toca mesmo com a aba em segundo plano.

| Dúvida | Risco | Ficou |
|---|---|---|
| Desfazer volta o PV ao número de antes | Apagaria a cura ou o dano que veio depois | Tira só aquele golpe e refaz a conta com o que aconteceu depois, morte inclusive |
| Quem pode desfazer | Jogador apagando dano do mestre | O mestre desfaz tudo; o jogador, só o que ele mesmo fez, e nunca o próprio teste contra a morte |
| Teste contra a morte escondido, como em algumas mesas | On-line, ninguém sabe se o site travou | Contagem à vista de todos, na etiqueta da peça. Sucesso é bolinha e falha é xis, para não depender de cor |
| Monstro também rola contra a morte | Trabalho sem ganho para o mestre | Só personagem com ficha |
| Abrir a porta revela a sala | Mostrar não tem volta | O site pergunta qual sala, e "Deixar coberto" é uma resposta. Só o mestre abre |
| Jogador escreve bilhete para outro jogador | Vira conversa paralela que o mestre não vê | Só mestre para jogador e jogador para mestre |
| Segurar o clique em cima de uma peça aponta o lugar | O mestre pensa com um monstro escondido na mão e entrega onde ele está | Segurar vale no chão e em peça que a pessoa não pode arrastar. Para o resto, tecla O ou o botão |
| Confirmar antes de encerrar o combate, tirar peça, apagar relógio ou marcação | O mestre faz isso a noite inteira, e a pergunta vira clique automático | Um clique, com "Desfazer" por dez segundos e no Ctrl+Z. Ficam guardadas as doze últimas coisas |
| Combate devolvido depois que a mesa mudou | A ordem antiga apontaria para peça que já saiu | Entra só quem ainda está no mapa. Se outro combate começou, o site recusa e diz por quê |
| Tirar alguém da mesa e apagar ficha órfã | Não têm como voltar | Pedem um segundo clique, no mesmo lugar |
| Som ligado de início | Assusta quem está de fone ou em chamada | Desligado, por aparelho, com volume |

Regras do SRD 5.1 usadas: d20 de 10 para cima é sucesso; 1 natural vale duas falhas; 20 natural levanta com 1 PV; dano a 0 PV é uma falha, ou duas se for crítico; sobra de dano igual ao PV máximo mata na hora; quem está estável e leva dano recomeça a contagem.

O que continua sem vazar: bilhete não sai do servidor para mais ninguém; porta e sinal em lugar coberto não geram nem um quadro de rede para os jogadores; os sons saem só do que aquela tela já recebeu.

Os sons são sintetizados em `src/ui/sound.ts`, sem arquivo para baixar.

## Testes, luz, figurinhas, relógio e resumo

| Dúvida | Risco | Ficou |
|---|---|---|
| Quem chega no meio do combate | Rolar tudo de novo volta para a rodada 1 | Entra pela iniciativa que tirar; a vez e a rodada não mudam. No empate, quem já estava joga antes |
| Monstro caído na ordem | O mestre passa a vez de quem não joga | Pulado. Personagem a 0 PV continua, porque é na vez dele que rola contra a morte |
| Teste pedido com a CD na tela | O jogador sabe a conta antes de rolar | A CD só existe para o mestre. No teste escondido, nem o número volta para quem rolou |
| Resistência aplica o dano sozinha | O site não conhece Evasão nem resistência a frio | Os botões de tudo e de metade continuam ali; "Aplicar em todos" é um clique do mestre |
| O mestre recarrega a página com a resistência pela metade | O dano se perde | O bilhete volta, montado a partir do diário |
| Escuridão esconde o terreno | Seria uma segunda névoa, com outra regra | Revelar mostra o lugar; a luz mostra quem está nele. O chão no breu fica quase preto, mas desenhado |
| Colega no breu some do mapa | On-line, a pessoa acha que caiu da mesa | Personagem de jogador nunca some |
| O que vale para o diário e para "quem está à vista" | Cada um lê um diário diferente | Mapa e varal são de cada pessoa; o diário é do grupo: basta um enxergar |
| Penumbra dá desvantagem em Percepção | O site já não aplica desvantagem sozinho | Só desenha. Quem decide é o mestre |
| Tocha acaba depois de uma hora | Contar minuto dá trabalho e a mesa esquece | Acende e apaga; o tempo fica com o mestre, que pode usar um relógio |
| Figurinha no meio da tela | Tampa o mapa em toda piada | Cola no papel da pessoa e some em 4 segundos. Quem não tem papel aparece num bilhete pequeno |
| "Quero falar" como figurinha | Some antes de o mestre ver | A mão fica levantada, em fila, até o mestre passar a palavra |
| Relógio secreto | A mesa percebe que algo avançou | Não manda nada aos jogadores, nem linha no diário |
| Resumo escrito por IA | O briefing não quer narração automática | O diário conta fatos: falas do mestre, quem caiu, maior golpe, 20 e 1 naturais. O mestre corrige antes de alguém ler |

Regras do SRD 5.1 usadas: tocha dá luz plena até 6 m e penumbra por mais 6 m; visão no escuro alcança 18 m, trata penumbra como luz e escuridão como penumbra; 20 e 1 naturais não decidem teste nem resistência.

O que não vaza:

- Antes de ver o primeiro canto escuro, o jogador não recebe sinal de que o mapa tem escuridão.
- Tocha e parede debaixo da névoa não mudam o sombreado de quem joga.
- Monstro que ninguém do grupo enxerga não chega ao aparelho de nenhum jogador, nem no mapa, nem no varal, nem no diário. Se só um colega o vê, os outros o conhecem apenas pelo diário.
- A resistência dos monstros e o resumo ainda não revisado são só do mestre.

Como foi feito: `shared/light.ts` calcula uma letra por quadrado para cada pessoa (claro, penumbra, só visão no escuro, breu), no servidor, e a visão já sai filtrada. `shared/trial.ts` guarda o pedido de teste e as resistências dos monstros; `shared/recap.ts` monta o resumo.

## Gastos e descanso

| Dúvida | Risco | Ficou |
|---|---|---|
| Usar o poder desconta sozinho | O site não sabe quando a pessoa usou ki ou que círculo gastou | A pessoa marca a bolinha. Vale o que está marcado |
| Guardar o gasto junto da ficha | O formulário aberto antes do golpe apagaria o que foi gasto depois | Fica fora de `data`, como os testes contra a morte. O comando soma ou tira; não grava um número pronto |
| Jogador descansa quando quiser | Cada um num horário, e ninguém sabe se a noite passou | O descanso é do mestre e vale para quem ele marcar. O jogador pode acertar as próprias bolinhas |
| Dados de vida rolam sozinhos no descanso curto | Gastar é escolha de cada um | Cada jogador recebe um botão, um dado por clique. Também dá pela ficha, fora do combate |
| Descansar no meio do combate | Um clique errado enche os PV de todos | Recusado até o combate encerrar |
| Descanso longo no lugar do curto | Não tem como refazer a conta à mão | Desfazer devolve PV, temporários e gastos, mesmo que alguém já tenha levado dano depois |
| Quem rolou mal o dado de vida | Desfaria até sair um número bom | Só o mestre desfaz, e o dado volta junto |
| Quem está a 0 PV | Pela regra, descanso longo pede 1 PV | Vem desmarcado, e o mestre pode incluir. Quem morreu não descansa |
| Recuperação arcana e natural | O site escolheria os espaços pela pessoa | O papel diz quanto pode; a pessoa devolve as bolinhas e marca o uso |

Regras do SRD 5.1 usadas: dado de vida soma CON e nunca tira PV; no descanso longo voltam os PV, todos os espaços e metade dos dados de vida, no mínimo um. No curto voltam a magia de pacto, ki, surto de ação, retomar o fôlego, canalizar divindade, forma selvagem, sopro do draconato e, a partir do nível 5, a inspiração do bardo.

`shared/rest.ts` lista o que cada classe e raça gasta. Um teste confere que todo poder contado existe nas características daquele nível. Intervenção divina ficou de fora: quando dá certo, volta em sete dias, e não num descanso. A Canção de descanso do bardo também: quem ganha o dado extra soma em "Cura".

## Clima e som de fundo

| Dúvida | Risco | Ficou |
|---|---|---|
| Onde a neve cai | Nevar dentro da mina estraga a cena | Cada terreno é de dentro ou de fora, e o que o mestre pintou escuro conta como coberto. Se tudo lá fora está escuro, é noite, e continua caindo |
| O jogador vê a neve sobre a névoa? | Ela desenharia o que é céu aberto no mapa coberto | O servidor só manda os quadrados já revelados |
| Redesenhar o mapa a cada floco | Celular esquenta e a bateria vai embora | Uma folha transparente por cima, só com os flocos, a 30 quadros por segundo e parada em aba escondida |
| Animações desligadas | Flocos parados no ar não dizem nada | Nada cai. O som não depende disso |
| Som ligado de surpresa | Numa chamada de voz, o vento entra no microfone de todo mundo | Desligado até a pessoa ligar, separado dos sons de dado e golpe, com volume próprio |
| Arquivos de áudio | Peso e licença | Tudo feito no navegador com ruído filtrado: nenhum arquivo. Os estalos e pingos caem ao acaso, para não se ouvir a repetição |
| Volume | O fundo cobrir o aviso de que é a sua vez | Medido: cada fundo fica bem abaixo dos sons de golpe e de vez |
| Mapas que já existem | Começar a nevar na campanha de alguém | Continuam sem clima. Só os mapas prontos novos já vêm com o deles: neve na mina, chuva no naufrágio, pólen no palácio |
| Efeito nas regras | Chuva forte atrapalha Percepção, na regra | Só enfeite. O mestre pede o teste com desvantagem, se quiser |

## Subir de nível

| Dúvida | Risco | Ficou |
|---|---|---|
| Quando o dado de PV rola | Rolar, não gostar, fechar e rolar de novo | Ao confirmar, no servidor e no diário. Antes disso a tela só mostra de quanto a quanto vai |
| Média ou dado | Cada mesa usa um jeito | A média vem marcada, e o texto manda perguntar ao mestre |
| PV já acertados à mão | O passo a passo apagaria o que a pessoa rolou antes | Soma ao que a ficha tem. Se tudo foi na média, a ficha não guarda número nenhum e a conta segue sozinha |
| Constituição que sobe | O bônus vale para todos os níveis, e é fácil esquecer | Os PV mostrados já contam os níveis de trás |
| Dois cliques, ou duas abas | Subir dois níveis | O pedido diz a que nível quer chegar |
| Onde somar os dois pontos | Quem é novo não sabe; quem sabe não quer o site escolhendo | Vem somado no atributo principal da classe, à vista, e muda com um toque |
| Talento | O SRD só traz Agarrador | Guarda o nome na ficha, e ele conta no lugar dos dois pontos. O que ele dá, a pessoa anota |
| Magias | Escolher antes de ter o nível confunde a conta de quantas cabem | Depois de subir, no mesmo grimório de sempre |
| Quem está no chão | Subir de nível não é cura | Continua com 0 PV |
| Mestre subir a ficha de alguém | As escolhas são de quem joga | Só o dono. O mestre avisa na conversa |

## Termômetro do encontro

A ideia pedia a dificuldade "segundo as regras do SRD". O SRD 5.1 traz o XP de cada ND, mas não os limites por nível nem o peso do bando: eles estão nas Regras Básicas gratuitas de 2014, de onde vêm os quatro nomes (fácil, médio, difícil e mortal). O site usa só esses números, sem texto do livro. O SRD 5.2 tem outra tabela, com três faixas e sem peso do bando, para as regras de 2024; misturar as duas daria um palpite pior.

| Dúvida | Risco | Ficou |
|---|---|---|
| De quais monstros é a conta | Somar o mapa inteiro diria "mortal" em toda masmorra | De quem está na luta: os que os jogadores veem, os do combate, os da sala aberta ou os que o mestre selecionou |
| Monstro caído | Contar quem já morreu | Não conta: durante a luta o termômetro mostra o que falta |
| Quem é o grupo | Ficha antiga na gaveta pesar na conta | Quem está no mapa. Preparando outro mapa, as fichas de quem está na mesa. Morto não conta |
| Criatura ajustada | O ND deixaria de valer, e o site não sabe calcular outro | Conta o ND do livro e avisa que há ajuste |
| Aliado do grupo | O site não sabe de que lado o monstro está | Conta como inimigo. Selecionando as peças certas, a conta é só delas |
| O jogador vê? | Saber que é mortal antes de abrir a porta | Só o mestre |

## Desenhar mais rápido

| Dúvida | Risco | Ficou |
|---|---|---|
| Retângulo cheio ou só a borda | Um só não faz uma sala: falta a parede ou falta o chão | Os dois. Contorno com parede, balde com piso no meio, e a sala está pronta em um arrasto e um clique |
| Até onde vai o balde | No terreno, o degrau de um salão seria achatado junto | Para onde o terreno **ou** a altura muda: enche o que o olho vê como uma mancha só |
| O mesmo balde na névoa | Encher "o que está coberto" revelaria o mapa inteiro | Em Revelar, Luz e Marcar sala nova ele pensa em sala: vai até as paredes e as portas, com elas junto |
| Conta-gotas copia a altura? | Um telhado de grama na altura 3 voltaria como chão | Copia quando ela foge do costume daquele terreno, e o painel diz qual é. Escolher outro terreno na gaveta zera |
| Alt+clique em tela de toque | Não existe Alt | Um botão, que vale para um clique só |
| Arrasto longo sem régua | Contar quadrado no olho | O canto mostra "9 × 3" enquanto se arrasta |

## Roteiro das salas

| Dúvida | Risco | Ficou |
|---|---|---|
| Um campo só de notas | O mestre teria que selecionar o pedaço que pode ler, com a CD da armadilha na linha de baixo | Dois campos: "Para ler em voz alta" e "Só para você". O botão só conhece o primeiro |
| Mandar a fala sozinho ao revelar | Às vezes o mestre lê com a própria voz, ou muda de ideia | O papel sobe com o texto inteiro, e quem manda ao diário é ele. Já mandado, o papel não volta |
| Onde guardar | Uma lista à parte perderia o passo da sala | Dentro da sala, no mapa: apagar a marcação e desfazer devolve tudo, e redesenhar não perde o texto |
| Vazar pela visão do jogador | Sala revelada passa a existir para ele? | Não: quem joga nunca recebe a lista de salas, só os quadrados. Um teste revela a sala e procura o texto |

## Mochila e tesouro

| Dúvida | Risco | Ficou |
|---|---|---|
| Guardar a mochila junto do resto da ficha | O jogador salva a ficha inteira: com o montador aberto, apagaria o que o mestre entregou nesse meio-tempo | Mora na ficha, e viaja no arquivo dela, mas só os comandos `item.*` mexem. Salvar a ficha ignora o que vier ali |
| Trocar as anotações pela mochila | Quem já anotou os itens em texto perderia tudo | As anotações ficam. A lista é ao lado, e começa vazia |
| Guardar o texto do item na ficha | Cada varinha levaria um parágrafo para o servidor, e a correção da tradução não chegaria | Guarda o nome. A ficha acha o texto pelo nome, e item inventado vive da anotação |
| Abrir `itens-magicos.json` e `equipamentos.json` na mesa | 520 kB, com campos que ninguém lê | `shared/items.gen.json`, com 350 kB em disco, desce só quando alguém abre um item ou a janela de escolher |
| Poção só rola, e a pessoa soma os PV | Dois passos para a coisa mais comum do combate | Um clique rola, cura e desconta. O mestre desfaz, e a poção volta |
| Quem caiu beber a própria poção | A regra não deixa, e é o erro mais fácil de cometer | O site recusa e diz que um colega pode dar. Passar e dar de beber não conferem distância: isso é da mesa |
| Cargas voltarem sozinhas ao amanhecer | Cada item tem a sua conta, e o site não sabe quando amanhece | Dois botões. O texto do item diz quanto volta |
| Somar o peso | Pouca mesa usa, e o aviso seria barulho | O peso aparece em cada item, sem conta |
| Tesouro entregue em segredo | Uma linha no diário contaria para todos | Vira bilhete para quem recebeu. Com "Fichas abertas", a mochila inteira é da mesa |
| Arma na mochila já atacar | O site não sabe se ela está na mão | Arma do livro tem "Pôr nos ataques". A mágica se monta em Ataques |

## O diário

| Dúvida | Risco | Ficou |
|---|---|---|
| Tudo num fluxo só | O que o mestre contou se perde no meio de cem rolagens | "Tudo", "História" (narração, bilhetes, sessões e resumo) e "Rolagens" |
| A hora em toda linha | Metade do que se lia era "20:21" | Aparece quando o minuto muda. O começo e o fim da sessão levam o dia, porque o diário atravessa semanas |
| "16 = 16" | Conta que não é conta | Um dado sem bônus mostra só o resultado |
| Linha nova enquanto a pessoa lê mais acima | Puxar para baixo tira a leitura; calar esconde a novidade | Fica onde está, e um papel leva ao que chegou. Conta só o que o filtro mostra |

## Tela da mesa

| Dúvida | Risco | Ficou |
|---|---|---|
| Como a TV recebe a visão do grupo | Ela entra com a conta do mestre: se pedisse a visão de jogador depois de ligar, a primeira mensagem já traria o mapa inteiro | O pedido vai no endereço da conexão. O servidor já abre como tela, e a visão do mestre nunca chega àquele aparelho |
| Quem pode abrir | Só o mestre obrigaria a deixar a conta dele na TV da sala | Qualquer pessoa da mesa. A tela não é de ninguém: a ficha, a vida e os bilhetes de quem entrou não aparecem, e todas mostram a mesma coisa |
| Jogar pela TV | Ela está com a conta de alguém, e qualquer um passa na frente | A tela só mostra. O servidor recusa qualquer comando que venha dela |
| Como o mestre comanda | Um controle remoto cheio de botões vira mais uma coisa para cuidar | Ela se arruma sozinha: segue o mapa aberto, enquadra o que já foi visto e chega perto de quem joga quando o mapa é grande. Ao mestre sobram a capa, ver de cima e a folha |
| Onde fica o que ele mandou | Num aviso passageiro, a TV que recarrega perde | No estado da mesa. O controle só aparece com uma tela ligada |
| Folha avulsa na TV | Ninguém está com o mouse para fechar, e ela taparia o combate | Abre quando o mestre mostra, e um aviso fica na tela dele até tirar. Recolher ou apagar também tira |
| TV esquecida ligada | O nome de quem abriu aparece como presente | A tela não conta como gente na lista |
| Quem está em volta da TV sem aparelho | O varal o mostraria apagado, como "fora agora" | Na tela ninguém está fora |
| Alguém arrasta o mapa com o dedo | O mapa fica torto até o mestre levantar | Vinte segundos depois a câmera volta ao lugar |
| Testes pedidos | O pedido na TV diria a todos quem está rolando no escuro | Não aparecem. Cada um recebe no próprio aparelho, e o resultado aberto cai na TV como qualquer dado |

## Folhas avulsas

| Dúvida | Risco | Ficou |
|---|---|---|
| Abrir na tela de quem joga | Cobrir a mira ou a ficha que a pessoa está montando | Abre sozinha. Com mira ou outra janela aberta, vira um papel no monte, à espera |
| Onde mora o texto | Copiado em cada linha do diário, o erro de digitação ficaria lá para sempre | Numa linha só do banco, por folha. O diário guarda que foi mostrada e aponta para ela |
| Mostrou a errada | O que foi visto não se desvê, mas pode sair da mão | "Recolher" fecha a folha em todas as telas e tira o "Ler" do diário |
| Folha só para uma pessoa | Duas formas de segredo, com regras parecidas | Para uma pessoa já existe o bilhete. A folha é de todos |
| Imagem enviada pelo mestre | Arquivo para guardar, moderar e pagar | Os recortes do site: monstro, gente ou objeto. Quatro papéis mudam a cara da folha |
| Vazar antes da hora | O título já conta a surpresa | Quem joga só recebe as que foram mostradas, e escrever uma não manda nada para ele |

## Fichas: classes, importador e folheto

| Dúvida | Risco | Ficou |
|---|---|---|
| Consultar a dnd5eapi.co durante o jogo | Texto em inglês, e a ficha para de abrir se o serviço cair | `scripts/classes.mjs` lê a base dela uma vez e grava `shared/classes.gen.ts`. O texto em português é nosso, em `shared/classes.text.ts` |
| Onde guardar o SRD inteiro traduzido | No D1, toda correção de texto viraria migração | Arquivos em `public/srd/`, gerados por `scripts/srd.mjs` de um commit fixo da base. Quem precisar de um assunto baixa só o arquivo dele |
| Magias na ficha | 400 kB de texto para quem nunca conjura | `shared/spells.gen.json` só desce ao abrir a ficha de um conjurador. A ficha guarda os ids |
| Lista de magias só com nome e escola | Escolher uma pedia abrir o texto das trinta | Cada linha diz dano ou cura, alcance e o que ela pede. O texto continua em "Ler" |
| A conta de magias no alto da lista | Sumia na primeira rolada | Mora junto do "Salvar". "Escolhidas" mostra só as marcadas |
| Quem nunca conjurou diante de trinta magias | Desiste, ou escolhe sem dano nem defesa | "Escolher por mim" completa o que falta com uma lista nossa (`STARTERS`), sem mexer no que já foi marcado, e nada é salvo antes de a pessoa ver |
| Fechar a escolha de magias pela metade | Perdia tudo sem avisar | Pergunta antes, como o montador |
| Lançar e gastar num clique só | Desistir da mira deixaria o espaço gasto | Rolar e "Gastar" são botões separados |
| Subclasse fora do SRD | Não podemos trazer as regras | Guarda o nome, tira as características da subclasse do SRD e avisa para anotar |
| Importar e salvar direto | Leitura errada vira ficha errada sem ninguém ver | Abre o montador preenchido, com a lista do que conferir. Nada é salvo antes |
| PV e CA diferentes da conta do site | Recalcular apaga PV rolados e item mágico | Vale o número da ficha, em `fixed`, e a tela diz quanto a conta daria |
| Raça ou classe que o site não tem | Trocar em silêncio | Usa a mais próxima, mantém os atributos finais e avisa |
| Enviar o PDF ao servidor | Guardar arquivo dos outros sem precisar | A leitura é no navegador. A biblioteca (`pdfjs-dist`) só é baixada quando alguém escolhe um PDF |
| Limitar as perícias à conta da regra | Talento e mestre dão perícia a mais | Conta e avisa, mas deixa |
| Abrir o folheto sozinho na primeira vez | Tapa a mesa de quem já sabe | Fica no `?`, no nome da mesa, na entrada e onde falta ficha |

Armas mágicas e ataques próprios:

| Dúvida | Risco | Ficou |
|---|---|---|
| Aceitar qualquer arma em `weapons` | Ficha já salva ou baixada deixaria de abrir | `weapons` continua igual. As próprias ficam em `arms`, um campo opcional |
| Ataque em branco, com acerto e dano digitados | Sobe de nível e o número fica velho; o site não sabe se é arco ou espada | Toda arma parte de uma do livro, que dá alcance, desenho e atributo. Só muda o que a pessoa disser |
| Três armas: a comum, a mágica e a encantada | A lista de ataques fica maior que a tela | Dar algo a uma arma do livro a tira da lista comum |
| Dano extra em botão separado | Duas rolagens por golpe, e o crítico dobraria só uma | Uma fórmula só (`1d8+1d6+4`); o crítico dobra todos os dados |
| Resistência a um dos dois tipos de dano | O site não sabe quanto do total é fogo | O tipo aparece na linha; quem aplica é o mestre, como nos monstros |
| Adivinhar arma mágica ao importar | +2 só no acerto costuma ser estilo de luta | Vira mágica só se acerto e dano sobem o mesmo tanto, de 1 a 3, e a lista de conferência avisa |
| Espada de fogo solta bola de fogo | Parece magia | O golpe é o da arma, na cor do elemento |

Duas correções sobre a base: os aumentos de atributo do ladino e uma característica do domínio da Vida que ela não marca como de subclasse. Estão comentadas no script.

O PDF do D&D Beyond não declara formulário: os valores estão nas anotações de cada página, e por isso a leitura é por página. Na ficha oficial há quem escreva o modificador no lugar do valor; o par "16 e +3" se explica em qualquer ordem.

## Bestiário em lotes, terrenos e objetos

O SRD tem 334 monstros e o catálogo começou com 14. Os outros 320 vieram da base por `scripts/monstros.mjs`, em seis lotes, porque cada um precisa de desenho próprio: com a arte de outro, a mesa não sabe quem é quem. O script lê ataques, áreas e resistências do texto da base; os 14 primeiros continuam escritos à mão.

Só entra o que está no SRD. Observador, devorador de mentes e outros do Manual dos Monstros ficaram de fora do documento aberto, e por isso ficam de fora daqui.

As peças agora vão até 4 quadrados de lado. Posta na beirada, a grande encosta nela em vez de sobrar para fora do mapa.

Acabaram as letras minúsculas para terreno: os novos usam maiúsculas, e a camada continua com um caractere por quadrado. Rocha e cerca viva são paredes; espinheiro é perigo, e ninguém entra nele por um clique.

A gaveta de peças separa os monstros por tipo e tem três botões para mostrar só monstros, gente ou objetos. A busca aceita também o nome em inglês. Com o bestiário inteiro, abrir a gaveta pintava mais de 400 desenhos de uma vez e travava a tela; agora ela pinta só os que estão à vista ou perto disso (`lazy` no `Cutout`).

Teia, gavinha, tapete e toque da lâmia acertam sem ferir: rolam para acertar, dizem o que fazem com o alvo e não oferecem dano. O guinchador, a névoa do vampiro, a rã e o cavalo-marinho não têm ataque na ficha do SRD.

### Bando e ajuste de uma criatura

| Dúvida | Risco | Ficou |
|---|---|---|
| "Goblin, Goblin 2" ou "Goblin 1, Goblin 2" | Sem o 1, "o Goblin" pode ser qualquer um | Um sozinho fica sem número; quando chega o segundo, o primeiro vira o 1 |
| Renomear quem já está na mesa | O nome mudar na frente dos jogadores diria que há reforço escondido | Só muda quem eles ainda não viram. O que já conhecem continua "Goblin", e o próximo é o 2 |
| Onde cai o bando | Metade do outro lado da parede, um em cima do baú, outro na lava | Espalha andando a partir do clique: parede, porta fechada, muro, perigo e peça no caminho seguram. O mapa pinta os quadrados antes, com a mesma conta do servidor |
| Não cabe todo mundo | Pôr três de seis e ninguém notar | Não põe nenhum e diz quantos cabem |
| Chefe e variante | Copiar o monstro inteiro para a peça congelaria a ficha do livro | A peça guarda só o que mudou (PV, CA, ataques). Salvar sem mudar nada não guarda cópia |
| PV máximo muda no meio da luta | Curar ou matar sem querer | Quem estava inteiro continua inteiro; quem apanhou guarda os PV que tem |
| O jogador percebe? | CA e ataque novos na tela dele | Nada disso sai do mestre |

## Navio, mar e mapas prontos

Doze terrenos (convés, tábuas podres, casco de navio, mar fundo, ondas, redemoinho, algas, recife de coral, areia molhada, cascalho, pedra com limo e moedas de ouro) e 28 objetos, com os desenhos em `src/ink/sea.ts`. Casco é parede; redemoinho é perigo. Mastro e coqueiro fecham o caminho, e o lampião ilumina como a tocha.

| Dúvida | Risco | Ficou |
|---|---|---|
| Navio como peça grande ou como terreno | Peça única não tem sala, altura nem luz por dentro | É terreno: casco, convés e tábuas. O mestre desenha o navio que quiser, inteiro ou partido |
| 28 objetos a mais na mesma lista | Achar um barril passa a exigir rolagem | Grupo próprio na gaveta, "Navio e mar", e a busca aceita "navio", "mar" e "pirata" |
| Mapa pronto só na criação da mesa | Quem já tem mesa nunca veria o navio | Comando `mapa.pronto`, em "Folha nova". Entra sem ir para a mesa: só o mestre vê |
| Trazer o mapa e já abrir para todos | Interrompe a cena em que o grupo está | Os jogadores continuam onde estão até o mestre pôr na mesa |
| Mar inteiro em movimento | Cada quadrado vivo repintava os vizinhos vivos da frente, e o naufrágio travava a tela do mestre a cada passo da animação | Quem também se mexe fica para a própria vez, em `paintAnimated` |

### Mapa em arquivo

| Dúvida | Risco | Ficou |
|---|---|---|
| O que vai no arquivo | Levar a partida inteira: fichas dos outros, quem já viu o quê, monstro pela metade | Só o que o mestre preparou. Dano, condições, névoa aberta, personagens e magia no ar ficam |
| Monstro que já foi mostrado | Aparecer de cara na próxima mesa | Volta escondido. O disfarçado continua à vista, que é o disfarce dele |
| Arquivo feito à mão ou por outro programa | Camada de outro tamanho, monstro que não existe, peça fora do papel | O navegador confere antes de mandar e diz o que há de errado; o servidor confere de novo com o mesmo molde |
| Tamanho da peça | Um goblin 4×4 | Vem do bestiário, não do arquivo |
| Trazer duas vezes | Peças e salas com a mesma identidade se misturariam | Tudo ganha identidade nova |
| Folhas avulsas | Elas são da mesa, não do mapa | Não vão |
| Trazer na hora ou perguntar antes | Abrir o arquivo errado e sujar a lista | A folha mostra o que há nele, e só então "Trazer este mapa" |

## Palácio, corte e símbolos de terreno

Doze terrenos novos (xadrez real, mosaico dourado, parede de mármore, vitral, tapete real, parquet, azulejo, grade de ferro, espelho d'água, jardim real, telhado real e escadaria) e 26 objetos em `src/ink/palace.ts`, no grupo "Palácio e corte" da gaveta. Parede de mármore, vitral, grade de ferro e telhado são paredes; mosaico dourado, vitral e espelho d'água são animados, e o espelho d'água escorre em cascata quando erguido. Candelabro, braseiro real e lustre de cristal iluminam e tremeluzem como a tocha e o lampião, cada um com versão apagada.

As cinco últimas letras maiúsculas (`I`, `J`, `Q`, `Y`, `Z`) entraram aqui; depois delas, a camada segue com um caractere por quadrado usando símbolos ASCII imprimíveis (`=`, `+`, `#`, `*`, `~`, `^`, `@`), sem dígitos `0`–`9` (que o JavaScript puxaria para o início de `Object.keys`, tirando "Apagar" da primeira casa da paleta) nem `.` ou `?`. Assim todos os mapas já gravados continuam válidos sem migração.

O **Palácio da Rosa Dourada** (45 por 30, 11 áreas) junta todos os terrenos e objetos novos: começa revelado nos jardins da entrada, já mostrando a fachada de mármore e vitrais, traz emboscadas disfarçadas (`armadura`, `panoplia`, `leao` e `bau`) e alterna salões ensolarados com salas escuras à luz de candelabros e braseiros.

## Taverna, forja e templo

Doze terrenos novos (4 por cenário, usando símbolos ASCII imprimíveis sem dígitos nem `.` ou `?`): palha (`%`), parede enxaimel (`:`), telha de barro (`/`) e lajota de barro (`_`) para taverna e vila; basalto (`[`), obsidiana (`]`), grade metálica (`&`) e brasas vivas (`!`) para forja e vulcão; arenito (`(`), muro de arenito (`)`), laje de cripta (`;`) e areia movediça (`-`) para templo e cripta. Parede enxaimel, telha de barro, obsidiana e muro de arenito são paredes; brasas vivas e areia movediça são perigos; grade metálica, brasas vivas e areia movediça são animadas. Brasas vivas também soltam fagulhas no clima `brasas`, e `%`, `:`, `_`, `&` e `;` contam como áreas abrigadas.

Foram adicionados 39 objetos desenhados à mão em três módulos novos (`src/ink/tavern.ts`, `src/ink/forge.ts` e `src/ink/temple.ts`), organizados nos grupos "Taverna e vila", "Forja e masmorra" e "Templo e cripta" da gaveta de Peças e com palavras-chave próprias na busca. Sete deles iluminam e tremeluzem (com versão apagada): `fogao`, `castical`, `fornalha`, `cadinho`, `runa`, `pira` e `incensario`. Os itens estruturais e grandes bloqueiam o passo em `shared/walk.ts`; os baixos e planos (como `alcapao`, `trilho` e `urna`) ficam livres.

Os três novos mapas prontos fecham o conjunto com seis cenários:

- **Estalagem do Javali Caolho** (36 por 24, 8 áreas, clima `folhas`, sons `fogueira` e `vento`): praça da vila, salão, cozinha, estábulo, quartos, adega, túnel dos contrabandistas e quintal com trigal.
- **Forja de Cinza e Ferro** (38 por 26, 8 áreas, clima `brasas`, sons `caverna` e `fogueira`): patamar das cinzas, galeria dos trilhos, casa das engrenagens, salão das bigornas, ponte sobre o magma, câmara de fundição, cofre das runas e fendas de obsidiana.
- **Santuário das Areias Esquecidas** (40 por 26, 8 áreas, clima `polen`, sons `vento` e `caverna`): oásis da caravana, pátio dos obeliscos, galeria das serpentes, salão do disco solar, câmara das urnas, ossário soterrado, cripta do faraó e dunas com espinheiros.

## Costa, charco e a primeira aventura pronta

Dezesseis terrenos novos: entulho (`$`), pântano morto (`,`), paliçada (`|`), passarela de andaime (`<`), sulcos de trenó (`>`), areia de maré (`{`), falésia (`}`), chão eletrizado (`'`), lona (`ã`), horta (`é`), recife rúnico (`õ`), muro em ruínas (`ú`), poça de chuva (`ç`), sopro do mar (`â`), talude de terra (`ê`) e gás de pântano (`á`). Paliçada, falésia e muro em ruínas são paredes; chão eletrizado e sopro do mar são perigos. Os símbolos ASCII acabaram, e por isso entraram letras acentuadas: cada uma ainda é um caractere só para o JavaScript, e os mapas gravados seguem válidos.

São 24 objetos em `src/ink/coast.ts` (grupo "Costa e charco"), 26 pessoas em `src/ink/harbor.ts` e 22 monstros em `src/ink/storm.ts`.

| Escolha | Alternativa | Por quê |
| --- | --- | --- |
| Monstros próprios em `shared/own.ts`, fora do gerado | Somar a `monsters.gen.ts` | O teste que compara o catálogo com o SRD continua valendo para os 334, e ninguém confunde o que é de lá com o que é daqui |
| Fichas próprias à parte (`own.sheets.ts`), carregadas ao abrir | Junto do catálogo | Quem só joga não baixa a ficha de quem está escondido |
| Aventura original | Copiar um livro publicado | O site é aberto. História, nomes, mapas, fichas e textos foram escritos aqui |
| Um comando (`aventura.pronta`) que traz tudo ou nada | Mapa por mapa | Aventura sem as folhas ou sem o último mapa não se joga |
| Guia do mestre como folha guardada | Tela nova | A folha já só aparece para o mestre até ele mostrar |

`shared/adventure.test.ts` passa os cinco mapas pela conferência dos mapas prontos e exige que todo terreno, objeto, pessoa e monstro deste lote apareça em algum lugar.

## Casa assombrada e aventura pronta

Seis terrenos novos: parede de lambri (`à`), assoalho empoeirado (`è`), terra escorada (`ì`), barro batido (`í`), água turva (`ó`) e névoa (`ô`). Lambri e terra escorada são paredes; a névoa é perigo, e conta como céu aberto. Mais 25 objetos e 9 tipos de gente, em `src/ink/haunted.ts`, no grupo "Casa assombrada" da gaveta.

**A Casa do Penhor** usa tudo isso em três mapas. O gênero é o da casa mal-assombrada; história, nomes, plantas e textos são nossos, e os monstros são os do SRD 5.1. Aventura publicada não vira modelo aqui, nem com os nomes trocados: quem tem o livro joga com ele do lado e monta os mapas com as mesmas peças.

| Dúvida | Risco | Ficou |
|---|---|---|
| Um mapa por andar | Só um mapa fica na mesa, e numa casa o grupo se separa | Os andares dividem a mesma folha, e as escadas levam de um ao outro |
| Aventura junto dos mapas soltos | Mesa nova com nove mapas, e três deles sem sentido fora da ordem | Escolha à parte, na mesa nova e em "Folha nova". O comando é `aventura.pronta` |
| Porta secreta | Um vão na parede já conta o segredo | Porta escondida vira parede para quem joga: desenho, altura e luz, em `withSecretDoors`. O mestre vê a porta |
| Porta secreta em sala escura | O quadrado dela continuava breu no meio de uma parede clara, e a tocha passava | A escuridão também é copiada da parede vizinha |
| Portão, levadiça e laje | Seriam enfeite, e a mira atravessaria | `isDoor` vale para os quatro. O mímico com cara de porta continua sem contar |

### Escadas ligadas

A escada da casa era um terreno vermelho em quatro alturas, e na tela parecia um palco quebrado. Virou peça: `escadasobe` e `escadadesce`, com degraus, corrimão e passadeira.

| Dúvida | Risco | Ficou |
|---|---|---|
| Passar ao cruzar a escada ou ao parar nela | Quem só atravessa o corredor sumiria no meio do caminho | Só quem para nela passa |
| Chegar em cima da outra escada | Para voltar seria preciso sair e entrar de novo | Chega ao lado, no chão livre mais perto. Sem lugar, fica onde está |
| A sala da chegada está coberta | Revelar sozinho estragaria a surpresa; não avisar deixaria a pessoa num papel em branco | O mestre recebe a oferta de revelar, como na porta, e quem joga lê que o lugar ainda não foi mostrado |
| A outra ponta fica em outro mapa | A mesa mostra um mapa por vez: quem descesse sozinho sumiria | A peça espera, e o mestre leva o grupo com a mesa (`escada.grupo`) |
| Ligação só de ida | Apagar ou religar uma escada deixaria a outra levando ao nada | Uma aponta para a outra (`to`), e só vale se as duas concordam |
| Escada escondida | Quem pisasse nela por acaso descobriria o segredo | Para quem joga ela não leva; o mestre pode passar a peça |
| Quem joga vê aonde ela leva? | O nome do outro lado entrega o porão secreto | Só o mestre recebe `stairs` |

## Login: diferença em relação ao briefing

O briefing descreve o login do No Bet No Life como magic link. No código, ele é um **código de 6 dígitos**. Aqui foi feito o que o briefing pede (link de uso único, 15 minutos) e reaproveitada a parte de sessão: cookies de acesso e renovação, rotação e detecção de cópia.

O briefing cita o Resend. Como no No Bet No Life, ele é usado se houver chave; sem ela, o envio é do próprio Cloudflare, que já tem o domínio verificado.

Abrir o link não entra direto: a página pede um clique. Antivírus de e-mail abrem links sozinhos e queimariam o uso único.
