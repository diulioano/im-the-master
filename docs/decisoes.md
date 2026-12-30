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

## Ataques, mira e animações

As regras vêm do SRD 5.1: corpo a corpo alcança 1,5 m; à distância há alcance normal e longo, e o longo tem desvantagem; 20 natural sempre acerta e 1 natural sempre erra; a largura do cone é igual à distância da origem; parede inteira corta a área.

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

Como foi feito: o servidor manda no diário quem atacou, como e em quem (`fx` em `shared/room.ts`), e cada tela encena. `src/board/fx.ts` só tem tempo e traço. A pose do golpe muda a pintura, nunca a posição, o clique ou o balão. Com movimento reduzido (do sistema ou do menu da mesa), sobram o número e o desenho parado.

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
| Som ligado de início | Assusta quem está de fone ou em chamada | Desligado, por aparelho, com volume |

Regras do SRD 5.1 usadas: d20 de 10 para cima é sucesso; 1 natural vale duas falhas; 20 natural levanta com 1 PV; dano a 0 PV é uma falha, ou duas se for crítico; sobra de dano igual ao PV máximo mata na hora; quem está estável e leva dano recomeça a contagem.

O que continua sem vazar: bilhete não sai do servidor para mais ninguém; porta e sinal em lugar coberto não geram nem um quadro de rede para os jogadores; os sons saem só do que aquela tela já recebeu.

Os sons são sintetizados em `src/ui/sound.ts`, sem arquivo para baixar.

## Login: diferença em relação ao briefing

O briefing descreve o login do No Bet No Life como magic link. No código, ele é um **código de 6 dígitos**. Aqui foi feito o que o briefing pede (link de uso único, 15 minutos) e reaproveitada a parte de sessão: cookies de acesso e renovação, rotação e detecção de cópia.

O briefing cita o Resend. Como no No Bet No Life, ele é usado se houver chave; sem ela, o envio é do próprio Cloudflare, que já tem o domínio verificado.

Abrir o link não entra direto: a página pede um clique. Antivírus de e-mail abrem links sozinhos e queimariam o uso único.
