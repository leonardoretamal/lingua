# Contenido y metodología

Cómo se enseña, cómo se estructura el curso y cómo se agrega contenido nuevo.
Se extrajo de `AGENTS.md` el 01/11/2026. Las reglas generales viven en `docs/agentes/`.

## Enfoque

Híbrido: input comprensible, producción guiada, repetición espaciada y práctica contextual. Nunca palabras aisladas, siempre frases completas. La app está pensada para alguien desde cero absoluto hasta nivel avanzado, así que ninguna lección puede asumir conocimiento previo.

La columna vertebral del temario y de la secuencia es el curso del Instituto Rey Sejong. Su material es KOGL tipo 4 y no se copia ni se adapta: el contenido de Lingua es propio.

## Meta diaria

- Por defecto: 5 minutos o 30 XP al día.
- Visible en el panel como barra de progreso.
- Al cumplirla, celebrar con animación y mensaje motivador.
- Configurable en Ajustes: 5, 10 o 15 minutos.

## Frases útiles de Supervivencia (A1)

| Español                       | Coreano                 |
| ----------------------------- | ----------------------- |
| ¿Dónde está el baño?          | 화장실이 어디예요?      |
| No entiendo                   | 이해가 안 돼요          |
| ¿Puedes repetir más despacio? | 천천히 다시 말해 주세요 |
| Estoy aprendiendo coreano     | 한국어를 배우고 있어요  |
| ¿Cuánto cuesta?               | 얼마예요?               |
| ¿Hablas inglés?               | 영어 할 줄 아세요?      |
| Soy de [país]                 | [나라]에서 왔어요       |
| Mucho gusto                   | 반갑습니다              |

## Contexto cultural

Tags de formalidad: [formal] 존댓말, [informal] 반말, [a un mayor], [a un amigo]. Tooltip al tocar el tag.

## Corrección con audio

Cuando la IA corrige un error, la corrección también se escucha con la voz del navegador.

## Gramática avanzada

1. Pestaña "Ver gramática" en cada lección (opcional): nombre, fórmula, 3 a 5 ejemplos con audio, excepciones, comparación con el español.
2. Pantalla /gramatica: índice buscable y filtrable por nivel CEFR.
3. Ejercicio "Construir oración": palabras sueltas más contexto, la persona construye la oración aplicando una regla, la IA evalúa si aplicó bien la regla y no solo el resultado.
4. Ejercicio "Detectar el error": frase con un error gramatical sutil, la persona lo identifica y corrige, la IA evalúa si acertó la regla.
5. Modo "Gramática profunda" (opt-in en Ajustes): ejemplos avanzados, etimología y comparaciones con inglés, chino y español. El desbloqueo de las reglas de /gramatica depende del nivel alcanzado en el curso, no de este interruptor.
6. Reto semanal de gramática (domingos): "Usa la regla X en 5 oraciones nuevas". La IA evalúa cada oración con feedback detallado.

## Progresión de niveles

| Nivel | TOPIK | Unidades estimadas | Lecciones por unidad (referencia, sin tope) |
| ----- | ----- | ------------------ | ------------------------------------------- |
| A0    | -     | 8                  | 3 a 8                                       |
| A1    | 1     | 8 a 10             | 5 a 7                                       |
| A2    | 2     | 8 a 10             | 5 a 7                                       |
| B1    | 3     | 10 a 12            | 5 a 7                                       |
| B2    | 4     | 10 a 12            | 5 a 7                                       |
| C1    | 5     | 12 a 15            | 6 a 8                                       |
| C2    | 6     | 12 a 15            | 6 a 8                                       |

No hay tope de lecciones por unidad ni de ejercicios por lección. La columna de lecciones es una referencia para planificar, no un límite: una unidad puede tener más lecciones si el tema lo pide, y agregar lecciones para cubrir gramática, destrezas o práctica siempre es válido. Lo que no se negocia es que el nivel cubra su currículo completo; si una unidad necesita diez lecciones para cubrir sus formas y sus destrezas, se hacen diez.

Los niveles son datos, no código. Toda la arquitectura (base de datos, XP, repaso, UI) escala hasta C2 sin refactor.

## Repaso espaciado

- Algoritmo SM-2 simplificado, tipo Anki.
- Campos de review_cards: easeFactor, interval, nextReview, repetitions, failureCount.
- Usar Temporal para todos los cálculos.
- Si quality es menor a 3, el repaso vuelve en 1 día.
- Los repasos del día se ordenan por failureCount descendente.
- En modo repaso, al fallar un ejercicio la IA explica el error concreto y el ejercicio se reencola hasta acertarlo (máximo 3 intentos).

