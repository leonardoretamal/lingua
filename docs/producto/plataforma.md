# Plataforma: IA, banderas y analítica

Descripción técnica de las piezas transversales de Lingua. Se extrajo de `AGENTS.md` el 01/11/2026.
Las reglas de seguridad y de costo de IA viven en `docs/agentes/reglas-seguridad.md`.

## Proveedores y cascada

Cascada manual, nunca OmniRoute; el proveedor 'ling' usa Vercel AI Gateway. El margen por proveedor en conversación va de 8 a 15 segundos:

1. NVIDIA NIM con Nemotron 3 Ultra 550B, proveedor principal: capa gratuita y respuestas JSON válidas en menos de 3 segundos con el razonamiento apagado. Modelo: nvidia/nemotron-3-ultra-550b-a55b. El cliente inyecta `chat_template_kwargs.enable_thinking = false` por un `fetch` propio para apagar el razonamiento; las tareas que se benefician de pensar, como la corrección del diario, la explicación, el diagnóstico de repaso y la refutación, piden `reasoning_effort = high` con un corte de 25 segundos.
2. Fallback 1: Google Gemini 3.6 Flash, con pensamiento mínimo (gemini-2.5-flash quedó retirado para cuentas nuevas). Modelo: gemini-3.6-flash.
3. Fallback 2: Groq con GPT OSS 120B, con structuredOutputs desactivado y la palabra JSON en el prompt porque Groq exige el modo json_object, más razonamiento bajo (reasoningEffort low) y 1200 tokens de salida para que quepan el razonamiento y el JSON. Modelo: openai/gpt-oss-120b.
4. Fallback 3: Vercel AI Gateway con Gemini 2.5 Flash, modelo verificado del free tier. Modelo: google/gemini-2.5-flash. DeepSeek V4.1 Flash vía Gateway queda fuera de la cascada porque el plan gratuito de Vercel no lo incluye; el proveedor 'deepseek' se conserva como valor histórico del enum.

- Toda llamada a IA pasa por API Routes para no exponer llaves.
- STT: TinyASR en el dispositivo (WebAssembly, un hilo, modelo de coreano en el navegador) como camino principal; cuando no carga o no es soportado se conserva el respaldo de `/api/stt` (Groq y Cohere Transcribe) y Web Speech API. Ver "STT y revisión de audio".
- TTS: solo la voz del navegador (`speechSynthesis`) en lecciones, modo audio y alfabeto. La ruta `/api/tts` con Gemini (`gemini-3.1-flash-tts-preview`, voz `Kore`) queda en el código sin uso desde el cliente desde el 01/10/2026, porque Gemini se equivocaba en la pronunciación del coreano y sonaba a la vez que la voz del navegador. Las dos vías de Cloudflare quedaron descartadas en la FASE 7: Edge TTS rechazaba las síntesis con 400 desde el 07/09/2026 y Workers AI MeloTTS fallaba con 3043 desde julio.

### Orden por endpoint (30/11/2026)

El orden de la cascada se ajusta por endpoint con evidencia de cada corrida:

- `/api/correct` prueba Groq primero (responde en cerca de un segundo) y deja Gemini de respaldo con 15 s.
- Las tareas que toleran esperar (corrección del diario, explicación, diagnóstico de repaso y refutación) usan el razonamiento alto de NVIDIA con un corte de 25 s; la conversación y la corrección en línea lo mantienen apagado.
- El reto semanal usa un parser tolerante porque Groq devuelve otro formato, y da 15 s de margen.

### Chat libre (`/api/chat-libre`, 21/12/2026)

- Catálogo verificado el 2026-12-21 en `apps/web/lib/chat-libre/catalogo.ts`: NVIDIA Nemotron 3 Ultra (1.048.576 de contexto y 32.768 de salida), Gemini 3.6 Flash (1.048.576 y 65.536), Groq GPT-OSS 120B (131.072 y 65.536) y Gateway Gemini 2.5 Flash (1.000.000 y 65.535). No se inventan cuotas no publicadas por el proveedor: la cuota de Lingua es la de 50 mensajes diarios por persona en plan gratuito, reiniciada a medianoche en la zona horaria del perfil (`reminder_timezone`).
- El proveedor preferido se elige en la UI o se guarda en `chat_preferences`; la cascada propia del chat lo intenta primero y recurre a los demás proveedores disponibles en orden, marcando la respuesta como respaldo (`isFallback` y `fallbackReason` con motivos breves `proveedor:motivo`, nunca URLs ni detalles internos). Cada respuesta registra proveedor, modelo, esfuerzo, latencia y tokens en `chat_messages` y `ai_logs`.
- Esfuerzos: Rápido, Equilibrado y Profundo. NVIDIA mapea `enable_thinking: false`, `reasoning_effort: medium` y `high`; Gemini `thinkingLevel: minimal|medium|high`; Groq `reasoningEffort: low|medium|high` con `structuredOutputs: false`; Gateway solo ofrece Rápido y Profundo.
- El contexto se arma con el nivel, la unidad y la lección actuales, los temas ya pasados, los errores pendientes y el vocabulario débil, sin adelantar contenido futuro. Se envían como máximo los últimos 20 mensajes activos; cuando la estimación supera el 80 % de la ventana se avisa y, al llenarse, se bloquea el envío y se ofrece "Compactar y seguir en este chat" (resume lo activo, guarda `resumen` y `resumen_hasta` y consume 1 mensaje de cuota; si la conversación ya no existe, devuelve la cuota reservada) o empezar una conversación nueva. La interfaz avisa que los mensajes y el contexto de progreso se envían al proveedor elegido. Las lecturas de mensajes del chat verifican también el dueño y que la conversación no esté borrada.
- Las sugerencias iniciales son deterministas por contexto; "Más ideas" pide sugerencias a la IA con caché y consume 1 mensaje de cuota. El chat no usa streaming, no otorga XP y las llamadas de chat libre no se sirven desde `ai_cache`.

