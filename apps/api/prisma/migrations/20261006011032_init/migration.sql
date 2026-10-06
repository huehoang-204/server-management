-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'DISABLED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ServerStatus" AS ENUM ('UNKNOWN', 'ONLINE', 'DEGRADED', 'OFFLINE', 'MAINTENANCE', 'DECOMMISSIONED');

-- CreateEnum
CREATE TYPE "ConnectionType" AS ENUM ('SSH', 'LOCAL', 'AGENT');

-- CreateEnum
CREATE TYPE "CredentialType" AS ENUM ('PRIVATE_KEY');

-- CreateEnum
CREATE TYPE "AccessType" AS ENUM ('SSH');

-- CreateEnum
CREATE TYPE "AccessStatus" AS ENUM ('PENDING', 'ACTIVE', 'FAILED', 'REVOKED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('ACTIVE', 'CLOSED');

-- CreateEnum
CREATE TYPE "UserActivityState" AS ENUM ('ONLINE_IDLE', 'ONLINE_ACTIVE', 'BACKGROUND_ONLY');

-- CreateEnum
CREATE TYPE "CleanupJobStatus" AS ENUM ('SCANNING', 'SCANNED', 'AWAITING_CONFIRMATION', 'CONFIRMED', 'RUNNING', 'COMPLETED', 'PARTIAL', 'FAILED', 'CANCELLED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "CleanupCategory" AS ENUM ('TEMP_FILES', 'APT_CACHE', 'JOURNAL_LOGS', 'OLD_LOGS', 'DOCKER_IMAGES', 'DOCKER_CONTAINERS', 'DOCKER_VOLUMES', 'USER_CACHE', 'TRASH', 'LARGE_FILES', 'OLD_FILES');

-- CreateEnum
CREATE TYPE "SafetyLevel" AS ENUM ('SAFE', 'REVIEW', 'DANGEROUS');

-- CreateEnum
CREATE TYPE "CleanupItemStatus" AS ENUM ('PENDING', 'SKIPPED', 'DELETED', 'FAILED');

-- CreateEnum
CREATE TYPE "AlertType" AS ENUM ('CPU_HIGH', 'MEMORY_HIGH', 'DISK_HIGH', 'LOAD_HIGH', 'SERVER_OFFLINE', 'USER_QUOTA_EXCEEDED');

-- CreateEnum
CREATE TYPE "AlertSeverity" AS ENUM ('INFO', 'WARNING', 'CRITICAL');

-- CreateEnum
CREATE TYPE "AlertStatus" AS ENUM ('OPEN', 'ACKNOWLEDGED', 'RESOLVED');

-- CreateEnum
CREATE TYPE "ActorType" AS ENUM ('USER', 'SYSTEM');

-- CreateEnum
CREATE TYPE "AuditAction" AS ENUM ('LOGIN', 'LOGIN_FAILED', 'LOGOUT', 'PASSWORD_RESET_REQUESTED', 'PASSWORD_CHANGED', 'CREATE_USER', 'UPDATE_USER', 'DISABLE_USER', 'ENABLE_USER', 'ARCHIVE_USER', 'CHANGE_ROLE', 'CHANGE_PERMISSION', 'CREATE_SERVER', 'UPDATE_SERVER', 'UPDATE_SERVER_CREDENTIAL', 'DECOMMISSION_SERVER', 'GRANT_SERVER_ACCESS', 'UPDATE_SERVER_ACCESS', 'REVOKE_SERVER_ACCESS', 'EXPIRE_SERVER_ACCESS', 'CLEANUP_SCAN', 'CLEANUP_CONFIRM', 'RUN_CLEANUP', 'DELETE_CACHE', 'ACKNOWLEDGE_ALERT', 'ACCESS_DENIED');

-- CreateEnum
CREATE TYPE "AuditStatus" AS ENUM ('SUCCESS', 'FAILURE', 'DENIED');

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "username" VARCHAR(64) NOT NULL,
    "fullName" VARCHAR(128) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "roleId" UUID NOT NULL,
    "mustChangePassword" BOOLEAN NOT NULL DEFAULT false,
    "lastLoginAt" TIMESTAMPTZ(3),
    "archivedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Role" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "description" TEXT,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Role_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Permission" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "group" VARCHAR(32) NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Permission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RolePermission" (
    "roleId" UUID NOT NULL,
    "permissionId" UUID NOT NULL,
    "grantedById" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RolePermission_pkey" PRIMARY KEY ("roleId","permissionId")
);

-- CreateTable
CREATE TABLE "RefreshToken" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "tokenHash" VARCHAR(128) NOT NULL,
    "familyId" UUID NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "revokedAt" TIMESTAMPTZ(3),
    "replacedById" UUID,
    "ipAddress" VARCHAR(64),
    "userAgent" VARCHAR(512),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RefreshToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PasswordResetToken" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "tokenHash" VARCHAR(128) NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "usedAt" TIMESTAMPTZ(3),
    "createdById" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PasswordResetToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Server" (
    "id" UUID NOT NULL,
    "name" VARCHAR(64) NOT NULL,
    "hostname" VARCHAR(255) NOT NULL,
    "ipAddress" VARCHAR(64),
    "sshPort" INTEGER NOT NULL DEFAULT 22,
    "connectionType" "ConnectionType" NOT NULL DEFAULT 'SSH',
    "sshUsername" VARCHAR(32),
    "hostKeyFingerprint" VARCHAR(128),
    "status" "ServerStatus" NOT NULL DEFAULT 'UNKNOWN',
    "osName" VARCHAR(64),
    "osVersion" VARCHAR(64),
    "kernelVersion" VARCHAR(128),
    "cpuCores" INTEGER,
    "totalMemoryBytes" BIGINT,
    "bootedAt" TIMESTAMPTZ(3),
    "lastSeenAt" TIMESTAMPTZ(3),
    "consecutiveFailures" INTEGER NOT NULL DEFAULT 0,
    "monitoringEnabled" BOOLEAN NOT NULL DEFAULT true,
    "description" TEXT,
    "location" VARCHAR(128),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Server_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServerCredential" (
    "serverId" UUID NOT NULL,
    "type" "CredentialType" NOT NULL,
    "encryptedSecret" BYTEA NOT NULL,
    "iv" BYTEA NOT NULL,
    "authTag" BYTEA NOT NULL,
    "keyVersion" INTEGER NOT NULL DEFAULT 1,
    "publicKeyFingerprint" VARCHAR(128),
    "rotatedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ServerCredential_pkey" PRIMARY KEY ("serverId")
);

-- CreateTable
CREATE TABLE "ServerAccess" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "serverId" UUID NOT NULL,
    "linuxUsername" VARCHAR(32) NOT NULL,
    "accessType" "AccessType" NOT NULL DEFAULT 'SSH',
    "status" "AccessStatus" NOT NULL DEFAULT 'PENDING',
    "homeDirectory" VARCHAR(255) NOT NULL,
    "sshPublicKey" TEXT,
    "storageQuotaBytes" BIGINT,
    "cpuLimitPercent" INTEGER,
    "memoryLimitBytes" BIGINT,
    "expiresAt" TIMESTAMPTZ(3),
    "grantedById" UUID,
    "grantedAt" TIMESTAMPTZ(3),
    "revokedById" UUID,
    "revokedAt" TIMESTAMPTZ(3),
    "revokeReason" VARCHAR(255),
    "lastSyncedAt" TIMESTAMPTZ(3),
    "syncError" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ServerAccess_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServerMetric" (
    "id" BIGSERIAL NOT NULL,
    "serverId" UUID NOT NULL,
    "collectedAt" TIMESTAMPTZ(3) NOT NULL,
    "cpuUsagePercent" REAL NOT NULL,
    "load1" REAL NOT NULL,
    "load5" REAL NOT NULL,
    "load15" REAL NOT NULL,
    "memoryTotalBytes" BIGINT NOT NULL,
    "memoryUsedBytes" BIGINT NOT NULL,
    "memoryAvailableBytes" BIGINT NOT NULL,
    "swapTotalBytes" BIGINT NOT NULL,
    "swapUsedBytes" BIGINT NOT NULL,
    "networkRxBytesPerSec" BIGINT NOT NULL,
    "networkTxBytesPerSec" BIGINT NOT NULL,
    "uptimeSeconds" INTEGER NOT NULL,
    "processCount" INTEGER NOT NULL,
    "onlineUserCount" INTEGER NOT NULL,
    "activeUserCount" INTEGER NOT NULL,

    CONSTRAINT "ServerMetric_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiskMetric" (
    "id" BIGSERIAL NOT NULL,
    "serverMetricId" BIGINT NOT NULL,
    "mountPoint" VARCHAR(255) NOT NULL,
    "filesystem" VARCHAR(255) NOT NULL,
    "totalBytes" BIGINT NOT NULL,
    "usedBytes" BIGINT NOT NULL,
    "availableBytes" BIGINT NOT NULL,
    "usagePercent" REAL NOT NULL,

    CONSTRAINT "DiskMetric_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserResourceUsage" (
    "id" BIGSERIAL NOT NULL,
    "serverId" UUID NOT NULL,
    "serverAccessId" UUID,
    "linuxUsername" VARCHAR(32) NOT NULL,
    "collectedAt" TIMESTAMPTZ(3) NOT NULL,
    "cpuPercent" REAL NOT NULL,
    "memoryRssBytes" BIGINT NOT NULL,
    "processCount" INTEGER NOT NULL,
    "activityState" "UserActivityState" NOT NULL,

    CONSTRAINT "UserResourceUsage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserStorageUsage" (
    "id" BIGSERIAL NOT NULL,
    "serverId" UUID NOT NULL,
    "serverAccessId" UUID,
    "linuxUsername" VARCHAR(32) NOT NULL,
    "path" VARCHAR(255) NOT NULL,
    "usedBytes" BIGINT NOT NULL,
    "measuredAt" TIMESTAMPTZ(3) NOT NULL,
    "durationMs" INTEGER NOT NULL,

    CONSTRAINT "UserStorageUsage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserSession" (
    "id" UUID NOT NULL,
    "serverId" UUID NOT NULL,
    "serverAccessId" UUID,
    "linuxUsername" VARCHAR(32) NOT NULL,
    "tty" VARCHAR(64) NOT NULL,
    "remoteHost" VARCHAR(255),
    "loginAt" TIMESTAMPTZ(3) NOT NULL,
    "lastSeenAt" TIMESTAMPTZ(3) NOT NULL,
    "logoutAt" TIMESTAMPTZ(3),
    "status" "SessionStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "UserSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CleanupJob" (
    "id" UUID NOT NULL,
    "serverId" UUID NOT NULL,
    "status" "CleanupJobStatus" NOT NULL DEFAULT 'SCANNING',
    "requestedById" UUID NOT NULL,
    "confirmedById" UUID,
    "scannedAt" TIMESTAMPTZ(3),
    "scanExpiresAt" TIMESTAMPTZ(3),
    "confirmedAt" TIMESTAMPTZ(3),
    "startedAt" TIMESTAMPTZ(3),
    "finishedAt" TIMESTAMPTZ(3),
    "totalReclaimableBytes" BIGINT NOT NULL DEFAULT 0,
    "freedBytes" BIGINT NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "CleanupJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CleanupItem" (
    "id" UUID NOT NULL,
    "jobId" UUID NOT NULL,
    "category" "CleanupCategory" NOT NULL,
    "safetyLevel" "SafetyLevel" NOT NULL,
    "path" TEXT NOT NULL,
    "ownerLinuxUsername" VARCHAR(32),
    "sizeBytes" BIGINT NOT NULL,
    "fileCount" INTEGER NOT NULL,
    "selected" BOOLEAN NOT NULL DEFAULT false,
    "status" "CleanupItemStatus" NOT NULL DEFAULT 'PENDING',
    "freedBytes" BIGINT,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "CleanupItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Alert" (
    "id" UUID NOT NULL,
    "serverId" UUID NOT NULL,
    "type" "AlertType" NOT NULL,
    "severity" "AlertSeverity" NOT NULL,
    "status" "AlertStatus" NOT NULL DEFAULT 'OPEN',
    "resourceKey" VARCHAR(255) NOT NULL DEFAULT '',
    "message" TEXT NOT NULL,
    "observedValue" REAL NOT NULL,
    "thresholdValue" REAL NOT NULL,
    "firstTriggeredAt" TIMESTAMPTZ(3) NOT NULL,
    "lastTriggeredAt" TIMESTAMPTZ(3) NOT NULL,
    "resolvedAt" TIMESTAMPTZ(3),
    "acknowledgedById" UUID,
    "acknowledgedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Alert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" UUID NOT NULL,
    "actorType" "ActorType" NOT NULL,
    "actorId" UUID,
    "actorUsername" VARCHAR(64),
    "action" "AuditAction" NOT NULL,
    "status" "AuditStatus" NOT NULL,
    "targetType" VARCHAR(32),
    "targetId" VARCHAR(64),
    "serverId" UUID,
    "ipAddress" VARCHAR(64),
    "userAgent" VARCHAR(512),
    "metadata" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_status_idx" ON "User"("status");

-- CreateIndex
CREATE INDEX "User_roleId_idx" ON "User"("roleId");

-- CreateIndex
CREATE UNIQUE INDEX "Role_code_key" ON "Role"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Permission_code_key" ON "Permission"("code");

-- CreateIndex
CREATE INDEX "RolePermission_permissionId_idx" ON "RolePermission"("permissionId");

-- CreateIndex
CREATE UNIQUE INDEX "RefreshToken_tokenHash_key" ON "RefreshToken"("tokenHash");

-- CreateIndex
CREATE INDEX "RefreshToken_userId_idx" ON "RefreshToken"("userId");

-- CreateIndex
CREATE INDEX "RefreshToken_familyId_idx" ON "RefreshToken"("familyId");

-- CreateIndex
CREATE INDEX "RefreshToken_expiresAt_idx" ON "RefreshToken"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "PasswordResetToken_tokenHash_key" ON "PasswordResetToken"("tokenHash");

-- CreateIndex
CREATE INDEX "PasswordResetToken_userId_idx" ON "PasswordResetToken"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Server_name_key" ON "Server"("name");

-- CreateIndex
CREATE INDEX "Server_status_idx" ON "Server"("status");

-- CreateIndex
CREATE INDEX "ServerAccess_serverId_status_idx" ON "ServerAccess"("serverId", "status");

-- CreateIndex
CREATE INDEX "ServerAccess_status_expiresAt_idx" ON "ServerAccess"("status", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "ServerAccess_userId_serverId_key" ON "ServerAccess"("userId", "serverId");

-- CreateIndex
CREATE UNIQUE INDEX "ServerAccess_serverId_linuxUsername_key" ON "ServerAccess"("serverId", "linuxUsername");

-- CreateIndex
CREATE INDEX "ServerMetric_serverId_collectedAt_idx" ON "ServerMetric"("serverId", "collectedAt" DESC);

-- CreateIndex
CREATE INDEX "DiskMetric_serverMetricId_idx" ON "DiskMetric"("serverMetricId");

-- CreateIndex
CREATE INDEX "UserResourceUsage_serverId_collectedAt_idx" ON "UserResourceUsage"("serverId", "collectedAt");

-- CreateIndex
CREATE INDEX "UserResourceUsage_serverId_linuxUsername_collectedAt_idx" ON "UserResourceUsage"("serverId", "linuxUsername", "collectedAt");

-- CreateIndex
CREATE INDEX "UserStorageUsage_serverId_linuxUsername_measuredAt_idx" ON "UserStorageUsage"("serverId", "linuxUsername", "measuredAt" DESC);

-- CreateIndex
CREATE INDEX "UserSession_serverId_status_idx" ON "UserSession"("serverId", "status");

-- CreateIndex
CREATE INDEX "UserSession_serverAccessId_loginAt_idx" ON "UserSession"("serverAccessId", "loginAt");

-- CreateIndex
CREATE UNIQUE INDEX "UserSession_serverId_linuxUsername_tty_loginAt_key" ON "UserSession"("serverId", "linuxUsername", "tty", "loginAt");

-- CreateIndex
CREATE INDEX "CleanupJob_serverId_createdAt_idx" ON "CleanupJob"("serverId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "CleanupJob_status_idx" ON "CleanupJob"("status");

-- CreateIndex
CREATE INDEX "CleanupItem_jobId_idx" ON "CleanupItem"("jobId");

-- CreateIndex
CREATE INDEX "Alert_status_severity_idx" ON "Alert"("status", "severity");

-- CreateIndex
CREATE INDEX "Alert_serverId_createdAt_idx" ON "Alert"("serverId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "AuditLog_actorId_createdAt_idx" ON "AuditLog"("actorId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_action_createdAt_idx" ON "AuditLog"("action", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_targetType_targetId_idx" ON "AuditLog"("targetType", "targetId");

-- CreateIndex
CREATE INDEX "AuditLog_serverId_createdAt_idx" ON "AuditLog"("serverId", "createdAt");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "Permission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_grantedById_fkey" FOREIGN KEY ("grantedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RefreshToken" ADD CONSTRAINT "RefreshToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PasswordResetToken" ADD CONSTRAINT "PasswordResetToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PasswordResetToken" ADD CONSTRAINT "PasswordResetToken_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServerCredential" ADD CONSTRAINT "ServerCredential_serverId_fkey" FOREIGN KEY ("serverId") REFERENCES "Server"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServerAccess" ADD CONSTRAINT "ServerAccess_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServerAccess" ADD CONSTRAINT "ServerAccess_serverId_fkey" FOREIGN KEY ("serverId") REFERENCES "Server"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServerAccess" ADD CONSTRAINT "ServerAccess_grantedById_fkey" FOREIGN KEY ("grantedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServerAccess" ADD CONSTRAINT "ServerAccess_revokedById_fkey" FOREIGN KEY ("revokedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServerMetric" ADD CONSTRAINT "ServerMetric_serverId_fkey" FOREIGN KEY ("serverId") REFERENCES "Server"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiskMetric" ADD CONSTRAINT "DiskMetric_serverMetricId_fkey" FOREIGN KEY ("serverMetricId") REFERENCES "ServerMetric"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserResourceUsage" ADD CONSTRAINT "UserResourceUsage_serverId_fkey" FOREIGN KEY ("serverId") REFERENCES "Server"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserResourceUsage" ADD CONSTRAINT "UserResourceUsage_serverAccessId_fkey" FOREIGN KEY ("serverAccessId") REFERENCES "ServerAccess"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserStorageUsage" ADD CONSTRAINT "UserStorageUsage_serverId_fkey" FOREIGN KEY ("serverId") REFERENCES "Server"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserStorageUsage" ADD CONSTRAINT "UserStorageUsage_serverAccessId_fkey" FOREIGN KEY ("serverAccessId") REFERENCES "ServerAccess"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserSession" ADD CONSTRAINT "UserSession_serverId_fkey" FOREIGN KEY ("serverId") REFERENCES "Server"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserSession" ADD CONSTRAINT "UserSession_serverAccessId_fkey" FOREIGN KEY ("serverAccessId") REFERENCES "ServerAccess"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CleanupJob" ADD CONSTRAINT "CleanupJob_serverId_fkey" FOREIGN KEY ("serverId") REFERENCES "Server"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CleanupJob" ADD CONSTRAINT "CleanupJob_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CleanupJob" ADD CONSTRAINT "CleanupJob_confirmedById_fkey" FOREIGN KEY ("confirmedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CleanupItem" ADD CONSTRAINT "CleanupItem_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "CleanupJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alert" ADD CONSTRAINT "Alert_serverId_fkey" FOREIGN KEY ("serverId") REFERENCES "Server"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alert" ADD CONSTRAINT "Alert_acknowledgedById_fkey" FOREIGN KEY ("acknowledgedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_serverId_fkey" FOREIGN KEY ("serverId") REFERENCES "Server"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- =============================================================================
-- Ràng buộc Prisma schema không biểu diễn được (xem docs/database/database-design.md)
-- =============================================================================

-- Mỗi server chỉ có tối đa 1 cleanup job đang chạy.
CREATE UNIQUE INDEX "CleanupJob_serverId_running_key"
  ON "CleanupJob"("serverId") WHERE "status" = 'RUNNING';

-- Item DANGEROUS (dữ liệu user) không bao giờ được chọn để xoá.
ALTER TABLE "CleanupItem"
  ADD CONSTRAINT "CleanupItem_dangerous_not_selected_check"
  CHECK (NOT ("safetyLevel" = 'DANGEROUS' AND "selected"));

-- Không mở trùng alert cho cùng (server, loại, tài nguyên) khi alert cũ chưa resolve.
CREATE UNIQUE INDEX "Alert_serverId_type_resourceKey_unresolved_key"
  ON "Alert"("serverId", "type", "resourceKey") WHERE "status" <> 'RESOLVED';
