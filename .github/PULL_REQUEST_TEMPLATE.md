## Descripción

<!-- Qué cambia este PR y por qué. Sé breve. -->

## Tipo de cambio

- [ ] `feat`: nueva funcionalidad o contenido
- [ ] `fix`: corrección de un error
- [ ] `docs`: documentación
- [ ] `perf`: rendimiento
- [ ] `refactor` o `chore`: mantenimiento sin cambio de comportamiento

## Fase o issue relacionada

<!-- Por ejemplo: Closes #12. Si no hay issue, describe el origen del cambio. -->

## Cambios

<!-- Lista corta de los cambios principales. -->

-

## Cómo probar

<!-- Pasos numerados para reproducir la verificación. -->

1.

## Cobertura de tests

<!-- Porcentaje de las líneas modificadas y qué quedó sin cubrir. Si la tarea no toca código, escribirlo. -->

- Cobertura de los archivos tocados:
- Líneas sin cubrir y por qué:

## Variables de entorno

<!-- Obligatorio si el PR agrega o cambia una variable. Sin valores, solo nombre y destino. -->

- Nombre:
- Dónde va (archivo o servicio):
- Obligatoria u opcional:
- Qué pasa si falta:

## Checklist

- [ ] `pnpm typecheck`, `pnpm lint`, `pnpm test` y `pnpm format:check` pasan (el hook pre-push los corre antes de subir).
- [ ] Si toca UI, leí `design.md`, apliqué las skills de antislop y usé solo tokens de shadcn y Tailwind (sin HEX ni colores arbitrarios).
- [ ] Si es una pantalla nueva, agregué su punto de entrada visible (navbar, botón o tarjeta) y la registré en "Rutas actuales" de `AGENTS.md`.
- [ ] Si toca backend, validé la entrada con Zod en el punto de entrada y usé `withErrorHandler`.
- [ ] Si agrega una variable, actualicé el `.env.example` del paquete que la consume.
- [ ] Sin secretos, tokens ni URLs privadas en el código. Las credenciales van por variables de entorno.
- [ ] Sin datos simulados ni respuestas estáticas para evadir fallas de infraestructura.
- [ ] Sin scope creep: no agregué funcionalidades, dependencias ni refactorizaciones fuera del alcance.
- [ ] Documenté el trabajo en `BITACORA.md`.

## Evidencia (si toca UI)

<!-- Capturas de escritorio y de 390x600. Si no toca diseño, deja esta sección vacía. -->

## Notas de despliegue

<!-- Completar solo si aplica; si no, dejar vacío. -->

- Migración:
- Seed:
