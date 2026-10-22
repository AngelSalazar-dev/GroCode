# Reporte de pruebas del sistema

**Fecha:** 2026-10-19  
**Aplicación:** `GroCodeWebsite` y `GroCodeApp`  
**Entorno remoto:** `https://grocode.vercel.app`  
**Método:** checks de ECC, validación estática, smoke tests HTTP y auditoría de dependencias.

## Resumen

**Resultado:** `SHIP WITH FIXES`

La aplicación compila y sus APIs públicas/protegidas principales responden con códigos coherentes. El sistema no debe considerarse completamente listo para producción madura todavía porque hay vulnerabilidades de dependencias, recuperación de contraseña simulada y la prueba E2E visual no pudo ejecutarse desde el navegador compartido.

## 1. Calidad del código

| Prueba | Resultado |
|---|---|
| Web `npm run typecheck` | PASS |
| Web `npm run build` | PASS |
| Lint de archivos web modificados | PASS: 0 errores, 12 warnings |
| Mobile `npm run typecheck` | PASS |
| Mobile `npm run lint` | PASS: 0 errores, 26 warnings |
| `git diff --check` | PASS |

Warnings relevantes:

- Next.js reporta que `middleware` debe migrar a `proxy`.
- Next.js detecta múltiples lockfiles y un workspace root ambiguo.
- Turbopack reporta trazado NFT amplio relacionado con Prisma.
- Persisten warnings de `img` sin `next/image` y dependencias de hooks en móvil.

## 2. Rutas web de producción

| Ruta | Resultado esperado | Resultado |
|---|---|---|
| `/` | Pública | `200` |
| `/auth/signin` | Pública | `200` |
| `/auth/register` | Pública | `200` |
| `/auth/forgot-password` | Pública | `307 -> /auth/signin` en la versión desplegada |
| `/feed` | Protegida | `307 -> /auth/signin` |
| `/mentors` | Protegida | `307 -> /auth/signin` |
| `/roadmap` | Protegida | `307 -> /auth/signin` |
| `/collaboration` | Protegida | `307 -> /auth/signin` |
| `/chat` | Protegida | `307 -> /auth/signin` |
| `/notifications` | Protegida | `307 -> /auth/signin` |

Se corrigió en código que `/auth/forgot-password` sea pública; ese cambio aún requiere despliegue para reflejarse en producción.

## 3. APIs sin autenticación

| Endpoint | Prueba | Resultado |
|---|---|---|
| `GET /api/posts?limit=3` | Lectura de feed | `200`, devuelve 3 posts |
| `GET /api/search?q=Javier` | Búsqueda | `200`, devuelve usuarios |
| `GET /api/users/me` | Sin sesión | `401` |
| `GET /api/chat` | Sin sesión | `401` |
| `GET /api/notifications` | Sin sesión | `401` |
| `POST /api/posts` | Sin sesión | `401` |
| `POST /api/chat` | Sin sesión | `401` |
| `POST /api/auth/register` con `{}` | Validación | `400` |
| `POST /api/auth/mobile-login` con `{}` | Validación | `400` |

## 4. Flujos no ejecutados

- Login real, logout y registro con credenciales de prueba: no se ejecutaron porque no existe un usuario de staging autorizado.
- Publicar, like, comentario, bookmark, edición, eliminación y chat mutante: no se ejecutaron contra producción por seguridad.
- Prueba visual en tres breakpoints y axe-core: el canvas del navegador no estaba compartido con el agente.
- Prueba local completa: la base de datos remota definida en `.env` no fue accesible.

## 5. Hallazgos pendientes

### Crítico — Dependencias

`npm audit --omit=dev --audit-level=high` reportó **14 vulnerabilidades**: 4 críticas, 9 altas y 1 moderada. Las áreas principales son `next`, `@auth/core`, `axios`, `sharp`, `postcss`, `nanoid` y `form-data`.

No se ejecutó `npm audit fix --force` porque propone cambios mayores de Next.js/Prisma y requiere una actualización controlada.

### Alto — Recuperación de contraseña

`/auth/forgot-password` simula el envío con un `setTimeout` y muestra éxito sin enviar correo ni crear un token de recuperación. Debe implementarse con un endpoint, token de un solo uso, expiración y proveedor de correo antes de anunciar esta función.

### Medio — Validación visual

Falta una corrida E2E visual real con consola, red, screenshots en 375/768/1440 px, accesibilidad y navegación de enlaces.

## Próximas acciones recomendadas

1. Desplegar la corrección de la ruta pública de recuperación de contraseña.
2. Actualizar dependencias vulnerables en una rama separada, empezando por Next/Auth/Axios.
3. Configurar credenciales de staging y ejecutar journeys mutantes aislados.
4. Compartir el navegador o configurar Playwright/Agent Browser para completar Browser QA.
5. Migrar `middleware` a `proxy` y resolver el workspace root ambiguo.
