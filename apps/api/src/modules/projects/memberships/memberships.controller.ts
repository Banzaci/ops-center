import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';

import { MembershipsService } from './memberships.service.js';
import { Roles } from '../../auth/decorators/roles.decorator.js';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../../auth/decorators/current-user.decorator.js';
import { UserRole } from '../../../infrastructure/database/generated/prisma/enums.js';
import {
  addMemberSchema,
  type AddMemberDto,
} from './dto/add-member.dto.js';

@Roles(UserRole.ADMIN, UserRole.OWNER)
@Controller('projects/:projectId/members')
export class MembershipsController {
  // Delegate membership operations to the service.
  constructor(
    private readonly service: MembershipsService,
  ) {}

  // List members of an accessible project.
  @Get()
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe) projectId: string,
  ) {
    return this.service.findAll(user, projectId);
  }

  // Assign a worker to the project.
  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body({ schema: addMemberSchema }) dto: AddMemberDto,
  ) {
    return this.service.create(user, projectId, dto);
  }

  // Remove a worker from the project.
  @Delete(':userId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
  ) {
    return this.service.remove(user, projectId, userId);
  }
}