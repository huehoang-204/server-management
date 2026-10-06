#!/usr/bin/env bash
# PostgreSQL cho DEVELOPMENT chạy hoàn toàn bằng user hiện tại (không sudo, không đụng cluster hệ thống).
# Production dùng PostgreSQL cài bằng apt — xem docs/architecture/deployment.md.
#
#   scripts/dev/local-postgres.sh init     # initdb + tạo DB/role theo create-app-role.sql
#   scripts/dev/local-postgres.sh start | stop | status | psql
#
# Đọc từ .env ở root: DEV_PG_DATA_DIR, DEV_PG_PORT, DEV_PG_BIN_DIR (tuỳ chọn), DATABASE_URL, MIGRATION_DATABASE_URL.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ENV_FILE="$ROOT_DIR/.env"
[[ -f "$ENV_FILE" ]] || { echo "Thiếu $ENV_FILE (copy từ .env.example)" >&2; exit 1; }
set -a; source "$ENV_FILE"; set +a

: "${DEV_PG_DATA_DIR:?Đặt DEV_PG_DATA_DIR trong .env (thư mục ngoài repo)}"
DEV_PG_PORT="${DEV_PG_PORT:-5442}"
PG_BIN="${DEV_PG_BIN_DIR:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
[[ -x "$PG_BIN/initdb" ]] || { echo "Không tìm thấy initdb; đặt DEV_PG_BIN_DIR trong .env" >&2; exit 1; }
SOCKET_DIR="$DEV_PG_DATA_DIR/socket"
LOG_FILE="$DEV_PG_DATA_DIR/postgres.log"

case "$DEV_PG_DATA_DIR" in
  "$ROOT_DIR"/*) echo "DEV_PG_DATA_DIR không được nằm trong repo" >&2; exit 1 ;;
esac

# Lấy password từ connection string, không in ra màn hình.
url_password() { node -e 'process.stdout.write(decodeURIComponent(new URL(process.argv[1]).password))' "$1"; }

superuser_psql() { "$PG_BIN/psql" -h "$SOCKET_DIR" -p "$DEV_PG_PORT" -U "$(whoami)" -d postgres "$@"; }

cmd_init() {
  if [[ -f "$DEV_PG_DATA_DIR/PG_VERSION" ]]; then
    echo "Cluster đã tồn tại tại $DEV_PG_DATA_DIR — bỏ qua initdb."
  else
    mkdir -p "$DEV_PG_DATA_DIR"
    chmod 700 "$DEV_PG_DATA_DIR"
    "$PG_BIN/initdb" -D "$DEV_PG_DATA_DIR" --auth-local=peer --auth-host=scram-sha-256 \
      --encoding=UTF8 --locale=C.UTF-8 >/dev/null
    mkdir -p "$SOCKET_DIR"
    {
      echo "listen_addresses = '127.0.0.1'"
      echo "port = $DEV_PG_PORT"
      echo "unix_socket_directories = '$SOCKET_DIR'"
    } >> "$DEV_PG_DATA_DIR/postgresql.conf"
  fi
  cmd_start
  if superuser_psql -tAc "SELECT 1 FROM pg_database WHERE datname='server_management'" | grep -q 1; then
    echo "Database server_management đã tồn tại."
    return
  fi
  superuser_psql -q \
    -v owner_password="$(url_password "$MIGRATION_DATABASE_URL")" \
    -v app_password="$(url_password "$DATABASE_URL")" \
    -f "$ROOT_DIR/scripts/deploy/postgres/create-app-role.sql"
  # Chỉ ở dev: prisma migrate dev cần tạo shadow database.
  superuser_psql -qc "ALTER ROLE server_management_owner CREATEDB"
  echo "Đã tạo database server_management + role owner/app."
}

cmd_start() {
  if "$PG_BIN/pg_ctl" -D "$DEV_PG_DATA_DIR" status >/dev/null 2>&1; then
    echo "PostgreSQL dev đang chạy (port $DEV_PG_PORT)."
  else
    "$PG_BIN/pg_ctl" -D "$DEV_PG_DATA_DIR" -l "$LOG_FILE" -w start >/dev/null
    echo "Đã start PostgreSQL dev (port $DEV_PG_PORT)."
  fi
}

case "${1:-}" in
  init)   cmd_init ;;
  start)  cmd_start ;;
  stop)   "$PG_BIN/pg_ctl" -D "$DEV_PG_DATA_DIR" -w stop ;;
  status) "$PG_BIN/pg_ctl" -D "$DEV_PG_DATA_DIR" status ;;
  psql)   shift; superuser_psql -d server_management "$@" ;;
  *)      echo "Usage: $0 {init|start|stop|status|psql}" >&2; exit 1 ;;
esac
