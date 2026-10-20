# Benchmark: metodología de enseñanza de Duolingo vs Lingua

## Objetivo y alcance

Comparar la metodología de enseñanza de Duolingo (cómo arma una sesión, cómo corrige
errores, cómo evalúa voz, chat y videollamadas con IA) con la metodología que
implementa hoy Lingua, para detectar gaps y proponer mejoras priorizadas.

Alcance y exclusiones:

- Solo metodología de enseñanza y corrección. Se excluye de forma explícita todo lo
  que es economía de juego: vidas o corazones, gemas, ligas, tienda, rachas de
  competencia, tablas de clasificación y avatares.
- No se copia ni se adapta contenido de Duolingo (textos, audios, imágenes ni
  estructuras de lecciones propietarias). Solo se describe el comportamiento
  observable de su producto para contrastarlo con el nuestro.
- El análisis de Duolingo se limita al bundle web público de duolingo.com,
  inspeccionado de forma estática. No se ejecuta sesión real, no se crea cuenta y no
  se interactúa con el producto.
- El lado Lingua sale de lectura estática del repositorio en
  `/home/b0nfire/dev/lingua` (sin build, sin tests, sin navegador).
- Este documento es un insumo de investigación. Las mejoras de la sección 7 son
  candidatas mientras no exista el lado Duolingo que las respalde.

> Actualización 20/10/2026: el contenido de Lingua se reescribió a 320 lecciones y
> 2.429 ejercicios. Varias mejoras de la sección 7 ya están implementadas. El estado
> real y lo que sigue faltando está en la sección 8.

## Cómo se obtuvo cada dato

Fuente de Duolingo: MCP de REA (`rea-agents`, versión fijada 6.5.0, declarada en
`opencode.json`; ver `docs/mcp-rea.md`) sobre el bundle web público de
duolingo.com. Cada hallazgo debe quedar con su evidencia: ruta o chunk de script,
offset o hash del artifacto, tool de REA usada y la cita textual que sostiene la
afirmación. REA analiza JavaScript sin ejecutarlo y marca el contenido del objetivo
como dato no confiable, nunca como instrucción.

Estado de la captura al escribir este documento: la captura ya está hecha
(2026-10-15). `/tmp/rea-duolingo/js` tiene 19 chunks (unos 2,5 MB) servidos desde
`d35aaqx5ub95lt.cloudfront.net` más la portada, con el chunk grande
`app-4d4b32e8.js` (1,1 MB) como concentrador de sesión, práctica, errores, voz y
TTS, y `9819-d18600ab.js` (298 KB) como catálogo de textos de interfaz. Los
hallazgos se citan con la forma `archivo:linea@offset`, reproducible con
`grep -abo`, y se complementan con investigación de fuentes públicas citada por
dominio. Las secciones 1 a 5 se completaron con esa evidencia sin reescribir la
columna Lingua.

Fuente de Lingua: lectura directa del repo. Archivos y datos usados como referencia:

- `AGENTS.md` (1047 líneas, leído completo): rutas actuales, tipos de ejercicio,
  sistema de IA, metodología pedagógica, SRS, reglas del agente.
- `design.md` (306 líneas, leído completo): sistema de diseño, sin incidencia en
  este benchmark salvo la regla de idioma y estilo.
- `packages/config/src/fases.ts`: `FASE_POR_TIPO` (línea 25) y `FASES_LECCION`.
- `apps/web/components/lecciones/reproductor-leccion.tsx` (1097 líneas): cola de
  ejercicios, cursor, intentos, reencolado y modo repaso.
- `apps/web/lib/chat-leccion.ts` y `apps/web/app/api/chat/route.ts`: modo chat.
- `apps/web/lib/llamada-leccion.ts` y `apps/web/app/api/llamada/route.ts`: modo
  llamada.
- `apps/web/lib/voz/comparacion.ts`: comparación de pronunciación.
- `apps/web/hooks/use-transcripcion.ts` y `apps/web/app/api/stt/route.ts`: captura y
  transcripción de voz.
- `apps/web/lib/ia/cascada.ts`, `apps/web/lib/ia/prompts.ts`,
  `apps/web/lib/ia/generar.ts`: cascada de proveedores y prompts.
- `apps/web/lib/repaso.ts`, `apps/web/lib/progreso.ts`: SM-2 y registro de progreso.
- `packages/types/src/comun.ts` y `packages/types/src/ejercicios.ts`: catálogo de
  tipos y payloads.
- `packages/db/seeds/{cursos,lecciones,gramatica}`: contenido real sembrado.
  Medido sobre 228 archivos de lección: 320 lecciones, 2.429 ejercicios en total,
  promedio de 7,6 ejercicios por lección, y 173 reglas gramaticales.

---

## 1. Cómo arma Duolingo una sesión

**Duolingo (evidencia).**

- La sesión no es una lista fija por lección: el cliente la pide al backend con
  `POST /sessions` mandando la lista de tipos de reto serializados
  (`challengeTypes.map(...).concat(...)`), las sesiones de alfabeto van por otro
  cliente y hay un segundo camino de generación por bandera
  (`useDelphiSessionGeneration`) y otro de tandas (`/v1/next_n_challenges`, con
  `client_format: "web"` y timeout configurable) (REA: app-4d4b32e8.js:1@464500 a
  @464720, rama alfabeto @464530, @464834; @439815).
- La sesión se compone por algoritmo, no por autoría: el "Session Generator" la
  arma desde un pool amplio de ejercicios candidatos usando el modelo de estudiante
  Birdbrain, que predice la probabilidad de acierto de la persona y la dificultad
  del ejercicio, y se actualiza con cada respuesta; la lección termina por dominio
  de las palabras objetivo, no por conteo fijo (fuente pública: blog.duolingo.com,
  spectrum.ieee.org, research.duolingo.com).
- Catálogo amplio de tipos: unas 55 entradas en el enum de tipos de reto, incluidos
  los de voz (`speak`, `listenSpeak`, `selectPronunciation`,
  `selectTranscription`, `syllableTap`), y 11 tipos de sesión (`LESSON`,
  `GLOBAL_PRACTICE`, `MISTAKES_REVIEW`, `LEGENDARY`, `LEVEL_REVIEW`,
  `SpacedRepetition`, `LexemePractice`, `LexemeSkillLevelPractice`,
  `AlphabetLesson`, `AlphabetPractice`, `DuoRadio`) (REA: app-4d4b32e8.js:1@1050354
  a @1053300; @1053319).
- Longitud configurada por tipo de sesión: la práctica global se configura con
  `maxLength: 16`, `minLength: 10`; las fuentes no oficiales hablan de 2 a 18
  ejercicios por lección, habitualmente 15 (REA: app-4d4b32e8.js:1@676257; fuente
  pública: duolingodata.com).
- El estado agregado de la sesión vive en el cliente: contadores de retos
  respondidos, acertados, salteados y totales, racha máxima dentro de la lección y
  mapa de errores reciclados (REA: app-4d4b32e8.js:1@167627 a @168156; @186001).
- Mezcla de nuevo y repaso: el rediseño de 2022 integró la práctica al camino y
  ordenó las lecciones para mezclar conceptos en vez de concentrarse en un tema, y
  las "Review Exercises" insertan un ejercicio extra tomado de una parte anterior
  del curso, en posición aleatoria que nunca está entre las dos primeras ni las dos
  últimas (fuente pública: blog.duolingo.com/new-duolingo-home-screen-design/,
  files.eric.ed.gov ED615620).
- Hints: la pista es un elemento de la sesión. El trazado ve recursos de
  explicación dentro de la lección (`inLessonTipResources`, acción
  `EXPLANATION_SHOWN`, estado `explanationsSeen`) y consignas con variable de pista
  ("Which one of these is {{string:hint}}?") (REA: app-4d4b32e8.js:1@180600 a
  @180620; @283020 a @283070; 9819-d18600ab.js:1). Las fuentes públicas agregan que
  tras un fallo la persona recibe una pista y que las Grammar Lessons traen una
  bombilla consultable durante la lección (fuente pública:
  duolingo-papers.s3.amazonaws.com, blog.duolingo.com).
