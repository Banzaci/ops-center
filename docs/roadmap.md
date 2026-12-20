
# Roadmap: AI Operations Center

Uppdaterad: 2026-12-13.

## Nuvarande läge

Demonstrationsversionen är färdig och praktiskt verifierad.

Systemet kan automatiskt övervaka tjänster, upptäcka incidenter,
analysera problem med AI och utföra godkända kontrollåtgärder.

Backend och frontend har passerat fullständig verifiering
med `npm run verify`.

Projektet är ännu inte produktionsfärdigt.

## Utvecklingsfaser

| Fas | Leverans | Praktiskt lärande | Status |
| --- | --- | --- | --- |
| 01. Backend Foundation | Konfiguration, versionering, databas, Prisma | DI, SRP, migreringar, validering | Klar |
| 02. Projects & Services | CRUD, repositories, DTO:er, testdatabas | Repository Pattern, databasdesign | Klar |
| 03. Authentication & Authorization | JWT, roller, projektbehörigheter, Guards | Authentication, RBAC, Default Deny | Klar |
| 04. Monitoring Engine | HTTP-kontroller, timeout, historik, parallellism | Event Loop, async/await, felhantering | Klar |
| 05. Background Workers | Redis, BullMQ, schemalagda kontroller | Job queues, concurrency, idempotency | Klar för demo |
| 06. Incident Management | Automatisk incidenthantering och stängning | Transaktioner, race conditions, deduplicering | Klar för demo |
| 07. Observability | Loki, strukturerade loggar, trace IDs | Logging, felsökning, observability | Delvis klar |
| 08. Dashboard | Projekt, tjänster, statistik, incidenter och AI-rapporter | Next.js, BFF, React Query, komponenttester | Klar för demo |
| 09. AI Agent | Provider-arkitektur, Tool Calling, automatisk incidentanalys | LLM, agents, structured output, evidence | Klar för demo |
| 10. Controlled Recovery | Godkännande, avvisning och exekvering av hälsokontroll | Human-in-the-loop, state machines, authorization | Klar för demo |
| 11. Production & DevOps | Deployment, CI/CD, skalning och produktionshärdning | DevOps, SRE, Infrastructure as Code | Återstår |

## Genomförda milstolpar

- Modulär NestJS-backend.
- PostgreSQL och Prisma.
- Separat PostgreSQL-testdatabas.
- Egna feature generators.
- JWT och rollbaserad åtkomstkontroll.
- Projektspecifik auktorisering.
- Automatisk övervakning med Redis och BullMQ.
- Transaktionsbaserad incidenthantering.
- Centraliserade loggar med Loki.
- Next.js-dashboard med BFF.
- Explicit API-allowlisting.
- Provider-oberoende AI-arkitektur.
- Ollama för lokal utveckling.
- Mock AI-provider för automatiserade tester.
- Begränsad AI Tool Calling.
- Automatisk incidentanalys.
- Persistenta AI-rapporter.
- Controlled Recovery.
- Skydd mot dubbel exekvering.
- Automatisk cacheinvalidering.
- Unit-, integrations-, E2E- och komponenttester.
- Praktiskt verifierad incidentlivscykel.

## Uppdaterade arkitekturbeslut

- AI-agenten implementeras i NestJS och TypeScript
  istället för en separat Python/FastAPI-tjänst.
- Ollama används för lokal utveckling.
- OpenAI är planerad produktionsprovider.
- Dashboarden använder polling och React Query.
  WebSockets är ännu inte implementerade.
- TDD är inte längre ett obligatoriskt arbetssätt.
  Funktionalitet implementeras först och verifieras
  därefter med automatiserade tester.
- Recovery-förslag är för närvarande regelbaserade.
- Recovery utför en hälsokontroll, inte en faktisk reparation.
- CI/CD och produktionshärdning har senarelagts
  till nästa utvecklingsfas.

## Nästa utvecklingsfas

### 12. Production Reliability

- Transactional Outbox Pattern.
- Säker leverans av bakgrundsjobb.
- Retry och exponential backoff.
- Återhämtning efter worker-krascher.
- Hantering av Recovery som fastnat i EXECUTING.
- Utökade concurrency-tester.
- Database backup och restore.

### 13. Advanced AI

- OpenAI-integration för produktion.
- Förbättrad AI Tool Calling.
- AI-genererade återställningsförslag.
- AI-utvärdering och kvalitetssäkring.
- Kontroll av påståenden mot faktisk evidens.
- Tokenförbrukning och kostnadsövervakning.
- RAG och kunskapsbas.

### 14. Advanced Recovery

- Omstart av tjänster.
- Omstart av Docker-containers.
- Deployment rollback.
- Maskinidentiteter och begränsade behörigheter.
- Säker exekveringsmiljö.
- Fullständig audit log.
- Verifiering efter återställning.

### 15. Advanced Observability

- Prometheus.
- Grafana dashboards.
- OpenTelemetry.
- Distributed tracing.
- Infrastrukturövervakning.
- Alerting.
- SLI, SLO och SLA.
- Prestanda- och belastningstester.

### 16. Infrastructure & DevOps

- GitHub Actions.
- CI/CD pipelines.
- Automatiserad deployment.
- Staging och production.
- Secrets management.
- Infrastructure as Code.
- Load balancing.
- Horizontal scaling.
- Disaster recovery.

## Kända begränsningar

- Ingen verifierad produktionsdeployment.
- Ingen färdig CI/CD-pipeline.
- Ingen verifierad OpenAI-produktionsintegration.
- Ingen verklig serverreparation eller rollback.
- Ingen fullständig audit log.
- Ingen Transactional Outbox.
- Begränsad återhämtning efter worker-krascher.
- Ingen fullständig metrics- och tracing-infrastruktur.
- AI:n kan misstolka tomma loggresultat som otillgängliga loggar.

## Definition of Done

- Funktionens syfte och ansvar är tydligt definierade.
- Tekniska beslut är motiverade.
- Befintliga feature generators används där det är relevant.
- Funktionaliteten är implementerad och praktiskt verifierad.
- Relevanta automatiserade tester är implementerade.
- Build och `npm run verify` passerar.
- Dokumentationen är uppdaterad.
- Kvarstående begränsningar är dokumenterade.
