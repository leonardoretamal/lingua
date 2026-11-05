# Stack técnico de Lingua

Inventario del repositorio. Responde a la Sección 0 de la guía de setup: se registra lo que existe, no lo que se recomienda.
Se actualiza cuando cambia el stack, una dependencia crítica, la infraestructura, las skills o los agentes.
Última revisión: 01/11/2026.

## Visión general

App web de aprendizaje de idiomas con IA, monolingüe en español, con coreano como primer idioma de destino. Monorepo con pnpm workspaces y Turborepo. Frontend y backend viven en Next.js 15 con App Router; los endpoints son API Routes y no hay servidor separado.

## Frontend

- Framework: Next.js 15 (App Router), React y TypeScript estricto.
- Estilos: Tailwind CSS v4 sin `tailwind.config.ts`, tokens en `packages/ui/src/styles/globals.css` y mapeo en `@theme inline`.
- Componentes: shadcn/ui estilo base-nova sobre primitivas de Base UI, en `packages/ui`.
- Estado de URL: nuqs. Estado global: Zustand.
- Animaciones: Motion.
- Tipografía: Fontsource (Inter, Noto Sans KR y Fraunces para display).

## Backend

- Runtime: Next.js API Routes (Node) dentro de `apps/web/app/api`.
- Validación: Zod en el punto de entrada.
- Wrapper de errores: `withErrorHandler`, que estandariza la respuesta y captura en Sentry.
- Rate limiting: en memoria por usuario.
- CORS: orígenes explícitos.
- Logger: Pino desde el 01/11/2026, a través de `apps/web/lib/registro.ts`.
- No hay NestJS, Fastify, Express, FastAPI ni servidor aparte.

## Base de datos

- PostgreSQL en Supabase, con Drizzle ORM.
- Migraciones con drizzle-kit, numeradas y versionadas.
- Seeds en JSON validados con Zod.
- La base de desarrollo y la de producción son la misma instancia compartida de Supabase. Los E2E también la usan.

## Autenticación y cifrado

- Better Auth sobre Drizzle, con sesión por cookie y tablas propias (users, sessions, accounts, verifications).
- Contraseñas con el hashing que provee Better Auth (scrypt de Better Auth, nunca MD5 ni SHA1).
- Middleware de rutas para las páginas privadas.
- Verificación de correo: pendiente en el producto (ver `estado.md`).

## Pruebas y verificación

- Scripts de verificación con Node, sin framework de test adicional: `pnpm --filter @lingua/web test` corre pronunciación, chat, llamada, diario, progreso, niveles, emparejar, voz, IA y seeds.
- Cobertura: c8 sobre `lib/**/*.ts` con `pnpm --filter @lingua/web test:cobertura`.
- E2E: Playwright 1.63, 7 tests en `apps/web/e2e`, a demanda (no en cada push).
- Navegador para verificación manual: MCP de Playwright, ventana visible por WSLg.
- Validación de contenido: `pnpm --filter @lingua/db validar:contenido`.

## IA y voz

- SDK: `ai` con `@ai-sdk/deepseek` (usado como cliente compatible con OpenAI para NVIDIA), `@ai-sdk/google` y `@ai-sdk/groq`.
- Cascada: Groq GPT OSS 120B como principal de conversación, Gemini 3.6 Flash, Vercel AI Gateway con Gemini 2.5 Flash y NVIDIA NIM (Nemotron 3 Super 120B) como último respaldo. Detalle en `docs/producto/plataforma.md`.
- STT: Cohere Transcribe con respaldo a Web Speech API.
- TTS: solo la voz del navegador. La ruta `/api/tts` existe pero el cliente no la consume.
- Caché: tabla `ai_cache`. Trazabilidad: tabla `ai_logs`.

## Analítica y observabilidad

- Eventos propios en `analytics_events` con helper `lib/analytics.ts`.
- Sentry para errores de servidor, edge, cliente y build (`@sentry/nextjs`), sin DSN obligatorio.
- Logs estructurados en JSON con nivel, evento, traceId, ruta y duración.

## Infraestructura y despliegue

- Frontend y backend: Vercel, proyecto `leonardoretamals-projects/lingua-learn`, Root Directory `apps/web`, Node 24 en el build.
- Dominio: https://lingua-learn-lang.vercel.app, registrado en Production y siguiendo el último despliegue.
- Cron de recordatorios: programador externo (cron-job.org) que llama `/api/cron/recordatorios` con `Authorization: Bearer $CRON_SECRET`.
- Contenedores: no se usan. No hay Docker ni docker-compose en el repositorio.
- CDN: la de Vercel.
- Correo transaccional: no implementado (la verificación por correo está pendiente).
- HTTPS: forzado por Vercel en producción. En local es http, y por eso el subject de VAPID cae al dominio público.
- Backups: Supabase tiene respaldos del proveedor, pero no hay política documentada de retención ni una restauración probada. Queda como pendiente del checklist de lanzamiento.