- Penalización por fallo: tres regímenes de corazones (`unlimitedHearts` por
  defecto, `userHearts` con máximo 5 y recarga temporizada, `sessionHearts` con
  descuento por fallo y fin de sesión al llegar a cero) (REA:
  app-4d4b32e8.js:1@167701; @169971; @186700 a @186715; @239284 a @239310;
  @260019). Se menciona solo porque condiciona la sesión; la economía de juego
  queda fuera de este benchmark.
- contradicción: el whitepaper público describe fin de lección por dominio y
  dificultad adaptativa en tiempo real, mientras el bundle muestra sesiones con
  longitud mínima y máxima configuradas por tipo y sin ningún predictor de acierto
  en el cliente. El modelo de estudiante vive en el servidor y no se puede
  verificar con el bundle anónimo.

**Lingua hoy.** La unidad de sesión es la lección, más dos sesiones especiales
(repaso y reto).

- Estructura fija por fases, derivada del tipo de ejercicio con `FASE_POR_TIPO`
  (`packages/config/src/fases.ts:25`). Las fases definidas en código son ocho:
  `presentacion`, `gramatica`, `reconocimiento`, `lectura`, `escritura`,
  `pronunciacion`, `practica` y `test`. La convención de contenido de `AGENTS.md`
  exige seis fases por lección, con el test final de 5 a 8 preguntas y aprobación
  desde 80.
- Longitud medida del contenido real: 7,6 ejercicios por lección en promedio
  (2.429 ejercicios en 320 lecciones). El rango va de 1 ejercicio en lecciones de
  chat, llamada y prueba de nivel, hasta 16 en lecciones densas de A0.
- Cinco tipos de lección en `TIPOS_LECCION`: `estandar` (170), `chat` (71),
  `llamada` (71), `prueba-nivel` (7) y `gramatica` (1).
- Los 16 tipos de ejercicio disponibles (`packages/types/src/comun.ts`) cubren
  reconocimiento (escuchar y elegir, leer y elegir, emparejar), escritura guiada
  (escribir coreano, completar hueco, ordenar palabras, construir oración, detectar
  error), lectura, pronunciación (pronunciar, dictado), práctica libre
  (conversación, llamada), gramática y test mixto.
- Proporción nuevo contra repaso: no hay mezcla dentro de la sesión. Una lección
  presenta contenido nuevo y lo comprueba con su test; el repaso espaciado vive en
  una sesión aparte (`/repasos`) alimentada por tarjetas SM-2 vencidas. La
  reexposición de vocabulario es una regla de autoría del contenido (toda palabra
  nueva aparece al menos 3 veces en la misma unidad), no una regla del motor.
- Hints: no son un elemento de primera clase. Existen pistas opcionales en algunos
  payloads (`pista` en ejercicios de texto con IA), la pista de traducción del
  dictado, el `nextHint` que devuelve la corrección por IA y la pista del
  diagnóstico de repaso. No hay un botón de pista homogéneo por tipo de ejercicio.
- Progresión: mapa de niveles A0 a C2 con desbloqueo secuencial; la prueba de nivel
  se desbloquea al completar todas las lecciones normales del nivel.

## 2. Cómo corrige errores y reencola

**Duolingo (evidencia).**

- El fallo reencola el mismo reto una posición después: el reproductor inserta una
  copia con `c.splice(r+1,0,l)` y guarda el vínculo con el índice original en
  `recycledMistakeIndexToOriginalMistakeIndex`, que arranca vacío en cada sesión
  (REA: app-4d4b32e8.js:1@190470 a @190600; @168156).
- El reencolado es selectivo: solo aplica a los tipos de sesión `[GlobalPractice,
Lesson, LevelReview, LexemePractice, LexemeSkillLevelPractice,
SpacedRepetition]` (REA: app-4d4b32e8.js:1@164814 a @164940, uso en @188850).
- El reto reencolado es una variante más fácil, no una copia idéntica: lleva el
  indicador `PAST_MISTAKE` y se construye con comparación leniente de umbral 0.6
  por tipo de reto (REA: app-4d4b32e8.js:1@190520; @190100 a @190200; valor del
  enum en @1051875).
- Segunda vía: en sesiones Legendary con corazones ilimitados, el fallo se sustituye
  in situ por una variante prefetch (`mistakesReplacementChallenges` con su propio
  índice) (REA: app-4d4b32e8.js:1@188500 a @188870).
- El error es una entidad con estado, no un log: hay un microservicio en
  `/v2/mistakes` con conteo por curso, bandeja con `requestType: "INBOX"` y
  resolución por `PATCH` con `patchType` `ADD`, `RESOLVE_INBOX` o
  `RESOLVE_LEARNING` (REA: app-4d4b32e8.js:1@451693; @451849; @451992; @452571;
  base de URL derivada en @432880).
- La práctica de errores es un tipo de sesión y una ruta propios: `MISTAKES_REVIEW`
  y `/practice-hub/mistakes` (REA: app-4d4b32e8.js:1@1053319; @385969; @955320).
- Historial local de errores por nivel: al terminar una lección los retos
  incorrectos se guardan en `mistakeHistory` con `levelId`, y al arrancar una
  práctica global se descuenta del historial lo que el servidor sí mandó (REA:
  app-4d4b32e8.js:1@248100 a @248280).
- Cierre con mensaje por conteo de errores: textos específicos según cuántos errores
  hubo ("You made no mistakes in this lesson", "You've reviewed all your mistakes!")
  (REA: 9819-d18600ab.js:1@157993; @150519; @66400).
- Marcadores de error durante la lección: "Previous mistake" y "Common mistake!"
  como etiquetas del reto, más el tip en lección (REA: 9819-d18600ab.js:1@39205;
  @40966; app-4d4b32e8.js:1@180600 a @180620). Las fuentes públicas describen las
  Smart Tips, que se disparan por error gramatical reconocido y no en cada error, y
  la bandera de reporte de contenido junto a la solución (fuente pública:
  blog.duolingo.com, duolingo-papers.s3.amazonaws.com).
- contradicción: el whitepaper público dice que el ejercicio del mismo concepto se
  reencola al final de la lección, mientras el bundle lo inserta una posición después
  del fallo. El papel de 2016 quedó desactualizado en ese punto y el bundle refleja
  el comportamiento más reciente.

**Lingua hoy.**

- Dos familias de corrección. Corrección local, determinista, para
  `presentacion`, `escuchar-elegir`, `leer-elegir`, `ordenar-palabras`,
  `emparejar`, `lectura` y `gramatica` (`apps/web/lib/correctores.ts`). Corrección
  por IA para `escribir-coreano`, `completar-hueco`, `construir-oracion`,
  `detectar-error`, `test-mixto` y `conversacion`, vía `/api/correct` con la cascada
  de proveedores.
- Integridad del puntaje: el servidor recalcula el puntaje de los ejercicios
  locales y de voz, valida el conjunto exacto de ejercicios, el umbral (60 en
  lecciones regulares y 80 en prueba de nivel) y el candado intra-nivel
  (`/api/progreso`). Los ejercicios de IA conservan el puntaje del cliente porque no
  son recomputables.
- Reintento y reencolado dentro de la lección: si un ejercicio falla, el reproductor
  pide el diagnóstico concreto a la IA, reencola el ejercicio al final de la cola y lo
  repite hasta 3 veces (`MAX_INTENTOS_REPASO = 3`), también en lecciones normales. El
  botón "Reintentar" sigue disponible para reiniciar el ejercicio actual.
- Voz: al repetir la grabación se conserva la mejor transcripción de todos los
  intentos (`elegirMejorTranscripcion`).
- Apelación: botón "No estoy de acuerdo" (`/api/refutar`) que reevalúa la corrección
  con IA y puede subir el puntaje o reconocer que la corrección previa se equivocó.
- Reprogramación: `calidadDesdePuntaje` convierte el puntaje en calidad SM-2 de 0 a
  5; con calidad menor a 3 la tarjeta vuelve en 1 día y sube `failureCount`
  (`apps/web/lib/repaso.ts`).

## 3. Cómo evalúa la voz

**Duolingo (evidencia).**

- Ofrecer hablar se decide en cliente con una allowlist cerrada de 13 idiomas
  europeos que no incluye coreano (`["de","en","es","fr","it","pt","nl-NL","da","sv",
"tr","no-BO","uk","ru"]`), más el permiso de micrófono, que se expone como estado
  del reproductor (`microphonePermission`) (REA: app-4d4b32e8.js:1@39850 a @40080;
  @39921 a @39989; @40178).
