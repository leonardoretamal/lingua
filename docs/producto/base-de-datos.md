# Base de datos

Esquema, tablas y seeds de Lingua. Se extrajo de `AGENTS.md` el 01/11/2026.
Las reglas de acceso a datos viven en `docs/agentes/reglas-backend.md`.

## Stack de datos

Supabase (PostgreSQL) con Drizzle ORM. Sin SQL a mano y sin TypeORM. Las migraciones se generan con drizzle-kit y los seeds son JSON versionados en `packages/db/seeds`, validados con Zod.

## Tablas previstas

- users y sessions (Better Auth), más accounts y verifications.
- courses (sourceLanguage, targetLanguage, targetLevel).
- units (courseId, cefrLevel, topikLevel, orden, título, slug).
- lessons (unitId, cefrLevel, difficulty, orden, tipo, título).
- exercises (lessonId, cefrLevel, tipo, formality, payload JSONB).
- grammar_rules (cefrLevel, slug, name, formula, examples JSONB, exceptions JSONB, comparisonEs, comparisonEn, comparisonZh, advancedExamples JSONB, etymology); los campos de gramática profunda se agregaron el 21/09/2026 con la migración 0007.
- lesson_grammar (lessonId, grammarRuleId).
- user_progress (userId, lessonId, completed, score del mejor puntaje aprobado, xp).
- user_xp (userId, totalXp, level, streak, streakFreezes, streakFreezeMonth, lastPracticeDate, dailyGoalMinutes, deepGrammarMode, reminderEnabled, reminderHour, reminderTimezone, lastReminderSentAt, protectionPoints); `streak_freeze_month` se agregó en FASE 9 con la migración 0005 y `protection_points` el 21/12/2026 con la migración 0017.
- push_subscriptions (userId, endpoint único, p256dh, auth, expirationTime, userAgent), agregada en FASE 8 con la migración 0004.
- weekly_challenges con índice único (userId, weekStart), agregado en FASE 10 con la migración 0006.
- review_cards (userId, exerciseId, easeFactor, interval, nextReview, repetitions, failureCount).
- user_achievements, achievements, ai_logs.
- journal_entries (userId, content, correction, feedback, score, clarifications JSONB), con el chat de aclaración agregado el 21/09/2026 con la migración 0007.
- ai_cache (cache_key único, endpoint, provider, is_fallback, fallback_reason, response, expires_at), agregada en FASE 4 con la migración 0001.
- feature_flags, analytics_events.
- user_mistakes (errores persistentes), migración 0010, conectada al flujo de progreso y visible en `/repasos`.
- free_text_mistakes (respuestas abiertas falladas, como las del reto semanal): userId, texto normalizado, grammarRuleId opcional, origen (`reto`), estado (`pendiente` o `resuelto`), veces y deletedAt; restricción única por (userId, texto) e índice por (userId, estado). Migración 0016, se escribe al cerrar el reto y se cierra a mano desde `/repasos`.
- Migraciones 0013 (intención y duración en lecciones), 0014 (fuerza de vocabulario) y 0015 (plan de estudio, idempotencia y enum de ejercicios nuevos), aplicadas el 20/10/2026.
- Migraciones 0017 a 0021, aplicadas el 21/12/2026 en la base compartida y seguidas del seed: 0017 crea `chat_conversations`, `chat_messages`, `chat_daily_usage`, `chat_preferences`, `deep_grammar_practices`, `protection_point_movements`, `protected_weekends` y agrega `user_xp.protection_points`; 0018 crea `practice_days`; 0019 agrega `chat_conversations.resumen_hasta` y `chat_messages.clave_idempotencia`; 0020 agrega la restricción única por conversación y clave de idempotencia; 0021 agrega `practice_days.xp_ganado` y la tabla `lesson_evaluations`.
- `lesson_evaluations` guarda el veredicto que emiten `/api/chat` y `/api/llamada` tras evaluar con la IA (userId, lessonSlug, modo `chat` o `llamada`, puntaje, usedAt, expiresAt). `/api/progreso` exige `verificacionId`, consume una fila vigente y sin usar dentro de la transacción de cierre y usa su puntaje en lugar del que manda el cliente. `practice_days.xp_ganado` acumula el XP nuevo del día local para evaluar la misión diaria sin contar el XP histórico de `user_progress`.
- Chat: `chat_conversations` (userId, titulo, nivelCefr, proveedor, esfuerzo, resumen, resumenHasta, ultimoMensajeEn, deletedAt) con índice por usuario, borrado y último mensaje; `chat_messages` (conversationId, rol usuario/asistente/sistema, contenido, partes JSONB con los bloques de coreano, proveedor, modelo, esfuerzo, latenciaMs, tokensEntrada, tokensSalida, claveIdempotencia, cacheHit); `chat_daily_usage` (userId, fecha local, peticiones, tokens) con única por usuario y fecha; `chat_preferences` (userId como clave, tier, proveedor, esfuerzo). El borrado de conversaciones es lógico (`deleted_at`).
- Gramática profunda: `deep_grammar_practices` (userId, grammarRuleId, mejorPuntaje, intentos, xpOtorgado) con única por usuario y regla; el XP de 20 se otorga una sola vez por regla.
- Protección de racha: `protection_point_movements` (userId, motivo, puntos, clave, fechaLocal, saldoResultante) con clave única por persona; `protected_weekends` (userId, sabado, domingo, puntosGastados) con única por persona y sábado; `practice_days` (userId, fecha local) con única por persona y fecha.

