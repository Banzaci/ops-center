
# AI Operations Center

An AI-powered operations platform for monitoring services,
detecting incidents, analyzing failures, and executing
human-approved recovery actions.

## Features

- Project and service management
- Authentication and role-based access control
- Scheduled HTTP health checks
- Availability and response time monitoring
- Automatic incident detection and resolution
- Centralized logging
- AI-powered incident analysis
- AI Tool Calling for collecting incident and log evidence
- Human-approved recovery actions
- Monitoring dashboard

## Technology Stack

### Backend

- Node.js
- NestJS
- TypeScript
- PostgreSQL
- Prisma ORM
- Redis
- BullMQ
- Zod

### Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- TanStack Query
- Zod

### Artificial Intelligence

- Provider-independent AI architecture
- Ollama for local development
- Mock AI provider for automated testing
- OpenAI planned as the production provider
- Structured AI responses
- Controlled Tool Calling
- Evidence-based incident analysis

### Infrastructure

- Docker
- Docker Compose
- Grafana Loki
- Structured logging
- Trace IDs
- Background workers

## System Architecture

The platform follows a modular monolith architecture
with clearly separated responsibilities.

    Next.js Dashboard
           |
    Next.js BFF / API Proxy
           |
    NestJS REST API
           |
           +--- PostgreSQL / Prisma
           |
           +--- Redis / BullMQ
           |         |
           |         +--- Monitoring Worker
           |         +--- AI Analysis Worker
           |
           +--- AI Agent
           |         |
           |         +--- Incident Evidence
           |         +--- Log Evidence
           |
           +--- Loki

## Incident Lifecycle

1. A monitoring worker performs a scheduled health check.
2. A failed health check opens or updates an incident.
3. An AI analysis job is queued for a newly opened incident.
4. The AI agent collects relevant monitoring evidence.
5. The analysis is validated and persisted.
6. A rule-based recovery action is proposed.
7. An authorized user approves or rejects the action.
8. An approved action can be executed.
9. A successful health check resolves the incident.

## Controlled Recovery

Recovery actions require explicit human approval.

Supported action:

- RECHECK_SERVICE

Recovery states:

- PENDING
- APPROVED
- REJECTED
- EXECUTING
- SUCCEEDED
- FAILED

Recovery execution currently performs an immediate
health check. Successful execution does not necessarily
mean that the underlying incident has been resolved.

## Security

- JWT authentication
- Role-based access control
- Project-level authorization
- Default-deny API proxy
- Explicit endpoint allowlisting
- Request validation
- Restricted AI tool access
- Human approval before recovery execution
- Protection against duplicate recovery execution

### Roles

- ADMIN
- OWNER
- WORKER

## Testing

The project uses automated unit, integration, end-to-end,
and frontend component tests.

Technologies:

- Vitest
- Supertest
- React Testing Library
- Separate PostgreSQL test database
- Mock AI providers

### Backend verification

    cd apps/api
    npm run verify

### Frontend verification

    cd apps/dashboard
    npm run verify

## Development Tools

A custom feature generator ensures consistent backend
module structure and reduces repetitive development work.

    npm run generate:feature -- <name>

With database infrastructure:

    npm run generate:feature -- <name> --repository

## Demonstration

1. Register a service for monitoring.
2. Verify successful health checks.
3. Simulate a monitoring failure.
4. Observe automatic incident creation.
5. Review the AI-generated analysis and evidence.
6. Approve a proposed recovery action.
7. Execute the action.
8. Restore normal monitoring conditions.
9. Observe automatic incident resolution.

## Future Development

- Durable job delivery and transactional outbox
- Recovery retries and crash recovery
- OpenAI production integration
- Automated server and container restarts
- Deployment rollback
- Extended observability and alerting
- CI/CD pipelines
- Infrastructure as Code
- Production hardening
- Improved AI evidence consistency

## Project Status

Functional demonstration version.

Backend and frontend verification have passed.
The complete incident lifecycle has been manually verified.

The platform is not yet intended for production use.
