# System Architecture — Server Management System (AIoT Lab)

> Trạng thái: **Phase 1 — Draft chờ duyệt**. Chưa có code.
> Tài liệu liên quan: [folder-structure.md](folder-structure.md) · [database-design.md](../database/database-design.md) · [api-design.md](../api/api-design.md) · [deployment.md](deployment.md)

---

## 1. Phân tích yêu cầu

### 1.1 Nhóm chức năng

| Nhóm              | Nội dung                                                                      | Phase |
| ----------------- | ----------------------------------------------------------------------------- | ----- |
| Identity          | Login/Logout, JWT + Refresh Token, Current User, reset password               | 3     |
| Authorization     | RBAC: Role, Permission, `RolesGuard`, `PermissionsGuard`                      | 4     |
| Server inventory  | CRUD Server, health check, connection abstraction                             | 5     |
| Monitoring        | CPU, RAM, Disk, Load, Uptime, Network, Process, Session, tài nguyên theo user | 6     |
| Realtime          | Socket.IO, dashboard cập nhật không reload                                    | 7     |
| Access management | User ↔ Server (N:N qua `ServerAccess`), quota, limit, hết hạn                 | 8     |
| Maintenance       | Cleanup theo workflow SCAN → PREVIEW → SELECT → CONFIRM → EXECUTE → RESULT    | 9     |
| Observability     | Alert (INFO/WARNING/CRITICAL), Audit Log                                      | 10    |

### 1.2 Yêu cầu phi chức năng

- **Multi-server** ngay từ đầu: mọi metric, session, alert, cleanup job đều có `serverId`.
- **Modular Monolith** (NestJS) — không microservice, không message broker ở v1.
- **Bảo mật > tiện lợi**: không raw shell từ UI, operation allowlist, credential mã hoá, audit mọi hành động quan trọng.
- **Thay được transport**: SSH hôm nay, Agent cài trên server ngày mai — không module nghiệp vụ nào import SSH trực tiếp.

### 1.3 Các điểm kỹ thuật dễ làm sai (đã xử lý trong thiết kế)

| #   | Vấn đề                                                                                                                     | Cách xử lý                                                                                                                  |
| --- | -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| 1   | `ps -o pcpu` là **CPU trung bình suốt đời process**, không phải CPU hiện tại → CPU theo user sai lệch lớn                  | Lấy CPU time tích luỹ mỗi PID (`ps -o times`) ở 2 tick liên tiếp, tính delta / (interval × cores)                           |
| 2   | CPU server từ `/proc/stat` cần 2 mẫu                                                                                       | Giữ mẫu trước trong memory theo `serverId`, tick sau tính delta — không `sleep` trên server                                 |
| 3   | `who` chỉ cho biết **online**, không cho biết **đang dùng tài nguyên**; ngược lại job `nohup`/`tmux` chạy không có session | Phân loại 3 trạng thái: `ONLINE_IDLE`, `ONLINE_ACTIVE`, `BACKGROUND_ONLY` (có process nhưng không có session) — xem §6.3    |
| 4   | RAM theo user bằng tổng RSS bị **đếm trùng** shared memory                                                                 | Chấp nhận ở v1 (rẻ, đủ tương đối), ghi rõ trên UI là "RSS"; PSS (`smem`) quá đắt để chạy mỗi 5s                             |
| 5   | `du` trên `/home` rất chậm                                                                                                 | Storage theo user đo bằng job riêng, tần suất thấp (mặc định 1 giờ), timeout + `ionice`                                     |
| 6   | 5s/metric × nhiều user → bảng phình nhanh                                                                                  | **Broadcast** realtime mỗi 5s, nhưng **persist** mỗi 60s (`METRIC_PERSIST_INTERVAL`) + retention job                        |
| 7   | Cấp quyền SSH (`useradd`, group, quota) cần root, nhưng không được chạy mọi thứ bằng root                                  | SSH bằng tài khoản không đặc quyền `sms-agent`; thao tác đặc quyền đi qua **wrapper script cố định** trong `sudoers` (§8.3) |
| 8   | Docker socket trên **server được quản lý** = quyền root ngầm (hệ thống này tự nó không dùng Docker)                        | Cleanup Docker là category riêng, `requiresPrivilege=true`, mặc định tắt cho tới khi admin bật                              |

### 1.4 Mâu thuẫn trong yêu cầu & quyết định tạm

| Mâu thuẫn                                                                                | Quyết định tạm (cần xác nhận)                                                                                                               |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Mục 5: Disk > 80% WARNING, > 90% CRITICAL. Mục 19: Alert Disk > 85%                      | Dùng 1 cấu hình: `DISK_WARNING=80`, `DISK_CRITICAL=90`. Hiển thị và alert dùng chung ngưỡng — tránh hai nguồn sự thật                       |
| "Xóa hoặc archive User"                                                                  | **Archive** (soft delete, `status=ARCHIVED`). Hard delete sẽ phá FK của AuditLog / CleanupJob                                               |
| Mục 4 liệt kê module nhưng thiếu module cho Phase 8                                      | Thêm `modules/server-access/`                                                                                                               |
| Mục 14 đặt `cleanup.service.ts` trong `infrastructure/linux`, mục 4 có `modules/cleanup` | Tách vai trò: `infrastructure/linux/cleanup` = **catalog operation** (scan/execute allowlist); `modules/cleanup` = **workflow + job state** |

### 1.5 Câu hỏi mở (không chặn Phase 2–5)

