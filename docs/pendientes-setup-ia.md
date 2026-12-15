# Pendientes para alinear Lingua con la guía de setup con IA

Origen: `setup-para-programar-algo.md` (documento personal, 1733 líneas, 15 encabezados y 3 bloques sin número; actualizado el 15/12/2026).
Análisis: 01/11/2026. Actualización: 15/12/2026.
Estado: **fases aplicadas el 01/11/2026 y actualización del 15/12/2026 aplicada**. Lo que queda abierto son decisiones de producto, algunos puntos solo documentados y verificación en producción, no documentación base pendiente.

Este archivo es el **archivo de faltantes** del repositorio. Su ciclo de vida:

1. El agente detecta lo que falta y lo anota aquí, con el motivo y para qué conviene.
2. No crea ni modifica nada de esa lista por su cuenta.
3. La persona revisa, decide qué se agrega y lo marca.
4. Al autorizarlo, el agente lo implementa y marca la casilla con la fecha.
5. Es complementario a `BITACORA.md`: la bitácora registra lo hecho, este archivo registra lo que falta.

La trazabilidad completa de la guía, punto por punto, está en `docs/agentes/trazabilidad-guia-setup.md`.

## Verificación de lectura

- Archivo leído completo: `C:\Users\b0nfire\Downloads\setup-para-programar-algo.md`, 1733 líneas después de las ediciones autorizadas del 15/12/2026 (1734 antes de quitar una línea en la Sección 0). Contiene 15 encabezados `##` (Secciones 0 a 13 más Tips) y 3 bloques sin encabezado: introducción (líneas 1 a 7), Reglas de trabajo entre nosotros (líneas 9 a 19, cinco reglas) y Tips y recordatorios personales (1718 a 1733).
- Conteo literal: 946 viñetas `- ` y 23 reglas numeradas después de la edición del Conflicto 3 (eran 947 viñetas antes). Para la matriz se agrupan por bloque temático, con las líneas exactas de cada grupo.

Secciones en orden:

1. Introducción, idioma obligatorio y alcance global.
2. Reglas de trabajo entre nosotros.
3. Sección 0. Cómo detectar el stack, las dependencias, la infraestructura y el flujo de ramas.
4. Sección 1. Primero: crear la documentación base del proyecto.
5. Sección 2. Fragmentación de la documentación y lectura.
6. Sección 3. Después: ejecutar autoskill en frontend y backend.
7. Sección 4. Reglas de idioma y estilo.
8. Sección 5. Reglas obligatorias de frontend.
9. Sección 6. Reglas obligatorias de backend.
10. Sección 7. Regla para logs del backend.
11. Sección 8. Al terminar una tarea.
12. Sección 9. Reglas de Git y automatización.
13. Sección 10. Reglas de conducta del agente.
14. Sección 11. Validación obligatoria al cierre con subagentes.
15. Sección 12. Cómo se hereda todo esto en los prompts.
16. Sección 13. Esperas del agente: siempre por condición, nunca por tiempo fijo.
17. Tips y recordatorios personales.

## Decisiones resueltas el 01/11/2026

- **D1. Idioma de identificadores.** Se mantiene el español en todo el repositorio, incluidos identificadores, tablas, columnas y rutas. Es una excepción documentada en `docs/agentes/reglas-idioma.md`. Un repositorio nuevo arrancaría en inglés.
- **D2. Internacionalización.** Lingua es monolingüe en español. No se adopta i18n. Queda registrado en `stack-tecnico.md` y en `reglas-frontend.md`.
- **D3. División de `AGENTS.md`.** Se dividió. `AGENTS.md` quedó como índice de menos de 300 líneas y las reglas viven en `docs/agentes/`.
- **D4. Arquitectura.** Se respeta el App Router con API Routes. Arquitectura Hexagonal no aplica y está justificado en `stack-tecnico.md`.
- **D5. Subagentes de cierre.** Solo `security-auditor` para cambios de autenticación, datos personales o endpoints. El `i18n-checker` no aplica mientras no haya i18n. Las skills de antislop son obligatorias en todo cambio de interfaz.
- **D6. Archivos de entorno.** Un `.env.example` en la raíz y uno por paquete que consume variables: `apps/web/.env.example` y `packages/db/.env.example`.
- **Bitácora.** Se renombró a `BITACORA.md` y se completaron sus campos mínimos.
- **`DESIGN.md`.** Se queda en la raíz como fuente de verdad visual.
- **CI.** Se eliminó el workflow de GitHub Actions por la regla de costos en proyectos personales privados. Quedan los ganchos locales.
- **Logger.** Se instaló Pino y se conectó a `apps/web/lib/registro.ts`, con log de inicio y fin en `withErrorHandler`.
- **Carpeta de documentos del agente.** `docs/agentes/`.
- **Contenido de `AGENTS.md`.** Índice, reglas transversales y rutas actuales. El estado, el roadmap y la documentación de producto se movieron a `docs/producto/`.

