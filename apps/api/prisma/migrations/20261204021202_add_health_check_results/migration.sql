-- CreateEnum
CREATE TYPE "HealthCheckStatus" AS ENUM ('SUCCESS', 'HTTP_STATUS_MISMATCH', 'TIMEOUT', 'NETWORK_ERROR', 'SECURITY_BLOCKED', 'INTERNAL_ERROR');

-- CreateTable
CREATE TABLE "health_check_results" (
    "id" UUID NOT NULL,
    "serviceId" UUID NOT NULL,
    "status" "HealthCheckStatus" NOT NULL,
    "statusCode" INTEGER,
    "expectedStatusCode" INTEGER NOT NULL,
    "durationMs" INTEGER NOT NULL,
    "checkedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "health_check_results_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "health_check_results_serviceId_checkedAt_idx" ON "health_check_results"("serviceId", "checkedAt" DESC);

-- CreateIndex
CREATE INDEX "health_check_results_checkedAt_idx" ON "health_check_results"("checkedAt");

-- AddForeignKey
ALTER TABLE "health_check_results" ADD CONSTRAINT "health_check_results_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE CASCADE ON UPDATE CASCADE;
