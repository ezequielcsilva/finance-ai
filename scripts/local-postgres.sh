#!/usr/bin/env bash
# Runs a throwaway PostgreSQL for development/tests WITHOUT Docker, using the
# PostgreSQL server binaries installed on the machine (initdb / pg_ctl).
#
#   scripts/local-postgres.sh start    # create (first time) and start
#   scripts/local-postgres.sh stop
#   scripts/local-postgres.sh status
#   scripts/local-postgres.sh url      # print the DATABASE_URL to use
#
# Env vars:
#   POSTGRES_PORT      port to listen on (default 5432). Use a different port
#                      per session when several sessions share one host.
#   POSTGRES_DATA_DIR  cluster directory (default /tmp/finance-ai-postgres-<port>)
#   PG_BIN             directory with initdb/pg_ctl (auto-detected)
#
# The cluster only listens on localhost and uses "trust" auth: never use it
# outside development/tests.
set -euo pipefail

PORT="${POSTGRES_PORT:-5432}"
DATA_DIR="${POSTGRES_DATA_DIR:-/tmp/finance-ai-postgres-$PORT}"
DB_NAME="finance-ai"
DATABASE_URL="postgresql://postgres:password@localhost:$PORT/$DB_NAME"

if [ -z "${PG_BIN:-}" ]; then
  if command -v pg_ctl >/dev/null 2>&1; then
    PG_BIN="$(dirname "$(command -v pg_ctl)")"
  else
    PG_BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -n 1 || true)"
  fi
fi
if [ -z "$PG_BIN" ] || [ ! -x "$PG_BIN/pg_ctl" ]; then
  echo "PostgreSQL server binaries not found. Install PostgreSQL (e.g. apt-get install -y postgresql) or set PG_BIN." >&2
  exit 1
fi

# PostgreSQL refuses to run as root: use the "postgres" system user then.
run_pg() {
  if [ "$(id -u)" = "0" ]; then
    runuser -u postgres -- "$@"
  else
    "$@"
  fi
}

case "${1:-start}" in
  start)
    if [ ! -f "$DATA_DIR/PG_VERSION" ]; then
      mkdir -p "$DATA_DIR"
      [ "$(id -u)" = "0" ] && chown postgres "$DATA_DIR"
      run_pg "$PG_BIN/initdb" -D "$DATA_DIR" -U postgres -A trust >/dev/null
    fi
    if run_pg "$PG_BIN/pg_ctl" -D "$DATA_DIR" status >/dev/null 2>&1; then
      echo "PostgreSQL already running on port $PORT"
    else
      run_pg "$PG_BIN/pg_ctl" -D "$DATA_DIR" -l "$DATA_DIR/server.log" -w \
        -o "-p $PORT -k $DATA_DIR -c listen_addresses=localhost" start >/dev/null
      echo "PostgreSQL started on port $PORT (data: $DATA_DIR)"
    fi
    run_pg "$PG_BIN/psql" -h localhost -p "$PORT" -U postgres -tAc \
      "SELECT 1 FROM pg_database WHERE datname = '$DB_NAME'" | grep -q 1 ||
      run_pg "$PG_BIN/psql" -h localhost -p "$PORT" -U postgres -qc \
        "CREATE DATABASE \"$DB_NAME\""
    echo "DATABASE_URL=\"$DATABASE_URL\""
    ;;
  stop)
    run_pg "$PG_BIN/pg_ctl" -D "$DATA_DIR" stop -m fast
    ;;
  status)
    run_pg "$PG_BIN/pg_ctl" -D "$DATA_DIR" status
    ;;
  url)
    echo "$DATABASE_URL"
    ;;
  *)
    echo "Usage: $0 {start|stop|status|url}" >&2
    exit 1
    ;;
esac