1. Server đầu tiên cần quản lý là máy nào? Backend có chạy **ngay trên** server đó không (khi đó có thể dùng `LocalConnection`, khỏi SSH)?
2. Có quyền root/sudo trên server đích để cài tài khoản `sms-agent` + wrapper script không? Nếu không, Phase 8 (cấp quyền thật trên Linux) và cleanup system-level chỉ chạy được ở chế độ "ghi nhận trong DB".
3. User được cấp SSH bằng **public key** (khuyến nghị) hay password?
4. Có SMTP không? Nếu không, reset password dùng link một lần hiển thị cho admin.
5. Filesystem `/home` có bật disk quota (`quota`/`xfs_quota`) không? Nếu không, Storage Quota chỉ là "soft quota" (cảnh báo khi vượt, không chặn ghi).

---

## 2. Kiến trúc tổng thể

```
┌──────────────────────────── Browser ────────────────────────────┐
│ Next.js (App Router) · TanStack Query · Zustand · socket.io-client│
└───────────────────────────────┬─────────────────────────────────┘
                                │ HTTPS 443 (cùng một origin)
┌───────────────────────────────▼─────────────────────────────────┐
│ Nginx  — TLS, reverse proxy, WebSocket upgrade                  │
│   /            → 127.0.0.1:3000  (Next.js, PM2: server-management-web)│
│   /api/        → 127.0.0.1:4000  (NestJS,  PM2: server-management-api)│
│   /socket.io/  → 127.0.0.1:4000  (Socket.IO, namespace /realtime)│
└───────────────┬───────────────────────────────┬─────────────────┘
                │ REST (refresh token =         │ WebSocket
                │ httpOnly cookie, same-origin) │ auth = access token
┌───────────────▼───────────────────────────────▼─────────────────┐
│                     NestJS API — Modular Monolith               │
│                                                                 │
│  modules/ (domain)                                              │
│   auth · users · roles · permissions · servers · server-access  │
│   monitoring · sessions · cleanup · alerts · audit-log · settings│
│   health                                                        │
│          │                 │                     │              │
│  common/ (guards, decorators, filters, interceptors, pipes)     │
│          │                 │                     │              │
│  infrastructure/                                                │
│   database (Prisma) │ server-connection ─┬─ ssh   (SSHConnection)│
│   websocket (gateway)│  (interface+registry)├─ local (LocalConnection)│
│                      │                    └─ agent (tương lai)  │
│                      linux/ (operation catalog + parsers)        │
└───────┬──────────────────────────────┬──────────────────────────┘
        │ Prisma (127.0.0.1:5432)      │ SSH (ssh2) / execFile
┌───────▼──────────────────┐ ┌─────────▼────────────────────────────┐
│ PostgreSQL (cài trực tiếp)│ │ Ubuntu servers được quản lý (N)      │
│ db: server_management     │ │  user: sms-agent (không root)        │
│ role: server_management_app││  /usr/local/sbin/sms-* (sudoers)     │
└──────────────────────────┘ └──────────────────────────────────────┘
```

Chỉ cổng 22/80/443 mở ra Internet; 3000, 4000, 5432 bind `127.0.0.1`. Chi tiết: [deployment.md](deployment.md).

Mở rộng sau (không làm ở v1, cài trực tiếp trên Ubuntu như các thành phần khác): Redis (Socket.IO adapter khi chạy nhiều instance API), Prometheus exporter, Grafana, TimescaleDB cho bảng metric. **Không Docker, không Kubernetes.**

---

## 3. Layer & quy tắc phụ thuộc

```
Controller ──► Service (use-case) ──► Repository ──► PrismaService
                    │
                    └──► infrastructure port (ServerConnection, Linux collectors,
                                              RealtimePublisher, AuditLogger)
```

| Layer                            | Được làm                                                           | Không được làm                |
| -------------------------------- | ------------------------------------------------------------------ | ----------------------------- |
| Controller                       | nhận request, DTO validation (pipe), gọi service, trả DTO          | business logic, Prisma, Linux |
| Service                          | business rule, orchestration, gọi audit                            | `exec`, query SQL raw rải rác |
| Repository                       | truy vấn Prisma của **một** aggregate                              | gọi service khác              |
| infrastructure/linux             | build argv cho operation đã allowlist, parse output → typed object | biết đến HTTP, DB             |
| infrastructure/server-connection | transport (SSH/local/agent), pool, timeout                         | biết đến nghiệp vụ            |

Quy tắc chống import vòng:

- `modules/*` chỉ import `common/`, `infrastructure/`, `@sms/shared-types`, và **public service** của module khác qua `exports` của Nest module.
- `infrastructure/*` không bao giờ import `modules/*`.
- Ghi audit log qua `AuditLogService` (module `audit-log` export) — các module khác phụ thuộc một chiều vào nó.
- Kiểm tra bằng ESLint `import/no-cycle` ở Phase 2.

---

## 4. Danh sách Module (Bước 5)

### 4.1 Backend `apps/api/src/modules`

| Module          | Trách nhiệm                                                                                                                                                                          | Phụ thuộc                                   |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------- |
| `auth`          | login, logout, refresh rotation, `GET /auth/me`, password reset token, JWT strategy                                                                                                  | users, audit-log                            |
| `users`         | CRUD user, enable/disable/archive, đổi role                                                                                                                                          | roles, audit-log                            |
| `roles`         | Role + gán permission cho role                                                                                                                                                       | permissions, audit-log                      |
| `permissions`   | Danh mục permission (seed, read-only qua API)                                                                                                                                        | —                                           |
| `servers`       | CRUD server, credential (mã hoá), health check, trạng thái online                                                                                                                    | server-connection, audit-log                |
| `server-access` | Grant/revoke/update `ServerAccess`, đồng bộ xuống Linux, expiry job                                                                                                                  | servers, users, linux, audit-log            |
| `monitoring`    | Scheduler thu thập, tính delta CPU, persist metric, query lịch sử, capacity                                                                                                          | server-connection, linux, websocket, alerts |
| `sessions`      | Theo dõi `UserSession` (mở/đóng session theo diff), active users, thời gian sử dụng, tài nguyên theo user                                                                            | monitoring (event), linux                   |
| `cleanup`       | Scan, job, preview, select, confirm, execute, result                                                                                                                                 | server-connection, linux, audit-log         |
| `alerts`        | Đánh giá ngưỡng, dedupe, acknowledge, resolve, broadcast                                                                                                                             | settings, websocket                         |
| `audit-log`     | Ghi + truy vấn audit log (append-only)                                                                                                                                               | —                                           |
| `settings`      | Đọc cấu hình ngưỡng/interval (từ config, v1 read-only)                                                                                                                               | —                                           |
| `health`        | `GET /api/health`: API, database, monitoring scheduler, WebSocket, server connection (service tự viết, không dùng `@nestjs/terminus` vì cần đúng format response ở deployment.md §9) | database, monitoring                        |

