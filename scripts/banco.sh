#!/usr/bin/env bash
# Acha o banco D1 pelo nome, cria se for a primeira vez e escreve o id no
# wrangler.jsonc desta cópia. Roda no deploy; o id não precisa ir para o git.
set -euo pipefail
# Sem isto o bash esquece o -e dentro de $(...), e uma lista que falhou pareceria vazia.
shopt -s inherit_errexit
cd "$(dirname "$0")/.."

nome=im-the-master-db
vazio=00000000-0000-0000-0000-000000000000

# Separado do jq: se a lista falhar (chave errada, rede), para aqui em vez de criar outro banco.
achar() {
  local lista
  lista=$(pnpm exec wrangler d1 list --json)
  jq -r --arg nome "$nome" '[.[] | select(.name == $nome) | .uuid][0] // empty' <<<"$lista"
}

id=$(achar)
if [ -z "$id" ]; then
  echo "Primeira vez: criando $nome"
  pnpm exec wrangler d1 create "$nome"
  id=$(achar)
fi
[[ "$id" =~ ^[0-9a-f-]{36}$ ]] || { echo "Não achei o id de $nome." >&2; exit 1; }
sed -i "s/$vazio/$id/" wrangler.jsonc
grep -q "$id" wrangler.jsonc || { echo "wrangler.jsonc aponta para outro banco." >&2; exit 1; }
echo "Banco pronto."