## Decisiones del 15/12/2026

- **Idioma del código (D1).** Se mantiene español en todo el repositorio frente a la regla de inglés absoluto de la guía nueva.
- **Verificación por correo (R9).** Se mantiene excluida; issue #70 para decidir si se implementa más adelante.
- **Base de pruebas (R12).** Se mantiene la base compartida de Supabase con limpieza de datos; se ajustó el documento maestro en las Secciones 0 y 9.
- **Migraciones.** Se mantiene drizzle-kit manual con camino de vuelta o rollback documentado; no hay auto-migrate al arrancar. Se ajustó el documento maestro en las Secciones 6, 8 y 10.
- **Ganchos.** Se implementó la activación condicional por tipo de archivo y las validaciones de migraciones y `.env.example` en `.husky/pre-commit` y `.husky/pre-push`.
- **CI (R1).** Se mantiene sin CI en la nube.
- **E2E.** Se eliminaron los specs, scripts y la dependencia `@playwright/test`; la verificación de interfaz queda con el MCP de Playwright manual.
- **API.** Se mantiene la API actual sin versionar; issue #71 para versionado y estilo RESTful.
- **Navegador.** Se mantiene Chromium en WSL con WSLg desde WSL; se ajustó la redacción de Tips en el documento maestro para usar el navegador del entorno donde corre el agente (Chromium en WSL, Chrome en Windows, Chrome en macOS).
- **Legal y privacidad (R10).** Se mantiene excluido; issue #72.
- **`security-auditor`.** Se alinearon `AGENTS.md` y `stack-tecnico.md` a la regla de toda tarea de `reglas-validacion.md` y R2.
- **`DESIGN.md`.** Se renombró `design.md` a `DESIGN.md` y se actualizaron las referencias.
- **2FA, spam en formularios y exportación de cuenta.** Solo documentados: regla escrita, funcionalidad pendiente.
- **Rendimiento.** Se implementó la medición local con `pnpm perf` (`lighthouse` y bundle gzip); sin CI.
- **Auditoría continua de accesibilidad y backups.** Descartados por ahora por decisión de la persona responsable.
- **Documentación.** Se actualizaron reglas, stack técnico, recomendaciones, checklist y esta bitácora de faltantes.

---

## Fase 0. Decisiones previas

- [x] D1 resuelta y anotada en `docs/agentes/reglas-idioma.md`.
- [x] D2 resuelta y anotada.
- [x] D3 resuelta y aplicada.
- [x] D4 resuelta y anotada en `docs/agentes/stack-tecnico.md`.
- [x] D5 resuelta y anotada en `docs/agentes/reglas-validacion.md`.
- [x] D6 resuelta y aplicada.

## Fase 1. Inventario técnico (Sección 0)

Que pide: registrar el stack real antes de escribir reglas, con recomendación principal y alternativa por categoría, y un Modo Auditoría que solo compara cuando se pide.

- [x] Crear `docs/agentes/stack-tecnico.md` con frontend, backend, base de datos, estilos, estado, validación, pruebas, autenticación, IA, analítica, UI, infraestructura, integración continua, secretos, monitoreo, arquitectura, ramas, uso de IA, i18n, cookies, SEO, legal, lanzamiento y monorepo.
- [x] Registrar las dependencias reales y marcar las críticas.
- [x] Registrar la infraestructura: entornos, base compartida, `.env` y `.env.example`, HTTPS, respaldos y quién administra producción.
- [x] Registrar el flujo de ramas: `main` como única rama.
- [x] Crear `docs/agentes/recomendaciones-stack.md` como inventario de alternativas, sin efecto sobre el código.
- [x] Escribir la regla de Modo Auditoría.
- [x] Anotar que no hay Infisical y que los secretos van por variables de entorno y panel de Vercel.

## Fase 2. Documentación base (Sección 1)