`monitoring` không gọi trực tiếp `sessions`/`alerts`: sau mỗi tick nó phát event nội bộ `MetricsCollectedEvent` (`@nestjs/event-emitter`); `sessions` và `alerts` lắng nghe. Giữ module độc lập, tránh vòng.

### 4.2 Infrastructure `apps/api/src/infrastructure`

| Thành phần          | Trách nhiệm                                                                                                            |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `database`          | `PrismaService`, lifecycle, transaction helper                                                                         |
| `server-connection` | Interface `ServerConnection`, `ServerConnectionFactory`, connection pool theo server, `LocalConnection`                |
| `ssh`               | `SshConnection` (thư viện `ssh2`), keepalive, timeout, host key pinning                                                |
| `linux`             | Operation registry (allowlist), collectors (cpu/memory/disk/process/session/network/storage), parsers, cleanup catalog |
| `crypto`            | AES-256-GCM encrypt/decrypt credential bằng `ENCRYPTION_KEY`                                                           |
| `websocket`         | `RealtimeGateway` (Socket.IO), auth handshake, room theo server, `RealtimePublisher`                                   |

### 4.3 Frontend `apps/web/src/features`

`auth`, `dashboard`, `servers`, `monitoring`, `users` (resource theo user), `admin-users`, `permissions` (roles), `server-access`, `cleanup`, `alerts`, `audit-log`, `settings`, `realtime`.

### 4.4 Packages

| Package              | Nội dung                                                                                                                      |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `@sms/shared-types`  | Interface DTO dùng chung FE/BE: `ServerMetric`, `ApiResponse<T>`, enum `PermissionCode`, `AlertSeverity`, tên event WebSocket |
| `@sms/shared-config` | `tsconfig` base (strict), Prettier config                                                                                     |
| `@sms/eslint-config` | ESLint preset cho Nest và Next                                                                                                |

---

## 5. Server Connection & Operation Allowlist

### 5.1 Interface

```ts
interface ServerConnection {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  healthCheck(): Promise<ConnectionHealth>;
  executeAllowedOperation<P, R>(operation: AllowedOperation<P, R>, params: P): Promise<R>;
}

interface AllowedOperation<P, R> {
  id: OperationId; // 'metrics.snapshot', 'access.grant-ssh', 'cleanup.apt-cache.scan', ...
  privileged: boolean; // true → chạy qua sudo wrapper
  timeoutMs: number;
  validateParams(params: unknown): P; // regex/whitelist, ném lỗi nếu sai
  buildCommand(params: P): string[]; // argv, KHÔNG phải chuỗi shell tự do
  parseOutput(stdout: string): R; // parser thuần, có unit test
}
```

- **Không có** method `execute(command: string)`. Chỉ object `AllowedOperation` đã đăng ký trong `OperationRegistry` mới chạy được.
- `LocalConnection` dùng `execFile(argv[0], argv.slice(1))` — không shell.
- `SshConnection`: `ssh2.exec` nhận chuỗi, nên mỗi argv được quote bằng một hàm `shellQuote` duy nhất **sau** khi params đã qua `validateParams`. Hai lớp phòng thủ.
- `AgentConnection` (tương lai): gửi `{operationId, params}` qua HTTPS mTLS; agent tự giữ allowlist của nó. Module nghiệp vụ không đổi một dòng.

**Đã hiện thực (Phase 5):**

- `BaseServerConnection` gom mọi kiểm tra dùng chung: operation phải _đúng object_ trong `OperationRegistry` (cùng id nhưng khác object → từ chối), operation `privileged` bị chặn cho tới khi có wrapper sudo, `validateParams`, timeout, exit code ≠ 0 → lỗi, output tối đa 8 MiB. `LocalConnection`/`SshConnection` chỉ lo "chạy argv".
- `LocalConnection`: `execFile` không shell, env tối giản (`PATH`, `LC_ALL=C`) — không kế thừa secret của tiến trình API. Chỉ một server `LOCAL` (chính máy chạy backend).
- `SshConnection` (thư viện `ssh2`): một kết nối, nhiều channel exec song song; lệnh = `env LC_ALL=C <argv đã quote>`; `quoteShellArgument` dùng nháy đơn POSIX (có test round-trip với `/bin/sh` thật cho `;`, `$()`, backtick, xuống dòng...).
- **Host key pinning**: `Server.hostKeyFingerprint` (SHA256, giống `ssh-keygen -lf`). Admin có thể nhập trước (khuyến nghị); bỏ trống → _trust on first use_: lần kiểm tra thành công đầu tiên lưu fingerprint + audit. Khác giá trị đã lưu → `HOST_KEY_MISMATCH`, không kết nối. Server cài lại OS → admin chủ động "Đặt lại host key" (audit).
- **SSH key**: khuyến nghị _sinh trên backend_ (ed25519) → private key không bao giờ rời hệ thống, admin chỉ cài public key vào `authorized_keys`. Hoặc tải private key lên (write-only). Lưu `AES-256-GCM(JSON{privateKey, passphrase})`, IV ngẫu nhiên mỗi lần, `keyVersion` để xoay `ENCRYPTION_KEY`.
- `ServerConnectionPool`: một kết nối/server, đóng sau 5 phút không dùng. `configVersion` = hash của các trường ảnh hưởng kết nối (host, port, user, host key, thời điểm xoay key) — cập nhật `lastSeenAt` không làm mở lại SSH.
- Lỗi hạ tầng (`ServerConnectionError`: UNREACHABLE, TIMEOUT, AUTH_FAILED, HOST_KEY_MISMATCH, …) được module `servers` ánh xạ sang mã lỗi API; `stderr` chỉ ghi log, không trả client.
- Đo trên máy Lab: mở SSH ~130 ms; mỗi exec phụ thuộc shell của user — user có `.bashrc` nặng (vd: conda) tốn ~1 s/lệnh. Tài khoản giám sát phải có shell tối giản (xem deployment.md §11).

