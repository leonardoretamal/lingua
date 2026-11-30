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
- STT: Cohere Transcribe, con fallback a Web Speech API.
- TTS: solo la voz del navegador (`speechSynthesis`) en lecciones, modo audio y alfabeto. La ruta `/api/tts` con Gemini (`gemini-3.1-flash-tts-preview`, voz `Kore`) queda en el código sin uso desde el cliente desde el 01/10/2026, porque Gemini se equivocaba en la pronunciación del coreano y sonaba a la vez que la voz del navegador. Las dos vías de Cloudflare quedaron descartadas en la FASE 7: Edge TTS rechazaba las síntesis con 400 desde el 07/09/2026 y Workers AI MeloTTS fallaba con 3043 desde julio.

### Orden por endpoint (30/11/2026)

El orden de la cascada se ajusta por endpoint con evidencia de cada corrida:

- `/api/correct` prueba Groq primero (responde en cerca de un segundo) y deja Gemini de respaldo con 15 s.
- Las tareas que toleran esperar (corrección del diario, explicación, diagnóstico de repaso y refutación) usan el razonamiento alto de NVIDIA con un corte de 25 s; la conversación y la corrección en línea lo mantienen apagado.
- El reto semanal usa un parser tolerante porque Groq devuelve otro formato, y da 15 s de margen.

### Compatibilidad de proveedores

- En `generateObject`: `providerOptions.google.thinkingConfig.thinkingLevel = minimal`, `groq.structuredOutputs = false` y `groq.reasoningEffort = low`; el tope de salida de conversación es de 1200 tokens para que el razonamiento no trunque el JSON.
- Los prompts de sistema piden explícitamente un objeto JSON porque el modo json_object de Groq lo exige.

## Transparencia

Metadata por respuesta:

```
provider: 'nvidia' | 'gemini' | 'groq' | 'ling' | 'deepseek' (histórico)
isFallback: boolean
fallbackReason?: string
latencyMs: number
```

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

## Caché

Las respuestas de IA se cachean en Supabase (tabla ai_cache) para evitar llamadas repetidas. La vigencia es de 7 días y la clave incluye endpoint y payload. La segunda llamada idéntica se sirve desde la caché con latencyMs 0.

## Feature flags

Helper `isFeatureEnabled` que consulta la tabla feature_flags con caché. Las features nuevas y experimentales se activan o desactivan por flag, sin tocar código. La tabla incluye nombre, descripción, habilitado y metadatos. El seed de banderas usa `onConflictDoUpdate`, así que el JSON es la fuente de verdad.

Banderas vigentes: `notificaciones-push`, `diario`, `compartir-progreso`, `modo-audio`, `reto-semanal` y `analytics`.

## Analytics

Tabla analytics_events para eventos ligeros. Cursor-based en listados cronológicos. Hard delete permitido para eventos viejos, a diferencia de las entidades auditables. El helper `lib/analytics.ts` tiene catálogo Zod y `registrarEvento`; la ruta `/api/analytics` recibe eventos del cliente y la bandera `analytics` habilita o desactiva todo el registro.
