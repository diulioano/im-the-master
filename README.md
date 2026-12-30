# I'm the Master

Mesa de D&D 5e no navegador. O mestre desenha o mapa, revela sala por sala e controla os monstros; cada jogador vê só o que já foi descoberto, com a ficha ao lado. Sem senha e sem IA narrando: quem conta a história é o mestre.

O que cada escolha tem por trás está em [docs/decisoes.md](docs/decisoes.md).

## Como se joga

A página [/comecar](https://mesa.diuliano.com/comecar) explica em sete passos, para quem joga e para quem mestra, e abre sem entrar. [/treino](https://mesa.diuliano.com/treino) é uma mesa de mentira, só no navegador, para mexer à vontade. Dentro da mesa, o mesmo folheto abre com `?` ou pelo nome da mesa.

## Fichas

- **Montar:** raça e classe pela figura, do nível 1 ao 20. O site calcula PV, CA, perícias, ataques, espaços de magia e os recursos da classe. PV rolados e CA de item mágico podem ser acertados à mão.
- **Trazer pronta:** PDF preenchido (ficha oficial, D&D Beyond ou brasileira), JSON do Foundry VTT, arquivo baixado daqui ou texto colado. O montador abre preenchido e lista o que precisa de conferência.
- **Baixar:** a ficha vira um arquivo que entra em outra mesa.

Os números das classes vêm da base aberta que alimenta a [dnd5eapi.co](https://www.dnd5eapi.co) e ficam em `shared/classes.gen.ts`. Para gerar de novo:

```bash
node scripts/classes.mjs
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

O link de entrada sai pelo e-mail do próprio Cloudflare, com o remetente `entrar@bet.diuliano.com`, que já está verificado na conta. Para usar outro endereço, troque `EMAIL_FROM` e `allowed_sender_addresses` em `wrangler.jsonc`. Para enviar pelo Resend, cadastre a chave com `pnpm wrangler secret put RESEND_API_KEY`: ela passa a ter preferência.

## Testes

```bash
pnpm test            # regras, visões por pessoa, API de login e mesas, câmera
pnpm typecheck
node scripts/e2e.mjs # caminho completo contra um `pnpm dev:cf` aberto
```

## Atalhos na mesa

| Tecla | Faz |
|---|---|
| M, T, A, R, P | Mover, Terreno, Altura, Revelar, Peças (mestre) |
| V segurado | Mostra o que os jogadores veem (mestre) |
| N | Próximo na iniciativa (mestre) |
| C | Alterna entre visto de cima e em pé |
| Q, E | Gira o mapa |
| F, +, − | Enquadra, aproxima, afasta |
| J, D | Abre o diário, vai para a fórmula de dados |
| O | Mostra a todos o quadrado sob o ponteiro |
| ? | Abre o folheto de como usar a mesa |
| Ctrl+Z | Desfaz a última pincelada, sala revelada, dano ou cura |
| Enter, com a mira aberta | Rola sem alvo |
| Esc | Cancela a mira ou o "olha aqui", larga a ferramenta ou a seleção |

## Em cima da mesa

- **Varal, no alto:** o grupo, com a vida de quem você pode ver. No combate vira a ordem de iniciativa. Clicar num papel abre a ficha ou seleciona a peça.
- **Tira, à esquerda:** as ferramentas do mestre.
- **Caderno, à direita:** ficha, grupo e diário. Sem nada selecionado, o mestre vê a planta do mapa: clique numa sala, na planta ou na lista, para revelar ou cobrir.
- **Tampa da caixa, embaixo:** os dados. "vant." e "desv." valem para o próximo d20. No celular, os outros dados ficam em "Dados".

## Atacar

Clique no número do ataque e depois no alvo, no mapa. Antes de clicar, deixar o ponteiro no botão mostra até onde o ataque chega. O alvo fica guardado para os próximos golpes. Sopro, cone, linha e círculo pintam os quadrados atingidos antes de rolar.

Ao rolar o dano, o mestre recebe um bilhete com quem foi atingido e tira os PV num clique, inteiro ou pela metade.

Errou? "Desfazer" aparece logo depois do dano e continua no diário, linha por linha.

As animações desligam no menu da mesa, clicando no nome dela, e já começam desligadas para quem pede menos movimento no sistema. Os sons ligam no mesmo menu; vêm desligados.

## Durante a sessão

- **Personagem a 0 PV:** quem joga recebe o convite para rolar contra a morte na vez dele. O mestre pode rolar no lugar, acertar a contagem ou estabilizar, na ficha.
- **Olha aqui:** segure o clique (ou o dedo) num lugar do mapa, aperte O, ou use o botão da mão. Quem estiver olhando outro canto recebe uma seta e um botão para ir ver.
- **Portas:** o mestre clica na porta e abre. O site oferece revelar as salas do outro lado. Porta fechada segura a mira como parede.
- **Bilhetes:** no diário, o mestre escolhe para quem escreve; o jogador responde só para o mestre. Quem estava fora encontra o bilhete ao voltar.

## Onde fica cada coisa

- `shared/`: regras 5e, dados, mapa, estado da mesa e o que cada pessoa pode ver
- `worker/`: login, mesas, convites e a sala em tempo real (um Durable Object por mesa)
- `src/ink/` e `src/board/`: o traço à mão e o tabuleiro em canvas
- `src/table/` e `src/pages/`: telas
- `migrations/`: banco D1

## Licença do conteúdo

Raças, classes e monstros vêm do System Reference Document 5.1 (Wizards of the Coast, CC BY 4.0). O site não traz texto nem mapa de livro ou campanha oficial.