### 5.2 Gom lệnh để giảm round-trip

Mỗi tick monitoring gọi **một** operation `metrics.snapshot`, chạy một lệnh đọc liên tiếp có phân tách section:

```
/proc/stat · /proc/meminfo · /proc/loadavg · /proc/uptime · /proc/net/dev
df -B1 --output=source,fstype,size,used,avail,target -x tmpfs -x devtmpfs -x squashfs -x overlay
ps -eo pid=,uid=,user:32=,rss=,times=,etimes=,comm=
who --ips
```

Parser tách theo marker `@@SECTION:name@@`. Một SSH channel / tick / server.

---

## 6. Monitoring

### 6.1 Pipeline thu thập

```
MonitoringScheduler (interval = SERVER_MONITOR_INTERVAL, mặc định 5000)
  └─ for each active server (song song, giới hạn concurrency)
       └─ MetricsCollectorService.collect(serverId)
            ├─ connection.executeAllowedOperation(metrics.snapshot)
            ├─ CpuCalculator.delta(prevSample, currentSample)        // in-memory per server
            ├─ UserUsageCalculator.delta(prevPidTimes, currentPidTimes)
            ├─ normalize → ServerMetricSnapshot (shared-types)
            ├─ MetricsBuffer.push()   → persist mỗi METRIC_PERSIST_INTERVAL (60s)
            ├─ RealtimePublisher.publish('server.metrics', snapshot)
            └─ emit MetricsCollectedEvent → sessions, alerts
```

- Tick quá hạn (server chậm) bị bỏ qua, không xếp hàng — tránh dồn lệnh.
- Lỗi kết nối N lần liên tiếp (`SERVER_OFFLINE_AFTER_FAILURES`, mặc định 3) → `status=OFFLINE`, phát `server.status` + alert.
- Storage theo user: job riêng `StorageUsageJob` (mặc định 1 giờ), `ionice -c3 nice -n19 du -sxb /home/<user>` với timeout.

### 6.2 Chuẩn hoá dữ liệu

```ts
interface ServerMetricSnapshot {
  serverId: string;
  collectedAt: string; // ISO
  cpu: {
    usagePercent: number;
    freePercent: number;
    cores: number;
    load1: number;
    load5: number;
    load15: number;
  };
  memory: {
    totalBytes: number;
    usedBytes: number;
    availableBytes: number;
    usagePercent: number;
    swapTotalBytes: number;
    swapUsedBytes: number;
  };
  disks: Array<{
    mountPoint: string;
    filesystem: string;
    totalBytes: number;
    usedBytes: number;
    availableBytes: number;
    usagePercent: number;
    level: 'OK' | 'WARNING' | 'CRITICAL';
  }>;
  network: { rxBytesPerSec: number; txBytesPerSec: number };
  uptimeSeconds: number;
  processCount: number;
  users: { online: number; active: number };
}
```

`level` của disk được backend tính từ config — frontend chỉ hiển thị, không tự so ngưỡng.

### 6.3 Online user vs user đang dùng tài nguyên

Với mỗi Linux user tại một tick:

| Trạng thái        | Điều kiện                                                                         |
| ----------------- | --------------------------------------------------------------------------------- |
| `ONLINE_IDLE`     | có session (`who`) và CPU < `USER_ACTIVE_CPU_PERCENT` (mặc định 1%)               |
| `ONLINE_ACTIVE`   | có session và CPU ≥ ngưỡng                                                        |
| `BACKGROUND_ONLY` | không có session nhưng có process CPU ≥ ngưỡng hoặc RSS ≥ `USER_ACTIVE_RSS_BYTES` |

- Bỏ qua system user (`uid < 1000`, `nobody`) và `sms-agent`.
- CPU% theo user = phần trăm **tổng công suất máy** (0–100), để tổng các user ≈ CPU server.
- Linux username được map sang `User` qua `ServerAccess.linuxUsername`; username không map được vẫn hiển thị với nhãn "Unmapped".

### 6.4 Sessions

`SessionTracker` so sánh tập session (`user + tty + loginTime`) của tick hiện tại với các `UserSession` đang `ACTIVE` trong DB:

- mới xuất hiện → tạo `UserSession`
- biến mất → `logoutAt = lastSeenAt`, `status=CLOSED`
- còn → cập nhật `lastSeenAt` (ghi theo nhịp persist, không mỗi 5s)

Thời gian sử dụng của user = tổng `(logoutAt ?? now) - loginAt` gộp các khoảng chồng nhau.

### 6.5 GPU (đã hiện thực cho NVIDIA)

Collector là interface `MetricCollector<T>`; thêm `GpuCollector` (`nvidia-smi --query-gpu=... --format=csv` + `--query-compute-apps` để map PID → user) và bảng `GpuMetric` / cột GPU trong `UserResourceUsage` mà không đổi pipeline.

---

## 7. Realtime

