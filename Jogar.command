#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js nao encontrado. Instale o Node.js LTS em https://nodejs.org/ e tente novamente."
  open "https://nodejs.org/" || true
  read -r -p "Pressione Enter para fechar..."
  exit 1
fi

if [ ! -f "node_modules/tsx/dist/cli.mjs" ]; then
  echo "Instalando dependencias do jogo (primeira execucao)..."
  npm install
fi

exec node "./scripts/pc-launcher.mjs"
