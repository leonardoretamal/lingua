# Trazabilidad de la guía de setup

Qué punto de la guía de setup está en el repositorio, dónde vive y qué se excluyó.
Fuente: `setup-para-programar-algo.md`, 1028 líneas, 15 encabezados más dos bloques sin encabezado.
Última revisión: 01/11/2026.

## Cómo se lee

- **Categoría:** A ya existe, B parcial, C regla o documentación, D cambio de código o configuración, E funcionalidad nueva, F no aplica.
- **Estado:** Cumplido, Parcial, Implementado, Documentado, Pendiente, No aplica, Excluido.
- **Destino:** archivo y sección donde vive el punto. Si está vacío, el punto no está en el repositorio.
- **Decisión:** quién lo aprobó y cuándo. Las exclusiones siempre llevan motivo.

Regla de cierre: si un punto no tiene destino ni exclusión con motivo, la guía no está cubierta.

## Decisiones registradas

| Código | Decisión                                                                                                                | Fecha      | Quién               |
| ------ | ----------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------- |
| D1     | El repositorio queda en español, incluidos identificadores, tablas y rutas. Excepción documentada a la regla de inglés. | 01/11/2026 | Persona responsable |
| D2     | Lingua es monolingüe. No se adopta i18n.                                                                                | 01/11/2026 | Persona responsable |
| D3     | `AGENTS.md` se divide en índice y documentos temáticos.                                                                 | 01/11/2026 | Persona responsable |
| D4     | Se respeta el App Router. Hexagonal no aplica y queda justificado.                                                      | 01/11/2026 | Persona responsable |
| D5     | `security-auditor` en toda tarea y `i18n-checker` cuando exista i18n. Anti-slop obligatorio en frontend.                | 01/11/2026 | Persona responsable |
| D6     | Un `.env.example` por paquete que consume variables.                                                                    | 01/11/2026 | Persona responsable |
| R1     | Sin CI en la nube en proyecto personal privado. Se elimina el workflow.                                                 | 01/11/2026 | Persona responsable |
| R2     | `security-auditor` pasa a ejecutarse en toda tarea, no solo en áreas sensibles.                                         | 01/11/2026 | Persona responsable |
| R3     | `shellcheck` se agrega al pre-commit.                                                                                   | 01/11/2026 | Persona responsable |
| R4     | El pre-push borra `.next` y `.turbo` al terminar.                                                                       | 01/11/2026 | Persona responsable |
| R5     | Los templates de issues quedan en `.yml`, no en `.md`.                                                                  | 01/11/2026 | Persona responsable |
| R6     | `docs/pendientes-setup-ia.md` es el archivo de faltantes y se referencia desde `AGENTS.md`.                             | 01/11/2026 | Persona responsable |
| R7     | Página 404 personalizada implementada.                                                                                  | 01/11/2026 | Persona responsable |
| R8     | Robots, sitemap y JSON-LD no aplican: la app es privada.                                                                | 01/11/2026 | Persona responsable |
| R9     | Verificación por correo descartada.                                                                                     | 01/11/2026 | Persona responsable |
| R10    | Aviso legal y política de privacidad descartados.                                                                       | 01/11/2026 | Persona responsable |
| R11    | Lighthouse descartado: no es necesario en esta app.                                                                     | 01/11/2026 | Persona responsable |
| R12    | Sin base de prueba separada: app privada, misma base con limpieza.                                                      | 01/11/2026 | Persona responsable |
| R13    | Ajustes completo y eliminación básica de cuenta implementados.                                                          | 01/11/2026 | Persona responsable |
| R14    | Rollback de migraciones y backups quedan pendientes.                                                                    | 01/11/2026 | Persona responsable |

## Sección 0. Detección de stack e infraestructura

