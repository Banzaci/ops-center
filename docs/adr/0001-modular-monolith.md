# ADR 0001: Modulär monolit med separat AI-tjänst

- Datum: 2026-12-02
- Status: Accepterat i projektets kravspecifikation

## Kontext

Ops-center ska kunna växa från enkel projektregistrering till övervakning, incidenthantering, realtid och AI-baserad analys. Projektet har även ett uttalat lärandemål. Tidig uppdelning i många självständiga tjänster skulle öka komplexiteten kring nätverk, deployment och datakonsistens innan behovet är känt.

## Beslut

Bygg kärnbackend som en modulär monolit i NestJS. Organisera koden efter funktionella domäner med tydliga beroenden och ansvarsområden. Dashboarden utvecklas i Next.js och AI-agenten som en separat Python/FastAPI-tjänst. AI-agenten har initialt endast läsbehörighet.

## Alternativ

| Alternativ | Fördel | Nackdel |
| --- | --- | --- |
| Enkel monolit utan tydliga moduler | Liten initial struktur | Svårare att hålla domäner isolerade när systemet växer |
| Modulär monolit | Tydliga gränser och relativt enkel drift | Kräver disciplin för att undvika sammanflätade moduler |
| Microservices från början | Oberoende deployment och skalning per tjänst | Högre operativ komplexitet och fler distribuerade felmoder |

## Konsekvenser

- Feature-moduler får uttryckliga beroenden; skapa inte repositories, adapters eller andra lager utan konkret behov.
- Kärnbackend kan utnyttja lokala transaktioner. Distribuerade gränser hanteras explicit där de faktiskt finns.
- AI-tjänsten kan utvecklas och distribueras separat, men tillför ett nätverksberoende som kräver timeout, autentisering och felhantering när integrationen byggs.
- Monoliten kan skalas med flera instanser när tillstånd och bakgrundsjobb har utformats för det. Det är inte en garanti för att systemet redan är skalbart.
- En domän kan brytas ut senare om mätbara behov motiverar det, exempelvis avvikande last, isoleringskrav eller oberoende releasecykel.

## Omprövning

Ompröva beslutet vid konkret driftproblem eller verifierat behov av en annan arkitektur. Ingen uppdelning i microservices utan ett motiverat, godkänt beslut.
