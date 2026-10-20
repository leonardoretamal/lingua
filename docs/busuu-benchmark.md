# Benchmark: estructura de lecciones de Busuu vs Lingua

Fecha: 20/10/2026. Documento de investigación, no una propuesta cerrada de implementación.

## 1. Objetivo y alcance

Comparar cómo estructura Busuu un curso, un capítulo y una lección con la estructura
actual de Lingua, para extraer mejoras concretas en las lecciones. El foco está en la
arquitectura pedagógica y en la experiencia de quien aprende. Exclusiones:

- Se describe solo comportamiento observable: estructura, tipos de lección, tarjetas,
  progreso, ejercicios, feedback y repaso.
- Queda fuera la economía de juego: vidas, gemas, ligas, tienda, rachas de
  competencia, tablas de clasificación, avatares, suscripciones y upsells.
- Por decisión del usuario (20/10/2026) también quedan fuera la videollamada, los
  certificados, la corrección social.
- No se copia ni se adapta contenido: textos, audios, imágenes, enunciados ni
  secuencias propietarias. Las etiquetas de interfaz se citan como evidencia.
- No se usan datos personales. La captura se hizo sobre una sesión ya abierta y este
  documento no incluye credenciales, cookies, tokens, correos ni identificadores.
- Los endpoints observados sirven para entender la arquitectura; no se recomienda
  llamarlos ni reutilizarlos en Lingua.
- El lado Lingua sale de lectura estática del repositorio; no se ejecutaron seeds, builds ni E2E.

## 2. Método y evidencia

Se combinaron dos fuentes:

1. **Playwright, observación de interfaz.** Texto real de la ruta
   `dashboard/timeline/a2`, en `~/.cache/playwright-mcp/busuu-a2.txt`: capítulos,
   lecciones, porcentajes, tipo, duración, estado y acciones de revisión y reinicio.
2. **REA, análisis estático.** `analyze_javascript_application` sobre
   `/tmp/opencode/busuu-js`: 6 archivos, 7.324.324 bytes, 1.472.866 nodos AST y 153
   hallazgos (`/tmp/opencode/busuu-rea.md`). Chunks: `main.js` (6,1 MB), `31.js`,
   `2.js`, `6.js`, `1.js` y `51.js`.

Las citas usan archivo y patrón; por ejemplo `main.js` offset `2392419` para el
catálogo de plantillas, reproducible con `grep -abo "<patrón>" main.js`.

Límites:

- La cobertura del grafo es **parcial** (`busuu-rea.md:352`). `main.js` agotó el heap
  del worker en la fase semántica (`:375` y `:449`); se conservaron hechos estáticos.
- No se capturaron cuerpos de respuesta. No se puede afirmar cómo se calcula la
  duración, cómo se compone el `course_pack` ni cuántos ejercicios tiene una lección.
- No se abrió el reproductor de una lección. La anatomía interna se infiere del
  catálogo de actividades, del catálogo de plantillas y de los títulos observados.
- Solo se observó coreano A2 en escritorio. No hay evidencia de A0, A1, B1 a C2, de
  móvil ni de otros idiomas.
- Las etiquetas en español no están como literales en `main.js` porque el producto usa
  traducciones; se citan desde Playwright, no desde el bundle.

## 3. Cómo estructura Busuu un curso y una lección

**Curso.** El A2 se presenta como un recorrido lineal con porcentaje global. En la
captura el curso está al 49 por ciento; los capítulos 1 a 6 aparecen al 100, el 7 al
54 y los capítulos 8 a 13 al 0. El avance se entiende sin abrir cada capítulo.

**Capítulo.** Agrupa lecciones de contenido y cierra con una "Prueba de control".
Tiene entre 4 y 9 lecciones de contenido, la mayoría entre 5 y 8, más una de fluidez y
la prueba. La prueba evalúa el capítulo completo.

