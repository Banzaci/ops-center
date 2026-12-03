import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UsersRepository } from './users.repository.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';

describe('UsersRepository', () => {
  let repository: UsersRepository;

  const prismaMock = {
    user: {
      create: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  };

  // Replace database operations to test repository behavior independently.
  beforeEach(async () => {
    vi.resetAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        UsersRepository,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
      ],
    }).compile();

    repository = module.get(UsersRepository);
  });

  // Prevent public registration from assigning privileged roles.
  it('should create an owner account', async () => {
    await repository.createOwner('TEST@example.com', 'test-hash');

    expect(prismaMock.user.create).toHaveBeenCalledWith({
      data: {
        email: 'test@example.com',
        passwordHash: 'test-hash',
        role: 'OWNER',
      },
      select: {
        id: true,
        email: true,
        role: true,
        emailVerified: true,
        createdAt: true,
      },
    });
  });

  // Normalize email addresses to ensure consistent identity lookup.
  it('should normalize email during authentication lookup', async () => {
    await repository.findForAuthentication('TEST@example.com');

    expect(prismaMock.user.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { email: 'test@example.com' },
      }),
    );
  });
  // Verify that successful authentication updates the login timestamp.
  it('should update the last login timestamp', async () => {
    await repository.updateLastLogin('user-id');

    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: 'user-id' },
      data: {
        lastLoginAt: expect.any(Date),
      },
    });
  });
});