- [x] Crear `docs/agentes/` y declararla en `AGENTS.md`.
- [x] Decidir y anotar que `DESIGN.md` se queda en la raíz.
- [x] Completar `README.md` con stack, documentación, requisitos, puesta en marcha y variables.
- [x] Quitar `VERCEL_OIDC_TOKEN` de `.env.example` y agregar descripciones por variable.
- [x] Agregar `apps/web/.env.example` y `packages/db/.env.example`.
- [x] Agregar `.github/ISSUE_TEMPLATE/task.yml`.
- [x] Agregar la sección `Cobertura de tests` a la plantilla de PR.
- [x] Separar `Variables de entorno` de `Notas de despliegue` en la plantilla de PR.
- [x] Completar `BITACORA.md` con los campos mínimos y una entrada nueva.
- [x] Renombrar `bitacora.md` a `BITACORA.md`.
- [x] Registrar en `AGENTS.md` que la bitácora es obligatoria y dónde vive.

## Fase 3. `AGENTS.md` como índice (Sección 2)

- [x] Crear la tabla de documentos referenciados con ruta y cuándo es obligatorio cada uno.
- [x] Escribir el mecanismo de declaración de lectura.
- [x] Mover las reglas a `docs/agentes/`: conducta, idioma, frontend, interfaz, backend, seguridad, logs, Git, validación, verificación, esperas y reporte.
- [x] Mover el estado, los pendientes, el feedback, el roadmap, el contenido y la plataforma a `docs/producto/`.
- [x] Dejar en `AGENTS.md` solo lo transversal, lo que identifica al producto y las rutas actuales.
- [x] Bajar `AGENTS.md` de 1078 líneas a menos de 300.
- [x] Agregar la regla de mantenimiento y el límite de 600 líneas.
- [x] Verificar por tema que ninguna regla se perdió al mover.
- [x] No se agregaron `AGENTS.md` por paquete: un índice raíz más `docs/agentes/` cubre el monorepo.

## Fase 4. Idioma, conducta, Git y esperas (Secciones 4, 9, 10 y 13)

- [x] Escribir `docs/agentes/reglas-idioma.md` con la excepción del español.
- [x] Escribir la prohibición de marcas de agua y firmas de IA.
- [x] Escribir la regla de ramas y la prohibición de crear ramas de entorno.
- [x] Agregar `pnpm format:check` al `pre-commit`.
- [x] Eliminar el workflow de CI en la nube y documentar la regla de costos.
- [x] Escribir la regla de esperas por condición con tope.
- [x] Escribir la regla de duración de tests.
- [x] Escribir el uso obligatorio del selector interactivo.
- [x] Escribir la autorización para infraestructura de prueba y el freno antes de producción.
- [x] Escribir la prohibición de datos de negocio y de estilos hardcodeados.
- [x] Escribir la regla de actualizar `.env.example` en la misma tarea.

## Fase 5. Frontend (Sección 5)

Documentado en `docs/agentes/reglas-frontend.md` y `docs/agentes/reglas-ui.md`.

Reglas escritas:

- [x] Pantalla de arranque.
- [x] Skeletons por sección.
- [x] Mobile-first y viewport 390x600.
- [x] Restauración de estado al retroceder.
- [x] Diseño de URLs.
- [x] Debounce y virtualización.
- [x] Imágenes en WebP o AVIF con `srcset`.
- [x] Lighthouse 90 y aclaración de que Playwright no lo mide.
- [x] Errores de validación bajo el input.
- [x] Alcance de CRUD de usuario y Ajustes.
- [x] SSE y banner de cookies no aplican hoy.
- [x] i18n resuelto según D2.
- [x] Skills de antislop obligatorias en todo cambio de interfaz.

Implementado en código el 01/11/2026:

- [x] Pantalla de arranque en `app/loading.tsx`, con marca y esqueleto.
- [x] Skeletons de contenido por sección: panel, gramática y estadísticas, más uno genérico para el grupo principal.
- [x] Restauración de filtros y paginación al retroceder: ya venían en la URL con nuqs.
- [x] Restauración de la posición de scroll al retroceder, verificada en navegador.
- [x] Debounce de 350 ms en la búsqueda de gramática, verificado: cuatro teclas seguidas producen un solo cambio de URL.
- [x] Diseño de URLs: ya usaba slugs (`/lecciones/[slug]`, `/gramatica/[slug]/repaso`) y query params solo para búsqueda, filtro y paginación.

Pendiente o no aplicable:

- [ ] Restauración del foco y del ítem seleccionado al retroceder. El scroll y los filtros ya se restauran; el foco no.
- [-] Virtualización: no aplica hoy. Ninguna lista supera cien ítems; la gramática pagina de 9 en 9.
- [-] Imágenes en WebP o AVIF: no aplica hoy. La interfaz no usa imágenes raster, todo es SVG y tokens.
- [x] Implementar medición de rendimiento local el 15/12/2026: `pnpm perf:bundle` y `pnpm perf:lighthouse` con `lighthouse` en la raíz y presupuestos en `docs/agentes/reglas-frontend.md`. Resultado de la última corrida local: pendiente de registrar en la matriz y en el informe de la corrida.
- [ ] Errores de validación debajo de cada input. Hoy los formularios usan toast y el mensaje del campo.
- [ ] CRUD de usuario y subsecciones de Ajustes (perfil, seguridad, sesiones, privacidad).

## Fase 6. Reglas de backend, datos y logs (Secciones 6 y 7)

- [x] Escribir `docs/agentes/reglas-backend.md` y `docs/agentes/reglas-logs.md`.
- [x] Documentar la prohibición de `SELECT *` y de concatenar strings.
- [x] Documentar la lista blanca de orden y filtros, los índices y el plan de ejecución.
- [x] Documentar honeypot y captcha para formularios públicos.
- [x] Documentar el flujo de autenticación completo.
- [x] Documentar la eliminación de cuenta.
- [x] Documentar migraciones con rollback.
- [x] Documentar dinero sin `float`.
- [x] Escribir la seguridad de aplicaciones con IA en `reglas-seguridad.md`.
- [x] Instalar Pino y conectarlo como logger del servidor.
- [x] Documentar el logger y el formato de los eventos.

## Fase 7. Cierre de tarea y validación al cierre (Secciones 8 y 11)

- [x] Ampliar `docs/agentes/reglas-reporte.md` con cobertura, issues, migraciones y resumen no técnico.
- [x] Escribir la regla de bitácora.
- [x] Escribir la regla de pruebas de infraestructura antes de cerrar.
- [x] Escribir la regla de capturas.
- [x] Escribir la regla de lectura completa del contexto de un issue.
- [x] Escribir `docs/agentes/reglas-validacion.md` con `security-auditor`, antislop e `i18n-checker` no aplicable.

## Fase 8. Herencia, mantenimiento y recordatorios (Sección 12 y Tips)

- [x] Agregar a `AGENTS.md` la lectura obligatoria y la declaración de lectura.
- [x] Verificar `bin/lupe-start`: ya estaba en el repositorio, adaptado sin guiones largos.
- [x] Declarar ruflo, claude-flow, graphify y headroom como herramientas opcionales en `stack-tecnico.md`.
- [x] Anotar los correos de prueba sin captcha (mail.tm y Maildrop) en `reglas-verificacion.md`.
- [x] Anotar que Playwright no cubre Lighthouse ni trazas de rendimiento.
- [x] Anotar la revisión periódica de rastros de IA y del peso del repositorio.
- [x] Crear `docs/agentes/checklist-lanzamiento.md`.

## Ronda 3 (01/11/2026)

Implementado:

- [x] Página 404 personalizada en `app/not-found.tsx`.
- [x] Metadatos únicos en Ajustes y portada.
- [x] Flecha de retroceso en `components/navegacion/boton-retroceder.tsx`.
- [x] Restauración del foco al retroceder en `components/restaurar-scroll.tsx`.
- [x] Errores de validación debajo de cada input en login, registro y Ajustes.
- [x] Ajustes con perfil, seguridad, sesiones y privacidad.
- [x] Eliminación básica de cuenta con doble confirmación y cascada.
- [x] Matriz de trazabilidad actualizada.

Excluido por decisión de la persona responsable:

- [x] Verificación por correo.
- [x] Aviso legal y política de privacidad.
- [x] Lighthouse.
- [x] Robots, sitemap y JSON-LD.
- [x] Base de prueba separada.

## Actualización del 15/12/2026 (guía de 1733 líneas)