**Lección.** Cada tarjeta declara una sola intención: vocabulario, gramática,
expresión oral, fluidez o prueba. La primera lección muestra "VOCABULARIO" y "2 MIN".
El bundle confirma que la tarjeta recibe `title`, `description`,
`images.thumbnail_256`, `content_type`, `timeEstimated`, `progress`, `unlocked`,
`isNextUp`, `checkpointInfo` y `backwardsUnlocked` (`main.js` offset `2862695`,
patrón `timeEstimated`).

**Tipos de lección.** El enum incluye `checkpoint`, `review`, `certificate`,
`objective` (regular), `speaking` y `roleplay` (`main.js` offset `96823`, patrón
`e.Checkpoint="checkpoint"`). En el mismo bloque hay estados `new`, `continue`,
`repeat` y `practice`, y acciones `start`, `restart`, `continue` y `practice`. Eso
explica que una lección terminada se abra para revisar o reiniciar sin perder el
progreso.

**Progreso y desbloqueo.** La tarjeta combina `progress`, `unlocked`, `isNextUp` y
`isLastUpdatedComponent`. Los tipos permitidos en la línea de tiempo son certificado,
checkpoint, lección regular, repaso y expresión oral (`main.js` offset `97194`,
patrón `LESSON_TYPES_ALLOWED_IN_TIMELINE`). El porcentaje es la proporción de
componentes completados sobre el total (`main.js` offset `101963`, patrón
`n=e/t*100`).

**Cierre de nivel.** El capítulo 13 termina con "Revisión A2" y una pantalla de
certificado. Es un cierre explícito, separado del checkpoint de cada capítulo.

## 4. Anatomía de una lección

La evidencia no permite afirmar un orden fijo. Sí permite describir los bloques del
catálogo de actividades (`main.js` offset `1887978`, patrón
`title:"ACTIVITY_VOCABULARY"`):

| Bloque                | Etiqueta interna                           | Qué hace                                         |
| --------------------- | ------------------------------------------ | ------------------------------------------------ |
| Vocabulario           | `entity` / `ACTIVITY_VOCABULARY`           | Aprender palabras con tarjetas.                  |
| Memorización          | `memorise` / `ACTIVITY_MEMORISE`           | Repetir y recordar palabras nuevas.              |
| Descubrir gramática   | `meaning` / `ACTIVITY_DISCOVER`            | Conocer conceptos gramaticales clave.            |
| Desarrollar gramática | `form` / `ACTIVITY_DEVELOP`                | Profundizar la comprensión gramatical.           |
| Practicar             | `practice` / `ACTIVITY_PRACTICE`           | Construir oraciones y usar la regla en contexto. |
| Diálogo               | `dialogue` / `ACTIVITY_DIALOGUE`           | Ver las palabras en contexto.                    |
| Comprensión           | `comprehension` / `ACTIVITY_COMPREHENSION` | Desarrollar lectura y escucha.                   |
| Lectura               | `reading` / `ACTIVITY_READING`             | Leer un texto y comprobar comprensión.           |
| Vídeo                 | `video` / `ACTIVITY_VIDEO`                 | Comprensión audiovisual.                         |
| Producción            | `productive` / `ACTIVITY_PRODUCTIVE`       | Desarrollar expresión oral y escrita.            |
| Pronunciación         | `pronunciation` / `ACTIVITY_PRONUNCIATION` | Aprender a pronunciar palabras.                  |
| Conversación          | `conversation` / `ACTIVITY_CONVERSATIONS`  | Completar escribiendo y hablando.                |
| Repaso                | `review` / `ACTIVITY_QUIZ`                 | Comprobar lo aprendido con preguntas.            |
| Repaso inteligente    | `smart_review`                             | Reforzar vocabulario débil.                      |

Secuencia inferida para una lección de vocabulario o gramática:

1. Introducción de pocos ítems con tarjetas y audio.
2. Reconocimiento y memorización de esos ítems.
3. Explicación breve de la regla, si la lección es de gramática.
4. Práctica guiada con la regla en contexto.
5. Producción corta, oral o escrita.
6. Feedback por ejercicio y panel de repaso al cerrar la comprensión.
7. Cierre con resultado y, si corresponde, siguiente lección o prueba.

La captura confirma el cierre: "Revisar mis competencias" y "Reiniciar la lección".
El bundle confirma un cajón de repaso dentro de la actividad (`main.js` offset
`1872607`, patrón `REVIEW_TEXT`; `:1872733`, patrón `PLAY_AGAIN`), con soporte de
vídeo, audio e imagen.

## 5. Tipos de ejercicio observados o inferidos

El catálogo estático (`main.js` offset `2392419`, patrón `mcq:{nums:`) enumera 14
familias. "Estado" separa lo visto en la captura de lo que solo está en el bundle.

| Plantilla             | Nombre interno       | Función                                   | Estado   |
| --------------------- | -------------------- | ----------------------------------------- | -------- |
| `ex-mcq`              | `mcq`                | Opción múltiple.                          | Inferido |
| `ex-matchup`          | `matchup`            | Emparejar pares.                          | Inferido |
| `ex-phrase-builder`   | `phrase_builder`     | Construir una oración.                    | Inferido |
| `ex-fillgap-dragdrop` | `fill_gap_drag_drop` | Completar un hueco arrastrando.           | Inferido |
| `ex-typing`           | `typing`             | Escribir respuesta o dictado.             | Inferido |
| `ex-spelling`         | `spelling`           | Escribir una palabra desde audio o pista. | Inferido |
| `ex-speech-rec`       | `speech_recognition` | Hablar y transcribir.                     | Inferido |
| `ex-flashcard`        | `flashcard`          | Tarjeta con audio e imagen.               | Inferido |
| `ex-comprehension`    | `comprehension`      | Leer o escuchar y responder.              | Inferido |
| `ex-conversation`     | `conversation`       | Conversación escrita o hablada.           | Inferido |
| `ex-dialogue`         | `dialogue`           | Ordenar o completar un diálogo.           | Inferido |
| `ex-highlighter`      | `highlighter`        | Marcar palabras en un texto.              | Inferido |
| `ex-true-false`       | `true_false`         | Verdadero o falso.                        | Inferido |
| `ex-tip`              | `tip`                | Mostrar una nota o tabla.                 | Inferido |

Dos detalles de diseño: comprensión, tarjeta y tip muestran feedback al cargar
(`feedbackVisibleOnLoad: true`), las demás después de responder. Y el motor excluye
de la nota a `singleEntity`, `tip`, `tip_table`, `showEntity`, `dialogue`,
`comprehension_text` y `comprehension_video` (`main.js` offset `2099508`, patrón
`evaluate:e=>`). No todo lo que se ve puntúa.

## 6. Progresión de dificultad y reciclaje

La secuencia de capítulos del A2 muestra progresión temática y gramatical: formación
de palabras y familia, rutinas, comida, clima y personalidad, luego apariencia,
barrio, pasado, planes, tiempo libre y habilidades. Cada capítulo introduce una regla
y la reutiliza después. No se observó un campo numérico de dificultad por lección, así
que no se puede afirmar que Busuu use una escala explícita.

La tarjeta declara `timeEstimated` y la captura muestra "2 MIN" en una lección de
vocabulario. Eso sugiere un presupuesto de diseño para sesiones cortas. No se pudo
confirmar la fórmula ni el promedio del curso.

El reciclaje se apoya en fuerza de vocabulario: `WEAK` con menos de 2, `MEDIUM` con 2
o 3 y `STRONG` con más de 3 (`main.js` offset `1790351`, patrón `e<2)return"WEAK"`).
La pantalla de repaso filtra por `saved`, `weak`, `medium` y `strong` (`main.js`
offset `35101`, patrón `/review/:filter`). Lingua recicla por regla de autoría: cada palabra
nueva aparece al menos 3 veces en la unidad (`docs/especificacion-contenido.md`), pero
no tiene fuerza por palabra ni filtro de vocabulario débil.

