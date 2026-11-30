# Auditoría de contenido de A0, A1 y A2

Fecha: 2026-11-30
Rama: `feat/numeros-auditoria-a0-a2`
Alcance: niveles A0 (Introducción), A1 y A2 de Lingua, solo contenido de lecciones y gramática.

## 1. Alcance y método

Se revisaron los 9 archivos de lecciones de A0 (34 lecciones, 246 ejercicios), los 34 archivos de A1 (60 lecciones, 348 ejercicios) y los 37 archivos de A2 (61 lecciones, 358 ejercicios), más las 60 reglas gramaticales de los tres niveles (10 de A0, 26 de A1 y 24 de A2). También se leyeron los contratos `packages/db/src/validacion/contenido.ts` y `packages/db/src/validacion/payloads.ts` y los cursos `packages/db/seeds/cursos/coreano-a0.json`, `coreano-a1.json` y `coreano-a2.json`.

El método fue estático: inventario de lecciones por unidad, conteo de tipos de ejercicio, búsqueda de números, hora, fechas, dinero y campos léxicos en los JSON, y comparación de secuencia contra fuentes abiertas. No se ejecutaron seeds, no se modificó ningún JSON y no se evaluó la interfaz ni el audio. Por eso este documento habla de presencia o ausencia de tipos de ejercicio, no de calidad de sonido ni de renderizado.

Criterio de prioridad:

- P0: la persona tiene que producir algo que nunca se le enseñó y eso bloquea una unidad o una prueba.
- P1: falta un bloque importante para el nivel o para TOPIK 1 y 2, pero la progresión no se rompe de inmediato.
- P2: mejora de cobertura, consistencia o calidad, sin bloquear el avance.

## 2. Fuentes open source consultadas

| Fuente                                                                           | URL                                                   | Estado                                                                                 | Qué aporta                                                                                                                                                                                                 |
| -------------------------------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Wiktionary, entrada 하나 y apéndice de números coreanos                          | https://en.wiktionary.org/wiki/%ED%95%98%EB%82%98     | Verificada. Licencia CC BY-SA 4.0                                                      | Explica los dos sistemas, las formas atributivas 한, 두, 세 y 네, y qué clasificadores toman números nativos o sino-coreanos. Se usó para verificar formas, no para copiar contenido.                      |
| Tatoeba, descargas                                                               | https://tatoeba.org/en/downloads                      | Verificada. Oraciones bajo CC BY 2.0 FR                                                | Corpus de oraciones coreanas con traducciones, incluido español. Aporta ejemplos reales y frecuencia de uso; no se copió texto al producto.                                                                |
| Diccionario básico de coreano del Instituto Nacional de la Lengua Coreana (NIKL) | https://krdict.korean.go.kr/                          | Página verificada; licencia no visible en la página                                    | Unas 50.000 palabras para aprendices, con diccionario coreano-español. Aporta definiciones y nivel de aprendizaje para comprobar formas. La licencia de reutilización no se pudo confirmar en esta sesión. |
| jabborov/korean_vocabulary                                                       | https://github.com/jabborov/korean_vocabulary         | Repositorio verificado. Sin licencia declarada. 1 estrella, actualizado el 2026-11-19  | Organiza vocabulario TOPIK I en 56 temas y 1.671 palabras, y TOPIK II en 89 temas y 2.662 palabras. Se usó solo para comparar alcance léxico.                                                              |
| DongsuKang/awesome-korean-learning                                               | https://github.com/DongsuKang/awesome-korean-learning | Repositorio verificado. Sin licencia declarada. 2 estrellas, actualizado el 2026-10-31 | Índice de cursos gratuitos: Talk to Me in Korean, How to Study Korean, Coursera de Yonsei, King Sejong Institute y TOPIK Guide. Sirve para descubrir fuentes, no como autoridad de secuencia.              |
| How to Study Korean                                                              | https://www.howtostudykorean.com/                     | Sitio verificado y accesible. Material gratuito con derechos de autor                  | Currículo por unidades con gramática acumulativa. Se verificó la estructura del sitio y una lección; no se verificó su lección de números en esta sesión. No se copió contenido.                           |

