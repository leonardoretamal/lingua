# Lingua

App web para aprender idiomas con IA.

## Índice

- [Qué es Lingua](#qué-es-lingua)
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
  - [VOICECAFE_TTS_URL](#voicecafe_tts_url)
  - [SENTRY_DSN](#sentry_dsn)
  - [NEXT_PUBLIC_VAPID_PUBLIC_KEY y VAPID_PRIVATE_KEY](#next_public_vapid_public_key-y-vapid_private_key)
- [Comandos útiles](#comandos-útiles)
- [Verificación](#verificación)

## Qué es Lingua

App web tipo Busuu, en español neutro, para aprender idiomas desde cero. El primer idioma de destino es el coreano (A1 a C2, TOPIK 1 a 6) para hispanohablantes. La arquitectura es agnóstica del idioma: coreano es el primero y la base permite agregar japonés y portugués sin refactor.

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

- **Qué es**: clave de NVIDIA NIM para el proveedor principal de la cascada de IA, Nemotron 3 Super 120B.
- **Dónde se obtiene**: crea una cuenta gratuita en https://build.nvidia.com, abre la página del modelo (https://build.nvidia.com/nvidia/nemotron-3-super-120b-a12b) y pulsa Generate API Key. La misma clave sirve para todo el catálogo y empieza con `nvapi-`.
- **Capa gratuita**: sí, hasta 40 solicitudes por minuto y sin cobro por token, con los términos de servicio de prueba de NVIDIA.
- **Modelo**: `nvidia/nemotron-3-super-120b-a12b`.
- **Obligatoria**: sí, para las rutas que usan IA. Si falta, la cascada arranca en Gemini.
- **Cómo verificar**: en Ajustes, Probar conexión en la tarjeta de NVIDIA.
- **Nota**: el catálogo gratuito de NVIDIA no incluye DeepSeek V4.1; el DeepSeek que ofrecía (`deepseek-v4-flash-0731`) se retira el 21/09/2026.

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
- **Obligatoria**: sí, para las rutas que usan IA.
- **Cómo verificar**: en Ajustes, Probar conexión en la tarjeta de Gemini.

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

### VOICECAFE_TTS_URL

- **Qué es**: URL del Worker de Cloudflare que sintetiza voz (VoiceCafe).
- **Dónde se obtiene**: llega con la FASE 7 del proyecto; se despliega como Worker propio y se copia su URL.
- **Obligatoria**: no, hasta la FASE 7. Mientras falte, `/api/tts` responde 503 y el cliente usa `speechSynthesis` del navegador.
- **Cómo verificar**: reproducir el audio de una presentación funciona aunque la variable esté vacía (con la voz del navegador).

### SENTRY_DSN

- **Qué es**: DSN de Sentry para reportar errores.
- **Dónde se obtiene**: crea un proyecto en https://sentry.io y copia el DSN en Settings, Projects, Client Keys.
- **Obligatoria**: no, hasta la FASE 11.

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
pnpm db:generate    # genera una migración con drizzle-kit
pnpm db:migrate     # aplica migraciones
pnpm db:seed        # siembra banderas, logros y contenido
pnpm db:studio      # explorador visual de la base
```

## Verificación

Al terminar un cambio con interfaz:

1. `pnpm typecheck`, `pnpm lint` y `pnpm build` pasan.
2. La app abre en http://localhost:3000 con la consola y la red limpias.
3. En Ajustes, Probar conexión responde para cada proveedor de IA configurado.
