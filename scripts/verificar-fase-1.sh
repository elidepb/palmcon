#!/usr/bin/env bash
# Levanta un Postgres desechable, aplica el esquema, repone la semilla dos veces
# y comprueba que el visitante anónimo no lee borradores.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PG_BIN="/usr/lib/postgresql/18/bin"
DATA="$(mktemp -d)"
PORT="54329"

cleanup() {
  if [[ -d "$DATA" ]]; then
    "$PG_BIN/pg_ctl" -D "$DATA" -m fast stop >/dev/null 2>&1 || true
    rm -rf "$DATA"
  fi
}
trap cleanup EXIT

"$PG_BIN/initdb" -D "$DATA" -U palmcon --auth-local=trust --auth-host=trust >/dev/null
"$PG_BIN/pg_ctl" -D "$DATA" -o "-p $PORT -k $DATA" -w start >/dev/null

export PGHOST="$DATA"
export PGPORT="$PORT"
export PGUSER="palmcon"

"$PG_BIN/psql" -d postgres -v ON_ERROR_STOP=1 -c "create database palmcon" >/dev/null
for migracion in "$ROOT"/supabase/migrations/*.sql; do
  "$PG_BIN/psql" -d palmcon -v ON_ERROR_STOP=1 -f "$migracion" >/dev/null
done
"$PG_BIN/psql" -d palmcon -v ON_ERROR_STOP=1 -f "$ROOT/supabase/seed.sql" >/dev/null
"$PG_BIN/psql" -d palmcon -v ON_ERROR_STOP=1 -f "$ROOT/supabase/seed.sql" >/dev/null
"$PG_BIN/psql" -d palmcon -v ON_ERROR_STOP=1 -f "$ROOT/scripts/comprobar-fase-1.sql" >/dev/null

echo "Fase 1 comprobada: 12 fichas en borrador y el acceso anónimo no las lee."
