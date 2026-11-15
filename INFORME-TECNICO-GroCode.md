# Informe técnico — GroCode / GrowCode

**Fecha de revisión:** 6 de noviembre de 2026
**Repo:** https://github.com/AngelSalazar-dev/GroCode
**Commit revisado:** `62eb0f8f276c4d541ee2a3173974b5e5c0844120` (`fix: make Vercel deployment reproducible`, 17-oct-2026, rama `main`, 18 commits)
**Sitio desplegado:** https://grocode.vercel.app/
**Revisado por:** Muse (agente de Angel)
**Idioma:** español (es-419)

## Método y límites

- Se clonó el repo en solo lectura en `~/workspace/grocode-review/GroCode`. No se modificó nada del repo, no se abrió ningún PR ni se subió nada.
- Se leyó el código real (no solo el README): `GroCodeWebsite/src` (93 archivos, ~7.700 líneas con Prisma), `GroCodeApp` (36 archivos, ~3.400 líneas), `prisma/schema.prisma`, `prisma/seed.ts`, `scripts/`, `.github/workflows/ci.yml` y los dos checklists.
- Se ejecutaron las verificaciones del README (`npm run lint`, `npm run typecheck`, `npm run build`) con los resultados exactos en la sección 8. No se usaron credenciales reales ni se desplegó nada.
- El sitio desplegado se revisó solo con navegación pública (lectura de página). **No se creó ninguna cuenta ni se subió ningún dato personal**, por instrucción: todo lo que requiere login (feed, perfiles, mentoría, proyectos, chat, notificaciones) se anota como "requiere login, no verificado en producción".
- Limitación importante del entorno: en esta máquina la red hacia el registro de Prisma es inestable (`ECONNRESET`). Eso bloqueó `prisma generate` y, en consecuencia, el `typecheck` y el `build` web completos. No es un fallo del código de Angel en sí (en Vercel y en GitHub Actions la red es otra), pero sí es un hallazgo de reproducibilidad: **el build web no se puede reproducir sin cliente Prisma generado + MySQL vivo**, y eso se documenta con el error exacto.

## 1. Resumen ejecutivo

GroCode (nombre de producto en el README: **GrowCode**) es mucho más que un prototipo: es una aplicación full-stack real, con web en Next.js 16 + Prisma 6 + MySQL y app móvil en Expo / React Native que consume la misma API. Tiene autenticación (NextAuth con GitHub y credenciales + JWT propio para móvil), feed con likes/bookmarks/comentarios, follows, perfiles, mentorías junior → senior con solicitud y aceptación, proyectos colaborativos, chat 1-a-1 y notificaciones. La app móvil está en muy buen estado formal (lint y typecheck limpios). La web, en cambio, **no pasa el lint completo ni el typecheck**, y eso no lo detecta el CI porque solo revisa una parte del código.

Lo más urgente no es funcionalidad nueva, es seguridad. Hay **dos formas de hacerse ADMIN sin serlo** (registro con `role: "ADMIN"` y una server action que cambia el propio rol sin validar) y **los hashes de contraseña (bcrypt) se envían al navegador** en varias páginas que pasan objetos `User` completos a componentes de cliente. Eso se arregla en un día y debe ir antes que cualquier lanzamiento con usuarios reales.

Los checklists no cuadran con el código: la web no está en 26/29 sino en torno a 22–23/29, y la app no está en 24/24 sino en torno a 20–21/24. Los casos más claros: el *rate limiting* está marcado como hecho pero su código no se usa en ninguna ruta; la "búsqueda full-text" es en realidad un `contains` (LIKE); no existe editar/eliminar proyectos aunque se marcó como hecho; y en la app, la pantalla de mentoría no tiene *pull-to-refresh* ni scroll infinito aunque se marcaron como hechos.

El sitio desplegado coincide con el código de `main`: la landing carga, el middleware redirige a login todo lo privado, y la API pública responde. Pero **la base de datos de producción está vacía** (`/api/posts` devuelve `total: 0`, la landing muestra 0 mentores y 0 recursos), así que hoy el producto en producción es una landing + login sin comunidad dentro.

**Veredicto en una frase:** buena arquitectura y buen alcance para un proyecto de carrera; antes de invitar usuarios, cierra los 3 hallazgos críticos de seguridad, corrige los checklists contra el código y deja el build reproducible (variables de entorno documentadas + cliente Prisma + MySQL en CI).

## 2. Arquitectura e inventario

### 2.1 Estructura

```
GroCode/                                  (repo, 18 commits, rama main)
├── README.md                             # Describe GrowCode, layout y dev local
├── CHECKLIST.md                          # Web: dice 26/29
├── CHECKLIST_APP.md                      # App: dice 24/24
├── .github/workflows/ci.yml             # CI: web (lint parcial + typecheck + build) y app
├── GroCodeWebsite/                       # Web canónica (Next.js)
│   ├── package.json                      # name: "tmp-app" (!), Next 16.2.4, React 19.2.4
│   ├── prisma/schema.prisma + seed.ts    # MySQL, 16 modelos
│   ├── src/app/                          # App Router: páginas + 26 handlers de API
│   ├── src/actions/                      # 30 server actions
│   ├── src/auth/                         # NextAuth v5 beta
│   ├── src/components/                   # feed, chat, mentores, notificaciones, perfil…
│   ├── src/lib/                          # prisma.ts, rateLimit.ts, withRateLimit.ts, verify-token.ts
│   ├── src/middleware.ts                 # Protege todo menos /, /auth/signin, /auth/register
│   ├── debug-db.js                       # Roto: importa generated-v2 (el actual es v4)
│   └── vercel.json                       # Solo {"framework": "nextjs"}
└── GroCodeApp/                           # Móvil (Expo / React Native)
    ├── package.json                      # name: "my-app" (!), Expo ~54, RN 0.81.5
    ├── app/                              # expo-router: (auth), (tabs), chat/[id], mentor/[id],
    │                                     #   post/[id], profile/edit, search, notifications, roadmap
    ├── components/PostCard.tsx, MentorshipRequestCard.tsx, …
    ├── context/AuthContext.tsx           # Token en SecureStore, chequeo de expiración
    └── lib/api.ts                        # Axios + interceptor 401
```

El README dentro de `GroCodeWebsite/` sigue siendo el texto por defecto de `create-next-app` (no documenta nada del proyecto). El README de la raíz sí describe el layout correctamente.

### 2.2 Tecnologías y versiones clave

