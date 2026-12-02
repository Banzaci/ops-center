import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ProjectsRepository } from './projects.repository.js';
import type { CreateProjectDto } from './dto/create-project.dto.js';
import type { UpdateProjectDto } from './dto/update-project.dto.js';
import { ProjectHasServicesError } from './errors/project-has-services.error.js';

@Injectable()
export class ProjectsService {
  // Keep business logic independent of database implementation.
  constructor(private readonly projectsRepository: ProjectsRepository) {}

  // Delegate project listing to the data access layer.
  findAll() {
    return this.projectsRepository.findAll();
  }

  // Return a meaningful application error when a project is missing.
  async findById(id: string) {
    const project = await this.projectsRepository.findById(id);

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    return project;
  }

  // Provide an entry point for project registration rules.
  create(dto: CreateProjectDto) {
    return this.projectsRepository.create(dto.name);
  }

  // Translate missing records into application-level errors.
  async update(id: string, dto: UpdateProjectDto) {
    const project = await this.projectsRepository.update(id, dto.name);

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    return project;
  }

  // Translate domain conflicts into predictable API responses.
  async remove(id: string): Promise<void> {
    try {
      const project = await this.projectsRepository.remove(id);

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