## 7. Feedback, corrección y repaso

El motor calcula notas con tres capas: respuesta por defecto, respuesta alternativa y
"smart feedback" (`main.js` offset `1887978`, patrón `getNotes`). La comparación
admite tolerancia a acentos: si el fallo es solo de acentuación, pide prestar atención
a los acentos en vez de marcar todo como incorrecto. También existe `leniencySuccess`
para respuestas válidas pero no exactas.

El bundle incluye `right.mp3`, `wrong.mp3`, `success.mp3`, `start.mp3` y `stop.mp3`
(`main.js` offset `2433841`, patrón `EXERCISE_CORRECT`). No deben copiarse; lo
relevante es el patrón: sonido distinto para acierto, error, éxito de actividad y
grabación.

El motor de actividad usa un umbral por defecto de 0,7 y otro de 0,25 para un modo de
práctica (`main.js` offset `2099508`, patrón `evaluate:e=>`). El checkpoint usa 80
sobre 100 (`main.js` offset `97161`, patrón `var De=80,Pe=100`). La actividad informa
`correct`, `total`, `minimumScore`, `hasPassed` y `takenExercises`. No se confirmó a
qué modo corresponde el 0,25.

También existe un circuito de corrección entre personas:
`/exercises/{exerciseId}/best-correction`, `/exercises/{exerciseId}/corrections`,
`/exercises/pool`, `/users/{userId}/corrections` y votos sobre correcciones
(`main.js` offset `78668`, patrón `correctionPool`). Es infraestructura observada; no
se verificó el flujo real. Lingua no necesita copiarlo: ya tiene corrección con IA,
botón "No estoy de acuerdo" y diagnóstico de repaso.

En repaso, Busuu separa vocabulario por fuerza y gramática con endpoints propios
(`/api/grammar/activity`, `/api/grammar/progress`). Lingua tiene SM-2 por ejercicio
(`apps/web/lib/repaso.ts`), bandeja de errores con estados
(`packages/db/src/esquema/errores.ts`), reencolado con diagnóstico en repaso
(`reproductor-leccion.tsx:555`) y sesión "Practicar errores"
(`apps/web/lib/progreso.ts:968`). Lingua está mejor en diagnóstico; Busuu está mejor
en granularidad por palabra.

## 8. Comparación con Lingua

Datos medidos sobre `packages/db/seeds/lecciones`: 228 archivos JSON, 320 lecciones y
1.959 ejercicios, promedio global 6,12 por lección. Distribución: 170 estándar, 71
chat, 71 llamada, 7 prueba de nivel y 1 gramática. Las 170 estándar tienen entre 9 y
14 ejercicios, con mediana 10.