| Capa | Tecnología | Versión |
|---|---|---|
| Web | Next.js (App Router) | 16.2.4 |
| Web | React / React DOM | 19.2.4 |
| Web | NextAuth | 5.0.0-beta.25 |
| Web | Prisma / @prisma/client | 6.19.3 (MySQL) |
| Web | Tailwind CSS | 4.2.4 |
| Web | bcryptjs / jsonwebtoken | 3.0.3 / 9.0.3 |
| Web | framer-motion, sonner, lucide-react | 12.38.0 / 2.0.8 / 1.11.0 |
| Móvil | Expo / React Native | ~54.0.33 / 0.81.5 |
| Móvil | expo-router | ~6.0.23 |
| Móvil | axios, expo-secure-store, jwt-decode | 1.15.2 / ~15.0.8 / 4.0.0 |
| Móvil | NativeWind / Tailwind | 4.2.3 / 3.4.19 |

No hay suite de tests: 0 archivos `.test.*` / `.spec.*` en `src/` ni en la app (solo los de `node_modules`). No hay `zod` ni otra librería de validación (aunque `zod` aparece como dependencia transitiva en `node_modules`); la validación es manual y desigual (ver hallazgos).

### 2.3 Base de datos (Prisma, MySQL)

16 modelos en `GroCodeWebsite/prisma/schema.prisma`: `User`, `Account`, `Session`, `VerificationToken` (NextAuth), `Post`, `Like`, `Bookmark`, `Comment`, `Follow`, `MentorshipRequest`, `Skill`, `Project`, `CollaborationRequest`, `ChatChannel`, `ChatMessage`, `Notification`, `Review`, `SeniorApplication`.

Bien diseñado en general:

- `Role`: `JUNIOR | SENIOR | ADMIN`, por defecto `JUNIOR`.
- Unicidades correctas: `Like` y `Bookmark` `@@unique([userId, postId])`, `Follow` `@@id([followerId, followingId])`, `MentorshipRequest` `@@unique([juniorId, seniorId])`, `CollaborationRequest` `@@unique([projectId, senderId])`, `Review` `@@unique([reviewerId, mentorId])`.
- `onDelete: Cascade` en casi todas las relaciones.
- `Post.channel` con valor por defecto `"general"`; `Project.status` y `SeniorApplication.status` son `String` con comentario (`// OPEN, IN_PROGRESS, COMPLETED`), no enum: se puede guardar cualquier texto.

Faltantes:

- **Cero `@@index` y cero `@@fulltext`** en todo el esquema. Las búsquedas por `contains`, el feed ordenado por `createdAt` y los listados por `userId`/`postId`/`channelId` no tienen índices propios (solo las PK/unique). Con pocos datos no se nota; con miles de posts sí.
- `User.email` es `String? @unique` (opcional): un usuario de GitHub sin email visible podría colisionar en `null` según el motor.
- `Notification.type` y `link` son `String?` sin enum ni relación: no hay `postId` ni `senderId`, por eso la app no puede navegar desde una notificación (ver I4).
- `Review.rating` es `Int` con comentario `// 1-5`, sin validación a nivel de esquema.
- El cliente generado vive en `src/generated-v4/client` (salida personalizada en el schema), está en `.gitignore` y se genera en `postinstall` con `prisma generate`. No hay `.env.example` en todo el repo.

### 2.4 API web (26 handlers)

| Método y ruta | Auth | Notas |
|---|---|---|
| `POST /api/auth/register` | — | **Acepta `role` del cliente (C2)** |
| `POST /api/auth/mobile-login` | — | JWT 30 días |
| `GET /api/auth/[...nextauth]` | — | NextAuth (GitHub + credenciales) |
| `GET /api/posts` | — (pública) | Pagina, límite máx. 50, `Cache-Control: s-maxage=10` |
| `POST /api/posts` | JWT móvil | Contenido 1–5000 |
| `POST /api/posts/[id]/like` | JWT móvil | Crea notificación `LIKE` |
| `POST /api/posts/[id]/bookmark` | JWT móvil | |
| `GET/POST /api/posts/[id]/comments` | GET pública / POST JWT | |
| `GET /api/search?q=` | — (pública) | `contains`, máx. 10+10 |
| `GET /api/users/[id]` | — (pública) | **Devuelve `email` de cualquier usuario** |
| `PUT /api/users/[id]` | JWT móvil + `decoded.id === id` | Bien |
| `GET/PUT /api/users/me` | JWT móvil | Bien |
| `POST/GET /api/users/[id]/follow` | JWT móvil | GET devuelve `{following: bool}` |
| `GET /api/mentorship` | JWT, salvo `?browse=true` (pública) | Lista seniors con `select` seguro |
| `POST /api/mentorship` | JWT + rol `JUNIOR` | |
| `PATCH /api/mentorship` | JWT + rol `SENIOR` | **No crea canal de chat (I5)** |
| `GET/POST /api/chat` | JWT móvil | POST verifica canal existente |
| `GET/POST /api/chat/[id]/messages` | JWT + miembro del canal | Bien |
| `GET/POST /api/notifications` | JWT móvil | POST solo acepta `{action: "mark-all-read"}` |
| `POST /api/notifications/[id]/read` | JWT + `userId === decoded.id` | Bien |
| `GET /api/matchmaking` | Sesión NextAuth | Cursor, límite 10 |

El middleware (`src/middleware.ts`) excluye `/api/*` de su `matcher`: **toda la protección de la API depende de que cada ruta verifique el token a mano**. La mayoría lo hace; las GET públicas son decisión de diseño, pero hay que ser consciente de ellas (ver I8).

### 2.5 Server actions web (30)

`admin.ts` (roles + `handleRequest`), `auth.ts` (logout), `chat.ts` (canales/mensajes, con chequeo de pertenencia), `collaboration.ts` (crear solicitud + pendientes), `follow.ts` (toggle con notificación), `interactions.ts` (like/bookmark/comentario), `mentorship.ts` (solo crear solicitud), `notifications.ts` (listar/marcar), `posts.ts` (crear/editar/eliminar con chequeo de autoría), `profile.ts`, `projects.ts` (**solo crear proyecto**), `register.ts`, `requests.ts` (responder mentoría/colaboración, **crea canal de chat al aceptar**), `search.ts`, `senior.ts` (solicitud SENIOR), `user.ts` (`updateUserRole`, ver C2).

### 2.6 App móvil (pantallas)

`(auth)/login`, `(auth)/register` (elige JUNIOR/SENIOR), `(tabs)/index` (feed con FlashList, scroll infinito y pull-to-refresh), `(tabs)/explore` (mentores), `(tabs)/mentorship` (solicitudes + explorar), `(tabs)/chat`, `(tabs)/profile`, `chat/[id]`, `mentor/[id]`, `post/[id]`, `profile/edit`, `search`, `notifications`, `roadmap`, `modal` (crear post). El `BASE_URL` sale de `EXPO_PUBLIC_API_URL` con fallback a `http://localhost:3000/api` (`lib/api.ts:4`).

## 3. Lo que está bien

