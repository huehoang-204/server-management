# Server Management System – AIoT Lab

Hệ thống web quản lý và giám sát các server Linux của Lab: trạng thái, CPU/RAM/Disk, người dùng đang sử dụng, cấp quyền truy cập, dọn dẹp dữ liệu, cảnh báo và audit log.

- Kiến trúc: [docs/architecture/system-architecture.md](docs/architecture/system-architecture.md)
- Cấu trúc thư mục: [docs/architecture/folder-structure.md](docs/architecture/folder-structure.md)
- Database: [docs/database/database-design.md](docs/database/database-design.md)
- API: [docs/api/api-design.md](docs/api/api-design.md)
- Triển khai: [docs/architecture/deployment.md](docs/architecture/deployment.md)

## Tech stack

| Phần     | Công nghệ                                                                                |
| -------- | ---------------------------------------------------------------------------------------- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, TanStack Query |
| Backend  | NestJS 11, TypeScript, Prisma 7 (driver adapter `pg`), Joi, nestjs-pino, Helmet          |
| Database | PostgreSQL ≥ 14                                                                          |
| Tooling  | npm workspaces, ESLint 9 (flat config), Prettier, Jest                                   |
| Deploy   | Ubuntu + Nginx + PM2 — **không dùng Docker**                                             |

Ghi chú phiên bản: NestJS 12 đã chuyển sang ESM-only, TypeScript 7 chưa được `typescript-eslint`/`ts-jest` hỗ trợ, ESLint 10 chưa được các plugin của `eslint-config-next` hỗ trợ → tạm dùng NestJS 11, TypeScript 6.0, ESLint 9.

## 1. Requirements

- Node.js `^20.19 || ^22.12 || >=24` (khuyến nghị LTS trong `.nvmrc`)
- npm ≥ 10
- PostgreSQL ≥ 14
- Ubuntu (server đích được giám sát)

## 2. Install

```bash
npm install            # cài toàn bộ workspace
npm run build:packages # build @sms/shared-types (api và web import bản build)
```

> Máy có quota home nhỏ: đặt `npm_config_cache` ra ổ khác trước khi `npm install`.

## 3. Environment

Một file `.env` duy nhất ở root, dùng chung cho API, web và Prisma.

```bash
cp .env.example .env
chmod 600 .env
scripts/dev/generate-secrets.sh   # in JWT_SECRET, ENCRYPTION_KEY, password DB → dán vào .env
```

Không commit `.env`, SSH key, password hay secret (đã có trong `.gitignore`).

## 4. Database

Hai role, không role nào là superuser:

| Role                      | Dùng cho                                      | Biến                     |
| ------------------------- | --------------------------------------------- | ------------------------ |
| `server_management_owner` | migration                                     | `MIGRATION_DATABASE_URL` |
| `server_management_app`   | runtime API (chỉ SELECT/INSERT/UPDATE/DELETE) | `DATABASE_URL`           |

**Development (không cần sudo)** — PostgreSQL chạy bằng user hiện tại, data ngoài repo:

```bash
# .env: DEV_PG_DATA_DIR=/đường/dẫn/ngoài/repo, DEV_PG_PORT=5442, DATABASE_URL/MIGRATION_DATABASE_URL trỏ port đó
scripts/dev/local-postgres.sh init     # initdb + tạo DB/role từ scripts/deploy/postgres/create-app-role.sql
scripts/dev/local-postgres.sh start | stop | status | psql
```

**Production** — PostgreSQL hệ thống (cần quyền `postgres`):

```bash
sudo -u postgres psql -v owner_password='...' -v app_password='...' \
  -f scripts/deploy/postgres/create-app-role.sql
```

## 5. Migration

```bash
npm run prisma:generate      # sinh Prisma client vào apps/api/src/generated (git-ignored)
npm run db:migrate:dev       # dev: tạo + áp migration mới
npm run db:migrate:deploy    # production: chỉ áp migration đã commit
```

Không bao giờ dùng `prisma migrate reset` hoặc `prisma db push --accept-data-loss` trên production.

## 6. Seed

Tạo 16 permission, 6 role hệ thống (kèm bộ permission mặc định) và super admin đầu tiên (idempotent — chạy lại không ghi đè user đã có):

```bash
# .env: SEED_ADMIN_USERNAME, SEED_ADMIN_EMAIL, SEED_ADMIN_FULL_NAME, SEED_ADMIN_PASSWORD (≥ 12 ký tự)
npm run db:seed
```

Super admin bị buộc đổi mật khẩu ở lần đăng nhập đầu. Xoá `SEED_ADMIN_PASSWORD` khỏi `.env` sau khi seed.

## 7. Development

```bash
npm run dev:api   # NestJS watch  → http://APP_HOST:APP_PORT/api
npm run dev:web   # Next.js dev   → http://WEB_HOST:WEB_PORT (rewrite /api, /socket.io → API)
```

Kiểm tra: `curl http://127.0.0.1:$APP_PORT/api/health`.

Chất lượng code (chạy trước mỗi commit/phase):

```bash
npm run lint
npm run typecheck
npm test
npm run format:check
```

## 8. Production build

```bash
npm ci
npm run prisma:generate
npm run db:migrate:deploy
npm run build                # shared-types → api → web
```

Đưa server vào quản lý (tài khoản `sms-agent`, SSH key, host key): [deployment.md §11](docs/architecture/deployment.md).

Chạy bằng PM2 sau Nginx, thư mục `/opt/server-management`; chi tiết Nginx, PM2, backup, health check, firewall: [deployment.md](docs/architecture/deployment.md).
Script `deploy.sh`, `backup-db.sh`, `restore-db.sh`, `health-check.sh`, `ecosystem.config.js` và template Nginx sẽ được thêm ở bước triển khai.

## 9. Docker

Dự án **không** dùng Docker (không Dockerfile, không docker-compose, không Kubernetes). Triển khai trực tiếp: Node.js + PostgreSQL + Nginx + PM2 trên Ubuntu.

## Trạng thái phase

| Phase | Nội dung                                                                                  | Trạng thái |
| ----- | ----------------------------------------------------------------------------------------- | ---------- |
| 1     | Phân tích, kiến trúc, database, API design                                                | ✅         |
| 2     | Monorepo, NestJS, Next.js, Prisma schema + migration, lint, env                           | ✅         |
| 3     | Authentication (login, refresh rotation, logout, đổi mật khẩu, audit đăng nhập)           | ✅         |
| 4     | RBAC (role, permission, guard, deny by default), quản lý user, link đặt mật khẩu          | ✅         |
| 5     | Server: CRUD, SSH/Local connection, allowlist, key mã hoá, host key pinning, health check | ✅         |
| 6–7   | Monitoring (CPU/RAM/Disk/GPU/mạng/process/user/phiên) + realtime Socket.IO + dashboard    | ✅         |
| 8–10  | Server access, Cleanup, Alert/Audit                                                       | ⏳         |
