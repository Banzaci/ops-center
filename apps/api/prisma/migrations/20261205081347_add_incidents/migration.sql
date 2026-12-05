-- CreateTable
CREATE TABLE "incidents" (
    "id" UUID NOT NULL,
    "serviceId" UUID NOT NULL,
    "initialStatus" "HealthCheckStatus" NOT NULL,
    "lastStatus" "HealthCheckStatus" NOT NULL,
    "failureCount" INTEGER NOT NULL DEFAULT 1,
    "openedAt" TIMESTAMPTZ(3) NOT NULL,
    "lastFailureAt" TIMESTAMPTZ(3) NOT NULL,
    "resolvedAt" TIMESTAMPTZ(3),

    CONSTRAINT "incidents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "incidents_serviceId_resolvedAt_idx" ON "incidents"("serviceId", "resolvedAt");

-- CreateIndex
CREATE INDEX "incidents_openedAt_idx" ON "incidents"("openedAt" DESC);

-- AddForeignKey
ALTER TABLE "incidents" ADD CONSTRAINT "incidents_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE CASCADE ON UPDATE CASCADE;


CREATE UNIQUE INDEX "incidents_one_open_per_service"
ON "incidents" ("serviceId")
WHERE "resolvedAt" IS NULL;