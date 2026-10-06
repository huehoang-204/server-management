# Database Design

> PostgreSQL (cài trực tiếp, schema `app`) · Prisma ORM · Phase 1 — Draft chờ duyệt.

## 1. Nguyên tắc

- Khoá chính `uuid` cho thực thể nghiệp vụ; `bigint` autoincrement cho bảng time-series (`ServerMetric`, `DiskMetric`, `UserResourceUsage`, `UserStorageUsage`) — nhỏ hơn và insert nhanh hơn.
- Dung lượng tính bằng **byte**, kiểu `BigInt`; mapper đổi sang `number` khi trả API (an toàn tới 9 PB).
- Mọi bảng nghiệp vụ có `createdAt`, `updatedAt`. Bảng time-series chỉ có `collectedAt` (bất biến).
- Không xoá cứng User / Server: dùng `status` (`ARCHIVED`, `DECOMMISSIONED`) để giữ FK của audit và lịch sử.
- Relational trước, JSON sau: JSON chỉ dùng cho `AuditLog.metadata` (mỗi action có dữ liệu khác nhau, chỉ đọc để hiển thị).
- Secret nằm ở bảng riêng (`ServerCredential`), không bao giờ `include` mặc định.
- **Múi giờ**: mọi cột thời gian là `timestamptz`, lưu UTC. Prisma 7 (driver adapter `pg`) gửi `DateTime` dạng UTC _không kèm offset_ → nếu session PostgreSQL ở múi khác (server đặt `Asia/Ho_Chi_Minh`) giá trị bị lưu lệch. Phòng hai lớp: `ALTER DATABASE … SET timezone TO 'UTC'` (create-app-role.sql) **và** adapter ép `-c TimeZone=UTC` (`create-prisma-adapter.ts`). Hiển thị theo giờ địa phương là việc của frontend.

## 2. ERD

```mermaid
erDiagram
  Role ||--o{ User : has
  Role ||--o{ RolePermission : grants
  Permission ||--o{ RolePermission : in
  User ||--o{ RefreshToken : owns
  User ||--o{ PasswordResetToken : owns
  User ||--o{ ServerAccess : "được cấp"
  Server ||--o{ ServerAccess : "cho phép"
  Server ||--o| ServerCredential : uses
  Server ||--o{ ServerMetric : produces
  ServerMetric ||--o{ DiskMetric : contains
  Server ||--o{ UserSession : tracks
  Server ||--o{ UserResourceUsage : tracks
  Server ||--o{ UserStorageUsage : tracks
  ServerAccess ||--o{ UserSession : "map linuxUsername"
  Server ||--o{ CleanupJob : has
  CleanupJob ||--o{ CleanupItem : contains
  Server ||--o{ Alert : raises
  User ||--o{ AuditLog : "actor"
```

## 3. Enums

| Enum                | Giá trị                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `UserStatus`        | `ACTIVE`, `DISABLED`, `ARCHIVED`                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `ServerStatus`      | `UNKNOWN`, `ONLINE`, `DEGRADED`, `OFFLINE`, `MAINTENANCE`, `DECOMMISSIONED`                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `ConnectionType`    | `SSH`, `LOCAL`, `AGENT`                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `CredentialType`    | `PRIVATE_KEY` (v1 chỉ hỗ trợ key; không lưu SSH password)                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `AccessType`        | `SSH` (mở rộng: `SFTP_ONLY`, `JUPYTER`)                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `AccessStatus`      | `PENDING`, `ACTIVE`, `FAILED`, `REVOKED`, `EXPIRED`                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `UserActivityState` | `ONLINE_IDLE`, `ONLINE_ACTIVE`, `BACKGROUND_ONLY`                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `SessionStatus`     | `ACTIVE`, `CLOSED`                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `CleanupJobStatus`  | `SCANNING`, `SCANNED`, `AWAITING_CONFIRMATION`, `CONFIRMED`, `RUNNING`, `COMPLETED`, `PARTIAL`, `FAILED`, `CANCELLED`, `EXPIRED`                                                                                                                                                                                                                                                                                                                                                               |
| `CleanupCategory`   | `TEMP_FILES`, `APT_CACHE`, `JOURNAL_LOGS`, `OLD_LOGS`, `DOCKER_IMAGES`, `DOCKER_CONTAINERS`, `DOCKER_VOLUMES`, `USER_CACHE`, `TRASH`, `LARGE_FILES`, `OLD_FILES`                                                                                                                                                                                                                                                                                                                               |
| `SafetyLevel`       | `SAFE`, `REVIEW`, `DANGEROUS`                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `CleanupItemStatus` | `PENDING`, `SKIPPED`, `DELETED`, `FAILED`                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `AlertType`         | `CPU_HIGH`, `MEMORY_HIGH`, `DISK_HIGH`, `LOAD_HIGH`, `SERVER_OFFLINE`, `USER_QUOTA_EXCEEDED`                                                                                                                                                                                                                                                                                                                                                                                                   |
| `AlertSeverity`     | `INFO`, `WARNING`, `CRITICAL`                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `AlertStatus`       | `OPEN`, `ACKNOWLEDGED`, `RESOLVED`                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `ActorType`         | `USER`, `SYSTEM`, `ANONYMOUS` (chưa xác thực: sai username, token bị dùng lại)                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `AuditAction`       | `LOGIN`, `LOGIN_FAILED`, `LOGOUT`, `PASSWORD_RESET_REQUESTED`, `PASSWORD_CHANGED`, `CREATE_USER`, `UPDATE_USER`, `DISABLE_USER`, `ENABLE_USER`, `ARCHIVE_USER`, `CHANGE_ROLE`, `CHANGE_PERMISSION`, `CREATE_SERVER`, `UPDATE_SERVER`, `UPDATE_SERVER_CREDENTIAL`, `DECOMMISSION_SERVER`, `GRANT_SERVER_ACCESS`, `UPDATE_SERVER_ACCESS`, `REVOKE_SERVER_ACCESS`, `EXPIRE_SERVER_ACCESS`, `CLEANUP_SCAN`, `CLEANUP_CONFIRM`, `RUN_CLEANUP`, `DELETE_CACHE`, `ACKNOWLEDGE_ALERT`, `ACCESS_DENIED` |
| `AuditStatus`       | `SUCCESS`, `FAILURE`, `DENIED`                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

`Role.code` và `Permission.code` là **string unique** (không enum Prisma) để thêm role/permission bằng seed mà không cần migration đổi enum; danh sách hợp lệ khai báo ở `@sms/shared-types/permissions.ts`.

## 4. Bảng

### 4.1 Identity & RBAC

**User**

| Cột                   | Kiểu                    | Ghi chú              |
| --------------------- | ----------------------- | -------------------- |
| id                    | uuid PK                 |                      |
| username              | varchar(64) **unique**  | đăng nhập web        |
| fullName              | varchar(128)            |                      |
| email                 | varchar(255) **unique** |                      |
| passwordHash          | text                    | Argon2id             |
| status                | UserStatus              | default `ACTIVE`     |
| roleId                | uuid FK → Role          | `onDelete: Restrict` |
| mustChangePassword    | boolean                 | sau khi admin reset  |
| lastLoginAt           | timestamptz?            |                      |
| archivedAt            | timestamptz?            |                      |
| createdAt / updatedAt | timestamptz             |                      |

Index: `(status)`, `(roleId)`.

**Role** — `id`, `code` unique (`SUPER_ADMIN`…), `name`, `description`, `isSystem` (role seed không xoá được), timestamps.

**Permission** — `id`, `code` unique (`SERVER_VIEW`…), `group` (`SERVER`, `USER`, `CLEANUP`…), `description`, timestamps.

**RolePermission** — PK `(roleId, permissionId)`, FK cascade khi xoá role không phải system, `createdAt`, `grantedById?`.

**RefreshToken**

| Cột                                                         | Ghi chú                                |
| ----------------------------------------------------------- | -------------------------------------- |
| id uuid, userId FK cascade                                  |                                        |
| tokenHash **unique**                                        | SHA-256 của token, không lưu token gốc |
| familyId uuid                                               | rotation family — phát hiện reuse      |
| expiresAt, revokedAt?, replacedById?                        |                                        |
| ipAddress, userAgent                                        |                                        |
| createdAt                                                   |                                        |
| Index: `(userId)`, `(familyId)`, `(expiresAt)` cho job dọn. |

**PasswordResetToken** — `id`, `userId` FK, `tokenHash` unique, `expiresAt` (`PASSWORD_RESET_TTL`, mặc định 24h), `usedAt?`, `createdById?` (admin khởi tạo), `createdAt`.

