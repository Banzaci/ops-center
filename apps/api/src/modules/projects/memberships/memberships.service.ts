import { Injectable, NotFoundException } from '@nestjs/common';
import type { AuthenticatedUser } from '../../auth/decorators/current-user.decorator.js';
import type { AddMemberDto } from './dto/add-member.dto.js';
import { MembershipsRepository } from './dto/memberships.repository.js';

@Injectable()
export class MembershipsService {
  // Separate business logic from database operations.
  constructor(
    private readonly repository: MembershipsRepository,
  ) {}

  // Return members of an accessible project.
  async findAll(user: AuthenticatedUser, projectId: string) {
    const members = await this.repository.findAll(
      user,
      projectId,
    );

    if (members === null) {
      throw new NotFoundException('Project not found');
    }

    return members;
  }

  // Assign an eligible worker to a project.
  async create(
    user: AuthenticatedUser,
    projectId: string,
    dto: AddMemberDto,
  ): Promise<void> {
    const result = await this.repository.create(
      user,
      projectId,
      dto.userId,
    );

    if (result === 'project-not-found') {
      throw new NotFoundException('Project not found');
    }

    if (result === 'worker-not-found') {
      throw new NotFoundException('Worker not found');
    }
  }

  // Remove an existing membership.
  async remove(
    user: AuthenticatedUser,
    projectId: string,
    userId: string,
  ): Promise<void> {
    const result = await this.repository.remove(
      user,
      projectId,
      userId,
    );

    if (!result) {
      throw new NotFoundException('Project not found');
    }
  }
}