-- CreateEnum
CREATE TYPE "RecoveryActionType" AS ENUM ('RECHECK_SERVICE');

-- CreateEnum
CREATE TYPE "RecoveryActionStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'EXECUTING', 'SUCCEEDED', 'FAILED');

-- CreateTable
CREATE TABLE "recovery_actions" (
    "incidentId" UUID NOT NULL,
    "type" "RecoveryActionType" NOT NULL,
    "status" "RecoveryActionStatus" NOT NULL DEFAULT 'PENDING',
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedAt" TIMESTAMP(3),
    "decidedById" UUID,
    "finishedAt" TIMESTAMP(3),
    "failureReason" TEXT,

    CONSTRAINT "recovery_actions_pkey" PRIMARY KEY ("incidentId")
);

-- AddForeignKey
ALTER TABLE "recovery_actions" ADD CONSTRAINT "recovery_actions_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "incidents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