| Punto                                  | Cat. | Destino                                        | Estado       | Decisión                                                 |
| -------------------------------------- | ---- | ---------------------------------------------- | ------------ | -------------------------------------------------------- |
| Regla universal de existencia          | C    | `reglas-conducta.md`                           | Cumplido     | D3                                                       |
| Modo Auditoría                         | C    | `recomendaciones-stack.md`                     | Cumplido     | D3                                                       |
| Frontend: framework y alternativas     | C    | `stack-tecnico.md`, `recomendaciones-stack.md` | Cumplido     | D3                                                       |
| Backend: framework y alternativas      | C    | `stack-tecnico.md`, `recomendaciones-stack.md` | Cumplido     | D3                                                       |
| Base de datos y alternativas           | C    | `stack-tecnico.md`, `recomendaciones-stack.md` | Cumplido     | D3                                                       |
| ORM o query builder                    | C    | `stack-tecnico.md`, `recomendaciones-stack.md` | Cumplido     | D3                                                       |
| Sistema de estilos                     | C    | `stack-tecnico.md`, `recomendaciones-stack.md` | Cumplido     | D3                                                       |
| Gestor de estado                       | C    | `stack-tecnico.md`, `recomendaciones-stack.md` | Cumplido     | D3                                                       |
| Librería de i18n                       | C    | `recomendaciones-stack.md`                     | No aplica    | D2                                                       |
| Validación de esquemas                 | C    | `stack-tecnico.md`, `recomendaciones-stack.md` | Cumplido     | D3                                                       |
| Cliente HTTP en frontend               | C    | `recomendaciones-stack.md`                     | No aplica    | Sin cliente HTTP propio                                  |
| Cliente HTTP en backend                | C    | `recomendaciones-stack.md`                     | No aplica    | Sin cliente HTTP propio                                  |
| Librerías de logging                   | C    | `stack-tecnico.md`, `reglas-logs.md`           | Implementado | Pino                                                     |
| Librerías de test                      | C    | `stack-tecnico.md`, `recomendaciones-stack.md` | Cumplido     | D3                                                       |
| Librerías de autenticación             | C    | `stack-tecnico.md`, `recomendaciones-stack.md` | Cumplido     | D3                                                       |
| Cifrado de contraseñas                 | C    | `reglas-seguridad.md`                          | Cumplido     | Better Auth                                              |
| Librerías de IA                        | C    | `stack-tecnico.md`, `recomendaciones-stack.md` | Cumplido     | D3                                                       |
| Analítica                              | C    | `stack-tecnico.md`, `recomendaciones-stack.md` | Cumplido     | D3                                                       |
| Banner de cookies                      | C    | `recomendaciones-stack.md`                     | No aplica    | Solo cookies de sesión                                   |
| UI y componentes                       | C    | `stack-tecnico.md`, `recomendaciones-stack.md` | Cumplido     | D3                                                       |
| Fechas y utilidades                    | C    | `stack-tecnico.md`, `recomendaciones-stack.md` | Cumplido     | Temporal                                                 |
| Formularios                            | C    | `recomendaciones-stack.md`                     | No aplica    | Sin librería de formularios                              |
| WebSockets y tiempo real               | C    | `recomendaciones-stack.md`                     | No aplica    | Sin tiempo real                                          |
| Colas y mensajería                     | C    | `recomendaciones-stack.md`                     | No aplica    | Sin colas                                                |
| Almacenamiento de archivos             | C    | `recomendaciones-stack.md`                     | No aplica    | Sin archivos de persona                                  |
| CDN                                    | C    | `recomendaciones-stack.md`                     | No aplica    | CDN de Vercel                                            |
| Correo transaccional                   | C    | `recomendaciones-stack.md`                     | No aplica    | Sin correo implementado                                  |
| SMS                                    | C    | `recomendaciones-stack.md`                     | No aplica    | Sin SMS                                                  |
| CI/CD                                  | C    | `reglas-git.md`, `stack-tecnico.md`            | Cumplido     | R1                                                       |
| Contenedores y orquestación            | C    | `recomendaciones-stack.md`                     | No aplica    | Sin Docker                                               |
| Entornos de despliegue                 | C    | `stack-tecnico.md`                             | Cumplido     | D3                                                       |
| Gestión de secretos                    | C    | `stack-tecnico.md`, `reglas-seguridad.md`      | Cumplido     | Variables y Vercel                                       |
| Monitoreo y observabilidad             | C    | `stack-tecnico.md`                             | Cumplido     | Sentry                                                   |
| Arquitectura Hexagonal                 | C    | `stack-tecnico.md`                             | No aplica    | D4                                                       |
| Dependencias declaradas en manifiestos | C    | `stack-tecnico.md`                             | Parcial      | Lista crítica, no todas                                  |
| Infraestructura a registrar            | C    | `stack-tecnico.md`                             | Cumplido     | Agregada el 01/11/2026                                   |
| Ramas y flujo de trabajo               | C    | `reglas-git.md`, `stack-tecnico.md`            | Cumplido     | D3                                                       |
| Uso de IA en el producto               | C    | `docs/producto/plataforma.md`                  | Cumplido     | D3                                                       |
| Uso de IA para desarrollo              | C    | `stack-tecnico.md`                             | Cumplido     | D3                                                       |
| Internacionalización (registro)        | C    | `stack-tecnico.md`                             | No aplica    | D2                                                       |
| Idioma del repositorio                 | C    | `reglas-idioma.md`                             | Cumplido     | D1                                                       |
| Cookies y consentimiento               | C    | `stack-tecnico.md`, `reglas-frontend.md`       | No aplica    | Solo cookies de sesión                                   |
| Estrategia de listados                 | C    | `stack-tecnico.md`                             | Cumplido     | Agregada el 01/11/2026                                   |
| Persistencia del lado del cliente      | C    | `stack-tecnico.md`                             | Cumplido     | Agregada el 01/11/2026                                   |
| Infraestructura local de pruebas       | C    | `stack-tecnico.md`                             | Cumplido     | Agregada el 01/11/2026                                   |
| SEO y accesibilidad                    | C    | `stack-tecnico.md`, `checklist-lanzamiento.md` | Parcial      | Metadatos revisados; robots, sitemap y JSON-LD excluidos |
| Metadatos únicos por página            | C    | `app/**/page.tsx`                              | Implementado | Revisados y completados el 01/11/2026                    |
| Datos estructurados JSON-LD            | C    | No aplica                                      | Excluido     | App privada, sin indexación                              |
| Legal y cumplimiento                   | C    | `checklist-lanzamiento.md`                     | Excluido     | Descartado por la persona responsable el 01/11/2026      |
| Estado de lanzamiento                  | C    | `stack-tecnico.md`                             | Cumplido     | Agregada el 01/11/2026                                   |
| Tipo de proyecto para CI               | C    | `stack-tecnico.md`                             | Cumplido     | Agregada el 01/11/2026                                   |
| Monorepo y repos separados             | C    | `stack-tecnico.md`                             | Cumplido     | Sección existente desde la ronda 1                       |

