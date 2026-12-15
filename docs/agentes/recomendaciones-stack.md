# Recomendaciones de stack

Catálogo de alternativas de la guía de setup, comparado con lo que Lingua usa hoy.
Este documento no ordena migrar nada. Es la base del Modo Auditoría: solo se consulta cuando se pide "auditar el stack" y el resultado es un reporte, nunca un cambio de código.

Última revisión: 15/12/2026.

## Frontend

- Recomendación de la guía: React más Vite más TypeScript. Alternativas: Next.js, Nuxt, SvelteKit, Angular, Flutter, SolidJS, Astro.
- Lingua usa: Next.js 15 con App Router.
- Veredicto: válido. La guía reserva Next.js para cuando el SEO importa; Lingua lo usa por SSR, API Routes y despliegue en Vercel. Migrar a Vite obligaría a separar el backend y no aporta.

## Backend

- Recomendación de la guía: Node con NestJS. Alternativas: Fastify, Express, FastAPI, Django, Go, Spring, .NET, Laravel, Axum.
- Lingua usa: API Routes de Next.js.
- Veredicto: válido para el tamaño actual. Un servidor aparte sumaría un despliegue y una capa de red sin beneficio mientras los endpoints sean pocos y compartan tipos con el frontend. Si la lógica de IA crece, Fastify o Hono dentro del mismo repo serían el primer paso razonable.

## Base de datos y ORM

- Recomendación de la guía: PostgreSQL con Prisma o Drizzle. Alternativas: MySQL, MongoDB, SQLite, Supabase, Neon, Turso.
- Lingua usa: PostgreSQL en Supabase con Drizzle.
- Veredicto: alineado. Drizzle ya está integrado con el esquema, las migraciones y los seeds.

## Estilos

- Recomendación: Tailwind CSS. Alternativas: CSS Modules, SCSS, Styled Components, Vanilla Extract, Panda, UnoCSS, Bootstrap, MUI.
- Lingua usa: Tailwind v4 con tokens de shadcn/ui.
- Veredicto: alineado. No se migra.

## Estado del frontend

- Recomendación: Zustand, más TanStack Query para estado del servidor.
- Lingua usa: nuqs para URL y Zustand para estado global. No usa TanStack Query.
- Veredicto: válido. Las peticiones se hacen en Server Components y Server Actions, así que una capa de caché de cliente no aporta hoy.

## Validación

- Recomendación: Zod. Alternativas: Valibot, TypeBox, ArkType, Yup, Joi, class-validator, Pydantic.
- Lingua usa: Zod.
- Veredicto: alineado.

## Pruebas

- Recomendación: Vitest e Playwright, con c8 para cobertura.
- Lingua usa: scripts de verificación con Node, pruebas unitarias e integración propias y c8. El MCP de Playwright se usa para verificación manual de interfaz; los E2E por CLI y la dependencia `@playwright/test` se eliminaron el 15/12/2026 por decisión de la persona responsable.
- Veredicto: parcial. c8 está alineado; los scripts propios sustituyen a Vitest porque las pruebas son de funciones puras y no necesitan un runner con DOM. Adoptar Vitest es opcional y no urgente.

## Estrategia de renderizado

- Recomendación: híbrida por ruta según SEO y contenido; SSR para rutas dinámicas, SSG para contenido estable, CSR para paneles internos.
- Lingua usa: Next.js 15 App Router con Server Components y SSR dinámico en las rutas privadas; sin SSG ni ISR por ruta. El detalle por grupo de rutas está en `stack-tecnico.md`.
- Veredicto: válido para la app; el registro y la verificación automática están pendientes de completar.

## Herramientas para pruebas manuales de API

- Recomendación: Bruno (open source, archivos `.bru` versionables), con Postman, Insomnia, Hoppscotch o Thunder Client como alternativas.
- Lingua usa: ninguna colección versionada; las pruebas se hacen con `curl`, scripts Node y peticiones desde el navegador.
- Veredicto: no hay herramienta adoptada; si se incorpora, se elige con autorización y se guarda la colección en una carpeta dedicada del repositorio.

## Linters y formateadores

- Recomendación: ESLint y Prettier para JS/TS, shellcheck para Shell.
- Lingua usa: ESLint 9 por paquete con `eslint.config.mjs`, Prettier en la raíz, `lint-staged` y shellcheck en los ganchos.
- Veredicto: alineado. El registro completo y los comandos están en `stack-tecnico.md`.

