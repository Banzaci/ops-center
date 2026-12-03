import { Module } from '@nestjs/common';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { UsersRepository } from './users.repository.js';
import { PasswordService } from './security/password.service.js';
import { PrismaModule } from '../../infrastructure/database/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [UsersController],
  providers: [
    UsersService,
    UsersRepository,
    PasswordService,
  ],

  // Expose only the providers required by the future authentication module.
  exports: [UsersRepository, PasswordService],
})
export class UsersModule {}