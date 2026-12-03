import { describe, expect, it } from 'vitest';
import { UserRole } from '../../../infrastructure/database/generated/prisma/enums.js';

import {
  projectReadScope,
  projectWriteScope,
} from './project-access.policy.js';

const id = 'user-1';

describe('Project Access Policy', () => {
  describe('Read access', () => {
    it('allows ADMIN to read all projects', () => {
      expect(
        projectReadScope({ id, role: UserRole.ADMIN }),
      ).toEqual({});
    });

    it('allows OWNER to read owned projects', () => {
      expect(
        projectReadScope({ id, role: UserRole.OWNER }),
      ).toEqual({ ownerId: id });
    });

    it('allows WORKER to read assigned projects', () => {
      expect(
        projectReadScope({ id, role: UserRole.WORKER }),
      ).toEqual({
        memberships: {
          some: { userId: id },
        },
      });
    });
  });

  describe('Write access', () => {
    it('allows ADMIN to modify all projects', () => {
      expect(
        projectWriteScope({ id, role: UserRole.ADMIN }),
      ).toEqual({});
    });

    it('allows OWNER to modify owned projects', () => {
      expect(
        projectWriteScope({ id, role: UserRole.OWNER }),
      ).toEqual({ ownerId: id });
    });

    it('denies WORKER write access', () => {
      expect(
        projectWriteScope({ id, role: UserRole.WORKER }),
      ).toEqual({ OR: [] });
    });
  });
});