## Sección 1. Documentación base

| Punto                                        | Cat. | Destino                                             | Estado      | Decisión              |
| -------------------------------------------- | ---- | --------------------------------------------------- | ----------- | --------------------- |
| Archivos mínimos en la raíz                  | C    | Raíz del repo                                       | Cumplido    | D3                    |
| Creación temprana de `.env` y `.env.example` | C    | `.env.example`, `apps/web`, `packages/db`           | Cumplido    | D6                    |
| `.env` por servicio en monorepo              | C    | `apps/web/.env.example`, `packages/db/.env.example` | Cumplido    | D6                    |
| Carpeta de docs del agente                   | C    | `docs/agentes/`                                     | Cumplido    | D3                    |
| Ubicación y versionado de la carpeta         | C    | `docs/agentes/`                                     | Cumplido    | D3                    |
| Estructura típica resultante                 | C    | `docs/agentes/`, `docs/producto/`                   | Cumplido    | Nombres propios       |
| Contenido mínimo de `AGENTS.md`              | C    | `AGENTS.md`                                         | Cumplido    | D3                    |
| Contenido de `BITACORA.md`                   | C    | `BITACORA.md`                                       | Cumplido    | Renombrada            |
| Archivo de faltantes                         | C    | `docs/pendientes-setup-ia.md`                       | Documentado | R6, con ciclo de vida |
| Ciclo de vida del archivo de faltantes       | C    | `docs/pendientes-setup-ia.md`                       | Documentado | R6                    |
| Faltantes complementario a la bitácora       | C    | `docs/pendientes-setup-ia.md`                       | Documentado | R6                    |

## Sección 2. Fragmentación de la documentación

| Punto                                        | Cat. | Destino                | Estado    | Decisión               |
| -------------------------------------------- | ---- | ---------------------- | --------- | ---------------------- |
| `AGENTS.md` como índice maestro              | C    | `AGENTS.md`            | Cumplido  | D3                     |
| Declaración de lectura                       | C    | `AGENTS.md`            | Cumplido  | D3                     |
| Red de seguridad con security e i18n-checker | C    | `reglas-validacion.md` | Cumplido  | R2                     |
| Límite de 500 a 600 líneas                   | C    | `AGENTS.md`            | Cumplido  | 198 líneas             |
| Derivación de reglas nuevas                  | C    | `AGENTS.md`            | Cumplido  | D3                     |
| Adopción de un `AGENTS.md` existente         | C    | `AGENTS.md`            | Cumplido  | D3                     |
| No renombrar ni reorganizar por cuenta       | C    | `AGENTS.md`            | Cumplido  | Reorg aprobada en D3   |
| Documentos referenciados por tema            | C    | `docs/agentes/`        | Cumplido  | D3                     |
| Documentos que superan 600 líneas            | C    | No aplica              | No aplica | Ningún documento llega |
| Regla de mantenimiento                       | C    | `AGENTS.md`            | Cumplido  | D3                     |

## Sección 3. Autoskill

| Punto                                        | Cat. | Destino                         | Estado      | Decisión          |
| -------------------------------------------- | ---- | ------------------------------- | ----------- | ----------------- |
| Respetar skills propias                      | C    | `stack-tecnico.md`              | Cumplido    | Skills instaladas |
| Recomendar autoskill si no hay skills        | C    | No aplica                       | No aplica   | Ya hay skills     |
| Documentar skills y agentes                  | C    | `AGENTS.md`, `stack-tecnico.md` | Cumplido    | D3                |
| Usar headroom, ruflo, graphify y claude-flow | C    | `stack-tecnico.md`              | Documentado | Opcionales        |
| Cargar skills antes de tocar código          | C    | `AGENTS.md`                     | Cumplido    | D3                |

## Sección 4. Idioma y estilo

