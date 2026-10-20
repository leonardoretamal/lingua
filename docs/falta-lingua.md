# Lo que falta para dejar Lingua brutal

Fecha: 20/10/2026. Documento unificado a partir de `docs/busuu-benchmark.md` y `docs/duolingo-benchmark.md`. Marca una casilla solo cuando el cambio esté implementado, verificado y en `main`.

La app es personal, para el usuario y su novia. El objetivo no es vender ni competir con Busuu o Duolingo: es que aprender coreano sea claro, exigente y ameno para dos personas. Por eso la lista prioriza aprendizaje y no economía de juego.

## Ya está

- [x] Contenido reescrito: 320 lecciones y 2.429 ejercicios, con A0 solo palabras, A1 chunks y frases cortas, A2 oraciones y B1 a C2 textos y producción.
- [x] Reto semanal adaptado al nivel CEFR: palabras en A0, frases cortas en A1 y oraciones desde A2. Parser tolerante y verificación real con 100.
- [x] Diario oculto del navbar sin eliminar ruta, API ni bandera.
- [x] Validador de contenido base en `packages/db/src/validar-contenido.ts` y script `validar:contenido`.
- [x] Seed por lotes: contenido completo en unos 9 segundos.
- [x] Reencolado con diagnóstico de IA dentro de la lección normal, hasta 3 intentos.
- [x] Bandeja de errores persistente (`user_mistakes`) y sesión combinada de repaso y errores en `/repasos`.
- [x] Feedback fonético por sonido en los ejercicios de voz.
- [x] Validación del servidor para ejercicios locales y de voz, umbral 60/80 y candado intra-nivel.
- [x] Transcripción revisable al cerrar la llamada.
- [x] Panel con porcentaje de curso y de unidad.
- [x] Hints parciales con `HintEjercicio`: pista, regla, siguiente pista y diagnóstico.

## P0. Arreglos y consistencia

- [x] **Unificar el umbral de aprobación.** (20/10/2026) Hoy el reproductor usa 80 y dice "Necesitas 80 para aprobar" (`apps/web/components/lecciones/reproductor-leccion.tsx:296` y `:326`), pero el servidor aprueba lecciones regulares con 60 (`apps/web/lib/progreso-integridad.ts`). Una lección con 70 se guarda como completada aunque la UI diga que faltaban 80.
  - Criterio: UI, API y pruebas usan el mismo número; el texto de cierre explica el umbral real; no hay mensajes contradictorios.
  - Archivos: `apps/web/lib/progreso-integridad.ts`, `reproductor-leccion.tsx`, `apps/web/lib/progreso-esquemas.ts`.
- [x] **Validador de contenido en CI y con las reglas nuevas.** (20/10/2026) El validador existe, pero no corre en CI y todavía no comprueba todas las reglas de la especificación.
  - Criterio: CI ejecuta `pnpm --filter @lingua/db validar:contenido`; falla si una lección no tiene una intención, si A1 usa oraciones largas, si el test usa contenido no enseñado, si falta el presupuesto de duración o si una palabra no se recicla en la unidad.
  - Archivos: `packages/db/src/validar-contenido.ts`, `.github/workflows/ci.yml`, `docs/especificacion-contenido.md`.
- [x] **Hints homogéneos en todos los tipos.** (20/10/2026) `HintEjercicio` ya existe, pero la pista no está disponible de la misma forma en todos los ejercicios.
  - Criterio: todos los tipos evaluables tienen un botón de pista; la pista sale del contenido, no de un campo opcional suelto; se puede consultar antes de responder.
  - Archivos: `packages/types/src/ejercicios.ts`, `packages/db/src/validacion/payloads.ts`, `reproductor-leccion.tsx`, seeds.

## P1. Lo que más acerca a Busuu y Duolingo

- [x] **Lecciones de una sola intención.** (20/10/2026) Es el gap más grande con Busuu. Hoy una lección estándar mezcla presentación, reconocimiento, escritura, voz y test.
  - Criterio: cada lección declara `intencion` (`vocabulario`, `gramatica`, `produccion`, `fluidez`, `prueba`); el panel y el reproductor la muestran; las lecciones densas se parten en dos.
  - Archivos: `packages/db/src/esquema/cursos.ts`, migración nueva, `packages/db/src/validacion/contenido.ts`, `apps/web/lib/panel.ts`, `apps/web/components/panel/`, `packages/config/src/fases.ts`, seeds.