## Infraestructura para tests de integración

- Recomendación: Testcontainers o Docker Compose en tests, con contenedores efímeros y limpieza.
- Lingua usa: la base compartida de Supabase con limpieza de datos de prueba (R12), sin contenedores. La guía externa prohibía bases compartidas; el conflicto se resolvió el 15/12/2026 manteniendo R12 y ajustando el documento maestro. Testcontainers queda como alternativa futura, no adoptada.
- Veredicto: excepción documentada y aceptada; no se instala Docker ni Testcontainers.

## Rendimiento y presupuestos

- Recomendación: medir LCP, INP, CLS, tamaño de bundle con Lighthouse CI, `size-limit` o equivalente.
- Lingua usa: `pnpm perf:bundle` (gzip de las rutas de `.next/app-build-manifest.json` contra 350 KiB) y `pnpm perf:lighthouse` (Lighthouse performance mínimo 90, LCP 2500 ms, CLS 0.1; INP cuando el reporte lo entrega) con `lighthouse` instalado en la raíz. Sin CI por R1, la medición es local y solo acepta URLs locales.
- Veredicto: implementado el 15/12/2026 por decisión de la persona responsable.

## Accesibilidad continua

- Recomendación: axe-core, Pa11y o Lighthouse en cada PR, CI o job programado, nivel WCAG AA.
- Lingua usa: revisión manual de accesibilidad y contraste; no hay herramienta de auditoría continua ni CI.
- Veredicto: descartada por ahora por decisión del 15/12/2026; se registra como exclusión y no se instala axe-core.

## Backups

- Recomendación: retención de 7 a 15 días, rotación automática y restauración probada.
- Lingua usa: respaldos del proveedor Supabase sin política documentada ni restauración probada.
- Veredicto: descartado por ahora por decisión del 15/12/2026; se registra como exclusión con motivo y no se toca Supabase.

## Licencia y versionado

- Recomendación: LICENSE, SemVer o CalVer y releases etiquetados.
- Lingua usa: sin `LICENSE`, versión `0.1.0` en `package.json`, sin etiquetas, releases ni `CHANGELOG`; proyecto personal privado.
- Veredicto: sin licencia pública definida y sin versionado formal; se documenta la ausencia.

## Categorías que no aplican

- Pagos, CMS, motor de búsqueda externo, distribución móvil nativa, hosting de video y servicio de optimización de imágenes: no aplican al producto actual.
- WebSockets y SSE: no se usan.
- Feature flags: se usan banderas propias en base de datos (`feature_flags`), no un servicio externo.
- Notificaciones push: Web Push nativo con VAPID mediante `web-push`, sin FCM ni OneSignal.
- Webhooks: no hay webhooks entrantes ni salientes de terceros; las integraciones son llamadas a proveedores de IA, Supabase, Sentry, Vercel y cron-job.org.

## Autenticación y cifrado

- Recomendación: Better Auth y argon2id. Nunca MD5 ni SHA1.
- Lingua usa: Better Auth con su hashing propio.
- Veredicto: alineado en autenticación. El algoritmo exacto lo fija Better Auth; no se cambia a mano.

## IA, analítica, cookies y UI

- Recomendación: SDK oficial o Vercel AI SDK; analítica con Plausible, Umami o PostHog; cookies con vanilla-cookieconsent; UI con shadcn/ui o Radix.
- Lingua usa: Vercel AI SDK con proveedores propios, analítica propia en base de datos y shadcn/ui. No usa cookies de terceros ni banner.
- Veredicto: alineado en IA y UI. La analítica propia es suficiente para una app personal; un proveedor externo agregaría costo y una integración de consentimiento.

## Logging

- La guía recomienda Pino para Node, Winston si se necesitan varios destinos y structlog para Python.
- Lingua usa Pino desde el 01/11/2026, con salida JSON a la salida estándar y Sentry para errores.
- Veredicto: alineado. No hace falta Winston porque no hay destinos múltiples.

## Cliente HTTP

- La guía recomienda fetch nativo para lo simple y Axios para interceptores o transformación.
- Lingua usa fetch nativo en el servidor y en el cliente, con el SDK de IA para los proveedores.
- Veredicto: alineado. Axios no aporta hoy.

## Fechas y utilidades

- La guía recomienda date-fns o Day.js, y Luxon si se necesita zona horaria.
- Lingua usa Temporal mediante el polyfill, por la regla de fechas en UTC y cálculos de racha y repaso.
- Veredicto: válido. Temporal es el estándar que la guía marca como futuro nativo.