### Compatibilidad de proveedores

- En `generateObject`: `providerOptions.google.thinkingConfig.thinkingLevel = minimal`, `groq.structuredOutputs = false` y `groq.reasoningEffort = low`; el tope de salida de conversación es de 1200 tokens para que el razonamiento no trunque el JSON.
- Los prompts de sistema piden explícitamente un objeto JSON porque el modo json_object de Groq lo exige.

## STT y revisión de audio (30/12/2026)

- TinyASR (`https://github.com/dkaraush/tinyasr`, Apache License 2.0) corre en el navegador con WebAssembly de un solo hilo: `tinyasr-relaxed.wasm` con validación y respaldo `tinyasr.wasm`, sin cabeceras COOP/COEP. El worker y los Wasm se sirven desde `apps/web/public/tinyasr/` y no entran en el bundle inicial: se cargan bajo demanda al primer uso del micrófono.
- El modelo de coreano `ko.tzf.gz` (SHA-256 y tamaño fijados en `lib/voz/tinyasr/modelos.ts`) y el VAD `silero_vad.onnx.gz` se descargan del repositorio oficial de HuggingFace en la versión fijada, verifican su huella y se guardan en Cache Storage del navegador; el audio de la persona nunca se guarda en caché. La primera descarga se muestra con progreso y, si falla, se avisa y se usa el respaldo.
- Mientras se graba se muestra la transcripción parcial y final en hangul con romanización revisada debajo (`lib/voz/romanizacion.ts`, reglas de sílabas, 받침, enlace, asimilación y diptongos). Al detener (manual o por la auto-detección de silencio de siempre) el texto final alimenta el mismo puntaje y las mismas evaluaciones de voz que antes.
- Un indicador visible del motor de transcripción acompaña a todos los controles con micrófono antes, durante y después de grabar: "TinyASR (en el dispositivo)" (o "Preparando TinyASR... X%" con progreso mientras carga el motor) cuando escucha TinyASR, "Respaldo en línea" cuando se usa `/api/stt` y "Voz del navegador" cuando el respaldo recurre a Web Speech API. El estado tipado sale de `useTranscripcion` (campo `motor`), la lógica visible vive en `lib/voz/motor-transcripcion.ts` y el componente `EtiquetaMotorTranscripcion` usa solo tokens del sistema, icono, texto visible y etiqueta accesible para lectores de pantalla.
- Referencia de uso del micrófono: ejercicios de voz (pronunciar y dictado), conversación, llamada de lección, llamada libre y modo audio/shadowing.
- Revisión del audio propio: el proveedor de sesión de audio acumula en memoria del navegador la voz de la persona (solo los bloques PCM de 16 kHz de sus grabaciones; nunca la voz de la IA) y al terminar la lección, el veredicto de la llamada o el resultado de la llamada libre muestra la tarjeta "Tu audio" con reproductor, descarga en WAV y el aviso de que es temporal y se borra al avanzar o salir. No se sube a ningún servidor ni se persiste en almacenamiento del navegador.

## Transparencia

Metadata por respuesta:

```
provider: 'nvidia' | 'gemini' | 'groq' | 'ling' | 'deepseek' (histórico)
isFallback: boolean
fallbackReason?: string
latencyMs: number
effort?: 'rapido' | 'equilibrado' | 'profundo'
model?: string
inputTokens?: number
outputTokens?: number
```

`fallbackReason` solo lleva motivos breves (`proveedor:tiempo`, `proveedor:formato`, `proveedor:error`), separados por `; `; el detalle largo con la primera línea del error queda solo en `ai_logs`.

Badges:

- Proveedor principal: punto verde discreto con el nombre del modelo.
- Gemini de respaldo: badge ámbar más "Respaldo: Gemini".
- Groq de respaldo: badge naranja más "Respaldo: Groq".
- Gateway de respaldo: badge celeste más "Respaldo: Gateway".
- Todos fallan: mensaje amable y botón Reintentar.

Cada respuesta queda registrada en ai_logs.

## Prompts

Corrección: profesor nativo del idioma de destino para hispanohablantes. Devuelve JSON con isCorrect, score (0 a 100), feedback en español neutro y breve, correction, explanation opcional, grammarRuleApplied opcional y nextHint opcional.

Conversación: amigo nativo conversando. Responde en el idioma de destino simple, con traducción al español entre paréntesis. Corrige errores de forma natural.

Reto semanal: evalúa 5 oraciones con la regla indicada. JSON con feedback por oración y resumen final con score.

Refutación (`promptRefutacion`, `/api/refutar`): revisa el reclamo de la persona sobre una corrección previa; si la respuesta cumple el objetivo, la marca correcta y sube el score, y reconoce el error cuando la corrección anterior se equivocó. Devuelve el mismo JSON que la corrección.

Aclaración del diario (`promptAclaracionDiario`, `/api/journal/[id]/aclarar`): la persona explica qué quería decir y la IA devuelve en correction la frase en coreano que expresa su intención y en explicacion un comentario breve.

Diagnóstico de repaso (`promptDiagnosticoRepaso`, `/api/repaso/diagnostico`): explica el error concreto de un ejercicio fallado y da una pista.

Chat y llamada (`/api/chat` y `/api/llamada`): escenario derivado de la lección y la unidad, con 3 intercambios en el chat y 4 o 5 en la llamada, y veredicto aprobado (70 o más) o reprobado con feedback.

Chat libre (`promptChatLibre` y `promptSugerenciasChatLibre`): tutor de coreano para hispanohablantes con el contexto real de progreso, guía curada de la app (cómo funcionan lecciones, repasos, audio, llamada, reto, racha, gramática profunda y ajustes), bloqueo de contenido futuro y respuesta en JSON con texto y bloques de coreano opcionales; las sugerencias parten del mismo contexto y de las reglas de la app.

## Caché

Las respuestas de IA se cachean en Supabase (tabla ai_cache) para evitar llamadas repetidas. La vigencia es de 7 días y la clave incluye endpoint y payload. La segunda llamada idéntica se sirve desde la caché con latencyMs 0.

## Feature flags

Helper `isFeatureEnabled` que consulta la tabla feature_flags con caché. Las features nuevas y experimentales se activan o desactivan por flag, sin tocar código. La tabla incluye nombre, descripción, habilitado y metadatos. El seed de banderas usa `onConflictDoUpdate`, así que el JSON es la fuente de verdad.

Banderas vigentes: `gramatica-profunda`, `reto-semanal`, `notificaciones-push`, `diario`, `compartir-progreso`, `modo-audio`, `modo-llamada` y `analytics`. `gramatica-profunda` se agregó al seed el 21/12/2026 y controla, junto con la preferencia de Ajustes, si el modo profundo está disponible y si sus campos se consultan.

### Protección de racha (21/12/2026)

- Se conservan las 2 congeladas automáticas mensuales y se suman puntos de protección en `user_xp.protection_points`. El fin de semana completo (sábado y domingo siguientes) cuesta 40 puntos y se canjea manualmente con confirmación; el canje se guarda en `protected_weekends` y los movimientos en `protection_point_movements`.
- Misiones diarias: lección aprobada (+10), repaso del día con al menos 5 ejercicios y promedio 60 o más (+10) y meta diaria de XP (+10). Semanales: reto semanal (+20) y constancia con al menos 4 días distintos de práctica (+20). La zona horaria es la del perfil y cada misión tiene clave única por persona, fecha o semana, de modo que no se cobra dos veces.
- La misión del reto semanal solo se cobra con un puntaje de 60 o más; la constancia cuenta días distintos con práctica registrada en `practice_days`. El cierre de una lección de chat o llamada exige la verificación emitida por el servidor en `lesson_evaluations`, que se consume una sola vez; el progreso no confía en el puntaje del cliente. La XP diaria y la misión de meta se calculan con `practice_days.xp_ganado`, no con el XP histórico de `user_progress`.
- La protección se muestra en `/estadisticas#racha`, en el panel (saldo y próxima misión) y en `/ajustes#racha`. No hay tienda, monedas ni logros nuevos.

## Analytics

Tabla analytics_events para eventos ligeros. Cursor-based en listados cronológicos. Hard delete permitido para eventos viejos, a diferencia de las entidades auditables. El helper `lib/analytics.ts` tiene catálogo Zod y `registrarEvento`; la ruta `/api/analytics` recibe eventos del cliente y la bandera `analytics` habilita o desactiva todo el registro.