- Socket.IO namespace `/realtime`; handshake `auth: { token: <accessToken> }`, xác thực bằng cùng `JwtService`.
- Client emit `server:subscribe { serverId }` → gateway kiểm tra permission `SERVER_MONITOR` → join room `server:{id}`.
- Server emit (tên event lấy từ `@sms/shared-types`):

| Event            | Payload                            | Tần suất          |
| ---------------- | ---------------------------------- | ----------------- |
| `server.metrics` | `ServerMetricSnapshot`             | mỗi tick (5s)     |
| `server.status`  | `{ serverId, status, lastSeenAt }` | khi đổi           |
| `server.users`   | `ActiveUser[]`                     | mỗi tick          |
| `server.alerts`  | `AlertDto`                         | khi mở/đóng alert |

- Frontend: một socket duy nhất (hook `useRealtime`), dữ liệu realtime được ghi vào cache TanStack Query (`queryClient.setQueryData`) để component không phân biệt nguồn REST hay WS.
- Interval nằm trong config backend; frontend không giả định 5s.

---

### 6.6 Đã hiện thực (Phase 6)

- **Một lệnh mỗi chu kỳ**: operation `metrics.snapshot` (script hằng số, chỉ đọc) gom `/proc/stat`, `/proc/meminfo`, `/proc/loadavg`, `/proc/uptime`, `/proc/net/dev`, `df -l`, `ps`, `/proc/<pid>/stat`, `who --ips`, `nvidia-smi` (nếu có). Thiếu GPU/`who` → rỗng; thiếu CPU/RAM → lỗi.
- **Delta chính xác**: khoảng thời gian lấy từ `/proc/uptime` (0.01 s), không từ `date +%s` (1 s — sai 20% với chu kỳ 5 s). CPU theo process từ tick `utime+stime`. Lần đọc đầu là _warmup_ (không phát số liệu sai).
- **Mạng**: chỉ cộng interface vật lý (bỏ `lo`, `veth*`, `docker*`, `br-*`…) để không đếm trùng lưu lượng container.
- **Đĩa**: `Use%` giống `df` (`used / (used + avail)`, bỏ reserved blocks); bind mount cùng thiết bị chỉ tính một lần.
- **Giờ đăng nhập**: `who` dưới locale C in `Oct  2 15:31` (không có năm) — parser hỗ trợ cả hai định dạng, suy năm theo đồng hồ server, quy đổi múi giờ bằng `date +%z`.
- **User**: UID ≥ 1000 (bỏ `nobody`); `ps` in số UID khi không có tài khoản (thường là container) → UI ghi rõ. Ngưỡng "đang dùng": `USER_ACTIVE_CPU_PERCENT` (% một core), `USER_ACTIVE_RSS_MB`, hoặc có VRAM GPU.
- **Trạng thái server**: ONLINE khi thu thập được; OFFLINE sau `SERVER_OFFLINE_AFTER_FAILURES` lần lỗi liên tiếp; chỉ ghi DB/phát realtime khi trạng thái đổi.
- **Ghi DB**: snapshot mới nhất mỗi `METRIC_PERSIST_INTERVAL` (mặc định 60 s) → `ServerMetric` + `DiskMetric` + `GpuMetric` + `UserResourceUsage` trong một transaction; retention mỗi 6 giờ theo `METRIC_RETENTION_DAYS`.
- **Lịch sử**: `date_bin` trong PostgreSQL — 1h/1 phút, 6h/5 phút, 24h/15 phút, 7d/2 giờ (~60–100 điểm/biểu đồ).
- **Phiên đăng nhập** (`modules/sessions`): lắng nghe `MetricsCollectedEvent`, upsert theo khoá tự nhiên (server, user, tty, giờ login) — an toàn khi API khởi động lại.
- **Ngưỡng màu/cảnh báo** chỉ ở cấu hình backend (`ALERT_*`), frontend đọc qua `GET /api/settings/thresholds`.
- **"Ai đang dùng server"** (dashboard, cần `USER_VIEW`): mỗi tài nguyên (CPU, RAM, VRAM) một vòng donut — giữa vòng là tổng server đang dùng, mỗi phần màu là một người (% trên toàn bộ tài nguyên, nhãn "x% tên" ngay trên vòng khi ≥ 4%). Tối đa 4 người nổi bật (xếp theo phần lớn nhất họ chiếm trên bất kỳ tài nguyên nào) + "Khác" (user khác, hệ thống, bộ đệm) + "Còn trống". Màu đi theo người, giữ ổn định giữa các lần cập nhật; một legend chung cho cả 3 vòng. RAM theo user là RSS (có thể đếm trùng bộ nhớ chia sẻ).
- Scheduler giữ trạng thái trong memory → **chỉ một instance API** (đã ghi ở deployment.md). `MONITORING_ENABLED=false` để tắt.

**Đã hiện thực (Phase 6):**

- Gateway nằm ở `modules/realtime` (không phải `infrastructure/websocket`) vì cần xác thực token, tra quyền và data scope server.
- Xác thực trong **middleware Socket.IO** (`namespace.use`) — chạy trước khi kết nối được chấp nhận, nên `connect` ở client đồng nghĩa đã xác thực (tránh race với lệnh subscribe đầu tiên). Token sai → `connect_error` message `auth.expired`; token hết hạn khi đang nối → event `auth.expired` + ngắt; client refresh rồi nối lại.
- Hai room/server: `server:{id}` (metrics, status — cần `SERVER_MONITOR` + được xem server) và `server:{id}:users` (danh sách user đang dùng — thêm `USER_VIEW`, vì là thông tin cá nhân).
- Frontend: một socket cho cả app (`services/socket-client.ts`); dữ liệu nhận được ghi vào cache TanStack Query cùng key với REST → component không phân biệt nguồn; điểm realtime tích luỹ phía client (tối đa 1 giờ) để nối vào biểu đồ 1 giờ.
- Dev: Next rewrite `/socket.io/` (khớp chính xác, `skipTrailingSlashRedirect: true` vì Socket.IO cần dấu "/" cuối). Production: Nginx proxy WebSocket.

