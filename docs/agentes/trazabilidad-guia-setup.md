# Trazabilidad de la guía de setup

Qué punto de la guía de setup está en el repositorio, dónde vive y qué se excluyó.
Fuente: `setup-para-programar-algo.md`, 1733 líneas después de las ediciones autorizadas del 15/12/2026, 15 encabezados `##` (Secciones 0 a 13 más Tips) y 3 bloques sin encabezado (Introducción, Reglas de trabajo entre nosotros y Tips y recordatorios personales).
Fecha de esta revisión: 15/12/2026.

La fuente literal tiene 946 viñetas `- ` y 23 reglas numeradas, 969 puntos literales. Para que la matriz sea legible se agrupan por punto temático con el rango de líneas que cubre cada fila; ninguna viñeta queda fuera de un rango. Las cabeceras de sección no cuentan como punto.

## Cómo se lee

- **Categoría:** A ya existe, B parcial, C regla o documentación, D cambio de código o configuración, E funcionalidad nueva, F no aplica.
- **Estado:** Cumplido, Parcial, Implementado, Documentado, Pendiente, No aplica, Excluido.
- **Destino:** archivo y sección donde vive el punto. Si está vacío, el punto no está en el repositorio.
- **Decisión:** quién lo aprobó y cuándo. Las exclusiones siempre llevan motivo.
- **Regla escrita, funcionalidad pendiente:** se usa en los puntos que quedaron documentados sin implementar código; nunca se marcan como hechos.

Regla de cierre: si un punto no tiene destino ni exclusión con motivo, la guía no está cubierta.

## Decisiones registradas

| Código | Decisión                                                                                                                                                                          | Fecha      | Quién               |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------- |
| D1     | El repositorio queda en español, incluidos identificadores, tablas y rutas. Excepción documentada a la regla de inglés. Ratificada el 15/12/2026 frente a la guía de 1733 líneas. | 01/11/2026 | Persona responsable |
| D2     | Lingua es monolingüe. No se adopta i18n.                                                                                                                                          | 01/11/2026 | Persona responsable |
| D3     | `AGENTS.md` se divide en índice y documentos temáticos.                                                                                                                           | 01/11/2026 | Persona responsable |
| D4     | Se respeta el App Router. Hexagonal no aplica y queda justificado.                                                                                                                | 01/11/2026 | Persona responsable |
| D5     | `security-auditor` en toda tarea y `i18n-checker` cuando exista i18n. Anti-slop obligatorio en frontend.                                                                          | 01/11/2026 | Persona responsable |
| D6     | Un `.env.example` por paquete que consume variables.                                                                                                                              | 01/11/2026 | Persona responsable |
| R1     | Sin CI en la nube en proyecto personal privado. Se elimina el workflow. Ratificado el 15/12/2026.                                                                                 | 01/11/2026 | Persona responsable |
| R2     | `security-auditor` pasa a ejecutarse en toda tarea, no solo en áreas sensibles.                                                                                                   | 01/11/2026 | Persona responsable |
| R3     | `shellcheck` se agrega al pre-commit.                                                                                                                                             | 01/11/2026 | Persona responsable |
| R4     | El pre-push borra `.next` y `.turbo` al terminar.                                                                                                                                 | 01/11/2026 | Persona responsable |
| R5     | Los templates de issues quedan en `.yml`, no en `.md`.                                                                                                                            | 01/11/2026 | Persona responsable |
| R6     | `docs/pendientes-setup-ia.md` es el archivo de faltantes y se referencia desde `AGENTS.md`.                                                                                       | 01/11/2026 | Persona responsable |
| R7     | Página 404 personalizada implementada.                                                                                                                                            | 01/11/2026 | Persona responsable |
| R8     | Robots, sitemap y JSON-LD no aplican: la app es privada.                                                                                                                          | 01/11/2026 | Persona responsable |
| R9     | Verificación por correo descartada. Ratificada el 15/12/2026 con issue #70.                                                                                                       | 01/11/2026 | Persona responsable |
| R10    | Aviso legal y política de privacidad descartados. Ratificada el 15/12/2026 con issue #72.                                                                                         | 01/11/2026 | Persona responsable |
| R11    | Lighthouse descartado. Reemplazada el 15/12/2026 por R17 al aprobar la medición local de rendimiento.                                                                             | 01/11/2026 | Persona responsable |
| R12    | Sin base de prueba separada: app privada, misma base con limpieza. Ratificada el 15/12/2026.                                                                                      | 01/11/2026 | Persona responsable |
| R13    | Ajustes completo y eliminación básica de cuenta implementados.                                                                                                                    | 01/11/2026 | Persona responsable |
| R14    | Rollback de migraciones y backups quedan pendientes. Backups descartados por ahora por R19 el 15/12/2026.                                                                         | 01/11/2026 | Persona responsable |
| D7     | `security-auditor` en toda tarea alineado en `AGENTS.md` y `stack-tecnico.md`.                                                                                                    | 15/12/2026 | Usuario             |
| D8     | `design.md` se renombra a `DESIGN.md`; se actualizan referencias.                                                                                                                 | 15/12/2026 | Usuario             |
| D9     | La API actual se mantiene sin versionar; issue #71 para versionado y estilo RESTful.                                                                                              | 15/12/2026 | Usuario             |
| D10    | Se mantienen D1, R1, R9, R10 y R12 frente a los conflictos de la guía nueva.                                                                                                      | 15/12/2026 | Usuario             |
| D11    | Se aplican todas las actualizaciones documentales propuestas de la guía nueva.                                                                                                    | 15/12/2026 | Usuario             |
| D12    | Se crean issues #70 (verificación por correo), #71 (versionado de API) y #72 (legal y privacidad).                                                                                | 15/12/2026 | Usuario             |
| R15    | E2E eliminados: specs, scripts `test:e2e*`, dependencia `@playwright/test` y referencias.                                                                                         | 15/12/2026 | Usuario             |
| R16    | Ganchos condicionales por tipo de archivo y validaciones de migraciones y `.env.example` implementados.                                                                           | 15/12/2026 | Usuario             |
| R17    | Medición local de rendimiento implementada con `lighthouse` y bundle gzip (`pnpm perf`). Reemplaza R11.                                                                           | 15/12/2026 | Usuario             |
| R18    | 2FA, spam en formularios y exportación de cuenta/SEC-003/SEC-007 quedan como regla escrita, funcionalidad pendiente.                                                              | 15/12/2026 | Usuario             |
| R19    | Auditoría continua de accesibilidad y política de backups descartadas por ahora.                                                                                                  | 15/12/2026 | Usuario             |
| R20    | Documento maestro editado en el Conflicto 3 (Secciones 0 y 9), el Conflicto 4 (Secciones 6, 8 y 10) y el Conflicto 10 (Tips).                                                     | 15/12/2026 | Usuario             |
| R21    | `design.md` renombrado a `DESIGN.md` y referencias actualizadas.                                                                                                                  | 15/12/2026 | Usuario             |

## Bloque sin número: Introducción y Reglas de trabajo

| Punto                                                       | Líneas | Cat. | Destino                                                     | Estado   | Decisión |
| ----------------------------------------------------------- | ------ | ---- | ----------------------------------------------------------- | -------- | -------- |
| Introducción: idioma, estilo, alcance condicional por stack | 1-7    | C    | `AGENTS.md`, `docs/agentes/reglas-idioma.md`                | Cumplido | D1       |
| Regla 1: tabla de decisión al modificar reglas              | 11     | C    | `docs/agentes/reglas-conducta.md` sección Reglas de trabajo | Cumplido | D3       |
| Regla 2: duplicados                                         | 13     | C    | `docs/agentes/reglas-conducta.md` sección Reglas de trabajo | Cumplido | D3       |
| Regla 3: decisiones pendientes                              | 15     | C    | `docs/agentes/reglas-conducta.md` sección Reglas de trabajo | Cumplido | D3       |
| Regla 4: estilo de comunicación                             | 17     | C    | `docs/agentes/reglas-idioma.md`, `reglas-conducta.md`       | Cumplido | D1       |
| Regla 5: regla universal de existencia                      | 19     | C    | `docs/agentes/reglas-conducta.md` sección Precedencia       | Cumplido | D3       |

