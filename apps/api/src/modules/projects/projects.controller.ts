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
  createProjectSchema,
  type CreateProjectDto,
} from './dto/create-project.dto.js';
import {
  updateProjectSchema,
  type UpdateProjectDto,
} from './dto/update-project.dto.js';

@Roles('ADMIN', 'OWNER')
@Controller('projects')
export class ProjectsController {
  // Separate HTTP handling from business logic.
  constructor(private readonly projectsService: ProjectsService) {}

  // Expose the registered projects.
  @Get()
  findAll() {
    return this.projectsService.findAll();
  }

  // Reject malformed identifiers before accessing the database.
  @Get(':id')
  findById(@Param('id', ParseUUIDPipe) id: string) {
    return this.projectsService.findById(id);
  }

  // Validate incoming project registration data.
  @Post()
  create(@Body({ schema: createProjectSchema }) dto: CreateProjectDto) {
    return this.projectsService.create(dto);
  }

  // Allow validated modifications to an existing project.
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updateProjectSchema }) dto: UpdateProjectDto,
  ) {
    return this.projectsService.update(id, dto);
  }

  // Return an empty response after successful deletion.
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.projectsService.remove(id);
  }
}