Fuentes que no se pudieron verificar:

- `https://www.topik.go.kr/` no respondió en esta sesión. No se pudo confirmar la estructura oficial del examen ni el listado oficial de vocabulario.
- `https://www.sejonghakdang.org/` ya no aloja el sitio del Instituto Rey Sejong: el dominio muestra una página de apuestas. No se usó como fuente.
- `https://www.iksi.or.kr/` (Fundación del Instituto Rey Sejong) no devolvió contenido en esta sesión. La fuente queda marcada como no verificada.
- No se encontró un curso de coreano en LibreLingo; el repositorio está archivado y no se localizaron archivos de ese idioma.

Ninguna fuente se copió al producto. La comparación fue de alcance y secuencia.

## 3. Resumen ejecutivo

Los cinco huecos más graves:

1. **Los números no se enseñan en ningún nivel.** La hora de A1 y los contadores de A1 usan números nativos y sino-coreanos, pero no existe lección ni regla que los presente. La primera vez que aparecen es en `unidad-4-tiempo.json`, después de tres unidades de A1 y de todo A0.
2. **La unidad de compras no enseña dinero.** `compras-1` enseña contadores y `compras-2` enseña a probar ropa, pero no hay 원, precios ni respuestas a 얼마예요. La persona ve la pregunta en la unidad 1 y en la unidad 8, y nunca aprende a contestarla con una cifra.
3. **No hay fechas ni días de la semana.** En A0, A1 y A2 no se enseña 월, 일 ni 요일. La unidad de aniversarios de A2 usa 생일 sin enseñar a decir la fecha.
4. **A1 no tiene comprensión de lectura y A0 no tiene producción oral.** A1 tiene 0 ejercicios de tipo `lectura`; A0 tiene 0 de tipo `pronunciar` y 0 de tipo `conversacion`, incluida la unidad de reglas de pronunciación.
5. **Faltan dos campos léxicos básicos de TOPIK 1: familia y comida de restaurante.** La familia aparece solo con 부모님 y 동생; no hay unidad ni bloque de comida con menú, pedido y pago.

## 4. Matriz por nivel y unidad

Convenciones: `Sí` significa que hay al menos un ejercicio del bloque; `Parcial` significa solo reconocimiento o un ejercicio suelto; `Usa` significa que el número aparece en el contenido sin haber sido enseñado; `No` significa ausencia total.

### A0

| Unidad                     | Tema y vocabulario                                                                         | Gramática                    | Números | Hora y fechas | Dinero | Escucha | Lectura | Escritura | Habla | Evaluación |
| -------------------------- | ------------------------------------------------------------------------------------------ | ---------------------------- | ------- | ------------- | ------ | ------- | ------- | --------- | ----- | ---------- |
| 1. Vocales básicas         | vocales ㅏ ㅓ ㅗ ㅜ ㅡ ㅣ, sílabas                                                         | vocales-hangul               | No      | No            | No     | Sí      | Sí      | Parcial   | No    | Sí         |
| 2. Vocales derivadas       | ㅑ ㅕ ㅛ ㅠ ㅐ ㅔ, diptongos                                                               | vocales-derivadas, diptongos | No      | No            | No     | Sí      | Sí      | Sí        | No    | Sí         |
| 3. Consonantes básicas     | ㄱ ㄴ ㄷ ㄹ ㅁ ㅂ ㅅ ㅇ ㅈ ㅊ ㅋ ㅌ ㅍ ㅎ                                                  | consonantes-hangul           | No      | No            | No     | Sí      | Sí      | Sí        | No    | Sí         |
| 4. Aspiradas y tensas      | ㅋ ㅌ ㅍ ㅊ, ㄲ ㄸ ㅃ ㅆ ㅉ                                                                | consonantes-aspiradas-tensas | No      | No            | No     | Sí      | Sí      | Parcial   | No    | Sí         |
| 5. Formar sílabas          | bloques CV y CVC                                                                           | formar-silabas               | No      | No            | No     | Parcial | Sí      | Sí        | No    | Sí         |
| 6. Batchim                 | siete finales y batchim doble                                                              | batchim                      | No      | No            | No     | Sí      | Sí      | Sí        | No    | Sí         |
| 7. Reglas de pronunciación | enlace, nasalización, tensión                                                              | reglas-pronunciacion         | No      | No            | No     | Sí      | Sí      | No        | No    | Sí         |
| 8. Primeras palabras       | 14 palabras (나무, 바다, 사과, 하늘, 사람, 친구, 가방, 고기, 머리, 다리, 눈, 코, 입, 나라) | primeras-palabras            | No      | No            | No     | Parcial | Sí      | Parcial   | No    | Sí         |
| 9. Prueba de nivel A0      | repaso de hangul y palabras                                                                | primeras-palabras            | No      | No            | No     | No      | No      | No        | No    | Sí         |