| Dimensión         | Busuu                                                     | Lingua hoy                                                         | Gap                                                 |
| ----------------- | --------------------------------------------------------- | ------------------------------------------------------------------ | --------------------------------------------------- |
| Agrupación        | Capítulo con 5 a 9 lecciones y prueba de control.         | Unidad con 3 a 5 lecciones; prueba solo de nivel.                  | Falta prueba por unidad.                            |
| Granularidad      | Lección corta de una sola intención.                      | Lección estándar de hasta 8 fases, 9 a 14 ejercicios (mediana 10). | Demasiado densa y con varias intenciones.           |
| Tarjeta           | Tipo, duración, progreso y estado.                        | Título, estado, puntaje y badges.                                  | Faltan tipo y duración.                             |
| Progreso          | Curso, capítulo y lección.                                | Nivel, unidad y lección; sin porcentaje de curso.                  | Falta porcentaje global.                            |
| Lección terminada | Revisar competencias y reiniciar.                         | Repetir lección y volver al panel.                                 | Falta revisión sin reinicio.                        |
| Prueba            | Checkpoint por capítulo, umbral 80.                       | Prueba de nivel, umbral 80.                                        | Falta evaluación intermedia.                        |
| Ejercicios        | 14 plantillas, con highlighter y true-false.              | 16 tipos, con lectura, gramática y construir oración.              | Cobertura comparable; faltan dos plantillas.        |
| Feedback          | Nota, alternativa, smart feedback y audio.                | Corrección IA, explicación, pista y regla.                         | Falta audio y nota breve homogénea.                 |
| Corrección        | Corrección social y mejor corrección.                     | IA con cascada, caché, refutar y badge.                            | Lingua tiene ventaja en trazabilidad.               |
| Repaso            | Fuerza por palabra y repaso inteligente.                  | SM-2 por ejercicio, bandeja y diagnóstico IA.                      | Lingua diagnostica mejor; falta fuerza por palabra. |
| Voz               | Rutas de speaking y conteo de intentos de reconocimiento. | STT, comparación fonética en jamo y mejor transcripción.           | Lingua tiene ventaja en coreano.                    |
| Gramática         | Actividad, progreso y tema por regla.                     | Índice, regla por lección y modo profundo.                         | Falta progreso por regla.                           |
| Roleplay          | Escenarios, assessment, sugerencias y traducción.         | Chat y llamada con veredicto y contexto.                           | Falta catálogo y evaluación por turno.              |
| Plan              | Meta diaria y plan por días y minutos.                    | Meta diaria de 5, 10 o 15 minutos.                                 | Falta plan por días.                                |

## 9. Mejoras priorizadas para Lingua

Ninguna está implementada. Las P0 conviene resolverlas antes de reescribir las 320
lecciones porque cambian el contrato del contenido.

### P0: antes de la reescritura

**1. Extender el validador de contenido y ejecutarlo en CI.** Ya existe
`packages/db/src/validar-contenido.ts`, con el script `validar:contenido`; cubre
títulos y slugs duplicados, A0 sin espacios ni chat o llamada, estándar de 6 a 16
ejercicios con presentación y test, payload repetido, pares duplicados y campos de
conversación. Faltan las reglas nuevas: intención única, 8 a 16 ejercicios, A1 sin
oraciones largas, presupuesto de duración, reciclaje por unidad y test solo con
contenido previo. Archivos: `packages/db/src/validar-contenido.ts`,
`packages/config/src/fases.ts` si se agrega intención, seeds y
`.github/workflows/ci.yml`. Criterio: `pnpm --filter @lingua/db validar:contenido`
pasa y el CI lo ejecuta.

**2. Especializar la lección por intención.** Agregar a `lessons` una intención
(`vocabulario`, `gramatica`, `produccion`, `fluidez`, `prueba`) y hacer que cada
lección estándar cubra una sola. Hoy la lección estándar mezcla presentación,
reconocimiento, escritura, voz, conversación y test; por ejemplo, 14 ejercicios en
`packages/db/seeds/lecciones/a2/unidad-1-mi-rutina.json`. Archivos:
`packages/db/src/esquema/cursos.ts`, migración nueva,
`packages/db/src/validacion/contenido.ts`, seeds, `apps/web/lib/panel.ts`,
`apps/web/components/panel/nodo-leccion.tsx` y `packages/config/src/fases.ts`.
Criterio: cada lección tiene una intención visible en panel y reproductor, y la
tarjeta muestra tipo, duración y una acción de revisión.

