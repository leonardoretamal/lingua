# AGENTS.md

Documento maestro del proyecto Lingua. Es la fuente de verdad y debe leerse completo al inicio de cada sesión de trabajo. Su cumplimiento se hereda automáticamente a cualquier prompt que lo referencie. El agente debe consultarlo antes de tocar código, cargar las skills relevantes según el stack detectado y aplicar únicamente las reglas condicionales activas.

## Lectura obligatoria

Antes de escribir, modificar o revisar cualquier UI, el agente DEBE leer `design.md`.

`design.md` es la única fuente de verdad del sistema de diseño visual de la app:

- Paleta oficial de los modos White y Black en formato HSL para shadcn/ui.
- Tokens semánticos de shadcn/ui.
- Variables CSS de `packages/ui/src/styles/globals.css`.
- Mapeo de Tailwind v4.
- Reglas de contraste, proporción y uso semántico.

Reglas no negociables:

1. Leer `design.md` siempre antes de tocar UI.
2. Usar solo tokens de shadcn y Tailwind (`bg-background`, `text-foreground`, `bg-primary`, etc.).
3. No hardcodear HEX ni colores arbitrarios.
4. Respetar el modo oscuro por clase `dark` en `<html>`.
5. Si falta un color, proponerlo y actualizar `design.md` y `globals.css` antes de usarlo.

## Qué es Lingua

Lingua es una app web tipo Busuu, en español neutro, que enseña idiomas desde cero hasta nivel avanzado. El primer idioma de destino es el coreano (A1 a C2, TOPIK 1 a 6) para hispanohablantes. La arquitectura es agnóstica del idioma de destino: coreano es el primero, pero la base permite agregar ingles y portugués sin refactor.

- Nombre: Lingua (latín: lengua o idioma).
- Sensación de marca: moderno, minimalista, acogedor, cercano. No corporativo.
- Usuaria objetivo: hispanohablante sin conocimiento previo de coreano, desde el celular (mobile-first).
- La usuaria principal ama la gramática. La pestaña "Ver gramática" y el modo "Gramática profunda" son features de primera clase.
- Meta del MVP: A1 con la Unidad 0 (El alfabeto coreano), la Unidad 1 (Supervivencia) y la Unidad 2 (Saludos), desplegado y compartido para recibir feedback real.

## Estado actual

Última actualización: 01/11/2026 (modo verde casi negro y Diario fuera de la interfaz).

- FASE 0 commiteada en 8f62495, FASE 1 en f4c5070, FASE 2 en 1f81e3a, FASE 3 en 2d38586, FASE 4 en fc9fc54, FASE 5 en 851faaf, FASE 6 en 21c9306, FASE 8 en 70dd67a, FASE 9 en 9ba7617 y FASE 10 en d27274e (FASE 7 con deploy hecho y verificación pendiente). El agente no ejecuta commit ni push de forma autónoma; al commitear cada fase, registrar el hash en esta sección. Los commits de FASE 8, 9 y 10 se hicieron con autorización explícita de la persona responsable, sin push, para acumular fases antes de gastar un deploy de Vercel.
- FASE 1 incluye: proyecto Supabase conectado, esquema Drizzle completo (20 tablas, más ai_cache en FASE 4), migración 0000 aplicada, seed de banderas, Better Auth con pantallas de inicio de sesión y registro, middleware de rutas, Error Boundary global, withErrorHandler, Toast, DialogoConfirmacion y helper isFeatureEnabled.
- FASE 2 incluye: layout principal con header, sidebar, navegación inferior móvil y footer; dashboard con racha, XP, meta diaria, próxima lección, repasos y gráfica de actividad; componentes EstadoCarga, EstadoVacio, EstadoError y EstadoExito; navegación con nuqs para el rango de la gráfica; animaciones con Motion en barras y estados.
- FASE 3 incluye: reproductor de lección con las 6 fases y pestaña "Ver gramática"; BotonAudio (TTS del navegador como respaldo provisional); EtiquetaFormalidad con tooltip; PanelGramatica; y ejercicios offline 1 (escuchar y elegir), 3 (leer y elegir), 4 (ordenar palabras, toque y arrastre con Pragmatic DnD) y 8 (emparejar, toque y arrastre). Los payloads se validan con Zod en packages/db/src/validacion/payloads.ts y las fases se derivan con FASE_POR_TIPO de packages/config.
- FASE 4 incluye: API Routes /api/correct, /api/converse, /api/stt, /api/tts y /api/ia/probar con validación Zod y withErrorHandler; cascada manual DeepSeek, Gemini y Groq con timeout de 8 segundos por proveedor; metadata por respuesta (provider, isFallback, fallbackReason, latencyMs, cacheHit); tabla ai_cache con migración 0001 y vigencia de 7 días; registro automático en ai_logs; EtiquetaProveedorIa (punto verde de DeepSeek y badges ámbar y naranja de respaldo); pantalla /ajustes con estado de integraciones y Probar conexión; rate limiting en memoria por usuario; y los ejercicios 2 (escribir coreano), 5 (pronunciar), 6 (completar hueco), 7 (conversación), 9 (dictado), 10 (test mixto), 11 (construir oración) y 12 (detectar error). El reproductor ya soporta los 14 tipos.
- Los ejercicios 2, 5, 6, 7, 9, 10, 11 y 12 se construyeron en FASE 4 junto con las API Routes de IA y voz, tal como se acordó con la persona responsable. El reproductor ya no omite tipos.
- FASE 5 incluye: persistencia de progreso en user_progress, XP por dificultad y puntaje (10 a 50), racha diaria con Temporal, SM-2 simplificado sobre review_cards (easeFactor, interval, repetitions, failureCount y nextReview), logros sembrados en seeds/logros.json y evaluados tras cada práctica, sesión de repaso en /repasos que sirve las tarjetas vencidas y las reprograma, pantalla /estadisticas con resumen, gráfica de 30 días y logros, pantalla /gramatica con búsqueda, filtro por nivel CEFR y paginación offset, y preferencias en Ajustes (meta diaria de 5, 10 o 15 minutos y modo Gramática profunda).
- Decisiones de la FASE 5: el XP de una lección se otorga solo la primera vez que se completa (repetirla no toca user_progress, para no distorsionar el XP diario ni la gráfica); los repasos reprograman SM-2 y mantienen la racha pero no otorgan XP, porque el XP diario se calcula desde user_progress (si se quiere registrar ese XP, se propone una tabla de eventos en una fase futura); el logro de repaso cuenta tarjetas con repetitions >= 2 o failureCount >= 1, es decir un repaso efectivo y no la creación de la tarjeta; y la calidad SM-2 se deriva del puntaje (0 a 5) con recaída a intervalo 1 cuando es menor a 3.
- Cambio de cascada de IA (18/09/2026, autorizado por la persona responsable): NVIDIA NIM con Nemotron 3 Super 120B pasa a proveedor primario (capa gratuita, 40 solicitudes por minuto) y Vercel AI Gateway queda como último respaldo con el modelo gratuito Ling 3.0 Flash Sante. Motivo: DeepSeek V4.1 Flash no está incluido en el plan gratuito de Vercel y NVIDIA no ofrece DeepSeek V4.1 gratis (su deepseek-v4-flash-0731 se retira el 21/09/2026). Se agregó NVIDIA_API_KEY, los proveedores 'nvidia' y 'ling' al tipo y al enum proveedor_ia (migración 0003) y la EtiquetaProveedorIa pasó a cuatro colores.
- FASE 6 incluye: curso coreano-a1 con la Unidad 0 (Supervivencia, 2 lecciones) y la Unidad 1 (Saludos, 5 lecciones), 7 reglas gramaticales A1 y el sembrador de contenido (packages/db/src/seed-contenido.ts con esquemas Zod en validacion/contenido.ts, idempotente por slug y por orden de ejercicio para no perder las tarjetas de repaso existentes). Decisiones de contenido: cada lección cubre las 6 fases, enlaza una sola regla nueva y cierra con un test de 5 a 6 preguntas; el audio usa la cadena TTS con respaldo del navegador hasta que llegue el Worker en FASE 7.
- FASE 7 (deploy MVP) al 18/09/2026: app desplegada en Vercel, proyecto `leonardoretamals-projects/lingua-learn`, Root Directory `apps/web`, Node 24, repo GitHub conectado y SSO de Vercel desactivado para que el link sea público. Dominio: https://lingua-learn-lang.vercel.app (registrado como dominio del proyecto en Production, por lo que sigue el último despliegue de cada push). Variables de producción en Vercel (secretas): DATABASE_URL en el pooler de transacción de Supabase (6543), BETTER_AUTH_SECRET, BETTER_AUTH_URL con el dominio de producción, las claves de IA y las públicas de Supabase. Los deploys por CLI deben correr desde la raíz del repo (`vercel --prod`); desde apps/web Vercel no ve el workspace pnpm y usa npm. El build de Vercel necesita las variables declaradas en `globalEnv` de turbo.json. El TTS quedó con Gemini directo desde /api/tts porque las dos vías de Cloudflare están caídas (Edge TTS con 400 desde el 07/09 y Workers AI MeloTTS con 3043 crónico desde julio); los Workers `lingua-tts` y `lingua-tts-ai` quedaron sin uso y se pueden borrar del dashboard. Pendiente: verificación del flujo completo en producción con Chrome DevTools MCP, limpieza de datos de prueba y compartir el link.
- Progresión por niveles: el panel es un mapa de recorrido (`obtenerMapaCurso` en apps/web/lib/panel.ts) con las unidades del curso y sus lecciones como nodos. Cada lección tiene estado completada (se puede repetir), actual o bloqueada; la lección N+1 se desbloquea al completar la N, dentro del nivel. Al final de cada nivel va una lección con `tipo: "prueba-nivel"` (nodo con trofeo) que se desbloquea al completar todas las lecciones normales del nivel y se aprueba con 80 o más. Hoy la prueba de nivel A1 es un test mixto fijo de 13 preguntas que cubre alfabeto, supervivencia y saludos; generar las preguntas al vuelo con IA quedó como paso posterior. Las métricas (racha, XP, meta diaria y la gráfica) se movieron del panel a /estadisticas; el panel quedó solo con el mapa.
- FASE 8 (PWA y push) al 19/09/2026: service worker con Serwist (`@serwist/next`, `serwist` y `@serwist/cli` 9.5.12) en lugar de @ducanh2912/next-pwa, porque el README de next-pwa pide migrar a Serwist por falta de mantenimiento; la persona responsable aprobó el cambio. `app/sw.ts` precachea con `defaultCache` más una regla `NetworkOnly` para `/api/**` (nunca cachea respuestas autenticadas), con `cacheOnNavigation` en false, `skipWaiting` y `clientsClaim`, y fallback de documento a `/~offline`. El registro está deshabilitado en desarrollo (`disable: NODE_ENV === 'development'`), así que la verificación PWA y de push se hace con `pnpm build` + `next start` o en producción. Manifest con `app/manifest.ts` (start_url `/panel`, tema `#15803D`), íconos de marca en `apps/web/public/icons` (192, 512, maskable 512 y apple-touch 180) y `app/icon.svg` pasa al verde de marca. Push con VAPID (`web-push`): tabla `push_subscriptions` (migración 0004) y campos de recordatorio en `user_xp` (`reminder_enabled` true, `reminder_hour` 9, `reminder_timezone` America/Lima, `last_reminder_sent_at`). Rutas `/api/push/suscribir`, `/api/push/desuscribir` y `/api/push/preferencias` con sesión, Zod y rate limit; UI en Ajustes (`preferencias-recordatorio.tsx`) con permiso del navegador, alta y baja de la suscripción y selector de hora, detrás de la bandera `notificaciones-push`. El envío corre en `/api/cron/recordatorios` (runtime Node, `dynamic force-dynamic`) protegido con `Authorization: Bearer $CRON_SECRET`: agrupa por usuario, compara la hora local con `Temporal` y su zona IANA, envía una vez al día por usuario y poda las suscripciones que devuelven 404/410. Decisión de scheduling aprobada: como el plan Hobby de Vercel solo permite un cron diario en UTC con precisión de ±59 min (una expresión horaria falla el deploy), el disparo horario lo hará un programador externo gratuito (cron-job.org) llamando la ruta con el secreto, en vez del cron de Vercel del roadmap. El subject de VAPID debe ser https o mailto; en local BETTER_AUTH_URL es http, así que `lib/push.ts` cae a `https://lingua-learn-lang.vercel.app`.
- FASE 9 (engagement) al 19/09/2026: racha congelada automática (2 por mes) con `user_xp.streak_freeze_month` y `streak_freezes` (migración 0005); `actualizarXpYRacha` recarga las congeladas al cambiar de mes y, ante un hueco de días, consume las necesarias (`diferencia - 1`) si alcanzan y mantiene la racha; la respuesta de progreso incluye `congeladaUsada` y hay tarjeta propia en `/estadisticas`. Diario `GET/POST /api/journal` y `DELETE /api/journal/[id]` con corrección por IA (prompt `promptCorreccionDiario`, tabla `journal_entries`), una entrada por día UTC que otorga XP una sola vez (aunque se borre y reescriba), historial con paginación cursor-based y página `/diario`. Compartir progreso con `/api/og/progreso` usando el `ImageResponse` de `next/og` (sin dependencia nueva): imagen autenticada en español con racha, XP, nivel y lecciones, y botón con Web Share API o descarga. Banderas `diario` y `compartir-progreso` habilitadas.
- FASE 10 (modo audio y retos) al 19/09/2026: modo solo escuchar en `/audio`, que reúne las frases de una lección (`lib/audio-frases.ts`: presentación, pronunciar, dictado, escuchar-elegir, emparejar y ejemplos de la gramática) y las reproduce en bucle con pausa configurable (3, 5 u 8 segundos), prefetch de la siguiente frase y Media Session API (`play`, `pause`, `previoustrack`, `nexttrack`) con limpieza de handlers al desmontar. Usa `/api/tts` con respaldo de `speechSynthesis`; las letras sueltas del alfabeto se saltan el TTS (Gemini no las sintetiza) y habla el navegador. Reto semanal `GET/POST /api/weekly-challenge` sobre `weekly_challenges` (índice único usuario + semana, migración 0006): cada lunes UTC se elige una regla A1 rotada por semana, la persona escribe 5 oraciones y la IA evalúa oración por oración si aplicó la regla (`promptReto`); otorga XP una vez y la página `/reto` está disponible toda la semana con énfasis el domingo. Banderas `modo-audio` y `reto-semanal` habilitadas. El seed de banderas pasó a `onConflictDoUpdate` para que el JSON sea la fuente de verdad.
- Ronda de feedback 21/09/2026 (antes de FASE 11, migración 0007): chat de aclaración persistente en el diario (`journal_entries.clarifications`), botón "No estoy de acuerdo" que re-evalúa con IA en ejercicios corregidos por IA y de voz (`/api/refutar` y `promptRefutacion`), fix del comparador de ordenar palabras que unía `아이` como `아 이`, opciones barajadas en opción múltiple, test mixto y emparejar (dos columnas independientes), auto-detención de la grabación por silencio, "Siguiente lección" en la pantalla de completado, contador "Respondidas X de N" en el test mixto, etiqueta "Escucha y elige la transcripción" y modo inverso `direccion: "es-ko"` (enunciado en español, opciones en coreano), fix del batchim (`ㅂ + ㅏ + ㅂ`), pista de traducción y audio automático en dictado, y gramática profunda visible con contenido nuevo (badge, ejemplos avanzados, comparación con inglés y chino en las 11 reglas A1). Además se desactivó el razonamiento de Nemotron (`chat_template_kwargs.enable_thinking = false`) para bajar la latencia.
- FASE 11 (DevOps) al 22/09/2026: Sentry integrado con `@sentry/nextjs@10.75.2` (`instrumentation.ts`, `sentry.server.config.ts`, `sentry.edge.config.ts`, `instrumentation-client.ts` y `withSentryConfig` en `next.config.ts`, importado de `@sentry/nextjs/config`); captura errores desde `withErrorHandler` (con tag `traceId`), `app/error.tsx` y `app/global-error.tsx`; degrada limpio sin DSN. Cuenta del proyecto: organización `lingua-22`, proyecto `lingua-web`, región US; el plan Developer es gratis para siempre. Analytics ligero: helper `apps/web/lib/analytics.ts` con catálogo Zod, `registrarEvento` y bandera `analytics` (habilitada), ruta `/api/analytics` para eventos del cliente (`audio_iniciado` con `navigator.sendBeacon`) y eventos de servidor en progreso, diario, reto y preferencias más `databaseHooks` de Better Auth para `registro` e `inicio_sesion`. Playwright: `@playwright/test@1.63.0`, `apps/web/playwright.config.ts` con `webServer` que reutiliza `pnpm dev`, `storageState` de un usuario E2E fijo y 7 tests en `apps/web/e2e` (registro, panel, lección, diario `@ia`, repasos, gramática y navegación); se corren a demanda con `pnpm test:e2e` (sin E2E en CI). CI con GitHub Actions (`.github/workflows/ci.yml`): job de calidad (typecheck, lint, format) y job de build con variables de relleno, en push a main y pull requests. Decisiones: los E2E usan el MISMO Supabase de producción (usuario de prueba con limpieza pendiente) y se ejecutan a demanda, no en cada push.
- FASE 12 (reorientada a "Coreano excelente") en curso desde el 22/09/2026. La persona responsable pidió foco total en coreano (inglés, portugués, panel de admin, export/import y certificados quedan a futuro) y trabajar por fases sin detenerse a confirmar entre incrementos: Fase 1 = todo A1 y A2, Fase 2 = todo B1 y B2, Fase 3 = todo C1 y C2. Columna vertebral: el curso del Instituto Rey Sejong como referencia de temario y secuencia (su material es KOGL tipo 4, no se copia ni adapta: el contenido es propio). La app es para alguien desde cero absoluto hasta pro, así que ninguna feature puede asumir conocimiento previo. Progreso al 22/09/2026: la Fase 1 quedó completa con A1 (11 unidades más su prueba, 32 lecciones) y A2 (11 unidades más su prueba, 25 lecciones), en total 57 lecciones y 54 reglas gramaticales, cubriendo Sejong Intro, 1A, 1B, 2A y 2B; el sembrador (`seed-contenido.ts`) lee seeds por nivel y el panel muestra el primer curso con lecciones pendientes, así que al terminar A1 aparece A2; el reto semanal ya no propone reglas que la persona no aprendió (se bloquea con un mensaje amable hasta completar la primera lección con gramática); y se corrigió el audio doble (Gemini y la voz del navegador sonaban a la vez por una carrera entre reproducciones). Pendiente de la Fase 1: nada; siguen la Fase 2 (B1 y B2) y la Fase 3 (C1 y C2).
- Reestructura 23/09/2026 (feedback de la usuaria): la Unidad 0 de alfabeto se separó de A1 a un nivel propio **A0 "Introducción"** (valor nuevo en el enum `nivel_cefr`, migración 0008, `ADD VALUE 'A0' BEFORE 'A1'`), tan extenso como un nivel de idioma: 8 unidades y 24 lecciones de hangul, más una lección de gramática y su prueba de nivel, con 10 reglas gramaticales propias movidas y ampliadas (`gramatica/a0/`, `lecciones/a0/`). A1 quedó con 11 unidades y 27 lecciones (sin el alfabeto) y las pruebas de A0, A1 y A2 se reescribieron para cubrir TODO el nivel y quedar siempre al final (la de A1 tenía `orden: 9`, que la metía antes de las unidades 10 y 11, y su desbloqueo se calculaba por unidad, así que la prueba quedaba inalcanzable). El panel pasó a `obtenerMapaNiveles`: muestra todos los niveles (A0 a C2, los futuros como "Próximamente") con sus unidades y lecciones, plegables, con el nivel actual destacado; la prueba de nivel se desbloquea al completar todas las lecciones normales del nivel. Rediseño del panel con nodos circulares por estado, cabecera de unidad con progreso y anillo en el nivel actual, sin dependencias nuevas. Repaso adaptativo: en modo repaso, al fallar un ejercicio la IA explica el error concreto (`/api/repaso/diagnostico`, `promptDiagnosticoRepaso`) y el ejercicio se reencola hasta acertarlo (máximo 3 intentos), con resumen de lo practicado al terminar. Se mejoró la presentación de las notas de pronunciación (bloque destacado) tras el reporte de que la pregunta 4 de "Las vocales" no se había enseñado. Verificado con Playwright: panel multinivel (escritorio y 390x600), nota de presentación, repaso con diagnóstico y reencolado, /gramatica con las reglas A0 y /audio con la lección actual. La unidad huérfana `alfabeto-coreano` de A1 se borró con un script Drizzle temporal (el sembrador no elimina unidades ausentes del JSON).
- Cierre de FASE 12 al 24/09/2026: se completaron B1, B2, C1 y C2 con la línea del Instituto Rey Sejong (3A/3B, 4A/4B, 5A/5B, 6A/6B) y las listas de TOPIK 3 a 6. Cada nivel tiene curso (`coreano-b1` a `coreano-c2`), 12 unidades, 25 lecciones, prueba de nivel y entre 27 y 29 reglas; en total, 7 cursos, 173 reglas y 86 archivos de lecciones (A0 a C2). Se agregó el tipo de ejercicio `lectura` (comprensión de lectura, corrección local) con migración 0009, y la línea vertical del recorrido del panel se quitó por pedido de la usuaria. Verificado con Playwright: el panel muestra de A0 a C2 sin niveles "Próximamente" y las lecciones de cada nivel cargan sin errores de consola.
- Feedback de la primera usuaria (18/09/2026), aplicado de inmediato: la primera lección era "Frases de emergencia" y asumía lectura de hangul, demasiado avanzada para alguien sin base. Se reestructuró A1 a 13 lecciones: Unidad 0 "El alfabeto coreano" (5 lecciones: vocales, consonantes, formar sílabas, batchim y primeras palabras), Unidad 1 "Supervivencia" (3 lecciones) y Unidad 2 "Saludos" (5 lecciones). Además se agregó la pantalla /alfabeto con las 47 letras del hangul (vocales básicas, derivadas, 7 diptongos compuestos, 19 consonantes y 7 batchim) con romanización, nota de pronunciación, ejemplo con audio y badge del motor de voz; Repasos y Alfabeto pasaron al navbar; el icono de ojo para mostrar u ocultar la contraseña se agregó a los formularios de sesión; y /api/tts expone `X-Proveedor-Tts` para que el BotonAudio muestre si habla Gemini o la voz del navegador. Las letras conservan su carácter original del hangul y cuando Gemini no puede leerlas (no sintetiza un carácter suelto ni con la cuota agotada) habla el navegador. El contenido nuevo se sembró con `pnpm db:seed` y se verificó en producción: registro con correo de yopmail sin captcha ni verificación, panel con "Las vocales" como próxima lección y audio funcionando.
- Verificación FASE 9 y 10 (19/09/2026): pnpm typecheck, pnpm lint y pnpm build pasan. Con Chrome DevTools MCP sobre `pnpm dev` se recorrió: el diario (frase escrita en coreano, corrección con score 100 y feedback, XP y racha otorgados, borrado con confirmación y reescritura sin volver a otorgar XP), la racha congelada (forzando un hueco de 2 días se consumió 1 congelada, la racha se mantuvo en 3 y se desbloqueó el logro Racha de tres; la tarjeta quedó en 1 de 2), compartir progreso (`/api/og/progreso` devuelve image/png de 41 KB y el botón está presente), el modo audio (página con selector de lección, bucle que avanza solo, anterior/siguiente, pausa configurable, Media Session con metadata y respaldo de voz del navegador) y el reto semanal (regla A1 rotada, 5 oraciones evaluadas con feedback por oración, puntaje 100 y +40 XP, estado completado persistente). Nota de la verificación: el TTS de Gemini devolvió 503 (cuota agotada en la sesión), así que el modo audio usó el respaldo `speechSynthesis`; las letras sueltas del alfabeto se saltan el TTS. El reencender el servidor de desarrollo con `.next` limpio evitó un error de hidratación causado por un compilado o service worker viejo, no por el código. Pendiente: verificar en producción tras el deploy y la prueba manual con micrófono real.
- Verificación FASE 8 (19/09/2026): pnpm typecheck, pnpm lint y pnpm build pasan; el build genera `apps/web/public/sw.js` (ignorado en git). Como Serwist está deshabilitado en `pnpm dev`, la verificación PWA y de push se hizo con `pnpm build` + `pnpm start` (modo producción en localhost, contexto seguro) y Chrome DevTools MCP: `/manifest.webmanifest` 200 con los tres íconos y `/icons/*` 200; service worker `activated` y controlando la página, manifest enlazado y `apple-touch-icon` presente; en Ajustes la tarjeta "Recordatorio diario" arranca en Desactivado (la bandera `notificaciones-push` y la ausencia de suscripción), y al activar se crea la suscripción de FCM, se guarda en `push_subscriptions` y la hora y zona en `user_xp` (hora 16, America/Santiago). El cron `/api/cron/recordatorios` responde 401 sin token y 200 con el secreto; a la primera llamada `{"usuarios":1,"enviados":1,"eliminados":0}` y el service worker recibió el push (`registration.getNotifications()` devolvió la notificación con título "Lingua" y el cuerpo personalizado); una segunda llamada en la misma hora devolvió 0 (idempotencia por `last_reminder_sent_at`); el clic en la notificación abrió `/panel` (handler notificationclick). Al desactivar, la suscripción local se borra y `/api/push/desuscribir` responde 200. La poda se verificó forzando una suscripción con claves reales y un endpoint https que devuelve 404: `{"enviados":1,"eliminados":1}`. Para conceder el permiso de notificaciones sin poder tocar el diálogo nativo se pre-cargó la excepción en el perfil de Chrome de verificación y se restauró al terminar. Usuarios de prueba (prueba-fase8@yopmail.com y prueba-fase8b@yopmail.com) eliminados con sus datos en cascada. Captura en /tmp/opencode/lingua-fase8. Pendiente: verificar en producción tras el deploy y configurar el programador externo cron-job.org (GET a la ruta con `Authorization: Bearer $CRON_SECRET` cada hora).
- Verificación FASE 7 (18/09/2026): pnpm typecheck, pnpm lint y pnpm build pasan. Con Chrome DevTools MCP se recorrió producción (https://lingua-learn-lang.vercel.app): registro, lección supervivencia-1 completa (13 ejercicios, con corrección por IA, conversación de dos turnos, STT real con el dispositivo de audio falso de Chrome y test mixto final), TTS de Gemini desde /api/tts verificado en la red (audio/wav), +80 XP, racha de 1 día, 10 tarjetas programadas para repaso, logro Primera lección, panel con meta diaria cumplida, /estadisticas, /gramatica con las 7 reglas y candado de nivel, /repasos con estado vacío y /ajustes con Gemini TTS configurado. Sin errores de consola ni respuestas inesperadas. La lección cerró en 80/100 porque los dos ejercicios de voz puntúan bajo con el audio sintético (el umbral de aprobación es 80). Capturas en /tmp/opencode/lingua-fase7. Los usuarios de prueba (prueba-fase7@lingua.test y prueba-fase7-prod@lingua.test) se eliminaron con sus datos en cascada.
- Verificación FASE 6: pnpm typecheck, pnpm lint y pnpm build pasan. Con Chrome DevTools MCP se completó la lección supervivencia-1 de punta a punta (13 ejercicios, incluidos voz con el dispositivo de audio falso de Chrome, conversación y test mixto) y se recorrieron las demás lecciones comprobando su primera pantalla y la pestaña Ver gramática; /gramatica muestra las 7 reglas con búsqueda, filtro y candado de nivel. La verificación descubrió y corrigió cuatro fallos: el comparador de ordenar-palabras no ignoraba la puntuación final, el ref de montaje del hook de transcripción quedaba en falso con StrictMode (el botón de micrófono se trababa en "Transcribiendo..."), las presentaciones sin Comprobar generaban tarjetas de repaso falladas y el logro Primer repaso se desbloqueaba con la primera programación (se agregó reviewCount con la migración 0002). Capturas en /tmp/opencode/lingua-fase6.
- Verificación FASE 5: pnpm typecheck, pnpm lint y pnpm build pasan. Con Chrome DevTools MCP se completó una lección (100 XP, racha 1, nivel 2, 2 tarjetas programadas y logros Primera lección y Cien XP), se venció una tarjeta desde la base para probar /repasos (una respuesta correcta y una fallada: intervalo 6 con easeFactor 2.7 e intervalo 1 con failureCount 1), se verificó /estadisticas (3 de 7 logros), /gramatica (paginación de 2 páginas, búsqueda, filtro por nivel y candado de B1 o superior sin modo profundo) y Ajustes (meta diaria de 10 minutos y gramática profunda activada; el diálogo de regla pasó de ocultar a mostrar Origen). Sin errores de consola ni respuestas inesperadas; capturas en /tmp/opencode/lingua-fase5.
- Verificación FASE 4: pnpm typecheck, pnpm lint y pnpm build pasan. Con Chrome DevTools MCP se recorrió la lección escrita completa (presentación, escribir coreano, completar hueco, construir oración, detectar error con ruta de error y reintento, conversación, test mixto y escuchar y elegir) con llamadas reales a los proveedores y puntaje final 100. También se probó /ajustes con Probar conexión en los tres proveedores, la caché (segunda llamada idéntica servida desde ai_cache con latencyMs 0), /api/stt contra Cohere con un WAV sintético (200 y texto devuelto) y /api/tts sin VOICECAFE_TTS_URL (503 con respaldo a speechSynthesis). Capturas en escritorio y móvil guardadas en /tmp/opencode/lingua-fase4.
- Estado real de los proveedores durante la verificación: DeepSeek V4.1 Flash vía Vercel AI Gateway rechaza las llamadas con "AI Gateway requires a valid credit card on file to service requests"; la cuenta de Vercel debe registrar una tarjeta para desbloquear los créditos gratuitos. Gemini respondió como respaldo con gemini-3.6-flash (gemini-2.5-flash quedó retirado para cuentas nuevas) y Groq respondió en las pruebas de conexión con openai/gpt-oss-120b. El badge "Respaldo: Gemini" se vio en la UI; el de Groq queda cubierto por el mismo componente.
- Ajustes de compatibilidad con proveedores en generateObject: providerOptions google.thinkingConfig.thinkingLevel = minimal y groq.structuredOutputs = false; los prompts de sistema piden explícitamente un objeto JSON porque el modo json_object de Groq lo exige.
- La grabación con micrófono no se pudo verificar de punta a punta con el MCP: el permiso del navegador queda en prompt y el MCP no puede aceptarlo. Queda pendiente una prueba manual con micrófono de la lección de voz (pronunciar y dictado), que ya usa /api/stt con respaldo a Web Speech API.
- Las variables de Sentry y VAPID siguen opcionales; las claves de IA son obligatorias para las rutas que las usan (obtenerVariableIaRequerida) y su ausencia responde 503 con mensaje amable.
- Verificación FASE 3 (histórico): se recorrió la lección offline completa y se usó una lección temporal con frases de supervivencia del contrato, eliminada al terminar junto con el usuario de prueba. La prueba de arrastre se hizo con toques (equivalentes móviles) porque el arrastre nativo de Pragmatic DnD no se puede simular con los eventos del MCP.
- Corrección surgida de la verificación de FASE 3: el middleware solo protege /panel y /lecciones, y las páginas de inicio de sesión y registro validan la sesión real antes de redirigir a /. Con el esquema anterior, una cookie vencida dejaba a la persona atrapada en /.
- Entorno: el archivo .env vive en la raíz del repo y apps/web/.env.local es un enlace simbólico a ../../.env (es el mismo archivo, no una copia); los scripts de packages/db lo cargan con process.loadEnvFile. El MCP de Playwright está declarado en opencode.json y abre su propio Chromium dentro de WSL, visible como ventana en Windows por WSLg (ver "MCP de Playwright" en Verificación): la app se abre con http://localhost:3000, que es el BETTER_AUTH_URL real.
- El repo real vive en /home/b0nfire/dev/lingua dentro de WSL2. El prompt original mencionaba ~/proyectos/lingua; rige la ruta real.
- Librerías instaladas con autorización: el SDK de IA (ai, @ai-sdk/deepseek, @ai-sdk/google y @ai-sdk/groq) en FASE 4; @serwist/next, serwist, @serwist/cli, web-push y @types/web-push en FASE 8 (@ducanh2912/next-pwa quedó descartado); en FASE 9 se usó `next/og` (ImageResponse integrado) en vez de instalar @vercel/og; y en FASE 11 @sentry/nextjs y @playwright/test.
- Audio y pronunciación (01/10/2026, issues #6 y #7): la reproducción usa solo la voz del navegador (`speechSynthesis`) en lecciones, modo audio y alfabeto; se retiró Gemini TTS del cliente (el helper `sintetizarAudio` y la elección de motor) y el badge del motor de voz ahora indica siempre "Voz del navegador". La ruta `/api/tts` sigue en el código pero el cliente no la consume. La comparación de pronunciación de los ejercicios de voz dejó de ser literal: un módulo nuevo (`apps/web/lib/voz/comparacion.ts`) descompone el Hangul en jamo, agrupa sonidos que se confunden (aspiradas o tensas, vocales fusionadas, neutralización del batchim) y aprueba desde 70 de similitud; además, al repetir la grabación se conserva la mejor transcripción de todos los intentos. Los casos de prueba quedaron documentados en `apps/web/lib/voz/casos-pronunciacion.ts` y se ejecutan con `pnpm --filter @lingua/web test:pronunciacion` (sin dependencias nuevas).
- Modo Verde y Diario (01/11/2026): el tema Verde pasó a una base casi negra con acentos verdes (`background` #090B0A y `primary` #4EA66A) porque tanto verde fatigaba la vista de la usuaria, y el Diario se ocultó de toda la interfaz, tanto en la barra de escritorio como en la barra inferior móvil, conservando la ruta `/diario`, la API y la bandera `diario` para acceso por URL.

## Pendientes

Estado al 22/09/2026. Lo que falta para cerrar el MVP y las fases 8 a 11. Cada punto indica si depende de la persona responsable o del agente.

- [ ] Cargar las variables de Sentry en Vercel (responsable): `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`, `SENTRY_ORG=lingua-22` y `SENTRY_PROJECT=lingua-web` en Production, y redeployar. Sin el auth token el build compila igual pero no sube source maps.
- [ ] Verificar en producción la captura de errores de Sentry y los eventos de analytics (responsable o agente).
- [x] Borrar los datos de prueba de los E2E en el Supabase compartido (ejecutado el 22/09/2026 en la Etapa 0 de la FASE 12): se borraron 5 cuentas, `usuario-e2e@lingua.test`, tres `e2e-registro-*@yopmail.com` y `prueba-fase9@yopmail.com` (residuo de la verificación de la FASE 9). El borrado en cascada dejó `analytics_events` y `ai_logs` con `user_id` null, como estaba previsto. Queda verificado que no quedan candidatos con esos patrones de correo.
- [ ] Configurar el programador externo cron-job.org para el recordatorio push horario (responsable). Crear una cuenta gratis y llamar cada hora `GET https://lingua-learn-lang.vercel.app/api/cron/recordatorios` con la cabecera `Authorization: Bearer $CRON_SECRET`. Sin esto el push funciona, pero el recordatorio diario no se dispara solo, porque el plan Hobby de Vercel no permite cron por hora.
- [ ] Recorrer en producción las fases 9 y 10 con el MCP de Playwright (diario, compartir progreso, modo audio y reto). El PWA ya quedó verificado en producción (manifest, íconos, service worker y precache liviano).
- [ ] Verificar en producción el nivel A0, el panel multinivel y el repaso adaptativo tras el próximo deploy (la migración 0008 y el contenido ya están aplicados en la base compartida; falta el deploy del código).
- [ ] Prueba manual con micrófono real de los ejercicios de voz (pronunciar y dictado, y la lección de voz); la verificación se hizo con el audio sintético de Chrome.
- [x] Desactivar el razonamiento de Nemotron para que no supere los 8 s y no caiga siempre a Gemini (ejecutado el 21/09/2026 con `chat_template_kwargs.enable_thinking = false`).
- [ ] Compartir el link del MVP y pedir feedback real (FASE 7).
- [ ] Registro con verificación por correo pedido por la primera usuaria; está anotado en "Feedback de la usuaria" y queda fuera del alcance de las fases 8 a 11.

## Feedback de la usuaria (MVP)

Registro del feedback real que llega durante las pruebas del MVP, principalmente de la usuaria principal (la novia de la persona responsable). Cada punto entra como una tarea con checkbox y no se implementa hasta que la persona responsable lo confirme. Al cerrar una ronda se agrega la fecha y se anota el estado.

Formato de cada ronda:

```
### AAAA/MM/DD - Descripción breve
- [ ] Punto de feedback pendiente
- [x] Punto de feedback implementado
```

### 18/09/2026 - Primera ronda

- [ ] Creación de usuario con correo y validación por enlace: quien se registra debe recibir un correo de verificación y confirmarlo antes de poder usar la app.
- [x] Navegación de entrada: al registrarse o iniciar sesión se entra directo a /panel, y la portada muestra el botón "Ir a la app" cuando ya hay sesión (antes se quedaba en `/` sin forma clara de entrar).

### 21/09/2026 - Segunda ronda (implementada antes de FASE 11)

- [x] Diario con chat de aclaración: bajo la corrección hay un mensaje corto (máx. 200 caracteres) donde la persona cuenta qué quería decir en realidad y la IA devuelve la frase correcta. El hilo se guarda en `journal_entries.clarifications` (JSONB) y, como el diario es de una entrada por día UTC, al cambiar de día la entrada nueva aparece en blanco.
- [x] Botón "No estoy de acuerdo" en ejercicios corregidos por IA (escribir coreano, completar hueco, construir oración, detectar error) y en los de voz (pronunciar, dictado). La persona explica su motivo y la IA re-evalúa; el puntaje y el estado se actualizan. No aplica al test mixto (es agregado).
- [x] Corrección del comparador de ordenar palabras: unía las palabras con espacio, así que `아이` se comparaba como `아 이` y siempre daba 0. Ahora acepta la coincidencia con o sin espacios.
- [x] Opciones surtidas: la opción múltiple y el test mixto barajan sus opciones con una semilla estable por ejercicio; el emparejar pasó a dos columnas (español y coreano) barajadas por separado para que los pares no queden alineados por posición.
- [x] Auto-detención de la grabación por silencio: tras detectar habla y 2.5 s de silencio, la grabación se detiene y transcribe sola, además del tope de 15 s.
- [x] Navegación al terminar: la pantalla de lección completada ofrece "Siguiente lección" (con el título de la siguiente) y el test mixto muestra "Respondidas X de N" para saber en qué ítem va.
- [x] Etiqueta "Escucha y elige la transcripción" en escuchar y elegir (antes decía "traducción"), y ejercicios nuevos donde el enunciado está en español y hay que elegir la opción en coreano (`direccion: "es-ko"` en el payload de opción múltiple).
- [x] Corrección de contenido del batchim: el ejercicio de completar hueco decía `ㅁ + ㅏ + ㅂ`, cuando 밥 se forma con `ㅂ + ㅏ + ㅂ`.
- [x] Dictado con pista: se muestra la traducción, se reproduce el audio al entrar y se aclara que la frase en coreano aparece al comprobar.
- [x] Gramática profunda visible y con contenido: badge "Modo profundo activo" en /gramatica y en cada regla, más ejemplos avanzados, comparación con inglés y comparación con chino en las 11 reglas A1 (`comparison_en`, `comparison_zh`, `advanced_examples`).
- [x] Latencia de IA: se desactivó el razonamiento de Nemotron con `chat_template_kwargs.enable_thinking = false` en el cliente de NVIDIA, para que no supere los 8 s y no caiga siempre a Gemini.

### 23/09/2026 - Tercera ronda (implementada)

- [x] La prueba de nivel va siempre al final del nivel y cubre todo lo visto: la de A1 tenía `orden: 9` (aparecía antes de las unidades 10 y 11) y su desbloqueo se calculaba por unidad, así que quedaba inalcanzable; ahora se desbloquea al completar todas las lecciones normales del nivel. Las pruebas de A0, A1 y A2 se ampliaron para cubrir todas sus unidades.
- [x] En repaso, la IA detecta en qué se equivocó la persona y el ejercicio se repite hasta que lo comprenda: al fallar, `/api/repaso/diagnostico` explica el error concreto y el ejercicio se reencola (máximo 3 intentos) hasta acertarlo; al terminar hay un resumen de lo practicado.
- [x] La pregunta 4 de "Las vocales" no se había enseñado: las notas de pronunciación pasaron a un bloque destacado en la presentación y la pregunta se reformuló sobre el sonido (eu) en lugar de una descripción de los labios.
- [x] Nivel A0 "Introducción" separado de A1: el alfabeto se movió a un nivel propio tan extenso como un nivel de idioma (8 unidades y 24 lecciones de hangul, más una lección de gramática y su prueba), y A1 arranca después con su propia prueba.
- [x] El panel muestra todos los niveles con sus unidades y lecciones aunque estén bloqueadas (A0 a C2, los futuros como "Próximamente").
- [x] Rediseño del panel más interactivo y bonito: nodos circulares por estado, cabecera de unidad con progreso, niveles plegables y el nivel actual destacado, sin dependencias nuevas.

### 25/09/2026 - Cuarta ronda (implementada)

- [x] Gramática de B1 a C2 completa y desbloqueo por nivel: las 113 reglas de B1 a C2 ya traían fórmula, ejemplos, excepciones, comparación con el español, comparación con inglés y etimología; se les agregó la comparación con el chino (110 reglas) y se llevaron los ejemplos avanzados a tres por regla (antes una o dos), con lo que los campos que muestra el modo profundo quedan completos en los cuatro niveles. El candado de /gramatica dejó de depender del interruptor de modo profundo: ahora las reglas se desbloquean según el nivel alcanzado en el curso, la cabecera muestra ese nivel y avisa que hace falta avanzar para ver los siguientes, y cada tarjeta bloqueada explica qué nivel la desbloquea. El modo profundo sigue controlando solo los ejemplos avanzados, las comparaciones con inglés y chino y la etimología, y su descripción en Ajustes se actualizó porque ya no desbloquea reglas.

### 20/10/2026 - Cierre de la lista de pendientes (implementado)

- [x] Se implementaron las 19 unidades de `docs/falta-lingua.md`: umbral único (60 lecciones, 80 pruebas), validador de contenido en CI con intención, duración, A1 sin oraciones largas, test con contenido previo y reciclaje por unidad; pistas derivadas del contenido en todos los tipos; intención pedagógica por lección; prueba de control por unidad; repaso SM-2 intercalado; revisión de competencias; fuerza de vocabulario por palabra; progreso por regla gramatical; tip de gramática persistente; feedback sonoro; tarjeta con tipo y duración; catálogo de roleplay con rúbrica; plan por días y minutos; "Explain My Answer" como chat; cola offline idempotente; selector de sesión por reglas; tipos `highlighter` y `true-false`; y revisión del conteo de pruebas.
- [x] Migraciones 0013 (intención y duración en lecciones), 0014 (fuerza de vocabulario) y 0015 (plan de estudio, idempotencia y enum de ejercicios nuevos) aplicadas en la base compartida; contenido sembrado (399 lecciones y 2.508 ejercicios).

### 20/10/2026 - Quinta ronda (implementada)

- [x] Reto semanal acorde al nivel CEFR real: en A0 pide palabras, en A1 frases cortas y en A2 o superior oraciones. Se corrigió el fallo de los proveedores (NVIDIA 404, Groq con otro formato, Gemini con timeout de 8 s) con un parser tolerante, orden de proveedores por endpoint y 15 s de margen. La prueba de la captura con 5 palabras devolvió 100.
- [x] Diario oculto del navbar: se conservan la ruta, la API, los componentes y la bandera, pero no aparece en la navegación.
- [x] Reescritura de las 320 lecciones con la estructura de Busuu investigada con REA y Playwright: A0 solo palabras, A1 chunks y frases cortas, A2 oraciones y B1 a C2 textos y producción. Se eliminaron títulos y ejercicios repetidos. El detalle está en `docs/busuu-benchmark.md` y `docs/especificacion-contenido.md`.

### 21/10/2026 - Corrección de los test mixtos

- [x] Los `test-mixto` se corrigen de forma local con las respuestas esperadas del contenido (antes dependían de la IA y la prueba fallaba con 503 cuando todos los proveedores caían). El servidor también los recalcula desde el valor enviado, así que ya no confía en el puntaje del cliente.
- [x] `/api/correct` prueba Groq primero (responde en cerca de un segundo), deja Gemini de respaldo con 15 s y coloca NVIDIA al final, porque hoy devuelve 404 en ese endpoint.
- [x] La cobertura de tests se mide con `pnpm --filter @lingua/web test:cobertura` (c8 como dependencia de desarrollo).

### 01/11/2026 - Sexta ronda (implementada)

- [x] Modo Verde casi negro: la paleta del tema Verde se movió a una base casi negra con matices verdes mínimos y el verde quedó solo como acento de marca, foco y estados, porque tanto verde le dolía la vista a la usuaria.
- [x] Diario fuera de la interfaz: el enlace de Diario se ocultó también en la barra inferior móvil (antes solo se filtraba en la barra de escritorio). La ruta `/diario`, la API y la bandera se conservan para acceso por URL.

## Reglas del agente

Estas reglas son transversales y siempre aplican.

### Prohibición de scope creep

- No agregar funcionalidades, archivos, dependencias ni refactorizaciones no solicitadas, incluso si parecen mejoras evidentes. Se proponen, no se ejecutan.

### Preservación de código no relacionado

- Prohibido eliminar comentarios, funciones auxiliares o bloques no vinculados a la tarea. Si algo debe borrarse, se reporta, no se ejecuta.

### Respeto por convenciones existentes

- El agente imita el estilo de nomenclatura, estructura de carpetas y patrones de importación ya presentes, en lugar de imponer los suyos.

### Git y automatización

- La IA puede ejecutar git add, inspección de historial y fusiones locales.
- Prohibido commit, push, creación de Pull Request o merge definitivo en remoto de forma autónoma.
- Al concluir cada fase, el reporte final incluye la secuencia exacta de comandos de git para copiar y pegar en la terminal: cd ~/dev/lingua, git status, git add ., git status, git commit -m "mensaje sugerido", git status, git push, git status, git pull (merge de origin/main en local) y git status final. Si se trabajó en una rama, el cierre es git checkout main, git merge <rama>, git push y git status. La persona responsable commitea y mergea manualmente desde VS Code.
- Hooks:
  - pre-commit: format sobre archivos staged (lint-staged), typecheck, lint.
  - pre-push: typecheck, lint, build, test.

### Prohibición de modificar archivos de bloqueo

- pnpm-lock.yaml y similares solo se modifican como consecuencia de una instalación autorizada explícitamente.

### Prohibición de cambiar versiones

- No actualizar versiones de librerías sin autorización.

### Autocorrección previa a la entrega

- Si una propuesta viola alguna regla, el agente la corrige antes de mostrar el código final.

### Validación de arquitectura previa

- Antes de tocar código, cargar skills relevantes y consultar AGENTS.md y todos los archivos que este referencie.

### Reporte final de tarea

Al concluir cualquier tarea, entregar reporte estructurado con:

- Cambios realizados y su justificación.
- Archivos afectados con sus rutas.
- Pruebas ejecutadas.
- Pendientes y riesgos detectados.

### Prohibición de datos simulados

- Prohibido insertar respuestas simuladas o datos estáticos para evadir fallas de infraestructura. Si el entorno local no responde, detenerse e informar.

### Punto de entrada para cada pantalla nueva

- Toda ruta o pantalla nueva DEBE tener un punto de entrada visible desde la interfaz en el mismo cambio: una entrada en la navbar (sidebar y barra móvil), un botón o tarjeta que enlace desde otra pantalla, o ambos. Una página a la que solo se llega escribiendo la URL es un cambio incompleto.
- Si la pantalla queda detrás de una bandera, el punto de entrada también se condiciona a la bandera, pero no se omite.
- Al agregar una ruta, registrarla en "Rutas actuales" de AGENTS.md y, si corresponde, en el matcher del middleware.
- Antes de cerrar una fase, recorrer las rutas nuevas y confirmar que se llega a ellas desde la interfaz, no solo por URL directa.

## Arquitectura

### Stack

- Monorepo: pnpm workspaces + Turborepo.
- Frontend y backend: Next.js 15 (App Router) + TypeScript + Tailwind CSS v4 + shadcn/ui.
- Los endpoints viven en API Routes de Next.js. No hay servidor separado.
- Base de datos: Supabase (PostgreSQL) con Drizzle ORM. No hay SQL a mano ni TypeORM.
- Migraciones: drizzle-kit. Seeds: JSON versionados en packages/db/seeds validados con Zod.
- Auth: Better Auth integrado con Drizzle.
- UI: shadcn/ui estilo base-nova sobre primitivas de Base UI, en packages/ui.

### Estructura del monorepo

```
lingua/
├── apps/
│   └── web/                    Next.js 15 (frontend + API routes)
│       ├── app/                App Router (layout, page, rutas)
│       ├── components/         Componentes de la app (no compartidos)
│       ├── lib/                Utilidades de la app, entorno validado
│       ├── components.json     Config del CLI de shadcn para la app
│       └── next.config.ts
├── packages/
│   ├── db/                     Drizzle ORM, esquema, migraciones, seeds
│   │   ├── src/esquema/        Definicion del esquema por dominio
│   │   ├── src/cliente.ts      Fabrica del cliente Drizzle
│   │   ├── src/seed.ts         Seed JSON a DB con Zod
│   │   ├── seeds/              JSON versionados (banderas.json)
│   │   ├── migrations/         Migraciones generadas
│   │   └── drizzle.config.ts
│   ├── ui/                     Componentes shadcn/ui compartidos
│   │   ├── src/components/     Componentes (button, card, etc.)
│   │   ├── src/lib/utils.ts    Reexporta cn
│   │   ├── src/styles/globals.css  Tokens de Tailwind v4
│   │   └── components.json
│   ├── config/                 theme.ts, languages.ts, fonts.ts
│   ├── types/                  Tipos TS compartidos
│   └── ...                     (cada paquete con su eslint.config.mjs y tsconfig.json)
├── .husky/                     Hooks pre-commit y pre-push
├── AGENTS.md
├── opencode.json               MCP playwright
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── turbo.json
```

### Paquetes y nombres

- Paquetes npm con scope @lingua: @lingua/web, @lingua/db, @lingua/ui, @lingua/config, @lingua/types.
- Los paquetes se consumen como código TypeScript fuente. No tienen paso de build propio: Next los transpila con transpilePackages.
- packages/config contiene:
  - languages.ts: idiomas, colores por idioma, disponibilidad.
  - theme.ts: colores base del tema y de estado.
  - fonts.ts: pilas tipográficas.
- packages/types contiene tipos compartidos (niveles CEFR y TOPIK, códigos de idioma, proveedores de IA, tipos de ejercicio, tags de formalidad).

### Cómo agregar componentes de shadcn/ui

Desde apps/web:

```
pnpm dlx shadcn@latest add <componente>
```

El CLI detecta el monorepo y escribe el componente en packages/ui/src/components. Los imports se hacen con @lingua/ui/components/<componente>. Los estilos de Tailwind viven en packages/ui/src/styles/globals.css y la app los importa desde el layout.

### Configuración de TypeScript

- tsconfig.base.json en la raíz define las opciones estrictas compartidas.
- Cada paquete tiene su tsconfig.json que extiende la base.
- TypeScript estricto. Prohibido any y as para silenciar al compilador. Los tipos se infieren con Drizzle, Zod y Better Auth.

## Convenciones

### Idioma y estilo redaccional

- Todo en español neutro: código, nombres de variables, nombres de archivos, comentarios, mensajes de commit, documentación técnica y comunicación con el usuario.
- Sin modismos ni jergas regionales.
- Prohibido el uso de emojis y emoticonos en cualquier parte del proyecto.
- Prohibido el uso de em-dashes. Usar comas, puntos, dos puntos o guiones simples.
- Tono de UI: claro, directo, sin coloquialismos.
- Algunos nombres del checklist están en inglés por herencia del prompt (por ejemplo useAsyncAction, LoadingState, ConfirmDialog). En el código se implementan con nombres en español (useAccionAsincrona, EstadoCarga, EstadoVacio, EstadoError, EstadoExito, DialogoConfirmacion). El checklist se mantiene como contrato de features.

### Fechas

- Toda fecha en base de datos o en tránsito está en UTC.
- La conversión a zona local ocurre solo en el renderizado del frontend.
- Usar Temporal (temporal-polyfill) para todos los cálculos de fechas, rachas y repasos.

### Transacciones

- Toda operación que modifique más de una tabla o que dependa de una lectura previa se ejecuta dentro de una transacción con rollback: db.transaction(async (tx) => { ... }).

### Prevención de N+1

- Al cargar colecciones con relaciones, usar joins o carga anticipada. Nunca bucles con queries.

### Idempotencia

- Los endpoints de escritura que puedan reintentarse aceptan clave de idempotencia o verifican duplicados antes de insertar.

### Rate limiting

- Endpoints de auth, recuperación de contraseña y operaciones costosas implementan rate limiting por IP o usuario.

### CORS

- Orígenes explícitos. Prohibido origin comodín en producción.

### Validación de archivos subidos

- Validar tipo MIME real, tamaño máximo y nombre sanitizado.

### Auditoría y logs

- Registros estructurados: inicio y fin, parámetros, resultado, volumetría, excepciones con trace_id.
- Nunca registrar contraseñas, tokens, llaves privadas ni datos personales identificables.
- Herramienta: Pino o equivalente.

### UTC y soft delete

- Fechas siempre en UTC.
- Soft delete (deleted_at) para users, lessons, grammar_rules y journal_entries.
- Hard delete solo para logs secundarios (analytics_events, ai_logs viejos).

### Restricción de dependencias

- Prohibido instalar paquetes sin autorización explícita.
- Priorizar utilidades ya presentes en el repo.

### Frontend asíncrono

- Toda acción asíncrona (crear, actualizar, eliminar) implementa estado loading visible.
- Los botones disparadores se deshabilitan inmediatamente para impedir doble clic y condiciones de carrera.
- Hook reutilizable useAccionAsincrona que devuelve { ejecutar, cargando, error }.
- El estado isLoading es la única fuente de verdad. Nunca setTimeout ni trucos manuales.

### Ciclo de vida y limpieza

- Todo useEffect que cree timers, listeners, suscripciones u observadores DEBE retornar función de limpieza.
- Peticiones HTTP con posibilidad de desmontaje usan AbortController.
- WebSockets, EventSources y MediaRecorder se cierran al desmontar.

### Estados visuales obligatorios

Cada componente que consume datos maneja 4 estados:

1. Loading: skeleton o spinner.
2. Success: datos normales.
3. Empty: mensaje claro, nunca pantalla en blanco.
4. Error: mensaje amable y botón "Reintentar".

Reutilizar componentes globales: EstadoCarga, EstadoVacio, EstadoError, EstadoExito.

### Manejo visual de excepciones

- Prohibido alert, confirm y prompt nativos.
- Prohibido mensajes de error genéricos por consola.
- Toda excepción se notifica con un Toast personalizado.
- El mensaje nunca contiene datos técnicos: cadenas de conexión, tokens JWT, URLs privadas, nombres de tablas ni stack traces.
- Todo try/catch encapsula, registra en log útil y traduce a un mensaje comprensible.

### Confirmación de acciones destructivas

- Toda eliminación o mutación irreversible se interrumpe con un modal de confirmación antes de disparar la petición.

### Modularidad

- Prohibido archivos con miles de líneas.
- Componentes fragmentados en padres, hijos y nietos con responsabilidades atómicas.

### Seguridad en cliente

- Prohibido escribir URLs sensibles, tokens, llaves privadas o endpoints internos en el código fuente.
- Toda credencial se consume vía variables de entorno.
- NEXT_PUBLIC solo para valores realmente públicos.
- Prohibido dangerouslySetInnerHTML sin sanitización previa.
- La validación del cliente es solo UX; nunca sustituye la del servidor.

### Backend

- Validación estricta en el punto de entrada con Zod (body, params, query) antes de la lógica de negocio.
- Prohibido bloques try/catch vacíos o errores silenciados.
- Wrapper withErrorHandler que estandariza la respuesta JSON y el código HTTP: 400 datos inválidos, 401 auth ausente o inválida, 403 permisos insuficientes, 404 recurso inexistente, 500 fallos internos.
- Prohibido retornar errores crudos, mensajes del motor de base de datos o stack traces al cliente.
- Paginación obligatoria: cursor-based para listados cronológicos (ai_logs, analytics, journal), offset-based para listados pequeños (lessons, exercises). Reflejada en la URL con nuqs.
- Uso mandatorio de async/await. Prohibido .then y .catch encadenados.

### URL y estado global

- Estado en URL: nuqs. Estado global: Zustand. Prohibido mezclarlos.

## Cómo crear una lección nueva

Este procedimiento se consolida en la FASE 6. Reglas vigentes desde ya:

1. Definir la lección en JSON dentro de packages/db/seeds/lecciones/, agrupada por nivel y unidad.
2. Cada lección declara: curso, unidad, nivel CEFR, nivel TOPIK, dificultad, orden, tipo y título.
3. Cada lección incluye las 6 fases obligatorias:
   1. Presentacion: frase nueva con audio, romanización, traducción.
   2. Reconocimiento: multiple choice de escuchar y elegir.
   3. Escritura guiada: ver español y escribir coreano (evaluado con IA).
   4. Pronunciacion: micrófono, STT, comparación con el objetivo.
   5. Practica libre: mini-conversación con IA.
   6. Test de lección: de 5 a 8 preguntas mixtas, 80 por ciento o más para aprobar.
4. Cada lección enlaza una sola regla gramatical nueva mediante lesson_grammar y puede mostrar la pestaña opcional "Ver gramática".
5. Límites pedagógicos: máximo 7 conceptos nuevos por lección, frases reutilizadas en lecciones posteriores, vocabulario nuevo que aparece al menos 3 veces en la misma unidad.
6. Validar el JSON con Zod (los payloads de ejercicios tienen esquemas en packages/db/src/validacion/payloads.ts) y ejecutar pnpm db:seed.
7. Verificar que ninguna frase quede aislada: toda palabra nueva vive dentro de una frase completa.
8. Las fases del reproductor se derivan del tipo de ejercicio con FASE_POR_TIPO en packages/config; no se guarda un campo de fase en la base.

## Cómo crear una regla gramatical nueva

1. Crear el JSON de la regla en packages/db/seeds/gramatica/ con: nivel CEFR, slug, nombre, fórmula, de 3 a 5 ejemplos con audio, excepciones, comparación con el español y etimología opcional.
2. Validar con Zod y ejecutar pnpm db:seed.
3. Asociarla a las lecciones que la enseñan con lesson_grammar.
4. Comprobar que aparece en la pantalla /gramatica y que respeta el filtro por nivel CEFR.
5. Si la regla alimenta el modo "Gramática profunda", ampliar ejemplos, etimología y comparaciones con ingles, chino y español.

## Sistema de diseño

### Branding

- Nombre: Lingua.
- Logo: wordmark simple con un icono abstracto de burbuja. Componente Logo en packages/ui/src/components/logo.tsx.
- Tono de voz: cercano, motivador, sin ser infantil.

### Tema

- Modos claro, oscuro y verde con next-themes (attribute class, default system).
- Variables CSS en packages/ui/src/styles/globals.css (estilo shadcn), en formato HSL.
- Los colores se rigen por `design.md`, que es la fuente de verdad.
- Modo White (light): fondo #FCFCFD y marca violeta #743DF5.
- Modo Black (dark): fondo #101019 y marca violeta #895AF6.
- Modo Verde (bosque): casi negro con un velo verde de baja saturación, fondo #090B0A, superficies #101412, marca verde #4EA66A y `color-scheme: dark`. El verde queda como acento de marca, foco y estados, no como superficie. Periwinkle (verde azulado) y gold se remapean a la familia verde; el error es verde oliva y siempre lleva icono y texto, nunca solo color.
- Tailwind es v4: no hay tailwind.config.ts. El mapeo de tokens a utilidades vive en `@theme inline` de globals.css y cada color se expone como `hsl(var(--token))`.
- Motion: solo en transiciones, celebraciones y feedback. Nunca constante.

### Colores por idioma

Definidos en packages/config/src/languages.ts como objeto tipado. Extensible sin refactor.

| Idioma    | Principal | Claro   | Nota                     |
| --------- | --------- | ------- | ------------------------ |
| Español   | #3B82F6   | #60A5FA | azul, interfaz           |
| Coreano   | #10B981   | #34D399 | verde esmeralda, destino |
| ingles    | #8B5CF6   | #A78BFA | violeta, futuro          |
| Portugués | #F97316   | #FB923C | naranja, futuro          |

- No usar rosa en la paleta.
- El verde de acierto en ejercicios es green-500 (#22C55E), distinto del esmeralda del coreano. Token CSS: --success, utilidad Tailwind: text-success, bg-success.

### Tipografía

- UI general: Inter (@fontsource/inter).
- Hangul: Noto Sans KR (@fontsource/noto-sans-kr).
- Futuro ingles: Noto Sans JP (@fontsource/noto-sans-jp), solo cuando se agregue el idioma.
- Pila sans: Inter, Noto Sans KR, system-ui. Variable CSS: --font-sans.
- En dark mode, el Hangul siempre se muestra con font-medium o font-semibold.

### Hangul

- Siempre mostrar: Hangul, romanización y traducción al español.
- Excepción aprobada por la persona responsable: el ejercicio de emparejar en modo audio de A0 no muestra romanización, porque toda la letra se reconoce por su audio. El único emparejar de A0 que se queda en modo traducción (y por lo tanto muestra su significado) es el de la lección "Las vocales ㅐ y ㅔ", porque ㅐ y ㅔ, igual que ㅒ y ㅖ, no se distinguen de oído. No reintroducir la romanización en el resto del alfabeto.
- En el payload de emparejar el campo `audio` es texto para leer en voz alta (por ejemplo 아 para la letra ㅏ), no una URL; el esquema rechaza los valores con esquema http. El resto de los payloads usa `audioUrl` para URL.
- Audio con botón de repetir.
- Tag de formalidad con tooltip: [formal], [informal], [a un mayor], [a un amigo].

### Cursores

- Normal: elementos no interactivos.
- Pointer: todos los botones, links y tarjetas clickeables. Regla base en globals.css para button y role button habilitados.
- Wait: operaciones asíncronas que bloquean la UI.
- Not-allowed: elementos deshabilitados. Regla base para button disabled y aria-disabled.
- Text: inputs de texto.
- Grab y Grabbing: elementos arrastrables.

### Tokens CSS

Los tokens semánticos (background, foreground, card, primary, secondary, muted, accent, destructive, border, input, ring, success, chart 1 a 5, sidebar) están definidos en packages/ui/src/styles/globals.css para los modos claro y oscuro. Los componentes nuevos deben usar esos tokens, no colores literales.

## Metodología pedagógica

### Enfoque

Híbrido: input comprensible, producción guiada, repetición espaciada y práctica contextual. Nunca palabras aisladas, siempre frases completas.

### Meta diaria

- Por defecto: 5 minutos o 30 XP al día.
- Visible en el dashboard como barra de progreso.
- Al cumplirla, celebrar con animación y mensaje motivador.
- Configurable en Ajustes: 5, 10 o 15 minutos.

### Frases útiles de Supervivencia (A1)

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

### Contexto cultural

Tags de formalidad: [formal] 존댓말, [informal] 반말, [a un mayor], [a un amigo]. Tooltip al tocar el tag.

### Corrección con audio

Cuando la IA corrige un error, la corrección también se escucha con la voz del navegador.

### Gramática avanzada

1. Pestaña "Ver gramática" en cada lección (opcional): nombre, fórmula, 3 a 5 ejemplos con audio, excepciones, comparación con el español.
2. Pantalla /gramatica: índice buscable y filtrable por nivel CEFR.
3. Ejercicio "Construir oración": palabras sueltas más contexto, el usuario construye la oración aplicando una regla, la IA evalúa si aplicó bien la regla y no solo el resultado.
4. Ejercicio "Detectar el error": frase con un error gramatical sutil, el usuario lo identifica y corrige, la IA evalúa si acertó la regla.
5. Modo "Gramática profunda" (opt-in en Ajustes): ejemplos avanzados, etimología y comparaciones con ingles, chino y español. El desbloqueo de las reglas de /gramatica depende del nivel alcanzado en el curso, no de este interruptor.
6. Reto semanal de gramática (domingos): "Usa la regla X en 5 oraciones nuevas". La IA evalúa cada oración con feedback detallado.

### Progresión de niveles

| Nivel | TOPIK | Unidades estimadas | Lecciones por unidad |
| ----- | ----- | ------------------ | -------------------- |
| A1    | 1     | 8 a 10             | 5 a 7                |
| A2    | 2     | 8 a 10             | 5 a 7                |
| B1    | 3     | 10 a 12            | 5 a 7                |
| B2    | 4     | 10 a 12            | 5 a 7                |
| C1    | 5     | 12 a 15            | 6 a 8                |
| C2    | 6     | 12 a 15            | 6 a 8                |

Los niveles son datos, no código. Toda la arquitectura (base de datos, XP, repaso, UI) escala hasta C2 sin refactor.

### Repaso espaciado

- Algoritmo SM-2 simplificado, tipo Anki.
- Campos de review_cards: easeFactor, interval, nextReview, repetitions, failureCount.
- Usar Temporal para todos los cálculos.
- Si quality es menor a 3, el repaso vuelve en 1 día.
- Los repasos del día se ordenan por failureCount descendente.

### Gamificación

- XP por ejercicio: de 10 a 50 según dificultad.
- Racha diaria y "racha congelada" (2 por mes).
- Logros desbloqueables.
- Prohibido: monedas, tienda, vidas, leaderboards y avatar.

### Modo "solo escuchar"

Reproduce las frases en bucle con pausas. Usa Media Session API para la pantalla bloqueada. FASE 10.

### Diario en coreano

Una frase al día sobre el día de la usuaria. La IA la corrige. Tabla journal_entries. FASE 9.

### Compartir progreso

Botón "Compartir mi progreso" con @vercel/og. FASE 9.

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
10. Test mixto (IA).
11. Construir oración.
12. Detectar el error.
13. Comprensión de lectura (texto coreano con preguntas de opción múltiple; corrección local).
14. Gramática: lección que enseña una regla y la comprueba con preguntas de opción múltiple (corrección local).
15. Llamada con IA: conversación por voz (la persona habla con STT y la IA responde con la voz del navegador) sobre un tema específico de la unidad; vive en lecciones tipo `llamada` (1 por unidad en A0 a C2, después de la lección de chat) y en la pantalla libre /llamada. La lección se aprueba con veredicto de la IA (70 o más) y cierra con `modo: "llamada"` en /api/progreso.

## Sistema de IA

### Proveedores y cascada

Cascada manual, nunca gateways externos ni OmniRoute. Todos los proveedores con timeout de 8 segundos:

1. NVIDIA NIM (SDK ai más @ai-sdk/deepseek con baseURL de NVIDIA, como cliente compatible con OpenAI): Nemotron 3 Super 120B, capa gratuita de 40 solicitudes por minuto. Modelo: nvidia/nemotron-3-super-120b-a12b. NVIDIA no ofrece DeepSeek V4.1 en su capa gratuita y el deepseek-v4-flash-0731 se retira el 21/09/2026. Desde el 21/09/2026 el cliente inyecta `chat_template_kwargs.enable_thinking = false` por un `fetch` propio para apagar el razonamiento y bajar la latencia; el parámetro está documentado por NVIDIA para Nemotron 3.
2. Fallback 1: Google Gemini 3.6 Flash, con pensamiento mínimo (gemini-2.5-flash quedó retirado para cuentas nuevas). Modelo: gemini-3.6-flash.
3. Fallback 2: Groq con GPT OSS 120B, con structuredOutputs desactivado y la palabra JSON en el prompt, porque Groq exige el modo json_object. Modelo: openai/gpt-oss-120b.
4. Fallback 3: Vercel AI Gateway con el modelo gratuito Ling 3.0 Flash Sante. Modelo: inclusionai/ling-3.0-flash-sante. DeepSeek V4.1 Flash vía Gateway queda fuera de la cascada porque el plan gratuito de Vercel no lo incluye; el proveedor 'deepseek' se conserva como valor histórico del enum.

- Toda llamada a IA pasa por API Routes para no exponer llaves.
- STT: Cohere Transcribe, con fallback a Web Speech API.
- TTS: solo la voz del navegador (`speechSynthesis`) en lecciones, modo audio y alfabeto. La ruta `/api/tts` con Gemini (`gemini-3.1-flash-tts-preview`, voz `Kore`) queda en el código sin uso desde el cliente: se retiró el 01/10/2026 (issues #6 y #7) porque Gemini se equivocaba en la pronunciación del coreano. Las dos vías de Cloudflare quedaron descartadas en la FASE 7: Edge TTS rechazaba las síntesis con 400 desde el 07/09/2026 (VoiceCafe) y Workers AI MeloTTS fallaba con 3043 desde julio (error crónico del lado de Cloudflare).

### Transparencia

Metadata por respuesta:

```
provider: 'nvidia' | 'gemini' | 'groq' | 'ling' | 'deepseek' (histórico)
isFallback: boolean
fallbackReason?: string
latencyMs: number
```

Badges:

- NVIDIA primario: punto verde discreto.
- Gemini fallback: badge ámbar más "Respaldo: Gemini".
- Groq fallback: badge naranja más "Respaldo: Groq".
- Ling fallback: badge celeste más "Respaldo: Ling".
- Todos fallan: mensaje amable y botón Reintentar.

Cada respuesta queda registrada en ai_logs.

### Prompts

Corrección: profesor nativo del idioma de destino para hispanohablantes. Devuelve JSON con isCorrect, score (0 a 100), feedback en español neutro y breve, correction, explanation opcional, grammarRuleApplied opcional y nextHint opcional.

Conversación: amigo nativo conversando. Responde en el idioma de destino simple, con traducción al español entre paréntesis. Corrige errores de forma natural.

Reto semanal: evalúa 5 oraciones con la regla indicada. JSON con feedback por oración y resumen final con score.

Refutación (`promptRefutacion`, `/api/refutar`): revisa el reclamo de la persona sobre una corrección previa; si la respuesta cumple el objetivo, la marca correcta y sube el score, y reconoce el error cuando la corrección anterior se equivocó. Devuelve el mismo JSON que la corrección.

Aclaración del diario (`promptAclaracionDiario`, `/api/journal/[id]/aclarar`): la persona explica qué quería decir y la IA devuelve en correction la frase en coreano que expresa su intención y en explicacion un comentario breve.

### Caché

Las respuestas de IA se cachean en Supabase para evitar llamadas repetidas.

## Variables de entorno

Validación con Zod en apps/web/lib/entorno.ts (solo servidor) y apps/web/lib/entorno-publico.ts (público). La validación es perezosa para no romper el build sin secretos; se dispara al primer uso.

| Variable                      | Ámbito  | Uso                               |
| ----------------------------- | ------- | --------------------------------- |
| DATABASE_URL                  | secreto | Drizzle y Supabase                |
| BETTER_AUTH_SECRET            | secreto | Better Auth                       |
| BETTER_AUTH_URL               | secreto | Better Auth                       |
| NVIDIA_API_KEY                | secreto | NVIDIA NIM (DeepSeek V4 Pro)      |
| AI_GATEWAY_API_KEY            | secreto | Vercel AI Gateway (Ling gratuito) |
| GOOGLE_AI_API_KEY             | secreto | Gemini (respaldo)                 |
| GROQ_API_KEY                  | secreto | Groq (respaldo)                   |
| COHERE_API_KEY                | secreto | STT                               |
| NEXT_PUBLIC_SUPABASE_URL      | público | Supabase                          |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | público | Supabase                          |
| SENTRY_DSN                    | secreto | Sentry servidor y edge (FASE 11)  |
| NEXT_PUBLIC_SENTRY_DSN        | público | Sentry navegador (FASE 11)        |
| SENTRY_AUTH_TOKEN             | secreto | Source maps de Sentry (FASE 11)   |
| SENTRY_ORG                    | secreto | Organización de Sentry (FASE 11)  |
| SENTRY_PROJECT                | secreto | Proyecto de Sentry (FASE 11)      |
| NEXT_PUBLIC_VAPID_PUBLIC_KEY  | público | Push (FASE 8)                     |
| VAPID_PRIVATE_KEY             | secreto | Push (FASE 8)                     |
| CRON_SECRET                   | secreto | Autentica /api/cron/recordatorios |

El archivo .env.example lista todas las variables sin valores reales. Las sensibles solo existen en el servidor.

## Feature flags

Helper isFeatureEnabled (FASE 1) que consulta la tabla feature_flags con caché. Las features nuevas y experimentales se activan o desactivan por flag, sin tocar código. La tabla incluye nombre, descripción, habilitado y metadatos.

## Analytics

Tabla analytics_events para eventos ligeros. Cursor-based en listados cronológicos. Hard delete permitido para eventos viejos, a diferencia de las entidades auditables.

## Rutas actuales

- /: portada con encabezado y estado de sesión.
- /iniciar-sesion y /registro: pantallas de Better Auth; validan la sesión y redirigen a / si es válida.
- /panel: dashboard dentro del grupo (principal), con el layout de la aplicación.
- /estadisticas: resumen, racha congelada, gráfica de XP de 30 días, logros y botón Compartir mi progreso.
- /gramatica: índice buscable con filtro por nivel CEFR y paginación; las reglas se desbloquean según el nivel alcanzado en el curso (no por el interruptor de gramática profunda) y cada tarjeta y la cabecera explican por qué una regla sigue bloqueada; el modo profundo sigue controlando el badge, los ejemplos avanzados, las comparaciones con inglés y chino y la etimología.
- /gramatica/[slug]/repaso: repaso a pantalla completa de una regla gramatical concreta (hasta 10 ejercicios, los más débiles primero), fuera del layout principal; respeta sesión y el desbloqueo por nivel de /gramatica y cierra con el flujo de repaso.
- /diario: diario en coreano con una frase al día corregida por IA, chat de aclaración persistente por entrada e historial paginado. Queda oculto de toda la interfaz (barra de escritorio y barra móvil) por pedido de la usuaria, así que solo se llega por URL directa.
- /audio: modo solo escuchar de las frases de una lección, con bucle, pausa configurable y Media Session API.
- /reto: reto semanal de gramática con 5 respuestas evaluadas por IA, adaptado al nivel CEFR (palabras en A0, frases cortas en A1, oraciones en A2 o superior), disponible toda la semana.
- /llamada: llamada libre con IA por voz (STT y voz del navegador) sobre la unidad y lección actual de la persona más lo ya pasado; práctica libre sin XP, con contexto real del progreso (nivel, unidad y lección en curso y temas pasados, nunca contenido futuro).
- /repasos: sesión de repaso a pantalla completa con las tarjetas SM-2 vencidas (fuera del layout principal).
- /ajustes: preferencias de estudio (meta diaria, gramática profunda y recordatorio diario) y estado de los proveedores de IA y de voz, con Probar conexión por proveedor.
- /lecciones/[slug]: reproductor de lección a pantalla completa, fuera del layout principal; comprueba el bloqueo por nivel antes de abrir y redirige a /panel si la lección está en un nivel todavía bloqueado.
- /~offline: página de respaldo que muestra el service worker cuando no hay conexión.
- /manifest.webmanifest y /sw.js: manifest e íconos PWA y service worker generado por Serwist.
- /api/auth/[...all]: handler de Better Auth.
- /api/salud: verificación con withErrorHandler.
- /api/correct: corrección con IA de respuestas y tests mixtos.
- /api/converse: conversación libre con IA. Acepta un `contexto` opcional (curso, unidad, lección, temas en curso y temas pasados del progreso) y entonces usa el prompt de llamada, limitado a la lección, la unidad y el nivel en curso y lo anterior ya pasado, nunca contenido futuro.
- /api/chat (POST con `accion`: `iniciar`, `responder` o `evaluar`): modo chat de la lección con escenario derivado de la lección y la unidad; 6 o 7 intercambios en coreano y veredicto aprobado (70 o más) o reprobado con feedback. El cierre aprobado se registra con `modo: "chat"` en /api/progreso.
- /api/llamada (POST con `accion`: `iniciar`, `responder` o `evaluar`): modo llamada de la lección con tema específico derivado de la lección y la unidad; 4 o 5 intercambios en voz alta y veredicto aprobado (70 o más) o reprobado con feedback. El cierre aprobado se registra con `modo: "llamada"` en /api/progreso.
- /api/stt: transcripción con Cohere Transcribe (respaldo del navegador en el cliente).
- /api/tts: TTS con Gemini (`gemini-3.1-flash-tts-preview`); responde 503 si falta GOOGLE_AI_API_KEY. Sin uso desde el cliente: la reproducción usa solo la voz del navegador (01/10/2026).
- /api/ia/probar: prueba de conexión de un proveedor de IA.
- /api/progreso: registra el fin de una lección o de una sesión de repaso (user_progress, XP, racha, SM-2 y logros) dentro de una transacción; el servidor recalcula el puntaje de los ejercicios locales (opción múltiple, ordenar, emparejar, lectura y gramática) con los correctores del cliente en lugar de confiar en el número recibido, y valida el bloqueo por nivel antes de registrar una lección. El `modo: "chat"` cierra lecciones tipo `chat` y el `modo: "llamada"` cierra lecciones tipo `llamada`, ambas aprobadas por la IA (XP solo la primera vez, racha y logros, sin tarjetas de repaso).
- /api/preferencias: guarda la meta diaria y el modo Gramática profunda.
- /api/analytics (POST): registra un evento del cliente en analytics_events (hoy solo `audio_iniciado`), con sesión, Zod y rate limit; la bandera `analytics` habilita o desactiva todo el registro de eventos.
- /api/journal (GET y POST) y /api/journal/[id] (DELETE): diario con corrección por IA, paginación cursor-based y soft delete.
- /api/journal/[id]/aclarar (POST): chat de aclaración del diario; guarda el hilo en `journal_entries.clarifications` y devuelve la frase correcta para la intención.
- /api/refutar (POST): re-evaluación con IA del reclamo de la persona sobre una corrección (ejercicios de respuesta por IA y de voz).
- /api/repaso/diagnostico (POST): en el repaso, la IA explica el error concreto de un ejercicio fallado y da una pista (`promptDiagnosticoRepaso`); se cachea y respeta el rate limit.
- /api/og/progreso: imagen PNG del progreso con el ImageResponse de next/og (requiere sesión).
- /api/weekly-challenge (GET y POST): reto semanal de gramática, crea el reto de la semana y evalúa las 5 respuestas con el formato del nivel CEFR actual (palabras, frases cortas u oraciones).
- /api/push/suscribir, /api/push/desuscribir y /api/push/preferencias: alta, baja y hora del recordatorio push (sesión, Zod y rate limit).
- /api/cron/recordatorios: envío diario de recordatorios; requiere `Authorization: Bearer $CRON_SECRET` y lo dispara un programador externo cada hora.
- Middleware: protege /panel, /lecciones, /repasos, /diario, /audio, /reto y /llamada (redirige a /iniciar-sesion con destino) según la presencia de la cookie de sesión.

## Base de datos

### Tablas previstas

- users y sessions (Better Auth).
- courses (sourceLanguage, targetLanguage, targetLevel).
- units (courseId, cefrLevel, topikLevel, orden, título, slug).
- lessons (unitId, cefrLevel, difficulty, orden, tipo, título).
- exercises (lessonId, cefrLevel, tipo, formality, payload JSONB).
- grammar_rules (cefrLevel, slug, name, formula, examples JSONB, exceptions JSONB, comparisonEs, comparisonEn, comparisonZh, advancedExamples JSONB, etymology); los campos de gramática profunda se agregaron el 21/09/2026 con la migración 0007.
- lesson_grammar (lessonId, grammarRuleId).
- user_progress (userId, lessonId, completed, score, xp).
- user_xp (userId, totalXp, level, streak, streakFreezes, streakFreezeMonth, lastPracticeDate, dailyGoalMinutes, deepGrammarMode, reminderEnabled, reminderHour, reminderTimezone, lastReminderSentAt); `streak_freeze_month` se agregó en FASE 9 con la migración 0005.
- push_subscriptions (userId, endpoint único, p256dh, auth, expirationTime, userAgent), agregada en FASE 8 con la migración 0004.
- weekly_challenges con índice único (userId, weekStart), agregado en FASE 10 con la migración 0006.
- review_cards (userId, exerciseId, easeFactor, interval, nextReview, repetitions, failureCount).
- achievements, ai_logs, weekly_challenges.
- journal_entries (userId, content, correction, feedback, score, clarifications JSONB), con el chat de aclaración agregado el 21/09/2026 con la migración 0007.
- ai_cache (cache_key único, endpoint, provider, is_fallback, fallback_reason, response, expires_at), agregada en FASE 4 con la migración 0001.
- feature_flags, analytics_events.

Todas las tablas llevan id uuid, createdAt y updatedAt. Soft delete (deleted_at) en users, lessons, grammar_rules y journal_entries. Hard delete solo en logs secundarios.

Notas del esquema implementado:

- Better Auth usa las tablas users, sessions, accounts y verifications. Los ids son uuid: Better Auth los genera con advanced.database.generateId.
- Se agregó user_achievements como tabla de unión de logros desbloqueados, necesaria para la FASE 5.
- El nombrado de columnas sigue literalmente la especificación original: por ejemplo orden y titulo en units y lessons, nombre, descripcion, habilitado y metadatos en feature_flags.
- El tipado de las tablas se consume desde @lingua/db con db.query para consultas relacionales.

### Seeds

- Versionados en JSON dentro de packages/db/seeds/.
- El script seed.ts lee los JSON, valida con Zod e inserta con Drizzle. Las banderas usan `onConflictDoUpdate` (el JSON es la fuente de verdad); los logros siguen con `onConflictDoNothing`.
- Comando: pnpm db:seed. Antes de sembrar, `pnpm --filter @lingua/db validar:contenido`. El seed agrupa las actualizaciones de ejercicios en lotes de 200 y el contenido completo tarda alrededor de 10 segundos.
- Contenido actual: banderas.json (feature flags) y logros.json (7 logros con requisitos tipados en packages/db/src/validacion/logros.ts).
- Prohibido SQL a mano.

## Verificación

### Flujo de trabajo y pruebas

- Durante el desarrollo y las pruebas usar `pnpm dev`: arranca en segundos y recarga al guardar. No encadenar `pnpm build` en cada prueba intermedia.
- No correr `pnpm build` a mano al terminar: el hook pre-push ya ejecuta typecheck, lint, build y test antes de subir. Si algo falla, el propio pre-push lo reporta y se corrige ahí. Si por algún motivo se corre el build, borrar la carpeta que crea (`.next` y `.turbo`) porque queda cacheada y estorba.
- Antes de sembrar contenido, ejecutar `pnpm --filter @lingua/db validar:contenido`. El seed agrupa las actualizaciones de ejercicios en lotes de 200 y el contenido completo tarda alrededor de 10 segundos.

### Cobertura de tests (regla del usuario, 21/10/2026)

- Al terminar cualquier tarea, medir la cobertura de tests de lo tocado y dejarla anotada en el reporte y en el body del PR. Comando: `pnpm --filter @lingua/web test:cobertura` (c8 sobre la suite de verificacion; reporta `lib/**/*.ts`).
- Si la tarea tocó componentes, rutas de API o páginas, decirlo: la cobertura de `lib` no incluye esas capas y su validación es la prueba en navegador o los E2E.

### Comandos obligatorios antes de declarar una fase terminada

```
pnpm typecheck
pnpm lint
pnpm build
```

### Verificación manual con el MCP de Playwright

Al terminar cada fase con UI:

1. Levantar la app con pnpm dev.
2. Abrir http://localhost:3000 con el MCP de Playwright (`browser_navigate`).
3. Verificar la consola sin errores (`browser_console_messages`).
4. Verificar la red sin respuestas 4xx o 5xx inesperadas (`browser_network_requests`).
5. Correr tests E2E con Playwright cuando existan (FASE 11).
6. Si el cambio toca DISEÑO visual, tomar capturas de escritorio y 390x600 con `browser_take_screenshot` (`scale: "css"` y ruta absoluta en ~/.cache/playwright-mcp), abrirlas y revisarlas antes de adjuntarlas al reporte.
7. Borrar las capturas y los `page-*.yml` y `console-*.log` de la sesión.
8. Actualizar el checklist en AGENTS.md.

Eficiencia de verificación (23/09/2026, pedido de la persona responsable): el MCP de Playwright es más pesado que chrome-devtools (levanta su propio Chromium y devuelve snapshots grandes). Para verificar FUNCIONALIDAD (que una ruta cargue, que un dato aparezca, que no haya errores de consola) usar comprobaciones livianas: `browser_evaluate` o `browser_find` que naveguen y afirmen en una sola llamada, y `browser_console_messages` para la consola. Guardar `browser_snapshot` y `browser_take_screenshot` solo para cambios de DISEÑO o para adjuntar evidencia visual. Además, reusar un mismo usuario de prueba durante toda la sesión de trabajo en vez de registrarlo y borrarlo en cada verificación (borrarlo una sola vez al cerrar).

Fase sin verificación es fase no terminada.

### E2E con Playwright

- Comando: `pnpm --filter @lingua/web test:e2e` (excluye los tests marcados `@ia`); los que usan IA se corren aparte con `pnpm --filter @lingua/web test:e2e:ia`, y `test:e2e:ui` abre el modo interactivo.
- Cadencia: a demanda, antes de un push importante o de desplegar. NO se ejecutan en cada cambio ni en CI (la suite levanta navegador, servidor y base, y tarda minutos).
- Base: usan el MISMO Supabase de producción, con un usuario fijo (`E2E_EMAIL` / `E2E_PASSWORD`, por defecto `usuario-e2e@lingua.test`) que el setup global crea o inicia sesión. El test de registro crea usuarios `e2e-registro-*@yopmail.com`. Esos datos se borran a mano (ver Pendientes).
- El `webServer` de Playwright reutiliza tu `pnpm dev` si ya está corriendo; en frío la primera corrida tarda más porque Next compila las rutas. Los artefactos (traces, capturas y reporte) van al directorio temporal del sistema, no al repo, para no disparar Fast Refresh durante la prueba.

### MCP de Playwright

Reemplaza a chrome-devtools (decisión de la persona responsable, 23/09/2026): todas las reglas de prueba manual que antes eran de chrome-devtools aplican ahora a Playwright. El MCP se registra a nivel de usuario, no en un `.mcp.json` del proyecto, y sin `--headless`:

```
claude mcp add --scope user playwright -- npx -y @playwright/mcp@latest --output-dir ~/.cache/playwright-mcp
```

- Cómo funciona: abre su propio Chromium dentro de WSL y lo muestra como ventana en el escritorio de Windows por WSLg, así la persona responsable ve en vivo lo que hace el agente. Como el navegador corre en WSL, la app se ve directo en http://localhost:3000. Ya no hay wrapper, proxy Node ni puertos 9222/9223.
- Ventana visible y sin cierre automático: el agente no llama a `browser_close` por su cuenta, salvo que la persona responsable lo pida. Esto invierte la regla previa de cerrar siempre el navegador del MCP. Al terminar la sesión de Claude Code la ventana se cierra sola porque el MCP es un proceso hijo.
- `--output-dir ~/.cache/playwright-mcp`: los snapshots (`page-*.yml`), los logs de consola (`console-*.log`) y las capturas sin `filename` caen ahí. Un `filename` relativo se resuelve contra la raíz del workspace, no contra `--output-dir`, así que las capturas con nombre llevan ruta absoluta.
- Sin hot-reload: opencode y Claude Code leen la config de MCP al arrancar. Tras instalar o cambiar el MCP hay que reiniciar y confirmar con `claude mcp list`. Si las herramientas `mcp__playwright__*` no aparecen, se declara como bloqueo, no se omite la prueba.
- Sesión propia: no comparte el login del navegador normal de la persona responsable; hay que iniciar sesión en `/iniciar-sesion`. Playwright usa un perfil persistente, así que el login debería conservarse entre sesiones.
- Equivalencias con las herramientas de chrome-devtools: `navigate_page` a `browser_navigate`; `click` a `browser_click`; `fill_form` a `browser_fill_form`; `take_snapshot` a `browser_snapshot`; `take_screenshot` a `browser_take_screenshot`; `emulate` (viewport móvil) a `browser_resize` a 390x600; `evaluate_script` a `browser_evaluate`; `list_console_messages` a `browser_console_messages`; `list_network_requests` a `browser_network_requests`; `wait_for` a `browser_wait_for`.
- Viewport móvil: 390x600, no 390x844. `browser_resize` solo cambia el viewport de la página; la ventana real no se ajusta ni se escala como el device toolbar de DevTools. Con 844 de alto la ventana baja por detrás de la barra de tareas de Windows y el final de la página queda tapado aunque el scroll llegue al fondo (no es un bug de la app: se midió `scrollY + innerHeight = scrollHeight`). Para ver la página completa se usan capturas con `fullPage: true`, que no dependen de la ventana. Si el viewport reportado no coincide con el pedido, medirlo con `browser_evaluate` (`innerWidth`/`innerHeight`) antes de sacar conclusiones; los valores de `screen.*` son los emulados, no los del monitor real. Si algún doc dice 390x844, se cambia por 390x600 con esta explicación.
- Capturas: en toda prueba manual se saca captura real (`browser_take_screenshot`, no solo el snapshot de accesibilidad) de todo lo observado, escritorio y 390x600, y el agente abre y revisa cada una para confirmar que el diseño está bien y nada roto. `browser_take_screenshot` exige `scale: "css"` y su `filename` relativo se resuelve contra la raíz del workspace, no contra `--output-dir`: usar siempre ruta absoluta dentro de `~/.cache/playwright-mcp/` con prefijo descriptivo. Los snapshots (`page-*.yml`) y los logs de consola (`console-*.log`) que genera el MCP también caen ahí. Al cerrar la tarea se borran con `rm -f` las capturas del prefijo usado y los `page-*.yml` y `console-*.log` de la sesión; nunca deben quedar dentro de un repo.
- Correo de prueba (yopmail) y CAPTCHA: si yopmail pide CAPTCHA al abrir un mensaje, detenerse y avisar a la persona responsable; como la ventana es visible, puede resolverla ahí mismo. El Chromium de Playwright es más fácil de detectar como automatizado, así que el CAPTCHA puede salir más seguido.
- Mock de `window.fetch`: si hace falta simular un endpoint, se intercepta con `browser_evaluate` solo en la pestaña de prueba y se restaura el fetch real al terminar. Como el navegador ya no se cierra, la pestaña conserva el mock hasta recargar.
- Lo que se pierde: Lighthouse y las trazas de performance eran exclusivos de chrome-devtools. Si una tarea los pide, se decide en ese momento (reinstalar chrome-devtools solo para eso).
- Retiro de chrome-devtools (23/09/2026): en este repo se quitó la entrada de `opencode.json` y se reemplazó por Playwright. La copia global `~/bin/chrome-devtools-mcp-windows.sh` y la entrada de `bridge-latam-workspace` en `~/.claude.json` se conservan porque son de otro alcance.

## Entorno de desarrollo WSL2

- Repo en el sistema de archivos de Linux, nunca en /mnt/c. Ruta real: /home/b0nfire/dev/lingua.
- Node 22 vía nvm, pnpm 10. La ruta de Node en este equipo es /home/b0nfire/.nvm/versions/node/v22.23.1/bin.
- Editor: VS Code Remote WSL o Cursor con WSL.
- Watchers: subir inotify.max_user_watches si aparece ENOSPC.
- Docker Desktop con integración WSL2 para Supabase local.
- Git: core.autocrlf=input, core.eol=lf.

## Lo que NO se hace

- No usar SQL a mano, siempre Drizzle.
- No usar TypeORM.
- No mezclar estado de URL (nuqs) con estado global (Zustand).
- No usar romanización como salida principal.
- No atar el nombre ni la arquitectura a un solo idioma de destino.
- No usar rosa en la paleta.
- No usar OmniRoute ni gateways externos.
- No gamificación excesiva.
- No animaciones constantes.
- No multi-usuario complejo desde el día 1.
- No instalar dependencias sin autorización.
- No ejecutar commit ni push de forma autónoma.

## Roadmap

### FASE 0 - Setup (completada)

- [x] Crear monorepo (pnpm más Turborepo, nombre lingua)
- [x] Crear AGENTS.md con estado inicial y checklist completo
- [x] Configurar Chrome DevTools MCP
- [x] Configurar apps/web con Next.js 15, Tailwind y shadcn/ui
- [x] Configurar packages/ui, config, db y types
- [x] Instalar librerías del stack de la FASE 0
- [x] Configurar next-themes y Fontsource
- [x] Definir languages.ts (español y coreano en verde esmeralda)
- [x] Branding básico de Lingua
- [x] Validación de env vars con Zod
- [x] Configurar hooks pre-commit y pre-push

### FASE 1 - Base de datos y auth

- [x] Crear proyecto en Supabase
- [x] Configurar Drizzle en packages/db
- [x] Definir esquema completo con soft delete donde aplique
- [x] Generar y correr migraciones
- [x] Implementar script pnpm db:seed (JSON, Zod, Drizzle)
- [x] Helper isFeatureEnabled
- [x] Better Auth y pantallas de login y registro
- [x] Middleware de rutas
- [x] Error Boundary global en frontend
- [x] Wrapper withErrorHandler en backend
- [x] Componente Toast
- [x] Componente ConfirmDialog

### FASE 2 - UI base y navegación

- [x] Layout principal
- [x] Componente de nivel y XP en header
- [x] Dashboard (racha, XP, meta diaria, lección, repasos, gráfica)
- [x] Componentes EstadoCarga, EstadoVacio, EstadoError, EstadoExito
- [x] Hook useAccionAsincrona (adelantado en FASE 1, requerido por las pantallas de auth)
- [x] Navegación con nuqs
- [x] Animaciones con Motion
- [x] Verificar con Chrome DevTools MCP

### FASE 3 - Motor de lecciones

- [x] LessonPlayer (6 fases y pestaña Ver gramática)
- [x] AudioButton
- [x] FormalityTag con tooltip
- [x] GrammarPanel
- [x] Ejercicios 1 a 12 (los 12 implementados; 2, 5, 6, 7, 9, 10, 11 y 12 en FASE 4)
- [x] Verificar cada ejercicio con Chrome DevTools MCP (verificados los 4 offline en FASE 3 y los de IA en FASE 4; la grabación con micrófono queda pendiente de prueba manual)

### FASE 4 - IA y voz

- [x] API Routes: /api/correct, /api/converse, /api/stt, /api/tts y /api/ia/probar
- [x] Cascada DeepSeek, Gemini, Groq con timeout de 8 segundos
- [x] Metadata de proveedor en respuesta
- [x] EtiquetaProveedorIa
- [x] Pantalla Ajustes con estado de proveedores
- [x] Tabla ai_logs y registro automático
- [x] Caché de respuestas IA
- [x] Botón "Probar conexión"

### FASE 5 - Progreso, repaso y gramática

- [x] user_progress y SM-2 con Temporal y failureCount
- [x] Racha, XP y logros
- [x] Pantalla de estadísticas con Chart.js
- [x] Pantalla /gramatica con paginación
- [x] Modo "Gramática profunda" en Ajustes
- [x] Sesión de repaso /repasos (acordada con la persona responsable)

### FASE 6 - Contenido A1 Unidad 0 y 1

- [x] Unidad 0: Supervivencia (2 lecciones)
- [x] Unidad 1: Saludos (5 lecciones)
- [x] Reestructuración posterior: Unidad 0 "El alfabeto coreano" (5 lecciones), Unidad 1 "Supervivencia" (3), Unidad 2 "Saludos" (5); total 13
- [x] JSON en packages/db/seeds/
- [x] Reglas gramaticales en seeds/gramatica/
- [x] Validación Zod
- [x] Audio TTS (vía la cadena /api/tts con respaldo a speechSynthesis; el Worker llega en FASE 7)
- [x] Tags de formalidad
- [x] Pestaña "Ver gramática" con contenido real
- [x] Test final y conversación

### FASE 7 - Despliegue MVP

- [x] Deploy en Vercel
- [x] Variables de entorno en Vercel
- [x] TTS en producción con Gemini TTS (el Worker de Cloudflare se descartó: Edge TTS caído con 400 y MeloTTS con 3043 crónico)
- [x] Probar flujo completo
- [x] Compartir link y pedir feedback

### FASE 8 - PWA y push

- [x] Service worker con Serwist (next-pwa descartado por falta de mantenimiento)
- [x] Manifest e íconos de marca
- [x] Web Push API con VAPID (tabla push_subscriptions y migración 0004)
- [x] Ajuste de hora de recordatorio con zona horaria IANA
- [x] Disparo horario con programador externo (cron-job.org); el cron de Vercel se descartó por el límite de Hobby

### FASE 9 - Engagement

- [x] Racha congelada automática (2 por mes)
- [x] Pantalla /diario y API /api/journal
- [x] Compartir progreso con `next/og` (ImageResponse, sin dependencia nueva)

### FASE 10 - Modo audio y retos

- [x] Modo audio con Media Session API
- [x] Reto semanal y /api/weekly-challenge

### FASE 11 - DevOps

- [x] Sentry
- [x] Analytics ligero
- [x] Playwright (7 tests E2E)
- [x] CI con GitHub Actions

### FASE 12 - Coreano excelente (reorientada el 22/09/2026)

Antes llamada "Escalado". La persona responsable pidió foco en coreano y trabajar por fases sin confirmar entre incrementos. Columna vertebral: el curso del Instituto Rey Sejong.

- [x] Fase 1: todo A1 y A2
  - [x] A1 Sejong Intro + 1A + 1B (11 unidades y prueba: supervivencia, saludos, cosas y acciones, hora y clima, fin de semana, gustos, compras, transporte, viajes, salud y reuniones)
  - [x] A2 Sejong 2A + 2B (11 unidades y prueba: nuevos encuentros, rutina, espacio, vida saludable, favoritos, viaje, noticias, casa y tareas, cambios, aniversarios, emociones y ocio)
  - [x] Sembrador generalizado para leer seeds por nivel y panel con avance de curso
- [x] Nivel A0 "Introducción" (23/09/2026): la Unidad 0 de alfabeto salió de A1 a un curso propio (`coreano-a0`, migración 0008 con el valor `A0` en el enum `nivel_cefr`), con 8 unidades, 24 lecciones de hangul, una lección de gramática y su prueba de nivel, y 10 reglas propias (`seeds/cursos/coreano-a0.json`, `seeds/lecciones/a0/`, `seeds/gramatica/a0/`). A1 quedó sin el alfabeto (11 unidades, 27 lecciones) y las pruebas de A0, A1 y A2 cubren todo el nivel y van al final.
- [x] Panel multinivel y repaso adaptativo (23/09/2026): `obtenerMapaNiveles` muestra de A0 a C2 con sus unidades y lecciones (futuros como "Próximamente"), plegables y con el nivel actual destacado; el rediseño usa nodos circulares, cabecera de unidad con progreso y tokens del sistema, sin dependencias nuevas. En repaso, al fallar un ejercicio la IA diagnostica el error y el ejercicio se reencola hasta acertarlo (máximo 3 intentos).
- [x] Fase 2: todo B1 y B2
  - [x] B1 Sejong 3A + 3B (12 unidades y prueba, 25 lecciones, 28 reglas)
  - [x] B2 Sejong 4A + 4B (12 unidades y prueba, 25 lecciones, 27 reglas)
- [x] Fase 3: todo C1 y C2
  - [x] C1 Sejong 5A + 5B (12 unidades y prueba, 25 lecciones, 29 reglas)
  - [x] C2 Sejong 6A + 6B (12 unidades y prueba, 25 lecciones, 29 reglas, enfoque mixto gramática y cultura)
- [x] Tipo de ejercicio `lectura` (comprensión de lectura) añadido antes de B1 (migración 0009), usado en todos los niveles.
- [ ] A futuro, sin fecha: panel de admin, inglés y portugués, exportar e importar progreso y certificados CEFR

## Checklist de features

Leyenda: [x] hecho, [ ] pendiente, [~] en progreso, [-] descartado.

Las fases 0 a 4 están commiteadas. El agente no ejecuta commit ni push de forma autónoma.

### MVP (FASES 0 a 7)

- [x] Monorepo con pnpm workspaces y Turborepo
- [x] AGENTS.md con estado inicial
- [x] Chrome DevTools MCP configurado
- [x] apps/web con Next.js 15, Tailwind y shadcn/ui
- [x] packages/db con Drizzle y Supabase (configurado, sin migraciones)
- [x] packages/ui, config y types
- [x] Dark y light con next-themes
- [x] Fontsource (Inter y Noto Sans KR)
- [x] languages.ts con español y coreano (verde esmeralda)
- [x] Branding básico de Lingua
- [x] Proyecto en Supabase y migraciones con drizzle-kit
- [x] Esquema completo (todas las tablas con soft delete donde aplique)
- [x] Script pnpm db:seed (JSON, Zod, Drizzle)
- [x] Helper isFeatureEnabled
- [x] Better Auth y pantallas de login y registro
- [x] Middleware de protección de rutas
- [x] Layout principal con header, sidebar y footer
- [x] Dashboard (racha, XP, meta diaria, lección, repasos, gráfica)
- [x] Componentes reutilizables: EstadoCarga, EstadoVacio, EstadoError, EstadoExito, Toast y ConfirmDialog
- [x] Hook useAccionAsincrona (loading, disabled y error)
- [x] Navegación con nuqs
- [x] Animaciones con Motion
- [x] LessonPlayer (6 fases y pestaña Ver gramática)
- [x] AudioButton (presentaciones y correcciones)
- [x] FormalityTag con tooltip cultural
- [x] GrammarPanel (pestaña Ver gramática)
- [x] Ejercicios 1 a 12 (los 12 implementados; la verificación con micrófono queda pendiente de prueba manual)
- [x] API Routes: /api/correct, /api/converse, /api/stt, /api/tts y /api/ia/probar
- [x] Cascada DeepSeek, Gemini y Groq
- [x] EtiquetaProveedorIa y pantalla Ajustes
- [x] Tabla ai_logs y registro automático
- [x] Caché de respuestas IA en Supabase
- [x] SM-2 con Temporal y failureCount
- [x] Racha diaria, XP y logros
- [x] Pantalla /gramatica (índice buscable con paginación)
- [x] Modo "Gramática profunda" en Ajustes
- [x] Contenido A1: Unidad 0 "El alfabeto coreano" (5 lecciones), Unidad 1 "Supervivencia" (3), Unidad 2 "Saludos" (5)
- [x] Pantalla /alfabeto con las 47 letras del hangul (romanización, nota, ejemplo y audio)
- [x] Repasos y Alfabeto en el navbar
- [x] Icono de ojo para mostrar u ocultar la contraseña en los formularios de sesión
- [x] Panel como mapa de recorrido con lecciones clickeables y desbloqueo por nivel
- [x] Prueba de nivel A1 (nodo final con tipo prueba-nivel, se aprueba con 80)
- [x] Reglas gramaticales en seeds/gramatica/
- [x] Deploy en Vercel (TTS con Gemini; el Worker de Cloudflare quedó descartado)
- [ ] Link compartido

### Post-MVP (FASES 8 a 12)

- [x] PWA (Serwist: service worker, manifest e íconos)
- [x] Push notifications diarias (VAPID y cron horario externo)
- [ ] Ajuste de hora del recordatorio
- [x] Modo "racha congelada" (2 por mes, automática)
- [x] Pantalla /diario y corrección con IA
- [x] Compartir progreso con `next/og`
- [x] Modo "solo escuchar" (Media Session API)
- [x] Reto semanal de gramática (disponible toda la semana, énfasis el domingo)
- [x] API Route /api/weekly-challenge
- [x] Sentry (@sentry/nextjs)
- [x] Analytics ligero (analytics_events)
- [x] Playwright E2E (7 tests)
- [x] CI con GitHub Actions
- [ ] Unidades 2 a 5 (Números, Familia, Comida, Direcciones)
- [x] Completar A1, A2, B1, B2, C1 y C2 (y A0 Introducción)
- [ ] Panel de admin para cargar contenido
- [ ] Segundo idioma de destino (ingles)
- [ ] Tercer idioma de destino (portugués)
- [ ] Exportar e importar progreso
- [ ] Certificados de nivel CEFR

### Descartado explícitamente (no hacer)

- [-] Monedas, tienda y vidas
- [-] Leaderboards
- [-] Avatar personalizable
- [-] Multi-usuario complejo desde el día 1
- [-] Gamificación excesiva
- [-] OmniRoute u otros gateways externos de IA