### 4.2 Server

**Server**

| Cột                                 | Ghi chú                         |
| ----------------------------------- | ------------------------------- |
| id uuid                             |                                 |
| name varchar(64) **unique**         | "AIoT-01"                       |
| hostname, ipAddress                 |                                 |
| sshPort int default 22              |                                 |
| connectionType ConnectionType       |                                 |
| sshUsername                         | `sms-agent` — không phải secret |
| hostKeyFingerprint?                 | SHA256, pin host key            |
| status ServerStatus                 |                                 |
| osName?, osVersion?, kernelVersion? | cập nhật bởi `system.info`      |
| cpuCores?, totalMemoryBytes BigInt? |                                 |
| bootedAt?, lastSeenAt?              | uptime = now − bootedAt         |
| consecutiveFailures int             | để chuyển OFFLINE               |
| monitoringEnabled boolean           |                                 |
| description?, location?             |                                 |
| createdAt / updatedAt               |                                 |
| Index: `(status)`.                  |

**ServerCredential** (1:1, tách bảng để không vô tình select)

| Cột                                            | Ghi chú                                                                  |
| ---------------------------------------------- | ------------------------------------------------------------------------ |
| serverId uuid PK/FK cascade                    |                                                                          |
| type CredentialType                            |                                                                          |
| encryptedSecret bytea, iv bytea, authTag bytea | AES-256-GCM của JSON `{ privateKey, passphrase }`, IV ngẫu nhiên mỗi lần |
| keyVersion int                                 | hỗ trợ xoay `ENCRYPTION_KEY`                                             |
| publicKey text?, publicKeyFingerprint          | public key OpenSSH + SHA256 — hiển thị cho admin, không phải secret      |
| rotatedAt, createdAt, updatedAt                |                                                                          |

### 4.3 Server Access (User N:N Server)

**ServerAccess**

| Cột                                                                                                                                      | Ghi chú                                           |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| id uuid                                                                                                                                  |                                                   |
| userId FK → User (Restrict)                                                                                                              |                                                   |
| serverId FK → Server (Restrict)                                                                                                          |                                                   |
| linuxUsername varchar(32)                                                                                                                | regex `^[a-z_][a-z0-9_-]{0,31}$`                  |
| accessType AccessType                                                                                                                    |                                                   |
| status AccessStatus                                                                                                                      |                                                   |
| homeDirectory                                                                                                                            | mặc định `/home/<linuxUsername>`, validate prefix |
| sshPublicKey? text                                                                                                                       | public key do user cung cấp (không phải secret)   |
| storageQuotaBytes BigInt?                                                                                                                |                                                   |
| cpuLimitPercent int?                                                                                                                     | áp bằng systemd slice (giai đoạn sau)             |
| memoryLimitBytes BigInt?                                                                                                                 |                                                   |
| expiresAt?                                                                                                                               | job tự revoke                                     |
| grantedById?, grantedAt?                                                                                                                 |                                                   |
| revokedById?, revokedAt?, revokeReason?                                                                                                  |                                                   |
| lastSyncedAt?, syncError?                                                                                                                | trạng thái đồng bộ xuống Linux                    |
| createdAt / updatedAt                                                                                                                    |                                                   |
| Ràng buộc: **unique `(userId, serverId)`** (cấp lại = cập nhật bản ghi, lịch sử nằm ở AuditLog), **unique `(serverId, linuxUsername)`**. |
| Index: `(serverId, status)`, `(status, expiresAt)` cho expiry job.                                                                       |

### 4.4 Monitoring (time-series)

**ServerMetric** (persist mỗi `METRIC_PERSIST_INTERVAL`)

| Cột                                                            |     |
| -------------------------------------------------------------- | --- |
| id bigint PK, serverId FK cascade, collectedAt timestamptz     |     |
| cpuUsagePercent real, load1/load5/load15 real                  |     |
| memoryTotalBytes, memoryUsedBytes, memoryAvailableBytes BigInt |     |
| swapTotalBytes, swapUsedBytes BigInt                           |     |
| networkRxBytesPerSec, networkTxBytesPerSec BigInt              |     |
| uptimeSeconds int, processCount int                            |     |
| onlineUserCount int, activeUserCount int                       |     |
| Index: **`(serverId, collectedAt DESC)`**.                     |

