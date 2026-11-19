# GroCode Web v2

Reconstrucción desde cero de la web de GroCode/GrowCode con:

- Next.js (App Router) + TypeScript
- Supabase (Postgres + Auth + RLS)
- Supabase Auth con GitHub (y email/password si se habilita)

> Estado actual: Fase 1 — base de datos. Aún no hay UI funcional completa.

## Setup Supabase

1. Crea un proyecto en Supabase.
2. En SQL Editor ejecuta `supabase/migrations/0001_init.sql`.
3. Ejecuta `supabase/seed.sql` para skills de desarrollo.
4. Crea `.env.local` desde `.env.example` con URL y claves del proyecto.
5. En Auth > Providers habilita GitHub y agrega:
   - callback URL: `<NEXT_PUBLIC_SITE_URL>/auth/callback`
   - Redirect URLs: `<NEXT_PUBLIC_SITE_URL>/**`
6. Regístrate en la app; luego promueve el primer admin con SQL:

```sql
update public.profiles set role = 'ADMIN' where id = '<uuid-del-usuario>';
```

## Desarrollo

```bash
npm install
npm run dev
npm run lint
npm run build
```

## Notas de seguridad

- Nunca expongas `SUPABASE_SERVICE_ROLE_KEY` al cliente.
- RLS está activo; las políticas están en `0001_init.sql`.
- Ningún usuario puede auto-elevar su rol; solo `ADMIN` vía SQL/servidor.