Evidencia del bloque Habla: en los 9 archivos de A0 no hay ningún ejercicio `pronunciar` ni `conversacion`. El inventario de tipos de A0 es: presentacion 96, leer-elegir 52, test-mixto 33, escuchar-elegir 25, emparejar 22, escribir-coreano 12, completar-hueco 3, true-false 1, highlighter 1 y gramatica 1. La unidad 7, dedicada a pronunciación, tiene 0 ejercicios de habla.

### A1

| Unidad                  | Tema y vocabulario                                        | Gramática                                                         | Números            | Hora y fechas         | Dinero                                    | Escucha | Lectura | Escritura | Habla | Evaluación |
| ----------------------- | --------------------------------------------------------- | ----------------------------------------------------------------- | ------------------ | --------------------- | ----------------------------------------- | ------- | ------- | --------- | ----- | ---------- |
| 1. Supervivencia        | pedir ayuda, no entender, baño, aprender coreano, comprar | terminacion-cortes-yo, presente-progresivo, verbos-formales       | No                 | No                    | Parcial (얼마예요, 카드 돼요; sin cifras) | Sí      | Parcial | Sí        | Sí    | Sí         |
| 2. Saludos              | saludos, nombre, origen, ocupación, honorífico            | saludos-situacion, copula, origen, verbos-formales, honorifico-si | No                 | No                    | No                                        | Sí      | Sí      | Sí        | Sí    | Sí         |
| 3. Cosas y acciones     | demostrativos, existencia, tiempo libre                   | demostrativos, existencia                                         | No                 | No                    | No                                        | Sí      | Parcial | Sí        | Sí    | Sí         |
| 4. Tiempo y clima       | hora y clima                                              | hora-si-bun, adjetivos-b-irregular                                | Usa (두, 세, 아홉) | Hora sí; fechas no    | No                                        | Sí      | Parcial | Sí        | Sí    | Sí         |
| 5. Fin de semana        | pasado, querer hacer                                      | pasado, querer-go-sipda                                           | No                 | No                    | No                                        | Sí      | Parcial | Sí        | Sí    | Sí         |
| 6. Gustos               | gustos, nominalización                                    | gustos, nominalizar-neun-geot                                     | No                 | No                    | No                                        | Sí      | Parcial | Sí        | Sí    | Sí         |
| 7. Compras              | contadores, probar ropa                                   | contadores, probar                                                | Usa (한, 두, 세)   | No                    | No (sin 원 ni precios)                    | Sí      | Parcial | Sí        | Sí    | Sí         |
| 8. Transporte           | medio, trayecto, para qué                                 | medio-trayecto, ir-a-hacer                                        | No                 | No                    | Parcial (tarifa con 얼마예요)             | Sí      | Parcial | Sí        | Sí    | Sí         |
| 9. Viajes               | futuro, antes y después                                   | plan-futuro, antes-despues                                        | No                 | No (내일, sin fechas) | No                                        | Sí      | Parcial | Sí        | Sí    | Sí         |
| 10. Salud               | dolor, obligación                                         | dolor, deber                                                      | No                 | No                    | No                                        | Sí      | Parcial | Sí        | Sí    | Sí         |
| 11. Reuniones y regalos | razón, dar a alguien, regalos                             | razon, a-alguien                                                  | No                 | No                    | No                                        | Sí      | Parcial | Sí        | Sí    | Sí         |
| Prueba de nivel A1      | repaso de unidades 1 a 11                                 | terminacion-cortes-yo                                             | Evalúa sin base    | Evalúa hora           | No                                        | No      | No      | No        | No    | Sí         |

