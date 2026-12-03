import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';

import { ProjectsService } from './projects.service.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../auth/decorators/current-user.decorator.js';
import { UserRole } from '../../infrastructure/database/generated/prisma/enums.js';

import {
  createProjectSchema,
  type CreateProjectDto,
} from './dto/create-project.dto.js';

import {
  updateProjectSchema,
  type UpdateProjectDto,
} from './dto/update-project.dto.js';

@Roles(UserRole.ADMIN, UserRole.OWNER)
@Controller('projects')
export class ProjectsController {
  // Separate HTTP handling from business logic.
  constructor(private readonly projectsService: ProjectsService) {}

  // Return accessible projects.
  @Roles(UserRole.ADMIN, UserRole.OWNER, UserRole.WORKER)
  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.projectsService.findAll(user);
  }

  // Return an accessible project.
  @Roles(UserRole.ADMIN, UserRole.OWNER, UserRole.WORKER)
  @Get(':id')
  findById(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.projectsService.findById(user, id);
  }

  // Register a project for the authenticated user.
  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: createProjectSchema }) dto: CreateProjectDto,
  ) {
    return this.projectsService.create(user, dto);
  }

  // Modify an accessible project.
  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updateProjectSchema }) dto: UpdateProjectDto,
  ) {
    return this.projectsService.update(user, id, dto);
  }

  // Remove an accessible project.
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.projectsService.remove(user, id);
  }
}