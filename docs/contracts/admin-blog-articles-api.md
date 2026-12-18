# `GET /api/admin/blog/articles` — contrato de la consulta

Implementación: `apps/web/src/app/api/admin/blog/articles/route.ts` (`articleListQuerySchema`). Autenticación: sesión ADMIN o `Authorization: Bearer <BLOG_AGENT_API_KEY>` (ver ARCHITECTURE.md §4).

La consulta es **estricta**: un parámetro que no esté en la tabla, o un valor inválido, responde `400 {"error": "Parámetros de consulta inválidos."}`. Las únicas tolerancias son las dos marcadas abajo (ING-API-LIMIT, SPEC-213).

> ⚠️ **Para listar el sitio completo usa `includeCode=true`:** sin él, la respuesta trae solo los artículos de la base de datos (hoy 6), no los 25 que viven en el repositorio (SPEC-214). Un cliente que liste con `?limit=500` sin `includeCode=true` verá un sitio de 6 artículos. (Cifras al 2026-12-07.)

| Parámetro | Valores | Efecto |
|---|---|---|
| `portal` | `ia` \| `ambiental` | Solo artículos de ese portal. Sin él, ambos. Minúsculas exactas. |
| `status` | `ALL` \| `PUBLISHED` \| `SCHEDULED` \| `PAUSED` \| `ARCHIVED` \| `DRAFT` — **sin distinguir mayúsculas** (`scheduled` = `SCHEDULED`) | Filtra las filas de la base de datos por estado. `ALL` o ausente: todos. No afecta a los artículos de código (siempre publicados). |
| `includeCode` | `true` \| `false` | Con `true` añade los artículos del repositorio (`source: "CODE"`, solo lectura, SPEC-214). Con `false` o ausente, solo los de la base de datos. |
| `limit` | entero de 1 a 1000 (llega como texto y se convierte) | Recorta la lista, ya ordenada, a los `limit` primeros. `0`, negativos, decimales, texto o más de 1000: `400`. |

## Respuesta `200`

```json
{ "success": true, "total": 25, "returned": 10, "articles": [ ... ] }
```

- `articles`: ordenados por `date` descendente (el mismo orden con y sin `limit`; `limit` solo corta el final).
- `total`: cuántos artículos cumplen el filtro, **antes** de aplicar `limit`.
- `returned`: cuántos hay en `articles` (`= total` si no hay `limit` o es mayor que `total`).
- Una fila de la base de datos con el mismo slug que un artículo del repositorio no se lista: se lista la versión de código (SPEC-214).

## Otros códigos

- `401`/`403`: sin credenciales válidas.
- `503`: la base de datos no respondió; nunca se presenta una lista de respaldo como completa (SPEC-213).

## Historia

- El esquema estricto llegó en `78dfa6f` y rechazó `limit` y `status` en minúsculas, que los clientes externos (Socio, el análisis SEO semanal) ya usaban. Esta tolerancia los restituye sin abrir la consulta a parámetros desconocidos.
- `includeCode=false` se leía como `true` (la cadena `"false"` no está vacía). Ahora significa lo que dice.

## `DELETE /api/admin/blog/articles/[id]` (SPEC-215, A5)

Responde `409 {"code": "repository_managed"}` para un id `code_…` (la versión de código que lista `includeCode=true`) y para una fila de la base de datos cuyo slug vive en el repositorio; un borrador que solo existe en la base de datos se sigue borrando. Consecuencia: una fila de la base de datos que un artículo del repositorio tapa (SPEC-214) tampoco se puede borrar por esta vía.