- El reconocimiento depende del motor del navegador: exige
  `window.webkitSpeechRecognition` con Chrome o Edge (REA:
  app-4d4b32e8.js:1@999630; features-91ec4487.js:1@583 y @710).
- No hay subida de audio ni cliente de STT en el bundle: `MediaRecorder` aparece 0
  veces y el único `getUserMedia` es un medidor de volumen con `AnalyserNode`
  (REA: app-4d4b32e8.js:1, conteo 0; 7459-fb2812f0.js:1@14666).
- Consecuencia: la comparación de pronunciación no es visible en el bundle. No se
  puede afirmar si el score sale del navegador o de un servicio remoto, ni cuál es
  el umbral de aprobación.
- Reproducción: TTS con Howl y `AudioContext` opcional
  (`window.duo.useWebAudio`), con medición de rendimiento por reproducción
  (`tts_play`, presupuesto de 50 ms) y eventos `tts_play_finished` y
  `tts_download_failure` (REA: app-4d4b32e8.js:1@483772; @484809; @486105 a
  @486130; @888380; @484021 a @484070).
- Los retos de voz son tipos con identidad propia y feedback por tipo: `speak`,
  `listen_speak`, `select_pronunciation`, `select_transcription`, con selección de
  texto y estado dedicados (REA: app-4d4b32e8.js:1@497000 a @497900; @501202;
  @545748; @960265).
- Lo que sí documentan las fuentes públicas: todas las sesiones de speaking usan
  reconocimiento de voz para dar retroalimentación; la app analiza "los sonidos y
  patrones del habla" con IA; en cursos con otro sistema de escritura hay
  actividades de sonidos y una pestaña de pronunciación; el umbral de aprobación y
  la fórmula de similitud no se publican (fuente pública:
  duolingo-papers.s3.amazonaws.com, blog.duolingo.com/ai-improves-education/,
  blog.duolingo.com/duolingo-english-sounds-tab/).
- contradicción: las fuentes públicas hablan de retroalimentación de pronunciación
  en tiempo real con IA y de dictado que se puede editar antes de enviar, pero el
  bundle anónimo no tiene ni cliente de STT ni endpoint de assessment. La
  retroalimentación inmediata observable sería la del motor de voz del navegador,
  no un score propio de Duolingo.

**Lingua hoy.**

- Comparación fonética propia, no literal: `compararPronunciacion`
  (`apps/web/lib/voz/comparacion.ts:228`) descompone el hangul en jamo, agrupa
  sonidos que se confunden (aspiradas y tensas, vocales fusionadas, neutralización
  del batchim) y calcula un puntaje de similitud. Umbral de aprobación: 70
  (`UMBRAL_APROBACION`, línea 170).
- Cobertura en el contenido: 119 ejercicios de `pronunciar` y 99 de `dictado`, de un
  total de 2.429 ejercicios sembrados.
- Transcripción: `/api/stt` con Cohere Transcribe, límite de 20 solicitudes por
  minuto, 25 MB máximo y extensiones permitidas (wav, ogg, webm, mp3, mpga, flac).
  Respaldo en el cliente con Web Speech API.
- Captura: `useTranscripcion` con auto-detención por silencio (2,5 s tras detectar
  habla) y tope de 15 s, con limpieza de `MediaRecorder` y del reconocimiento al
  desmontar.
- Feedback al usuario: puntaje global, corrección y explicación en español neutro,
  más pista. No hay desglose por sonido ni por sílaba en la interfaz, aunque el
  módulo de comparación ya produce el detalle fonético que haría falta.
- Reproducción: solo voz del navegador (`speechSynthesis`). La ruta `/api/tts` con
  Gemini sigue en el código pero el cliente no la consume desde el 01/10/2026
  porque Gemini se equivocaba en la pronunciación del coreano.

## 4. Video Call (turnos, temas, roles, cierre y veredicto)

**Duolingo (evidencia).**

- En el bundle web anónimo no hay ningún rastro técnico de video o llamada en tiempo
  real: cero coincidencias de `videoCall`, `video-call`, `video_call`, `livecall`,
  `twilio`, `agora`, `openAIRealtime` y `socket.io`, y la semilla `videoCall` sobre
  el grafo de aplicación devuelve `coverage.status: "no-match"` (REA: grep sobre
  /tmp/rea-duolingo/js; trazado con semilla "videoCall" sobre el grafo).
- "Video Call" existe solo como texto de interfaz, en dos ids de traducción dentro
  del bloque de beneficios de Duolingo Max (REA: 9819-d18600ab.js:1@235403).
- El análogo técnico más cercano del bundle es un tutor por voz con pasos contra un
  microservicio propio (ver sección 5), no una videollamada.
- Los personajes existen como catálogo de contenido: `LILY`, `ZARI`, `LIN`, `LUCY`,
  `BEA`, `EDDY`, `FALSTAFF`, `JUNIOR`, `OSCAR`, `VIKRAM`, con portadas de episodio
  de Duo Radio; no como motor conversacional (REA: app-4d4b32e8.js:2@498521;
  @690003; @690708).
- Lo que documentan las fuentes públicas sobre Video Call con Lily: es función de
  Duolingo Max, disponible solo en iOS y Android, no en web; Lily inicia la
  conversación usualmente sobre un tema que la persona acaba de estudiar; la
  persona responde por voz y Lily continúa en tiempo real adaptándose; dura cerca de
  1 minuto para quienes empiezan y hasta 3 minutos al avanzar; se puede pedir que
  repita o decir "What? I don't understand", con "Tap to speak" y Push-To-Talk para
  que Lily no interrumpa; la persona cuelga con el botón rojo y después hay
  transcripción para revisar y feedback con acciones concretas; Lily no corrige
  durante la llamada por decisión pedagógica; el sistema usa resúmenes de las
  últimas 50 llamadas para retomar temas de la vida de la persona; hay variante
  guiada para principiantes con Falstaff (fuente pública:
  blog.duolingo.com/video-call/, investors.duolingo.com, heise.de, cnet.com,
  blog.duolingo.com/beginner-video-call-with-falstaff).
- contradicción: no hay contradicción de fondo, sino una diferencia de alcance que
  conviene dejar explicitada. El producto público describe una videollamada
  completa y el bundle web no tiene rastro técnico, porque la función no existe en
  web. Las dos cosas son compatibles y explican por qué este benchmark de bundle no
  puede cubrir la dimensión.

**Lingua hoy.** No hay videollamada. El equivalente más cercano es la llamada de voz
con IA.

- Dos superficies: lecciones dedicadas de tipo `llamada` (71 en el contenido, una
  por unidad, después de la lección de chat) y la pantalla libre `/llamada`.
- Turnos: entre 5 y 10 intercambios de la persona (`MIN_INTERCAMBIOS_LLAMADA` y
  `MAX_INTERCAMBIOS_LLAMADA` en `apps/web/lib/llamada-leccion.ts`). Al llegar a 10
  la llamada se cierra sola con el veredicto.
- Tema y situación: derivados del ejercicio de llamada de la lección (`tema` y
  `situacion` del payload), con apertura como frase conocida y hasta 8 frases de
  contexto. En la pantalla libre se usa el progreso real: nivel, unidad y lección en
  curso más lo ya pasado, nunca contenido futuro.
- Rol de la IA: amigo nativo coreano hablando por teléfono, responde en coreano
  simple con romanización y traducción al español (`promptLlamadaLeccion`).
- Cierre y veredicto: `accion: 'evaluar'` en `/api/llamada`, la IA devuelve puntaje
  de 0 a 100, feedback breve y resumen. Se aprueba desde 70
  (`UMBRAL_APROBACION_LLAMADA`). El cierre aprobado registra la lección con
  `modo: "llamada"` en `/api/progreso`, sin tarjetas de repaso.
- Inconsistencia detectada: el prompt de evaluación dice "entre 4 y 5 intercambios"
  (`promptLlamadaEvaluacion`, `apps/web/lib/ia/prompts.ts:358`) mientras las
  constantes compartidas dicen 5 a 10. El servidor y el cliente coinciden en 70 y en
  las constantes; el texto del prompt quedó desactualizado.

