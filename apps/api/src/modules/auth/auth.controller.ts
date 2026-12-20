import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Get,
  Req,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { Public } from './decorators/public.decorator.js';

import {
  type RegisterDto,
  registerSchema,
} from './dto/register.dto.js';

import {
  type LoginDto,
  loginSchema,
} from './dto/login.dto.js';
import { UserRole } from '../../infrastructure/database/generated/prisma/browser.js';
import { Roles } from './decorators/roles.decorator.js';

@Controller('auth')
export class AuthController {
  // Keep HTTP handling independent of authentication logic.
  constructor(private readonly authService: AuthService) {}

  // Validate registration data before creating an account.
  @Public()
  @Post('register')
  register(@Body({ schema: registerSchema }) dto: RegisterDto) {
    return this.authService.register(dto);
  }

  // Return HTTP 200 because login does not create a resource.
  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body({ schema: loginSchema }) dto: LoginDto) {
    return this.authService.login(dto);
  }

  // Return the authenticated user's current identity.
  @Roles('ADMIN', 'OWNER', 'WORKER')//TOD ASK vart sättes kollen att användaren måste vara inloggad?
  @Get('me')
  me(@Req() request: {
    user: { id: string; role: UserRole };
  }) {
    return request.user;
  }
}