### Servicios que no se usan

Se registran para que la ausencia sea una decisión y no un olvido: caché externa (Redis o Memcached), colas o mensajería, almacenamiento de archivos, CDN propia, SMS, correo transaccional, contenedores y orquestación. La app no los necesita hoy.

## Tipo de proyecto

Personal privado, sin equipo ni cliente. Consecuencia directa: no se implementa CI en la nube porque los minutos de un repositorio privado generan costos. La verificación vive en los ganchos locales. Si el proyecto deja de ser personal, se revisa la decisión y se aplica el catálogo de jobs de `reglas-git.md`.

## Estrategia de listados

- La paginación se resuelve en la base de datos, nunca en memoria.
- Gramática: paginación por offset, 9 reglas por página, con el total calculado con `count()` en la misma consulta.
- Diario y registros de IA: paginación por cursor.
- Búsqueda y filtros con `WHERE` e `ilike`, con parámetros vinculados y escape de comodines.
- Orden con lista blanca: nivel CEFR, orden y nombre.
- Búsqueda, filtro y página viven en la URL con nuqs.
- El frontend muestra el rango y la página actual.
- Índices en las columnas de filtro y orden de las consultas críticas.
- Ninguna vista carga la colección completa para filtrar en el cliente.

## Persistencia del lado del cliente

- `sessionStorage`: solo la posición de scroll por ruta, para restaurarla al retroceder. No es información sensible.
- `nuqs`: usa la URL para búsqueda, filtro, página y tema.
- No hay tokens, credenciales ni datos personales en `localStorage`, `sessionStorage` ni `IndexedDB`.
- La sesión de Better Auth vive en una cookie httpOnly.

## Infraestructura local de pruebas

- `pnpm dev` en http://localhost:3000, con el `.env` de la raíz.
- Base de datos: la misma instancia de Supabase que producción. Los datos de prueba se borran al terminar.
- Contenido de prueba: seeds con `pnpm db:seed`, validados antes con `validar:contenido`.
- E2E: Playwright con un usuario fijo de prueba.
- No hay Docker ni servicios auxiliares que levantar.

## Estado de lanzamiento

- Producción activa en Vercel, en uso personal.
- No hay staging.
- El checklist previo a cada despliegue está en `checklist-lanzamiento.md`.

## CI y ganchos

- Sin CI en la nube desde el 01/11/2026. La verificación es local con los ganchos de git.
- `pre-commit`: lint-staged (prettier sobre lo preparado), typecheck y lint.
- `pre-push`: typecheck, lint, build y test.
- Motivo de la decisión: en proyectos personales privados el CI en la nube genera costos. Si en el futuro se retoma, debe correr solo en pull_request y nunca en cada push.

## Secretos

- Variables de entorno en `.env` (no versionado) y panel de Vercel para producción.
- `.env.example` en la raíz y un `.env.example` por paquete que consume variables (`apps/web` y `packages/db`).
- No se usa Infisical ni ningún gestor externo de secretos.
- Valores de producción solo en el panel de Vercel; nunca en el repositorio, un PR o un issue.

## Ramas y flujo

- Rama principal y única: `main`.
- No existen `dev`, `staging` ni `release/*`, y está prohibido crearlas por iniciativa propia.
- Convención de nombres para trabajo con issues: `feat/`, `fix/`, `docs/`, `chore/`, `refactor/` o `test/`, más un slug corto y el número de issue.
- Merge: lo hace la persona responsable desde VS Code. El agente no commitea ni pushea de forma autónoma.
- Política de merge: merge commit local, sin squash automático definido.

## Uso de IA en el desarrollo

- Skills instaladas: `antislop`, `antislop-ui`, `antislop-copywriting`, `antislop-human`, `antislop-layoutmobile` y `antislop-code` (repositorio `miqdadbadjuber/anti-slop`).
- Agentes de cierre: `security-auditor` cuando se pide, más `reviewer` o `tester` si la tarea lo requiere.
- Herramientas opcionales del entorno: ruflo y claude-flow (hay `.claude/` y `.claude-flow/` en la raíz), graphify y headroom, solo si la sesión los ofrece.
- El repositorio no ejecuta `npx autoskill` porque ya tiene skills propias.

## Internacionalización e idioma

- No hay i18n. Lingua es monolingüe en español (decisión del 01/11/2026).
- El contenido pedagógico combina español y coreano dentro de los seeds; los textos de interfaz están escritos en español directamente en los componentes.
- Idioma del repositorio: español, incluidos identificadores, tablas, columnas y rutas. Es una excepción documentada en `reglas-idioma.md`.

## Cookies, SEO y legal