- [x] Documentar: mantener español (D1) en `docs/agentes/reglas-idioma.md` sección Idioma del repositorio y en `docs/agentes/trazabilidad-guia-setup.md` sección Decisiones registradas.
- [x] Documentar: excepción de base compartida (R12) en `docs/agentes/reglas-backend.md` sección Migraciones, `docs/agentes/stack-tecnico.md` Base de datos e Infraestructura local de pruebas y documento maestro Secciones 0 y 9.
- [x] Documentar: migración manual con drizzle-kit y rollback documentado en `docs/agentes/reglas-backend.md` sección Migraciones; edición del documento maestro Secciones 6, 8 y 10.
- [x] Documentar: excepción de CI sin nube (R1) en `docs/agentes/reglas-git.md` sección Integración continua y `docs/agentes/stack-tecnico.md` CI y ganchos.
- [x] Documentar: API actual sin versionar en `docs/agentes/reglas-backend.md` sección API y CRUD; issue #71.
- [x] Documentar: legal y privacidad excluidos (R10) en `docs/agentes/checklist-lanzamiento.md` sección Legal y privacidad, `docs/agentes/reglas-frontend.md` sección Lo que no aplica hoy y `docs/agentes/stack-tecnico.md` Cookies, SEO y legal; issue #72.
- [x] Documentar: verificación por correo excluida (R9) en `docs/agentes/reglas-backend.md` sección Autenticación y sesiones, `docs/agentes/reglas-frontend.md` sección Lo que no aplica hoy y `docs/agentes/checklist-lanzamiento.md` sección Producto; issue #70.
- [x] Documentar: `security-auditor` en toda tarea alineado en `AGENTS.md` sección Skills y agentes y `docs/agentes/stack-tecnico.md` sección Uso de IA en el desarrollo.
- [x] Documentar: uso exhaustivo del framework, buenas prácticas oficiales y reglas de linter en `docs/agentes/reglas-conducta.md` sección Dependencias y versiones.
- [x] Documentar: estado del frontend, navegación, Delivery Gate, presupuestos y exclusiones en `docs/agentes/reglas-frontend.md` secciones Estado, Interacción, Rendimiento, Ajustes y cuenta, Lo que no aplica hoy y Antislop; `docs/agentes/reglas-ui.md` secciones Antislop obligatorio y Estilos inline.
- [x] Documentar: CRUD de entidades, borrado general, spam, 2FA, cuenta y excepciones en `docs/agentes/reglas-backend.md` secciones API y CRUD, Límites de uso y abuso, Autenticación y sesiones, Cuenta de usuario y Migraciones; `docs/agentes/reglas-seguridad.md` sección Aplicaciones que integran IA.
- [x] Documentar: ganchos condicionales, auditoría de ganchos, CI futura y push a main en `docs/agentes/reglas-git.md` secciones Activación condicional, Modo Auditoría de ganchos, Integración continua, Si el proyecto deja de ser personal, Duración de pruebas y Push directo a la rama principal.
- [x] Documentar: E2E retirados y navegador según entorno en `docs/agentes/reglas-verificacion.md` secciones E2E retirados y MCP de Playwright.
- [x] Documentar: estrategia de renderizado, linters, runtime, infraestructura ampliada, licencia, versionado, integraciones, PWA y dependencias en `docs/agentes/stack-tecnico.md` secciones Estrategia de renderizado, Linters y formateadores, Versión de runtime, Infraestructura ampliada, Licencia y versionado, Integraciones y webhooks, PWA y navegadores y Dependencias declaradas por paquete.
- [x] Documentar: categorías nuevas y decisiones en `docs/agentes/recomendaciones-stack.md` secciones Estrategia de renderizado, Herramientas para pruebas manuales de API, Linters y formateadores, Infraestructura para tests de integración, Rendimiento y presupuestos, Accesibilidad continua, Backups, Licencia y versionado, Categorías que no aplican y Decisiones del 15/12/2026.
- [x] Documentar: exclusiones y pendientes en `docs/agentes/checklist-lanzamiento.md` secciones Base de datos, Producto, Legal y privacidad, Rendimiento, Accesibilidad continua y SEO y metadata.
- [x] Implementar: ganchos condicionales en `.husky/pre-commit` y `.husky/pre-push`; verificado con `sh -n .husky/pre-commit .husky/pre-push` (OK) y prueba en repos temporales con pnpm simulado: docs solo formato, código typecheck/lint/test/build, `.sh` shellcheck y `.env.example` rechaza secreto real.
- [x] Implementar: medición de rendimiento con `apps/web/scripts/medir-rendimiento.mjs`, scripts `pnpm perf`, `pnpm perf:bundle` y `pnpm perf:lighthouse`, y dependencia `lighthouse`. Resultado: `pnpm perf:bundle` pasa con 343.5 KiB contra 350 KiB; `pnpm perf:lighthouse` en `pnpm dev` da performance 40, LCP 12785 ms y CLS 0.120, no cumple y queda pendiente medir sobre build de producción y optimizar. `pnpm typecheck`, `pnpm lint` y `pnpm test` pasan.
- [x] Implementar: renombrar `design.md` a `DESIGN.md` actualizando AGENTS.md, README.md, `.github/ISSUE_TEMPLATE/task.yml`, `.github/PULL_REQUEST_TEMPLATE.md`, `DESIGN.md`, `BITACORA.md`, `docs/duolingo-benchmark.md`, `docs/agentes/reglas-frontend.md`, `docs/agentes/reglas-ui.md`, `docs/agentes/stack-tecnico.md`, `docs/agentes/trazabilidad-guia-setup.md` y `docs/pendientes-setup-ia.md`; verificado con `git grep "design.md"` (solo quedan las menciones del cambio en este archivo y una ruta de otro repo en `.agents/skills/orquestar/profiles/buybolivia.md`).
- [x] Implementar: eliminar `apps/web/e2e`, `apps/web/playwright.config.ts`, scripts `test:e2e*` y dependencia `@playwright/test`; actualizar `README.md`, `docs/agentes/stack-tecnico.md`, `docs/agentes/reglas-verificacion.md`, `docs/agentes/reglas-git.md`, `docs/agentes/reglas-esperas.md`, `docs/agentes/recomendaciones-stack.md` y `.gitignore`; verificado con `git status` y `pnpm test`.
- [x] Implementar: crear issues #70, #71 y #72 con `gh issue create` y el template del repo.
- [x] Implementar: actualizar `docs/agentes/trazabilidad-guia-setup.md` con la matriz de la guía de 1733 líneas; cobertura 241 filas agrupadas y 969 puntos literales en rangos.
- [x] Documentar: 2FA TOTP en `docs/agentes/reglas-frontend.md` sección Ajustes y cuenta y `docs/agentes/reglas-backend.md` sección Autenticación y sesiones. Estado: regla escrita, funcionalidad pendiente.
- [x] Documentar: honeypot, tiempo mínimo y captcha/Turnstile en registro en `docs/agentes/reglas-backend.md` sección Límites de uso y abuso. Estado: regla escrita, funcionalidad pendiente.
- [x] Documentar: exportación previa de datos y cierre de SEC-003 y SEC-007 en `docs/agentes/reglas-backend.md` sección Cuenta de usuario y `docs/agentes/reglas-seguridad.md`. Estado: regla escrita, funcionalidad pendiente.
- [x] Documentar: excluir la auditoría continua de accesibilidad (axe-core, Pa11y o Lighthouse) por decisión del usuario el 15/12/2026 en `docs/agentes/checklist-lanzamiento.md` sección Accesibilidad continua (R19).
- [x] Documentar: excluir la política de backups con retención y restauración probada por decisión del usuario el 15/12/2026 en `docs/agentes/checklist-lanzamiento.md` sección Base de datos y `docs/agentes/stack-tecnico.md` sección Infraestructura ampliada (R19).