## 5. Chat con IA (estructura, prompts, veredicto)

**Duolingo (evidencia).**

- No hay chat conversacional de texto con IA en el bundle: cero coincidencias de
  `systemPrompt`, `role:"assistant"`, `role:"user"` y `messages:[` en los 19 chunks.
  La mensajería que sí existe es una cola de nudges con `/2017-06-30/messaging` y
  `ack-message`, no una conversación (REA: grep sobre /tmp/rea-duolingo/js;
  app-4d4b32e8.js:2@464345).
- El único flujo tipo tutor por pasos visible es de matemáticas y es por voz:
  `POST /api/v1/sessions/math-tutor` para crear y
  `POST /api/v1/sessions/math-tutor/{id}/next-step` para avanzar, con payload
  `{attemptCount, currentMilestoneId, currentStepId, previousTranscript,
tutorChallengeId, userTranscript}`. El contexto entre turnos se conserva con
  `previousTranscript`, no con un historial de mensajes, y no hay campo de texto
  libre del usuario (REA: app-4d4b32e8.js:2@450641 a @451030).
- "Explain My Answer" y "Roleplay" son nombres de feature de Max: el bundle solo
  tiene los textos de interfaz y un registro local de "ya la vi"
  (`explanationsSeen`, acción `EXPLANATION_SHOWN`). El host
  `explanations.duolingo.com` que sí aparece solo sirve reacciones de tarjetas,
  detrás de la bandera `feed_microservice_web_client` (REA:
  9819-d18600ab.js:1@171137; app-4d4b32e8.js:2@281896; @283066; @440184).
- El veredicto del reto es local: los desafíos con tokens se corrigen en cliente
  comparando contra el diccionario (`o.text===s?"correct":"incorrect"`) y el fallo
  incrementa `mistakeCount`; el porcentaje de acierto de Duo Radio también se
  calcula en cliente (REA: app-4d4b32e8.js:2@204261; @204496; @180748).
- No existe endpoint de evaluación por IA: el literal `evaluations` no aparece en
  ningún chunk. Los endpoints de escritura visibles son los de sesión y de score
  (`/sessions`, `/api/userReply`, `/score-info/scores/sync`) (REA: grep sobre
  /tmp/rea-duolingo/js; app-4d4b32e8.js:2@464597; @455722; @473637 y @473757).
- Lo que documentan las fuentes públicas: "Explain My Answer" se lanzó con Max
  usando GPT-4 y ofrece explicaciones contextuales del porqué de una respuesta
  correcta o incorrecta en formato chat con Duo, con interacción limitada a
  respuestas predefinidas; desde enero de 2026 es gratuito para todos en varios
  cursos, incluido coreano; la explicación se personaliza según el error cometido y
  la lengua materna de la persona; Duolingo mide la calidad de la explicación por
  cuántas vueltas necesita la persona antes de volver a la lección; "Roleplay" es
  conversación por chat con personajes en escenarios, con feedback de IA al final y
  escenarios iniciales escritos por humanos (fuente pública:
  investors.duolingo.com, blog.duolingo.com/explain-my-answer-now-free/,
  standard.co.uk, blog.duolingo.com/duolingo-max/).
- contradicción: la fuente pública dice que "Explain My Answer" es gratuito desde
  enero de 2026 e incluye coreano, mientras el bundle lo asocia a los textos de plan
  Max. Puede explicarse por carga diferida del contenido de Max o por una versión de
  bundle previa, y no se resuelve con la captura anónima.

**Lingua hoy.**

- Estructura: API de tres acciones, `iniciar`, `responder` y `evaluar`
  (`/api/chat`), con sesión, Zod y rate limit de 40 solicitudes por minuto.
- Contexto construido desde la lección real: título, unidad, nivel CEFR, nombre y
  fórmula de la regla gramatical enlazada y hasta 8 frases de sus ejercicios
  (`construirContextoChat` en `apps/web/lib/chat-leccion.ts`). En las lecciones de
  chat la frase de apertura sale del ejercicio de conversación.
- Turnos: entre 6 y 7 intercambios de la persona
  (`MIN_INTERCAMBIOS_CHAT`, `MAX_INTERCAMBIOS_CHAT`), inspirado en Busuu y
  compartidos con el servidor para no divergir.
- Rol y prompt: amigo nativo coreano conversando, responde en coreano simple y
  natural con romanización y traducción al español entre paréntesis, y corrige
  errores de forma natural (`promptChat`).
- Veredicto: `promptChatEvaluacion` pide puntaje de 0 a 100, feedback breve y
  resumen; se aprueba desde 70 (`UMBRAL_APROBACION_CHAT`). El cierre aprobado
  registra la lección con `modo: "chat"` en `/api/progreso`.
- Cobertura: 71 lecciones de chat en el contenido, una por unidad, más el ejercicio
  `conversacion` dentro de lecciones estándar.
- Forma: chat escrito. La conversación por voz es la llamada (sección 4); los dos
  modos comparten el esquema de mensajes (coreano, romanización, traducción).

---

## Endpoints y arquitectura observada

Endpoints reales encontrados en el bundle. No son candidatos inferidos: cada uno
tiene un call site concreto en un chunk.

