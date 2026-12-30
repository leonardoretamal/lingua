# AGENTS.md

Documento maestro e índice de Lingua. Es la fuente de verdad y se lee completo al inicio de cada sesión de trabajo. Las reglas no viven aquí: viven en los documentos referenciados, que son de lectura obligatoria cuando la tarea toca su área.

Este archivo no debe pasar de 600 líneas. Si una regla nueva es específica de un tema, va a su documento y aquí solo queda la referencia. Prohibido usarlo como cajón de sastre.

## Lectura obligatoria

1. Antes de escribir, modificar o revisar cualquier UI, leer `DESIGN.md`. Es la fuente única de verdad del sistema visual.
2. Leer este índice completo, siempre.
3. Leer los documentos referenciados que apliquen a la tarea.
4. **Declaración de lectura:** al inicio de la tarea, declarar en una línea qué documentos se van a leer y por qué. Si se omite uno que parece relacionado, justificar el motivo.
5. Si durante la tarea aparece la necesidad de una regla que no se leyó, detenerse, leer el documento y continuar.
6. Cargar las skills relevantes antes de tocar código. Para UI, además, las skills de antislop.

## Qué es Lingua

App web tipo Busuu, en español neutro, que enseña idiomas desde cero hasta nivel avanzado. El primer idioma de destino es el coreano (A0 a C2, TOPIK 1 a 6) para hispanohablantes. La arquitectura es agnóstica del idioma de destino: coreano es el primero y la base permite agregar inglés y portugués sin refactor.

- Nombre: Lingua (latín: lengua o idioma).
- Sensación de marca: moderna, minimalista, acogedora, cercana. No corporativa.
- Usuaria objetivo: hispanohablante sin conocimiento previo de coreano, desde el celular (mobile-first).
- La usuaria principal ama la gramática. La pestaña "Ver gramática" y el modo "Gramática profunda" son features de primera clase.

## Stack, infraestructura e IA en una línea

- Stack: monorepo con pnpm y Turborepo; Next.js 15 con App Router, TypeScript estricto, Tailwind v4 y shadcn/ui; PostgreSQL en Supabase con Drizzle; Better Auth con Zod.
- Infraestructura: Vercel para frontend y API, Supabase para datos, Sentry para errores y un cron externo para los recordatorios.
- IA: cascada NVIDIA NIM (Nemotron 3 Ultra, razonamiento apagado en lo interactivo y alto en lo que no bloquea), Gemini, Groq y Vercel AI Gateway, con STT en el dispositivo (TinyASR por WebAssembly) como principal, `/api/stt` como respaldo y voz del navegador para la reproducción.

El detalle, con dependencias, variables de entorno y ramas, está en `docs/agentes/stack-tecnico.md`.

## Skills y agentes

- Skills de antislop instaladas: `antislop`, `antislop-ui`, `antislop-copywriting`, `antislop-human`, `antislop-layoutmobile` y `antislop-code`, del repositorio `miqdadbadjuber/anti-slop`. Se cargan en todo cambio que toque interfaz, texto de producto o comentarios de código.
- Agentes de cierre: `security-auditor` en toda tarea, sin excepción; `reviewer` y `tester` solo si la tarea lo pide.
- El repositorio ya tiene skills propias, así que no se ejecuta `npx autoskill`.
- Herramientas opcionales del entorno: ruflo, claude-flow, graphify y headroom, solo si la sesión las ofrece.

## Idioma e internacionalización

- Lingua es monolingüe en español. No hay i18n y no se extraen textos a un sistema de mensajes.
- El repositorio está escrito en español, incluidos identificadores, tablas, columnas y rutas. Es una excepción documentada en `docs/agentes/reglas-idioma.md`.
- Toda respuesta y documentación va en español neutro latinoamericano, sin voseo, sin emojis y sin guion largo ni guion medio.

## Documentos referenciados