Todas las tablas llevan id uuid, createdAt y updatedAt (salvo las de solo creación como `practice_days` o `protected_weekends`). Soft delete (deleted_at) en users, lessons, grammar_rules, journal_entries y ahora también en chat_conversations. Hard delete solo en logs secundarios (analytics_events y ai_logs viejos).

## Notas del esquema implementado

- Better Auth usa las tablas users, sessions, accounts y verifications. Los ids son uuid: Better Auth los genera con advanced.database.generateId.
- Se agregó user_achievements como tabla de unión de logros desbloqueados, necesaria para la FASE 5.
- El nombrado de columnas sigue literalmente la especificación original: por ejemplo orden y titulo en units y lessons, nombre, descripcion, habilitado y metadatos en feature_flags.
- El tipado de las tablas se consume desde `@lingua/db` con `db.query` para consultas relacionales.
- El nivel A0 se agregó al enum `nivel_cefr` con la migración 0008 (`ADD VALUE 'A0' BEFORE 'A1'`).
- El tipo de ejercicio `lectura` se agregó con la migración 0009.

## Seeds

- Versionados en JSON dentro de `packages/db/seeds/`.
- El script `seed.ts` lee los JSON, valida con Zod e inserta con Drizzle. Las banderas usan `onConflictDoUpdate` (el JSON es la fuente de verdad); los logros siguen con `onConflictDoNothing`.
- Comando: `pnpm db:seed`. Antes de sembrar, `pnpm --filter @lingua/db validar:contenido`.
- Tras la corrida de contenido del 21/12/2026 se completaron los ejemplos avanzados de la regla A1 `numeros-nativos-sino-coreanos` y se sembraron el contenido y la bandera `gramatica-profunda`; la base quedó con 187 reglas, 440 lecciones y 3.089 ejercicios.
- El seed agrupa las actualizaciones de ejercicios en lotes de 200 y el contenido completo tarda alrededor de 10 segundos.
- Contenido actual: banderas.json (feature flags), logros.json (7 logros con requisitos tipados en packages/db/src/validacion/logros.ts) y el contenido de los 7 niveles (A0 a C2) agrupado por curso, lecciones y gramática.
- El sembrador (`seed-contenido.ts`) es idempotente por slug y por orden de ejercicio, para no perder las tarjetas de repaso existentes.

## Estado del contenido

- 7 cursos (A0 a C2), 173 reglas gramaticales y 86 archivos de lecciones al cierre de la FASE 12.
- Reescritura del 20/10/2026: 320 lecciones y 2.429 ejercicios con la estructura de Busuu. El detalle está en `docs/busuu-benchmark.md`, `docs/duolingo-benchmark.md` y `docs/especificacion-contenido.md`.
- Al 20/10/2026 la base quedó con 399 lecciones y 2.508 ejercicios sembrados.
- Tras la auditoría de A0, A1 y A2 del 30/11/2026, la base quedó con 401 lecciones y 2.556 ejercicios (antes 399 y 2.508), repartidos en A0 con 34 lecciones y 253 ejercicios, A1 con 62 y 378, y A2 con 61 y 369. A1 suma la lección `numeros-1` en la unidad 4 y la lección de gramática de -(으)ㄹ까요? en la unidad 5, más la regla `numeros-nativos-sino-coreanos` y el cierre de los huecos de dinero, fechas, familia y lectura; A0 suma pronunciación, dictado y las presentaciones de 안녕하세요 y 감사합니다; A2 suma lecturas, fechas, dinero y conversación en las lecciones estándar. `validar:contenido` dio 3 niveles, 81 archivos, 157 lecciones y 1.000 ejercicios para A0, A1 y A2, y `test:seeds` y `test:niveles` pasaron.
- Al cierre de la primera tanda de la auditoría de C1 y C2, el 30/11/2026, el contenido versionado quedó con 7 cursos, 235 archivos, 430 lecciones, 2.936 ejercicios y 182 reglas gramaticales: A0 con 34 lecciones, 253 ejercicios y 10 reglas; A1 con 62, 378 y 27; A2 con 62, 384 y 25; B1 con 63, 413 y 26; B2 con 75, 528 y 35; C1 con 68, 507 y 30; y C2 con 66, 473 y 29. B2 sumó las unidades 9 y 10 y seis reglas, y C1 y C2 cerraron sus reglas huérfanas y reordenaron sus reglas.
- Al cierre de la segunda tanda, el 01/12/2026, el contenido versionado queda con 7 cursos, 235 archivos, 440 lecciones, 3.089 ejercicios y 187 reglas gramaticales: A0 con 34 lecciones, 253 ejercicios y 10 reglas; A1 con 62, 378 y 27; A2 con 62, 384 y 25; B1 con 63, 414 y 26; B2 con 76, 542 y 33; C1 con 73, 582 y 33; y C2 con 70, 536 y 33. Ningún nivel tiene reglas sin lección. B2 retiró tres reglas que duplicaban B1 y agregó `-았/었더니`; C1 retiró `-는데도` y sumó cuatro reglas de Sejong 5B; C2 sumó cuatro reglas de TOPIK 6 y ejercicios para ocho patrones que solo estaban en la pestaña de gramática. `validar:contenido` valida los siete niveles sin errores y el seed de esas filas está pendiente de ejecutar.
