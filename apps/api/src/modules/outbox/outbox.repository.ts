import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';

@Injectable()
export class OutboxRepository {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // Retrieve unpublished events, oldest first.
  findUnpublished(limit = 50) {
    return this.prisma.outboxEvent.findMany({
      where: {
        publishedAt: null,
      },
      orderBy: {
        createdAt: 'asc',
      },
      take: limit,
    });
  }

  // Mark an event as successfully published.
  markPublished(id: string) {
    return this.prisma.outboxEvent.updateMany({
      where: {
        id,
        publishedAt: null,
      },
      data: {
        publishedAt: new Date(),
      },
    });
  }
}