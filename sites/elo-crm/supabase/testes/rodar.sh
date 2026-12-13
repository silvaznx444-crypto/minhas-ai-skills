#!/bin/sh
# Roda as migrações e os testes num Postgres 15+ local (não precisa do Supabase).
# Uso: sh supabase/testes/rodar.sh   (com um Postgres rodando e permissão para criar bancos)
# Roda duas vezes: como os projetos antigos do Supabase (tabelas novas já liberadas para a API)
# e como os novos (nada liberado sozinho; vale só o que as migrações dão).
set -e
cd "$(dirname "$0")/.."
for modo in antigo novo; do
  echo "== Supabase $modo"
  dropdb --if-exists elo_teste
  createdb elo_teste
  psql -q -v ON_ERROR_STOP=1 -d elo_teste -f testes/imitacao_supabase.sql
  if [ "$modo" = novo ]; then
    psql -q -v ON_ERROR_STOP=1 -d elo_teste -c "alter default privileges in schema public revoke all on tables from anon, authenticated, service_role; alter default privileges in schema public revoke all on sequences from anon, authenticated, service_role;"
  fi
  for f in migrations/*.sql; do psql -q -v ON_ERROR_STOP=1 -d elo_teste -f "$f"; done
  psql -v ON_ERROR_STOP=1 -v exemplo=dados_de_exemplo.sql -d elo_teste -f testes/testes.sql
done