- [x] **Prueba de control por unidad.** (20/10/2026) Busuu cierra cada capítulo con una prueba; Lingua solo tiene prueba de nivel.
  - Criterio: al completar las lecciones normales de la unidad se desbloquea una prueba de unidad; se aprueba con 80; la prueba de nivel sigue siendo el cierre del nivel.
  - Archivos: `packages/types/src/comun.ts`, `packages/db/src/esquema/cursos.ts`, seeds, `apps/web/lib/panel.ts`, `apps/web/app/api/progreso/route.ts`.
- [x] **Mezclar repaso SM-2 dentro de la lección.** (20/10/2026) Duolingo intercala ejercicios de repaso en la sesión; Lingua solo repasa en `/repasos`.
  - Criterio: una lección inyecta unas pocas tarjetas vencidas entre los ejercicios nuevos, en una posición que no sea la primera ni la última; no rompe el XP ni el cierre de la lección.
  - Archivos: `reproductor-leccion.tsx`, `apps/web/lib/repaso.ts`, `apps/web/lib/panel.ts`, `apps/web/lib/progreso.ts`.
- [x] **Revisar competencias sin reiniciar.** (20/10/2026) Busuu permite "Revisar mis competencias" o "Reiniciar"; Lingua hoy repite la lección desde cero.
  - Criterio: al abrir una lección completada se puede revisar solo lo fallado y lo más débil, sin borrar progreso ni puntaje histórico; cierra con resumen.
  - Archivos: `reproductor-leccion.tsx`, `apps/web/lib/repaso.ts`, `apps/web/lib/progreso.ts`, `user_mistakes`.
- [x] **Fuerza de vocabulario por palabra.** (20/10/2026) Busuu y Duolingo clasifican cada palabra por fuerza; Lingua tiene SM-2 por ejercicio.
  - Criterio: cada palabra queda asociada a su ejercicio y lección; se clasifica como `WEAK`, `MEDIUM` o `STRONG`; el repaso puede filtrar solo débiles.
  - Archivos: tabla nueva en `packages/db/src/esquema/`, `apps/web/lib/repaso.ts`, `apps/web/app/repasos/page.tsx`, `apps/web/lib/progreso.ts`.
- [x] **Progreso por regla gramatical.** (20/10/2026) Busuu muestra actividad y progreso por regla; Lingua tiene el índice, pero no el avance.
  - Criterio: cada regla muestra lecciones completadas, ejercicios practicados y porcentaje de acierto; se puede repasar solo esa regla.
  - Archivos: `packages/db/src/esquema/gramatica.ts`, `apps/web/lib/panel.ts`, `apps/web/app/gramatica/page.tsx`, `apps/web/lib/repaso.ts`.
- [x] **Tip de gramática persistente durante la lección.** (20/10/2026) Duolingo tiene guía por unidad y tip consultable; Lingua tiene la pestaña "Ver gramática", pero no un acceso fijo.
  - Criterio: la regla de la lección se puede abrir en cualquier momento sin salir del ejercicio; si el error está reconocido, se ofrece la explicación concreta.
  - Archivos: `reproductor-leccion.tsx`, `apps/web/components/lecciones/panel-gramatica.tsx`, `apps/web/lib/ia/prompts.ts`.
- [x] **Feedback sonoro de acierto y error.** (20/10/2026) Ni Lingua ni Busuu lo tienen hoy en esta implementación.
  - Criterio: sonido corto para acierto, error y cierre; se puede desactivar; no suena en presentación ni durante la grabación de voz; respeta `prefers-reduced-motion`.
  - Archivos: nuevo `apps/web/lib/sonidos-feedback.ts` con Web Audio API, `reproductor-leccion.tsx`, `ejercicio-*.tsx`.

## P2. Experiencia y práctica

- [x] **Tarjeta de lección con tipo y duración.** (20/10/2026) La tarjeta muestra título, estado y puntaje, pero no `VOCABULARIO`, `2 MIN` ni una acción de revisión.
  - Criterio: la tarjeta muestra tipo, duración estimada y acción "Revisar" cuando la lección está completada.
  - Archivos: `apps/web/components/panel/nodo-leccion.tsx`, `apps/web/lib/panel.ts`, seeds y `packages/db/src/esquema/cursos.ts`.
