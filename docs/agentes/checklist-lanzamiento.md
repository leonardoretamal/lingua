# Checklist de lanzamiento

Revisión previa a cada despliegue y al abrir la app a nuevas personas.
Estado al 01/11/2026: la app está desplegada y en uso personal. Los puntos marcados como pendientes no bloquean el uso actual, pero sí un lanzamiento público.

## Entornos

- [x] Desarrollo: `pnpm dev` en http://localhost:3000, con el `.env` de la raíz.
- [x] Producción: Vercel, proyecto `leonardoretamals-projects/lingua-learn`, dominio https://lingua-learn-lang.vercel.app.
- [ ] Staging: no existe. Si se crea, es zona prohibida para el agente y usa su propia base y sus propias variables.
- [x] Base de datos: Supabase compartida entre desarrollo y producción. Cualquier dato de prueba se borra al terminar.

## Variables y secretos

- [ ] `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` y `SENTRY_PROJECT` cargadas en Vercel para Production.
- [x] `DATABASE_URL` en el pooler de transacción de Supabase (puerto 6543).
- [x] `BETTER_AUTH_SECRET` y `BETTER_AUTH_URL` con el dominio de producción.
- [x] Claves de IA: NVIDIA (Nemotron 3 Ultra), Vercel AI Gateway, Google y Groq.
- [x] `COHERE_API_KEY` para STT.
- [x] Claves públicas de Supabase.
- [x] VAPID público y privado para push.
- [x] `CRON_SECRET` para la ruta de recordatorios.
- [ ] Revisar que `.env.example` tenga todas las variables con descripción y sin valores.

## Base de datos

- [x] Migraciones aplicadas hasta la 0015.
- [x] Contenido sembrado (399 lecciones y 2.508 ejercicios al 20/10/2026).
- [ ] Respaldo restaurable antes de una migración destructiva.
- [ ] Revisar índices de las consultas críticas (progreso, repasos, diario).

## Servicios externos

- [ ] Programador externo (cron-job.org) llamando `/api/cron/recordatorios` cada hora con `Authorization: Bearer $CRON_SECRET`.
- [x] Sentry creado (organización `lingua-22`, proyecto `lingua-web`).
- [ ] Verificar en producción la captura de un error de prueba y un evento de analítica.
- [x] Supabase con el esquema completo.

## Producto

- [x] Registro e inicio de sesión funcionando.
- [x] Flujo completo de lección, repaso, diario, reto y modo audio.
- [ ] Verificación manual con micrófono real de los ejercicios de voz.
- [ ] Recorrido en producción de las fases 9 y 10 (diario, compartir progreso, modo audio y reto).
- [ ] Prueba del panel multinivel y del repaso adaptativo en producción tras el deploy del código.
- [ ] Registro con verificación por correo.

## PWA

- [x] Service worker con Serwist, deshabilitado en desarrollo.
- [x] Manifest con `start_url` `/panel` y tema de marca.
- [x] Íconos de 192, 512, maskable 512 y apple-touch 180.
- [x] Página de respaldo `/~offline`.
- [ ] Verificar la instalación en un dispositivo real.

## SEO y metadata

- [x] Metadata del layout y manifest.
- [ ] `robots.txt` y `sitemap` si la app deja de ser privada.
- [ ] Revisar títulos y descripciones de las páginas públicas (`/`, `/iniciar-sesion`, `/registro`).
- [ ] Verificar `alt` en imágenes y contraste WCAG AA en los tres modos.
- [ ] Revisar enlaces rotos y la página 404.

## Legal y privacidad

- [ ] Aviso legal.
- [ ] Política de privacidad, con qué datos se envían a los proveedores de IA.
- [ ] Registro de aceptación de términos en el registro.
- [ ] Política de eliminación de cuenta y exportación de datos.

## Cookies

- [x] Solo cookies de sesión, primeras y necesarias.
- [ ] Banner de consentimiento solo si se agregan cookies de terceros o analítica externa.

## Accesibilidad

- [x] Foco visible y navegación por teclado.
- [x] Contraste WCAG AA en la paleta de los tres modos.
- [ ] Revisar con lector de pantalla los flujos principales.
- [ ] Revisar que los estados de error no dependan solo del color.

## Rendimiento

- [ ] Medir Lighthouse móvil en las pantallas principales (Playwright no lo mide, hace falta otra vía).
- [ ] Revisar peso de imágenes y fuentes.
- [ ] Revisar el tiempo de la primera carga en un dispositivo lento.

## Despliegue

- [ ] `vercel --prod` desde la raíz del repo, nunca desde `apps/web`.
- [ ] Variables declaradas en `globalEnv` de `turbo.json` si el build las necesita.
- [ ] Confirmar que el dominio sigue el último despliegue.
- [ ] Recorrido de humo: registro, inicio de sesión, una lección, un repaso y el panel.

## Después de desplegar

- [ ] Revisar los logs de Vercel y Sentry durante la primera hora.
- [ ] Borrar los datos de prueba.
- [ ] Anotar el despliegue en `BITACORA.md`.
- [ ] Compartir el enlace y pedir feedback.
