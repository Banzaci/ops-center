import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

// Support optional features without relying on argument order.
const { values, positionals } = parseArgs({
  options: {
    repository: {
      type: 'boolean',
      default: false,
    },
  },
  allowPositionals: true,
});

const [name, singular] = positionals;

const namePattern = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

// Reject invalid names to preserve consistent file naming.
if (!namePattern.test(name ?? '') ||
    (singular !== undefined && !namePattern.test(singular))) {
  throw new Error('Usage: generate:feature <name> [singular]');
}

const featurePath = `modules/${name}`;
const directory = `src/${featurePath}`;

// Protect existing modules from accidental modifications.
if (existsSync(directory)) {
  throw new Error(`Feature "${name}" already exists.`);
}

// Convert file names into valid TypeScript class names.
function pascalCase(value) {
  return value
    .split('-')
    .map(part => part[0].toUpperCase() + part.slice(1))
    .join('');
}

// Reuse NestJS to register modules and providers automatically.
function generate(type) {
  execFileSync('nest', ['generate', type, featurePath], {
    stdio: 'inherit',
  });
}

// Write templates only inside the newly generated feature.
function write(file, content) {
  writeFileSync(`${directory}/${file}`, content.trim() + '\n');
}

generate('module');
generate('controller');
generate('service');

// Allow modules without CRUD endpoints.
if (singular) {
  const feature = pascalCase(name);
  const entity = pascalCase(singular);
  const dto = `Create${entity}Dto`;
  const schema = `create${entity}Schema`;

  mkdirSync(`${directory}/dto`);

  write(`dto/create-${singular}.dto.ts`, `
import { z } from 'zod';

// Reject invalid input before it reaches the business layer.
export const ${schema} = z.strictObject({
  name: z.string().trim().min(1).max(150),
});

export type ${dto} = z.infer<typeof ${schema}>;
`);

  write(`${name}.controller.ts`, `
import { Body, Controller, Get, Post } from '@nestjs/common';
import { ${feature}Service } from './${name}.service.js';
import {
  type ${dto},
  ${schema},
} from './dto/create-${singular}.dto.js';

@Controller('${name}')
export class ${feature}Controller {
  // Separate HTTP handling from business logic.
  constructor(private readonly service: ${feature}Service) {}

  // Delegate resource retrieval to the service.
  @Get()
  findAll() {
    return this.service.findAll();
  }

  // Validate incoming data before creating a resource.
  @Post()
  create(@Body({ schema: ${schema} }) dto: ${dto}) {
    return this.service.create(dto);
  }
}
`);

  write(`${name}.service.ts`, `
import { Injectable, NotImplementedException } from '@nestjs/common';
import type { ${dto} } from './dto/create-${singular}.dto.js';

@Injectable()
export class ${feature}Service {
  // Prevent unfinished operations from returning misleading results.
  findAll(): unknown {
    throw new NotImplementedException();
  }

  // Prevent creation until persistence has been implemented.
  create(_dto: ${dto}): unknown {
    throw new NotImplementedException();
  }
}
`);

  write(`${name}.controller.spec.ts`, `
import { describe, expect, it, vi } from 'vitest';
import { ${feature}Controller } from './${name}.controller.js';
import { ${feature}Service } from './${name}.service.js';

describe('${feature}Controller', () => {
  // Verify delegation without executing real business logic.
  it('should list resources', () => {
    const service = new ${feature}Service();
    const mock = vi.spyOn(service, 'findAll').mockReturnValue([]);
    const controller = new ${feature}Controller(service);

    expect(controller.findAll()).toEqual([]);
    expect(mock).toHaveBeenCalledOnce();
  });

  // Verify that creation forwards the incoming data.
  it('should create a resource', () => {
    const service = new ${feature}Service();
    const dto = { name: 'Test' };
    const mock = vi.spyOn(service, 'create').mockReturnValue(dto);
    const controller = new ${feature}Controller(service);

    expect(controller.create(dto)).toEqual(dto);
    expect(mock).toHaveBeenCalledWith(dto);
  });
});
`);
}
// Generate database infrastructure only when explicitly requested.
if (values.repository) {
  const feature = pascalCase(name);

  write(`${name}.repository.ts`, `
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';

@Injectable()
export class ${feature}Repository {
  // Reuse the shared database client to avoid additional connection pools.
  constructor(private readonly prisma: PrismaService) {}
}
`);

  write(`${name}.module.ts`, `
import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/database/prisma.module.js';
import { ${feature}Controller } from './${name}.controller.js';
import { ${feature}Service } from './${name}.service.js';
import { ${feature}Repository } from './${name}.repository.js';

@Module({
  // Declare the database dependency explicitly.
  imports: [PrismaModule],

  controllers: [${feature}Controller],

  // Register feature-specific dependencies.
  providers: [${feature}Service, ${feature}Repository],
})
export class ${feature}Module {}
`);
}
console.log(`Feature "${name}" generated successfully.`);