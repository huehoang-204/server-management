# Folder Structure

> Root project = `/hdd3/huehp/server` (tương đương `server-management/` trong yêu cầu).
> Cây dưới đây là **đích cuối**. Mỗi phase chỉ tạo phần thuộc phase đó.

## 1. Thay đổi so với cấu trúc gợi ý (và lý do)

| Thay đổi                                                                                                         | Lý do                                                                                                                                                                       |
| ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Thêm `modules/server-access/`                                                                                    | Phase 8 cần domain riêng cho quan hệ N:N User ↔ Server; nhét vào `servers` hay `users` sẽ làm một module ôm hai aggregate                                                   |
| Thêm `modules/settings/`                                                                                         | Nơi duy nhất expose ngưỡng/interval cho frontend (`GET /settings/thresholds`)                                                                                               |
| Thêm `infrastructure/server-connection/`                                                                         | Chứa interface `ServerConnection`, factory, pool, `LocalConnection`. `infrastructure/ssh/` chỉ còn là **một** implementation → không module nào phụ thuộc trực tiếp SSH     |
| Thêm `infrastructure/crypto/`                                                                                    | Mã hoá credential server; không thuộc database hay ssh                                                                                                                      |
| `infrastructure/linux/` tổ chức theo `operations/` + `collectors/` + `parsers/` + `cleanup/` thay vì `services/` | Linux layer không "làm nghiệp vụ", nó định nghĩa **operation đã allowlist** và **parse output**. Tên `services/` dễ khiến logic nghiệp vụ trôi xuống đây                    |
| Thêm `scripts/server-agent/`                                                                                     | Wrapper script cài trên server đích cho thao tác đặc quyền (sudoers). Là code chạy trên Linux, không thuộc `apps/api`                                                       |
| `apps/api/test/` + `__fixtures__/`                                                                               | Parser phải có unit test với output thật của `ps`, `df`, `/proc/*`                                                                                                          |
| Package manager: **npm workspaces** (lockfile `package-lock.json`)                                               | Máy chưa có pnpm; npm 10 đủ cho 2 app + 3 package, không cần Turborepo ở v1                                                                                                 |
| Gateway realtime ở `modules/realtime/`, không ở `infrastructure/websocket/`                                      | Gateway xác thực token, tra permission và data scope server → phụ thuộc module nghiệp vụ                                                                                    |
| Thêm `modules/settings/` + `config/alert.config.ts`                                                              | Ngưỡng WARNING/CRITICAL nằm trong cấu hình backend; frontend đọc qua API                                                                                                    |
| `PermissionsGuard` nằm ở `modules/permissions/guards/`                                                           | Cùng lý do với `JwtAuthGuard`: cần `PermissionCacheService` + `AuditLogService`                                                                                             |
| `UsersRepositoryModule` tách khỏi `UsersModule`                                                                  | `UsersModule` cần `PasswordResetService` (auth), `AuthModule` cần `UsersRepository` → tách repository ra module riêng để phụ thuộc một chiều                                |
| `JwtAuthGuard` nằm ở `modules/auth/guards/`, không ở `common/guards/`                                            | Guard cần `TokenService` và `UsersRepository`; đặt trong `common/` sẽ tạo phụ thuộc `common → modules` (vi phạm quy tắc layer). `common/` chỉ giữ decorator/type dùng chung |
| Thêm `modules/health/`                                                                                           | `GET /api/health` cho deploy script và giám sát                                                                                                                             |
| `ecosystem.config.js` ở root                                                                                     | Cấu hình PM2 là config cấp project (cùng loại với `package.json`); `pm2 start ecosystem.config.js` chạy từ root                                                             |
| `scripts/deploy/` (nginx, postgres) + `deploy.sh`, `backup-db.sh`, `restore-db.sh`, `health-check.sh`            | Deploy trực tiếp trên Ubuntu, **không Docker** — xem [deployment.md](deployment.md)                                                                                         |
| **Không có** `Dockerfile`, `docker-compose.yml`, config container/Kubernetes                                     | Theo yêu cầu triển khai                                                                                                                                                     |

## 2. Cây thư mục