| Punto                                         | Cat. | Destino            | Estado   | Decisión                      |
| --------------------------------------------- | ---- | ------------------ | -------- | ----------------------------- |
| Prohibición de identificadores en otro idioma | C    | `reglas-idioma.md` | Excluido | D1, excepción del repositorio |
| APIs y contratos en inglés                    | C    | `reglas-idioma.md` | Excluido | D1                            |
| Comentarios en español                        | C    | `reglas-idioma.md` | Cumplido | D1                            |
| Documentación en español                      | C    | `reglas-idioma.md` | Cumplido | D1                            |
| Mensajes de commit                            | C    | `reglas-idioma.md` | Cumplido | Español                       |
| Repositorio existente respeta su idioma       | C    | `reglas-idioma.md` | Cumplido | D1                            |
| Sin emojis, IA, guiones largos ni voseo       | C    | `reglas-idioma.md` | Cumplido | D1                            |

## Sección 5. Frontend

| Punto                                      | Cat. | Destino                                      | Estado       | Decisión                                                |
| ------------------------------------------ | ---- | -------------------------------------------- | ------------ | ------------------------------------------------------- |
| Anti-slop obligatorio en frontend          | C    | `reglas-ui.md`                               | Cumplido     | D5                                                      |
| Instalación y seis skills                  | C    | `reglas-ui.md`                               | Documentado  | D5                                                      |
| Anti-slop no reemplaza `design.md`         | C    | `reglas-ui.md`                               | Cumplido     | D5                                                      |
| Delivery Gate antes de cerrar              | C    | `reglas-ui.md`, `reglas-validacion.md`       | Documentado  | Revisión del resultado                                  |
| Asincronía y loading                       | C    | `reglas-frontend.md`                         | Cumplido     | Código actual                                           |
| Botones deshabilitados durante la petición | C    | `reglas-frontend.md`                         | Cumplido     | Código actual                                           |
| Pantalla de arranque                       | E    | `app/loading.tsx`                            | Implementado | 01/11/2026                                              |
| Skeletons al cambiar de sección            | E    | `components/carga/esqueletos.tsx`            | Implementado | 01/11/2026                                              |
| Skeletons solo para secciones              | C    | `reglas-frontend.md`                         | Cumplido     | D3                                                      |
| Mobile-first y viewport 390x600            | C    | `reglas-frontend.md`                         | Cumplido     | D3                                                      |
| Ciclo de vida y limpieza de efectos        | C    | `reglas-frontend.md`                         | Cumplido     | D3                                                      |
| Estados de carga, error, vacío y éxito     | C    | `reglas-frontend.md`                         | Cumplido     | D3                                                      |
| Confirmación de acciones destructivas      | C    | `reglas-frontend.md`                         | Cumplido     | D3                                                      |
| Excepciones con toast                      | C    | `reglas-frontend.md`                         | Cumplido     | D3                                                      |
| Seguridad en el cliente                    | C    | `reglas-frontend.md`, `reglas-seguridad.md`  | Cumplido     | D3                                                      |
| Campo de contraseña con ojo                | C    | `reglas-frontend.md`                         | Cumplido     | D3                                                      |
| Navegación y jerarquía                     | C    | `reglas-frontend.md`                         | Cumplido     | D3                                                      |
| Flecha de retroceso                        | E    | `components/navegacion/boton-retroceder.tsx` | Implementado | 01/11/2026                                              |
| Restauración al retroceder                 | E    | `components/restaurar-scroll.tsx`            | Implementado | Scroll y foco restaurados el 01/11/2026                 |
| Diseño de URLs                             | C    | `reglas-frontend.md`                         | Cumplido     | Slugs existentes                                        |
| Responsive con menú móvil                  | C    | `reglas-frontend.md`                         | Cumplido     | Barra inferior móvil                                    |
| Modularidad                                | C    | `reglas-frontend.md`                         | Cumplido     | D3                                                      |
| Tokens y prohibición de hardcoding         | C    | `reglas-ui.md`, `design.md`                  | Cumplido     | D3                                                      |
| Debounce en búsquedas                      | E    | `hooks/use-debounce.ts`                      | Implementado | 01/11/2026                                              |
| Virtualización de listas largas            | E    | No aplica                                    | No aplica    | Ninguna lista supera 100                                |
| Imágenes WebP o AVIF con `srcset`          | E    | No aplica                                    | No aplica    | Sin imágenes raster                                     |
| Lighthouse 90 en móvil                     | E    | `reglas-frontend.md`                         | Excluido     | Descartado por la persona responsable el 01/11/2026     |
| Accesibilidad                              | C    | `reglas-frontend.md`                         | Cumplido     | D3                                                      |
| Tipado estricto                            | C    | `reglas-frontend.md`                         | Cumplido     | D3                                                      |
| Flujo de autenticación completo            | E    | `reglas-frontend.md`, `reglas-backend.md`    | Cumplido     | Sin verificación por correo por decisión del 01/11/2026 |
| CRUD de usuario y Ajustes                  | E    | `components/ajustes/`                        | Implementado | Perfil, seguridad, sesiones y privacidad el 01/11/2026  |
| Server-Side Events                         | C    | `reglas-frontend.md`                         | No aplica    | Sin SSE                                                 |
| Internacionalización                       | C    | `reglas-frontend.md`                         | No aplica    | D2                                                      |
| Errores de validación bajo el input        | E    | `components/formularios/mensaje-error.tsx`   | Implementado | Login, registro y formularios de Ajustes                |
| Listados y paginación                      | C    | `reglas-frontend.md`                         | Cumplido     | Backend y URL                                           |
| Página 404 personalizada                   | E    | `app/not-found.tsx`                          | Implementado | 01/11/2026                                              |
| Banner de cookies                          | C    | `reglas-frontend.md`                         | No aplica    | Solo cookies de sesión                                  |
| Una sola CTA por pantalla                  | C    | `reglas-frontend.md`                         | Pendiente    | Sin auditar                                             |