## 8. Security

### 8.1 Auth

- Password: **Argon2id** (OWASP: m=19 MiB, t=2, p=1). Chính sách 12–128 ký tự (`PASSWORD_POLICY` trong shared-types, dùng chung FE/BE).
- Login: username không tồn tại vẫn chạy verify trên hash giả (chống dò username qua thời gian phản hồi); trạng thái tài khoản (DISABLED/ARCHIVED) chỉ tiết lộ khi mật khẩu đúng.
- Access token JWT HS256 15 phút (`iss`/`aud` cố định), giữ trong memory phía FE — không localStorage.
- Refresh token: 48 byte ngẫu nhiên, lưu **HMAC-SHA256** (khoá `JWT_REFRESH_SECRET`) trong DB, gửi bằng cookie `httpOnly; Secure (production); SameSite=Strict; Path=/api/auth`. Rotation mỗi lần refresh, cập nhật nguyên tử (chỉ một request thắng khi refresh song song).
  - Token **đã bị xoay** được gửi lại sau 10 giây → coi là bị đánh cắp: thu hồi cả family + audit `LOGIN/DENIED (REFRESH_TOKEN_REUSE)`.
  - Trong 10 giây → coi là hai tab refresh cùng lúc: chỉ trả 401, không thu hồi.
  - Token bị thu hồi do logout/đổi mật khẩu → chỉ 401.
  - Frontend tuần tự hoá refresh giữa các tab bằng Web Locks API.
- `mustChangePassword = true` (super admin seed, sau khi admin reset) → `JwtAuthGuard` chặn mọi route trừ route có `@AllowPendingPasswordChange()` (`/auth/me`, `/auth/change-password`).
- Đổi mật khẩu → thu hồi mọi refresh token của user và cấp phiên mới.
- `JwtAuthGuard` tải lại user mỗi request → disable user có hiệu lực ngay, không chờ access token hết hạn.
- Production: Nginx phục vụ `/` và `/api/` trên cùng domain → cookie same-origin. Development: Next rewrite `/api/*` → `localhost:4000` để mô phỏng cùng hành vi. NestJS dùng `setGlobalPrefix('api')`.
- Rate limit (`@nestjs/throttler`, theo IP thật sau Nginx): mặc định 300/phút; login 5/phút, refresh 30/phút, change-password 5/phút; sau này: reset password, cleanup execute, access grant.
- Disable/archive user → revoke toàn bộ refresh token.

### 8.2 Authorization

- Global guard đăng ký **trong `AppModule`** để cố định thứ tự: `ThrottlerGuard → JwtAuthGuard → RolesGuard → PermissionsGuard`.
- Khai báo quyền trên route: `@Public()`, `@AnyAuthenticated()`, `@Permissions(...)` (cần **tất cả**), `@Roles(...)` (cần **một**; dùng hạn chế).
- **Deny by default**: route đã xác thực nhưng không có khai báo nào ở trên → 403 + log error. Quên gắn quyền cho endpoint mới không làm hở hệ thống.
- Thiếu permission → 403 + audit `ACCESS_DENIED` (method, path, permission thiếu).
- Không bypass ngầm cho `SUPER_ADMIN`: seed luôn đồng bộ đủ permission cho role đó; role này không sửa được qua API.
- Permission **không** nằm trong JWT (chỉ `sub`, `username`). `PermissionCacheService` giữ permission theo role trong memory, `invalidate()` ngay khi đổi → gỡ quyền có hiệu lực ở request kế tiếp (đã kiểm chứng).
- Luật chống leo thang quyền (`user-admin.policy.ts`, `role-permission.policy.ts` — hàm thuần, có unit test):
  - Không thao tác quản trị lên chính mình (khoá, archive, đổi role, reset mật khẩu); sửa hồ sơ của mình thì được.
  - Chỉ `SUPER_ADMIN` thao tác được với `SUPER_ADMIN` và gán được role `SUPER_ADMIN`.
  - Chỉ gán role có tập quyền nằm trong quyền của người gán; chỉ cấp thêm permission mình đang có (gỡ thì luôn được).
  - Không ai sửa permission của role mình đang dùng.
  - Luôn còn ít nhất 1 `SUPER_ADMIN` đang hoạt động.
  - Vi phạm → 403 và audit `DENIED` kèm lý do.
- Trạng thái user: `ACTIVE ⇄ DISABLED → ARCHIVED` (archive không mở lại được). Khoá/archive → thu hồi mọi refresh token; access token còn hạn bị chặn ngay vì `JwtAuthGuard` tải lại user mỗi request.
- Tạo user / reset mật khẩu: không có mật khẩu tạm. Hệ thống sinh **link một lần** (`/reset-password#token=…`, TTL `PASSWORD_RESET_TTL`, mặc định 24h); admin chuyển link cho người dùng. Token nằm sau `#` nên không gửi lên server/không vào log Nginx; trang đặt mật khẩu xoá fragment khỏi thanh địa chỉ ngay khi đọc, đặt `Referrer-Policy: no-referrer`. Tạo link mới vô hiệu link cũ; đặt mật khẩu xong thu hồi mọi phiên.

### 8.3 Linux

- Tài khoản SSH `sms-agent` không root, khoá bằng SSH key, `AllowUsers` giới hạn IP backend.
- Thao tác đặc quyền chỉ qua script cố định do repo cung cấp (`scripts/server-agent/`), cài vào `/usr/local/sbin/sms-*`, owner root, mode 0755; `sudoers`:
  ```
  sms-agent ALL=(root) NOPASSWD: /usr/local/sbin/sms-access-grant, /usr/local/sbin/sms-access-revoke, /usr/local/sbin/sms-cleanup-run
  ```
  Script tự validate lại tham số (username regex `^[a-z_][a-z0-9_-]{0,31}$`, path phải nằm trong root cho phép, `realpath` không thoát ra ngoài, không theo symlink).
