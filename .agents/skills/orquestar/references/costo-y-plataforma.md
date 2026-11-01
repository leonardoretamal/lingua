# Costo y plataforma (Claude Code y opencode + DeepSeek)

Regla del usuario (24-sep-2026): el consumo de su cuota manda. Modelo barato
para TODO, y el modelo pesado solo si es muy crítico o extremadamente
necesario, con aprobación previa. Esfuerzo `high`, nunca `max` cuando se usa
DeepSeek en opencode.

## 1. Regla común

- **Modelo barato por defecto** en el orquestador y en todo subagente.
- **Modelo pesado** solo si es muy crítico o extremadamente necesario (una
  decisión cuyo error sea irreversible o costoso de verdad), y siempre con
  aprobación previa del usuario, diciendo cuánto más cuesta. "El ticket toca
  seguridad o pagos" no basta por sí solo.
- Ningún subagente sube de modelo por su cuenta: termina con `ESCALACION` y
  espera.

| Plataforma | Barato (por defecto) | Pesado (solo crítico, con aprobación) |
|---|---|---|
| Claude Code | Sonnet 5.5 (`model: "sonnet"` explícito en cada `Agent`; el parámetro solo acepta alias, no IDs completos) | Opus 5.5 (2x), Fable 5.1 (5x) |
| opencode | DeepSeek V4.1 Flash | DeepSeek V4 Pro |

## 2. Detectar la plataforma

- **Claude Code:** tienes las herramientas `Agent`, `SendMessage` y
  `AskUserQuestion`.
- **opencode:** no las tienes con esos nombres; tu herramienta para lanzar
  subagentes es Task. Si dudas de dónde estás, pregunta al usuario.

## 3. Claude Code

- El encabezado de la skill pide Sonnet con esfuerzo `high`, pero solo dura
  el turno actual. Mira qué modelo eres: si eres Opus o Fable, dilo en una
  línea (cuesta 2x o 5x en su cuota) y pregunta con `AskUserQuestion` si
  cambia a Sonnet con `/model` o continúa igual.
- Nunca omitas `model` en una llamada a `Agent`: hereda el de la sesión.

## 4. opencode + DeepSeek

- **Esfuerzo: `high`, nunca `max`.** `max` consume mucho de la cuota del
  usuario. Se elige en el picker de variante de opencode; la skill no puede
  fijarlo, así que al arrancar recuérdaselo al usuario en una línea. El
  campo `effort` del encabezado es de Claude Code y no aplica aquí.
- **Modelo:** DeepSeek V4.1 Flash, elegido en el picker (no se pasa `-m`).
  Verifica el ID real con `opencode models`; el 24-sep-2026 aparecen
  `opencode/deepseek-v4.1-flash` y `opencode-go/deepseek-v4.1-flash`. El
  `deepseek-v4-flash-vision-exp` es el modelo viejo. El pesado es
  `deepseek-v4-pro`: solo crítico y con aprobación.
- **Arranque (BuyBolivia; otro repo usa su propio lanzador):** `cd ~/dev/buybolivia && bin/lupe-start opencode
  --no-headroom --fresh --auto`.
- **Subagentes (documentado por opencode):** un agente primario los lanza
  con Task, pueden correr en paralelo, y sin modelo propio usan el del
  primario. No fijes un modelo más caro en ninguno.
- **Navegador en opencode:** un solo MCP `playwright`, ver `references/navegador.md`.
- **Agentes de cierre:** el bridge NO importa `.claude/agents/*.md` como
  subagentes. Para `security-auditor` (siempre) y, solo si el usuario los pidió, `reviewer` y `tester`, lanza un
  subagente con Task, con la orden de leer con Read el `.md` real
  (`.claude/agents/v3/security-auditor.md`, `.claude/agents/core/reviewer.md`,
  `.claude/agents/core/tester.md`) y aplicarlo sobre el diff del ticket. La
  compuerta de cierre y el `EVIDENCIA_CIERRE` se exigen igual.
- **Preguntas:** no hay un selector confirmado. Plantea la duda en el chat con
  opciones y tradeoffs, y espera la respuesta antes de seguir.
- **Esfuerzo por agente:** opencode documenta `reasoningEffort` en la
  configuración de un agente. Si el usuario define agentes propios, deben
  llevar `high`. La skill no toca su configuración.

## 5. Sin verificar en opencode

Continuar un subagente con contexto (equivalente a `SendMessage`), el
comportamiento de los campos `model` y `effort` del encabezado de la skill,
y el uso de los MCP de Ruflo desde opencode. Si algo de eso no funciona,
detente y dilo con el error real; no improvises. Si no puedes continuar un
subagente, lanza uno nuevo con el contexto mínimo (el estado vive en el
expediente y en la rama) y avísalo.
