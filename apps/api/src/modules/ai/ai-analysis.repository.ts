import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import type { Prisma } from '../../infrastructure/database/generated/prisma/client.js';
import { RecoveryActionType } from '../../infrastructure/database/generated/prisma/enums.js';
import type { AiService } from './ai.service.js';

type AnalysisReport = Awaited<
  ReturnType<AiService['analyzeIncident']>
>;

@Injectable()
export class AiAnalysisRepository {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // Persist the report and recovery proposal atomically.
  save(incidentId: string, report: AnalysisReport) {
    const data = JSON.parse(
      JSON.stringify(report),
    ) as Prisma.InputJsonObject;

    return this.prisma.$transaction(async (tx) => {
      const saved = await tx.incidentAnalysis.upsert({
        where: { incidentId },
        create: {
          incidentId,
          report: data,
        },
        update: {
          report: data,
        },
      });

      const incident = await tx.incident.findUniqueOrThrow({
        where: { id: incidentId },
        select: { resolvedAt: true },
      });

      // Only propose recovery for unresolved incidents.
      if (!incident.resolvedAt) {
        await tx.recoveryAction.createMany({
          data: {
            incidentId,
            type: RecoveryActionType.RECHECK_SERVICE,
            reason: 'Verify the current health of the service.',
          },
          skipDuplicates: true,
        });
      }

      return saved;
    });
  }
}