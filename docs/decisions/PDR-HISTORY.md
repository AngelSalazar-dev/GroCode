# Historial de decisiones del proyecto (PDR)

Los PDRs (**Product/Project Decision Records**) documentan decisiones relevantes de arquitectura, producto y operación. Este archivo mantiene el historial resumido; cada decisión nueva debe conservar el contexto, las alternativas y las consecuencias.

## Índice

| ID | Fecha | Decisión | Estado |
|---|---|---|---|
| PDR-001 | 2026-10-17 | Adoptar un monorepo con web y móvil canónicos | Aceptada |
| PDR-002 | 2026-10-17 | Priorizar la web sobre la app móvil | Aceptada |
| PDR-003 | 2026-10-17 | Usar `GroCodeWebsite` como raíz canónica de Vercel | Aceptada |
| PDR-004 | 2026-10-17 | Mantener Prisma con cliente generado en ruta personalizada | Aceptada |
| PDR-005 | 2026-10-17 | Validar cambios críticos mediante CI | Aceptada |
| PDR-006 | 2026-10-19 | Reparar los flujos sociales antes de añadir features | Aceptada |

## PDR-001 — Monorepo con aplicaciones canónicas

**Contexto:** El repositorio contenía una aplicación web Next.js en la raíz además de la web y la aplicación móvil activas.

**Decisión:** `GroCodeWebsite/` es la aplicación web canónica y `GroCodeApp/` es el cliente móvil canónico. El antiguo proyecto web de la raíz queda retirado.

**Consecuencias:**

- Los cambios web deben realizarse en `GroCodeWebsite/`.
- Los cambios móviles deben realizarse en `GroCodeApp/`.
- La documentación, CI y despliegues deben apuntar a esta estructura.

## PDR-002 — Web primero

**Contexto:** La web concentra la mayor parte de las capacidades sociales y es el producto más sencillo de validar y desplegar.

**Decisión:** Estabilizar la web antes de ampliar la paridad móvil o añadir nuevas capacidades móviles.

**Consecuencias:**

- El feed, autenticación, perfiles, chat y navegación web son la prioridad.
- La app móvil consume contratos existentes, pero no bloquea la estabilización web.

## PDR-003 — Raíz de Vercel

**Contexto:** Vercel estaba desplegando la estructura antigua y devolvía rutas API incorrectas.

**Decisión:** Vercel debe usar `GroCodeWebsite` como `rootDirectory`, con framework Next.js y Node.js 22.x.

**Consecuencias:**

- Los despliegues Git deben ejecutarse desde el proyecto web canónico.
- `.vercelignore` debe excluir dependencias, entornos locales y clientes Prisma generados.

## PDR-004 — Cliente Prisma generado en ruta personalizada

**Contexto:** El proyecto usa un cliente Prisma generado bajo `src/generated-v4/client`.

**Decisión:** Mantener la ruta personalizada actual y excluir artefactos generados del control de versiones y del contexto innecesario de despliegue.

**Consecuencias:**

- `prisma generate` debe ejecutarse durante la instalación.
- Los imports deben apuntar al cliente generado canónico.
- Cambiar esta ruta requiere revisar build, seed, lint y Vercel conjuntamente.

## PDR-005 — CI como requisito de cambios

**Contexto:** Los cambios podían llegar a `main` sin una validación reproducible de web y móvil.

**Decisión:** GitHub Actions ejecuta instalación, lint enfocado, typecheck y build de la web; además lint y typecheck de móvil.

**Consecuencias:**

- Un fallo de CI debe investigarse antes de desplegar.
- El lint enfocado representa la superficie productiva prioritaria; el backlog legado debe tratarse separadamente.

## PDR-006 — Reparar antes de construir

**Contexto:** La aplicación tiene muchas funciones, pero la experiencia de red social se percibe rota por errores silenciosos, navegación inconsistente, falta de feedback y problemas responsive.

**Decisión:** La siguiente iteración se dedica a reparar los flujos básicos: autenticación, navegación, feed, interacciones, perfiles, chat y responsive.

**Alternativas descartadas:**

- Añadir chat en tiempo real antes de estabilizar el chat actual.
- Añadir uploads, push notifications o nuevas pantallas antes de reparar los flujos existentes.
- Hacer un rediseño visual completo antes de validar usabilidad y permisos.

**Consecuencias:**

- Se priorizan correcciones verticales y verificables sobre nuevas features.
- Cada flujo debe tener estados de carga, éxito, error y vacío.
- La aceptación se basa en recorridos completos de usuario, no solo en que el build termine.

## Plantilla para nuevas decisiones

```md
## PDR-XXX — Título

**Fecha:** YYYY-MM-DD
**Estado:** Propuesta | Aceptada | Rechazada | Reemplazada

**Contexto:** Qué problema o decisión motivó el registro.

**Decisión:** Qué se decidió y cuál es el alcance.

**Alternativas consideradas:** Opciones relevantes y por qué no se eligieron.

**Consecuencias:** Impactos positivos, costos, riesgos y trabajo derivado.
```
