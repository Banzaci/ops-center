import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import type { Prisma } from '../../infrastructure/database/generated/prisma/client.js';
import type { AiService } from './ai.service.js';

type AnalysisReport = Awaited<
  ReturnType<AiService['analyzeIncident']>
>;

@Injectable()
export class AiAnalysisRepository {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // Store one analysis report per incident.
  save(incidentId: string, report: AnalysisReport) {
    const data = JSON.parse(
      JSON.stringify(report),
    ) as Prisma.InputJsonObject;

    return this.prisma.incidentAnalysis.upsert({
      where: { incidentId },
      create: {
        incidentId,
        report: data,
      },
      update: {
        report: data,
      },
    });
  }
}