| Documento                                 | Cuándo es obligatorio                                                    |
| ----------------------------------------- | ------------------------------------------------------------------------ |
| `DESIGN.md`                               | Antes de escribir, modificar o revisar cualquier UI                      |
| `docs/agentes/stack-tecnico.md`           | Al agregar dependencias, variables, servicios o rutas de infraestructura |
| `docs/agentes/recomendaciones-stack.md`   | Solo si se pide auditar el stack                                         |
| `docs/agentes/reglas-conducta.md`         | Siempre                                                                  |
| `docs/agentes/reglas-idioma.md`           | Al escribir código, documentación, commits o textos de interfaz          |
| `docs/agentes/reglas-frontend.md`         | Al tocar componentes, páginas, estilos o flujos de pantalla              |
| `docs/agentes/reglas-ui.md`               | Al tocar interfaz, tipografía, colores o hangul                          |
| `docs/agentes/reglas-backend.md`          | Al tocar API Routes, consultas, transacciones o migraciones              |
| `docs/agentes/reglas-seguridad.md`        | Al tocar autenticación, permisos, secretos, datos personales o IA        |
| `docs/agentes/reglas-logs.md`             | Al agregar o cambiar registros                                           |
| `docs/agentes/reglas-git.md`              | Al preparar commits, ramas, ganchos o plantillas                         |
| `docs/agentes/reglas-validacion.md`       | Al cerrar una tarea con revisión de seguridad o antislop                 |
| `docs/agentes/reglas-verificacion.md`     | Al probar en navegador, medir rendimiento o medir cobertura              |
| `docs/agentes/reglas-esperas.md`          | Siempre que haya que esperar un proceso, un servicio o un CI             |
| `docs/agentes/reglas-reporte.md`          | Al entregar el reporte final                                             |
| `docs/agentes/checklist-lanzamiento.md`   | Antes de desplegar o de abrir la app a nuevas personas                   |
| `docs/agentes/trazabilidad-guia-setup.md` | Al adoptar o actualizar la guía de setup                                 |
| `docs/pendientes-setup-ia.md`             | Al revisar qué falta del repositorio (archivo de faltantes)              |
| `docs/producto/estado.md`                 | Al retomar el proyecto o registrar avance                                |
| `docs/producto/roadmap.md`                | Al planificar fases                                                      |
| `docs/producto/contenido.md`              | Al crear o modificar lecciones y reglas gramaticales                     |
| `docs/producto/plataforma.md`             | Al tocar IA, banderas o analítica                                        |
| `docs/producto/base-de-datos.md`          | Al tocar esquema, migraciones o seeds                                    |

## Reglas transversales

Resumen operativo. El texto completo está en los documentos enlazados.

1. Sin scope creep: no se agregan funcionalidades, archivos ni dependencias no pedidas. Se proponen, no se ejecutan.
2. Antes de crear algo, verificar si ya existe. Si existe, se respeta y se sigue.
3. Prohibido instalar dependencias, cambiar versiones o modificar archivos de bloqueo sin autorización.
4. Prohibido commit, push, PR o merge en remoto de forma autónoma. Ver `reglas-git.md`.
5. Prohibidas las marcas de agua y firmas de IA en cualquier artefacto. Ver `reglas-conducta.md`.
6. Prohibido hardcodear colores, tamaños o estilos: solo tokens. Ver `reglas-ui.md`.
7. Prohibido hardcodear datos de negocio: viven en la base o en configuración. Ver `reglas-backend.md`.
8. Prohibido simular datos para evadir fallas de infraestructura.
9. Toda pantalla nueva necesita un punto de entrada visible en el mismo cambio y su registro en "Rutas actuales".
10. Toda espera es por condición real, con tope, nunca por tiempo fijo. Ver `reglas-esperas.md`.
11. Toda variable nueva se agrega a `.env.example` en la misma tarea.
12. Una tarea sin verificación es una tarea incompleta. Ver `reglas-verificacion.md`.

## Conducta

- Idioma y estilo: `docs/agentes/reglas-idioma.md`.
- Preguntas a la persona: selector interactivo con opciones y recomendación marcada.
- Modo Auditoría: solo si se pide, y entrega un reporte sin tocar código.
- Freno antes de producción: cualquier operación sobre producción requiere confirmación explícita.
- El resto de las reglas de conducta está en `docs/agentes/reglas-conducta.md`.

## Git y automatización

- Rama única: `main`. Prohibido crear ramas de entorno.
- El agente puede hacer `git add`, inspeccionar historial y hacer merges locales. No commitea, no pushea y no abre PRs por su cuenta.
- Al cerrar cada fase se entrega la secuencia exacta de comandos para que la persona los ejecute.
- Ganchos: `pre-commit` corre lint-staged y, según el tipo de archivo preparado, formato, lint y typecheck de lo afectado desde `HEAD` más shellcheck si hay shell o archivos de `bin/`; `pre-push` valida según el tipo de archivo cambiado (docs solo formato; código typecheck, lint, test y build) y agrega la validación de migraciones y `.env.example`. Nunca se saltan.
- Sin CI en la nube en un proyecto personal privado. Detalle en `docs/agentes/reglas-git.md`.