## Lo que sigue abierto (producto, no documentación)

Estos puntos no se cierran con documentación y dependen de la persona responsable:

- [ ] Verificación en producción de Sentry y de los eventos de analítica.
- [ ] Programador externo del recordatorio push (cron-job.org).
- [ ] Recorrido en producción de las fases 9 y 10.
- [ ] Verificación en producción del nivel A0 y del panel multinivel.
- [ ] Prueba manual con micrófono real de los ejercicios de voz.
- [ ] Rollback de migraciones y backups con restauración probada.
- [ ] Auditoría de una sola CTA por pantalla.
- [ ] Listado completo de dependencias desde el lockfile.
- [ ] Contenido personal en las tablas de IA tras borrar la cuenta (SEC-003).
- [ ] Enumeración de cuentas en el registro (SEC-007).
- [ ] Cabeceras de seguridad.
- [ ] Compartir el enlace del MVP y pedir feedback.

## Riesgos asumidos

- El repositorio mezcla español e inglés solo en los nombres que fijan proveedores externos (variables de entorno, modelos, encabezados HTTP). Está documentado y no se traduce.
- La base de desarrollo y la de producción son la misma instancia. Cualquier prueba debe limpiar sus datos.
- Sin CI en la nube, la verificación depende de los ganchos locales. Un push con `--no-verify` quedaría sin verificación, y está prohibido.