## Gamificación

- XP por ejercicio: de 10 a 50 según dificultad.
- Racha diaria y "racha congelada" (2 por mes).
- Logros desbloqueables.
- Prohibido: monedas, tienda, vidas, leaderboards y avatar.

## Modo "solo escuchar"

Reproduce las frases en bucle con pausas. Usa Media Session API para la pantalla bloqueada.

## Diario en coreano

Una frase al día sobre el día de la persona. La IA la corrige. Tabla journal_entries. Una entrada por día UTC, con XP una sola vez y chat de aclaración persistente. El Diario está oculto de la interfaz por pedido de la usuaria: se llega solo por URL.

## Compartir progreso

Botón "Compartir mi progreso" con `next/og`. La imagen se genera en `/api/og/progreso` y requiere sesión.

## Tipos de ejercicios

1. Escuchar y elegir traducción.
2. Ver español y escribir coreano (IA).
3. Ver coreano y elegir español.
4. Ordenar palabras (Pragmatic Drag and Drop).
5. Pronunciar frase (STT).
6. Completar hueco (IA).
7. Conversación libre (IA, STT y TTS).
8. Emparejar pares (Pragmatic Drag and Drop).
9. Dictado (TTS y STT).
10. Test mixto (corrección local desde el 21/10/2026).
11. Construir oración.
12. Detectar el error.
13. Comprensión de lectura (texto coreano con preguntas de opción múltiple; corrección local).
14. Gramática: lección que enseña una regla y la comprueba con preguntas de opción múltiple (corrección local).
15. Llamada con IA: conversación por voz (la persona habla con STT y la IA responde con la voz del navegador) sobre un tema específico de la unidad; vive en lecciones tipo `llamada` (1 por unidad en A0 a C2, después de la lección de chat) y en la pantalla libre /llamada. La lección se aprueba con veredicto de la IA (70 o más) y cierra con `modo: "llamada"` en /api/progreso.

El enum de la base incluye además `highlighter` y `true-false`, agregados en la ronda del 20/10/2026, y el tipo `chat` para la lección de conversación guiada.

## Cómo crear una lección nueva

1. Definir la lección en JSON dentro de packages/db/seeds/lecciones/, agrupada por nivel y unidad.
2. Cada lección declara: curso, unidad, nivel CEFR, nivel TOPIK, dificultad, orden, tipo y título.
3. Cada lección incluye las 6 fases obligatorias:
   1. Presentación: frase nueva con audio, romanización, traducción.
   2. Reconocimiento: opción múltiple de escuchar y elegir.
   3. Escritura guiada: ver español y escribir coreano (evaluado con IA).
   4. Pronunciación: micrófono, STT, comparación con el objetivo.
   5. Práctica libre: mini conversación con IA.
   6. Test de lección: de 5 a 8 preguntas mixtas, 80 por ciento o más para aprobar.
4. Cada lección enlaza una sola regla gramatical nueva mediante lesson_grammar y puede mostrar la pestaña opcional "Ver gramática".
5. Límites pedagógicos: máximo 7 conceptos nuevos por lección, frases reutilizadas en lecciones posteriores, vocabulario nuevo que aparece al menos 3 veces en la misma unidad.
6. Validar el JSON con Zod (los payloads de ejercicios tienen esquemas en packages/db/src/validacion/payloads.ts) y ejecutar `pnpm db:seed`. Antes, `pnpm --filter @lingua/db validar:contenido`.
7. Verificar que ninguna frase quede aislada: toda palabra nueva vive dentro de una frase completa.
8. Las fases del reproductor se derivan del tipo de ejercicio con FASE_POR_TIPO en packages/config; no se guarda un campo de fase en la base.
9. La lección declara su intención pedagógica y su duración (migración 0013), y el nivel A1 no admite oraciones largas.

## Cómo crear una regla gramatical nueva

1. Crear el JSON de la regla en packages/db/seeds/gramatica/ con: nivel CEFR, slug, nombre, fórmula, de 3 a 5 ejemplos con audio, excepciones, comparación con el español y etimología opcional.
2. Validar con Zod y ejecutar `pnpm db:seed`.
3. Asociarla a las lecciones que la enseñan con lesson_grammar.
4. Comprobar que aparece en la pantalla /gramatica y que respeta el filtro por nivel CEFR.
5. Si la regla alimenta el modo "Gramática profunda", ampliar ejemplos, etimología y comparaciones con inglés, chino y español.
6. El desbloqueo de la regla en /gramatica depende del nivel alcanzado en el curso, no del interruptor de modo profundo.
