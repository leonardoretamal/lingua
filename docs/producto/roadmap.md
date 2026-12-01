# Roadmap

Fases del proyecto y su estado. Se extrajo de `AGENTS.md` el 01/11/2026.
Los pendientes operativos viven en `estado.md`; aquí va solo el recorrido por fases.

## FASE 0 - Setup (completada)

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

## FASE 1 - Base de datos y auth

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

## FASE 2 - UI base y navegación

- [x] Layout principal
- [x] Componente de nivel y XP en header
- [x] Dashboard (racha, XP, meta diaria, lección, repasos, gráfica)
- [x] Componentes EstadoCarga, EstadoVacio, EstadoError, EstadoExito
- [x] Hook useAccionAsincrona (adelantado en FASE 1, requerido por las pantallas de auth)
- [x] Navegación con nuqs
- [x] Animaciones con Motion
- [x] Verificar con Chrome DevTools MCP

## FASE 3 - Motor de lecciones

- [x] LessonPlayer (6 fases y pestaña Ver gramática)
- [x] AudioButton
- [x] FormalityTag con tooltip
- [x] GrammarPanel
- [x] Ejercicios 1 a 12 (los 12 implementados; 2, 5, 6, 7, 9, 10, 11 y 12 en FASE 4)
- [x] Verificar cada ejercicio con Chrome DevTools MCP (verificados los 4 offline en FASE 3 y los de IA en FASE 4; la grabación con micrófono queda pendiente de prueba manual)

## FASE 4 - IA y voz

- [x] API Routes: /api/correct, /api/converse, /api/stt, /api/tts y /api/ia/probar
- [x] Cascada DeepSeek, Gemini, Groq con timeout de 8 segundos
- [x] Metadata de proveedor en respuesta
- [x] EtiquetaProveedorIa
- [x] Pantalla Ajustes con estado de proveedores
- [x] Tabla ai_logs y registro automático
- [x] Caché de respuestas IA
- [x] Botón "Probar conexión"

## FASE 5 - Progreso, repaso y gramática

- [x] user_progress y SM-2 con Temporal y failureCount
- [x] Racha, XP y logros
- [x] Pantalla de estadísticas con Chart.js
- [x] Pantalla /gramatica con paginación
- [x] Modo "Gramática profunda" en Ajustes
- [x] Sesión de repaso /repasos (acordada con la persona responsable)

## FASE 6 - Contenido A1 Unidad 0 y 1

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

## FASE 7 - Despliegue MVP

- [x] Deploy en Vercel
- [x] Variables de entorno en Vercel
- [x] TTS en producción con Gemini TTS (el Worker de Cloudflare se descartó: Edge TTS caído con 400 y MeloTTS con 3043 crónico)
- [x] Probar flujo completo
- [x] Compartir link y pedir feedback

## FASE 8 - PWA y push

- [x] Service worker con Serwist (next-pwa descartado por falta de mantenimiento)
- [x] Manifest e íconos de marca
- [x] Web Push API con VAPID (tabla push_subscriptions y migración 0004)
- [x] Ajuste de hora de recordatorio con zona horaria IANA
- [x] Disparo horario con programador externo (cron-job.org); el cron de Vercel se descartó por el límite de Hobby

## FASE 9 - Engagement

- [x] Racha congelada automática (2 por mes)
- [x] Pantalla /diario y API /api/journal
- [x] Compartir progreso con `next/og` (ImageResponse, sin dependencia nueva)

## FASE 10 - Modo audio y retos

- [x] Modo audio con Media Session API
- [x] Reto semanal y /api/weekly-challenge

## FASE 11 - DevOps

- [x] Sentry
- [x] Analytics ligero
- [x] Playwright (7 tests E2E)
- [x] CI con GitHub Actions (retirado el 01/11/2026 por la regla de costos: en proyectos personales privados se usan solo los ganchos locales)

## FASE 12 - Coreano excelente (reorientada el 22/09/2026)

Antes llamada "Escalado". La persona responsable pidió foco en coreano y trabajar por fases sin confirmar entre incrementos. Columna vertebral: el curso del Instituto Rey Sejong.

- [x] Fase 1: todo A1 y A2
  - [x] A1 Sejong Intro + 1A + 1B (11 unidades y prueba: supervivencia, saludos, cosas y acciones, hora y clima, fin de semana, gustos, compras, transporte, viajes, salud y reuniones)
  - [x] A2 Sejong 2A + 2B (11 unidades y prueba: nuevos encuentros, rutina, espacio, vida saludable, favoritos, viaje, noticias, casa y tareas, cambios, aniversarios, emociones y ocio)
  - [x] Sembrador generalizado para leer seeds por nivel y panel con avance de curso