**3. Alinear umbral y texto de aprobación.** Un único umbral para lecciones regulares,
reflejado en UI, API y pruebas. El servidor usa 60 y la prueba de nivel 80
(`apps/web/lib/progreso-integridad.ts:5-9`), pero el reproductor muestra 80 y dice
"Necesitas 80 para aprobar" (`reproductor-leccion.tsx:296` y `:326`). Se puede ver
"Lección terminada" con 70 puntos y leer que hacían falta 80. Archivos:
`apps/web/lib/progreso-integridad.ts`,
`apps/web/components/lecciones/reproductor-leccion.tsx`,
`apps/web/lib/progreso-esquemas.ts` y pruebas de progreso. Criterio: UI, API y
pruebas usan el mismo número y el texto de cierre lo explica.

### P1: impacto alto, costo acotado

**4. Prueba de control por unidad.** Una sesión al final de cada unidad que evalúe
solo sus lecciones, con umbral 80 y nodo propio. Busuu cierra cada capítulo con
prueba; Lingua solo evalúa al final del nivel. Archivos:
`packages/types/src/comun.ts`, `packages/config/src/fases.ts`,
`packages/db/src/esquema/cursos.ts`, seeds, `apps/web/lib/panel.ts`,
`apps/web/app/api/progreso/route.ts` y `apps/web/components/panel/nodo-leccion.tsx`.
Criterio: al completar las lecciones normales se desbloquea la prueba de unidad;
aprobarla marca la unidad completa; la prueba de nivel sigue siendo el cierre.

**5. Reencolado con diagnóstico dentro de la lección.** Al fallar en una lección
normal, reinsertar una variante más fácil unas posiciones después y mostrar el
diagnóstico, sin contar ese reencolado como intento del test final. Hoy solo existe en
repaso (`reproductor-leccion.tsx:555`); en la lección normal el fallo se resuelve con
"Reintentar" y no vuelve. Archivos: `reproductor-leccion.tsx`,
`apps/web/app/api/repaso/diagnostico/route.ts`, `apps/web/lib/repaso-diagnostico.ts`,
`apps/web/lib/ia/prompts.ts` y `apps/web/lib/progreso.ts`. Criterio: un fallo genera
un reencolado diagnosticado, máximo 2 o 3 veces, y el test no se infla.

**6. Feedback sonoro y nota breve homogénea.** Sonido corto para acierto, error y
cierre de actividad, más una nota breve bajo cada ejercicio. Busuu usa audio y notas
por ejercicio; Lingua corrige con IA, pero no tiene respuesta sonora y la explicación
varía por tipo. Archivos: un nuevo `apps/web/lib/sonidos-feedback.ts` con Web Audio
API (sin assets copiados), `reproductor-leccion.tsx` y los `ejercicio-*.tsx`.
Criterio: se puede desactivar, no suena en presentación, respeta
`prefers-reduced-motion` y no suena durante la grabación de voz.

**7. Revisión de competencias sin reiniciar.** Al abrir una lección completada,
ofrecer "Revisar competencias" con los ejercicios fallados y los más débiles, sin
borrar progreso ni puntaje. Hoy se abre de nuevo y ofrece "Repetir lección", que
reinicia todo (`reproductor-leccion.tsx:397`). Archivos: `reproductor-leccion.tsx`,
`apps/web/lib/repaso.ts`, `apps/web/lib/progreso.ts` y la bandeja `user_mistakes`.
Criterio: usa errores y tarjetas SM-2 de la lección, no altera XP ni puntaje histórico
y cierra con resumen.

**8. Porcentaje de curso y de capítulo en la cabecera.** Mostrar avance global del
curso y de la unidad actual, además del anillo por unidad. Busuu muestra 49 por ciento
del curso y 100, 54 o 0 por capítulo en la misma pantalla; Lingua muestra unidad y
nivel, pero no curso. Archivos: `apps/web/lib/panel.ts`,
`apps/web/components/panel/mapa-niveles.tsx` y
`apps/web/components/panel/seccion-nivel.tsx`. Criterio: la cabecera calcula
completadas sobre totales reales y no cuenta dos veces las pruebas.

### P2: impacto alto o medio, costo mayor