## Sección 6. Backend

| Punto                                         | Cat. | Destino                                               | Estado       | Decisión                                   |
| --------------------------------------------- | ---- | ----------------------------------------------------- | ------------ | ------------------------------------------ |
| Código por dominio y Hexagonal                | C    | `reglas-backend.md`, `stack-tecnico.md`               | No aplica    | D4                                         |
| Event-Driven y SSE                            | C    | `stack-tecnico.md`                                    | No aplica    | Sin flujos asíncronos                      |
| Prohibición de hardcoding de datos de negocio | C    | `reglas-conducta.md`, `reglas-backend.md`             | Cumplido     | D3                                         |
| Validación estricta en el punto de entrada    | C    | `reglas-backend.md`                                   | Cumplido     | Zod                                        |
| Manejo de errores                             | C    | `reglas-backend.md`                                   | Cumplido     | `withErrorHandler`                         |
| Acceso a datos                                | C    | `reglas-backend.md`                                   | Cumplido     | Drizzle                                    |
| Paginación, búsqueda y filtros                | C    | `reglas-backend.md`                                   | Cumplido     | D3                                         |
| Idempotencia y control de abuso               | C    | `reglas-backend.md`                                   | Cumplido     | D3                                         |
| Flujo de autenticación                        | B    | `reglas-backend.md`                                   | Cumplido     | Sin verificación por correo por decisión   |
| CRUD de usuario y eliminación                 | E    | `app/api/cuenta`, `components/ajustes/privacidad.tsx` | Implementado | Eliminación básica el 01/11/2026           |
| Borrado, migraciones con rollback y UTC       | C    | `reglas-backend.md`                                   | Pendiente    | Rollback y backups pendientes por decisión |
| Seguridad en aplicaciones con IA              | C    | `reglas-seguridad.md`                                 | Cumplido     | D3                                         |

## Sección 7. Logs

| Punto                      | Cat. | Destino           | Estado       | Decisión |
| -------------------------- | ---- | ----------------- | ------------ | -------- |
| Qué deben mostrar los logs | C    | `reglas-logs.md`  | Cumplido     | D3       |
| Herramienta de logging     | C    | `lib/registro.ts` | Implementado | Pino     |
| Qué nunca deben mostrar    | C    | `reglas-logs.md`  | Cumplido     | D3       |
| `trace_id` en errores      | C    | `reglas-logs.md`  | Cumplido     | D3       |

## Sección 8. Al terminar una tarea

| Punto                         | Cat. | Destino                                       | Estado   | Decisión               |
| ----------------------------- | ---- | --------------------------------------------- | -------- | ---------------------- |
| Reporte al usuario            | C    | `reglas-reporte.md`                           | Cumplido | D3                     |
| Build delegado al gancho      | C    | `reglas-reporte.md`, `reglas-verificacion.md` | Cumplido | D3                     |
| Pruebas de infraestructura    | C    | `reglas-reporte.md`                           | Cumplido | D3                     |
| Capturas con Playwright       | C    | `reglas-verificacion.md`                      | Cumplido | D3                     |
| Viewport 390x600              | C    | `reglas-verificacion.md`                      | Cumplido | D3                     |
| Bitácora del trabajo          | C    | `BITACORA.md`                                 | Cumplido | Renombrada             |
| Campos mínimos de la bitácora | C    | `BITACORA.md`                                 | Cumplido | R6                     |
| Comentario resumen con enlace | C    | `reglas-reporte.md`                           | Cumplido | Agregado el 01/11/2026 |
| Lectura completa del issue    | C    | `reglas-reporte.md`                           | Cumplido | D3                     |

## Sección 9. Git y automatización