- Cookies: solo las de sesión de Better Auth, primeras y necesarias. No hay banner de consentimiento ni cookies de terceros.
- SEO: la app es de uso personal y las páginas privadas no se indexan. Hay metadata en el layout y manifest PWA. No hay sitemap ni robots.txt propios.
- Legal: no hay aviso legal, política de privacidad ni registro de aceptación. Queda en el checklist de lanzamiento como pendiente.
- Accesibilidad: contraste WCAG AA verificado en la paleta de los tres modos, foco visible, navegación por teclado.

## Monorepo

```
lingua/
├── apps/
│   └── web/                    Next.js 15 (frontend + API routes)
│       ├── app/                App Router
│       ├── components/         Componentes de la app
│       ├── lib/                Utilidades, entorno validado, logger
│       ├── e2e/                Playwright
│       └── next.config.ts
├── packages/
│   ├── db/                     Drizzle, esquema, migraciones, seeds
│   ├── ui/                     Componentes shadcn/ui compartidos
│   ├── config/                 theme, languages, fonts
│   └── types/                  Tipos compartidos
├── docs/
│   ├── agentes/                Documentos del agente (este árbol)
│   └── producto/               Estado, roadmap, contenido, plataforma
├── .github/                    Plantillas de PR e issues
├── .husky/                     Ganchos pre-commit y pre-push
├── AGENTS.md                   Índice maestro
├── BITACORA.md                 Bitácora del trabajo
├── design.md                   Fuente de verdad visual
└── turbo.json
```

Los paquetes se consumen como TypeScript fuente: no tienen build propio y Next los transpila con `transpilePackages`.

## Arquitectura

Arquitectura vigente: Next.js App Router con separación por capas de la propia app (rutas, componentes, `lib` de dominio y paquetes compartidos). El dominio vive en `packages/db` (esquema, validación, seeds), `packages/config` (datos de idiomas, tema y fases) y `apps/web/lib` (progreso, IA, panel, voz).

Arquitectura Hexagonal (Ports and Adapters) no aplica a este repositorio. No se migra: la recomendación de la guía aplica a proyectos nuevos y aquí ya existe una estructura estable y verificada. Si en el futuro se extrae la lógica de progreso a un paquete propio, se puede evaluar separar dominio de adaptadores dentro de ese paquete.

Event-Driven y Server-Side Events no se usan. El envío de recordatorios es un cron que corre fuera de la app.

## Variables de entorno

Validación con Zod en `apps/web/lib/entorno.ts` (solo servidor) y `apps/web/lib/entorno-publico.ts` (público). La validación es perezosa para no romper el build sin secretos; se dispara al primer uso.

| Variable                      | Ámbito  | Uso                               |
| ----------------------------- | ------- | --------------------------------- |
| DATABASE_URL                  | secreto | Drizzle y Supabase                |
| BETTER_AUTH_SECRET            | secreto | Better Auth                       |
| BETTER_AUTH_URL               | secreto | Better Auth                       |
| NVIDIA_API_KEY                | secreto | NVIDIA NIM (último respaldo)      |
| AI_GATEWAY_API_KEY            | secreto | Vercel AI Gateway (Gemini 2.5)    |
| GOOGLE_AI_API_KEY             | secreto | Gemini (respaldo) y TTS           |
| GROQ_API_KEY                  | secreto | Groq (principal de conversación)  |
| COHERE_API_KEY                | secreto | STT                               |
| NEXT_PUBLIC_SUPABASE_URL      | público | Supabase                          |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | público | Supabase                          |
| SENTRY_DSN                    | secreto | Sentry servidor y edge            |
| NEXT_PUBLIC_SENTRY_DSN        | público | Sentry navegador                  |
| SENTRY_AUTH_TOKEN             | secreto | Source maps de Sentry             |
| SENTRY_ORG                    | secreto | Organización de Sentry            |
| SENTRY_PROJECT                | secreto | Proyecto de Sentry                |
| NEXT_PUBLIC_VAPID_PUBLIC_KEY  | público | Push con VAPID                    |
| VAPID_PRIVATE_KEY             | secreto | Push con VAPID                    |
| CRON_SECRET                   | secreto | Autentica /api/cron/recordatorios |

El archivo `.env.example` de la raíz lista los nombres con descripción y sin valores. `apps/web/.env.local` es un enlace simbólico a `../../.env`, así que es el mismo archivo y no una copia.

## Dependencias críticas

- `next`, `react`, `typescript`, `tailwindcss` y los paquetes de shadcn/ui.
- `drizzle-orm`, `drizzle-kit`, `postgres` y `zod`.
- `better-auth`.
- `ai`, `@ai-sdk/deepseek`, `@ai-sdk/google` y `@ai-sdk/groq`.
- `@sentry/nextjs`, `pino`, `web-push`, `serwist` y `@serwist/next`.
- `@playwright/test`, `c8`, `husky`, `lint-staged`, `prettier`, `turbo` y `pnpm`.

Cualquier dependencia nueva requiere autorización explícita.