- **El modelo de datos cubre el producto.** Mentoría con estados, colaboración con solicitudes, chat ligado a la aceptación, reviews de mentores, solicitudes SENIOR con revisión. No es un CRUD: hay flujo de negocio.
- **La autorización está bien en los caminos principales.** `deletePost`/`updatePost` verifican autoría (`src/actions/posts.ts:42,56`); el chat verifica pertenencia al canal en API y en actions (`src/app/api/chat/[id]/messages/route.ts:24-33`, `src/actions/chat.ts:37-44`); `PUT /api/users/[id]` verifica identidad (`route.ts:83-85`); la mentoría verifica roles en API y en actions (`createMentorshipRequest` solo JUNIOR, `src/actions/mentorship.ts:10`).
- **Los ratings de mentores son reales.** `src/app/mentors/page.tsx:15-24` promedia `reviewsReceived`; si no hay reviews, el promedio es 0. No queda `Math.random()` en el código.
- **Las estadísticas de la landing son reales.** `src/app/page.tsx:6-8` hace `prisma.user.count` / `prisma.post.count`. Por eso en producción se ven en 0: la base de datos está vacía, no es mock.
- **La paginación de la API está bien hecha** (`src/app/api/posts/route.ts:8-14,43-51`: página/límite saneados, máx. 50, `totalPages`, `hasMore`).
- **El feed de la app está bien construido**: `FlashList` + `onEndReached` + `RefreshControl` (`app/(tabs)/index.tsx:103-127`).
- **La app gestiona bien el token**: `SecureStore` (no `AsyncStorage`), interceptor que borra el token en 401 (`lib/api.ts:19-28`), chequeo de expiración al volver a primer plano (`context/AuthContext.tsx:55-76`).
- **El seed es completo y realista como datos de prueba** (300 usuarios, 600+ posts, follows, solicitudes), aunque peligroso si se corre fuera de desarrollo (ver C5).
- **Hay CI** (`.github/workflows/ci.yml`) con `npm ci` + lint + typecheck + build para web y app, con secretos solo de CI. Y el despliegue en Vercel funciona.

## 4. Hallazgos por severidad

### 4.1 Críticos — arreglar antes de invitar usuarios reales

#### C1. Los hashes de contraseña se envían al navegador

Varias páginas de servidor consultan `User` completo (sin `select`) y pasan el resultado a componentes de cliente, que Next.js serializa y envía al navegador. El campo `password` (hash bcrypt) viaja en ese JSON.

| Lugar | Evidencia |
|---|---|
| Mentores | `src/app/mentors/page.tsx:5-13` — `findMany` sin `select`, luego `...mentor` (línea 21) a `MentorsList` (cliente) |
| Admin | `src/app/admin/page.tsx:25-27` — `findMany` sin `select`; `AdminClient.tsx:9-11` tipa `users: User[]` (incluye `password`) |
| Feed | `src/app/feed/page.tsx:27-30` — comentarios con `include: { user: true }` |
| Perfil | `src/app/profile/[id]/page.tsx:16-46` — `include` con `junior: true`, `sender: true`, `author: true` en posts/likes/comentarios |

En contraste, las rutas de API sí lo hacen bien (por ejemplo `src/app/api/users/me/route.ts:21-38` con `select` explícito). **Arreglo:** poner `select` sin `password` en todas las consultas que terminan en un componente de cliente. Es el mismo patrón en los 4 sitios; una búsqueda de `include: { …: true }` sobre `User` los encuentra todos. Además: rota/considera comprometidas las contraseñas actuales si algún usuario real ya se registró, y borra los hashes del historial del cliente (no se pueden "desenviar").

#### C2. Cualquiera puede hacerse ADMIN (dos vías)

1. **Registro por API:** `src/app/api/auth/register/route.ts:7` lee `role` del cuerpo y `:34` hace `role: role || "JUNIOR"` sin validar. `role: "ADMIN"` es un valor válido del enum de Prisma, así que se crea un ADMIN. La app solo ofrece JUNIOR/SENIOR en su UI (`GroCodeApp/app/(auth)/register.tsx:14`), pero la API no lo comprueba.
2. **Server action:** `src/actions/user.ts:10-20` — `updateUserRole(role: Role)` solo exige estar logueado y actualiza **el propio** rol con el valor que se le pase, incluido `ADMIN`. El onboarding la llama solo con `JUNIOR`/`SENIOR` (`src/app/onboarding/page.tsx:34,58`), pero una server action es invocable directamente.

**Arreglo:** en el registro, forzar `role: "JUNIOR"` en servidor (o aceptar solo `JUNIOR | SENIOR` con lista blanca); en `updateUserRole`, aceptar solo `JUNIOR | SENIOR` y, mejor aún, permitirlo solo si el usuario aún no tiene rol / solo una vez. El cambio a `SENIOR` debe pasar siempre por `SeniorApplication` + aprobación de admin, nunca por autoasignación.

#### C3. Contraseñas sin validación mínima en el servidor

- Web (`src/actions/register.ts:6-27`): solo exige que email y password no estén vacíos. Sin longitud mínima, sin formato de email.
- API (`src/app/api/auth/register/route.ts:9-14`): igual.
- App (`GroCodeApp/app/(auth)/register.tsx:32`): pide 6 caracteres, pero eso es solo cliente; el servidor lo ignora.

El hash sí es correcto (`bcrypt.hash(password, 10)`). Pero con contraseñas de 1 carácter permitidas y sin *rate limiting* (ver I1), el registro y el login son vulnerables a fuerza bruta y a cuentas débiles. **Arreglo:** mínimo 8 caracteres + validación de email en servidor (en ambos registros), y *rate limiting* real en `/api/auth/*`.

#### C4. "Recuperar contraseña" es falso en producción

`src/app/auth/forgot-password/page.tsx:17-21` — el comentario lo dice: `// Simulate sending email (in production, this would call an API)`, luego `await new Promise(r => setTimeout(r, 1500))` y muestra "recibirás un email". No hay endpoint, no hay token de reseteo (el modelo `VerificationToken` de NextAuth existe pero no se usa para esto), no llega ningún correo. En producción esto engaña al usuario y deja cuentas bloqueadas sin vía de recuperación. **Arreglo:** o se implementa el flujo real (token + correo), o se quita la página y el enlace hasta tenerlo. El checklist 2.4 solo pedía "implementar el link", y el link existe; la función no.

#### C5. El seed crea 300 usuarios con la misma contraseña conocida

`GroCodeWebsite/prisma/seed.ts:157` — `bcrypt.hash("password123", 10)` para todos; `:166-167` crea 80 seniors y 220 juniors, 600+ posts, follows y solicitudes, con biografías inventadas ("Ex-Google", "Ex-Meta", "Ingeniera de datos en Spotify", "CTO de una fintech"…). El propio seed imprime al final: `Login: any email / password123` (`:366`).