| Punto                                                 | Cat. | Destino                              | Estado       | Decisión |
| ----------------------------------------------------- | ---- | ------------------------------------ | ------------ | -------- |
| Detección de ramas                                    | C    | `reglas-git.md`                      | Cumplido     | D3       |
| Prohibición de crear ramas de entorno                 | C    | `reglas-git.md`                      | Cumplido     | D3       |
| Ramas de producción como zona prohibida               | C    | `reglas-git.md`                      | Cumplido     | D3       |
| Operaciones del agente                                | C    | `reglas-git.md`                      | Cumplido     | D3       |
| Confirmación antes de producción                      | C    | `reglas-conducta.md`                 | Cumplido     | D3       |
| En autónomo no ejecuta sin respuesta                  | C    | `reglas-git.md`                      | Documentado  | Ronda 2  |
| Pre-commit con typecheck, lint, prettier y shellcheck | D    | `.husky/pre-commit`                  | Implementado | R3       |
| Pre-push con test, integridad y build                 | C    | `.husky/pre-push`                    | Cumplido     | D3       |
| El pre-push borra la carpeta del build                | D    | `.husky/pre-push`                    | Implementado | R4       |
| CI según tipo de proyecto                             | C    | `reglas-git.md`                      | Cumplido     | R1       |
| Catálogo de jobs para proyectos no personales         | C    | `reglas-git.md`                      | Documentado  | Ronda 2  |
| Duración de los tests                                 | C    | `reglas-git.md`, `reglas-esperas.md` | Cumplido     | D3       |
| Templates de PR e issues                              | C    | `.github/`                           | Cumplido     | R5       |
| Palabras clave de GitHub                              | C    | `.github/`                           | Cumplido     | D3       |
| Secciones de variables y cobertura en el PR           | C    | `.github/PULL_REQUEST_TEMPLATE.md`   | Cumplido     | Ronda 1  |

## Sección 10. Conducta

| Punto                                        | Cat. | Destino                              | Estado      | Decisión               |
| -------------------------------------------- | ---- | ------------------------------------ | ----------- | ---------------------- |
| Sin scope creep y preservación               | C    | `reglas-conducta.md`                 | Cumplido    | D3                     |
| Archivos de bloqueo y versiones              | C    | `reglas-conducta.md`                 | Cumplido    | D3                     |
| Autocorrección previa                        | C    | `reglas-conducta.md`                 | Cumplido    | D3                     |
| `.env.example` en la misma tarea             | C    | `reglas-conducta.md`                 | Cumplido    | D3                     |
| Registro en bitácora                         | C    | `BITACORA.md`                        | Cumplido    | R6                     |
| Contexto completo                            | C    | `reglas-reporte.md`                  | Cumplido    | D3                     |
| Autorización para infraestructura de prueba  | C    | `reglas-conducta.md`                 | Cumplido    | D3                     |
| Secretos por CLI solo en dev                 | C    | `reglas-conducta.md`                 | No aplica   | Sin gestor de secretos |
| Herramientas del entorno                     | C    | `reglas-conducta.md`                 | Cumplido    | D3                     |
| Esperas por condición                        | C    | `reglas-esperas.md`                  | Cumplido    | D3                     |
| Confirmar rama y entorno antes de ejecutar   | C    | `reglas-git.md`                      | Cumplido    | D3                     |
| Modo Auditoría                               | C    | `recomendaciones-stack.md`           | Cumplido    | D3                     |
| Idioma del código                            | C    | `reglas-idioma.md`                   | Excluido    | D1                     |
| Hardcoding de datos y estilos                | C    | `reglas-conducta.md`, `reglas-ui.md` | Cumplido    | D3                     |
| Aviso de costos de CI                        | C    | `reglas-git.md`                      | Cumplido    | R1                     |
| Selector sin texto libre cuando hay opciones | C    | `reglas-conducta.md`                 | Documentado | Ronda 2                |
| Marcas de IA preexistentes                   | C    | `reglas-conducta.md`                 | Documentado | Ronda 2                |

## Sección 11. Validación al cierre

| Punto                               | Cat. | Destino                | Estado       | Decisión |
| ----------------------------------- | ---- | ---------------------- | ------------ | -------- |
| Una vez por tarea                   | C    | `reglas-validacion.md` | Cumplido     | D3       |
| El merge local no repite la corrida | C    | `reglas-validacion.md` | Cumplido     | D3       |
| Verificar si ya corrió              | C    | `reglas-validacion.md` | Cumplido     | D3       |
| Registrar subagentes en bitácora    | C    | `reglas-validacion.md` | Implementado | R2       |
| `security` en toda tarea            | C    | `reglas-validacion.md` | Implementado | R2       |
| `i18n-checker` solo si hay i18n     | C    | `reglas-validacion.md` | No aplica    | D2       |
| `reviewer` opcional                 | C    | `reglas-validacion.md` | Cumplido     | D5       |
| `tester` opcional                   | C    | `reglas-validacion.md` | Cumplido     | D5       |
| Instalación de skills obligatorias  | C    | `stack-tecnico.md`     | Documentado  | D5       |