- [x] Nivel A0 "Introducción" (23/09/2026): la Unidad 0 de alfabeto salió de A1 a un curso propio (`coreano-a0`, migración 0008 con el valor `A0` en el enum `nivel_cefr`), con 8 unidades, 24 lecciones de hangul, una lección de gramática y su prueba de nivel, y 10 reglas propias (`seeds/cursos/coreano-a0.json`, `seeds/lecciones/a0/`, `seeds/gramatica/a0/`). A1 quedó sin el alfabeto (11 unidades, 27 lecciones) y las pruebas de A0, A1 y A2 cubren todo el nivel y van al final.
- [x] Panel multinivel y repaso adaptativo (23/09/2026): `obtenerMapaNiveles` muestra de A0 a C2 con sus unidades y lecciones (futuros como "Próximamente"), plegables y con el nivel actual destacado; el rediseño usa nodos circulares, cabecera de unidad con progreso y tokens del sistema, sin dependencias nuevas. En repaso, al fallar un ejercicio la IA diagnostica el error y el ejercicio se reencola hasta acertarlo (máximo 3 intentos).
- [x] Fase 2: todo B1 y B2
  - [x] B1 Sejong 3A + 3B (12 unidades y prueba, 26 lecciones estándar, 26 reglas y ninguna huérfana)
  - [x] B2 Sejong 4A + 4B (14 unidades y prueba, 35 lecciones estándar, 33 reglas y ninguna huérfana, con la pasiva y la causativa que llegaron desde C1, las unidades 9 de consumo y 10 de sociedad y medio ambiente y `-았/었더니` en la 11)
  - Auditoría de B1 y B2 del 30/11/2026: huecos, fuentes, matrices y pendientes en `docs/auditoria-b1-b2.md`. La segunda parte de la corrida reescribió las 11 lecciones de B1 que repetían A1 o A2 y movió la pasiva y la causativa a B2. El cierre del 01/12/2026 retiró de B2 las tres reglas que duplicaban B1 y sumó la prueba de nivel de B1 al bloque 6.
- [x] Fase 3: todo C1 y C2
  - [x] C1 Sejong 5A + 5B (12 unidades y prueba, 36 lecciones estándar, 33 reglas y ninguna huérfana)
  - [x] C2 Sejong 6A + 6B (12 unidades y prueba, 33 lecciones estándar, 33 reglas y ninguna huérfana, enfoque mixto gramática y cultura)
  - Auditoría de C1 y C2 del 30/11/2026: huecos, fuentes, matrices y pendientes en `docs/auditoria-c1-c2.md`. C1 y C2 quedaron sin reglas huérfanas, con sus pruebas de nivel ampliadas y la secuencia de reglas renumerada en orden de enseñanza. El cierre del 01/12/2026 sumó cuatro reglas de 5B en C1 y cuatro de TOPIK 6 en C2, y llevó a 33 reglas por nivel.
  - Pendiente de la fase: la prueba final de todo el curso, de A0 a C2, que no se ejecutó en la auditoría de cada nivel.
- [x] Tipo de ejercicio `lectura` (comprensión de lectura) añadido antes de B1 (migración 0009), usado en todos los niveles.
- [ ] A futuro, sin fecha: panel de admin, inglés y portugués, exportar e importar progreso y certificados CEFR

## Checklist de features

Leyenda: [x] hecho, [ ] pendiente, [~] en progreso, [-] descartado.

### MVP (FASES 0 a 7)

- [x] Monorepo con pnpm workspaces y Turborepo
- [x] AGENTS.md como índice maestro
- [x] Herramienta de navegador para verificar (hoy MCP de Playwright)
- [x] apps/web con Next.js 15, Tailwind y shadcn/ui
- [x] packages/db con Drizzle y Supabase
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
- [x] Cascada NVIDIA, Gemini, Groq y Ling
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
- [x] Ajuste de hora del recordatorio
- [x] Modo "racha congelada" (2 por mes, automática)
- [x] Pantalla /diario y corrección con IA
- [x] Compartir progreso con `next/og`
- [x] Modo "solo escuchar" (Media Session API)
- [x] Reto semanal de gramática (disponible toda la semana, énfasis el domingo)
- [x] API Route /api/weekly-challenge
- [x] Sentry (@sentry/nextjs)
- [x] Analytics ligero (analytics_events)
- [x] Playwright E2E (7 tests)
- [-] CI con GitHub Actions (retirado el 01/11/2026: en proyectos personales privados se usan solo los ganchos locales)
- [ ] Unidades 2 a 5 (Números, Familia, Comida, Direcciones)
- [x] Completar A1, A2, B1, B2, C1 y C2 (y A0 Introducción)
- [ ] Panel de admin para cargar contenido
- [ ] Segundo idioma de destino (inglés)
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