```
server/
├── apps/
│   ├── api/
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   ├── migrations/
│   │   │   └── seed/
│   │   │       ├── seed.ts                     # entrypoint
│   │   │       ├── permissions.seed.ts
│   │   │       ├── roles.seed.ts
│   │   │       └── super-admin.seed.ts         # đọc SEED_ADMIN_* từ env
│   │   ├── src/
│   │   │   ├── generated/prisma/          # Prisma client (sinh tự động, git-ignored)
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   ├── config/
│   │   │   │   ├── env.validation.ts
│   │   │   │   ├── app.config.ts
│   │   │   │   ├── auth.config.ts
│   │   │   │   ├── database.config.ts
│   │   │   │   ├── monitoring.config.ts
│   │   │   │   ├── alert.config.ts
│   │   │   │   └── ssh.config.ts
│   │   │   ├── common/
│   │   │   │   ├── constants/
│   │   │   │   │   ├── error-http-status.ts     # ErrorCode (shared-types) → HTTP status + message
│   │   │   │   │   └── metadata-keys.ts
│   │   │   │   ├── decorators/
│   │   │   │   │   ├── public.decorator.ts
│   │   │   │   │   ├── allow-pending-password-change.decorator.ts
│   │   │   │   │   ├── roles.decorator.ts
│   │   │   │   │   ├── permissions.decorator.ts
│   │   │   │   │   ├── request-meta.decorator.ts     # IP + user-agent cho audit
│   │   │   │   │   └── current-user.decorator.ts
│   │   │   │   ├── guards/
│   │   │   │   │   └── roles.guard.ts                # chỉ đọc request.user → không cần module nào
│   │   │   │   ├── http/request-meta.ts             # IP/user-agent (dùng chung decorator + guard)
│   │   │   │   ├── filters/
│   │   │   │   │   └── all-exceptions.filter.ts
│   │   │   │   ├── interceptors/
│   │   │   │   │   ├── response.interceptor.ts
│   │   │   │   │   └── request-context.interceptor.ts
│   │   │   │   ├── pipes/
│   │   │   │   │   └── validation.pipe.ts       # ValidationPipe → DomainException VALIDATION_FAILED
│   │   │   │   ├── exceptions/
│   │   │   │   │   └── domain.exception.ts
│   │   │   │   ├── dto/
│   │   │   │   │   └── pagination-query.dto.ts
│   │   │   │   ├── validators/
│   │   │   │   │   └── is-host.validator.ts         # hostname hoặc IP
│   │   │   │   └── types/
│   │   │   │       ├── action-context.type.ts       # actor + request meta truyền xuống service
│   │   │   │       ├── authenticated-user.type.ts
│   │   │   │       ├── authenticated-request.type.ts
│   │   │   │       └── request-meta.type.ts
│   │   │   ├── infrastructure/
│   │   │   │   ├── database/
│   │   │   │   │   ├── database.module.ts
│   │   │   │   │   ├── prisma.service.ts
│   │   │   │   │   └── create-prisma-adapter.ts      # ép session UTC (xem database-design §1)
│   │   │   │   ├── crypto/
│   │   │   │   │   ├── crypto.module.ts
│   │   │   │   │   └── secret-cipher.service.ts
│   │   │   │   ├── server-connection/
│   │   │   │   │   ├── server-connection.module.ts
│   │   │   │   │   ├── server-connection.interface.ts
│   │   │   │   │   ├── base-server-connection.ts     # allowlist, validate, timeout, exit code, giới hạn output
│   │   │   │   │   ├── server-connection.error.ts    # lỗi hạ tầng (UNREACHABLE, AUTH_FAILED, HOST_KEY_MISMATCH…)
│   │   │   │   │   ├── server-connection.factory.ts
│   │   │   │   │   ├── server-connection.pool.ts     # 1 kết nối/server, configVersion, idle 5 phút
│   │   │   │   │   ├── local/
│   │   │   │   │   │   └── local.connection.ts       # execFile, không shell
│   │   │   │   │   └── types/
│   │   │   │   │       └── connection-target.type.ts
│   │   │   │   ├── ssh/
│   │   │   │   │   ├── ssh.module.ts
│   │   │   │   │   ├── ssh.connection.ts             # ssh2, host key pinning
│   │   │   │   │   ├── ssh-key.service.ts            # sinh ed25519 / kiểm tra key tải lên
│   │   │   │   │   ├── ssh-fingerprint.ts
│   │   │   │   │   └── shell-quote.ts
│   │   │   │   ├── linux/
│   │   │   │   │   ├── linux.module.ts
│   │   │   │   │   ├── operations/
│   │   │   │   │   │   ├── allowed-operation.interface.ts
│   │   │   │   │   │   ├── operation.registry.ts
│   │   │   │   │   │   ├── index.ts                   # LINUX_OPERATIONS — allowlist đầy đủ
│   │   │   │   │   │   ├── connection-probe.operation.ts
│   │   │   │   │   │   ├── system-info.operation.ts
│   │   │   │   │   │   ├── metrics-snapshot.operation.ts  # (Phase 6)
│   │   │   │   │   │   ├── user-storage.operation.ts
│   │   │   │   │   │   ├── access-grant.operation.ts
│   │   │   │   │   │   └── access-revoke.operation.ts
│   │   │   │   │   ├── collectors/
│   │   │   │   │   │   ├── cpu.collector.ts           # delta /proc/stat
│   │   │   │   │   │   ├── memory.collector.ts
│   │   │   │   │   │   ├── disk.collector.ts
│   │   │   │   │   │   ├── network.collector.ts
│   │   │   │   │   │   ├── process.collector.ts       # delta CPU time theo PID → theo user
│   │   │   │   │   │   └── session.collector.ts
│   │   │   │   │   ├── parsers/
│   │   │   │   │   │   ├── section-splitter.ts
│   │   │   │   │   │   ├── os-release.parser.ts
│   │   │   │   │   │   ├── system-info.parser.ts
│   │   │   │   │   │   ├── proc-stat.parser.ts
│   │   │   │   │   │   ├── meminfo.parser.ts
│   │   │   │   │   │   ├── loadavg.parser.ts
│   │   │   │   │   │   ├── df.parser.ts
│   │   │   │   │   │   ├── net-dev.parser.ts
│   │   │   │   │   │   ├── ps.parser.ts
│   │   │   │   │   │   ├── who.parser.ts
│   │   │   │   │   │   └── __fixtures__/             # output thật để unit test
│   │   │   │   │   ├── cleanup/
│   │   │   │   │   │   ├── cleanup-category.interface.ts
│   │   │   │   │   │   ├── cleanup.catalog.ts        # map category → scan/execute operation + safety
│   │   │   │   │   │   ├── path-guard.ts             # path phải nằm trong root cho phép
│   │   │   │   │   │   └── categories/
│   │   │   │   │   │       ├── temp-files.category.ts
│   │   │   │   │   │       ├── apt-cache.category.ts
│   │   │   │   │   │       ├── journal-logs.category.ts
│   │   │   │   │   │       ├── old-logs.category.ts
│   │   │   │   │   │       ├── docker-images.category.ts
│   │   │   │   │   │       ├── docker-containers.category.ts
│   │   │   │   │   │       ├── docker-volumes.category.ts
│   │   │   │   │   │       ├── user-cache.category.ts
│   │   │   │   │   │       ├── trash.category.ts
│   │   │   │   │   │       └── large-files.category.ts  # report-only, DANGEROUS
│   │   │   │   │   └── types/
│   │   │   │   │       └── raw-snapshot.types.ts
│   │   │   │   ├── logging/
│   │   │   │   │   └── logging.module.ts        # nestjs-pino, redact token/password
│   │   │   └── modules/
│   │   │       ├── auth/
│   │   │       │   ├── auth.module.ts
│   │   │       │   ├── auth.controller.ts
│   │   │       │   ├── auth.service.ts                # login/logout/refresh/change-password + audit
│   │   │       │   ├── session.service.ts             # phát/xoay/thu hồi refresh token
│   │   │       │   ├── token.service.ts               # JWT + HMAC refresh token (không chạm DB)
│   │   │       │   ├── password-hasher.service.ts     # Argon2id
│   │   │       │   ├── password-reset.service.ts      # link đặt mật khẩu một lần (#token=…)
│   │   │       │   ├── password-reset-token.repository.ts
│   │   │       │   ├── refresh-token.repository.ts
│   │   │       │   ├── refresh-token-cookie.service.ts
│   │   │       │   ├── auth.constants.ts              # rate limit, cookie, grace window
│   │   │       │   ├── guards/jwt-auth.guard.ts       # global (APP_GUARD) — xem ghi chú §1
│   │   │       │   └── dto/
│   │   │       ├── users/
│   │   │       │   ├── users.module.ts                # API quản trị user
│   │   │       │   ├── users-repository.module.ts     # chỉ UsersRepository — tránh vòng Auth ⇄ Users
│   │   │       │   ├── users.controller.ts
│   │   │       │   ├── users-query.service.ts         # list/get (phân trang, tìm kiếm)
│   │   │       │   ├── user-administration.service.ts # tạo/sửa/đổi role/trạng thái/reset + audit
│   │   │       │   ├── user-admin.policy.ts           # luật chống leo thang quyền (hàm thuần)
│   │   │       │   ├── users.repository.ts
│   │   │       │   ├── user.mapper.ts / current-user.mapper.ts
│   │   │       │   └── dto/
│   │   │       ├── roles/
│   │   │       │   ├── roles.module.ts / roles.controller.ts / roles.service.ts / roles.repository.ts
│   │   │       │   ├── role-permission.policy.ts      # SUPER_ADMIN khoá, không tự sửa role mình, không cấp quyền mình không có
│   │   │       │   ├── role.mapper.ts
│   │   │       │   └── dto/
│   │   │       ├── permissions/
│   │   │       │   ├── permissions.module.ts / permissions.controller.ts / permissions.service.ts
│   │   │       │   ├── permissions.repository.ts
│   │   │       │   ├── permission-cache.service.ts    # permission theo role, invalidate khi đổi
│   │   │       │   └── guards/permissions.guard.ts    # global, deny by default
│   │   │       ├── servers/
│   │   │       │   ├── servers.module.ts
│   │   │       │   ├── servers.controller.ts
│   │   │       │   ├── servers-query.service.ts       # list/get + data scope theo ServerAccess
│   │   │       │   ├── server-administration.service.ts # tạo/sửa/key/host key/ngừng sử dụng + audit
│   │   │       │   ├── server-credential.service.ts   # mã hoá key, dựng ConnectionTarget
│   │   │       │   ├── server-health.service.ts       # kiểm tra kết nối, TOFU host key, system info
│   │   │       │   ├── server.policy.ts
│   │   │       │   ├── servers.repository.ts          # không bao giờ select secret trừ findStoredCredential
│   │   │       │   ├── server.mapper.ts
│   │   │       │   └── dto/
│   │   │       ├── server-access/
│   │   │       │   ├── server-access.module.ts
│   │   │       │   ├── server-access.controller.ts
│   │   │       │   ├── server-access.service.ts
│   │   │       │   ├── access-provisioner.service.ts   # gọi linux operation
│   │   │       │   ├── access-expiry.job.ts
│   │   │       │   ├── server-access.repository.ts
│   │   │       │   └── dto/
│   │   │       ├── monitoring/
│   │   │       │   ├── monitoring.module.ts
│   │   │       │   ├── monitoring.controller.ts       # latest, history, active-users
│   │   │       │   ├── monitoring.scheduler.ts        # nhịp thu thập / ghi DB / retention
│   │   │       │   ├── metrics-collector.service.ts   # đọc → delta → store → realtime → event
│   │   │       │   ├── metrics-persistence.service.ts
│   │   │       │   ├── metrics-query.service.ts       # lịch sử bucket theo range
│   │   │       │   ├── metrics.repository.ts          # transaction ghi snapshot, date_bin, retention
│   │   │       │   ├── latest-snapshot.store.ts
│   │   │       │   ├── server-availability.tracker.ts # ONLINE ⇄ OFFLINE
│   │   │       │   ├── calculators/                   # hàm thuần: cpu, network, process CPU, active users, snapshot
│   │   │       │   ├── events/metrics-collected.event.ts
│   │   │       │   └── dto/
│   │   │       ├── realtime/                          # ở modules/ vì cần auth + data scope
│   │   │       │   ├── realtime.module.ts
│   │   │       │   ├── realtime.gateway.ts            # middleware xác thực, subscribe theo server
│   │   │       │   ├── realtime-authenticator.service.ts
│   │   │       │   ├── realtime.publisher.ts
│   │   │       │   ├── realtime-io.adapter.ts         # CORS từ cấu hình
│   │   │       │   └── realtime-rooms.ts
│   │   │       ├── sessions/
│   │   │       │   ├── sessions.module.ts
│   │   │       │   ├── session-tracker.service.ts     # @OnEvent(metrics-collected)
│   │   │       │   └── sessions.repository.ts
│   │   │       ├── cleanup/
│   │   │       │   ├── cleanup.module.ts
│   │   │       │   ├── cleanup.controller.ts
│   │   │       │   ├── cleanup-scan.service.ts
│   │   │       │   ├── cleanup-job.service.ts        # state machine
│   │   │       │   ├── cleanup-executor.service.ts
│   │   │       │   ├── cleanup.repository.ts
│   │   │       │   └── dto/
│   │   │       ├── alerts/
│   │   │       │   ├── alerts.module.ts
│   │   │       │   ├── alerts.controller.ts
│   │   │       │   ├── alerts.service.ts
│   │   │       │   ├── alert-evaluator.listener.ts
│   │   │       │   ├── rules/                        # mỗi rule 1 file: cpu, memory, disk, load, offline, quota
│   │   │       │   ├── alerts.repository.ts
│   │   │       │   └── dto/
│   │   │       ├── audit-log/
│   │   │       │   ├── audit-log.module.ts
│   │   │       │   ├── audit-log.controller.ts
│   │   │       │   ├── audit-log.service.ts
│   │   │       │   ├── audit-metadata.sanitizer.ts
│   │   │       │   ├── audit-log.repository.ts
│   │   │       │   └── dto/
│   │   │       ├── settings/
│   │   │       │   ├── settings.module.ts
│   │   │       │   ├── settings.controller.ts
│   │   │       │   └── settings.service.ts
│   │   │       └── health/
│   │   │           ├── health.module.ts
│   │   │           ├── health.controller.ts          # GET /api/health (@Public)
│   │   │           └── health.service.ts             # database (Phase 2); monitoring, websocket, server-connection (sau)
│   │   ├── test/                       # e2e
│   │   ├── nest-cli.json
│   │   ├── prisma.config.ts             # Prisma 7: schema path + MIGRATION_DATABASE_URL
│   │   ├── tsconfig.json
│   │   ├── tsconfig.build.json
│   │   └── package.json
│   │
│   └── web/
│       ├── public/
│       ├── src/
│       │   ├── app/
│       │   │   ├── layout.tsx
│       │   │   ├── providers.tsx               # QueryClient, Theme, Realtime
│       │   │   ├── (auth)/login/page.tsx
│       │   │   ├── (auth)/reset-password/page.tsx
│       │   │   └── (app)/
│       │   │       ├── layout.tsx              # Sidebar + Topbar
│       │   │       ├── dashboard/page.tsx
│       │   │       ├── dashboard/users/page.tsx
│       │   │       ├── servers/page.tsx
│       │   │       ├── servers/[serverId]/page.tsx
│       │   │       ├── monitoring/page.tsx
│       │   │       ├── admin/users/page.tsx
│       │   │       ├── admin/users/[userId]/page.tsx
│       │   │       ├── admin/roles/page.tsx
│       │   │       ├── admin/access/page.tsx
│       │   │       ├── maintenance/cleanup/page.tsx
│       │   │       ├── alerts/page.tsx
│       │   │       ├── audit-logs/page.tsx
│       │   │       └── settings/page.tsx
│       │   ├── components/                     # CHỈ component dùng chung
│       │   │   ├── ui/                         # shadcn/ui generated
│       │   │   ├── layout/                     # sidebar, topbar, server-selector, user-menu, notification-bell
│       │   │   ├── data-display/               # stat-card, usage-progress, severity-badge, data-table
│       │   │   ├── charts/                     # time-series-chart (wrapper Recharts)
│       │   │   └── feedback/                   # loading-state, empty-state, error-state (có Retry)
│       │   ├── features/
│       │   │   ├── auth/            { components, hooks, services, schemas, types }
│       │   │   ├── dashboard/       { components: dashboard-page-content, server-dashboard, *-tile,
│       │   │   │                      resource-history-charts, disks-card, capacity-card, active-users-card }
│       │   │   ├── servers/
│       │   │   ├── monitoring/      { services, hooks: use-monitoring-queries, use-server-subscription; live-points }
│       │   │   ├── users/           # resource usage theo user
│       │   │   ├── admin-users/
│       │   │   ├── permissions/
│       │   │   ├── server-access/
│       │   │   ├── cleanup/         { components: scan-form, preview-table, confirm-dialog, result-summary }
│       │   │   ├── alerts/
│       │   │   ├── audit-log/
│       │   │   ├── settings/
│       │   │   └── realtime/        { hooks: use-realtime-connection; components: realtime-connection }
│       │   ├── hooks/                          # hook chung: use-debounce, use-media-query
│       │   ├── services/
│       │   │   ├── http-client.ts              # fetch wrapper: bóc ApiResponse, refresh token, ApiError
│       │   │   └── socket-client.ts
│       │   ├── stores/
│       │   │   ├── auth.store.ts               # access token (memory)
│       │   │   └── selected-server.store.ts
│       │   ├── types/
│       │   ├── utils/                          # format-bytes.ts, format-duration.ts, cn.ts — mỗi file 1 việc
│       │   └── config/
│       │       ├── env.ts
│       │       └── navigation.ts               # sidebar items + permission yêu cầu
│       ├── next.config.ts                      # dev: rewrites /api → localhost:4000 (prod: Nginx)
│       ├── postcss.config.mjs                  # Tailwind 4: theme khai báo trong globals.css
│       ├── components.json                     # shadcn
│       ├── tsconfig.json
│       └── package.json
│
├── packages/
│   ├── shared-types/
│   │   ├── src/
│   │   │   ├── api-response.ts
│   │   │   ├── error-codes.ts
│   │   │   ├── health.ts            # HealthReport
│   │   │   ├── permissions.ts       # PermissionCode, RoleCode
│   │   │   ├── metrics.ts           # ServerMetricSnapshot, DiskUsage, ActiveUser
│   │   │   ├── realtime-events.ts   # tên event + payload map
│   │   │   ├── alerts.ts
│   │   │   ├── cleanup.ts
│   │   │   └── index.ts
│   │   └── package.json
│   ├── shared-config/
│   │   ├── tsconfig.base.json       # strict: true, noUncheckedIndexedAccess
│   │   ├── prettier.config.js
│   │   └── package.json
│   └── eslint-config/
│       ├── base.js
│       ├── nest.js
│       ├── next.js
│       └── package.json
│
├── docs/
│   ├── architecture/
│   │   ├── system-architecture.md
│   │   ├── folder-structure.md
│   │   └── deployment.md
│   ├── api/api-design.md
│   └── database/database-design.md
│
├── scripts/
│   ├── server-agent/                # cài trên server đích (root), xem docs §8.3
│   │   ├── install.sh
│   │   ├── sms-access-grant
│   │   ├── sms-access-revoke
│   │   ├── sms-cleanup-run
│   │   └── sudoers.d/sms-agent
│   ├── deploy/
│   │   ├── nginx/server-management.conf   # template site Nginx (/, /api/, /socket.io/)
│   │   └── postgres/create-app-role.sql   # tạo DB + role không phải superuser
│   ├── dev/
│   │   ├── generate-secrets.sh
│   │   └── local-postgres.sh        # PostgreSQL dev userspace (không sudo)
│   ├── deploy.sh                    # pull → install → prisma generate → migrate deploy → build → pm2 reload → health
│   ├── backup-db.sh                 # pg_dump → /opt/server-management/backups (ngoài git)
│   ├── restore-db.sh
│   └── health-check.sh
│
├── .env.example
├── .gitignore
├── .editorconfig
├── .nvmrc                           # Node.js LTS
├── ecosystem.config.js              # PM2: server-management-api, server-management-web
├── package.json                     # npm workspaces + script lint/typecheck/test
└── README.md
```

## 3. Quy tắc đặt file

1. Xác định **domain** → **module/feature** → **layer** rồi mới tạo file.
2. Một file = một trách nhiệm. Tên file theo dạng `<tên>.<loại>.ts` (`users.service.ts`, `df.parser.ts`, `cpu-card.tsx`).
3. Component > 250 dòng → tách component con trong cùng `features/<x>/components/`.
4. Component chỉ dùng trong 1 feature → nằm trong feature đó. Chỉ chuyển lên `src/components/` khi ≥ 2 feature dùng.
5. Type dùng ở cả FE và BE → `packages/shared-types`. Type chỉ dùng nội bộ → `types/` của module.
6. Không file nào ở root ngoài file cấu hình cấp project.
7. Không `utils.ts` chung chung: `utils/format-bytes.ts`, không `utils/index.ts` gom logic.