**DiskMetric** — thay vì JSON `disk: []`

| Cột                                              |     |
| ------------------------------------------------ | --- |
| id bigint, serverMetricId FK cascade             |     |
| mountPoint varchar(255), filesystem varchar(255) |     |
| totalBytes, usedBytes, availableBytes BigInt     |     |
| usagePercent real                                |     |
| Index: `(serverMetricId)`.                       |

**UserResourceUsage**

| Cột                                                                         |                                                     |
| --------------------------------------------------------------------------- | --------------------------------------------------- |
| id bigint, serverId FK, collectedAt                                         |                                                     |
| linuxUsername varchar(32)                                                   | lưu thẳng vì có user không map được                 |
| serverAccessId? FK SetNull                                                  | map tới User nếu có                                 |
| cpuPercent real                                                             | % tổng công suất máy                                |
| memoryRssBytes BigInt                                                       |                                                     |
| processCount int                                                            |                                                     |
| activityState                                                               | `ONLINE_IDLE` / `ONLINE_ACTIVE` / `BACKGROUND_ONLY` |
| Index: `(serverId, collectedAt)`, `(serverId, linuxUsername, collectedAt)`. |

**UserStorageUsage** (tần suất thấp, tách bảng vì khác nhịp thu)
`id bigint`, `serverId`, `linuxUsername`, `serverAccessId?`, `path`, `usedBytes BigInt`, `measuredAt`, `durationMs`.
Index: `(serverId, linuxUsername, measuredAt DESC)`.

**UserSession**

| Cột                                                                               |     |
| --------------------------------------------------------------------------------- | --- |
| id uuid, serverId FK, serverAccessId? FK SetNull                                  |     |
| linuxUsername, tty, remoteHost?                                                   |     |
| loginAt, lastSeenAt, logoutAt?                                                    |     |
| status SessionStatus                                                              |     |
| createdAt / updatedAt                                                             |     |
| Unique: `(serverId, linuxUsername, tty, loginAt)` (khoá tự nhiên của dòng `who`). |
| Index: `(serverId, status)`, `(serverAccessId, loginAt)`.                         |

**GpuMetric** (Phase 6): `id bigint`, `serverMetricId` FK cascade, `gpuIndex`, `name`, `utilizationPercent`, `memoryUsedBytes`, `memoryTotalBytes`, `temperatureCelsius?`, `powerWatts?`; index `(serverMetricId)`. `UserResourceUsage.gpuMemoryBytes BigInt default 0`.

### 4.5 Cleanup

**CleanupJob**

| Cột                                                                 |     |
| ------------------------------------------------------------------- | --- |
| id uuid, serverId FK Restrict                                       |     |
| status CleanupJobStatus                                             |     |
| requestedById FK User, confirmedById? FK User                       |     |
| scannedAt?, scanExpiresAt?, confirmedAt?, startedAt?, finishedAt?   |     |
| totalReclaimableBytes BigInt, freedBytes BigInt                     |     |
| errorMessage?                                                       |     |
| createdAt / updatedAt                                               |     |
| Index: `(serverId, createdAt DESC)`, `(status)`.                    |
| Partial unique (raw SQL trong migration): 1 job `RUNNING` / server. |

**CleanupItem**

| Cột                                                               |                                           |
| ----------------------------------------------------------------- | ----------------------------------------- |
| id uuid, jobId FK cascade                                         |                                           |
| category CleanupCategory, safetyLevel SafetyLevel                 |                                           |
| path text                                                         | đã chuẩn hoá, nằm trong root của category |
| ownerLinuxUsername?                                               |                                           |
| sizeBytes BigInt, fileCount int                                   |                                           |
| selected boolean                                                  |                                           |
| status CleanupItemStatus                                          |                                           |
| freedBytes BigInt?, errorMessage?                                 |                                           |
| createdAt / updatedAt                                             |                                           |
| Index: `(jobId)`.                                                 |
| Check constraint: `NOT (safetyLevel = 'DANGEROUS' AND selected)`. |

### 4.6 Alert & Audit

**Alert**

