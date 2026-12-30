# I'm the Master

Mesa de D&D 5e no navegador. O mestre desenha o mapa, revela sala por sala e controla os monstros; cada jogador vê só o que já foi descoberto, com a ficha ao lado. Sem senha e sem IA narrando: quem conta a história é o mestre.

O que cada escolha tem por trás está em [docs/decisoes.md](docs/decisoes.md).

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

Sem a chave do Resend, o servidor local mostra o link de entrada na própria tela. Fora de `localhost` ele recusa o login em vez de mostrar o link.

Para mexer na tela com recarga automática, deixe `pnpm dev:worker` num terminal e `pnpm dev` em outro.

## Colocar no ar

1. `pnpm wrangler d1 create im-the-master-db` e copie o id para `database_id` em `wrangler.jsonc` (hoje está zerado).
2. `pnpm db:migrate:remote`
3. `pnpm wrangler secret put RESEND_API_KEY`
4. `pnpm wrangler secret put EMAIL_FROM`, com um remetente de domínio verificado no Resend. Exemplo: `I'm the Master <entrar@seu-dominio>`
5. `pnpm run deploy`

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
| Ctrl+Z | Desfaz a última pincelada |
| Enter, com a mira aberta | Rola sem alvo |
| Esc | Cancela a mira, larga a ferramenta ou a seleção |

## Atacar

Clique no número do ataque e depois no alvo, no mapa. Antes de clicar, deixar o ponteiro no botão mostra até onde o ataque chega. O alvo fica guardado para os próximos golpes. Sopro, cone, linha e círculo pintam os quadrados atingidos antes de rolar.

Ao rolar o dano, o mestre recebe um bilhete com quem foi atingido e tira os PV num clique, inteiro ou pela metade.

As animações desligam no menu da mesa, clicando no nome dela, e já começam desligadas para quem pede menos movimento no sistema.

## Onde fica cada coisa

- `shared/`: regras 5e, dados, mapa, estado da mesa e o que cada pessoa pode ver
- `worker/`: login, mesas, convites e a sala em tempo real (um Durable Object por mesa)
- `src/ink/` e `src/board/`: o traço à mão e o tabuleiro em canvas
- `src/table/` e `src/pages/`: telas
- `migrations/`: banco D1

## Licença do conteúdo

Raças, classes e monstros vêm do System Reference Document 5.1 (Wizards of the Coast, CC BY 4.0). O site não traz texto nem mapa de livro ou campanha oficial.