| Endpoint                                     | Método       | Qué implica                                                                                                                                                                                                                    |
| -------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/sessions`                                  | POST         | Crea la sesión mandando la lista de tipos de reto serializados. La composición de la sesión se decide en el servidor, no en el cliente (REA: app-4d4b32e8.js:1@464500 a @464720)                                               |
| `/v1/next_n_challenges`                      | POST         | Pide tandas de retos con `client_format: "web"` y timeout. Es la vía clásica de lección, previa a la sesión única (REA: app-4d4b32e8.js:1@439815)                                                                              |
| `/v1/history`                                | POST         | Historial de práctica. La portada responde 403 sin sesión, así que la forma del payload no se observó (REA: captura-bundle-resumen.md, lista de endpoints)                                                                     |
| `/api/userReply`                             | POST         | Envío de la respuesta de la persona, desacoplado de la corrección y del score (REA: app-4d4b32e8.js:2@455722)                                                                                                                  |
| `/score-info/scores/sync`                    | POST y PATCH | Sincronización de puntajes como recurso propio, con PATCH para ajustes. El score no viaja dentro de la respuesta del reto (REA: app-4d4b32e8.js:2@473637 y @473757)                                                            |
| `/api/v1/sessions/math-tutor/{id}/next-step` | POST         | Tutor por voz con estado por pasos (`currentStepId`, `currentMilestoneId`, `attemptCount`, `previousTranscript`). Es el único flujo conversacional por voz del bundle (REA: app-4d4b32e8.js:2@450641 y @451003)                |
| `/v2/mistakes`                               | GET y PATCH  | Microservicio de errores con estados: conteo por curso, bandeja con `requestType: "INBOX"` y resolución con `patchType` `ADD`, `RESOLVE_INBOX` o `RESOLVE_LEARNING` (REA: app-4d4b32e8.js:1@451693, @451849, @451992, @452571) |
| `/api/2/shakira/report_issue`                | POST         | Reporte de contenido con error, coherente con la bandera de reporte que las fuentes públicas describen junto a la solución (REA: captura-bundle-resumen.md, lista de endpoints)                                                |

Implicaciones de arquitectura que salen de esos endpoints y del código que los usa:

- **Offline-first con IndexedDB.** La base `duolingo` guarda `prefetchedSessions`,
  `submittableSessions` (con `keyPath: "id"`) y `submittableRequests`
  (con `autoIncrement`), con migraciones versionadas de 0 a 8 y limpieza al cerrar
  sesión. Las sesiones se descargan antes y se envían después desde una cola
  (REA: app-4d4b32e8.js:1@773729).
- **Veredicto local del cliente.** El estado agregado de la lección vive en el
  reductor del cliente (`numChallengesCorrect`, `numChallengesAnswered`,
  `currentIncorrectStreak`, `maxInLessonStreak`), la corrección de tokens compara
  contra el diccionario en cliente y el porcentaje de Duo Radio se calcula en
  cliente (REA: app-4d4b32e8.js:1@167627 a @168156; app-4d4b32e8.js:2@204261;
  @180748).
- **Responder, sesión y score son tres llamadas distintas.** `POST /api/userReply`,
  `POST /sessions` y `POST|PATCH /score-info/scores/sync` permiten reintentar cada
  etapa sin rehacer la sesión completa.
- **Errores como servicio con estados.** El error no es un log: tiene bandeja,
  conteo, altas y resoluciones, y alimenta un tipo de sesión propio
  (`MISTAKES_REVIEW`) con ruta propia (`/practice-hub/mistakes`).
- **Sin IA visible en el bundle anónimo.** No hay endpoint de evaluación ni de
  explicación por IA. Las funciones de IA de Duolingo (Explain My Answer, Roleplay,
  Video Call) no viajan en los chunks de la portada.
- **Textos de interfaz externalizados.** El catálogo de strings es un mapa id a
  texto con variables ICU (`{{group:language:language_name}}`, `{{string:hint}}`) y
  plurales, en un chunk dedicado; los componentes no hardcodean textos (REA:
  9819-d18600ab.js, catálogo completo).

---

## 6. Tabla comparativa por dimensión

| Dimensión                 | Duolingo                                                                                                                                                                                                                                                                                                                                                                                              | Lingua hoy                                                                                                                                                                                                                              | Veredicto               | Justificación                                                                                                                                                                  |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Estructura de sesión      | Sesión compuesta por algoritmo desde un pool de candidatos con el modelo Birdbrain; unas 55 tipos de reto y 11 tipos de sesión; práctica global configurada de 10 a 16 retos; fin por dominio, no por conteo (REA: app-4d4b32e8.js:1@1050354, @1053319, @676257; fuente pública: blog.duolingo.com, research.duolingo.com)                                                                            | Lección con 8 fases derivadas por `FASE_POR_TIPO`, 7,6 ejercicios en promedio, test final de 5 a 8 preguntas con aprobación desde 80, más sesiones de repaso y reto semanal                                                             | Gap a favor de Duolingo | Lingua arma la sesión como lista fija por lección, sin generador que mezcle ni adapte la dificultad dentro de la sesión.                                                       |
| Proporción nuevo y repaso | Mezcla dentro de la sesión: las Review Exercises intercalan un ejercicio tomado de una parte anterior del curso, en posición aleatoria que nunca es la primera ni la última; el modelo HLR ordena las palabras por decaimiento del recuerdo (fuente pública: files.eric.ed.gov ED615620, research.duolingo.com/papers/settles.acl16.pdf)                                                              | Sin mezcla dentro de la lección: el repaso espaciado es una sesión aparte con tarjetas SM-2 vencidas; la reexposición de vocabulario es regla de autoría del contenido, no del motor                                                    | Gap a favor de Duolingo | En Lingua la proporción nuevo contra repaso depende de que la persona entre a `/repasos` por su cuenta.                                                                        |
| Reencolado tras fallo     | El fallo reencola una variante más fácil una posición después, con indicador `PAST_MISTAKE` y comparación leniente de umbral 0.6, solo en ciertos tipos de sesión; el error además alimenta la bandeja `/v2/mistakes` con estados (REA: app-4d4b32e8.js:1@190470 a @190600, @164814 a @164940, @451693)                                                                                               | Reencolado con diagnóstico por IA en cualquier lección, hasta 3 intentos; el error alimenta `user_mistakes` y la sesión de errores de `/repasos`                                                                                        | Paridad                 | Lingua reencola con diagnóstico rico; Duolingo reencola una variante más fácil con indicador de error pasado. Cada uno tiene una ventaja distinta.                             |
| Evaluación de voz         | Hablar se ofrece por allowlist de 13 idiomas europeos que no incluye coreano, depende de `webkitSpeechRecognition` en Chrome o Edge y no sube audio: no hay STT ni endpoint de assessment en el bundle (REA: app-4d4b32e8.js:1@39921 a @39989, @999630; 7459-fb2812f0.js:1@14666)                                                                                                                     | Comparación fonética propia con descomposición en jamo y agrupación de sonidos confundibles, umbral 70, mejor transcripción entre intentos; STT con Cohere y respaldo Web Speech                                                        | Ventaja Lingua          | Lingua puntúa la pronunciación del coreano con comparación fonética propia y STT con respaldo, justo en el idioma que Duolingo web ni siquiera ofrece.                         |
| Chat                      | Sin cliente de chat con LLM en el bundle; el único flujo por pasos es un tutor de voz con `previousTranscript`; "Explain My Answer" y "Roleplay" son nombres de feature de Max sin motor visible (REA: grep de `systemPrompt` sin coincidencias; app-4d4b32e8.js:2@450641; 9819-d18600ab.js:1@171137)                                                                                                 | Chat escrito con IA, 3 acciones, 6 a 7 intercambios, veredicto desde 70, contexto derivado de la lección y la regla gramatical                                                                                                          | Ventaja Lingua          | Lingua tiene conversación libre con contexto real de la lección y veredicto; Duolingo web no exponía chat conversacional en la portada.                                        |
| Videollamada              | Producto público: Video Call con Lily solo en móvil, turnos iniciados por Lily sobre un tema recién estudiado, 1 a 3 minutos, sin corrección en vivo, transcripción y feedback al cierre, y variante guiada con Falstaff (fuente pública: blog.duolingo.com/video-call/, heise.de); sin rastro técnico en el bundle web (REA: semilla `videoCall` sin match)                                          | No existe. El equivalente es la llamada de voz con IA, 5 a 10 intercambios, veredicto desde 70, cierre automático al llegar al máximo                                                                                                   | Gap a favor de Duolingo | Duolingo tiene videollamada con IA en móvil; Lingua cubre la voz con veredicto equivalente, pero no el video.                                                                  |
| SRS y repaso espaciado    | Repetición espaciada por half-life regression (HLR): ordena las palabras según el decaimiento de la fuerza de recuerdo y las practica cuando tocan; las sesiones de práctica son como las lecciones, pero con palabras pendientes (fuente pública: research.duolingo.com/papers/settles.acl16.pdf)                                                                                                    | SM-2 simplificado en `review_cards` (easeFactor, interval, repetitions, failureCount, nextReview) con Temporal; calidad derivada del puntaje, recaída a 1 día por debajo de 3, repasos del día ordenados por `failureCount` descendente | Paridad                 | Los dos usan repetición espaciada con calendarios distintos (HLR por palabra, SM-2 por ejercicio) y la evidencia pública no permite declarar uno superior.                     |
| Corrección IA             | Veredicto local comparando contra diccionario y sin endpoint de evaluación por IA en el bundle; las funciones de IA van en carga diferida de Max (REA: app-4d4b32e8.js:2@204261; grep de `evaluations` sin coincidencias)                                                                                                                                                                             | Cascada manual NVIDIA, Gemini, Groq y Ling con timeout de 8 s por proveedor, caché en Supabase, metadata por respuesta y log en `ai_logs`; los ejercicios locales se recalculan en el servidor                                          | Ventaja Lingua          | Lingua corrige producción libre con IA visible en el producto base y con trazabilidad de proveedor por respuesta.                                                              |
| Feedback al usuario       | Pista tras el fallo, reencolado, Smart Tips disparadas por error reconocido, tip en lección consultable y textos que reencuadran el error (REA: app-4d4b32e8.js:1@180600 a @180620, @283020 a @283070; 9819-d18600ab.js:1@40966; fuente pública: blog.duolingo.com)                                                                                                                                   | Feedback en español neutro con corrección, explicación, pista y regla aplicada, botón "No estoy de acuerdo" para apelar, badge de proveedor de IA y diagnóstico de error en repaso                                                      | Paridad                 | Los dos explican el error y reencuadran; Duolingo dispara tips automáticos por error reconocido y Lingua tiene diagnóstico por IA a demanda, con pistas heterogéneas por tipo. |
| Accesibilidad desde cero  | Sesiones de alfabeto separadas (`AlphabetLesson`, `AlphabetPractice`) con rutas de tips por grupo, pestaña de sonidos en cursos con otro sistema de escritura y mini-unidades con pocas palabras nuevas (REA: app-4d4b32e8.js:1@464530; captura-bundle-resumen.md, rutas `/alphabets/...`; fuente pública: blog.duolingo.com/duolingo-english-sounds-tab/, blog.duolingo.com/intermediate-mini-units) | Nivel A0 propio con 24 lecciones de hangul y 10 reglas, más pantalla `/alfabeto` con las 47 letras, romanización, nota de pronunciación y audio; nada asume conocimiento previo                                                         | Paridad                 | Los dos tratan el alfabeto no latino como contenido propio; Lingua lo elevó a un nivel completo con prueba y Duolingo lo integra al camino con tips por grupo.                 |

## 7. Mejoras priorizadas para Lingua

Todas son propuestas de trabajo derivadas del análisis de las secciones 1 a 5.
Varias ya se implementaron después de la captura inicial; el estado real está en la
sección 8. Esta lista se conserva como registro de la investigación. El orden es por
relación entre impacto pedagógico y costo. Quedan fuera de alcance, por decisión del
benchmark y del usuario, las mejoras de economía de juego (vidas o corazones, gemas,
ligas, tienda, tablas de clasificación y rachas de competencia), la videollamada, los
certificados, la corrección social y el reporte de contenido. El detalle está en la
sección 8.3.

### P1: impacto alto, costo acotado

1. **Reencolado con diagnóstico dentro de la lección.**
   - Qué: que un fallo en la lección reinserte una variante más fácil del ejercicio
     unas posiciones después, con el diagnóstico concreto de la IA, sin contar ese
     reencolado como intento extra del test de la lección.
   - Por qué: Duolingo reencola el reto fallado una posición después con indicador
     de error pasado (`PAST_MISTAKE`) y comparación más leniente, y las fuentes
     públicas coinciden en que un ejercicio del mismo concepto se reprograma dentro
     de la sesión (REA: app-4d4b32e8.js:1@190470 a @190600 y @190100 a @190200;
     fuente pública: duolingo-papers.s3.amazonaws.com). Lingua hoy solo lo hace en
     `/repasos`.
   - Esfuerzo estimado: medio. La mayor parte de la lógica ya existe y hay que
     generalizarla, con cuidado en el costo de llamadas a IA.
   - Archivos afectados aprox:
     `apps/web/components/lecciones/reproductor-leccion.tsx`,
     `apps/web/app/api/repaso/diagnostico/route.ts`,
     `apps/web/lib/repaso-diagnostico.ts`, `apps/web/lib/ia/prompts.ts`,
     `apps/web/lib/progreso.ts`.

2. **Bandeja de errores persistente con estados y sesión de errores.**
   - Qué: una tabla de errores por persona con estado (pendiente, en aprendizaje,
     resuelto) que se alimente al fallar en cualquier sesión y que arme una sesión
     de práctica desde la bandeja, con conteo visible.
   - Por qué: Duolingo trata el error como bandeja con estados y no como log:
     `/v2/mistakes` con conteo por curso, bandeja con `requestType: "INBOX"` y
     resolución por `PATCH` con `ADD`, `RESOLVE_INBOX` y `RESOLVE_LEARNING`, más un
     tipo de sesión `MISTAKES_REVIEW` con ruta propia y textos de cierre por conteo
     de errores (REA: app-4d4b32e8.js:1@451693, @451849, @451992, @452571; @1053319;
     @385969; 9819-d18600ab.js:1@150519 y @157993). Lingua solo tiene tarjetas SM-2
     por ejercicio, sin una entidad error con ciclo de vida.
   - Esfuerzo estimado: medio.
   - Archivos afectados aprox: tabla y migración nuevas en
     `packages/db/src/esquema/` y `packages/db/migrations/`,
     `apps/web/lib/repaso.ts`, `apps/web/lib/progreso.ts`,
     `apps/web/app/repasos/page.tsx`, `apps/web/app/api/progreso/route.ts`.

3. **Feedback fonético por sonido en los ejercicios de voz.**
   - Qué: mostrar en la interfaz el desglose que ya calcula el comparador fonético
     (qué jamo o qué sonido falló y con qué se confunde) en vez de un puntaje
     global.
   - Por qué: las fuentes públicas de Duolingo describen retroalimentación sobre
     "los sonidos y patrones del habla" y una pestaña de sonidos para cursos con
     otro sistema de escritura (fuente pública:
     blog.duolingo.com/ai-improves-education/,
     blog.duolingo.com/duolingo-english-sounds-tab/), con la contradicción de que el
     bundle web no tiene score de pronunciación. Lingua ya calcula el detalle fonético
     en `comparacion.ts` y no lo muestra: para un hispanohablante es la diferencia
     entre "te faltó" y "confundiste la aspirada".
   - Esfuerzo estimado: medio.
   - Archivos afectados aprox: `apps/web/lib/voz/comparacion.ts`, componentes de
     `pronunciar` y `dictado` en `apps/web/components/lecciones/`,
     `packages/types/src/ejercicios.ts`.

### P2: impacto alto o medio, costo mayor

4. **Mezclar repaso dentro de la sesión de lección.**
   - Qué: inyectar en la cola de la lección unas pocas tarjetas SM-2 vencidas entre
     los ejercicios nuevos, en una posición que no sea la primera ni la última.
   - Por qué: Duolingo intercala ejercicios de repaso dentro de la sesión, en
     posición aleatoria que nunca está entre las dos primeras ni las dos últimas, y
     ordena las palabras por decaimiento del recuerdo con HLR (fuente pública:
     files.eric.ed.gov ED615620, research.duolingo.com/papers/settles.acl16.pdf; REA:
     app-4d4b32e8.js:1@676257 para la longitud configurada por tipo). En Lingua la
     proporción nuevo contra repaso depende de que la persona entre a `/repasos`.
   - Esfuerzo estimado: medio alto, porque toca el corazón del reproductor y la
     transacción de progreso.
   - Archivos afectados aprox:
     `apps/web/components/lecciones/reproductor-leccion.tsx`,
     `apps/web/lib/repaso.ts`, `apps/web/lib/panel.ts`, `apps/web/lib/progreso.ts`.

5. **Hints como elemento de primera clase.**
   - Qué: un botón de pista homogéneo en todos los tipos de ejercicio, con costo
     opcional de puntaje, y pistas definidas en el contenido en vez de depender de
     que cada payload traiga `pista`.
   - Por qué: en Duolingo la pista es parte de la sesión: hay recursos de explicación
     en lección con marca de "ya visto" y consignas con variable de pista
     ("Which one of these is {{string:hint}}?"), y las Grammar Lessons traen bombilla
     consultable durante la lección (REA: app-4d4b32e8.js:1@180600 a @180620 y
     @283020 a @283070; 9819-d18600ab.js; fuente pública: blog.duolingo.com). En
     Lingua la pista es opcional y desigual, y la usuaria objetivo viene desde cero.
   - Esfuerzo estimado: medio. Toca tipos, payloads, correctores, reproductor y
     contenido.
   - Archivos afectados aprox: `packages/types/src/ejercicios.ts`,
     `packages/db/src/validacion/payloads.ts`,
     `apps/web/components/lecciones/reproductor-leccion.tsx`,
     `apps/web/components/lecciones/ejercicio-texto-ia.tsx`,
     `apps/web/lib/progreso.ts` y los JSON de `packages/db/seeds/lecciones/`.

6. **Cerrar la validación del lado servidor en progreso.**
   - Qué: recomputar en el servidor el puntaje de los ejercicios de voz (ya es
     posible porque la comparación es pura), validar el umbral de 80 de la prueba de
     nivel y comprobar el orden intra-nivel.
   - Por qué: Duolingo separa responder (`/api/userReply`), crear sesión
     (`/sessions`) y sincronizar score (`/score-info/scores/sync`), y el estado
     agregado del cliente se reconcilia con el servidor (REA:
     app-4d4b32e8.js:2@455722, @464597, @473637 y @473757). Lingua acepta desde el
     cliente el puntaje de IA y de voz y el umbral de aprobación, lo que falsea el
     XP, la racha y la reprogramación SM-2 que alimentan la metodología.
   - Esfuerzo estimado: medio alto.
   - Archivos afectados aprox: `apps/web/lib/progreso.ts`,
     `apps/web/lib/progreso-esquemas.ts`, `apps/web/lib/correctores.ts`,
     `apps/web/lib/voz/comparacion.ts`.

7. **Modo offline con cola de sesiones.**
   - Qué: permitir completar una lección sin conexión y enviarla después desde una
     cola idempotente, con las sesiones previas descargadas.
   - Por qué: Duolingo es offline-first con IndexedDB: `prefetchedSessions`,
     `submittableSessions` y `submittableRequests`, con migraciones versionadas y
     limpieza al cerrar sesión, más métricas de prefetch (REA:
     app-4d4b32e8.js:1@773729). La PWA de Lingua ya cachea la app, pero
     `/api/**` es `NetworkOnly`, así que ninguna escritura sobrevive a la falta de
     red.
   - Esfuerzo estimado: grande.
   - Archivos afectados aprox: `apps/web/app/sw.ts`,
     `apps/web/lib/progreso.ts` y `apps/web/lib/progreso-esquemas.ts` (clave de
     idempotencia), `apps/web/app/api/progreso/route.ts`,
     `apps/web/components/lecciones/reproductor-leccion.tsx`.

### P3: impacto medio o bajo, o deuda pendiente

8. **Tip de gramática consultable durante la lección.**
   - Qué: un acceso permanente a la regla de la lección (bombilla o pestaña fija)
     con la guía de la unidad visible antes y durante los ejercicios.
   - Por qué: Duolingo tiene guía por unidad accesible antes y durante la lección y
     Grammar Lessons que empiezan con instrucción explícita en un tip (fuente
     pública: blog.duolingo.com/new-duolingo-home-screen-design/,
     blog.duolingo.com/language-rules-learning-grammar-on-duolingo; REA:
     app-4d4b32e8.js:1@180600 a @180620). Lingua tiene la pestaña "Ver gramática",
     pero no un tip en lección ni una explicación que se dispare sola tras un error
     reconocido.
   - Esfuerzo estimado: medio.
   - Archivos afectados aprox:
     `apps/web/components/lecciones/reproductor-leccion.tsx`,
     `apps/web/components/lecciones/panel-gramatica.tsx`,
     `apps/web/lib/ia/prompts.ts`.

9. **Transcripción revisable al cerrar la llamada.**
   - Qué: guardar la transcripción completa de la llamada y ofrecerla al cierre,
     junto al veredicto, para releerla.
   - Por qué: Duolingo muestra transcripción de la conversación y feedback con
     acciones concretas después de colgar, y no corrige durante la llamada para no
     romper el flujo (fuente pública: blog.duolingo.com/video-call/, heise.de). La
     llamada de Lingua ya cierra con veredicto, pero no deja la transcripción para
     revisar.
   - Esfuerzo estimado: chico.
   - Archivos afectados aprox: `apps/web/lib/llamada-leccion.ts`,
     `apps/web/app/api/llamada/route.ts`, pantalla de cierre de la llamada en
     `apps/web/components/lecciones/`.

10. **Videollamada (descartada por decisión del usuario el 20/10/2026).**
    - Qué: una lección o modo de llamada con video, con turnos, tema, cierre y
      veredicto equivalentes a la llamada actual. No se implementa: la llamada de voz
      ya cubre el objetivo para dos personas.
    - Por qué: es la dimensión donde Lingua no tiene nada comparable. Duolingo tiene
      Video Call con Lily solo en móvil, con turnos iniciados por la IA sobre un tema
      recién estudiado, 1 a 3 minutos, transcripción y feedback al cierre, y una
      variante guiada con Falstaff para quienes empiezan (fuente pública:
      blog.duolingo.com/video-call/, blog.duolingo.com/beginner-video-call-with-falstaff;
      REA: semilla `videoCall` sin match en el bundle web).
    - Esfuerzo estimado: grande.
    - Archivos afectados aprox: componente nuevo en
      `apps/web/components/lecciones/`, `apps/web/lib/llamada-leccion.ts`,
      `apps/web/app/api/llamada/route.ts`, `apps/web/app/llamada/` y el catálogo de
      tipos en `packages/types/src/comun.ts`.

11. **Alinear los límites declarados de la llamada.**
    - Qué: unificar el texto del prompt de evaluación con las constantes compartidas
      (5 a 10 intercambios, no 4 y 5).
    - Por qué: el prompt le pide a la IA evaluar contra un número de turnos que ya no
      es el real, y eso puede sesgar el veredicto. Es deuda detectada en esta lectura,
      no un hallazgo de Duolingo.
    - Esfuerzo estimado: chico.
    - Archivos afectados aprox: `apps/web/lib/ia/prompts.ts`,
      `apps/web/lib/llamada-leccion.ts`.

## 8. Lo que falta de Duolingo (actualizado 20/10/2026)

La columna de Lingua de este documento se midió antes de la reescritura del
20/10/2026. Desde entonces, varias propuestas de la sección 7 ya están en el código y
el contenido pasó a 320 lecciones y 2.429 ejercicios. Esta sección separa lo hecho de
lo que sigue pendiente.

### 8.1 Ya implementado desde este benchmark

| Mejora                                                       | Estado  | Dónde                                                                                                                       |
| ------------------------------------------------------------ | ------- | --------------------------------------------------------------------------------------------------------------------------- |
| Reencolado con diagnóstico dentro de la lección normal       | Hecho   | `reproductor-leccion.tsx` reencola cualquier fallo y pide `/api/repaso/diagnostico`, no solo en repaso.                     |
| Bandeja de errores con estados y sesión de errores           | Hecho   | Tabla `user_mistakes`, `apps/web/lib/progreso.ts` y la sesión combinada de `/repasos`.                                      |
| Feedback fonético por sonido                                 | Hecho   | `apps/web/components/lecciones/ejercicio-voz.tsx` muestra el `detalle` de cada sonido que calcula `lib/voz/comparacion.ts`. |
| Hints de primera clase                                       | Parcial | `HintEjercicio` cubre pista, regla, siguiente pista y diagnóstico; falta un botón homogéneo en todos los tipos.             |
| Validación del servidor de voz, umbral y candado intra-nivel | Hecho   | `apps/web/lib/progreso-integridad.ts` recalcula voz, valida 60/80 y el orden intra-nivel.                                   |
| Transcripción revisable al cerrar la llamada                 | Hecho   | `apps/web/components/lecciones/modo-llamada.tsx` con `PanelTranscripcion` y copia al portapapeles.                          |

### 8.2 Lo que sigue faltando

**P0, antes que cualquier contenido nuevo:**

1. **Unificar el umbral de aprobación.** El reproductor usa 80 y dice "Necesitas 80
   para aprobar" (`reproductor-leccion.tsx:296` y `:326`), pero el servidor aprueba
   lecciones regulares con 60 (`UMBRAL_APROBACION_LECCION`). Una lección con 70 se
   guarda como completada aunque la UI diga que faltaban 80. Es un bug, no una
   feature.
2. **Hints homogéneos.** Hoy hay pista en los ejercicios de IA, en la regla aplicada y
   en el diagnóstico, pero no en todos los tipos. Duolingo trata la pista como parte
   de la sesión y la ofrece también en las lecciones de gramática. Falta un botón
   común, con pistas definidas en el contenido y no solo en algunos payloads.

**P1, impacto alto y costo acotado:**

3. **Mezclar repaso SM-2 dentro de la lección.** Lingua solo repasa en `/repasos`.
   Duolingo intercala ejercicios de repaso en la sesión, en una posición que no sea la
   primera ni la última, y ordena por decaimiento del recuerdo. Para dos personas que
   quieren retener vocabulario, esto vale más que agregar más lecciones.
4. **Fuerza de vocabulario por palabra.** Lingua tiene SM-2 por ejercicio, no por
   palabra. Duolingo usa half-life regression por palabra y práctica de palabras
   débiles. Sin esto no se puede decir "repasemos solo lo que se me olvida".
5. **Tip de gramática persistente durante la lección.** Existe la pestaña "Ver
   gramática", pero no un acceso fijo dentro de la sesión ni una explicación que se
   dispare tras un error reconocido. Duolingo tiene guía por unidad y Grammar Lessons
   con tip consultable.
6. **Feedback sonoro de acierto y error.** Ni Lingua ni la parte de Busuu que se
   revisó tienen sonido corto para acierto, error y cierre. Es barato con Web Audio
   API y ayuda mucho en móvil.
7. **Cola offline idempotente.** La PWA cachea la app, pero `/api/**` es
   `NetworkOnly`; ninguna escritura sobrevive a la falta de red. Duolingo es
   offline-first con IndexedDB y una cola de envío. Es grande, pero útil si se estudia
   en el transporte.

**P2, impacto alto o medio, costo mayor:**

8. **Generador de sesión adaptativo.** Duolingo arma la sesión desde un pool de
   candidatos con un modelo de estudiante (Birdbrain) y termina por dominio, no por
   conteo. Lingua usa una lista fija por lección. No hace falta copiar Birdbrain: para
   dos personas alcanza con un selector por reglas que mezcle ítems nuevos, vencidos y
   fallados, y ajuste la cantidad de ejercicios según el acierto reciente.
9. **"Explain My Answer" como chat.** Lingua ya da feedback, explicación, pista,
   regla y "No estoy de acuerdo", pero no una conversación de aclaración por ejercicio.
   Duolingo lo ofrece como chat con Duo, limitado a respuestas predefinidas.
10. **Catálogo de roleplay con personajes y escenarios.** Lingua tiene chat y llamada,
    pero el escenario se deriva de la lección. Duolingo tiene Roleplay con personajes
    y escenarios escritos por humanos. Para dos personas, un catálogo chico por unidad
    alcanza.

### 8.3 Descartado por decisión del usuario (20/10/2026)

Estos puntos quedan fuera de alcance para Lingua. Se conservan aquí como registro de
la investigación, pero no se implementan ni se vuelven a proponer sin una decisión
explícita nueva.

- **Videollamada:** Duolingo la tiene solo en móvil y requiere Max. Lingua ya cubre la
  conversación por voz con veredicto; agregar video no mejora el aprendizaje de
  coreano para dos personas.
- **Economía de juego:** vidas, gemas, ligas, tienda, leaderboards, rachas de
  competencia y avatares.
- **Certificados.**
- **Corrección social:** correcciones entre personas, votos y mejor corrección.
- **Reporte de contenido:** botón de reporte de ejercicios o traducciones.

### 8.4 Orden recomendado

1. Unificar el umbral de aprobación.
2. Hints homogéneos.
3. Mezclar repaso dentro de la lección.
4. Selector de sesión por reglas, sin Birdbrain.
5. Fuerza de palabra y repaso de débiles.
6. Cola offline.
7. Catálogo chico de roleplay.

Lo demás queda como opcional o descartado para una app personal.

## Notas de verificación y limitaciones

### Sin evidencia por el modo anónimo

La captura se hizo sin cuenta y sin sesión iniciada, sobre la portada de
duolingo.com y sus 19 chunks. Lo siguiente quedó sin evidencia y no debe leerse como
ausencia de la feature:

- La Video Call real: no hay ruta, host, transporte ni identificador de sesión de
  llamada en los chunks. La única referencia es el texto de interfaz "Video Call"
  como beneficio de Max. Requiere sesión, plan Max y app móvil.
- Los endpoints de IA de Max ("Explain My Answer" y "Roleplay"): solo el nombre de
  producto y el registro local `explanationsSeen`. El host
  `explanations.duolingo.com` que sí aparece sirve reacciones de tarjetas, detrás de
  una bandera.
- El umbral y la fórmula de scoring de voz: no hay endpoint de assessment, ni subida
  de audio, ni cliente de STT. Solo detección de `webkitSpeechRecognition` y un
  medidor de volumen con `getUserMedia`. No se puede afirmar si la comparación es del
  navegador o de un servicio remoto.
- Las formas de request y response de `/sessions`, `/v1/next_n_challenges`,
  `/v1/history` y `/v2/mistakes`: la portada responde 403.
- El contenido de una sesión `MISTAKES_REVIEW` y el cuerpo de `prefetchedSessions`.
- La condición exacta del `if` que decide reencolar o no tras un fallo: se verificó
  el splice, el mapa de índices y el filtro por tipo de sesión, no la guarda
  completa.
- Cobertura del grafo de REA: `source_graph_status: "partial"`, con 16 archivos sin
  análisis semántico completo por límites de presupuesto, 424 nodos retenidos y 688
  módulos webpack recuperados. Una semilla sin match no prueba que la feature no
  exista.

### Contradicciones registradas entre trazado y fuentes públicas

Resumen de las que están desarrolladas en las secciones 1 a 5:

- Sección 1: fin de lección por dominio y dificultad adaptativa (fuentes públicas)
  contra longitudes mínima y máxima configuradas por tipo y sin predictor de acierto
  en el cliente (bundle).
- Sección 2: reencolado al final de la lección (whitepaper de 2016) contra reinserción
  una posición después del fallo (bundle).
- Sección 3: retroalimentación de pronunciación con IA en tiempo real (fuentes
  públicas) contra ausencia total de STT y de assessment en el bundle.
- Sección 5: "Explain My Answer" gratuito desde enero de 2026 e incluye coreano
  (fuentes públicas) contra su asociación a textos de plan Max en el bundle.
- Sección 4: no es contradicción sino diferencia de alcance. El producto público
  describe Video Call con Lily y el bundle web no tiene rastro técnico, porque la
  función no existe en web.

### Deuda documental detectada en AGENTS.md (no corregida aquí)

Este benchmark no edita `AGENTS.md`. Las diferencias encontradas quedan anotadas para
quien sí pueda hacerlo:

- `AGENTS.md` habla de "86 archivos de lecciones"; el repo tiene 228 archivos con
  320 objetos de lección y 2.429 ejercicios tras la reescritura del 20/10/2026.
- `AGENTS.md` describe "las 6 fases" de la lección; el código define 8 fases en
  `FASES_LECCION` de `packages/config/src/fases.ts`.
- `AGENTS.md` documenta la llamada con "entre 4 y 5 intercambios" en el prompt de
  evaluación (`promptLlamadaEvaluacion`, `apps/web/lib/ia/prompts.ts:358`) mientras
  las constantes compartidas dicen 5 a 10; el texto del prompt quedó desactualizado.
- `AGENTS.md` sigue presentando el TTS de Gemini como ruta de reproducción usada por
  el cliente en su línea de FASE 8; desde el 01/10/2026 la reproducción es solo voz
  del navegador y `/api/tts` no se consume.

### Cómo se verificó el lado Lingua

- Lectura estática del repositorio. No se ejecutó build, ni tests, ni navegador, y no
  se modificó ningún archivo del proyecto salvo este documento.
- Las métricas de contenido se midieron sobre los JSON sembrados en
  `packages/db/seeds/lecciones/` (228 archivos, 320 lecciones, 2.429 ejercicios,
  promedio de 7,6 por lección) y `packages/db/seeds/gramatica/` (173 reglas en 7
  niveles). Reflejan el contenido versionado, no una consulta a la base de datos.
- Confirmado contra el inventario de partida: `FASE_POR_TIPO` en
  `packages/config/src/fases.ts:25`; chat con 6 a 7 intercambios y umbral 70; llamada
  con 5 a 10 intercambios y umbral 70; cascada con timeout de 8000 ms, caché y
  metadata; 16 tipos de ejercicio; contenido en
  `packages/db/seeds/{cursos,lecciones,gramatica}`; SM-2 en `apps/web/lib/repaso.ts`.
- Correcciones menores al inventario: la evaluación del chat y de la llamada se
  invocan desde `apps/web/lib/ia/generar.ts`; `packages/types/src/comun.ts` también
  define `TIPOS_LECCION` (`estandar`, `prueba-nivel`, `gramatica`, `chat`,
  `llamada`), que explica por qué el reproductor deriva el modo chat o llamada desde
  el tipo de lección.

### Alcance del trazado de Duolingo

- El análisis estático del bundle con REA no ejecuta código y devuelve evidencia, no
  comportamiento en vivo. Las afirmaciones sobre proporciones, longitudes de sesión y
  umbrales son inferencias del bundle o de fuentes públicas, no mediciones de uso
  real.
- No se copia ni se adapta contenido de Duolingo. Solo se describe comportamiento
  observable de su producto para contrastarlo con el nuestro.
- Las mejoras de la sección 7 son propuestas de trabajo. Ninguna sustituye la
  decisión de la persona responsable.