- [x] **Catálogo de roleplay.** (20/10/2026) Chat y llamada existen, pero el escenario se deriva de la lección y no hay catálogo reutilizable.
  - Criterio: cada escenario declara nivel, unidad, rol, objetivo, apertura y 3 a 7 turnos; la evaluación usa su rúbrica.
  - Archivos: `apps/web/lib/chat-leccion.ts`, `apps/web/lib/llamada-leccion.ts`, `apps/web/lib/ia/prompts.ts`, seeds `*-chat.json` y `*-llamada.json`.
- [x] **Plan por días y minutos.** (20/10/2026) Lingua solo tiene meta diaria de minutos.
  - Criterio: se pueden elegir días de estudio y minutos por sesión; el panel sugiere la próxima sesión según ese plan.
  - Archivos: `apps/web/lib/panel.ts`, `apps/web/app/(principal)/ajustes/`, `packages/db/src/esquema/progreso.ts`.
- [x] **"Explain My Answer" como chat.** (20/10/2026) Lingua da feedback, explicación, pista y "No estoy de acuerdo", pero no una conversación de aclaración por ejercicio.
  - Criterio: bajo una corrección se puede abrir un hilo corto con la IA para preguntar por qué; el hilo se guarda solo si aporta.
  - Archivos: `reproductor-leccion.tsx`, `apps/web/lib/ia/prompts.ts`, `apps/web/app/api/refutar/route.ts` o ruta nueva.
- [x] **Cola offline idempotente.** (20/10/2026) La PWA cachea la app, pero `/api/**` es `NetworkOnly`; ninguna escritura sobrevive sin red.
  - Criterio: una lección se puede completar offline y se envía después con clave de idempotencia; no duplica XP ni tarjetas.
  - Archivos: `apps/web/app/sw.ts`, `apps/web/lib/progreso.ts`, `apps/web/lib/progreso-esquemas.ts`, `apps/web/app/api/progreso/route.ts`.
- [x] **Selector de sesión por reglas.** (20/10/2026) Duolingo usa Birdbrain; para dos personas alcanza un selector simple.
  - Criterio: la sesión mezcla ítems nuevos, vencidos y fallados, y ajusta la cantidad según el acierto reciente; no hace falta un modelo predictivo.
  - Archivos: `reproductor-leccion.tsx`, `apps/web/lib/repaso.ts`, `apps/web/lib/panel.ts`.

## P3. Opcional o deuda menor

- [x] **Tipos `highlighter` y `true-false`.** (20/10/2026) Busuu los tiene y Lingua no. Solo si aportan a una lección concreta.
- [x] **Duración estimada en el contenido.** (20/10/2026) Añadir `duracionMinutos` a la lección y usarlo en la tarjeta y en el plan diario.
- [x] **Más reglas de validación.** (20/10/2026, implementado junto con P0.2) Intención única, presupuesto de duración, reciclaje por unidad, test solo con contenido previo y umbral único.
- [x] **Progreso por curso y capítulo en la cabecera.** (20/10/2026) El panel ya muestra porcentaje de curso y unidad; revisar que no se cuenten dos veces las pruebas.

## Descartado por decisión del usuario

No implementar ni volver a proponer sin una decisión nueva:

- Videollamada.
- Vidas, gemas, ligas, tienda, leaderboards, rachas de competencia y avatares.
- Certificados.
- Corrección social entre personas.

## Orden recomendado

1. Unificar el umbral de aprobación.
2. Validador en CI y reglas nuevas.
3. Hints homogéneos.
4. Lecciones de una sola intención.
5. Prueba de control por unidad.
6. Mezclar repaso SM-2 dentro de la lección.
7. Revisar competencias sin reiniciar.
8. Fuerza de vocabulario por palabra.
9. Progreso por regla gramatical.
10. Tip de gramática persistente.
11. Feedback sonoro.
12. Tarjeta con tipo y duración.
13. Catálogo de roleplay.
14. Plan por días y minutos.
15. "Explain My Answer" como chat.
16. Cola offline idempotente.
17. Selector de sesión por reglas.

Los primeros cuatro son los que más cambian la experiencia de aprendizaje. El resto es pulido y profundidad.