## Reporte final

Todo trabajo termina con un reporte estructurado: qué se hizo y por qué, archivos afectados, pruebas ejecutadas, cobertura de las líneas modificadas, pendientes, riesgos, issues, migraciones y un resumen no técnico. Detalle en `docs/agentes/reglas-reporte.md`.

## Arquitectura

Next.js 15 con App Router, componentes en `apps/web/components` y `packages/ui`, lógica de dominio en `apps/web/lib` y paquetes compartidos (`db`, `config`, `types`). Los endpoints son API Routes; no hay servidor separado. Los paquetes se consumen como TypeScript fuente, sin build propio, y Next los transpila con `transpilePackages`.

La estructura completa del monorepo y la decisión de no migrar a Arquitectura Hexagonal están en `docs/agentes/stack-tecnico.md`.

## Rutas actuales

- `/`: portada con encabezado y estado de sesión.
- `/iniciar-sesion` y `/registro`: pantallas de Better Auth; validan la sesión y redirigen a / si es válida.
- `/panel`: dashboard dentro del grupo (principal), con el layout de la aplicación.
- `/gramatica`: pantalla unificada con pestañas Gramática, Números y Alfabeto (`?vista=gramatica|numeros|alfabeto`, por defecto Gramática). La pestaña Gramática es el índice buscable con filtro por nivel CEFR y paginación; las reglas se desbloquean según el nivel alcanzado en el curso (no por el interruptor de gramática profunda) y cada tarjeta y la cabecera explican por qué una regla sigue bloqueada. La bandera `gramatica-profunda` y la preferencia de Ajustes (o el control de la cabecera) deciden si el modo profundo está activo; cuando lo está, se muestran el badge, los ejemplos avanzados, las comparaciones con inglés y chino, la etimología y el botón de práctica profunda, y cuando está apagado esos campos ni se consultan ni viajan al cliente. La pestaña Números explora los 99 números de cada sistema (nativos y sino-coreanos) con paginación por decenas, romanización, traducción y audio, más contadores, duraciones, hora, fechas, números grandes y precios. La pestaña Alfabeto muestra las 47 letras del hangul con romanización, nota de pronunciación, ejemplo con audio y el motor de voz.
- `/alfabeto` y `/numeros`: alias que renderizan la vista unificada de `/gramatica` con su pestaña activa y conservan las anclas (`#fechas`, `#duraciones`, etc.) sin redirigir; la navegación solo muestra Gramática.
- `/estadisticas`: resumen, racha congelada, protección de racha en `#racha` (saldo de puntos, próxima misión, misiones diarias y semanales, próximo fin de semana y canje con confirmación), gráfica de XP de 30 días, historial paginado de lecciones completadas con mejor puntaje, logros y botón Compartir mi progreso.
- `/gramatica/[slug]/profundizar`: práctica profunda a pantalla completa de una regla con ejemplos avanzados; traduce los ejemplos avanzados con opción múltiple, recalcula el puntaje en el servidor y otorga 20 XP solo la primera vez que se aprueba cada regla (60 o más).
- `/gramatica/[slug]/repaso`: repaso a pantalla completa de una regla gramatical concreta (hasta 10 ejercicios, los más débiles primero), fuera del layout principal; respeta sesión y el desbloqueo por nivel de /gramatica y cierra con el flujo de repaso.
- `/chat` y `/chat/[id]`: chat libre con IA dentro del layout principal. El listado muestra el historial paginado, la cuota diaria (50 mensajes en plan gratuito, reinicio a medianoche en la zona horaria de la persona), el selector de proveedor (NVIDIA, Gemini, Groq, Gateway) y de esfuerzo (Rápido, Equilibrado, Profundo según el soporte de cada uno) y el botón de nueva conversación; el detalle muestra el hilo, el contexto de aprendizaje, los bloques de coreano, el uso de contexto, sugerencias curadas con "Más ideas" (consume 1 mensaje), el aviso de respaldo del proveedor, la compactación cuando el contexto se llena y el borrado lógico con confirmación. No otorga XP ni usa streaming.
- `/diario`: diario en coreano con una frase al día corregida por IA, chat de aclaración persistente por entrada e historial paginado. Queda oculto de toda la interfaz (barra de escritorio y barra móvil) por pedido de la usuaria, así que solo se llega por URL directa.
- `/audio`: modo solo escuchar de las frases de una lección, con bucle, pausa configurable, repeticiones y velocidad por frase (shadowing, con grabación y comparación de pronunciación por sonidos y ritmo), fragmentos por puntuación para que el navegador no corte las frases largas, voz coreana elegida por `voiceURI` y Media Session API con anterior y siguiente.
- `/reto`: reto semanal de gramática con 5 respuestas evaluadas por IA, adaptado al nivel CEFR (palabras en A0, frases cortas en A1, oraciones en A2 o superior), disponible toda la semana, con validación local antes de gastar IA (respuestas vacías, repetidas o incompletas), feedback por respuesta con enlace a la regla, dominio por regla y constancia semanal.
- `/llamada`: llamada libre con IA por voz (STT y voz del navegador) sobre la unidad y lección actual de la persona más lo ya pasado; práctica libre sin XP, con contexto real del progreso (nivel, unidad y lección en curso y temas pasados, nunca contenido futuro).
- `/repasos`: sesión de repaso de las tarjetas SM-2 vencidas dentro del layout principal, con el sidebar y la barra superior visibles durante los ejercicios, más los errores de texto libre del reto semanal con su regla y su botón de resuelto.
- `/ajustes`: preferencias de estudio (meta diaria, gramática profunda y recordatorio diario), estado de los proveedores de IA y de voz con Probar conexión por proveedor, y la sección `#racha` con las reglas de protección de racha, el saldo y el estado del próximo fin de semana (enlazada desde el panel y Estadísticas).
- `/lecciones/[slug]`: reproductor de lección a pantalla completa, fuera del layout principal; comprueba el bloqueo por nivel antes de abrir y redirige a /panel si la lección está en un nivel todavía bloqueado.
- `/~offline`: página de respaldo que muestra el service worker cuando no hay conexión.
- `/manifest.webmanifest` y `/sw.js`: manifest e íconos PWA y service worker generado por Serwist.
- `/api/auth/[...all]`: handler de Better Auth.
- `/api/salud`: verificación con withErrorHandler.
- `/api/correct`: corrección con IA de respuestas y tests mixtos.
- `/api/converse`: conversación libre con IA. Acepta un `contexto` opcional (curso, unidad, lección, temas en curso y temas pasados del progreso) y entonces usa el prompt de llamada, limitado a la lección, la unidad y el nivel en curso y lo anterior ya pasado, nunca contenido futuro.
- `/api/chat` (POST con `accion`: `iniciar`, `responder` o `evaluar`): modo chat de la lección con escenario derivado de la lección y la unidad; 3 intercambios en coreano en todos los niveles y veredicto aprobado (70 o más) o reprobado con feedback. El cierre aprobado se registra con `modo: "chat"` en /api/progreso usando la verificación que devuelve esta ruta.
- `/api/llamada` (POST con `accion`: `iniciar`, `responder` o `evaluar`): modo llamada de la lección con tema específico derivado de la lección y la unidad; 4 o 5 intercambios en voz alta y veredicto aprobado (70 o más) o reprobado con feedback. El cierre aprobado se registra con `modo: "llamada"` en /api/progreso usando la verificación que devuelve esta ruta.
- `/api/stt`: respaldo de transcripción con Groq o Cohere Transcribe cuando TinyASR en el dispositivo no está disponible o no carga; el cliente también conserva el respaldo de Web Speech API.
- `/api/tts`: TTS con Gemini (`gemini-3.1-flash-tts-preview`); responde 503 si falta GOOGLE_AI_API_KEY. Sin uso desde el cliente: la reproducción usa solo la voz del navegador (01/10/2026).
- `/api/ia/probar`: prueba de conexión de un proveedor de IA.
- `/api/progreso`: registra el fin de una lección o de una sesión de repaso (user_progress, XP, racha, SM-2 y logros) dentro de una transacción; el servidor recalcula el puntaje de los ejercicios locales (opción múltiple, ordenar, emparejar, lectura y gramática) con los correctores del cliente en lugar de confiar en el número recibido, y valida el bloqueo por nivel antes de registrar una lección. El `modo: "chat"` cierra lecciones tipo `chat` y el `modo: "llamada"` cierra lecciones tipo `llamada`, ambas aprobadas por la IA (XP solo la primera vez, racha y logros, sin tarjetas de repaso); en ambos modos exige `verificacionId` emitido por el servidor en `/api/chat` o `/api/llamada` (fila vigente y sin usar de `lesson_evaluations`). El `modo: "repaso"` valida ejercicios duplicados o ajenos y la misión diaria solo promedia respuestas verificadas en servidor.
- `/api/chat-libre/conversaciones` (GET y POST): lista paginada del chat libre y creación de una conversación con proveedor y esfuerzo.
- `/api/chat-libre/conversaciones/[id]` (GET, PATCH y DELETE): detalle con mensajes paginados, cambio de título/ajustes y borrado lógico de la conversación propia.
- `/api/chat-libre/conversaciones/[id]/mensajes` (POST): envía un mensaje con idempotencia, valida la cuota diaria, arma el contexto desde el progreso, llama a la cascada de IA con el proveedor y esfuerzo elegidos, guarda ambos mensajes y devuelve el metadata de proveedor, modelo, esfuerzo, latencia y tokens. Si el contexto está lleno responde 409 sin gastar cuota.
- `/api/chat-libre/conversaciones/[id]/compactar` (POST): resume los mensajes activos en `chat_conversations.resumen`, avanza `resumen_hasta`, consume 1 mensaje de la cuota y deja el chat listo para seguir en la misma conversación.
- `/api/chat-libre/sugerencias` (POST): sugerencias de inicio deterministas según el contexto, o "Más ideas" con IA (consume 1 mensaje de la cuota).
- `/api/gramatica/profundizar` (POST): evalúa la práctica profunda de una regla desbloqueada, recalcula el puntaje en el servidor y registra el intento en `deep_grammar_practices` otorgando 20 XP una sola vez por regla.
- `/api/racha/proteger` (POST): canjea el fin de semana indicado con los puntos de protección de la propia persona dentro de una transacción; exige 40 puntos y evita doble canje.
- `/api/preferencias`: guarda la meta diaria y el modo Gramática profunda.
- `/api/analytics` (POST): registra un evento del cliente en analytics_events (hoy solo `audio_iniciado`), con sesión, Zod y rate limit; la bandera `analytics` habilita o desactiva todo el registro de eventos.
- `/api/journal` (GET y POST) y `/api/journal/[id]` (DELETE): diario con corrección por IA, paginación cursor-based y soft delete.
- `/api/journal/[id]/aclarar` (POST): chat de aclaración del diario; guarda el hilo en `journal_entries.clarifications` y devuelve la frase correcta para la intención.
- `/api/refutar` (POST): re-evaluación con IA del reclamo de la persona sobre una corrección (ejercicios de respuesta por IA y de voz).
- `/api/repaso/diagnostico` (POST): en el repaso, la IA explica el error concreto de un ejercicio fallado y da una pista (`promptDiagnosticoRepaso`); se cachea y respeta el rate limit.
- `/api/og/progreso`: imagen PNG del progreso con el ImageResponse de next/og (requiere sesión).
- `/api/weekly-challenge` (GET y POST): reto semanal de gramática, crea el reto de la semana y evalúa las 5 respuestas con el formato del nivel CEFR actual (palabras, frases cortas u oraciones).
- `/api/push/suscribir`, `/api/push/desuscribir` y `/api/push/preferencias`: alta, baja y hora del recordatorio push (sesión, Zod y rate limit).
- `/api/cron/recordatorios`: envío diario de recordatorios; requiere `Authorization: Bearer $CRON_SECRET` y lo dispara un programador externo cada hora.
- Middleware: protege /panel, /lecciones, /repasos, /diario, /audio, /reto, /llamada y /chat (redirige a /iniciar-sesion con destino) según la presencia de la cookie de sesión.

Al agregar una ruta, registrarla en esta lista y, si corresponde, en el matcher del middleware.

## Base de datos

Supabase con Drizzle, migraciones con drizzle-kit y seeds en JSON validados con Zod. Las tablas, el estado del esquema y el contenido sembrado están en `docs/producto/base-de-datos.md`.

## Contenido y metodología

La pedagogía, los tipos de ejercicio, la progresión por niveles y el procedimiento para crear lecciones y reglas están en `docs/producto/contenido.md`.

## Estado y roadmap

El avance por fases, los pendientes, el feedback de la usuaria y el roadmap están en `docs/producto/estado.md` y `docs/producto/roadmap.md`.

## Verificación rápida

```
pnpm typecheck
pnpm lint
pnpm test
```

Cuando el cambio toca rendimiento o interfaz, la medición local se hace con `pnpm perf` (presupuestos y comandos en `docs/agentes/reglas-frontend.md`).

La verificación en navegador, la cobertura, el rendimiento y el cierre antes del push están en `docs/agentes/reglas-verificacion.md`. Los E2E por CLI se retiraron el 15/12/2026 por decisión de la persona responsable.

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
