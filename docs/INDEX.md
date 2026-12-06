# Documentation Index

Checked against the repository on 2026-12-06. Start with the README, then the developer guide.

## Core

- [README](../README.md): what the project is, local setup, quality commands.
- [Developer guide](MASTER_DOCUMENTATION.md): setup, commands, tool inventory, the article admin panel, troubleshooting.
- [Architecture](../ARCHITECTURE.md): apps and packages, data, auth, security, cache invalidation, CI and deploy, known gaps.
- [Maintenance runbook](MAINTENANCE.md): routine tasks and common incidents.
- [Contributing](../CONTRIBUTING.md) · [Agent instructions](../CLAUDE.md) · [Constitution](../.specify/memory/constitution.md)

## Decisions, requirements and contracts

- [ADRs](adr/README.md): why the system is built the way it is.
- [Specs](../specs/README.md): one folder per feature (`spec.md`, `plan.md`, `tasks.md`).
- [Contracts](contracts/README.md): OpenAPI and historical copies of the schemas; the canonical Zod schemas are in `packages/@ia-next/contracts`.
- [Domain](domain/glossary.md) (glossary, personas, article-source census) · [Normativa](normativa/irca-alcance.md)

## Operations notes

- [Tool usage measurement](medicion-uso-herramientas.md) · [JS budget per page](presupuesto-js.md) · [GBIF and WQP integration](GBIF_WQP_INTEGRATION.md)

## Per-tool READMEs

Under `apps/web/src/app/(portals)/`:

- IA, public tools (`ia/(marketing)/herramientas/`): `visor-difusion`, `filtrado-ia`, `parametros-decodificacion`, `como-funcionan-llm`, `modelos-tendencia`.
- IA, classroom tools (`ia/(marketing)/autor/herramientas/`): `consulta-nota`, `ruleta-academica`.
- Ambiental (`ambiental/(marketing)/herramientas/`): `visor-mapas-ambientales`, `normas-ambientales`, `generador-matrices`, `analisis-correlaciones`, `indice-calidad-agua`, `indice-calidad-aire`.

Each folder above has a `README.md`. aula-score, aquaquiz, proyectos-investigacion and papers-ia have none.

## Shared packages

`packages/@ia-next/`: `contracts`, `database` (the only Prisma schema), `ui`, and the `eslint-config`, `prettier-config` and `typescript-config` packages.
