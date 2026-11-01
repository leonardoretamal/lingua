# Recomendaciones de stack

Catálogo de alternativas de la guía de setup, comparado con lo que Lingua usa hoy.
Este documento no ordena migrar nada. Es la base del Modo Auditoría: solo se consulta cuando se pide "auditar el stack" y el resultado es un reporte, nunca un cambio de código.

Última revisión: 01/11/2026.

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
- Lingua usa: scripts de verificación con Node, Playwright y c8.
- Veredicto: parcial. Playwright y c8 están alineados; los scripts propios sustituyen a Vitest porque las pruebas son de funciones puras y no necesitan un runner con DOM. Adoptar Vitest es opcional y no urgente.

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
- Veredicto: válido. No hay backend separado que desplegar, así que Docker no aporta. El CI en la nube se retiró por costo en un proyecto personal privado; si se retoma, solo en pull_request.

## Arquitectura

- Recomendación: Hexagonal para proyectos nuevos; Event-Driven y Server-Side Events como complementos.
- Lingua usa: App Router con separación por capas y paquetes por dominio.
- Veredicto: no aplica. La guía prohíbe migrar sin autorización y el repositorio ya tiene una estructura estable. Se registra como decisión, no como deuda.

## Cuándo entrar en Modo Auditoría

Solo si la persona pide "auditar el stack", "comparar con las recomendaciones" o "revisar si hay algo mejor". En ese modo:

1. Se compara categoría por categoría con este documento.
2. Se entrega un reporte o un issue, nunca un cambio automático.
3. Se indica qué usa el repositorio, qué recomendaba la guía, si la elección actual es válida y qué implicaría migrar (tiempo, riesgos e impacto).
4. No se toca código, no se instala nada y no se migra nada.
5. Si se detecta algo desactualizado o roto, se reporta como advertencia aunque no se cambie.