Evidencia de lectura: A1 tiene 0 ejercicios `lectura`. Los 25 `leer-elegir` son reconocimiento de frases, no comprensión de un texto. Evidencia de números: `packages/db/seeds/lecciones/a1/unidad-4-tiempo.json:31`, `:43`, `:55` y `packages/db/seeds/lecciones/a1/unidad-7-compras.json:19`, `:31`, `:43`, `:55`.

### A2

| Unidad                    | Tema y vocabulario            | Gramática            | Números                   | Hora y fechas             | Dinero                        | Escucha | Lectura | Escritura | Habla | Evaluación |
| ------------------------- | ----------------------------- | -------------------- | ------------------------- | ------------------------- | ----------------------------- | ------- | ------- | --------- | ----- | ---------- |
| 0. Nuevos encuentros      | presentarse, nombre, opciones | (이)라고 하다, 거나  | No                        | No                        | No                            | Sí      | Parcial | Sí        | Sí    | Sí         |
| 1. Mi rutina              | rutina, frecuencia            | -고, 마다            | No                        | Usa (몇 시에 en llamada)  | No                            | Sí      | No      | Sí        | Sí    | Sí         |
| 2. Mi espacio             | casa, negación                | -는데, negación      | No                        | No                        | No                            | Sí      | No      | Sí        | Sí    | Sí         |
| 3. Vida saludable         | hábitos, conjetura            | -(으)면서, 것 같다   | No                        | No                        | No                            | Sí      | No      | Sí        | Sí    | Sí         |
| 4. Mis favoritos          | comparación, intención        | 보다, 려고           | No                        | No                        | No                            | Sí      | No      | Sí        | Sí    | Sí         |
| 5. Viaje agradable        | decisiones, experiencia       | 기로 하다, 적이 있다 | No                        | No                        | No                            | Sí      | No      | Sí        | Sí    | Sí         |
| 6. Saludos y noticias     | contraste, suposición         | 지만, 겠             | No                        | No                        | Parcial (비싸지만, sin cifra) | Sí      | Sí      | Sí        | Sí    | Sí         |
| 7. Casa y tareas          | cuando, durante               | 때, 동안             | Usa (두 시간)             | No                        | No                            | Sí      | Sí      | Sí        | Sí    | Sí         |
| 8. Cambios y reparaciones | favores, ofertas              | 주세요, 드릴까요     | No                        | No                        | No                            | Sí      | Sí      | Sí        | Sí    | Sí         |
| 9. Aniversarios           | desde cuándo, felicitaciones  | 지, 축하             | Usa (일 년, 두 달, 삼 년) | Parcial (생일, sin fecha) | No                            | Sí      | Sí      | Sí        | Sí    | Sí         |
| 10. Emociones y salud     | causa, apariencia             | 아서, 보이다         | No                        | No                        | No                            | Sí      | Sí      | Sí        | Sí    | Sí         |
| 11. Ocio agradable        | sugerir, confirmar            | 게 어때요, 지요      | Usa (세 시)               | Parcial (hora en texto)   | No                            | Sí      | Sí      | Sí        | Sí    | Sí         |
| Prueba de nivel A2        | repaso de unidades 0 a 11     | 지만                 | Evalúa sin base           | No                        | No                            | No      | No      | No        | No    | Sí         |

Evidencia de lectura: hay `lectura` en las unidades 6, 7, 8, 9, 10 y 11, y no hay en 0, 1, 2, 3, 4 y 5. Evidencia de números: `packages/db/seeds/lecciones/a2/unidad-7-casa-y-tareas.json:262` (두 시간), `packages/db/seeds/lecciones/a2/unidad-9-aniversarios.json:20` (일 년), `:32` (두 달), `:71` (삼 년) y `packages/db/seeds/lecciones/a2/unidad-11-ocio-agradable.json:421` (세 시지요).

## 5. Huecos priorizados

### P0

#### P0-1. Los dos sistemas de números no se enseñan y se usan desde A1

Evidencia:

- `packages/db/seeds/gramatica/a1/13-hora-si-bun.json:5` define la hora como "número nativo + 시 + número sino-coreano + 분", y `:29` explica que las horas usan nativos y los minutos sino-coreanos.
- `packages/db/seeds/gramatica/a1/20-contadores.json:5` define los contadores como "número + contador", y `:29` dice que usan números nativos.
- No existe ninguna regla con slug de números en A0, A1 ni A2. Las 60 reglas de los tres niveles se revisaron una por una.
- `packages/db/seeds/lecciones/a1/unidad-4-tiempo.json:31` presenta 두 시예요 sin haber enseñado 두; `:43` presenta 세 시 반; `:55` presenta 아홉 시에.
- `packages/db/seeds/lecciones/a1/unidad-7-compras.json:19` presenta 사과 두 개; `:31` 커피 한 잔; `:43` 학생 세 명; `:55` 책 한 권.
- `packages/db/seeds/lecciones/a1/unidad-99-prueba-nivel.json:71` evalúa 지금 몇 시예요 y `:129` evalúa 사과 두 개 주세요.
- `packages/db/seeds/lecciones/a2/unidad-7-casa-y-tareas.json:262` usa 두 시간 동안.
- `packages/db/seeds/lecciones/a2/unidad-9-aniversarios.json:20` usa 일 년, `:32` 두 달 y `:71` 삼 년.

Por qué es P0: la persona llega a la unidad 4 de A1 y tiene que producir horas con dos sistemas que nunca vio. Lo mismo pasa con los contadores en la unidad 7 y con las duraciones en A2. No es un hueco de vocabulario: es la base de cuatro unidades y de dos pruebas de nivel.

Corrección propuesta: crear una lección nueva de números al inicio de la unidad 4 de A1, antes de la lección de hora, con regla gramatical propia, y reutilizarla en la hora, los contadores y las duraciones. El detalle ejecutable está en `/tmp/opencode/orquestar-lingua-2026-11-30/plan-contenido.md`, tarea A1-NUM.

#### P0-2. La unidad de compras no enseña dinero ni precios

Evidencia:

- `packages/db/seeds/lecciones/a1/unidad-1-supervivencia.json:445` enseña 얼마예요 y `:457` 카드 돼요, pero no hay una respuesta con cifra.
- `packages/db/seeds/lecciones/a1/unidad-7-compras.json` no contiene 원, 가격, 비싸요 ni 싸요. La unidad se llama "De compras" y su descripción en `packages/db/seeds/cursos/coreano-a1.json:60` dice "Contar cosas con contadores y probar productos".
- `packages/db/seeds/lecciones/a1/unidad-8-transporte.json:55` usa 여기에서 저기까지 얼마예요, otra pregunta de precio sin respuesta posible.

Por qué es P0: la persona aprende a preguntar cuánto cuesta y nunca a entender o decir el precio. En una situación real de tienda, transporte o restaurante, la conversación se corta. Además, el precio es la aplicación natural de los números sino-coreanos y refuerza P0-1.

Corrección propuesta: agregar a `compras-1` dos presentaciones de precio (오천 원이에요, 만 원이에요), un ejercicio de escucha con 얼마예요 y un hueco con la cifra; agregar una pregunta de precio al test de la lección y a la prueba de nivel A1. Detalle en la tarea A1-DINERO del plan.

### P1

#### P1-1. No hay fechas ni días de la semana

Evidencia: en los 9 archivos de A0, los 34 de A1 y los 37 de A2 no aparece 월, 일 ni 요일 con valor de fecha. La única aparición es 토요일 en `packages/db/seeds/lecciones/a2/unidad-11-ocio-agradable.json:421`, dentro de un texto de lectura, sin presentación previa. `packages/db/seeds/lecciones/a2/unidad-9-aniversarios.json:268` enseña 생일 축하해요 sin enseñar 생일이 언제예요 ni la fecha.

Corrección: días de la semana en A1 unidad 4 (tiempo) y meses y fecha en A2 unidad 9 (aniversarios). Detalle en A1-FECHAS y A2-FECHAS.

#### P1-2. La familia no tiene bloque léxico

Evidencia: en A0 no hay términos de familia. En A1 solo aparecen 부모님 en `packages/db/seeds/lecciones/a1/unidad-2-saludos.json:881` y 동생 en `packages/db/seeds/lecciones/a1/unidad-11-reuniones.json:262`. No hay 어머니, 아버지, 형, 누나, 언니, 오빠 ni 가족 como contenido. En A2 no hay ninguno.

Corrección: agregar un bloque de familia a `saludos-2` con presentación, emparejar y pregunta de test. No requiere lección nueva. Detalle en A1-FAMILIA.

#### P1-3. A1 no tiene comprensión de lectura

Evidencia: A1 tiene 0 ejercicios de tipo `lectura`. Los 25 `leer-elegir` son elección de traducción de una frase, no lectura de un texto con preguntas. A2 ya usa `lectura` en 6 unidades, así que el tipo existe y el contrato lo permite.

Corrección: agregar una lectura corta a `finde-1` (unidad 5) y a `viajes-1` (unidad 9), con dos preguntas cada una. Detalle en A1-LECTURA.

#### P1-4. A0 no tiene producción oral ni dictado

Evidencia: en A0 hay 0 `pronunciar` y 0 `conversacion`. La unidad 7, "Reglas de pronunciación", tiene 0 ejercicios de habla; el inventario de tipos de A0 no incluye ninguno de los dos. El validador de contenido prohíbe `conversacion` en A0, pero no prohíbe `pronunciar` ni `dictado`.

Corrección: agregar dos `pronunciar` (학교 en la unidad 7, 사과 en la unidad 8) y un `dictado` (나무 en la unidad 8). No se propone conversación porque el validador la prohíbe en A0. Detalle en A0-HABLA.

#### P1-5. Falta comida de restaurante como campo léxico

Evidencia: A1 unidad 1 enseña 이거 주세요 y 밥을 먹고 있어요; A1 unidad 7 enseña 이거 먹어 보세요 y 김치를 먹어 봤어요; A2 usa 매운 음식, 김치 y 맛있어요 en ejemplos. No hay 식당, 메뉴, 주문, 계산, 물 한 잔 ni una conversación de pedir comida. La comida aparece como ejemplo suelto, no como situación.

Corrección: una unidad de comida y restaurante es un cambio grande. Para la ejecución inmediata, agregar a `supervivencia-1` la presentación 메뉴 주세요 y una conversación de pedido con 뭐 드릴까요. El precio se deja para `compras-1`, después de la lección de números. La unidad completa queda como GRANDE en el plan.

#### P1-6. La regla `sugerencia-eulkkayo` no la enseña ninguna lección

Evidencia: `packages/db/seeds/gramatica/a1/17-eulkkayo.json` existe con orden 14, pero ninguna lección de A1 enlaza `sugerencia-eulkkayo` como `reglaSlug`. El cruce de las 60 reglas contra las lecciones deja solo dos huérfanas: `sistema-hangul` (regla marco de A0) y `sugerencia-eulkkayo`.

Corrección: crear una lección de gramática corta en la unidad 5 de A1, con un ejercicio `gramatica` de tres preguntas. Detalle en A1-REGLA.

#### P1-7. A2 cubre lectura en 6 de 12 unidades

Evidencia: hay `lectura` en las unidades 6, 7, 8, 9, 10 y 11, y no hay en 0, 1, 2, 3, 4 y 5. La mitad del nivel no tiene un texto con preguntas, aunque el tipo ya existe y el contrato lo permite.

Corrección: agregar una lectura corta a cada una de las seis unidades que faltan. Detalle en A2-LECTURA.

### P2

#### P2-1. A2 no tiene conversación dentro de las lecciones estándar

Evidencia: las 24 lecciones estándar de A2 no tienen `conversacion`; la conversación vive solo en las lecciones `chat` y `llamada` de cada unidad. A1 sí tiene `conversacion` en sus lecciones estándar. No es un bloqueo porque chat y llamada cubren la práctica oral, pero rompe la consistencia de las seis fases.

Corrección: agregar una `conversacion` a `a2-rutina-1` y a `a2-tareas-2`. Detalle en A2-HABLA.

#### P2-2. Referencias "Recicla la lección anterior" que apuntan a otra unidad

Evidencia: `packages/db/seeds/lecciones/a1/unidad-4-tiempo.json:202` dice "Recicla la lección anterior" para 시간이 있어요, que se enseñó en la unidad 3. `packages/db/seeds/lecciones/a1/unidad-7-compras.json:208` dice lo mismo para 요리하는 것을 좋아해요, que se enseñó en la unidad 6.

Corrección: cambiar el texto a "Recicla la Unidad 3" y "Recicla la Unidad 6". Detalle en A1-REFERENCIAS.

#### P2-3. La prueba de nivel A0 no evalúa escucha ni pronunciación

Evidencia: `packages/db/seeds/lecciones/a0/unidad-9-prueba-nivel-a0.json` tiene un solo `test-mixto` con preguntas de lectura, escritura y vocabulario. No hay audio ni producción oral. Es coherente con el resto de A0, pero deja sin evaluar la pronunciación que la unidad 7 dice enseñar.

Corrección: si se agrega A0-HABLA, sumar a la prueba dos ejercicios `pronunciar` o `dictado`. No se cambia el `test-mixto` en esta corrida.

#### P2-4. No hay ordinales ni números por encima de 99

Evidencia: no aparece 첫째, 둘째 ni ninguno de los ordinales en A0, A1 o A2. Tampoco hay 백, 천, 만 como contenido enseñado; 천 y 만 solo aparecerían si se agrega A1-DINERO. La regla de hora y contadores no los necesita, pero el dinero y las fechas sí.

Corrección: incluir 천 y 만 en la tarea A1-DINERO y dejar los ordinales para una tarea posterior. No se agregan a la lección de números para no superar el límite de conceptos nuevos.

#### P2-5. A0 termina sin saludos ni frases de alta frecuencia

Evidencia: las 14 palabras de `unidad-8-primeras-palabras.json` son sustantivos (árbol, mar, manzana, cielo, persona, amigo, bolso, carne, cabeza, pierna, ojo, nariz, boca, país). No hay 네, 아니요, 감사합니다, 안녕하세요 ni perdón. La primera lección de A1 es la que introduce la supervivencia.

Corrección: no es un bloqueo porque A0 se define como introducción al hangul. Se propone para una revisión futura, no para esta corrida.

## 6. Caso concreto: números y hora

La progresión actual pide números en este orden:

1. A1 unidad 4, lección `tiempo-1` (`packages/db/seeds/lecciones/a1/unidad-4-tiempo.json`):
   - `:19` 지금 몇 시예요?
   - `:31` 두 시예요.
   - `:43` 세 시 반이에요.
   - `:55` 아홉 시에 만나요.
   - `:161` a `:179` el test vuelve a pedir 두 시, 세 시 반 y 아홉 시.
2. A1 unidad 7, lección `compras-1` (`packages/db/seeds/lecciones/a1/unidad-7-compras.json`):
   - `:19` 사과 두 개 주세요.
   - `:31` 커피 한 잔 주세요.
   - `:43` 학생 세 명이 있어요.
   - `:55` 책 한 권을 샀어요.
3. A1 prueba de nivel (`packages/db/seeds/lecciones/a1/unidad-99-prueba-nivel.json`):
   - `:71` evalúa 지금 몇 시예요.
   - `:129` evalúa 사과 두 개 주세요.
