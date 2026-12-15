# Lingua

App web para aprender idiomas con IA. El primer idioma es el coreano, de A1 a C2 (TOPIK 1 a 6), pensado para hispanohablantes.

**Demo:** https://lingua-learn-lang.vercel.app

## Funcionalidades

- Lecciones por nivel (A1 a C2), más módulos de alfabeto, gramática y números.
- Repaso espaciado, retos, rachas, logros y estadísticas de progreso.
- Diario de práctica con corrección por IA.
- Conversación por voz con IA y entrenamiento de pronunciación por audio.
- Instalable como PWA, con modo sin conexión y recordatorios.

## Índice

- [Qué es Lingua](#qué-es-lingua)
- [Stack](#stack)
- [Documentación](#documentación)
- [Requisitos](#requisitos)
- [Puesta en marcha](#puesta-en-marcha)
- [Guía de variables de entorno](#guía-de-variables-de-entorno)
  - [Dónde vive el archivo .env](#dónde-vive-el-archivo-env)
  - [DATABASE_URL](#database_url)
  - [BETTER_AUTH_SECRET](#better_auth_secret)
  - [BETTER_AUTH_URL](#better_auth_url)
  - [NVIDIA_API_KEY](#nvidia_api_key)
  - [AI_GATEWAY_API_KEY](#ai_gateway_api_key)
  - [GOOGLE_AI_API_KEY](#google_ai_api_key)
  - [GROQ_API_KEY](#groq_api_key)
  - [COHERE_API_KEY](#cohere_api_key)
  - [NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY](#next_public_supabase_url-y-next_public_supabase_anon_key)
  - [SENTRY_DSN](#sentry_dsn)
  - [NEXT_PUBLIC_VAPID_PUBLIC_KEY y VAPID_PRIVATE_KEY](#next_public_vapid_public_key-y-vapid_private_key)
- [Comandos útiles](#comandos-útiles)
- [Observabilidad con Sentry](#observabilidad-con-sentry)
- [Verificación](#verificación)

## Qué es Lingua

App web tipo Busuu, en español neutro, para aprender idiomas desde cero. El primer idioma de destino es el coreano (A1 a C2, TOPIK 1 a 6) para hispanohablantes. La arquitectura es agnóstica del idioma: coreano es el primero y la base permite agregar japonés y portugués sin refactor.

## Stack

- Monorepo con pnpm workspaces y Turborepo.
- Next.js 15 con App Router, React, TypeScript estricto, Tailwind CSS v4 y shadcn/ui.
- PostgreSQL en Supabase con Drizzle ORM.
- Better Auth y Zod.
- IA con el SDK de Vercel y la cascada NVIDIA, Gemini, Groq y Ling.
- Despliegue en Vercel, errores en Sentry y verificación manual con el MCP de Playwright.

El inventario completo, con dependencias, variables y ramas, está en [`docs/agentes/stack-tecnico.md`](docs/agentes/stack-tecnico.md).

## Documentación

- [`AGENTS.md`](AGENTS.md): índice maestro y reglas del proyecto.
- [`DESIGN.md`](DESIGN.md): sistema de diseño, obligatorio antes de tocar UI.
- [`docs/agentes/`](docs/agentes): reglas de frontend, backend, seguridad, logs, Git, esperas, verificación y lanzamiento.
- [`docs/producto/`](docs/producto): estado, roadmap, contenido, plataforma y base de datos.
- [`BITACORA.md`](BITACORA.md): registro de trabajo por issue.

## Requisitos

- Node 22 y pnpm 10.
- Un proyecto de Supabase (base de datos PostgreSQL).
- Las claves de IA y de voz descritas en la guía de variables de entorno.

## Puesta en marcha

```
pnpm install
pnpm db:migrate
pnpm db:seed
pnpm dev
```

La app queda en http://localhost:3000.

## Guía de variables de entorno

### Dónde vive el archivo .env

El archivo real está en la raíz del repositorio: `.env`. La app lo lee a través del enlace simbólico `apps/web/.env.local`, que apunta a `../../.env` (es el mismo archivo, no una copia). Los scripts de `packages/db` cargan la raíz con `process.loadEnvFile`.

Reglas:

- Después de cambiar una variable hay que reiniciar `pnpm dev`: Next no recarga el entorno en caliente.
- `.env` está ignorado por git. Nunca se commitea.
- `.env.example` lista todos los nombres con valores de ejemplo.
- Las variables marcadas como opcionales no rompen el build: la app degrada con un mensaje amable.

### DATABASE_URL

- **Qué es**: cadena de conexión a PostgreSQL (Supabase).
- **Dónde se obtiene**: crea un proyecto gratuito en https://supabase.com y entra a Project Settings, Database, Connection string, URI. Reemplaza `[YOUR-PASSWORD]` por la contraseña del proyecto.
- **Formato**: `postgresql://postgres.[proyecto]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres`
- **Obligatoria**: sí.
- **Cómo verificar**: `pnpm db:migrate` y `pnpm db:seed` deben terminar sin errores.

### BETTER_AUTH_SECRET

- **Qué es**: secreto con el que Better Auth firma sesiones.
- **Dónde se obtiene**: se genera en tu máquina, no viene de ningún servicio. Por ejemplo con `openssl rand -base64 32`.
- **Obligatoria**: sí. Mínimo 32 caracteres.
- **Cómo verificar**: el registro y el inicio de sesión funcionan y la sesión persiste al recargar.

### BETTER_AUTH_URL

- **Qué es**: URL base de la app, usada por Better Auth.
- **Dónde se obtiene**: en desarrollo es `http://localhost:3000`; en producción, la URL del despliegue en Vercel.
- **Obligatoria**: sí.
- **Cómo verificar**: iniciar sesión no redirige en bucle y las cookies de sesión se crean con el origen correcto.

### NVIDIA_API_KEY

- **Qué es**: clave de NVIDIA NIM para el proveedor principal de la cascada de IA, Nemotron 3 Ultra 550B.
- **Dónde se obtiene**: crea una cuenta gratuita en https://build.nvidia.com, abre la página del modelo (https://build.nvidia.com/nvidia/nemotron-3-ultra-550b-a55b) y pulsa Generate API Key. La misma clave sirve para todo el catálogo y empieza con `nvapi-`.
- **Capa gratuita**: sí, hasta 40 solicitudes por minuto y sin cobro por token, con los términos de servicio de prueba de NVIDIA.
- **Modelo**: `nvidia/nemotron-3-ultra-550b-a55b`.
- **Obligatoria**: sí, para las rutas que usan IA. Si falta, la cascada arranca en Gemini.
- **Cómo verificar**: en Ajustes, Probar conexión en la tarjeta de NVIDIA.
- **Nota**: DeepSeek V4.1 Flash dejó de estar disponible en NVIDIA el 16/11/2026, y por eso la cascada usa Nemotron 3 Ultra.

### AI_GATEWAY_API_KEY

- **Qué es**: clave de Vercel AI Gateway, usada como último respaldo de la cascada con el modelo gratuito Ling 3.0 Flash Sante.
- **Dónde se obtiene**: crea una cuenta en https://vercel.com, entra al dashboard, abre AI Gateway y pulsa Create Key en la sección de API Keys.
- **Capa gratuita**: el plan gratuito cubre un subconjunto de modelos; DeepSeek V4.1 Flash no está incluido y exige comprar créditos. Los modelos gratuitos disponibles se listan en https://vercel.com/ai-gateway/models?freeTier=true.
- **Modelo**: `inclusionai/ling-3.0-flash-sante`.
- **Obligatoria**: sí, para las rutas que usan IA.
- **Cómo verificar**: en la pantalla Ajustes, pulsa Probar conexión en la tarjeta de Ling (Vercel). Debe responder con latencia en milisegundos.

### GOOGLE_AI_API_KEY

- **Qué es**: clave de Google AI Studio para Gemini, el primer respaldo.
- **Dónde se obtiene**: entra a https://aistudio.google.com/apikey con una cuenta de Google, pulsa Create API key y elige el proyecto.
- **Capa gratuita**: sí, con límites de uso.
- **Modelo**: `gemini-3.6-flash` con pensamiento mínimo. `gemini-2.5-flash` quedó retirado para cuentas nuevas.
- **También cubre el TTS**: `/api/tts` usa la misma clave con `gemini-3.1-flash-tts-preview` para sintetizar las frases en coreano (voz `Kore`). Sin la clave, `/api/tts` responde 503 y el cliente usa la voz del navegador.
- **Obligatoria**: sí, para las rutas que usan IA.
- **Cómo verificar**: en Ajustes, Probar conexión en la tarjeta de Gemini. Para el TTS, reproduce el audio de una presentación.

### GROQ_API_KEY

- **Qué es**: clave de Groq para GPT OSS 120B, el segundo respaldo.
- **Dónde se obtiene**: crea una cuenta en https://console.groq.com/keys y pulsa Create API Key.
- **Capa gratuita**: sí, con límites de velocidad.
- **Modelo**: `openai/gpt-oss-120b` con `structuredOutputs` desactivado y la palabra JSON en el prompt.
- **Obligatoria**: sí, para las rutas que usan IA.
- **Cómo verificar**: en Ajustes, Probar conexión en la tarjeta de Groq.

### COHERE_API_KEY

- **Qué es**: clave de Cohere para el reconocimiento de voz (Cohere Transcribe).
- **Dónde se obtiene**: entra a https://dashboard.cohere.com/api-keys y copia la Trial key.
- **Capa gratuita**: sí, con límites de velocidad.
- **Modelo**: `cohere-transcribe-03-2026`, que cubre coreano entre sus idiomas.
- **Obligatoria**: sí, para los ejercicios de pronunciar y dictado. Si falta, el cliente usa el reconocimiento del navegador como respaldo.
- **Cómo verificar**: completa un ejercicio de pronunciación con micrófono; la transcripción debe aparecer bajo el botón de grabación.

### NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY

- **Qué es**: URL del proyecto y clave pública anónima de Supabase.
- **Dónde se obtienen**: en el mismo proyecto de Supabase, Project Settings, API. Copia Project URL y la clave `anon public`.
- **Obligatorias**: sí.
- **Nota**: son valores públicos por diseño; aun así se mantienen solo en `.env` y nunca se escriben en el código.

### SENTRY_DSN

- **Qué es**: DSN del proyecto de Sentry, la dirección a la que el SDK envía los errores de la app.
- **Dónde se obtiene**: al crear el proyecto en https://sentry.io; el paso a paso completo está en Observabilidad con Sentry.
- **Variables relacionadas**:
  - `SENTRY_DSN`: lo usa el servidor y el runtime edge.
  - `NEXT_PUBLIC_SENTRY_DSN`: lo usa el navegador (el mismo valor que `SENTRY_DSN`).
  - `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` y `SENTRY_PROJECT`: solo para el build, permiten subir los source maps. Sin token, el build compila igual y no sube mapas.
- **Obligatoria**: no. Sin DSN el SDK queda inactivo y la app funciona igual.

### NEXT_PUBLIC_VAPID_PUBLIC_KEY y VAPID_PRIVATE_KEY

- **Qué es**: par de claves para las notificaciones push.
- **Dónde se obtienen**: se generan en tu máquina con `npx web-push generate-vapid-keys`. La pública va al cliente y la privada queda solo en el servidor.
- **Obligatorias**: no, hasta la FASE 8.

## Comandos útiles

```
pnpm dev            # desarrollo en http://localhost:3000
pnpm build          # build de producción
pnpm typecheck      # tipos
pnpm lint           # estilo
pnpm test           # pruebas de verificación, unitarias e integración
pnpm perf           # bundle inicial y Lighthouse local
pnpm db:generate    # genera una migración con drizzle-kit
pnpm db:migrate     # aplica migraciones
pnpm db:seed        # siembra banderas, logros y contenido
pnpm db:studio      # explorador visual de la base
```

## Observabilidad con Sentry

Sentry recibe los errores de la app (servidor, edge y navegador) y los agrupa en un panel con el stack trace, la ruta y el traceId. El plan Developer es gratis para siempre: un usuario, 5.000 errores al mes y 30 días de retención, sin tarjeta. El aviso de 14 días es el trial opcional del plan Business y, al terminar, la cuenta baja sola al plan Developer sin cargo.

Valores de este proyecto: organización `lingua-22`, proyecto `lingua-web`, región Estados Unidos.

### Paso 1: crear el proyecto

1. Entra a https://sentry.io, crea la cuenta y la organización.
2. Abre Projects y pulsa Create Project.
3. Elige la plataforma Next.js.
4. Pon el nombre `lingua-web` y crea el proyecto.

No ejecutes el wizard `@sentry/wizard`: el SDK ya está integrado a mano en el repositorio, y el wizard reescribiría archivos y agregaría una página de ejemplo.

### Paso 2: copiar el DSN

En Sentry, abre Settings, Projects, `lingua-web`, Client Keys (DSN) y copia la URL. Tiene esta forma:

```
https://<clave-publica>@o<id-organizacion>.ingest.us.sentry.io/<id-proyecto>
```

El DSN es semi-público, no es un secreto crítico.

### Paso 3: crear el auth token

Abre https://lingua-22.sentry.io/settings/account/api/auth-tokens/ (o Settings, Account, Developer Settings, Personal Tokens) y pulsa Create New Token.

- Scopes: `project:read`, `project:releases` y `org:read`.
- Copia el token al crearlo: Sentry no lo vuelve a mostrar.

El token es secreto: solo va en el `.env` local y en las variables de Vercel.

### Paso 4: cargar las variables en .env

Edita el `.env` de la raíz y completa:

```
SENTRY_DSN=https://<clave-publica>@o<id-organizacion>.ingest.us.sentry.io/<id-proyecto>
NEXT_PUBLIC_SENTRY_DSN=https://<clave-publica>@o<id-organizacion>.ingest.us.sentry.io/<id-proyecto>
SENTRY_AUTH_TOKEN=<token>
SENTRY_ORG=lingua-22
SENTRY_PROJECT=lingua-web
```

`SENTRY_DSN` y `NEXT_PUBLIC_SENTRY_DSN` llevan el mismo valor: el primero lo usa el servidor y el runtime edge, el segundo el navegador. `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` y `SENTRY_PROJECT` los usa el build para subir los source maps.

### Paso 5: probar en local

1. Reinicia `pnpm dev`: Next no recarga el entorno en caliente.
2. Provoca un error (por ejemplo en una API Route).
3. Abre el panel de Sentry y confirma que el issue aparece con su traceId.

Los eventos del navegador viajan por la ruta túnel `/monitoring` para evitar los bloqueadores de anuncios.

### Paso 6: producción

En Vercel, abre el proyecto `lingua`, entra a Settings, Environment Variables y carga las cinco variables en Production (y Preview si se quiere). Luego redepliega. `NEXT_PUBLIC_SENTRY_DSN` debe estar disponible en el build.

### Notas

- Sin `SENTRY_DSN` el SDK queda inactivo y la app funciona igual.
- Sin `SENTRY_AUTH_TOKEN` el build compila, pero no sube source maps y los stack traces de producción salen minificados.

## Verificación

Al terminar un cambio con interfaz:

1. `pnpm typecheck`, `pnpm lint` y `pnpm build` pasan.
2. La app abre en http://localhost:3000 con la consola y la red limpias.
3. En Ajustes, Probar conexión responde para cada proveedor de IA configurado.
4. Con el DSN de Sentry cargado, un error de prueba aparece en el panel con su traceId.

### Verificación manual en navegador

Los E2E por CLI y la dependencia `@playwright/test` se retiraron el 15/12/2026 por decisión de la persona responsable. La verificación de interfaz se hace de forma manual con el MCP de Playwright según `docs/agentes/reglas-verificacion.md` y `docs/agentes/reglas-esperas.md`.

### Rendimiento

`pnpm perf:bundle` requiere un build de producción (`.next/BUILD_ID`, generado por `pnpm build` o por el gancho `pre-push`). `pnpm perf:lighthouse` usa la app corriendo en una URL local (`pnpm dev` o `PERF_URL`):

```
pnpm perf:bundle      # bundle inicial de todas las rutas de .next
pnpm perf:lighthouse  # Lighthouse performance en móvil contra la URL local
pnpm perf             # ambos
```

Los presupuestos son LCP menor a 2500 ms, CLS menor a 0.1, INP menor a 200 ms cuando Lighthouse lo entrega, Lighthouse performance mínimo 90 y bundle inicial menor o igual a 350 KiB gzip (ajustado al proyecto: la ruta más pesada mide 343.5 KiB). La medición nunca se ejecuta contra producción ni hosts remotos.