## Formularios

- La guía recomienda React Hook Form.
- Lingua usa estado de React y validación con Zod en el servidor.
- Veredicto: válido para formularios pequeños. Si un formulario crece, React Hook Form sería la primera opción.

## Comunicación en tiempo real

- La guía recomienda Socket.IO o `ws`; gestionados como Pusher o Supabase Realtime.
- Lingua no usa tiempo real.
- Veredicto: no aplica.

## Colas y mensajería

- La guía recomienda BullMQ con Redis para Node, o Celery en Python.
- Lingua no usa colas. Los recordatorios los dispara un cron externo.
- Veredicto: no aplica.

## Almacenamiento de archivos

- La guía recomienda S3, Cloudflare R2 o Supabase Storage.
- Lingua no almacena archivos de las personas.
- Veredicto: no aplica.

## CDN

- La guía recomienda Cloudflare si se quiere todo en uno.
- Lingua usa la CDN de Vercel.
- Veredicto: alineado. Cambiar de CDN no aporta.

## Correo transaccional

- La guía recomienda Resend, SES o Postmark.
- Lingua no envía correo. La verificación por correo está pendiente como decisión de producto.
- Veredicto: no aplica hoy. Si se implementa, Resend es la primera opción por su integración con React.

## SMS

- La guía recomienda Twilio.
- Lingua no envía SMS.
- Veredicto: no aplica.

## Contenedores y orquestación

- La guía recomienda Docker y Docker Compose para desarrollo, Kubernetes para escala.
- Lingua no usa contenedores.
- Veredicto: no aplica. No hay servicios que orquestar.

## Internacionalización

- La guía recomienda i18next o next-intl.
- Lingua es monolingüe por decisión D2.
- Veredicto: no aplica. Si algún día se agregan idiomas, next-intl es la opción natural por el App Router.

## Infraestructura y despliegue

- Recomendación: GitHub Actions, Docker y Docker Compose, Vercel o Netlify para frontend, Railway o Render para backend, Infisical para secretos, Sentry para monitoreo.
- Lingua usa: Vercel para todo, Supabase para datos, Sentry para errores, variables de entorno y panel de Vercel para secretos, y ganchos locales en lugar de CI.
- Veredicto: válido. No hay backend separado que desplegar, así que Docker no aporta. El CI en la nube se retiró por costo en un proyecto personal privado; si se retoma, solo en pull_request. El 15/12/2026 se mantuvo R1 frente a la propuesta de un pipeline mínimo.

## Arquitectura

- Recomendación: Hexagonal para proyectos nuevos; Event-Driven y Server-Side Events como complementos.
- Lingua usa: App Router con separación por capas y paquetes por dominio.
- Veredicto: no aplica. La guía prohíbe migrar sin autorización y el repositorio ya tiene una estructura estable. Se registra como decisión, no como deuda.

## Decisiones del 15/12/2026 que afectan este catálogo

- Se mantiene el español en el código (D1) frente a la regla de inglés absoluto de la guía.
- Se mantiene R9 (sin verificación por correo) y R10 (sin legal ni privacidad) como exclusiones; se crean issues de seguimiento.
- Se mantiene R12 (base compartida con limpieza) como excepción documentada.
- Se mantiene la migración manual con drizzle-kit y el rollback documentado; no se adopta auto-migrate al arrancar.
- Se mantiene la API actual sin versionar y se crea issue para versionado RESTful futuro.
- Se implementan los ganchos condicionales y la medición local de rendimiento; los E2E por CLI se eliminan.
- Quedan como regla escrita y funcionalidad pendiente: 2FA, protección contra spam en formularios públicos y exportación de datos con cierre de SEC-003 y SEC-007.
- Se descartan por ahora la auditoría continua de accesibilidad y la política de backups.

## Cuándo entrar en Modo Auditoría

Solo si la persona pide "auditar el stack", "comparar con las recomendaciones" o "revisar si hay algo mejor". En ese modo:

1. Se compara categoría por categoría con este documento.
2. Se entrega un reporte o un issue, nunca un cambio automático.
3. Se indica qué usa el repositorio, qué recomendaba la guía, si la elección actual es válida y qué implicaría migrar (tiempo, riesgos e impacto).
4. No se toca código, no se instala nada y no se migra nada.
5. Si se detecta algo desactualizado o roto, se reporta como advertencia aunque no se cambie.
