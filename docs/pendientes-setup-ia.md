# Pendientes para alinear Lingua con la guía de setup con IA

Origen: `setup-para-programar-algo.md` (documento personal, 1028 líneas, 15 encabezados).
Análisis: 01/11/2026.
Estado: **fases aplicadas el 01/11/2026**. Lo que queda abierto son decisiones de producto y verificación en producción, no documentación.

Este archivo es el **archivo de faltantes** del repositorio. Su ciclo de vida:

1. El agente detecta lo que falta y lo anota aquí, con el motivo y para qué conviene.
2. No crea ni modifica nada de esa lista por su cuenta.
3. La persona revisa, decide qué se agrega y lo marca.
4. Al autorizarlo, el agente lo implementa y marca la casilla con la fecha.
5. Es complementario a `BITACORA.md`: la bitácora registra lo hecho, este archivo registra lo que falta.

La trazabilidad completa de la guía, punto por punto, está en `docs/agentes/trazabilidad-guia-setup.md`.

## Verificación de lectura

- Archivo leído completo: `C:\Users\b0nfire\Downloads\setup-para-programar-algo.md`, 705 líneas, 44.686 bytes.
- Encabezados de sección: 15.
- Además hay dos bloques sin encabezado: la introducción (líneas 1 a 7) y `Reglas de trabajo entre nosotros` (líneas 9 a 20, cinco reglas).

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
- **`design.md`.** Se queda en la raíz como fuente de verdad visual.
- **CI.** Se eliminó el workflow de GitHub Actions por la regla de costos en proyectos personales privados. Quedan los ganchos locales.
- **Logger.** Se instaló Pino y se conectó a `apps/web/lib/registro.ts`, con log de inicio y fin en `withErrorHandler`.
- **Carpeta de documentos del agente.** `docs/agentes/`.
- **Contenido de `AGENTS.md`.** Índice, reglas transversales y rutas actuales. El estado, el roadmap y la documentación de producto se movieron a `docs/producto/`.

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
- [x] Decidir y anotar que `design.md` se queda en la raíz.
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
- [ ] Medir Lighthouse móvil. No hay herramienta instalada y Playwright no lo mide. Comando sugerido cuando se quiera: `npx lighthouse http://localhost:3000/panel --preset=desktop --only-categories=performance,accessibility,best-practices,seo`.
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
