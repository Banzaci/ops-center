import { SetMetadata } from '@nestjs/common';
import type { UserRole } from '../../../infrastructure/database/generated/prisma/client.js';

export const ROLES_KEY = 'auth:roles';// TODO ASK how do this code work?

// Declare permitted roles without embedding authorization logic in controllers.
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);