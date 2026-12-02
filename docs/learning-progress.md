# Learning progress: AI Operations Center

Uppdaterad: 2026-12-02.

Syftet är att följa kunskap, inte bara färdigställda funktioner. Statusen beskriver vilka moment som behandlats i projektet, inte att användaren har bevisat fullständig förståelse.

## Statusnivåer

- **Återstår:** ännu inte behandlat praktiskt.
- **Introducerat:** förklarat och använt i ett första moment.
- **Pågående:** praktisk övning eller fördjupning pågår.
- **Verifierat lärande:** användaren kan själv förklara, implementera, testa och resonera om konsekvenserna. Markeras först efter faktisk övning eller återkoppling.

## Kunskapsmatris

| Kunskapsområde | Status | Praktisk övning och kriterium för verifierat lärande |
| --- | --- | --- |
| SOLID | Pågående | Förklara SRP, OCP, LSP, ISP och DIP; motivera tillämpning utan onödiga lager. |
| Separation of Concerns | Introducerat | Förklara gränser mellan HTTP, affärslogik, konfiguration och dataåtkomst. |
| Dependency Injection | Introducerat | Injicera en provider och ersätt den med en mock; diagnostisera ett DI-fel. |
| Repository Pattern | Pågående | Implementera och testa repository; förklara när Prisma räcker utan extra lager. |
| Adapter Pattern | Återstår | Bygg olika monitoring-adapters bakom ett gemensamt kontrakt och byt implementation. |
| Event-driven architecture | Återstår | Skapa en domänhändelse för en incident och separera producent från konsument. |
| Event Loop | Återstår | Visa blockerande kod kontra asynkron I/O och förklara scheduling. |
| Asynkron programmering | Pågående | Använd async/await och felhantering; testa samtidighet, timeout och begränsad parallellism. |
| Connection pooling | Introducerat | Förklara återanvändning, poolgränser och väntande anrop; mät under belastning. |
| Race conditions | Återstår | Återskapa två samtidiga jobb och visa hur dubbel behandling förhindras. |
| Databastransaktioner | Återstår | Demonstrera atomisk uppdatering och rollback vid fel. |
| Indexering | Återstår | Jämför query plans med EXPLAIN ANALYZE före och efter ett motiverat index. |
| Idempotency | Återstår | Kör samma incidentjobb flera gånger och verifiera att resultatet inte dupliceras. |
| Caching | Återstår | Implementera Redis-cache och förklara TTL, invalidation och cache misses. |
| Message queues | Återstår | Implementera ett BullMQ-jobb med worker och verifiera hantering av misslyckanden. |
| Retry och exponential backoff | Återstår | Testa temporära kontra permanenta fel, maxförsök, väntetid och jitter. |
| Circuit Breaker | Återstår | Testa closed, open och half-open samt återhämtning. |
| Outbox Pattern | Återstår | Spara domänändring och outbox-event i samma transaktion; hantera dubbel leverans. |
| Horizontal scaling | Återstår | Kör flera instanser och förklara delat tillstånd, poolbudget och jobbsamordning. |
| Authentication | Återstår | Testa giltig, ogiltig och saknad autentisering. |
| Authorization | Återstår | Testa tillåtna och nekade operationer, inklusive åtkomst mellan projekt. |
| Observability | Återstår | Korrelera metrics, logs och traces för att diagnostisera en incident. |
| AI Engineering | Återstår | Utvärdera incidentanalys med reproducerbara testfall och källgrundning. |
| AI-agenter | Återstår | Bygg read-only tool calling med validerade verktyg; testa fel och begränsningar. |
| TDD | Återstår | Genomför Red, Green, Refactor för en ny avgränsad funktion. |
| Unit tests | Introducerat | Testa isolerad logik och beroenden; förklara vad mockade tester inte bevisar. |
| Integrationstester | Introducerat | Verifiera riktig databaskoppling och senare isolerade skrivoperationer. |
| E2E-tester | Pågående | Testa HTTP-flöden med Supertest och senare riktiga användarflöden med Playwright. |

## Ytterligare praktiska moment

| Moment | Status |
| --- | --- |
| Modular Monolith och feature-moduler | Introducerat |
| Environment configuration och Fail Fast | Introducerat |
| API-versionering | Introducerat |
| Liveness och readiness | Liveness introducerat; readiness återstår |
| Docker Compose och separerad konfiguration | Introducerat |
| Prisma-migreringar | Introducerat |
| Lifecycle Hooks och graceful shutdown | Introducerat |
| Frontendarkitektur, komponenttester och realtid | Återstår |
| CI/CD och återställning | Återstår |
| RAG och AI-utvärdering | Återstår |

## Utvecklingslogg

| Datum | Moment | Verifiering |
| --- | --- | --- |
| 2026-12-02 | NestJS, Zod, versionering, health, Docker, Prisma och första databasmodell | Användaren rapporterade att kontroller och tester passerade. |
| 2026-12-02 | PrismaService, DI och databasintegration; korrigerat env-test | Användaren rapporterade att tester passerade. |
| 2026-12-02 | ProjectsRepository.findAll() och repository-unit tests | Kodförslag presenterat; lokal verifiering återstår. |

## Mall för nästa lärandemoment

Kopiera vid behov till utvecklingsloggen efter en genomförd övning.

```text
Datum:
Funktion:
Kunskapsområde:
Vad vi gjorde:
Varför vi gjorde det:
Testresultat:
Vad jag kan förklara själv:
Vad som behöver repeteras:
Nästa övning:
```

Vid nästa moment: förklara varför ett repository används, vad det döljer, vad dess mockade unit tests verifierar och varför de inte bevisar att SQL fungerar mot den riktiga databasen.
