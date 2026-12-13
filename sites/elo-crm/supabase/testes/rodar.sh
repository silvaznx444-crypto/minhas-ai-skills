#!/bin/sh
# Roda a migração e os testes num Postgres 15+ local (não precisa do Supabase).
# Uso: sh supabase/testes/rodar.sh   (com um Postgres rodando e permissão para criar bancos)
set -e
cd "$(dirname "$0")/.."
dropdb --if-exists elo_teste
createdb elo_teste
psql -q -v ON_ERROR_STOP=1 -d elo_teste -f testes/imitacao_supabase.sql
psql -q -v ON_ERROR_STOP=1 -d elo_teste -f migrations/20261213000000_elo_inicial.sql
psql -v ON_ERROR_STOP=1 -v exemplo=dados_de_exemplo.sql -d elo_teste -f testes/testes.sql