- Host key của server được pin (`hostKeyFingerprint` trong DB) — từ chối nếu thay đổi.
- Credential (private key) mã hoá AES-256-GCM, bảng riêng `ServerCredential`, không bao giờ nằm trong DTO trả về.

### 8.4 HTTP

Helmet, CORS allowlist từ `FRONTEND_URL`, `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`, body size limit, không trả stack trace khi `NODE_ENV=production`.

---

## 9. Luồng nghiệp vụ

### 9.1 Server Linux → Monitoring → Backend → Database → WebSocket → Dashboard (Bước 7)

```mermaid
sequenceDiagram
  autonumber
  participant SCH as MonitoringScheduler
  participant COL as MetricsCollectorService
  participant CON as ServerConnection (SSH/Local)
  participant LNX as Ubuntu server
  participant CALC as Cpu/UserUsage Calculator
  participant BUF as MetricsBuffer → Repository
  participant DB as PostgreSQL
  participant EVT as EventEmitter
  participant SES as SessionTracker
  participant ALR as AlertEvaluator
  participant GW as RealtimeGateway
  participant UI as Dashboard (Next.js)

  UI->>GW: connect(token) + server:subscribe{serverId}
  GW-->>UI: joined room server:{id}
  loop mỗi SERVER_MONITOR_INTERVAL (5s)
    SCH->>COL: collect(serverId)
    COL->>CON: executeAllowedOperation(metrics.snapshot)
    CON->>LNX: đọc /proc/*, df, ps, who
    LNX-->>CON: stdout (sections)
    CON-->>COL: RawSnapshot (đã parse)
    COL->>CALC: delta với mẫu trước (in-memory)
    CALC-->>COL: ServerMetricSnapshot + UserUsage[]
    COL->>BUF: push (flush mỗi 60s)
    BUF->>DB: insert ServerMetric, DiskMetric, UserResourceUsage
    COL->>GW: publish server.metrics / server.users
    GW-->>UI: emit tới room server:{id}
    COL->>EVT: MetricsCollectedEvent
    EVT->>SES: cập nhật UserSession
    SES->>DB: open/close session
    EVT->>ALR: so ngưỡng (config)
    ALR->>DB: open/resolve Alert (dedupe)
    ALR->>GW: publish server.alerts
    GW-->>UI: emit server.alerts
  end
  Note over UI: TanStack Query cache được cập nhật bằng setQueryData → card/biểu đồ re-render, không reload
  UI->>COL: (REST) GET /servers/:id/metrics?range=24h → lịch sử đã bucket
```

### 9.2 Admin → Grant Permission → Backend → Linux Server → Audit Log (Bước 8)

```mermaid
sequenceDiagram
  autonumber
  actor A as Admin
  participant UI as Web
  participant API as ServerAccessController
  participant G as JwtAuthGuard + PermissionsGuard
  participant S as ServerAccessService
  participant DB as PostgreSQL
  participant OP as OperationRegistry (access.grant-ssh)
  participant CON as ServerConnection
  participant LNX as Ubuntu (sudo sms-access-grant)
  participant AU as AuditLogService

  A->>UI: chọn User, Server, SSH, quota, hết hạn
  UI->>API: POST /server-access {userId, serverId, linuxUsername, ...}
  API->>G: kiểm tra token + PERMISSION_MANAGE
  G-->>API: ok (hoặc 403 → AuditLog DENIED)
  API->>S: grant(dto, actor)
  S->>DB: validate user ACTIVE, server tồn tại, chưa có access ACTIVE
  S->>DB: upsert ServerAccess status=PENDING
  S->>OP: validateParams(linuxUsername, quota, publicKey)
  OP->>CON: argv đã allowlist
  CON->>LNX: sudo /usr/local/sbin/sms-access-grant --user u --quota-gb 100 ...
  LNX-->>CON: exit code + JSON kết quả
  alt thành công
    S->>DB: status=ACTIVE, grantedAt, lastSyncedAt
    S->>AU: GRANT_SERVER_ACCESS / SUCCESS (metadata: serverId, linuxUsername, quota, expiresAt)
  else thất bại
    S->>DB: status=FAILED, syncError
    S->>AU: GRANT_SERVER_ACCESS / FAILURE (errorCode)
  end
  AU->>DB: insert AuditLog (không chứa key/password)
  S-->>API: ServerAccessDto
  API-->>UI: { success, data }
  Note over S: AccessExpiryJob (mỗi 5 phút) tìm expiresAt < now → revoke, actor=SYSTEM, audit REVOKE_SERVER_ACCESS
```

Revoke: khoá đăng nhập (gỡ khỏi group `sms-ssh-users`, xoá `authorized_keys` do hệ thống quản lý). **Không xoá home directory, không xoá dữ liệu.**

### 9.3 Admin → Cleanup Scan → Preview → Confirmation → Execute → Audit Log (Bước 9)