Si ese seed se corre alguna vez contra la base de datos de producción, **cualquier persona puede entrar como cualquiera de esos 300 usuarios**, incluidos seniors falsos con reputación inventada. **Arreglo:** que el seed falle si `NODE_ENV === "production"` (o si `DATABASE_URL` apunta a producción), y que las contraseñas seed sean aleatorias por usuario. Además el email personal del fundador está hardcodeado en 4 archivos (`src/actions/admin.ts`, `src/app/admin/page.tsx`, `scripts/cleanup.ts`, `scripts/seed-data.ts`): pásalo a variable de entorno.

### 4.2 Importantes

#### I1. El rate limiting está marcado como hecho, pero no se usa en ninguna ruta (checklist 5.5 falsa)

Existe el código: `src/lib/rateLimit.ts` (ventana 60 s, máx. 60 peticiones por IP, con `Map` en memoria y limpieza cada 5 min) y `src/lib/withRateLimit.ts` (devuelve 429 + header `X-RateLimit-Remaining`). Pero **ninguna ruta ni action lo importa**: `grep withRateLimit` solo encuentra su propia definición. El checklist 5.5 está marcado `[x]` y el progreso 26/29 lo cuenta. Además el diseño en memoria no sirve con varias instancias en Vercel (cada instancia tiene su propio `Map`), y la IP se toma de `x-forwarded-for` sin procesar (puede traer lista de IPs). **Arreglo:** envolver al menos `POST /api/auth/*`, `POST /api/posts` y `GET /api/search` con `withRateLimit`, o usar el *rate limiting* de la plataforma; para producción multi-instancia, Upstash Redis (el mismo que pide la 5.4).

#### I2. La "búsqueda full-text" no es full-text (checklist 5.6 engañosa)

`src/actions/search.ts:9-27` y `src/app/api/search/route.ts:13-46` usan `contains` (LIKE `%q%`) sobre nombre, bio y contenido, con `take: 10`. No hay `@@fulltext` ni `@@index` en el esquema (sección 2.3). Funciona, pero es una búsqueda por subcadena, lenta al crecer y sin relevancia. El checklist la marca `[x]` como "full-text con Prisma". **Arreglo:** o se implementa `@@fulltext` en MySQL + `search` de Prisma, o se corrige el checklist a "búsqueda básica por contains (sin índice)".

#### I3. No existe editar/eliminar proyectos (checklist 4.4 falsa)

`src/actions/projects.ts` tiene una sola función: `createProject`. No hay `updateProject` ni `deleteProject`, ni UI para editar un proyecto. El checklist 4.4 está marcado `[x]`. **Arreglo:** añadir ambas actions con chequeo de `ownerId` (mismo patrón que `deletePost`/`updatePost`) y botones en la tarjeta de proyecto. Ojo: `ProjectCard.tsx:29` tiene `const isCollaborator = false // TODO: check if user is collaborator`, así que el botón "Postularme" no sabe si ya eres colaborador.

#### I4. La app llama a endpoints que no existen o con otra forma (contrato web/app roto en 3 puntos)

| Llamada de la app | Realidad en la web | Efecto |
|---|---|---|
| `app/notifications.tsx:69` — `POST /notifications/mark-all-read` | No existe esa sub-ruta. Existe `POST /api/notifications` con `{action: "mark-all-read"}` (`src/app/api/notifications/route.ts:35-58`) | "Marcar todo leído" da 404 en la app y muestra "No se pudieron marcar las notificaciones" |
| `app/mentor/[id].tsx:54` — `GET /users/:id/is-following` | No existe. Existe `GET /users/:id/follow`, que devuelve `{following: boolean}` | El `.catch(() => ({data: false}))` lo tapa: el estado de "siguiendo" siempre arranca mal |
| `app/mentor/[id].tsx:55` — `GET /mentorship?seniorId=X&status=PENDING` | La API ignora esos parámetros: solo entiende `?browse=true` o devuelve las solicitudes propias | `requestRes.data` es un array (vacío o no); `!![]` es `true`, así que `hasPendingRequest` puede quedar en `true` sin haber solicitud |

Además el modelo `Notification` no tiene `postId` ni `sender`, pero la app espera ambos (`app/notifications.tsx:14-21`): tocar una notificación nunca navega al post o al perfil. Y los tipos no coinciden: la web crea `"follow"` en minúscula (`src/actions/follow.ts:42`) y `"LIKE"`/`"FOLLOW"` en la API; la app espera mayúsculas para los iconos, así que las de la web caen en el icono por defecto. **Arreglo:** unificar en un solo contrato (ideal: tipar las respuestas de la API y compartir los tipos), corregir las 3 llamadas y añadir `postId`/`senderId` opcionales a `Notification`.

#### I5. Aceptar una mentoría desde la app no crea el chat (inconsistencia web/app)

- Web: `src/actions/requests.ts:25-42` — al aceptar crea el `ChatChannel` + mensaje de bienvenida. Bien.
- API móvil: `src/app/api/mentorship/route.ts:110-135` (PATCH) — solo hace `update({status})`. No crea canal ni mensaje. El senior acepta en la app y el junior no tiene dónde hablarle.
- Encima, el admin tiene una tercera vía (`src/actions/admin.ts:32-55` `handleRequest`) que cambia el estado sin crear chat tampoco.

**Arreglo:** extraer una función `acceptMentorshipRequest()` compartida por las tres vías, que actualice el estado y cree el canal (verificando que no exista ya, como hace `POST /api/chat`).

#### I6. `markAsRead` (server action) no verifica propiedad

`src/actions/notifications.ts:18-25` hace `update({where: {id}})` sin filtrar por `userId`. Cualquier usuario logueado puede marcar como leídas notificaciones de otro si conoce el id (son `cuid()`, no adivinables, pero el chequeo cuesta una línea). La ruta API equivalente sí lo hace bien (`src/app/api/notifications/[id]/read/route.ts:24-29`, `where: {id, userId}`). **Arreglo:** `where: {id, userId: session.user.id}` (y lo mismo en `markAsRead` de la app vía API, que ya está bien).

#### I7. El chat no es en tiempo real y traga los errores en silencio

- No hay Socket.io (pendiente 5.2 reconocido), pero tampoco hay *polling*: `ChatClient.tsx` solo carga mensajes al seleccionar un canal (`selectChannel`, `:31-41`) y el `useEffect` solo hace scroll (`:27-29`). Los mensajes del otro no llegan hasta recargar o re-seleccionar. La lista de canales vive en `useState(initialChannels)` y nunca se refresca.
- Los `catch {}` vacíos (`ChatClient.tsx:36-38, 54-56`) ocultan cualquier fallo de red/DB al usuario.
- Lo mismo en la app: `app/chat/[id].tsx` carga una vez; sin *polling* ni *refresh*.

