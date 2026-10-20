# Especificación de contenido de lecciones

Fecha: 20/10/2026. Esta especificación sale de la investigación de Busuu con REA y Playwright y manda para la reescritura de las 320 lecciones de Lingua.

## Lo que se observó en Busuu

- El curso se organiza en capítulos. Cada capítulo tiene entre 5 y 8 lecciones y termina con una prueba de control.
- Las lecciones tienen una sola intención: vocabulario, gramática, expresión oral, fluidez o prueba. No mezclan todos los objetivos en una sola pantalla.
- Cada tarjeta de lección muestra el tipo, la duración aproximada (por ejemplo, 2 min) y el progreso. Al abrir una lección terminada aparecen "Revisar mis competencias" y "Reiniciar la lección".
- El avance es lineal y visible por capítulo y por curso. El curso de coreano A2 aparece al 49 por ciento, con capítulos al 100 por ciento.
- El contenido nuevo se presenta en dosis cortas y se recicla en la misma unidad. La prueba de control evalúa el capítulo completo, no una sola lección.
- Las lecciones de gramática explican una regla y la aplican de inmediato. Las de expresión oral y fluidez practican lo ya visto.

## Mapeo a Lingua

| Busuu                              | Lingua                                           |
| ---------------------------------- | ------------------------------------------------ |
| Curso                              | `courses` con `targetLevel` CEFR                 |
| Capítulo                           | `units`                                          |
| Lección de vocabulario o gramática | `lessons.tipo = estandar` o `gramatica`          |
| Expresión oral                     | `lessons.tipo = chat` o `llamada`                |
| Fluidez                            | lección `estandar` de repaso dentro de la unidad |
| Prueba de control                  | `lessons.tipo = prueba-nivel` al final del nivel |

## Reglas por nivel

### A0, Introducción

- Solo jamo, sílabas y palabras. Prohibido pedir oraciones completas.
- 5 a 6 ítems nuevos por lección.
- 8 a 10 ejercicios por lección.
- Máximo 2 tipos de ejercicio nuevos por lección.
- Nada de `conversacion` ni `llamada` en A0.
- El test final usa solo palabras y sílabas de la lección.

### A1, Principiante

- Empieza con chunks de 2 a 4 palabras. Las oraciones completas aparecen desde la mitad del nivel.
- 5 a 7 ítems nuevos por lección.
- 10 a 12 ejercicios por lección.
- Una regla gramatical nueva por lección.
- `construir-oracion` y `detectar-error` solo en las últimas unidades del nivel.
- El test final combina reconocer, producir y corregir.

### A2, Elemental

- Oraciones completas y primeros textos cortos.
- 6 a 7 ítems nuevos por lección.
- 12 a 14 ejercicios por lección.
- Una regla gramatical nueva por lección.
- Lectura corta desde la segunda mitad del nivel.
- El test final incluye al menos una pregunta de producción escrita.

### B1 y B2, Intermedio

- 7 ítems nuevos por lección.
- 12 a 16 ejercicios por lección.
- Textos de 60 a 120 palabras en las lecciones de lectura.
- Una regla gramatical nueva por lección y reciclaje explícito de la anterior.
- El test final incluye lectura y producción.

### C1 y C2, Avanzado

- 7 a 8 ítems nuevos por lección.
- 14 a 16 ejercicios por lección.
- Textos de 120 a 220 palabras.
- Una regla gramatical nueva por lección, con excepciones y registro.
- El test final incluye lectura, producción y corrección de errores.

## Reglas transversales

1. Un título de lección no se repite en todo el curso.
2. Un ejercicio no se repite dentro de la misma lección ni en la lección siguiente.
3. Cada palabra nueva se recicla al menos 3 veces dentro de la unidad.
4. El test final solo usa contenido introducido en la lección o en lecciones anteriores.
5. Cada lección enlaza una sola regla gramatical nueva, salvo las lecciones de repaso.
6. Las presentaciones no superan 3 o 4 por lección y nunca van todas seguidas sin una comprobación.
7. Las opciones de opción múltiple tienen entre 2 y 4 alternativas y una sola correcta.
8. Las respuestas de `emparejar` tienen al menos 3 pares y no repiten el mismo par.
9. Los textos de `lectura` llevan preguntas cuya respuesta esté en el texto.
10. Los escenarios de `chat` y `llamada` corresponden a la unidad y al nivel, con 3 a 5 intercambios en A0 a A2 y 5 a 7 en B1 a C2.

## Plantillas de ejercicios

### A0

1. `presentacion` de 3 a 4 ítems.
2. `escuchar-elegir` de sílabas o palabras.
3. `leer-elegir` de sílabas o palabras.
4. `emparejar` de 3 o 4 pares.
5. `escribir-coreano` de una palabra.
6. `test-mixto` de 4 o 5 preguntas.

### A1

1. `presentacion` de 3 ítems.
2. `escuchar-elegir` y `leer-elegir`.
3. `emparejar`.
4. `completar-hueco`.
5. `escribir-coreano` de un chunk o frase corta.
6. `pronunciar` o `dictado` de una frase corta.
7. `test-mixto` de 5 o 6 preguntas.

### A2 en adelante

1. `presentacion` de 3 o 4 ítems.
2. Reconocimiento: `escuchar-elegir`, `leer-elegir`, `emparejar`.
3. Producción: `escribir-coreano`, `completar-hueco`, `construir-oracion`, `detectar-error`.
4. Voz: `pronunciar` o `dictado`.
5. Lectura cuando el nivel lo permite.
6. `test-mixto` de 5 a 8 preguntas.

## Validación obligatoria

El validador de contenido debe fallar si:

- Hay títulos o slugs repetidos.
- Un ejercicio de A0 contiene una oración con espacios.
- Una lección de A0 tiene `conversacion` o `llamada`.
- El test final tiene menos de 4 preguntas o preguntas con contenido ajeno.
- Hay opciones duplicadas o `indiceCorrecto` fuera de rango.
- Una lección estándar tiene menos de 6 ejercicios o más de 16.
- Una lección no tiene presentación o no tiene test final.
- Un `chat` o `llamada` no tiene tema, situación y apertura.

## Orden de reescritura

1. A0.
2. A1.
3. A2.
4. B1 y B2.
5. C1 y C2.

Se conservan los slugs existentes para no perder el progreso. Si una lección se elimina o se fusiona, se reporta y se limpia con Drizzle, nunca con SQL a mano.