| Cột                                                                                                            |                                                                   |
| -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| id uuid, serverId FK cascade                                                                                   |                                                                   |
| type AlertType, severity AlertSeverity, status AlertStatus                                                     |                                                                   |
| resourceKey varchar(255)                                                                                       | `''` cho cả server, mount point cho disk, linuxUsername cho quota |
| message                                                                                                        |                                                                   |
| observedValue real, thresholdValue real                                                                        |                                                                   |
| firstTriggeredAt, lastTriggeredAt, resolvedAt?                                                                 |                                                                   |
| acknowledgedById?, acknowledgedAt?                                                                             |                                                                   |
| createdAt / updatedAt                                                                                          |                                                                   |
| Partial unique (raw SQL): `(serverId, type, resourceKey) WHERE status <> 'RESOLVED'` → không spam alert trùng. |
| Index: `(status, severity)`, `(serverId, createdAt DESC)`.                                                     |

**AuditLog** (append-only — app role bị `REVOKE UPDATE, DELETE`)

| Cột                                                                                                                          |                                                                                         |
| ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| id uuid                                                                                                                      |                                                                                         |
| actorType ActorType, actorId? FK User SetNull, actorUsername varchar                                                         | lưu username để vẫn đọc được khi user archived                                          |
| action AuditAction, status AuditStatus                                                                                       |                                                                                         |
| targetType varchar(32)?, targetId varchar(64)?                                                                               | `USER`, `SERVER`, `SERVER_ACCESS`, `CLEANUP_JOB`…                                       |
| serverId? FK SetNull                                                                                                         | lọc theo server                                                                         |
| ipAddress?, userAgent?                                                                                                       |                                                                                         |
| metadata jsonb                                                                                                               | đã qua `AuditMetadataSanitizer` (chặn key `password`, `token`, `secret`, `privateKey`…) |
| createdAt                                                                                                                    |                                                                                         |
| Index: `(createdAt DESC)`, `(actorId, createdAt)`, `(action, createdAt)`, `(targetType, targetId)`, `(serverId, createdAt)`. |

## 5. Dung lượng & retention

Ước tính 1 server, persist 60s:

| Bảng              | Dòng/ngày | Ghi chú           |
| ----------------- | --------- | ----------------- |
| ServerMetric      | 1 440     |                   |
| DiskMetric        | ~7 200    | 5 mount           |
| UserResourceUsage | ~28 800   | 20 user hoạt động |

`MetricRetentionJob` (hằng ngày): xoá dữ liệu cũ hơn `METRIC_RETENTION_DAYS` (30) theo batch. Biểu đồ 7 ngày dùng `date_trunc`/bucket trong SQL (`MetricsQueryService`), không trả raw rows.
Khi số server tăng: cân nhắc partition theo tháng hoặc TimescaleDB (cài trực tiếp) — không cần ở v1.

## 6. Seed

- Permissions: 12 mã trong yêu cầu + `ROLE_VIEW`, `ALERT_VIEW`, `ALERT_ACKNOWLEDGE`, `SERVER_ACCESS_VIEW` — danh mục duy nhất ở `@sms/shared-types/permissions.ts`.
- `SUPER_ADMIN` luôn được đồng bộ đủ mọi permission mỗi lần seed; role khác chỉ nhận bộ mặc định khi chưa có permission nào (seed lại không ghi đè chỉnh sửa của admin).
- Role → permission mặc định:

| Role        | Permission                                                                                                          |
| ----------- | ------------------------------------------------------------------------------------------------------------------- |
| SUPER_ADMIN | tất cả                                                                                                              |
| ADMIN       | tất cả trừ `SYSTEM_SETTING` (luật chống leo thang quyền chặn ADMIN tác động SUPER_ADMIN)                            |
| TECHNICIAN  | SERVER_VIEW, SERVER_MONITOR, SERVER_MANAGE, CLEANUP_VIEW, CLEANUP_EXECUTE, ALERT_VIEW, ALERT_ACKNOWLEDGE, USER_VIEW |
| LECTURER    | SERVER_VIEW, SERVER_MONITOR, USER_VIEW, SERVER_ACCESS_VIEW, ALERT_VIEW                                              |
| STUDENT     | SERVER_VIEW, SERVER_MONITOR (chỉ server được cấp)                                                                   |
| VIEWER      | SERVER_VIEW, ALERT_VIEW                                                                                             |

- Super admin đầu tiên: từ `SEED_ADMIN_USERNAME`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` (env, chỉ dùng lúc seed), `mustChangePassword=true`.