**Arreglo:** como paso intermedio, *polling* cada 5–10 s o revalidación al enfocar; a medio plazo, Socket.io o Supabase Realtime (y entonces sí cerrar la 5.2).

#### I8. Hay datos personales expuestos en endpoints públicos

- `GET /api/users/[id]` no pide token y devuelve `email` de cualquier usuario (`src/app/api/users/[id]/route.ts:5-54`).
- `GET /api/search` no pide token y busca por nombre/bio de todos los usuarios.
- `GET /api/posts` no pide token (decisión de producto razonable para un feed público, pero que sea consciente).
- `GET /api/mentorship?browse=true` no pide token (lista seniors; aquí el `select` es seguro, sin email).

**Arreglo:** quitar `email` del `select` público (o pedir token para ver el perfil completo) y documentar qué endpoints son públicos a propósito. Con C1, el email expuesto + hash expuesto es una combinación mala.

#### I9. JWT móvil: 30 días sin revocación y secreto con `!`

`src/app/api/auth/mobile-login/route.ts:37-46` firma con `expiresIn: "30d"` y `process.env.MOBILE_JWT_SECRET!`. No hay lista de revocación ni *refresh token*: si roban un token, vale 30 días; el único "logout" es borrarlo del teléfono. Si `MOBILE_JWT_SECRET` no está definida, `jwt.sign`/`jwt.verify` fallan con 500 (el `!` lo oculta en tipos). Además la app decodifica el token con `atob()` manual (`context/AuthContext.tsx:66,84`) teniendo `jwt-decode` instalado y sin usar: en React Native `atob` no es un global garantizado; si falta, el `catch` cierra la sesión sin explicación. **Arreglo:** usar `jwt-decode`, validar el secreto al arrancar, y a medio plazo *refresh tokens* con expiración corta (15 min) + revocación.

#### I10. El CI no protege lo que cree proteger

- El lint de web en CI solo cubre `src/app/api src/auth src/lib src/middleware.ts next.config.ts` (`.github/workflows/ci.yml`). El lint completo (`npm run lint`) da **44 errores** en actions, componentes y páginas (sección 8). El CI puede estar en verde con el lint roto.
- El job web define `DATABASE_URL: mysql://ci:ci@127.0.0.1:3306/growcode` pero **no levanta ningún servicio MySQL**. El `build` necesita la base de datos (la landing hace `prisma.count` al prerenderizar, `src/app/page.tsx:6-8`). Si el build llega a esa fase sin MySQL, falla. Es probable que el CI web esté en rojo o que nunca se haya validado el build en CI.
- El `postinstall` (`prisma generate`) descarga los motores de Prisma; en redes inestables se cuelga o aborta (ver sección 8: en esta máquina abortó con `ECONNRESET`).

#### I11. No hay `.env.example` ni documentación de variables

El README raíz dice que la web "requires the environment variables documented by its deployment configuration", pero esa documentación no existe en el repo. Las variables reales, sacadas del código y del CI, son: `DATABASE_URL`, `AUTH_SECRET` / `NEXTAUTH_SECRET`, `GITHUB_ID`, `GITHUB_SECRET`, `MOBILE_JWT_SECRET` y, para la app, `EXPO_PUBLIC_API_URL`. Tampoco está en el repo la configuración de Vercel (el `vercel.json` de la raíz solo dice `{"framework": "nextjs"}`: el *root directory* `GroCodeWebsite` debe vivir solo en el dashboard). Un clon nuevo no puede arrancar sin adivinar esto. **Arreglo:** crear `.env.example` en web y app, y documentar el *root directory* en el README.

#### I12. Se pueden crear canales de chat duplicados al aceptar

`src/actions/requests.ts:27-42` (mentoría) y `:78-93` (colaboración) crean el canal sin comprobar si ya existe uno entre esas dos personas. `POST /api/chat` sí lo comprueba (`src/app/api/chat/route.ts:91-102`). Aceptar dos veces (doble clic, reintento, o vía admin) duplica el canal. **Arreglo:** buscar canal existente antes de crear, o unicidad a nivel de aplicación con transacción.

#### I13. El feed web carga todo sin paginación

`src/app/feed/page.tsx:10-40` hace `findMany` sin `take`/`skip` y trae **todos** los posts con todos sus comentarios (y con `user: true`, ver C1). La API sí pagina (máx. 50). Con el seed de 600 posts, el feed web ya es pesado; en producción, más. **Arreglo:** paginar igual que la API o usar el endpoint `/api/posts` con cursor.

### 4.3 Menores

- **M1.** Nombres de paquete genéricos: `"tmp-app"` (`GroCodeWebsite/package.json`) y `"my-app"` (`GroCodeApp/package.json`). Cambiar a `grocode-web` / `grocode-app`.
- **M2.** `GroCodeWebsite/debug-db.js` importa `./src/generated-v2/client` (roto; el actual es v4). Borrar o actualizar.
- **M3.** Los enlaces sociales del footer apuntan a `github.com/grocode`, `x.com/grocode` y `hola@grocode.dev` (`src/components/landing/HomeClient.tsx:216-224`) sin verificar que existan. La checklist 2.7 ("actualizar URLs") se marcó hecha, pero no hay forma de saber si son las correctas.
- **M4.** Siete páginas son solo `PlaceholderPage`: Blog, Docs, Términos, Privacidad, Cookies, Changelog, API Reference (`src/app/blog/page.tsx` y similares). Está bien como placeholder, pero en producción se ven vacías; la 2.3 no debería contarse como "contenido".
- **M5.** `any` por todas partes: 28 usos en web y 22 en app (`: any`, `as any`), incluidos `mentors: any[]`, `channels: any[]`, `post: any`. Es la causa principal de los 44 errores de lint y de 10 errores de typecheck (TS7006).
- **M6.** `console.error` en 28 sitios web (casi todos en `catch` de API: aceptable, pero sin sistema de logs) y 14 `console.*` en la app; la app usa `Alert.alert` 21 veces (la checklist 6.1 de "reemplazar alert por toast" solo se aplicó a la web).
- **M7.** 23 warnings de `<img>` en vez de `next/image` y 4 errores de comillas sin escapar en JSX (`ProfileRequests.tsx:62,102`).
- **M8.** Validación desigual de posts: la web exige mínimo 10 caracteres (`src/actions/posts.ts:19`), la API 1–5000 (`src/app/api/posts/route.ts:83`); `resourceUrl` se acepta como cualquier string sin validar que sea URL; `channel` no tiene lista blanca.
- **M9.** `Project.status` y `SeniorApplication.status` son `String` libres (ver 2.3); deberían ser enum.
- **M10.** Sin tests (ver 2.2). Al menos un test por cada server action crítica (registro, roles, aceptación de mentoría) evitaría regresiones como C2.
- **M11.** `src/app/profile/[id]/page.tsx:64` calcula `followingCount` y no lo usa (warning de lint). Pequeño, pero indica código sin repasar.
- **M12.** La app tiene `roadmap.tsx` y la web `/roadmap`: el roadmap es contenido estático con enlaces a crear posts; no hay progreso por usuario ni validación de mentores (está bien como MVP, pero no prometer "rutas guiadas personalizadas" en la landing hasta tenerlo).

