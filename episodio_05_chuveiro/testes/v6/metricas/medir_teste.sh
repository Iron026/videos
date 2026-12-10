#!/bin/bash
# gera, resolve e mede um teste isolado (sem renderizar). Uso: bash medir_teste.sh T02_registro
set -e; cd "$(dirname "$0")/.."; python3 gerar_testes.py "${1%%_*}" >/dev/null
SB=$(python3 metricas/resolver_teste.py "$1"); node metricas/medir.mjs "$SB" "$1/metricas.json" | tail -n "${2:-6}"