## Sección 12. Herencia en los prompts

| Punto                              | Cat. | Destino                            | Estado       | Decisión      |
| ---------------------------------- | ---- | ---------------------------------- | ------------ | ------------- |
| Detectar stack e infraestructura   | C    | `AGENTS.md`                        | Cumplido     | D3            |
| Detectar ramas                     | C    | `reglas-git.md`                    | Cumplido     | D3            |
| Leer `AGENTS.md` completo          | C    | `AGENTS.md`                        | Cumplido     | D3            |
| Declarar lecturas                  | C    | `AGENTS.md`                        | Cumplido     | D3            |
| Cargar skills                      | C    | `AGENTS.md`                        | Cumplido     | D3            |
| Aplicar reglas activas             | C    | `AGENTS.md`                        | Cumplido     | D3            |
| Usar librerías existentes          | C    | `reglas-conducta.md`               | Cumplido     | D3            |
| Subagentes al cierre               | C    | `reglas-validacion.md`             | Implementado | R2            |
| Leer contexto de issues y PRs      | C    | `reglas-reporte.md`                | Cumplido     | D3            |
| Documentar en bitácora             | C    | `BITACORA.md`                      | Cumplido     | R6            |
| Probar contra infraestructura real | C    | `reglas-reporte.md`                | Cumplido     | D3            |
| Esperar por condición              | C    | `reglas-esperas.md`                | Cumplido     | D3            |
| Derivar reglas nuevas              | C    | `AGENTS.md`                        | Cumplido     | D3            |
| Selector interactivo               | C    | `reglas-conducta.md`               | Cumplido     | D3            |
| Frenar antes de producción         | C    | `reglas-conducta.md`               | Cumplido     | D3            |
| Archivo de faltantes               | C    | `docs/pendientes-setup-ia.md`      | Documentado  | R6            |
| Idiomas sin inventar               | C    | `reglas-idioma.md`                 | No aplica    | D2            |
| autoskill si no hay skills         | C    | No aplica                          | No aplica    | Ya hay skills |
| Anti-slop en frontend              | C    | `reglas-ui.md`                     | Cumplido     | D5            |
| Cobertura en el body del PR        | C    | `.github/PULL_REQUEST_TEMPLATE.md` | Cumplido     | Ronda 1       |
| Modo Auditoría                     | C    | `recomendaciones-stack.md`         | Cumplido     | D3            |
| Idioma del código                  | C    | `reglas-idioma.md`                 | Excluido     | D1            |
| Hardcoding                         | C    | `reglas-conducta.md`               | Cumplido     | D3            |
| Hexagonal                          | C    | `stack-tecnico.md`                 | No aplica    | D4            |
| CI y costos                        | C    | `reglas-git.md`                    | Cumplido     | R1            |

## Sección 13. Esperas

| Punto                                  | Cat. | Destino             | Estado   | Decisión |
| -------------------------------------- | ---- | ------------------- | -------- | -------- |
| Prohibido `sleep` fijo                 | C    | `reglas-esperas.md` | Cumplido | D3       |
| Espera por condición real              | C    | `reglas-esperas.md` | Cumplido | D3       |
| Topes de 5 minutos y 60 a 120 segundos | C    | `reglas-esperas.md` | Cumplido | D3       |
| Diagnóstico al llegar al tope          | C    | `reglas-esperas.md` | Cumplido | D3       |
| Suites y E2E con `timeout 300`         | C    | `reglas-esperas.md` | Cumplido | D3       |
| Herramientas del entorno se preguntan  | C    | `reglas-esperas.md` | Cumplido | D3       |

## Tips y recordatorios

| Punto                                      | Cat. | Destino                  | Estado      | Decisión           |
| ------------------------------------------ | ---- | ------------------------ | ----------- | ------------------ |
| `bin/lupe-start`                           | C    | `bin/lupe-start`         | Cumplido    | Ya estaba          |
| ruflo, graphify, claude-flow y headroom    | C    | `stack-tecnico.md`       | Documentado | Opcionales         |
| Playwright visible y sin cierre automático | C    | `reglas-verificacion.md` | Cumplido    | D3                 |
| Limitaciones de Playwright                 | C    | `reglas-verificacion.md` | Cumplido    | D3                 |
| Correos de prueba sin captcha              | C    | `reglas-verificacion.md` | Cumplido    | mail.tm y Maildrop |
| Extensiones de VS Code y virtualización    | C    | `reglas-conducta.md`     | Documentado | Ronda 2            |
| Umbral de 1500 cambios por API             | C    | `reglas-conducta.md`     | Documentado | Ronda 2            |
| Revisión de rastros de IA                  | C    | `reglas-conducta.md`     | Documentado | Ronda 2            |
| Peso del repositorio por capturas          | C    | `reglas-conducta.md`     | Documentado | Ronda 2            |

## Revisión de seguridad (01/11/2026)