## 5. Verificación de checklists contra el código

Leyenda: ✅ verificado en código · ⚠️ parcial / dudoso · ❌ no está hecho aunque se marcó.

### 5.1 CHECKLIST.md (web) — dice 26/29

| Ítem | Estado | Evidencia |
|---|---|---|
| 1.1 Notificaciones reales | ✅ | `NotificationPanel.tsx:7,27` usa `getNotifications()` |
| 1.2 Página notificaciones con Prisma | ✅ | `src/app/notifications/page.tsx:7,34` |
| 1.3 Ratings reales de mentores | ✅ | `src/app/mentors/page.tsx:15-24`, promedio de reviews |
| 1.4 Seguidores reales | ✅ | `src/app/profile/[id]/page.tsx:60-64` `prisma.follow.count()` |
| 1.5 Stats reales en landing | ✅ | `src/app/page.tsx:6-8` |
| 2.1 Botón "Postularme" | ✅ | `ProjectCard.tsx` → `createCollaborationRequest` |
| 2.2 Dropdown editar/eliminar post | ✅ | `PostCard.tsx:134-158`, actions `deletePost`/`updatePost` |
| 2.3 Páginas placeholder footer | ⚠️ | Existen, pero son `PlaceholderPage` vacías (M4) |
| 2.4 Link "¿Olvidaste tu contraseña?" | ⚠️ | El link existe; la función es simulada (C4) |
| 2.5 Spans legales a páginas reales | ⚠️ | Apuntan a `/terms` etc., que son placeholders |
| 2.6 Roadmap "Discutir" | ✅ | `src/app/roadmap/page.tsx:102,155-156` abre crear post |
| 2.7 URLs redes sociales | ⚠️ | Apuntan a `grocode` en GitHub/X; sin verificar |
| 3.1 `applySenior` + tabla | ✅ | `src/actions/senior.ts:7-46` |
| 3.2 Sorting por categorías en feed | ✅ | `FeedClient.tsx:46-48` filtra por canal |
| 3.3 Búsqueda con Prisma `contains` | ✅ | `src/actions/search.ts:9-27` |
| 4.1 Follow/Unfollow | ✅ | `src/actions/follow.ts:7-51` + botón |
| 4.2 Chat /mensajes | ✅ | `/chat` + `src/actions/chat.ts` |
| 4.3 Editar/eliminar posts | ✅ | `src/actions/posts.ts:36-69` |
| 4.4 Editar/eliminar proyectos | ❌ | Solo existe `createProject` (I3) |
| 4.5 Chat al aceptar colaboración | ✅ | `src/actions/requests.ts:66-93` crea canal |
| 5.1 Uploads (MinIO) | ❌ pendiente | Reconocido en la checklist; sin código |
| 5.2 Tiempo real (Socket.io) | ❌ pendiente | Reconocido; sin código ni polling (I7) |
| 5.3 Push (VAPID) | ❌ pendiente | Reconocido; sin código |
| 5.4 Caché (Redis) | ❌ pendiente | Reconocido; sin código (salvo `Cache-Control` en `GET /api/posts`) |
| 5.5 Rate limiting | ❌ **falsa** | Código existe, uso cero (I1) |
| 5.6 Búsqueda full-text | ⚠️ | Existe búsqueda, pero es `contains`, no full-text (I2) |
| 6.1 `alert()` → toast | ✅ (web) | 0 `alert(` en `GroCodeWebsite/src`; sonner en uso |
| 6.2 Quitar `console.log/error` | ⚠️ | 0 `console.log`, pero 28 `console.error` siguen; la propia checklist dice "parcial" |
| 6.3 Framer Motion en landing | ⚠️ | Se usa `motion` en la landing; no se verificó el render |

**Recuento honesto web: 18 ✅ + 6 ⚠️ + 5 ❌ (de 29). Contando solo ✅ como hechas: 18/29; contando ⚠️ como medias: ~21/29. No 26/29.**

### 5.2 CHECKLIST_APP.md (app) — dice 24/24

| Ítem | Estado | Evidencia |
|---|---|---|
| 1.1 `BASE_URL` por entorno | ✅ | `lib/api.ts:4`, con fallback a localhost |
| 1.2 Auto-logout en 401 | ✅ | Interceptor `lib/api.ts:19-28` borra token y usuario |
| 1.3 Errores con Alert/Toast | ⚠️ | Sí hay Alert, pero también errores tragados con `console.error` |
| 1.4 Validación email/password en registro | ✅ | `app/(auth)/register.tsx:21-34` |
| 1.5 Token expirado | ✅ | `AuthContext.tsx:55-76` (con el matiz de `atob`, I9) |
| 2.1 Likes persistidos | ✅ | `components/PostCard.tsx:86` `POST /posts/:id/like` |
| 2.2 Bookmarks persistidos | ✅ | `POST /posts/:id/bookmark` |
| 2.3 Comentarios al tocar comment | ✅ | `PostCard.tsx:117` → `/post/:id` |
| 2.4 Corregir `resourceUrl` | ⚠️ | No se auditó el render línea por línea; el campo se trata como enlace |
| 2.5 Feed con scroll infinito | ✅ | `app/(tabs)/index.tsx:103-127` |
| 3.1 Perfil de mentor | ✅ | `app/mentor/[id].tsx` existe |
| 3.2 Comentarios del post | ✅ | `app/post/[id].tsx` existe |
| 3.3 Editar perfil | ✅ | `app/profile/edit.tsx` existe |
| 3.4 Buscar | ✅ | `app/search.tsx` existe |
| 3.5 Tarjeta mentor → perfil | ✅ | `app/(tabs)/mentorship.tsx` navega a `/mentor/:id` |
| 4.1 Chat con API real | ✅ | `app/(tabs)/chat.tsx:43` `GET /chat` |
| 4.2 Notificaciones con API real | ⚠️ | GET real, pero "marcar todo" roto (I4) |
| 4.3 Pull-to-refresh en mentoría | ❌ | `app/(tabs)/mentorship.tsx` no tiene `RefreshControl` |
| 4.4 Infinite scroll en mentoría | ❌ | Sin `onEndReached` en `mentorship.tsx` |
| 5.1–5.5 Endpoints | ⚠️ | Existen todos, pero la app no usa `GET /users/:id/follow` (usa `/is-following`, inexistente) |
| 6.1 Hook `useKeyboard` | ✅ | `hooks/useKeyboard.ts` existe (uso en pantallas no verificado) |
| 6.2 Empty states | ✅ | `ListEmptyComponent` en feed, mentoría, notificaciones… |
| 6.3 Loading states | ✅ | `ActivityIndicator` en las pantallas |
| 7.1 Endpoint `/api/chat/channels` | ⚠️ | Existe como `GET /api/chat` (no `/chat/channels`); la app usa el correcto |
| 7.2 Endpoint `/api/chat/[id]/messages` | ✅ | Existe |
| 7.3 Endpoint `/api/notifications` | ✅ | Existe |
| 7.4 Endpoint `/api/search` | ✅ | Existe |
| 8.1 TypeScript compile | ✅ (app) | `tsc --noEmit` exit 0 (ver §8) |
| 8.2 Actualizar checklist | ✅ | El archivo existe y está marcado |

