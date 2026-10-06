#!/usr/bin/env bash
# In ra secret ngẫu nhiên để dán vào .env. Không ghi file, không gửi đi đâu.
set -euo pipefail

command -v openssl >/dev/null || { echo "Cần openssl" >&2; exit 1; }

echo "JWT_SECRET=$(openssl rand -base64 48 | tr -d '\n')"
echo "JWT_REFRESH_SECRET=$(openssl rand -base64 48 | tr -d '\n')"
echo "ENCRYPTION_KEY=$(openssl rand -base64 32 | tr -d '\n')"
echo "# Password database (dùng trong DATABASE_URL / MIGRATION_DATABASE_URL):"
echo "DB_APP_PASSWORD=$(openssl rand -hex 24)"
echo "DB_OWNER_PASSWORD=$(openssl rand -hex 24)"