```mermaid
sequenceDiagram
  autonumber
  actor A as Admin
  participant UI as Web /maintenance/cleanup
  participant API as CleanupController
  participant S as CleanupService
  participant CAT as CleanupCatalog (linux)
  participant CON as ServerConnection
  participant LNX as Ubuntu
  participant DB as PostgreSQL
  participant AU as AuditLogService

  A->>UI: chọn server + categories
  UI->>API: POST /cleanup/scan {serverId, categories[]}   (CLEANUP_VIEW)
  API->>S: scan()
  S->>DB: CleanupJob status=SCANNING
  loop mỗi category
    S->>CAT: get(category).scanOperation
    CAT->>CON: executeAllowedOperation(cleanup.<cat>.scan)
    CON->>LNX: lệnh đọc-only (du, find -printf, docker system df)
    LNX-->>S: items (path, size, fileCount)
  end
  S->>DB: CleanupItem[] với safetyLevel; job status=SCANNED, scanExpiresAt=now+15m
  S->>AU: CLEANUP_SCAN / SUCCESS
  API-->>UI: jobId
  UI->>API: GET /cleanup/jobs/:id  → PREVIEW (bảng loại/dung lượng/đường dẫn/số file/mức an toàn)
  A->>UI: tick chọn item (DANGEROUS bị disable checkbox)
  UI->>API: PATCH /cleanup/jobs/:id/selection {itemIds[]}
  S->>DB: chỉ chấp nhận item SAFE/REVIEW thuộc job; status=AWAITING_CONFIRMATION
  A->>UI: CONFIRM (gõ tên server + xem tổng dung lượng)
  UI->>API: POST /cleanup/jobs/:id/confirm {serverName}   (CLEANUP_EXECUTE)
  S->>DB: status=CONFIRMED, confirmedBy, confirmedAt
  UI->>API: POST /cleanup/jobs/:id/execute   (CLEANUP_EXECUTE, rate-limited)
  S->>S: kiểm tra: CONFIRMED, chưa hết hạn scan, actor có quyền
  S->>DB: status=RUNNING
  loop mỗi item đã chọn
    S->>CAT: executeOperation(category) — path được re-validate trong root cho phép
    CAT->>CON: executeAllowedOperation(cleanup.<cat>.execute, {path})
    CON->>LNX: sudo sms-cleanup-run --category apt-cache  (hoặc lệnh không đặc quyền)
    LNX-->>S: freedBytes / lỗi
    S->>DB: CleanupItem status=DELETED|FAILED, freedBytes
  end
  S->>DB: job COMPLETED | PARTIAL | FAILED, freedBytes tổng
  S->>AU: RUN_CLEANUP (metadata: jobId, categories, itemCount, freedBytes)
  API-->>UI: RESULT
```

Bất biến:

- Category có `safetyLevel = DANGEROUS` (User Data, Large Files, Old Files trong home) **không có execute operation** — chỉ báo cáo để admin liên hệ chủ sở hữu.
- UI không bao giờ gửi path tự do; execute chỉ nhận `itemIds` của job đã scan.
- Scan quá 15 phút → bắt buộc scan lại (dữ liệu có thể đã đổi).

---

## 10. Response & Error

```json
{ "success": true, "data": {} }
{ "success": true, "data": [], "meta": { "page": 1, "limit": 20, "total": 100 } }
{ "success": false, "error": { "code": "SERVER_NOT_FOUND", "message": "Server không tồn tại", "details": [] } }
```

- `ResponseInterceptor` bọc success; `AllExceptionsFilter` chuẩn hoá lỗi.
- Lỗi nghiệp vụ ném `DomainException(ErrorCode.SERVER_NOT_FOUND)`; `ErrorCode` + HTTP status + message mặc định khai báo tập trung: mã ở `@sms/shared-types` (`error-codes.ts`), HTTP status + message ở `apps/api/src/common/constants/error-http-status.ts`.
- Lỗi validation → `VALIDATION_FAILED` + `details` theo field.
- Production: không stack trace; log nội bộ có `requestId`.

---

## 11. Cấu hình (không hardcode)

`apps/api/src/config/*.config.ts` dùng `@nestjs/config` + schema validate Joi (`config/env.validation.ts`) khi khởi động — thiếu biến bắt buộc thì app không chạy.

| Nhóm       | Biến                                                                                                                                    |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| app        | `NODE_ENV`, `APP_PORT` (4000), `APP_HOST` (127.0.0.1), `FRONTEND_URL`, `LOG_DIR`                                                        |
| database   | `DATABASE_URL` (role app), `MIGRATION_DATABASE_URL` (role owner, chỉ deploy)                                                            |
| auth       | `JWT_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_TTL`, `JWT_REFRESH_TTL`                                                                 |
| crypto     | `ENCRYPTION_KEY` (32 byte base64)                                                                                                       |
| monitoring | `SERVER_MONITOR_INTERVAL`, `METRIC_PERSIST_INTERVAL`, `STORAGE_SCAN_INTERVAL`, `METRIC_RETENTION_DAYS`, `SERVER_OFFLINE_AFTER_FAILURES` |
| alert      | `ALERT_CPU_WARNING/CRITICAL`, `ALERT_MEMORY_WARNING/CRITICAL`, `ALERT_DISK_WARNING/CRITICAL`, `ALERT_LOAD_PER_CORE_WARNING`             |
| ssh        | `SSH_CONNECT_TIMEOUT`, `SSH_COMMAND_TIMEOUT`                                                                                            |
| ops        | `LOG_DIR`, `BACKUP_DIR`, `BACKUP_RETENTION_DAYS`, `HEALTH_CHECK_URL`                                                                    |

Đơn vị thời gian: mili giây.

Frontend lấy ngưỡng qua `GET /api/settings/thresholds`, không tự định nghĩa.

---

## 12. Triển khai (tóm tắt)

Deploy trực tiếp trên Ubuntu, **không Docker**: Node.js LTS + PostgreSQL + Nginx + PM2 + Git, thư mục duy nhất `/opt/server-management`. Chi tiết (Nginx, PM2, deploy/backup script, firewall, log rotation, health check) ở [deployment.md](deployment.md).

## 13. Logging

- Dùng `Logger` của NestJS qua logger JSON (`nestjs-pino`) — không `console.log` trong code production (ESLint `no-console`).
- Log có `requestId`, không ghi body chứa password/token (redact `authorization`, `cookie`, `password`, `privateKey`).
- PM2 tách `logs/api-out.log`, `logs/api-error.log`, `logs/web-out.log`, `logs/web-error.log`; xoay vòng bằng `pm2-logrotate`.
