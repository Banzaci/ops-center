-- CreateEnum
CREATE TYPE "ServiceType" AS ENUM ('HTTP', 'DATABASE', 'SERVER', 'OTHER');

-- AlterTable
ALTER TABLE "services" ADD COLUMN     "expectedStatusCode" INTEGER NOT NULL DEFAULT 200,
ADD COLUMN     "healthCheckUrl" TEXT,
ADD COLUMN     "intervalSeconds" INTEGER NOT NULL DEFAULT 60,
ADD COLUMN     "monitoringEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "timeoutMs" INTEGER NOT NULL DEFAULT 5000,
ADD COLUMN     "type" "ServiceType" NOT NULL DEFAULT 'OTHER';
