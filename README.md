# I'm the Master

Mesa de D&D 5e no navegador. O mestre desenha o mapa, revela sala por sala e controla os monstros; cada jogador vê só o que já foi descoberto, com a ficha ao lado. Sem senha e sem IA narrando: quem conta a história é o mestre.

O que cada escolha tem por trás está em [docs/decisoes.md](docs/decisoes.md).

## Como se joga

A página [/comecar](https://mesa.diuliano.com/comecar) explica passo a passo, para quem joga e para quem mestra, e abre sem entrar. [/treino](https://mesa.diuliano.com/treino) é uma mesa de mentira, só no navegador, para mexer à vontade. Dentro da mesa, o mesmo folheto abre com `?` ou pelo nome da mesa.

## Fichas

- **Montar:** raça e classe pela figura, do nível 1 ao 20. O site calcula PV, CA, perícias, ataques, espaços de magia e os recursos da classe. PV rolados e CA de item mágico podem ser acertados à mão.
- **Subir de nível:** na ficha, um passo a passo curto: PV na média ou no dado (que vai para o diário), atributo ou talento nos níveis certos, subclasse, perícias novas, o que a classe ganhou e, no fim, as magias que couberam. O montador continua aceitando qualquer nível direto.
- **Trazer pronta:** PDF preenchido (ficha oficial, D&D Beyond ou brasileira), JSON do Foundry VTT, arquivo baixado daqui ou texto colado. O montador abre preenchido e lista o que precisa de conferência.
- **Magias e habilidades:** quem conjura escolhe na ficha, vendo dano, alcance e concentração na própria lista, ou deixa o site sugerir o que falta. Lê o texto, lança ou rola ataque, dano e cura com animação desenhada à mão e som no tabuleiro — vale para todas as magias do SRD e também para os talentos de classe, traços raciais e poderes em Recursos. Marcar o espaço ou a bolinha gasta continua num clique separado. Passar da conta avisa, mas não trava.
- **Arma mágica ou ataque próprio:** em "Ataques", na ficha, ou em "Equipamento", no montador. Parte de uma arma do livro e ganha nome, bônus de +1 a +3, dano extra (`1d6` de fogo) e, se precisar, outro dado, tipo ou atributo. A ficha refaz a conta, e o golpe sai da cor do elemento. Ao trazer uma ficha pronta, arma com o mesmo tanto a mais no acerto e no dano já entra como mágica.
- **Mochila:** itens do livro ou inventados, com quantidade, cargas e anotação. Poção de cura tem botão: rola, cura e gasta uma, em quem bebe ou num colega caído. Tocha, pergaminho e munição descontam ao usar. Abrir o item mostra o texto do livro, e dali ele passa para outra pessoa.
- **Baixar:** a ficha vira um arquivo que entra em outra mesa.

Os números das classes vêm da base aberta que alimenta a [dnd5eapi.co](https://www.dnd5eapi.co) e ficam em `shared/classes.gen.ts`. Para gerar de novo:

```bash
node scripts/classes.mjs
```

## Base do SRD em português

Todo o SRD 5.1 (regras de 2014) traduzido, um arquivo por assunto em `public/srd/`: magias, monstros, itens mágicos, equipamentos, classes, características, raças, condições, regras e o resto. O site serve cada um em `/srd/<nome>.json`, com distâncias em metros, pesos em quilos e o nome em inglês em `name_en`. A mesa lê as versões enxutas que o mesmo script grava em `shared/*.gen.json`: magias, itens, regras e as fichas inteiras dos monstros. Cada uma só desce quando alguém procura ou abre uma página. Os 334 monstros estão no bestiário da mesa, cada um com o seu desenho. Classes, raças e características da base ainda não têm página própria.

Se a base ganhar um monstro: acrescente o id em `BATCHES`, em `scripts/monstros.mjs`; rode `node scripts/monstros.mjs`, que grava `shared/monsters.gen.ts`; e desenhe em `src/ink`, com a chave igual ao id: `animals.ts` tem os animais, `people.ts` gente, licantropos, gigantes e mortos-vivos, `dragons.ts` os dragões, `beasts.ts` os primeiros lotes e `strange.ts` o resto. Os moldes ficam em `molds.ts`. `node scripts/monstros.mjs --faltam` lista os que ainda não vieram, e `pnpm test` cobra o desenho de todos.

A tradução é nossa e não foi revisada por uma pessoa; fica em `scripts/srd-pt/`. Para corrigir um trecho, edite lá e gere de novo:

```bash
node scripts/srd.mjs
```

## Ver sem instalar nada

```bash
pnpm install
pnpm build:demo      # gera dist-demo/index.html, um arquivo só
```

Abra o arquivo no navegador. É a mesma tela e as mesmas regras do site, com a sala rodando na própria página. A faixa no alto troca entre a mestra e os dois jogadores.

## Rodar o site completo na sua máquina

```bash
pnpm install
pnpm dev:cf          # http://localhost:8787, com banco local
```

O servidor local mostra o link de entrada na própria tela e não envia e-mail. Fora de `localhost` o link só vai por e-mail.

Para mexer na tela com recarga automática, deixe `pnpm dev:worker` num terminal e `pnpm dev` em outro.

## Colocar no ar

O site fica em [mesa.diuliano.com](https://mesa.diuliano.com). Todo merge na `main` publica sozinho (`.github/workflows/deploy.yml`): roda os testes, cria o banco se for a primeira vez, aplica as migrações e envia para o Cloudflare.

Só é preciso uma chave, uma vez:

1. No Cloudflare, em **My Profile > API Tokens > Create Token**, use o modelo **Edit Cloudflare Workers** e acrescente a permissão **Account > D1 > Edit**. Em **Zone Resources**, inclua `diuliano.com`.
2. No GitHub, em **Settings > Secrets and variables > Actions** deste repositório, crie o segredo `CLOUDFLARE_API_TOKEN` com essa chave.

Se a primeira publicação aconteceu antes de a chave existir, rode de novo em **Actions > Deploy > Run workflow**.

O link de entrada sai pelo e-mail do próprio Cloudflare, com o remetente `entrar@bet.diuliano.com`, que já está verificado na conta. Para usar outro endereço, troque `EMAIL_FROM` e `allowed_sender_addresses` em `wrangler.jsonc`. Para enviar pelo Resend, crie no GitHub o segredo `RESEND_API_KEY` (no mesmo lugar do `CLOUDFLARE_API_TOKEN`) e rode o deploy: ele cadastra a chave no Cloudflare, e ela passa a ter preferência. O domínio do remetente precisa estar verificado no Resend. Apagar o segredo do GitHub não tira a chave do Cloudflare; para voltar atrás, use `pnpm wrangler secret delete RESEND_API_KEY`.

## Testes

```bash
pnpm test            # regras, visões por pessoa, API de login e mesas, câmera
pnpm typecheck
node scripts/e2e.mjs # caminho completo contra um `pnpm dev:cf` aberto
```

## Atalhos na mesa

| Tecla | Faz |
|---|---|
| Ctrl+K ou / | Abre a busca: peça, ataque, perícia, sala, mapa ou regra |
| Setas | Andam um quadrado; duas juntas, na diagonal |
| N | Passa a vez. Quem joga aperta duas vezes, porque só o mestre pode voltar |
| Shift+N | Volta uma vez (mestre) |
| G | Leva a vista até a sua peça; para o mestre, a escolhida ou a da vez |
| M, T, A, R, L, Z, P | Mover, Terreno, Altura, Revelar, Luz, Área, Peças (mestre) |
| B | Com uma ferramenta de desenho na mão, troca entre pincel, retângulo, contorno e balde (mestre) |
| I, ou Alt+clique | Copia do mapa o terreno ou a altura (mestre) |
| V segurado | Mostra o que os jogadores veem (mestre) |
| C | Alterna entre visto de cima e em pé |
| Q, E | Gira o mapa |
| F, +, − | Enquadra, aproxima, afasta |
| X segurado | Régua: mede de onde o ponteiro estava até onde ele for |
| J, D | Abre o diário, vai para a fórmula de dados |
| O | Mostra a todos o quadrado sob o ponteiro |
| ? | Abre o folheto de como usar a mesa |
| Ctrl+Z | Desfaz a última pincelada, peça posta, sala revelada, dano, cura ou descanso, e devolve o que o mestre tirou da mesa |
| Enter, com a mira aberta | Rola sem alvo |
| Esc | Cancela a mira ou o "olha aqui", larga a ferramenta ou a seleção |

## Em cima da mesa

- **Varal, no alto:** o grupo, com a vida de quem você pode ver. No combate vira a ordem de iniciativa, e a etiqueta com o nome da mesa diz a rodada. Clicar num papel abre a ficha ou seleciona a peça.
- **Tira, à esquerda:** as ferramentas do mestre.
- **Caderno, à direita:** ficha, grupo e diário. Sem nada selecionado, o mestre vê a planta do mapa: clique numa sala, na planta ou na lista, para revelar ou cobrir.
- **Tampa da caixa, embaixo:** os dados. "vant." e "desv." valem para o próximo d20. No celular, os outros dados ficam em "Dados".
- **Bilhete da vez, preso na tampa:** só aparece para quem está jogando a vez.
- **Avisos, no alto do mapa:** teste pedido, descanso, bilhete, dano por tirar. Quando são muitos, os que esperam ficam embaixo do monte, com o nome escrito na beirada.

## Andar e jogar a vez

Clique na sua peça e o mapa marca até onde ela chega. O caminho contorna parede, porta fechada e lava, conta os metros, e o clique anda. Na vez da peça não é preciso nem selecionar. No toque, o primeiro mostra o caminho e o segundo confirma. As setas do teclado e o arrastar continuam valendo.

Para medir antes de decidir, segure X e mova o ponteiro, ou toque na régua, na tira da câmera, e arraste de um ponto ao outro. Ela dá os metros em linha reta e, com uma criatura numa das pontas, diz se ela chega a pé e em quantas vezes. Só você vê.

Na vez, um bilhete sobe da tampa dos dados com o que a pessoa precisa: quanto falta andar, as condições que ela tem, os ataques, "Magias" para quem conjura, "Disparada" para andar o dobro e "Passar a vez". A seta volta a peça para onde a vez começou. No chão, o bilhete vira a rolagem contra a morte. Quem é o próximo recebe um aviso e já pode marcar o caminho.

Embaixo dos ataques há três quadradinhos: Ação, Bônus e Reação. Quem quiser risca o que já usou, e eles se limpam quando a vez volta. Fora da vez, a reação continua no balão da peça. É um lembrete que fica só na sua tela e não trava nada.

O mestre joga os monstros pelo mesmo bilhete, e também a vez de quem está fora agora, que o varal marca com "fora". "Próximo" e a seta ao lado dele passam e voltam a vez.

O site conta, mas não proíbe: quem arrasta a peça para mais longe só vê quantos metros passou.

## Achar

`Ctrl+K`, `/` ou a lupa. Escreva o começo do nome, sem se preocupar com acento, e o Enter faz.

- **Quem joga** acha os próprios ataques, perícias e resistências, o que dá para gastar na mochila e a ficha dos colegas.
- **O mestre** acha as peças do mapa, salas para revelar, mapas, testes para pedir, condições e tudo que dá para pôr na mesa.
- **Todos** acham as regras: o que cada condição faz e as ações do combate, em poucas frases.

Com três letras, a busca abre também o livro: 319 magias, 578 itens e as regras por extenso, pedaço por pedaço ("agarrar", "sufocamento", "visão no escuro"). O nome em inglês serve. A página abre por cima, e ao fechar a busca está como ficou. Do item dá para guardar na mochila ou, o mestre, entregar a alguém. A ficha inteira de cada monstro, com traços e ações lendárias, é só do mestre, e abre também pela peça dele no caderno.

A busca só mostra o que a pessoa já podia ver, e nada nela apaga ou encerra. No celular do mestre, ela fica no nome da mesa.

## Quando a mesa chama

O nome da aba muda, e o ícone ganha um selo vermelho, quando é a vez da pessoa, quando ela é a próxima, quando o mestre pede um teste ou manda um bilhete. O mestre é chamado por mão levantada, bilhete, teste que todos já rolaram e vez de monstro.

Para ser chamado fora do navegador, ligue "Avisar também fora desta aba" no menu da mesa, clicando no nome dela. No Android a opção é "Vibrar quando me chamarem". Vale por aparelho e vem desligado. Durante a sessão, a tela do celular não apaga sozinha.

## Atacar

Clique no número do ataque e depois no alvo, no mapa. Antes de clicar, deixar o ponteiro no botão mostra até onde o ataque chega. O alvo fica guardado para os próximos golpes. Sopro, cone, linha, círculo e quadrado pintam os quadrados atingidos antes de rolar.

Ao rolar o dano, o mestre recebe um bilhete com quem foi atingido e tira os PV num clique, inteiro ou pela metade. Se o ataque pede resistência, "Pedir resistência" chama cada jogador para rolar a sua; os monstros rolam na hora. Quando todos rolaram, "Aplicar em todos" tira tudo de quem falhou e metade de quem passou.

Alguém chegou com o combate andando? Selecione a peça e clique em "Pôr no combate", ou use "Mostrar e pôr no combate" quando o site avisar que tem alguém escondido. Entra pela iniciativa que tirar, sem voltar para a rodada 1. Monstro no chão perde a vez.

Errou? "Desfazer" aparece logo depois do dano e continua no diário, linha por linha. Encerrar o combate, tirar peça do mapa, apagar relógio ou marcação de sala também oferecem "Desfazer" por dez segundos, e o `Ctrl+Z` traz de volta depois disso.

As animações desligam no menu da mesa, clicando no nome dela, e já começam desligadas para quem pede menos movimento no sistema. Os sons ligam no mesmo menu; vêm desligados.

## Inspiração

O mestre dá num clique, na ficha ou na lista de fichas, e uma estrela aparece no papel da pessoa. Ela gasta quando quiser: o botão com a estrela está na ficha, no bilhete da vez e ao lado de todo teste pedido, e o próximo d20 sai com vantagem. Dá para desistir antes de rolar. O diário diz qual rolagem foi com Inspiração. Só cabe uma por personagem.

## Durante a sessão

- **Pedir teste:** o botão com os dados, no alto, ou "Pedir teste" no caderno. O mestre escolhe a perícia, a resistência ou o atributo e quem rola; cada jogador recebe um botão, já com o bônus dele. A CD é opcional e nunca aparece para os jogadores. "Só eu vejo os números" serve para Percepção e Furtividade.
- **Figurinhas e "Quero falar":** no botão da carinha. A figurinha cola por uns segundos no papel da pessoa, no varal. "Quero falar" levanta a mão até o mestre passar a palavra.
- **Relógio de perigo:** no caderno do mestre, sem nada selecionado. Um círculo de 4, 6 ou 8 fatias, à vista de todos ou só do mestre, que avança um pedaço por clique.
- **Na sessão passada:** ao encerrar a sessão, o diário monta um resumo para o mestre corrigir. Ele abre a sessão seguinte, na tela de todos.
- **Gastos:** em "Recursos", na ficha, cada bolinha é um uso de espaço de magia, fúria, ki, surto de ação e o que mais a classe e a raça tiverem. Um clique gasta, outro devolve. Reservas grandes, como a cura do paladino, são um número.
- **Descanso:** no caderno do mestre, sem nada selecionado. O curto devolve o que é dele e chama cada jogador para gastar dados de vida. O longo enche os PV e devolve o resto. O mestre escolhe quem descansa, e dá para desfazer.
- **Desenhar o mapa:** além do pincel de 1, 2, 3 ou 5 quadrados, as ferramentas têm retângulo, contorno (as paredes de uma sala num arrasto) e balde. No terreno e na altura, o balde enche a mancha até ela mudar. Em Revelar, Luz e Marcar sala nova, ele pega a sala inteira, até as paredes e as portas. O conta-gotas copia do mapa o terreno, com a altura de lá.
- **Monstros em bando:** na gaveta de Peças, escolha quantos entram por clique. O mapa mostra antes onde cada um vai ficar, sem atravessar parede nem porta fechada, e eles chegam numerados: Goblin 1, Goblin 2, Goblin 3.
- **Ajustar uma criatura:** embaixo dos ataques, "Ajustar PV, CA e ataques" muda só aquela peça: o chefe com o dobro da vida, o golpe que o livro não tem, o guarda que resolveu brigar. A dica de acerto do mestre usa a CA nova, e um clique volta ao livro.
- **Clima e som de fundo:** no menu do mapa, o mestre escolhe o que cai (neve, chuva, folhas, pólen ou brasas) e o que se ouve (chuva, vento, mar, fogueira, caverna, até três juntos). Cai só a céu aberto: nunca dentro da mina, nem onde a névoa cobre. O som nasce desligado em cada aparelho e tem volume próprio, no menu da mesa; com as animações desligadas, nada cai.
- **Termômetro do encontro:** no caderno do mestre, diz se a luta é fácil, média, difícil ou mortal para o grupo, pelo ND dos monstros e pelo nível dos personagens. Aparece antes de rolar a iniciativa, durante o combate (e desce conforme eles caem), em cada sala aberta e ao selecionar várias peças. Não sabe de terreno, surpresa nem de grupo cansado.
- **Roteiro das salas:** no caderno do mestre, clicar no nome de uma sala abre o que se lê em voz alta e o que é só dele: armadilhas, CDs, quem está ali. Ao revelar a sala, o trecho sobe num papel, e um clique o põe no diário para todos. Nada disso chega à tela de quem joga. Os mapas prontos já vêm com o roteiro escrito.
- **Tesouro:** "Entregar tesouro", no caderno do mestre ou no `Ctrl+K`, põe itens e ouro direto na mochila de quem achou. Quem recebe vê um papel na hora, e o diário guarda. "Só quem recebe fica sabendo" manda por bilhete.
- **Folhas avulsas:** carta, pergaminho, cartaz ou inscrição na pedra, em "Folhas", no diário, ou no `Ctrl+K`. O mestre escreve antes, com um desenho do site colado se quiser, e "Mostrar na mesa" abre a folha na tela de todos. Ela fica no diário para reler. Quem estava fora recebe um aviso ao voltar, e "Recolher" tira a folha das mãos de quem viu.
- **Tela da mesa:** para jogar em volta de uma TV ou de um tablet. No menu da mesa, "Abrir a tela" abre outra janela só com o mapa como o grupo vê, a ordem, os dados caindo, os relógios e a narração, com a letra do tamanho da TV. Não tem caderno, ferramenta nem nada do mestre, e quem manda nela é ele, do aparelho dele: cobrir com a capa enquanto arruma o mapa, ver de cima, abrir e tirar uma folha avulsa. Em outro aparelho, entre com a conta de qualquer pessoa da mesa e abra o endereço da mesa com `/tela` no fim.
- **Condições:** o mestre marca na peça. Quem está com uma lê na própria ficha, e no bilhete da vez, o que ela faz. O site mostra a regra; quem aplica é a mesa.
- **Concentração:** quem lança uma magia de concentração fica com ela marcada na peça e no varal, e quem olha a peça lê o nome. Levou dano? Sobe um papel com a resistência de Constituição e a CD já calculada. Lançar outra avisa antes qual vai acabar. Largar é um clique, na ficha ou no bilhete da vez, e o mestre pode dispensar o teste.
- **Áreas que ficam:** Teia, Nuvem de névoa, Raio lunar e as outras magias que duram continuam no mapa depois de lançadas, com nome e rodadas. A caixa "Fica no mapa", na mira, desliga isso. Quem lançou arrasta a área pela etiqueta, muda o prazo ou apaga. Guardiões espirituais e outras auras andam junto com a pessoa. Com a ferramenta "Área", o mestre põe as dele: círculo, quadrado, cone ou linha, à vista ou escondida. Clicar na etiqueta diz quem está dentro e, para o mestre, seleciona todos. Acabou o prazo ou a concentração? Um papel avisa, e quem apaga é a mesa.
- **Personagem a 0 PV:** quem joga recebe o convite para rolar contra a morte na vez dele. O mestre pode rolar no lugar, acertar a contagem ou estabilizar, na ficha.
- **Olha aqui:** segure o clique (ou o dedo) num lugar do mapa, aperte O, ou use o botão da mão. Quem estiver olhando outro canto recebe uma seta e um botão para ir ver.
- **Portas:** o mestre clica na porta e abre. O site oferece revelar as salas do outro lado. Porta fechada segura a mira como parede. Portão de ferro, levadiça e laje de cripta abrem do mesmo jeito. Porta escondida é porta secreta: para os jogadores ali só há parede, no desenho e na luz, até o mestre abrir.
- **Escadas:** clique numa escada e escolha em qual outra ela sai. Quem parar nela aparece ao lado da outra, e o site oferece revelar a sala da chegada. "Levar o grupo" passa todos de uma vez. Se a outra fica em outro mapa, a peça espera na escada e o grupo vai junto com a mesa. Serve para escada que sobe, que desce, em caracol, de mão e alçapão.
- **Diário:** separa a história das rolagens, e avisa quando chega algo enquanto você lê mais acima.
- **Bilhetes:** no diário, o mestre escolhe para quem escreve; o jogador responde só para o mestre. Quem estava fora encontra o bilhete ao voltar.

## Luz e escuridão

Com a ferramenta Luz, o mestre escurece uma sala por clique, com o pincel, ou o mapa todo. Dali em diante cada um vê o mapa pelos olhos do próprio personagem:

- Tocha e fogueira iluminam até 6 m e deixam penumbra até 12 m. Parede e porta fechada seguram a luz. O mestre apaga e acende clicando nelas.
- Elfos, anões e outras raças com visão no escuro enxergam até 18 m sem luz nenhuma.
- Quem não enxerga acende uma tocha na própria ficha, e todos passam a ver aquele lugar.
- Monstro no breu some da tela de quem não o enxerga. Os colegas aparecem sempre.
- Ao rolar a iniciativa, só entra quem o grupo vê. Se alguém já mostrado ficou no breu, o mestre recebe um papel com o nome dele e o botão para pôr no combate.

A mina que vem de exemplo já é escura, o porão do navio naufragado também, e o palácio, a estalagem, a forja e o templo jogam com luzes acesas e apagadas (candelabros, braseiros, castiçais, fornalhas, cadinhos, runas, piras e incensários).

## Mapas prontos

São seis, com salas marcadas, objetos no lugar e monstros escondidos:

- **Mina do Uivo:** uma trilha na neve e a mina embaixo dela.
- **Naufrágio da Andorinha:** um navio partido ao meio no recife. O grupo começa na praia e chega à cabine do capitão, ao porão alagado, ao alojamento e ao paiol.
- **Palácio da Rosa Dourada:** um palácio de mármore com jardins de rosas e espelhos d'água, saguão, salão do trono em desnível, salão de banquetes, galeria de retratos, jardim de inverno, câmara do conselho, aposentos reais, observatório arcano e cofre da coroa.
- **Estalagem do Javali Caolho:** uma estalagem de estrada no outono, com praça, salão, cozinha, estábulo, quartos, adega e um túnel de contrabandistas.
- **Forja de Cinza e Ferro:** uma forja anã escavada em basalto e obsidiana, com trilhos, casa das engrenagens, salão das bigornas, ponte sobre magma, câmara de fundição e cofre das runas.
- **Santuário das Areias Esquecidas:** um santuário de arenito cercado por oásis e dunas, com pátio de obeliscos, galeria das serpentes, salão do disco solar, câmara das urnas, ossário e cripta do faraó.

### Aventuras prontas

São duas, trazidas do mesmo jeito.


**O Coro do Trovão**, para 4 ou 5 personagens de nível 7, tem de três a cinco sessões. Uma vila se reergue depois da enchente, mas roubaram o badalo do sino que acalmava o mar. São cinco mapas na ordem de jogo: a vila em obras, a estalagem da encruzilhada, a torre do mago, o charco e as grutas da maré. Chegam junto o roteiro de cada sala, as cartas para mostrar na hora, o guia do mestre (em Folhas, e só você vê) e um relógio escondido para o perigo que corre por fora.

### Como trazer

Ao criar a mesa, escolha em "Começar com": a aventura, os seis mapas prontos ou a mesa vazia. Numa mesa que já existe, clique no nome do mapa, em "Folha nova", e escolha na lista um mapa ou a aventura inteira. Os jogadores continuam no mapa em que estão até o mestre clicar em "Pôr na mesa".

### A Casa do Penhor

Três mapas que se seguem, para personagens de nível 1 a 3, com roteiro em todas as salas, inimigos, gente e folhas avulsas. A história é nossa: uma casa de penhores que abre uma noite por ano e guarda coisas que ninguém devia ter vendido, como uma voz, um sono ou o caminho de casa.

- **Vila do Fiado:** a estrada, a rua de janelas pregadas e as duas crianças na frente da casa.
- **Os quatro andares:** loja, sala de leilão, quartos e sótão, lado a lado na mesma folha.
- **O subsolo:** a cadeia dos devedores, os treze penhores e a câmara da balança, com três finais.

As escadas já vêm ligadas, inclusive as que descem da casa ao subsolo.

### Levar um mapa a outra mesa

No nome do mapa, "Baixar" guarda num arquivo o desenho, as alturas, a luz, as salas com o roteiro, as peças e as áreas sem prazo. Para trazer, "Folha nova" e "Trazer de um arquivo". O mapa chega coberto, com os monstros escondidos e de vida cheia: personagens, névoa aberta, dano e condições ficam na mesa de onde ele saiu.

A aventura fica em `shared/adventure.ts` e o texto dela em `shared/adventure.text.ts`. Os mapas avulsos ficam em `shared/sample.ts`, desenhados com uma letra por quadrado, e o roteiro das salas em `shared/sample.text.ts`. `pnpm test` confere se dá para chegar a pé a todas as salas. A Casa do Penhor fica em `shared/haunted.ts` e `shared/haunted.text.ts`.

## Onde fica cada coisa

- `shared/`: regras 5e, dados, mapa, estado da mesa e o que cada pessoa pode ver
- `worker/`: login, mesas, convites e a sala em tempo real (um Durable Object por mesa)
- `src/ink/` e `src/board/`: o traço à mão e o tabuleiro em canvas
- `src/table/` e `src/pages/`: telas
- `migrations/`: banco D1

## Licença do conteúdo

Raças, classes e monstros vêm do System Reference Document 5.1 (Wizards of the Coast, CC BY 4.0). Os 22 monstros de `shared/own.ts`, a aventura e todos os mapas são criação própria. O site não traz texto nem mapa de livro ou campanha oficial.
