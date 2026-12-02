# Kravspecifikation: AI Operations Center

Status: Levande kravspecifikation. Beslutad projektinriktning dokumenterad 2026-12-02.

## 1. Syfte

Bygga ett professionellt, produktionsklart övervakningssystem som dynamiskt kan ansluta Roominary och andra externa system. Det primära utbildningsmålet är att utveckla kunskaper inom backend, frontend, systemarkitektur, AI Engineering, testning och DevOps genom praktiska moment.

## 2. Funktionella krav

| ID | Krav |
| --- | --- |
| F01 | Dynamisk registrering och hantering av projekt och tjänster. |
| F02 | Övervakning av API:er, servrar, databaser och prestanda. |
| F03 | Health checks och automatiska incidentrapporter. |
| F04 | Logghantering och realtidsövervakning. |
| F05 | AI-agent som analyserar incidenter och föreslår lösningar. |
| F06 | Kontrollerad rollback och felhantering efter manuellt godkännande. |
| F07 | Dashboard med statistik, incidenter och systemstatus. |

AI-agenten har initialt endast läsbehörighet. Automatiska produktionsändringar ingår inte i den första versionen.

## 3. Fastställd teknikstack

| Område | Teknik |
| --- | --- |
| Backend | Node.js 24, npm 11, NestJS 12, TypeScript |
| Frontend | Next.js, React, TypeScript, Tailwind CSS |
| AI-agent | Python, FastAPI, Tool Calling, RAG |
| Databas | PostgreSQL 16, Prisma 7 |
| Cache | Redis |
| Bakgrundsjobb | BullMQ |
| Realtid | WebSockets |
| Metrics | Prometheus, Grafana |
| Loggar | Loki |
| Tracing | OpenTelemetry |
| Backendtester | Vitest, Supertest |
| Frontendtester | Vitest, React Testing Library |
| Python-tester | Pytest |
| Webbläsar-E2E | Playwright |
| DevOps | Docker, Docker Compose, GitHub Actions, CI/CD |

Versionerna ovan är projektets beslutade huvudversioner, inte en ny kontroll av installerade paket. Exakta paketversioner följer respektive lockfil. Ingen ändring av stack, versioner eller arkitektur utan godkännande.

## 4. Arkitektur

Modulär monolit i NestJS med en separat AI-tjänst. Infrastruktur delas där det finns ett faktiskt behov. Externa projekt registreras dynamiskt och ska inte hårdkodas i applikationen.

```text
ops-center/
├── apps/
│   ├── api/
│   ├── dashboard/
│   └── ai-agent/
├── infrastructure/
├── docs/
└── compose.yaml
```

Planerade backendområden: `config/`, `common/`, `infrastructure/` samt feature-moduler under `modules/`: `health`, `auth`, `users`, `projects`, `services`, `monitoring`, `incidents` och `integrations`. Nya mappar skapas först när de behövs.

- Controllers hanterar HTTP, services affärslogik och repositories domänens databasoperationer när ett separat lager är motiverat.
- Gemensam databasklient via PrismaModule; databasberoenden deklareras uttryckligen.
- Prisma-schemat delas efter domän. Migreringar versionshanteras i Git.
- Rootens `.env` tillhör Docker-infrastrukturen; API:ets `.env` tillhör applikationen. Inga hemligheter i Git, loggar eller testdata.
- URI-versionering med `/v1` som första version.

## 5. Utvecklingsregler

1. Bygg en funktion i taget.
2. Håll förklaringarna korta och pedagogiska.
3. Förklara vad vi gör och varför.
4. Förklara varje ny fils ansvarsområde i en mening.
5. Lägg en kort engelsk kodkommentar före varje funktion, med fokus på varför funktionen behövs. Motivera även viktiga konfigurationer.
6. Använd professionell arkitektur och korrekt namngivning.
7. Använd konkreta operationer och visuella diagram vid konceptförklaringar.
8. Skriv tester kontinuerligt i frontend och backend.
9. Diagnostisera fel innan åtgärder föreslås.
10. Kontrollera aktuell officiell dokumentation innan tekniska beslut.
11. Ändra aldrig teknikstack, paketversioner eller arkitektur utan godkännande.
12. Undvik antaganden; fråga när viktig information saknas. Granska förslag kritiskt och redovisa alternativ och nackdelar.
13. Undvik överarkitektur. Föredra små, fokuserade filer framför konstgjord uppdelning.
14. AI-agenten ska initialt endast ha läsbehörighet.
15. Målet är lärande, inte att få hela projektet genererat.

## 6. Teststandard

- Unit tests ligger bredvid koden (`*.spec.ts`). Behåll befintlig Vitest-konfiguration; använd inte Jest.
- HTTP-E2E med Supertest ligger i `apps/api/test/`, en fil per feature, exempelvis `health.e2e-spec.ts` och `projects.e2e-spec.ts`.
- `app.e2e-spec.ts` är reserverad för applikationsövergripande tester.
- Gemensam testsetup delas först när det behövs.
- Integrationstester mot riktig PostgreSQL skiljs från isolerade unit tests. En separat testdatabas etableras innan skrivtester.
- Frontendtester och Python-tester introduceras när respektive applikation utvecklas. Playwright verifierar användarflöden genom webbläsaren.
- Använd TDD för ny avgränsad funktionalitet där det passar.

## 7. Produktionskrav att konkretisera

Följande är föreslagna kontrollpunkter, inte färdigimplementerade eller beslutade detaljkrav: autentisering och behörighet, validering av externa mål (inklusive skydd mot SSRF), timeout och resursbegränsningar, isolering av projektdata, audit logs, sekretess i loggar, säker hantering av hemligheter, testad återställning från backup samt verifierad CI/CD och rollback. Sätt mätbara mål för tillgänglighet, svarstider, retention och kapacitet innan produktionssättning.

Lärandemålen och deras verifiering finns i [learning-progress.md](learning-progress.md). Utvecklingsordningen finns i [roadmap.md](roadmap.md).
