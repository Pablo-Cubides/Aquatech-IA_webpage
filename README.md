# AquatechIA — IA aplicada, educación y herramientas ambientales

[![CI](https://github.com/Pablo-Cubides/Aquatech-IA_webpage/actions/workflows/ci.yml/badge.svg)](https://github.com/Pablo-Cubides/Aquatech-IA_webpage/actions/workflows/ci.yml)

[Sitio del proyecto](https://aquatechia.com) · [Documentación técnica](docs/MASTER_DOCUMENTATION.md) · [Decisiones de arquitectura](docs/adr/)

AquatechIA reúne herramientas educativas de inteligencia artificial y aplicaciones de análisis ambiental en dos portales de un mismo producto. Integra herramientas que antes se mantenían en repositorios independientes y comparte componentes, validaciones y acceso a datos dentro de un monorepo.

## Recorridos para explorar el producto

| Recorrido | Qué permite comprobar | Código |
|---|---|---|
| Aprender cómo funcionan los LLM | Interacción por etapas con conceptos como tokenización, embeddings y generación | [Herramientas del portal IA](apps/web/src/app/(portals)/ia/(marketing)/herramientas/) |
| Analizar datos ambientales | Carga y visualización de datos, cálculos de correlación y herramientas de calidad del agua | [Herramientas ambientales](apps/web/src/app/(portals)/ambiental/(marketing)/herramientas/) |
| Consultar reglas de dominio | Normativa ambiental y matrices con criterios explícitos | [Portal ambiental](apps/web/src/app/(portals)/ambiental/) |
| Revisar una integración de producto | Autenticación, correo transaccional (Brevo), reportes de notas y AquaQuiz | [API](apps/api/src/app/api/) |
| Gestionar el blog | Los artículos publicados viven en el repositorio (`apps/web/src/lib/articles/`) y se corrigen con una PR; el panel `/admin/content` gestiona borradores y artículos nuevos de la base de datos | [Administración](apps/web/src/app/admin/content/) · [SPEC-214](specs/214-articulos-en-repositorio/spec.md) |

Las herramientas de aula y consulta de notas tienen reglas de acceso y visibilidad propias; no todas las rutas están pensadas como demos públicas. Las integraciones con cuentas, pagos o proveedores externos requieren su configuración correspondiente.

## Arquitectura

```mermaid
flowchart LR
    U[Portales IA y ambiental] --> W[apps/web: Next.js]
    W --> A[apps/api: correo, notas y AquaQuiz]
    W --> P[Paquetes compartidos]
    A --> P
    A --> E[Servicios externos configurados]
    P --> D[Prisma y PostgreSQL]
```

- `apps/web`: interfaz, herramientas interactivas y contenido de ambos portales.
- `apps/api`: endpoints de correo (webhook de Brevo, newsletter), reportes de notas y AquaQuiz; la web los expone con rewrites.
- `packages/@ia-next`: `contracts` (esquemas Zod), `database` (Prisma), `ui` y la configuración compartida (ESLint, Prettier, TypeScript).
- `specs` y `docs/adr`: requisitos y decisiones, incluyendo separación de portales y organización del monorepo.

**Stack actual:** Next.js 16, React 19, TypeScript, pnpm 8.15.6, Turborepo, Prisma 7/PostgreSQL (Supabase), Zod 4 y Vitest. Autenticación con NextAuth (Google y credenciales); correo con Brevo; límites de uso sobre PostgreSQL, con Upstash Redis opcional. El cobro con MercadoPago se retiró del código el 2026-11-17 (queda la decisión en [ADR-0004](docs/adr/0004-mercadopago-checkout-pro.md)). Los manifests y el lockfile son la referencia de versiones exactas.

## Desarrollo local

Usa Node.js 24 y pnpm 8.15.6 para desarrollo; el mínimo declarado es Node.js 20.19. La integración continua también comprueba Node.js 20.

```sh
git clone https://github.com/Pablo-Cubides/Aquatech-IA_webpage.git
cd Aquatech-IA_webpage
pnpm install --frozen-lockfile
pnpm dev
```

La web utiliza el puerto 3000 y la API el 3001. Revisa `.env.example` y los ejemplos de cada aplicación; guarda valores reales únicamente en configuración local ignorada o en el proveedor de despliegue. No ejecutes migraciones sobre una base de producción para preparar una demo.

La instalación genera clientes de Prisma y requiere acceso a su distribución de motores. La compilación de fuentes de Google necesita acceso a sus servidores. Una página pública puede servir sin que estén habilitados todos los servicios de negocio.

En una red con proxy, configura las variables estándar `HTTP_PROXY`/`HTTPS_PROXY` y, con Node.js 24, `NODE_USE_ENV_PROXY=1`. Turborepo las transmite a sus tareas de build sin incluir valores de credenciales en el repositorio. Mantén habilitada la verificación TLS y configura el certificado de confianza de tu entorno si lo requiere.

## Pruebas y calidad

```sh
pnpm --filter @ia-next/web run test
pnpm --filter @ia-next/api run test
pnpm test:sdd-governance
pnpm typecheck
pnpm lint
pnpm audit --audit-level moderate
pnpm release:preflight
pnpm build
```

Las pruebas cubren cálculos de herramientas, utilidades y componentes, además de rutas de la API. Los tests que usan Prisma requieren el cliente generado; los flujos de autenticación necesitan sus propias pruebas de integración. `pnpm release:preflight` corre también antes de cada `git push` (lefthook) y no se salta con `--no-verify`. El badge enlaza al resultado del workflow real.

La auditoría de dependencias bloquea el preflight y la integración continua cuando encuentra avisos moderados o superiores. Las migraciones de seguridad y sus pruebas están documentadas en [SPEC-107](specs/107-dependency-security/spec.md) y [ADR-0012](docs/adr/0012-security-dependency-migrations.md). SheetJS se instala desde su distribución oficial en `cdn.sheetjs.com`, con URL e integridad SHA-512 fijadas en el lockfile; ese dominio debe ser accesible durante la instalación.

## Contexto del portafolio

Este proyecto muestra integración de herramientas de dominio en un producto, organización de un monorepo, componentes compartidos y decisiones técnicas documentadas. Los repositorios archivados de herramientas se conservan como referencias históricas; la implementación mantenida está aquí.

Para evaluar una herramienta concreta, revisa su código, casos de prueba y limitaciones de entrada. Los servicios externos y los datos necesarios varían entre herramientas.

## Documentación y contribuciones

- [Guía principal](docs/MASTER_DOCUMENTATION.md) · [Arquitectura](ARCHITECTURE.md) · [Índice de documentación](docs/INDEX.md)
- [Decisiones de arquitectura](docs/adr/)
- [Contratos](docs/contracts/)
- [Especificaciones](specs/README.md)
- [Contribuciones](CONTRIBUTING.md)

Código público para inspección. Proyecto personal; todos los derechos reservados. Este repositorio no concede una licencia de código abierto.
