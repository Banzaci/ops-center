import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { APP_GUARD } from '@nestjs/core';
import { AuthGuard } from './guards/auth.guard.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { UsersModule } from '../users/users.module.js';
import { RolesGuard } from './guards/roles.guard.js';

import type { EnvironmentVariables } from '../../config/env.validation.js';

@Module({
  imports: [
    UsersModule,

    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],

      // Use validated configuration instead of hardcoded secrets.
      useFactory: (
        config: ConfigService<EnvironmentVariables>,
      ) => ({
        secret: config.getOrThrow('JWT_SECRET', {
          infer: true,
        }),
        signOptions: {
          algorithm: 'HS256',
          expiresIn: 900,
        },
        verifyOptions: {
          algorithms: ['HS256'],
        },
      }),
    }),
  ],

  controllers: [AuthController],
  providers: [
    AuthService,
    AuthGuard,
    RolesGuard,
    {
      provide: APP_GUARD,
      useExisting: AuthGuard,
    },
    {
      provide: APP_GUARD,
      useExisting: RolesGuard,
    },
  ],
})
export class AuthModule {}