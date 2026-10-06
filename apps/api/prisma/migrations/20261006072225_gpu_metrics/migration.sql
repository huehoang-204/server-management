-- AlterTable
ALTER TABLE "UserResourceUsage" ADD COLUMN     "gpuMemoryBytes" BIGINT NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "GpuMetric" (
    "id" BIGSERIAL NOT NULL,
    "serverMetricId" BIGINT NOT NULL,
    "gpuIndex" INTEGER NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "utilizationPercent" REAL NOT NULL,
    "memoryUsedBytes" BIGINT NOT NULL,
    "memoryTotalBytes" BIGINT NOT NULL,
    "temperatureCelsius" REAL,
    "powerWatts" REAL,

    CONSTRAINT "GpuMetric_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GpuMetric_serverMetricId_idx" ON "GpuMetric"("serverMetricId");

-- AddForeignKey
ALTER TABLE "GpuMetric" ADD CONSTRAINT "GpuMetric_serverMetricId_fkey" FOREIGN KEY ("serverMetricId") REFERENCES "ServerMetric"("id") ON DELETE CASCADE ON UPDATE CASCADE;
