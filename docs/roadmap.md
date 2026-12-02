# Roadmap: AI Operations Center

Uppdaterad: 2026-12-02. Ordningen är vägledande; vi bygger en funktion i taget och ändrar inga beslutade tekniska förutsättningar utan godkännande.

## Nuvarande läge

- Grundläggande API: konfiguration med Zod, URI-versionering och Health Check har byggts och tester har rapporterats passera.
- PostgreSQL 16 i Docker och Prisma 7: installation, anslutning, första Project-migrering och generering av klient har rapporterats fungera.
- PrismaModule/PrismaService med lifecycle hooks: tester har rapporterats passera efter korrigering av miljövalideringens testdata.
- ProjectsRepository.findAll() och dess unit tests är senaste föreslagna kodsteget. Resultatet har ännu inte rapporterats. Verifiera innan nästa implementation.
- Separata E2E-filer per feature är beslutad standard. Kontrollera att tidigare health-test har flyttats till sin egen fil; detta är inte verifierat.

## Utvecklingsfaser

| Fas | Leverans | Praktiskt lärande | Status |
| --- | --- | --- | --- |
| 01. Backend Foundation | Konfiguration, versionering, health, databas, Prisma | DI, SRP, pooling, migreringar, tester | Grund etablerad |
| 02. Projects & Services | Läsning och CRUD för projekt och tjänster, DTO:er, separat testdatabas | Repository Pattern, TDD, transaktioner, indexering, paginering | Pågående |
| 03. Authentication & Authorization | Identitet, roller, åtkomstkontroll | Guards, autentisering, authorization, säkra API:er | Planerad |
| 04. Monitoring Engine | Kontroller av registrerade tjänster med begränsad parallellism | Event Loop, async/await, Adapter Pattern, timeout, Circuit Breaker | Planerad |
| 05. Background Workers | Redis och BullMQ, schemalagda kontroller | Caching, köer, retry/backoff, race conditions, idempotency | Planerad |
| 06. Incident Management | Incidentlivscykel, deduplicering, domänhändelser | Event-driven architecture, transaktioner, Outbox Pattern | Planerad |
| 07. Observability | Metrics, loggar och traces | Prometheus, Grafana, Loki, OpenTelemetry | Planerad |
| 08. Dashboard | Projekt, tjänster, systemstatus, incidenter och realtid | Next.js, React, WebSockets, RTL, Vitest, Playwright | Planerad |
| 09. AI Agent | Separat läsande agent med incidentanalys | FastAPI, Tool Calling, RAG, Pytest, AI-utvärdering | Planerad |
| 10. Controlled Recovery | Godkänd återställning med spårbarhet | Human-in-the-loop, rollback, audit logs | Planerad |
| 11. Production & DevOps | Deployment, skalning, verifierad återställning | Docker, GitHub Actions, CI/CD, horizontal scaling | Planerad |

## Tvärgående arbete

- Inför CI med build och tester tidigt under fas 02, inte först vid produktionssättning. Lägg till migrations- och integrationsteststeg när testdatabasen är etablerad.
- Börja med grundläggande loggning och säkerhet när de behövs; den fullständiga observability-stacken introduceras i fas 07.
- Bygg inte en godtycklig extern URL-kontroll utan först validerade mål, timeout och tydliga åtkomstregler.
- Testa och dokumentera varje ny funktion. Följ upp lärandemålen efter varje avslutat moment.

## Nästa konkreta steg

1. Kör `npm run build`, `npm run test` och `npm run test:e2e` från `apps/api` för att verifiera senaste repository-steget.
2. När det passerar: koppla `ProjectsService` till `ProjectsRepository.findAll()`. Skriv först ett unit test som verifierar delegering och resultat.
3. I ett separat steg: exponera `GET /v1/projects` och lägg HTTP-E2E i `test/projects.e2e-spec.ts`.
4. Etablera separat testdatabas innan skrivande integrationstester; därefter införs skapa projekt med validering och tester.

Endast punkt 1 är aktuell tills resultatet är verifierat.

## Definition of Done för ett utvecklingssteg

- Syfte, ansvarsområde och relevanta lärandemål är förklarade.
- Nödvändiga tekniska beslut är motiverade och dokumentation kontrollerad.
- Relevant funktionalitet är implementerad utan orelaterade ändringar.
- Relevanta tester och build passerar enligt rapporterat lokalt resultat.
- Lärandeloggen uppdateras med vad som faktiskt övats, kvarstående frågor och nästa steg.
- Viktiga arkitekturbeslut dokumenteras i `adr/`.