**Recuento honesto app: 19 ✅ + 4 ⚠️ + 2 ❌ (de 24). No 24/24.**

## 6. Seguridad y rendimiento (resumen)

- **Autenticación:** dos sistemas paralelos (sesión NextAuth web + JWT móvil 30 días). El web es el estándar; el móvil es casero: sin refresh, sin revocación, secreto con `!`. Unificar a futuro o, mínimo, acortar expiración y validar secreto al arrancar.
- **Autorización:** buena en los flujos principales, rota en los dos puntos de C2 y en `markAsRead` (I6). Regla de oro que falta: **ningún dato que venga del cliente decide permisos** (rol, `userId`, propiedad).
- **Inyección:** no se encontró SQL injection (todo pasa por Prisma parametrizado) ni `dangerouslySetInnerHTML`. El riesgo es XSS almacenado vía contenido de posts/comentarios si algún día se renderiza HTML: hoy se renderiza como texto, bien.
- **Secretos:** no hay secretos hardcodeados en el código (grep sin resultados salvo el email del fundador y `password123` del seed). No hay `.env` commiteado. Bien.
- **Dependencias:** no se pudo correr `npm audit` de forma concluyente en esta revisión (la instalación fue inestable). Aviso: `npm ci` de la app muestra `glob@7.2.3` deprecado con vulnerabilidades publicadas (dependencia transitiva de Expo). Correr `npm audit` en una máquina con red estable y actualizar.
- **Rendimiento:** feed web sin paginar (I13), cero índices (2.3), `GET /api/posts` con `s-maxage=10` como único caché, imágenes con `<img>` sin optimizar, y `ChatClient` sin *polling*. Nada de esto es grave con 0 usuarios; todo es grave con 10.000.
- **Privacidad:** el email del fundador está en 4 archivos públicos del repo; los emails de usuarios se devuelven en `GET /api/users/[id]` sin auth; el seed inventa identidades de empresas reales (Google, Meta, Spotify) como biografías de usuarios falsos.

## 7. Sitio desplegado (https://grocode.vercel.app/)

Revisado solo con lectura de página pública, sin crear cuenta. Fecha de la revisión: 6-nov-2026.

| Ruta | Qué se observó |
|---|---|
| `/` (landing) | Carga bien. "Beta v1.0 — Open for developers", video, logos claro/oscuro, secciones de recursos/mentoría/roadmap. **Estadísticas reales en 0**: "0+ Mentores verificados", "0+ Recursos compartidos", "Únete a más de 0 desarrolladores". Coherente con una DB vacía, no con mock. |
| `/auth/signin` | Renderiza "Bienvenido de nuevo / Ingresa tus credenciales para acceder". Formulario en cliente (el crawler solo ve el encabezado). |
| `/auth/register` | Renderiza "Crea tu cuenta / Únete a la comunidad de GroCode". |
| `/feed`, `/roadmap`, `/mentors`, `/chat`, `/apply-senior` | **Redirigen a `/auth/signin`** (middleware funcionando en producción). |
| `/api/posts?limit=5` | Responde JSON público y correcto: `{"posts":[],"pagination":{"page":1,"limit":5,"total":0,"totalPages":0,"hasMore":false}}`. **Producción tiene 0 posts.** |
| `/api/search?q=react` | Responde `{"users":[],"posts":[]}` sin autenticación. **Producción tiene 0 usuarios/post visibles por búsqueda.** |
| Feed, perfiles, mentoría, proyectos, chat, notificaciones (tras login) | **No verificados en producción**: requieren cuenta y no se creó ninguna, por instrucción. |

**¿El deploy coincide con `main`?** Sí, en todo lo observable: mismo middleware (redirige lo privado), mismas rutas, misma landing con contadores reales en 0 y misma API pública con paginación. No se vieron errores 500 en las páginas públicas. No se midieron tiempos de carga (el crawler no da *timings* fiables).

**Lectura:** el despliegue funciona como escaparate y login, pero la comunidad está vacía. Si el seed de 300 usuarios se corrió alguna vez en local, **no** se corrió en producción (o se limpió después): no hay ni un post ni un usuario visible. Antes de invitar gente, decide si producción arranca vacía (recomendado) o con contenido inicial real, nunca con el seed actual (C5).

## 8. Verificaciones ejecutadas (resultados reales)

Entorno: Node v24.22.1, npm 10.9.4, clon en `~/workspace/grocode-review/GroCode`, commit `62eb0f8`.

| Verificación | Resultado |
|---|---|
| `git clone` + `git log` | ✅ HEAD `62eb0f8f276c4d541ee2a3173974b5e5c0844120`, coincide con GitHub |
| Web `npm ci --ignore-scripts` | ✅ exit 0, 446 paquetes en 18 s (con caché) |
| Web `npm install` (1er intento) | ❌ exit 1 — `ECONNRESET` del registro npm (red inestable) |
| Web `npm install` (2º intento) | ⚠️ se atascó >10 min en `postinstall` (`prisma -v` colgado, ~0 s de CPU); se canceló |
| App `npm ci --ignore-scripts` | ✅ exit 0, 981 paquetes en 30 s |
| `prisma generate` (3 intentos: normal, `--no-engine`, con telemetría off) | ❌ **Bloqueado por red**: `Error: aborted … code: 'ECONNRESET'`; `prisma --version` aborta igual. Sin cliente generado en `src/generated-v4/` |
| Web `npm run lint` (completo) | ❌ **exit 1 — 89 problemas (44 errores, 45 warnings)**. Top: 35 `no-explicit-any`, 23 `no-img-element`, 16 `no-unused-vars`, 4 `no-unescaped-entities`, 3 `set-state-in-effect` |
| Web `npm run typecheck` | ❌ **exit 2 — 22 errores**: 12 × `TS2307 Cannot find module '@/generated-v4/client'` (bloqueo de entorno) + 10 × `TS7006 Parameter implicitly has an 'any' type` (reales: `mentors/page.tsx:15,18`, `profile/[id]/page.tsx:145-146`, `PostCard.tsx:42-43,280`, `ProjectCard.tsx:77`, `collaboration.ts:19`) |
| Web `npm run build` | ❌ **exit 1 — `Module not found: Can't resolve '@/generated-v4/client'`** (`src/lib/prisma.ts:1`). No llegó a compilar rutas: sin cliente Prisma no hay build posible en esta máquina |
| App `npm run lint` (`expo lint`) | ✅ **exit 0 — 26 warnings, 0 errores** (unused vars, `Array<T>`, dependencias de `useEffect`) |
| App `npm run typecheck` | ✅ **exit 0 — `tsc --noEmit` limpio** |
| App `npm run build` | No aplica (Expo no tiene `build` en `package.json`; el CI solo hace lint + typecheck para la app) |
| `npm audit` | No concluyente en esta máquina por la red inestable; pendiente en red estable |