**9. Fuerza de vocabulario por palabra.** Tabla por persona y curso con fuerza
`WEAK`, `MEDIUM` y `STRONG`, alimentada por aciertos y fallos, con filtros y repaso
dedicado. Busuu clasifica el vocabulario por fuerza y filtra por débil, medio, fuerte
y guardado; Lingua tiene SM-2 por ejercicio, no por palabra. Archivos: tabla nueva en
`packages/db/src/esquema/`, `apps/web/lib/repaso.ts`,
`apps/web/app/repasos/page.tsx` y `apps/web/lib/progreso.ts`. Criterio: cada palabra
queda asociada a su ejercicio y lección; el repaso por fuerza no reprograma tarjetas
de otros ejercicios.

**10. Progreso por regla gramatical.** Mostrar prácticas, aciertos y porcentaje por
regla, con repaso por regla. Busuu tiene actividad, progreso y tema por regla; Lingua
tiene índice y regla por lección, pero no progreso por regla. Archivos:
`packages/db/src/esquema/gramatica.ts`, `apps/web/lib/panel.ts`,
`apps/web/app/gramatica/page.tsx`, `apps/web/components/panel/nodo-gramatica.tsx` y
`apps/web/lib/repaso.ts`. Criterio: cada regla muestra lecciones completadas,
ejercicios y acierto; el repaso usa solo ejercicios de esa regla.

**11. Catálogo de escenarios y evaluación de roleplay.** Separar chat y llamada en un
catálogo por unidad y nivel, con objetivo, rol, apertura, 3 a 5 turnos y evaluación al
cierre. Busuu expone escenarios, chats, evaluación, sugerencias y traducción por
mensaje; Lingua deriva el escenario de la lección y no tiene catálogo reutilizable.
Archivos: `apps/web/lib/chat-leccion.ts`, `apps/web/lib/llamada-leccion.ts`,
`apps/web/lib/ia/prompts.ts`, `apps/web/app/api/chat/route.ts`,
`apps/web/app/api/llamada/route.ts` y los seeds `*-chat.json` y `*-llamada.json`.
Criterio: cada escenario declara nivel, unidad, rol, objetivo y turnos; la evaluación
usa su rúbrica.

## 10. Blueprint de lección por nivel

Coherente con `docs/especificacion-contenido.md`. Regla base: una intención por lección
y un presupuesto de 3 a 6 minutos. Si no cabe, se parte en dos lecciones; no se
comprime la práctica.

| Nivel   | Ítems nuevos | Ejercicios | Duración   | Plantilla                                                                                                                                                                     |
| ------- | ------------ | ---------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A0      | 5 o 6        | 8 a 10     | 3 a 4 min  | Presentación de 3 o 4, escuchar-elegir, leer-elegir, emparejar, escribir una palabra, test de 4 o 5. Sin oraciones ni conversación.                                           |
| A1      | 5 a 7        | 10 a 12    | 4 a 5 min  | Presentación de 3, reconocimiento, emparejar, completar hueco, escribir un chunk de 2 a 4 palabras, pronunciar o dictado corto, test de 5 o 6.                                |
| A2      | 6 o 7        | 12 a 14    | 5 a 6 min  | Presentación de 3 o 4, reconocimiento, producción con oración, construir oración, voz, lectura corta desde la segunda mitad, test de 6 a 8.                                   |
| B1 y B2 | 7            | 12 a 16    | 6 a 8 min  | Presentación, reconocimiento, gramática en contexto, producción, detectar error, lectura de 60 a 120 palabras, voz, test con lectura y producción.                            |
| C1 y C2 | 7 u 8        | 14 a 16    | 8 a 10 min | Presentación, gramática con excepciones y registro, producción extensa, corrección de errores, lectura de 120 a 220 palabras, voz, test con lectura, producción y corrección. |

Reglas de composición:

- La presentación abre y no se evalúa. Lingua no la envía al servidor, así que el
  validador debe excluirla del conjunto exigido.
- La práctica nueva ocupa al menos la mitad de los ejercicios evaluables.
- El test final solo usa contenido de la lección o de lecciones anteriores.
- Una lección de gramática enlaza una regla nueva; una de fluidez no enlaza regla y
  recicla las anteriores.
- Una lección de producción incluye al menos una respuesta libre con IA y una de voz.
- Una lección de lectura tiene 3 a 5 preguntas cuya respuesta esté en el texto.
- Chat y llamada no llevan presentación ni test mixto; cierran con su veredicto.

## 11. Reglas de contenido y validación

Amplían `docs/especificacion-contenido.md`. Varias ya viven en
`packages/db/src/validar-contenido.ts`; el resto debe incorporarse allí.

1. Un título y un slug no se repiten en todo el curso.
2. Un ejercicio no repite enunciado en la lección ni en la siguiente.
3. Cada palabra nueva se recicla al menos 3 veces en la unidad.
4. El test final solo usa contenido de la lección o anterior.
5. Una intención principal y una regla nueva por lección, salvo fluidez y repaso.
6. Las presentaciones son 3 o 4 y no van todas seguidas sin comprobación.
7. La opción múltiple tiene 2 a 4 alternativas y una sola correcta.
8. El emparejar tiene al menos 3 pares y no repite el mismo par.
9. La lectura pregunta sobre información presente en el texto.
10. Chat y llamada declaran tema, situación, apertura y 3 a 7 intercambios según nivel.
11. A0 no contiene oraciones con espacios ni conversación o llamada.
12. A1 no usa oraciones largas; los chunks tienen 2 a 4 palabras.
13. Una lección estándar tiene 8 a 16 ejercicios y 3 a 6 minutos estimados.
14. Una unidad termina con prueba de control; un nivel, con prueba de nivel.
15. El umbral de aprobación es único por tipo y coincide entre UI, API y pruebas.
16. Todo ejercicio evaluable tiene explicación del error y pista para el primer intento.
17. Los textos de A2 a C2 declaran nivel, tema y número de palabras.
18. La prueba de nivel cubre todas las unidades y va siempre al final.

## 12. Riesgos y límites legales

- **Solo comportamiento observable.** Se describe estructura y decisiones de producto; no se reproducen textos, audios, imágenes ni ejercicios.
- **Sin reutilización de endpoints.** Las rutas citadas son evidencia de arquitectura; Lingua no debe llamar a la API de Busuu ni imitar su esquema de datos.
- **Análisis acotado.** La captura fue una comparación interna y puntual; no debe convertirse en scraping automatizado ni extracción masiva.
- **Términos de servicio.** Un análisis estático y una observación manual no equivalen a autorización para reutilizar el producto; antes de publicar fuera del repo, conviene revisar los términos de Busuu y la política interna.
- **Marcas.** "Busuu" se usa de forma descriptiva y comparativa; no se sugiere afiliación ni se usa como marca de Lingua.
- **Datos personales.** No se incluyen correos, nombres, tokens, cookies ni capturas de cuenta; las capturas locales deben borrarse al cerrar la investigación.
- **Contenido propio.** La reescritura de las 320 lecciones debe ser autoría de Lingua, con revisión pedagógica y validación automática; Busuu sirve para decidir estructura y experiencia, no para redactar lecciones.

## 13. Descartado por decisión del usuario (20/10/2026)

Estos puntos quedan fuera de alcance para Lingua. No se implementan ni se vuelven a proponer sin una decisión explícita nueva:

- Videollamada.
- Vidas, gemas, ligas, tienda, leaderboards, rachas de competencia y avatares.
- Certificados.
- Corrección social entre personas.

La app es personal, para el usuario y su novia. El foco es aprender coreano con lecciones claras y práctica útil, no replicar la economía de juego ni las funciones sociales de Busuu.