4. A2 unidad 7 (`packages/db/seeds/lecciones/a2/unidad-7-casa-y-tareas.json:262`): 두 시간 동안 공부했어요.
5. A2 unidad 9 (`packages/db/seeds/lecciones/a2/unidad-9-aniversarios.json`): `:20` 일 년, `:32` 두 달, `:71` 삼 년.
6. A2 unidad 11 (`packages/db/seeds/lecciones/a2/unidad-11-ocio-agradable.json:421`): 세 시지요.

Antes de la unidad 4 de A1 no hay ninguna presentación de números. La regla `hora-si-bun` explica la mezcla de sistemas en `packages/db/seeds/gramatica/a1/13-hora-si-bun.json:29`, pero la explica al mismo tiempo que enseña la hora. La regla `contadores-unidad` hace lo mismo en `packages/db/seeds/gramatica/a1/20-contadores.json:29`. La persona tiene que aprender tres cosas a la vez: qué número usar, cómo cambia antes de un contador y cómo se combina con 시 o 분.

El caso de dinero es paralelo. `supervivencia-1` enseña la pregunta 얼마예요 en `packages/db/seeds/lecciones/a1/unidad-1-supervivencia.json:445`, y `transporte-1` la reutiliza en `unidad-8-transporte.json:55`, pero la unidad de compras no enseña a decir 오천 원이에요. La pregunta queda sin respuesta posible.

La corrección mínima es una lección de números al inicio de la unidad 4 de A1, con los dos sistemas, las formas 한, 두, 세 y 네, y una nota de combinación (십일, 이십, 삼십, 열한, 열두). La hora y los contadores se limitan después a usar lo ya enseñado.

## 7. Lo que falta en A0, A1 y A2, y lo que queda fuera

### A0

Falta producción oral y auditiva de palabras, y la prueba no evalúa pronunciación. La introducción al hangul está completa en cobertura de letras y batchim, pero la unidad 7 no tiene ni un ejercicio de habla. También faltan saludos y fórmulas de cortesía, aunque el nivel se define como introducción al alfabeto.

### A1

Faltan números, dinero y fechas; falta familia como bloque; falta comprensión de lectura; falta comida de restaurante como situación; la regla `sugerencia-eulkkayo` no tiene lección. La hora y los contadores existen, pero se apoyan en contenido que no se enseñó antes.

### A2

Faltan fechas, dinero y familia; la lectura cubre 6 de 12 unidades temáticas; no hay conversación dentro de las lecciones estándar. Los números se usan en duraciones y aniversarios, así que dependen de la corrección de A1.

### Fuera de alcance

B1, B2, C1 y C2 no se auditaron. No se afirma nada sobre su contenido. Tampoco se auditó la interfaz, el audio, el modo chat, el modo llamada, el diario ni el reto semanal. La ruta `/numeros` figura en `AGENTS.md` y su implementación está en curso por el frente paralelo de esta corrida; no se verificó aquí.

## 8. Riesgos y lo que no se pudo verificar

- El sitio oficial del Instituto Rey Sejong en `sejonghakdang.org` está ocupado por una página de apuestas; no se pudo verificar el currículo oficial. `iksi.or.kr` no devolvió contenido.
- `topik.go.kr` no respondió. No se pudo confirmar el listado oficial de vocabulario ni la estructura exacta del examen.
- La licencia de reutilización del diccionario del NIKL no se vio en la página. Solo se usó para consultar formas, no para copiar definiciones.
- Los repositorios `jabborov/korean_vocabulary` y `DongsuKang/awesome-korean-learning` no declaran licencia. Se usaron solo para comparar alcance; no se copió contenido.
- La verificación de ortografía coreana se apoyó en Wiktionary para las formas de números y en el conocimiento del contenido existente. No se revisaron con un diccionario los 952 ejercicios de estos tres niveles.
- No se ejecutaron seeds ni pruebas. Las conclusiones son estáticas y se basan en los JSON versionados.
- No se verificó la calidad del audio ni la voz del navegador; solo la presencia o ausencia de ejercicios.
- El documento no propone dependencias nuevas ni cambios de esquema.