Nota sobre el CI: el lint que corre en GitHub Actions para la web es parcial (`npx eslint src/app/api src/auth src/lib src/middleware.ts next.config.ts`), así que el CI no ve los 44 errores del lint completo. Y el job web no levanta MySQL aunque define `DATABASE_URL` local (ver I10).

## 9. Plan priorizado de próximos pasos

### Día 1 — Seguridad (no negociable antes de usuarios reales)

1. **C1 — `select` sin `password` en 4 archivos:** `src/app/mentors/page.tsx`, `src/app/admin/page.tsx`, `src/app/feed/page.tsx` (comentarios), `src/app/profile/[id]/page.tsx`. Busca además cualquier otro `include: { user: true }`.
2. **C2 — Cerrar la escalada a ADMIN:** en `src/app/api/auth/register/route.ts` forzar `role: "JUNIOR"` (o lista blanca `JUNIOR | SENIOR`); en `src/actions/user.ts` aceptar solo `JUNIOR | SENIOR` y solo si el usuario aún no eligió rol.
3. **C3 — Validación de contraseña en servidor:** mínimo 8 caracteres + email válido en `src/actions/register.ts` y `src/app/api/auth/register/route.ts`.
4. **C5 — Proteger el seed:** `prisma/seed.ts` debe fallar si `NODE_ENV === "production"`; contraseñas aleatorias por usuario; sacar el email del fundador a `FOUNDER_EMAIL` en `.env` (4 archivos).
5. **C4 — Recuperar contraseña:** implementar el flujo real o quitar la página y el enlace hasta tenerlo.

### Semana 1 — Que lo que dice el checklist sea verdad

6. **I1 — Rate limiting real:** aplicar `withRateLimit` en `POST /api/auth/*`, `POST /api/posts`, `GET /api/search`; corregir la 5.5 o marcarla pendiente.
7. **I3 — Editar/eliminar proyectos:** añadir `updateProject`/`deleteProject` en `src/actions/projects.ts` con chequeo de `ownerId` + UI en `ProjectCard.tsx` (y quitar el `TODO` de `isCollaborator`).
8. **I4 — Contrato web/app:** corregir `app/notifications.tsx:69` → `POST /notifications` con `{action: "mark-all-read"}`; `app/mentor/[id].tsx:54` → `GET /users/:id/follow`; reescribir la lógica de solicitud pendiente (la API no filtra por `seniorId`/`status`); añadir `postId`/`senderId` a `Notification` y unificar los tipos (`"LIKE"`/`"FOLLOW"`).
9. **I5 — Chat al aceptar desde la app:** que `PATCH /api/mentorship` cree el canal como `src/actions/requests.ts`; extraer la lógica compartida.
10. **I6 — `markAsRead` con `userId`** en `src/actions/notifications.ts:18-25`.
11. **Checklists:** corregir 5.5, 5.6, 4.4 (web) y 4.3, 4.4 (app) a su estado real; a partir de ahora, cada `[x]` con el archivo que lo prueba.

### Semana 2 — Calidad y reproducibilidad

12. **Lint/typecheck web a cero:** arreglar los 35 `any` (tipos `PostWithAuthor`, `ChannelWithUsers`…), los 10 TS7006 y las comillas sin escapar; ampliar el lint del CI a todo `src/` (`.github/workflows/ci.yml`).
13. **CI con MySQL real:** añadir `services: mysql:8` al job web o hacer el build con `prisma db push` a una DB de CI; si no, el `build` de CI es teatro.
14. **`.env.example`** en web y app + documentar `DATABASE_URL`, `AUTH_SECRET`, `GITHUB_ID/SECRET`, `MOBILE_JWT_SECRET`, `EXPO_PUBLIC_API_URL` y el *root directory* de Vercel en el README.
15. **Renombrar paquetes** (`tmp-app` → `grocode-web`, `my-app` → `grocode-app`) y borrar/actualizar `debug-db.js` (M2).
16. **Tests mínimos:** al menos registro (rechaza `role: ADMIN`), `updateUserRole` (rechaza `ADMIN`), aceptar mentoría (crea canal una sola vez) y `markAsRead` (no toca notificaciones ajenas). Sin tests, C2 vuelve en el próximo cambio.
17. **I13 + índices:** paginar `src/app/feed/page.tsx` y añadir `@@index([createdAt])` en `Post`, `@@index([channel])`, `@@index([userId])` en `Notification`/`ChatMessage`, y `@@fulltext` si se quiere la 5.6 de verdad.

### Después — Producto (cuando lo anterior esté)

18. **I7 — Chat en vivo:** *polling* corto como parche, Socket.io o Realtime después; quitar los `catch {}` silenciosos.
19. **Uploads (5.1):** antes que MinIO propio, valora Supabase Storage o Vercel Blob: menos infraestructura para un MVP.
20. **Push (5.3) y caché (5.4):** con Redis de Upstash se cubren caché y *rate limiting* multi-instancia a la vez.
21. **Contenido real en producción:** decide el lanzamiento con 0 usuarios y un grupo piloto (tu universidad, por ejemplo) en vez de seed falso; las bios "Ex-Google" inventadas dañan la confianza si alguien las ve.
22. **Páginas legales con contenido real** (Términos, Privacidad, Cookies) antes de pedir datos a usuarios: hoy son placeholders.

---

*Fin del informe. Archivos de evidencia: logs de verificación en `/tmp/web-lint.log`, `/tmp/web-typecheck.log`, `/tmp/web-build.log`, `/tmp/app-lint.log`, `/tmp/app-typecheck.log`, `/tmp/web-ci.log`, `/tmp/app-ci.log` (esta máquina). El clon de solo lectura quedó en `~/workspace/grocode-review/GroCode/`.*
