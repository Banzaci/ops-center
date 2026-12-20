import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersRepository } from '../users/users.repository.js';
import { PasswordService } from '../users/security/password.service.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { LoginDto } from './dto/login.dto.js';

@Injectable()
export class AuthService {
  // Inject dedicated providers to separate authentication responsibilities.
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordService: PasswordService,
    private readonly jwtService: JwtService,
  ) {}

  // Protect credentials and enforce server-controlled account creation.
  async register(dto: RegisterDto) {
    const passwordHash = await this.passwordService.hash(
      dto.password,
    );

    const user = await this.usersRepository.createOwner(
      dto.email,
      passwordHash,
    );

    if (!user) {
      throw new ConflictException('Email already registered');
    }

    return user;
  }

  // Issue tokens only to eligible users with valid credentials.
  async login(dto: LoginDto) {
    const user = await this.usersRepository.findForAuthentication(
      dto.email,
    );
    console.log(dto)
    console.log(user)
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const validPassword = await this.passwordService.verify(
      dto.password,
      user.passwordHash,
    );

    console.log(validPassword)
    console.log('----------------------')

    if (
      !validPassword ||
      !user.isActive ||
      user.deleted
      // !user.emailVerified
    ) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
    });

    await this.usersRepository.updateLastLogin(user.id);

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: 900,
    };
  }
}