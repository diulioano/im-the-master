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

## Login: diferença em relação ao briefing

O briefing descreve o login do No Bet No Life como magic link. No código, ele é um **código de 6 dígitos**. Aqui foi feito o que o briefing pede (link de uso único, 15 minutos) e reaproveitada a parte de sessão: cookies de acesso e renovação, rotação e detecção de cópia.

Abrir o link não entra direto: a página pede um clique. Antivírus de e-mail abrem links sozinhos e queimariam o uso único.
