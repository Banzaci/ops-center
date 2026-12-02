import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaService } from './prisma.service.js';

@Module({
  // Declare the configuration dependency explicitly.
  imports: [ConfigModule],

  // Register a shared database provider.
  providers: [PrismaService],

  // Allow feature modules to access the database provider.
  exports: [PrismaService],
})
export class PrismaModule {}