## Sección 0. Detección de stack e infraestructura

| Punto                                          | Líneas  | Cat. | Destino                                                                                         | Estado       | Decisión                          |
| ---------------------------------------------- | ------- | ---- | ----------------------------------------------------------------------------------------------- | ------------ | --------------------------------- |
| Regla universal de existencia                  | 27-36   | C    | `docs/agentes/reglas-conducta.md`                                                               | Cumplido     | D3                                |
| Uso exhaustivo del framework y librerías       | 38-49   | B    | `docs/agentes/reglas-conducta.md` sección Dependencias y versiones                              | Documentado  | D11                               |
| Modo Auditoría                                 | 51-68   | C    | `docs/agentes/recomendaciones-stack.md`                                                         | Cumplido     | D3                                |
| Auditoría de ganchos y selector de 4 preguntas | 70-90   | C    | `docs/agentes/reglas-git.md` sección Modo Auditoría de ganchos                                  | Documentado  | D11                               |
| Frontend: framework, alternativas y criterio   | 96-102  | C    | `docs/agentes/stack-tecnico.md`, `recomendaciones-stack.md`                                     | Cumplido     | D3                                |
| Estrategia de renderizado y verificación       | 104-153 | C    | `docs/agentes/stack-tecnico.md` sección Estrategia de renderizado                               | Documentado  | D11                               |
| Backend: framework y alternativas              | 155-159 | C    | `docs/agentes/stack-tecnico.md`, `recomendaciones-stack.md`                                     | Cumplido     | D3                                |
| Base de datos y alternativas                   | 161-165 | C    | `docs/agentes/stack-tecnico.md`, `recomendaciones-stack.md`                                     | Cumplido     | D3                                |
| ORM, query builder y relación con migraciones  | 167-172 | C    | `docs/agentes/stack-tecnico.md`, `reglas-backend.md`                                            | Cumplido     | D3, D10                           |
| Sistema de estilos                             | 174-178 | C    | `docs/agentes/stack-tecnico.md`, `recomendaciones-stack.md`                                     | Cumplido     | D3                                |
| Gestor de estado del frontend                  | 180-190 | B    | `docs/agentes/stack-tecnico.md`, `reglas-frontend.md` sección Estado                            | Documentado  | D11                               |
| Librería de i18n                               | 192-196 | F    | `docs/agentes/stack-tecnico.md`                                                                 | No aplica    | D2                                |
| Validación de esquemas                         | 198-202 | C    | `docs/agentes/stack-tecnico.md`                                                                 | Cumplido     | D3                                |
| Cliente HTTP en frontend y backend             | 204-215 | C    | `docs/agentes/recomendaciones-stack.md`                                                         | Cumplido     | D3                                |
| Herramientas para pruebas manuales de API      | 217-223 | C    | `docs/agentes/recomendaciones-stack.md` sección Herramientas para pruebas manuales              | Documentado  | D11                               |
| Librerías de logging                           | 225-233 | C    | `docs/agentes/stack-tecnico.md`, `reglas-logs.md`                                               | Cumplido     | Pino                              |
| Linters y formateadores                        | 235-280 | B    | `docs/agentes/stack-tecnico.md` sección Linters y formateadores, `reglas-conducta.md`           | Documentado  | D11                               |
| Librerías de test                              | 282-287 | C    | `docs/agentes/stack-tecnico.md`, `recomendaciones-stack.md`                                     | Cumplido     | D11                               |
| Infraestructura para tests de integración      | 289-296 | B    | `docs/agentes/reglas-backend.md` sección Migraciones; documento maestro Secciones 0 y 9         | Parcial      | R12, R20                          |
| Librerías de autenticación y cifrado           | 298-312 | C    | `docs/agentes/stack-tecnico.md`, `reglas-seguridad.md`                                          | Cumplido     | Better Auth                       |
| Librerías de integración con IA                | 314-320 | C    | `docs/agentes/stack-tecnico.md`                                                                 | Cumplido     | D3                                |
| Analítica                                      | 322-327 | C    | `docs/agentes/stack-tecnico.md`, `recomendaciones-stack.md`                                     | Cumplido     | D3                                |
| Banner de cookies                              | 329-332 | F    | `docs/agentes/stack-tecnico.md`, `reglas-frontend.md`                                           | No aplica    | Solo cookies de sesión            |
| UI y componentes                               | 334-340 | C    | `docs/agentes/stack-tecnico.md`                                                                 | Cumplido     | D3                                |
| Fechas y utilidades                            | 342-345 | C    | `docs/agentes/stack-tecnico.md`                                                                 | Cumplido     | Temporal                          |
| Formularios                                    | 347-350 | C    | `docs/agentes/recomendaciones-stack.md`                                                         | Cumplido     | D3                                |
| WebSockets y tiempo real                       | 352-358 | F    | `docs/agentes/stack-tecnico.md`                                                                 | No aplica    | Sin tiempo real                   |
| Colas y mensajería                             | 360-363 | F    | `docs/agentes/stack-tecnico.md`                                                                 | No aplica    | Sin colas                         |
| Almacenamiento de archivos                     | 365-368 | F    | `docs/agentes/stack-tecnico.md`                                                                 | No aplica    | Sin archivos                      |
| CDN                                            | 370-373 | F    | `docs/agentes/stack-tecnico.md`                                                                 | No aplica    | CDN de Vercel                     |
| Correo transaccional y SMS                     | 375-383 | F    | `docs/agentes/stack-tecnico.md`                                                                 | No aplica    | R9; sin SMS                       |
| CI/CD                                          | 385-389 | C    | `docs/agentes/reglas-git.md`, `stack-tecnico.md`                                                | Cumplido     | R1                                |
| Contenedores y orquestación                    | 391-395 | F    | `docs/agentes/stack-tecnico.md`                                                                 | No aplica    | Sin Docker                        |
| Entornos de despliegue                         | 397-402 | C    | `docs/agentes/stack-tecnico.md`                                                                 | Cumplido     | D3                                |
| Gestión de secretos                            | 404-408 | C    | `docs/agentes/stack-tecnico.md`, `reglas-seguridad.md`                                          | Cumplido     | Variables y Vercel                |
| Monitoreo y observabilidad                     | 410-415 | C    | `docs/agentes/stack-tecnico.md`                                                                 | Cumplido     | Sentry                            |
| Versiones de runtime                           | 417-427 | B    | `docs/agentes/stack-tecnico.md` sección Versión de runtime                                      | Documentado  | D11                               |
| Licencia del proyecto                          | 429-436 | C    | `docs/agentes/stack-tecnico.md` sección Licencia y versionado                                   | Documentado  | D11                               |
| Política de versionado y releases              | 438-445 | C    | `docs/agentes/stack-tecnico.md` sección Licencia y versionado                                   | Documentado  | D11                               |
| Pagos                                          | 447-453 | F    | `docs/agentes/recomendaciones-stack.md`                                                         | No aplica    | Sin pagos                         |
| CMS                                            | 455-463 | F    | `docs/agentes/recomendaciones-stack.md`                                                         | No aplica    | Sin CMS                           |
| Motor de búsqueda                              | 465-473 | F    | `docs/agentes/recomendaciones-stack.md`                                                         | No aplica    | Sin búsqueda externa              |
| Feature flags                                  | 475-482 | C    | `docs/agentes/stack-tecnico.md`, `docs/producto/plataforma.md`                                  | Cumplido     | Banderas propias                  |
| Notificaciones push                            | 484-490 | C    | `docs/agentes/stack-tecnico.md`, `recomendaciones-stack.md`                                     | Cumplido     | Web Push y VAPID                  |
| Distribución móvil                             | 492-498 | F    | `docs/agentes/recomendaciones-stack.md`                                                         | No aplica    | Sin app nativa                    |
| PWA y matriz de navegadores                    | 500-504 | B    | `docs/agentes/stack-tecnico.md` sección PWA y navegadores                                       | Parcial      | D11; matriz pendiente             |
| Webhooks e integraciones                       | 506-511 | C    | `docs/agentes/stack-tecnico.md` sección Integraciones y webhooks                                | Documentado  | D11                               |
| Optimización de imágenes                       | 513-519 | F    | `docs/agentes/recomendaciones-stack.md`                                                         | No aplica    | Sin servicio                      |
| Hosting de video                               | 521-528 | F    | `docs/agentes/recomendaciones-stack.md`                                                         | No aplica    | Sin video                         |
| Arquitectura del software (Hexagonal)          | 530-538 | C    | `docs/agentes/stack-tecnico.md` sección Arquitectura                                            | Cumplido     | D4                                |
| Dependencias declaradas en manifiestos         | 540-552 | B    | `docs/agentes/stack-tecnico.md` sección Dependencias declaradas                                 | Documentado  | D11                               |
| Infraestructura a registrar                    | 554-577 | B    | `docs/agentes/stack-tecnico.md` sección Infraestructura ampliada                                | Documentado  | D11                               |
| Política de backups                            | 579-584 | C    | `docs/agentes/stack-tecnico.md`, `checklist-lanzamiento.md`                                     | Excluido     | R19 (usuario 15/12/2026)          |
| Ramas y flujo de trabajo                       | 586-594 | C    | `docs/agentes/reglas-git.md`, `stack-tecnico.md`                                                | Cumplido     | D3, D11                           |
| Uso de IA en el producto                       | 596-606 | C    | `docs/producto/plataforma.md`                                                                   | Cumplido     | D3                                |
| Uso de IA para desarrollo                      | 608-613 | C    | `docs/agentes/stack-tecnico.md`                                                                 | Cumplido     | D3, D7                            |
| Internacionalización                           | 615-623 | F    | `docs/agentes/stack-tecnico.md`                                                                 | No aplica    | D2                                |
| Localización de contenido dinámico             | 625-630 | F    | `docs/agentes/recomendaciones-stack.md`                                                         | No aplica    | Contenido monolingüe              |
| Idioma del repositorio                         | 632-638 | C    | `docs/agentes/reglas-idioma.md`                                                                 | Excluido     | D1 (español)                      |
| Cookies y tecnologías similares                | 640-647 | C    | `docs/agentes/stack-tecnico.md`, `reglas-frontend.md`                                           | Cumplido     | Solo cookies de sesión            |
| Estrategia de listados                         | 649-661 | C    | `docs/agentes/stack-tecnico.md`                                                                 | Cumplido     | D3                                |
| Persistencia del lado del cliente              | 663-668 | C    | `docs/agentes/stack-tecnico.md`                                                                 | Cumplido     | D3                                |
| Infraestructura local de pruebas               | 670-675 | C    | `docs/agentes/stack-tecnico.md`                                                                 | Cumplido     | D3, R12                           |
| SEO y accesibilidad                            | 677-688 | B    | `docs/agentes/checklist-lanzamiento.md`                                                         | Parcial      | R8; enlaces y medición pendientes |
| Performance budgets y Core Web Vitals          | 690-697 | D    | `docs/agentes/reglas-frontend.md` sección Rendimiento, `apps/web/scripts/medir-rendimiento.mjs` | Implementado | R17                               |
| Auditoría continua de accesibilidad            | 699-704 | C    | `docs/agentes/checklist-lanzamiento.md`                                                         | Excluido     | R19 (usuario 15/12/2026)          |
| Legal y cumplimiento                           | 706-712 | C    | `docs/agentes/checklist-lanzamiento.md`                                                         | Excluido     | R10 (R21 #72)                     |
| Estado de lanzamiento                          | 714-718 | C    | `docs/agentes/stack-tecnico.md`                                                                 | Cumplido     | D3                                |
| Tipo de proyecto para CI                       | 720-723 | C    | `docs/agentes/stack-tecnico.md`                                                                 | Cumplido     | D3                                |
| Monorepo y repos separados                     | 725-729 | C    | `docs/agentes/stack-tecnico.md`                                                                 | Cumplido     | D3                                |

## Sección 1. Documentación base

| Punto                                        | Líneas  | Cat. | Destino                                                             | Estado      | Decisión |
| -------------------------------------------- | ------- | ---- | ------------------------------------------------------------------- | ----------- | -------- |
| Archivos mínimos en la raíz                  | 739-748 | C    | Raíz del repo                                                       | Cumplido    | D3       |
| Creación temprana de `.env` y `.env.example` | 750-758 | C    | `.env.example`, `apps/web/.env.example`, `packages/db/.env.example` | Cumplido    | D6       |
| Carpeta de docs del agente y ubicación       | 760-768 | C    | `docs/agentes/`                                                     | Cumplido    | D3       |
| Estructura típica resultante                 | 770-802 | C    | `docs/agentes/`, `docs/producto/`                                   | Cumplido    | D3       |
| Contenido mínimo de `AGENTS.md`              | 804-822 | C    | `AGENTS.md`                                                         | Cumplido    | D3       |
| Archivo de faltantes y su ciclo              | 824-832 | C    | `docs/pendientes-setup-ia.md`                                       | Documentado | R6, D11  |

## Sección 2. Fragmentación de la documentación

| Punto                                            | Líneas  | Cat. | Destino                             | Estado    | Decisión               |
| ------------------------------------------------ | ------- | ---- | ----------------------------------- | --------- | ---------------------- |
| `AGENTS.md` como índice maestro                  | 839     | C    | `AGENTS.md`                         | Cumplido  | D3                     |
| Mecanismo de lectura y declaración               | 841-847 | C    | `AGENTS.md`                         | Cumplido  | D3                     |
| Red de seguridad con `security` y `i18n-checker` | 847     | C    | `docs/agentes/reglas-validacion.md` | Cumplido  | D7, D2                 |
| Límite de 600 líneas y derivación de reglas      | 849-855 | C    | `AGENTS.md`                         | Cumplido  | D3                     |
| Adopción de un `AGENTS.md` existente             | 857-865 | C    | `AGENTS.md`                         | Cumplido  | D3                     |
| Documentos referenciados por tema                | 867-886 | C    | `docs/agentes/`                     | Cumplido  | D3                     |
| Reglas asociadas a la ubicación                  | 888-892 | C    | Raíz, `docs/agentes/`, `.github/`   | Cumplido  | D3                     |
| Documentos que crecen demasiado                  | 894-896 | F    | No aplica                           | No aplica | Ningún documento llega |
| Regla de lectura obligatoria                     | 898-906 | C    | `AGENTS.md`                         | Cumplido  | D3                     |
| Regla de mantenimiento                           | 908-912 | C    | `AGENTS.md`                         | Cumplido  | D3                     |

## Sección 3. Autoskill

| Punto                                           | Líneas | Cat. | Destino                                      | Estado      | Decisión      |
| ----------------------------------------------- | ------ | ---- | -------------------------------------------- | ----------- | ------------- |
| Respetar skills propias y no ejecutar autoskill | 918    | C    | `docs/agentes/stack-tecnico.md`, `AGENTS.md` | Cumplido    | Ya hay skills |
| Recomendar autoskill si no hay skills           | 919    | F    | No aplica                                    | No aplica   | Ya hay skills |
| Documentar skills y agentes                     | 920    | C    | `AGENTS.md`, `stack-tecnico.md`              | Cumplido    | D3            |
| Usar headroom, ruflo, graphify y claude-flow    | 921    | C    | `docs/agentes/stack-tecnico.md`              | Documentado | Opcionales    |
| Cargar skills y consultar `DESIGN.md`           | 922    | C    | `AGENTS.md`, `reglas-ui.md`                  | Cumplido    | D8            |

## Sección 4. Idioma y estilo

| Punto                                          | Líneas  | Cat. | Destino                         | Estado   | Decisión     |
| ---------------------------------------------- | ------- | ---- | ------------------------------- | -------- | ------------ |
| Normalización del código a inglés              | 928-934 | C    | `docs/agentes/reglas-idioma.md` | Excluido | D1 (español) |
| Repositorio existente y código nuevo en inglés | 936-940 | C    | `docs/agentes/reglas-idioma.md` | Excluido | D1 (español) |
| Comentarios, documentación, commits y estilo   | 942-947 | C    | `docs/agentes/reglas-idioma.md` | Cumplido | D1           |

## Sección 5. Frontend

| Punto                                            | Líneas    | Cat. | Destino                                                                   | Estado       | Decisión                                        |
| ------------------------------------------------ | --------- | ---- | ------------------------------------------------------------------------- | ------------ | ----------------------------------------------- |
| Anti-slop obligatorio, instalación y seis skills | 955-961   | C    | `docs/agentes/reglas-ui.md`                                               | Cumplido     | D5                                              |
| Delivery Gate y no reemplaza `DESIGN.md`         | 960-961   | C    | `docs/agentes/reglas-ui.md`, `reglas-frontend.md`, `reglas-validacion.md` | Documentado  | D11                                             |
| Toda la app es asíncrona y loading               | 963-967   | C    | `docs/agentes/reglas-frontend.md`                                         | Cumplido     | D3                                              |
| Pantalla de arranque y skeletons                 | 969-973   | C    | `app/loading.tsx`, `components/carga/esqueletos.tsx`                      | Implementado | Ronda 3                                         |
| Mobile-first, 390x600 y táctil                   | 975-979   | C    | `docs/agentes/reglas-frontend.md`, `reglas-verificacion.md`               | Cumplido     | D3                                              |
| Ciclo de vida y `AbortController`                | 981-984   | C    | `docs/agentes/reglas-frontend.md`                                         | Cumplido     | D3                                              |
| Estados visuales, vacío y confirmación           | 986-990   | C    | `docs/agentes/reglas-frontend.md`                                         | Cumplido     | D3                                              |
| Excepciones con toast y sin alertas nativas      | 992-995   | C    | `docs/agentes/reglas-frontend.md`                                         | Cumplido     | D3                                              |
| Seguridad en cliente                             | 997-1003  | C    | `docs/agentes/reglas-frontend.md`, `reglas-seguridad.md`                  | Cumplido     | D3                                              |
| Campos de contraseña                             | 1005-1007 | C    | `docs/agentes/reglas-frontend.md`                                         | Cumplido     | D3                                              |
| Navegación y navbar                              | 1009-1016 | B    | `docs/agentes/reglas-frontend.md` sección Interacción                     | Documentado  | D11                                             |
| Organización del estado en el frontend           | 1018-1028 | B    | `docs/agentes/reglas-frontend.md` sección Estado                          | Documentado  | D11                                             |
| Modularidad                                      | 1030-1032 | C    | `docs/agentes/reglas-frontend.md`                                         | Cumplido     | D3                                              |
| Estilos y diseño sin hardcoding                  | 1034-1039 | C    | `docs/agentes/reglas-ui.md`, `DESIGN.md`                                  | Cumplido     | D3                                              |
| Inline styles solo dinámicos                     | 1038      | C    | `docs/agentes/reglas-ui.md` sección Estilos inline                        | Documentado  | D11                                             |
| Rendimiento (debounce, virtualización, imágenes) | 1041-1044 | C    | `docs/agentes/reglas-frontend.md` sección Rendimiento                     | Cumplido     | D3, R17                                         |
| Accesibilidad                                    | 1046-1048 | C    | `docs/agentes/reglas-frontend.md`                                         | Cumplido     | D3                                              |
| Tipado estricto                                  | 1050-1052 | C    | `docs/agentes/reglas-frontend.md`                                         | Cumplido     | D3                                              |
| Flujo completo de autenticación                  | 1054-1057 | C    | `docs/agentes/reglas-frontend.md`, `reglas-backend.md`                    | Parcial      | Verificación excluida R9                        |
| CRUD de usuario, Ajustes y 2FA                   | 1059-1063 | B/E  | `docs/agentes/reglas-frontend.md`, `reglas-backend.md`                    | Parcial      | R18: 2FA regla escrita, funcionalidad pendiente |
| Server-Side Events                               | 1065-1067 | F    | `docs/agentes/reglas-frontend.md`                                         | No aplica    | Sin SSE                                         |
| Internacionalización                             | 1069-1072 | F    | `docs/agentes/reglas-frontend.md`                                         | No aplica    | D2                                              |
| Errores de validación en formularios             | 1074-1080 | E    | `components/formularios/mensaje-error.tsx`                                | Implementado | Ronda 3                                         |
| Listados y paginación                            | 1082-1085 | C    | `docs/agentes/reglas-frontend.md`                                         | Cumplido     | D3                                              |
| Banner de cookies, persistencia, 404 y CTA       | 1087-1092 | C    | `docs/agentes/reglas-frontend.md`, `app/not-found.tsx`                    | Parcial      | Banner no aplica; una CTA pendiente             |
| Lectura de acuerdos legales con scroll           | 1094-1101 | C    | `docs/agentes/checklist-lanzamiento.md`                                   | Excluido     | R10 (R21 #72)                                   |

## Sección 6. Backend

| Punto                                         | Líneas    | Cat. | Destino                                                                                     | Estado      | Decisión                                      |
| --------------------------------------------- | --------- | ---- | ------------------------------------------------------------------------------------------- | ----------- | --------------------------------------------- |
| Buenas prácticas generales y Hexagonal        | 1109-1115 | C    | `docs/agentes/reglas-backend.md`, `stack-tecnico.md`                                        | Cumplido    | D4                                            |
| Estilo arquitectónico RESTful y versionado    | 1117-1125 | C    | `docs/agentes/reglas-backend.md` sección API y CRUD                                         | Excluido    | D9 (API actual, issue #71)                    |
| Uso exhaustivo del framework                  | 1127-1130 | B    | `docs/agentes/reglas-conducta.md`                                                           | Documentado | D11                                           |
| Prohibición de hardcoding de datos de negocio | 1132-1136 | C    | `docs/agentes/reglas-conducta.md`, `reglas-backend.md`                                      | Cumplido    | D3                                            |
| Validación estricta en el punto de entrada    | 1138-1144 | C    | `docs/agentes/reglas-backend.md`                                                            | Cumplido    | Zod                                           |
| Regla de CRUD para entidades de negocio       | 1146-1152 | C    | `docs/agentes/reglas-backend.md` sección API y CRUD                                         | Documentado | D11                                           |
| Manejo de errores                             | 1154-1159 | C    | `docs/agentes/reglas-backend.md`                                                            | Cumplido    | `withErrorHandler`                            |
| Seguridad de acceso a datos                   | 1161-1165 | C    | `docs/agentes/reglas-backend.md`                                                            | Cumplido    | Drizzle                                       |
| Paginación, búsqueda, filtros y orden         | 1167-1175 | C    | `docs/agentes/reglas-backend.md`                                                            | Cumplido    | D3                                            |
| Idempotencia y control de abuso               | 1177-1181 | C    | `docs/agentes/reglas-backend.md`                                                            | Cumplido    | D3                                            |
| Formularios protegidos contra spam            | 1183-1186 | B    | `docs/agentes/reglas-backend.md` sección Límites de uso y abuso                             | Parcial     | R18: regla escrita, funcionalidad pendiente   |
| Validación de archivos subidos                | 1188-1190 | F    | `docs/agentes/reglas-backend.md`                                                            | No aplica   | Sin uploads                                   |
| Flujo completo de autenticación y 2FA         | 1192-1203 | B/E  | `docs/agentes/reglas-backend.md` sección Autenticación y sesiones                           | Parcial     | R9, R18                                       |
| CRUD de usuario y eliminación                 | 1205-1212 | B/E  | `docs/agentes/reglas-backend.md` sección Cuenta de usuario                                  | Parcial     | R18: exportación y SEC-003/SEC-007 pendientes |
| Borrado (política general)                    | 1214-1216 | C    | `docs/agentes/reglas-backend.md` sección API y CRUD                                         | Documentado | D11                                           |
| Integridad de datos y migraciones             | 1218-1233 | C    | `docs/agentes/reglas-backend.md` sección Migraciones; documento maestro Secciones 6, 8 y 10 | Parcial     | D10, R20 (rollback manual, sin auto-migrate)  |
| Dependencias y datos simulados                | 1235-1239 | C    | `docs/agentes/reglas-conducta.md`, `reglas-backend.md`                                      | Cumplido    | D3                                            |
| Arquitectura asíncrona                        | 1241-1243 | C    | `docs/agentes/reglas-backend.md`                                                            | Cumplido    | D3                                            |
| Seguridad en aplicaciones que integran IA     | 1245-1252 | B    | `docs/agentes/reglas-seguridad.md`, `stack-tecnico.md`                                      | Documentado | D11                                           |

## Sección 7. Logs

| Punto                      | Líneas    | Cat. | Destino                                      | Estado       | Decisión |
| -------------------------- | --------- | ---- | -------------------------------------------- | ------------ | -------- |
| Qué deben mostrar los logs | 1260-1268 | C    | `docs/agentes/reglas-logs.md`                | Cumplido     | D3       |
| Herramienta según stack    | 1270-1276 | C    | `apps/web/lib/registro.ts`, `reglas-logs.md` | Implementado | Pino     |
| Qué nunca deben mostrar    | 1278-1286 | C    | `docs/agentes/reglas-logs.md`                | Cumplido     | D3       |

## Sección 8. Al terminar una tarea

| Punto                                                   | Líneas    | Cat. | Destino                                                              | Estado      | Decisión                   |
| ------------------------------------------------------- | --------- | ---- | -------------------------------------------------------------------- | ----------- | -------------------------- |
| Reporte al usuario                                      | 1294-1304 | C    | `docs/agentes/reglas-reporte.md`                                     | Cumplido    | D3                         |
| Verificación de build antes del cierre y borrado        | 1306-1321 | C    | `docs/agentes/reglas-reporte.md`, `reglas-git.md`, `.husky/pre-push` | Cumplido    | R4, R16                    |
| Pruebas de infraestructura y servicios antes del cierre | 1323-1359 | B    | `docs/agentes/reglas-reporte.md`, `reglas-backend.md`                | Parcial     | R12, R20 (base compartida) |
| Capturas con Playwright                                 | 1361-1375 | C    | `docs/agentes/reglas-verificacion.md` sección Capturas               | Documentado | D11                        |
| Viewport móvil 390x600                                  | 1377-1385 | C    | `docs/agentes/reglas-verificacion.md`                                | Cumplido    | D3                         |
| Lectura completa del contexto de un issue               | 1387-1397 | C    | `docs/agentes/reglas-reporte.md`                                     | Cumplido    | D3                         |

## Sección 9. Git y automatización

| Punto                                                                | Líneas    | Cat. | Destino                                                                                       | Estado       | Decisión                       |
| -------------------------------------------------------------------- | --------- | ---- | --------------------------------------------------------------------------------------------- | ------------ | ------------------------------ |
| Detección de ramas, prohibición de ramas de entorno y zona prohibida | 1405-1413 | C    | `docs/agentes/reglas-git.md`                                                                  | Cumplido     | D3                             |
| Operaciones del agente                                               | 1415-1418 | C    | `docs/agentes/reglas-git.md`                                                                  | Cumplido     | D3                             |
| Operaciones que requieren confirmación previa                        | 1420-1425 | C    | `docs/agentes/reglas-conducta.md`, `reglas-git.md`                                            | Cumplido     | D3                             |
| Ganchos condicionales, pre-commit y pre-push                         | 1427-1464 | D    | `.husky/pre-commit`, `.husky/pre-push`, `reglas-git.md`                                       | Implementado | R16                            |
| Caso especial de push directo a la rama principal                    | 1466-1471 | C    | `docs/agentes/reglas-git.md` sección Push directo                                             | Documentado  | D11                            |
| Qué no se hace en ningún gancho                                      | 1473-1480 | C    | `docs/agentes/reglas-git.md`                                                                  | Cumplido     | D3                             |
| Comandos de referencia de ganchos                                    | 1482-1489 | C    | `docs/agentes/reglas-git.md`                                                                  | Cumplido     | D3                             |
| CI según tipo de proyecto                                            | 1491-1508 | C    | `docs/agentes/reglas-git.md` sección Integración continua                                     | Excluido     | R1 (sin CI)                    |
| Buenas prácticas de CI para proyectos no personales                  | 1502-1512 | C    | `docs/agentes/reglas-git.md` sección Si el proyecto deja de ser personal                      | Documentado  | D11                            |
| Validación de migraciones destructivas en CI                         | 1508      | C    | `docs/agentes/reglas-git.md`                                                                  | Documentado  | D11                            |
| Duración de los tests, flaky y test bloat                            | 1514-1526 | C    | `docs/agentes/reglas-git.md`, `reglas-esperas.md`                                             | Documentado  | D11                            |
| Estrategia de E2E en proyectos personales                            | 1527-1529 | D    | `.husky`, `apps/web/e2e` eliminado, `README.md`, `stack-tecnico.md`, `reglas-verificacion.md` | Implementado | R15 (usuario 15/12/2026)       |
| Issue de tests si no existen                                         | 1530-1532 | F    | No aplica                                                                                     | No aplica    | Ya hay unitarios e integración |
| Templates de pull request e issues                                   | 1534-1545 | C    | `.github/PULL_REQUEST_TEMPLATE.md`, `.github/ISSUE_TEMPLATE/`                                 | Cumplido     | R5                             |

## Sección 10. Conducta del agente

| Punto                                                                                | Líneas    | Cat. | Destino                                                        | Estado      | Decisión                    |
| ------------------------------------------------------------------------------------ | --------- | ---- | -------------------------------------------------------------- | ----------- | --------------------------- |
| Prohibición de scope creep y preservación                                            | 1553-1554 | C    | `docs/agentes/reglas-conducta.md`                              | Cumplido    | D3                          |
| Respeto por convenciones                                                             | 1555      | C    | `docs/agentes/reglas-conducta.md`                              | Cumplido    | D3                          |
| Archivos de bloqueo y versiones                                                      | 1556-1557 | C    | `docs/agentes/reglas-conducta.md`                              | Cumplido    | D3                          |
| Autocorrección previa a la entrega                                                   | 1558      | C    | `docs/agentes/reglas-conducta.md`                              | Cumplido    | D3                          |
| `.env.example` en la misma tarea                                                     | 1559      | C    | `docs/agentes/reglas-conducta.md`                              | Cumplido    | D3                          |
| Contexto completo obligatorio                                                        | 1560      | C    | `docs/agentes/reglas-reporte.md`                               | Cumplido    | D3                          |
| Autorización para infraestructura local de prueba                                    | 1561      | C    | `docs/agentes/reglas-conducta.md`                              | Cumplido    | D3                          |
| Autorización permanente para `.env.example`                                          | 1562      | C    | `docs/agentes/reglas-conducta.md`                              | Cumplido    | D3                          |
| Autorización de secretos por CLI solo en dev                                         | 1563      | F    | No aplica                                                      | No aplica   | Sin gestor de secretos      |
| Herramientas del entorno e instalaciones                                             | 1564      | C    | `docs/agentes/reglas-conducta.md`                              | Cumplido    | D3                          |
| Esperas por condición                                                                | 1565      | C    | `docs/agentes/reglas-esperas.md`                               | Cumplido    | D3                          |
| Prohibición de crear ramas de entorno                                                | 1566      | C    | `docs/agentes/reglas-git.md`                                   | Cumplido    | D3                          |
| Confirmar rama y entorno; freno antes de producción                                  | 1567      | C    | `docs/agentes/reglas-git.md`, `reglas-conducta.md`             | Cumplido    | D3                          |
| Modo Auditoría                                                                       | 1568      | C    | `docs/agentes/recomendaciones-stack.md`                        | Cumplido    | D3                          |
| Normalización del código a inglés                                                    | 1569      | C    | `docs/agentes/reglas-idioma.md`                                | Excluido    | D1                          |
| Hardcoding de datos y estilos                                                        | 1570-1571 | C    | `docs/agentes/reglas-conducta.md`, `reglas-ui.md`              | Cumplido    | D3                          |
| Uso exhaustivo del framework                                                         | 1572      | B    | `docs/agentes/reglas-conducta.md`                              | Documentado | D11                         |
| Buenas prácticas del framework                                                       | 1573      | C    | `docs/agentes/reglas-conducta.md`                              | Documentado | D11                         |
| CI: aviso de costos                                                                  | 1574      | C    | `docs/agentes/reglas-git.md`                                   | Cumplido    | R1                          |
| Prohibido editar archivos de migración antiguos, auto-migrate y `breaking-migration` | 1575      | C    | `docs/agentes/reglas-backend.md`; documento maestro Sección 10 | Parcial     | D10, R20 (migración manual) |
| Selector interactivo para preguntas                                                  | 1577-1584 | C    | `docs/agentes/reglas-conducta.md`                              | Cumplido    | D3                          |
| Prohibición de marcas de agua y firmas de IA                                         | 1586-1593 | C    | `docs/agentes/reglas-conducta.md`                              | Cumplido    | D3                          |

## Sección 11. Validación al cierre con subagentes

| Punto                                               | Líneas    | Cat. | Destino                                                              | Estado    | Decisión |
| --------------------------------------------------- | --------- | ---- | -------------------------------------------------------------------- | --------- | -------- |
| Cuándo se ejecutan: una vez por tarea y merge local | 1601-1607 | C    | `docs/agentes/reglas-validacion.md`                                  | Cumplido  | D3       |
| Subagente obligatorio `security`                    | 1609-1611 | C    | `docs/agentes/reglas-validacion.md`, `AGENTS.md`, `stack-tecnico.md` | Cumplido  | D7, R2   |
| Subagente `i18n-checker`                            | 1612      | F    | `docs/agentes/reglas-validacion.md`                                  | No aplica | D2       |
| Subagentes opcionales `reviewer` y `tester`         | 1614-1617 | C    | `docs/agentes/reglas-validacion.md`                                  | Cumplido  | D5       |
| Anti-slop obligatorio en frontend                   | 1619-1621 | C    | `docs/agentes/reglas-ui.md`, `reglas-validacion.md`                  | Cumplido  | D5       |
| Instalación de skills obligatorias                  | 1623-1628 | C    | `docs/agentes/stack-tecnico.md`                                      | Cumplido  | D5       |
| Reglas generales de cierre                          | 1630-1637 | C    | `docs/agentes/reglas-validacion.md`                                  | Cumplido  | D3       |

## Sección 12. Herencia en los prompts

| Punto                                                            | Líneas    | Cat. | Destino                                             | Estado       | Decisión      |
| ---------------------------------------------------------------- | --------- | ---- | --------------------------------------------------- | ------------ | ------------- |
| Detectar stack, dependencias, infraestructura, IA, skills e i18n | 1646      | C    | `AGENTS.md`                                         | Cumplido     | D3            |
| Detectar ramas y no crear ramas de entorno                       | 1647      | C    | `docs/agentes/reglas-git.md`                        | Cumplido     | D3            |
| Leer `AGENTS.md` completo y declarar lecturas                    | 1648-1649 | C    | `AGENTS.md`                                         | Cumplido     | D3            |
| Cargar skills relevantes                                         | 1650      | C    | `AGENTS.md`                                         | Cumplido     | D3            |
| Aplicar reglas condicionales y transversales                     | 1651      | C    | `AGENTS.md`                                         | Cumplido     | D3            |
| Uso exhaustivo del framework                                     | 1652      | B    | `docs/agentes/reglas-conducta.md`                   | Documentado  | D11           |
| Subagentes obligatorios al cierre                                | 1653      | C    | `docs/agentes/reglas-validacion.md`                 | Cumplido     | D7, R2        |
| Contexto completo de issues y PRs                                | 1654      | C    | `docs/agentes/reglas-reporte.md`                    | Cumplido     | D3            |
| Probar contra infraestructura real                               | 1655      | C    | `docs/agentes/reglas-reporte.md`                    | Cumplido     | D3, R12       |
| Esperar por condición real con tope                              | 1656      | C    | `docs/agentes/reglas-esperas.md`                    | Cumplido     | D3            |
| Derivar reglas nuevas al documento correspondiente               | 1657      | C    | `AGENTS.md`                                         | Cumplido     | D3            |
| Selector interactivo                                             | 1658      | C    | `docs/agentes/reglas-conducta.md`                   | Cumplido     | D3            |
| Frenar antes de producción                                       | 1659      | C    | `docs/agentes/reglas-conducta.md`                   | Cumplido     | D3            |
| Archivo de faltantes al adoptar repo                             | 1660      | C    | `docs/pendientes-setup-ia.md`                       | Cumplido     | R6            |
| Idiomas sin inventar                                             | 1661      | F    | No aplica                                           | No aplica    | D2            |
| autoskill si no hay skills                                       | 1662      | F    | No aplica                                           | No aplica    | Ya hay skills |
| Anti-slop y Delivery Gate en frontend                            | 1663      | C    | `docs/agentes/reglas-ui.md`, `reglas-frontend.md`   | Documentado  | D11           |
| Cobertura en el body del PR                                      | 1664      | C    | `.github/PULL_REQUEST_TEMPLATE.md`                  | Cumplido     | Ronda 1       |
| Modo Auditoría                                                   | 1665      | C    | `docs/agentes/recomendaciones-stack.md`             | Cumplido     | D3            |
| Idioma del código en inglés                                      | 1666      | C    | `docs/agentes/reglas-idioma.md`                     | Excluido     | D1            |
| Hardcoding de datos y estilos                                    | 1667      | C    | `docs/agentes/reglas-conducta.md`, `reglas-ui.md`   | Cumplido     | D3            |
| Arquitectura Hexagonal                                           | 1668      | C    | `docs/agentes/stack-tecnico.md`                     | No aplica    | D4            |
| CI y costos                                                      | 1669      | C    | `docs/agentes/reglas-git.md`                        | Cumplido     | R1            |
| Migraciones forward-only, auto-migrate y etiqueta                | 1670      | C    | `docs/agentes/reglas-backend.md`; documento maestro | Parcial      | D10, R20      |
| E2E prohibidos en personales                                     | 1671      | D    | `apps/web/e2e` eliminado; `reglas-verificacion.md`  | Implementado | R15           |
| Regla universal de existencia                                    | 1673      | C    | `docs/agentes/reglas-conducta.md`                   | Cumplido     | D3            |
| `AGENTS.md` fuente única de verdad                               | 1675      | C    | `AGENTS.md`                                         | Cumplido     | D3            |

## Sección 13. Esperas

| Punto                                                             | Líneas    | Cat. | Destino                                                | Estado   | Decisión |
| ----------------------------------------------------------------- | --------- | ---- | ------------------------------------------------------ | -------- | -------- |
| Prohibido `sleep` fijo                                            | 1683      | C    | `docs/agentes/reglas-esperas.md`                       | Cumplido | D3       |
| Cómo se espera por condición real                                 | 1685-1696 | C    | `docs/agentes/reglas-esperas.md`                       | Cumplido | D3       |
| Topes de 5 minutos y de 60 a 120 segundos locales                 | 1698-1702 | C    | `docs/agentes/reglas-esperas.md`                       | Cumplido | D3       |
| Diagnóstico al llegar al tope                                     | 1704-1708 | C    | `docs/agentes/reglas-esperas.md`                       | Cumplido | D3       |
| Casos relacionados: suites, compilación, servicios y herramientas | 1710-1714 | C    | `docs/agentes/reglas-esperas.md`, `reglas-conducta.md` | Cumplido | D3       |

## Tips y recordatorios personales

| Punto                                                         | Líneas    | Cat. | Destino                                                       | Estado      | Decisión           |
| ------------------------------------------------------------- | --------- | ---- | ------------------------------------------------------------- | ----------- | ------------------ |
| Copiar `bin/lupe-start` desde buybolivia                      | 1722      | C    | `bin/lupe-start`                                              | Cumplido    | Ya estaba          |
| Usar ruflo, graphify, claude-flow y headroom                  | 1723      | C    | `docs/agentes/stack-tecnico.md`                               | Documentado | Opcionales         |
| Playwright visible, navegador del entorno, capturas y borrado | 1724      | C    | `docs/agentes/reglas-verificacion.md`; documento maestro Tips | Documentado | R20, D11           |
| Limitaciones de Playwright y Yopmail                          | 1725      | C    | `docs/agentes/reglas-verificacion.md`                         | Cumplido    | D3                 |
| Correos de prueba sin captcha y alternativas                  | 1726-1730 | C    | `docs/agentes/reglas-verificacion.md`                         | Cumplido    | mail.tm y Maildrop |
| Extensiones de VS Code y virtualización                       | 1731      | C    | `docs/agentes/reglas-conducta.md`                             | Documentado | Ronda 2            |
| Cambios masivos de 1500 por API                               | 1732      | C    | `docs/agentes/reglas-conducta.md`                             | Documentado | Ronda 2            |
| Revisión de rastros de IA                                     | 1733      | C    | `docs/agentes/reglas-conducta.md`                             | Documentado | Ronda 2            |
| Peso del repositorio por capturas                             | 1733      | C    | `docs/agentes/reglas-conducta.md`                             | Documentado | Ronda 2            |

## Ediciones autorizadas del documento maestro (Conflicto 4)

| Sección | Punto                                                                                                                      | Cat. | Archivo y sección destino                                                                                                                  | Estado                                 | Decisión |
| ------- | -------------------------------------------------------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------- | -------- |
| 6       | Estrategia forward-only en producción y en migraciones ya aplicadas en remoto; archivo numerado por cambio, regla aclarada | C    | `C:\Users\b0nfire\Downloads\setup-para-programar-algo.md`, Sección 6, subsección Integridad de datos (Migraciones)                         | regla escrita, funcionalidad pendiente | Usuario  |
| 8       | Migraciones: probar avance y rollback o restauración documentada en entorno local de prueba, regla aclarada                | C    | `C:\Users\b0nfire\Downloads\setup-para-programar-algo.md`, Sección 8, subsección Pruebas de infraestructura y servicios antes del cierre   | regla escrita, funcionalidad pendiente | Usuario  |
| 10      | Prohibido editar archivos de migración antiguos ya aplicados, regla aclarada                                               | C    | `C:\Users\b0nfire\Downloads\setup-para-programar-algo.md`, Sección 10, viñeta Prohibido editar archivos de migración antiguos ya aplicados | regla escrita, funcionalidad pendiente | Usuario  |

Nota: Se mantiene la decisión del repo (drizzle-kit y reglas-backend.md 66-67). La edición del documento maestro fue autorizada explícitamente en esta corrida para resolver el Conflicto 4. No se tocó código ni migraciones del repo por estas tres filas.

## Revisión de seguridad (01/11/2026)

`security-auditor` revisó el diff de esta ronda. Hallazgos y estado:

- SEC-001, eliminación sin reautenticación: corregido, el endpoint exige la contraseña actual y la verifica en el servidor.
- SEC-002, redirección abierta en el inicio de sesión: corregido, el destino se resuelve con `URL` y se compara el origen.
- SEC-003, datos personales que sobreviven al borrado: pendiente. `ai_logs` y `ai_cache` conservan contenido sin vínculo al usuario, y `verifications` guarda el correo. Requiere migración. Queda como regla escrita, funcionalidad pendiente (R18).
- SEC-004, sin rate limiting en la cuenta: corregido con `consumirLimite`.
- SEC-005, auditoría insuficiente del borrado: corregido, el log lleva `traceId` y `userId`.
- SEC-006, el navegador conserva datos: corregido, se limpian `sessionStorage`, las claves `lingua:` de `localStorage` y las cachés antes de redirigir.
- SEC-007, enumeración de cuentas en el registro: pendiente, requiere mensaje neutro y aviso por correo. Queda como regla escrita, funcionalidad pendiente (R18).
- SEC-008, nombre sin validar en el servidor: corregido con la ruta `PATCH /api/cuenta/perfil` y Zod.
- Cabeceras de seguridad (`X-Frame-Options`, CSP, `frame-ancestors`): pendiente.

## Cobertura

Totales por estado de esta revisión, calculados sobre las filas de la matriz:

- Cumplidos: 143
- Parciales: 16 (13 filas con estado Parcial más las 3 filas de edición del documento maestro con estado regla escrita, funcionalidad pendiente)
- Implementados: 7
- Documentados: 37
- No aplica: 27
- Excluidos: 11
- Total de puntos agrupados: 241 (238 filas de contenido más 3 filas de edición del Conflicto 4)
- Puntos literales del documento: 969 (946 viñetas y 23 reglas numeradas) distribuidos en los rangos de línea de las filas agrupadas.

Los excluidos son las reglas de idioma (D1), R1 (CI), R9 (verificación por correo), R10 (legal), R11 (Lighthouse, reemplazada por R17), R19 (accesibilidad continua y backups) y las reglas de la guía que chocan con decisiones previas. Los no aplican son las categorías del catálogo que Lingua no usa y los servicios que no tiene. Los parciales incluyen los puntos que quedaron como regla escrita, funcionalidad pendiente.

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

## Fases de la ronda 4 (15/12/2026)

Cada casilla indica si el trabajo es documentar o implementar; los puntos solo escritos dicen "regla escrita, funcionalidad pendiente".

- [x] Documentar: actualizar reglas en `docs/agentes/reglas-conducta.md` (Dependencias y versiones), `reglas-idioma.md` (Idioma del repositorio), `reglas-frontend.md` (Interacción, Estado, Rendimiento, Ajustes y cuenta, Lo que no aplica hoy, Antislop), `reglas-ui.md` (Tipografía, Antislop obligatorio, Estilos inline), `reglas-backend.md` (API y CRUD, Límites de uso y abuso, Autenticación y sesiones, Cuenta de usuario, Migraciones), `reglas-seguridad.md` (Aplicaciones que integran IA), `reglas-git.md` (Activación condicional, Modo Auditoría de ganchos, Integración continua, Si el proyecto deja de ser personal, Duración de pruebas, Push directo), `reglas-esperas.md` (Casos frecuentes), `reglas-validacion.md` (Antislop), `reglas-verificacion.md` (E2E retirados, MCP de Playwright, Capturas y limpieza), `reglas-reporte.md` (Contenido obligatorio) y `checklist-lanzamiento.md` (Base de datos, Producto, Legal y privacidad, Rendimiento, Accesibilidad continua, SEO y metadata).
- [x] Documentar: actualizar `docs/agentes/stack-tecnico.md` secciones Pruebas y verificación, Rendimiento, Infraestructura local de pruebas, CI y ganchos, Uso de IA en el desarrollo, Dependencias críticas y declaradas, Estrategia de renderizado, Linters y formateadores, Versión de runtime, Infraestructura ampliada, Licencia y versionado, Integraciones y webhooks, PWA y navegadores y Ramas y flujo.
- [x] Documentar: actualizar `docs/agentes/recomendaciones-stack.md` secciones Pruebas, Estrategia de renderizado, Herramientas para pruebas manuales de API, Linters y formateadores, Infraestructura para tests de integración, Rendimiento y presupuestos, Accesibilidad continua, Backups, Licencia y versionado, Categorías que no aplican e Infraestructura y despliegue.
- [x] Documentar: actualizar `docs/pendientes-setup-ia.md` secciones Verificación de lectura, Decisiones del 15/12/2026 y Actualización del 15/12/2026.
- [x] Documentar: editar el documento maestro en el Conflicto 3 (Secciones 0 y 9), el Conflicto 4 (Secciones 6, 8 y 10) y el Conflicto 10 (Tips); verificado con `wc -l` (1732 líneas terminadas en salto, 1733 líneas de contenido) y conteo de bloques DESPUES en `/mnt/c/Users/b0nfire/Downloads/setup-para-programar-algo.md` (6 bloques presentes).
- [x] Implementar: `.husky/pre-commit` y `.husky/pre-push` con activación condicional; verificado con `sh -n .husky/pre-commit .husky/pre-push` (OK) y prueba en repos temporales con pnpm simulado (docs solo formato; código typecheck, lint, test y build; `.sh` shellcheck; `.env.example` rechaza secreto real).
- [x] Implementar: `apps/web/scripts/medir-rendimiento.mjs`, scripts `pnpm perf`, `pnpm perf:bundle`, `pnpm perf:lighthouse` y dependencia `lighthouse`. Resultado: `pnpm perf:bundle` pasa con 343.5 KiB contra 350 KiB; `pnpm perf:lighthouse` en `pnpm dev` da performance 40, LCP 12785 ms y CLS 0.120, no cumple y queda pendiente medir sobre build de producción y optimizar. `pnpm typecheck`, `pnpm lint` y `pnpm test` pasan.
- [x] Implementar: renombrar `design.md` a `DESIGN.md` y actualizar referencias en `AGENTS.md`, `README.md`, `DESIGN.md`, `BITACORA.md`, `.github/`, `docs/agentes/` y `docs/pendientes-setup-ia.md`; verificado con `git grep "design.md"` (solo quedan las menciones del cambio en `docs/pendientes-setup-ia.md` y una ruta de otro repo en `.agents/skills/orquestar/profiles/buybolivia.md`).
- [x] Implementar: eliminar `apps/web/e2e`, `apps/web/playwright.config.ts`, scripts `test:e2e*` y dependencia `@playwright/test`; actualizado en `README.md`, `docs/agentes/stack-tecnico.md`, `reglas-verificacion.md`, `reglas-git.md`, `reglas-esperas.md`, `recomendaciones-stack.md` y `.gitignore`; verificado con `git status` y `pnpm test`.
- [x] Implementar: crear issues #70, #71 y #72 con `gh issue create` (URLs: github.com/leonardoretamal/lingua/issues/70, /71 y /72).
- [x] Documentar: `security-auditor` en toda tarea alineado en `AGENTS.md` sección Skills y agentes y `docs/agentes/stack-tecnico.md` sección Uso de IA en el desarrollo.
- [x] Implementar: `DESIGN.md` es la referencia en `AGENTS.md` (Lectura obligatoria, Documentos referenciados), `README.md` (Documentación), `.github/ISSUE_TEMPLATE/task.yml`, `.github/PULL_REQUEST_TEMPLATE.md` y `docs/agentes/reglas-ui.md`, `reglas-frontend.md`, `stack-tecnico.md`; verificado con `git grep "design.md"`.
- [x] Documentar: 2FA TOTP en `docs/agentes/reglas-frontend.md` sección Ajustes y cuenta y `docs/agentes/reglas-backend.md` sección Autenticación y sesiones. Estado: regla escrita, funcionalidad pendiente.
- [x] Documentar: honeypot, tiempo mínimo y captcha/Turnstile en `docs/agentes/reglas-backend.md` sección Límites de uso y abuso. Estado: regla escrita, funcionalidad pendiente.
- [x] Documentar: exportación previa de datos y cierre de SEC-003 y SEC-007 en `docs/agentes/reglas-backend.md` sección Cuenta de usuario y `docs/agentes/reglas-seguridad.md` sección Aplicaciones que integran IA. Estado: regla escrita, funcionalidad pendiente.
- [x] Documentar: excluir la auditoría continua de accesibilidad en `docs/agentes/checklist-lanzamiento.md` sección Accesibilidad continua y la política de backups en `docs/agentes/checklist-lanzamiento.md` sección Base de datos y `docs/agentes/stack-tecnico.md` sección Infraestructura ampliada, por decisión del usuario el 15/12/2026 (R19).

## Exclusiones y pendientes

Excluidos por decisión de la persona responsable el 01/11/2026 (R7 a R12):

- [x] Verificación por correo. Descartada (R9; ratificada el 15/12/2026, issue #70).
- [x] Aviso legal y política de privacidad. Descartados (R10; ratificada el 15/12/2026, issue #72).
- [x] Lighthouse móvil. Descartado (reemplazado por la medición local de R17 el 15/12/2026).
- [x] Robots, sitemap y JSON-LD. No aplican: app privada (R8).
- [x] Base de prueba separada. No aplica: app privada, misma base con limpieza (R12).

Excluidos por decisión del usuario el 15/12/2026 (R19):

- [x] Auditoría continua de accesibilidad con axe-core, Pa11y o Lighthouse.
- [x] Política de backups con retención y restauración probada.

Pendientes:

- [ ] Rollback de migraciones y backups con restauración probada: se mantiene el rollback documentado de migraciones; los backups quedan descartados por ahora (R19).
- [ ] Una sola CTA por pantalla. Sin auditar.
- [ ] Listado completo de dependencias desde el lockfile: se registraron las dependencias declaradas en el manifiesto; el detalle de versiones queda en `pnpm-lock.yaml`.
- [ ] Contenido personal en `ai_logs` y `ai_cache` tras borrar la cuenta (SEC-003). Requiere migración; regla escrita, funcionalidad pendiente (R18).
- [ ] Enumeración de cuentas en el registro (SEC-007). Requiere mensaje neutro y aviso por correo; regla escrita, funcionalidad pendiente (R18).
- [ ] Cabeceras de seguridad: `X-Frame-Options`, CSP y `frame-ancestors`.
- [ ] 2FA TOTP: regla escrita, funcionalidad pendiente (R18).
- [ ] Protección contra spam del registro (honeypot, tiempo mínimo, captcha/Turnstile): regla escrita, funcionalidad pendiente (R18).
- [ ] Exportación previa de datos en la eliminación de cuenta: regla escrita, funcionalidad pendiente (R18).
- [ ] Fijar versión exacta de Node y alinearla con Vercel (`engines` dice `>=22`; el build documentado usa Node 24).
- [ ] Definir la matriz de navegadores soportados y su verificación.
- [ ] Registrar formalmente licencia y versionado si el proyecto deja de ser personal privado.
- [ ] Verificación automática de la estrategia de renderizado por ruta.
- [ ] Issues #70, #71 y #72 creados el 15/12/2026: seguimiento de verificación por correo, versionado RESTful de API y legal y privacidad.