`security-auditor` revisó el diff de esta ronda. Hallazgos y estado:

- SEC-001, eliminación sin reautenticación: corregido, el endpoint exige la contraseña actual y la verifica en el servidor.
- SEC-002, redirección abierta en el inicio de sesión: corregido, el destino se resuelve con `URL` y se compara el origen.
- SEC-003, datos personales que sobreviven al borrado: pendiente. `ai_logs` y `ai_cache` conservan contenido sin vínculo al usuario, y `verifications` guarda el correo. Requiere migración.
- SEC-004, sin rate limiting en la cuenta: corregido con `consumirLimite`.
- SEC-005, auditoría insuficiente del borrado: corregido, el log lleva `traceId` y `userId`.
- SEC-006, el navegador conserva datos: corregido, se limpian `sessionStorage`, las claves `lingua:` de `localStorage` y las cachés antes de redirigir.
- SEC-007, enumeración de cuentas en el registro: pendiente, requiere mensaje neutro y aviso por correo.
- SEC-008, nombre sin validar en el servidor: corregido con la ruta `PATCH /api/cuenta/perfil` y Zod.
- Cabeceras de seguridad (`X-Frame-Options`, CSP, `frame-ancestors`): pendiente.

## Cobertura

Totales por estado:

- Cumplido: 155
- Parcial: 2
- Implementado: 17
- Documentado: 17
- Pendiente: 2
- No aplica: 29
- Excluido: 7
- Total de puntos: 229

Los excluidos son las reglas de idioma (D1) y las decisiones de la ronda 3 que la persona responsable descartó. Los que no aplican son las categorías del catálogo que Lingua no usa y los servicios que no tiene. Los pendientes son decisiones de producto o funcionalidades que no dependen de documentación y están listados al final.

## Fases de la ronda 2 (01/11/2026)

Cada casilla indica si el trabajo es documentar o implementar.

- [x] Documentar: ampliar `recomendaciones-stack.md` con el catálogo completo de la Sección 0.
- [x] Documentar: agregar a `stack-tecnico.md` estrategia de listados, persistencia del cliente, infraestructura local, estado de lanzamiento, tipo de proyecto, backups, HTTPS y servicios no usados.
- [x] Documentar: `security-auditor` en toda tarea y registro de subagentes en la bitácora.
- [x] Documentar: reglas menores de conducta (marcas preexistentes, selector, VS Code, 1500 cambios, rastros de IA, peso del repo).
- [x] Documentar: ciclo de vida del archivo de faltantes y su referencia en `AGENTS.md`.
- [x] Implementar: `shellcheck` en el pre-commit.
- [x] Implementar: limpieza del build al terminar el pre-push.
- [x] Documentar: catálogo de jobs de CI para proyectos no personales.
- [x] Documentar: esta matriz de trazabilidad.

## Fases de la ronda 3 (01/11/2026)

Cada casilla indica si el trabajo es documentar o implementar.

- [x] Implementar: página 404 personalizada (`app/not-found.tsx`).
- [x] Implementar: metadatos únicos por página (Ajustes y portada).
- [x] Implementar: flecha de retroceso (`components/navegacion/boton-retroceder.tsx`).
- [x] Implementar: restauración del foco al retroceder (`components/restaurar-scroll.tsx`).
- [x] Implementar: errores de validación bajo el input (`components/formularios/mensaje-error.tsx`, login, registro y Ajustes).
- [x] Implementar: Ajustes completo con perfil, seguridad, sesiones y privacidad (`components/ajustes/`).
- [x] Implementar: eliminación básica de cuenta (`app/api/cuenta/route.ts`, `components/ajustes/privacidad.tsx`).
- [x] Documentar: matriz actualizada con las filas corregidas y los puntos nuevos.
- [x] Documentar: exclusiones registradas con motivo y autor.

## Exclusiones y pendientes

Excluidos por decisión de la persona responsable el 01/11/2026 (R7 a R12):

- [x] Verificación por correo. Descartada.
- [x] Aviso legal y política de privacidad. Descartados.
- [x] Lighthouse móvil. Descartado.
- [x] Robots, sitemap y JSON-LD. No aplican: app privada.
- [x] Base de prueba separada. No aplica: app privada, misma base con limpieza.

Pendientes:

- [ ] Rollback de migraciones y backups con restauración probada. Decisión: dejarlo pendiente (R14).
- [ ] Una sola CTA por pantalla. Sin auditar.
- [ ] Listado completo de dependencias desde el lockfile. Hoy se registran las críticas.
- [ ] Contenido personal en `ai_logs` y `ai_cache` tras borrar la cuenta (SEC-003). Requiere migración.
- [ ] Enumeración de cuentas en el registro (SEC-007). Requiere mensaje neutro y aviso por correo.
- [ ] Cabeceras de seguridad: `X-Frame-Options`, CSP y `frame-ancestors`.
