import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { ProjectsRepository } from './projects.repository.js';
import type { CreateProjectDto } from './dto/create-project.dto.js';
import type { UpdateProjectDto } from './dto/update-project.dto.js';
import { ProjectHasServicesError } from './errors/project-has-services.error.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import { UserRole } from '../../infrastructure/database/generated/prisma/enums.js';

@Injectable()
export class ProjectsService {
  // Keep business logic independent of database implementation.
  constructor(private readonly projectsRepository: ProjectsRepository) {}

  // Return accessible projects.
  findAll(user: AuthenticatedUser) {
    return this.projectsRepository.findAll(user);
  }

  // Return an accessible project or reject the request.
  async findById(user: AuthenticatedUser, id: string) {
    const project = await this.projectsRepository.findById(user, id);

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    return project;
  }

  // Restrict project registration to permitted roles.
  create(user: AuthenticatedUser, dto: CreateProjectDto) {
    if (
      user.role !== UserRole.ADMIN &&
      user.role !== UserRole.OWNER
    ) {
      throw new ForbiddenException();
    }

    return this.projectsRepository.create(user, dto.name);
  }

  // Modify an accessible project.
  async update(
    user: AuthenticatedUser,
    id: string,
    dto: UpdateProjectDto,
  ) {
    const project = await this.projectsRepository.update(
      user,
      id,
      dto.name,
    );

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    return project;
  }

  // Translate domain conflicts into predictable API responses.
  async remove(user: AuthenticatedUser, id: string): Promise<void> {
    try {
      const project = await this.projectsRepository.remove(user, id);

      if (!project) {
        throw new NotFoundException('Project not found');
      }
    } catch (error) {
      if (error instanceof ProjectHasServicesError) {
        throw new ConflictException('Project has registered services');
      }

      throw error;
    }
  }
}