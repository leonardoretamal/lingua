# Costo y plataforma (opencode, omp y cualquier otro TUI)

El costo manda y hoy hay un solo modelo: **DeepSeek V4.1 Flash 1017** de `opencode-go`. Claude está deshabilitado desde el 2026-11-28 (no hay suscripción) y ningún modelo de Anthropic se usa en ningún rol ni repo. Este archivo cubre solo lo propio de cada plataforma; peldaños y sintaxis de `model`: `references/modelo-por-familia.md`.

## 1. Regla común

- `model` explícito en TODA llamada, siempre `opencode-go/deepseek-v4.1-flash` con `low` o `high`.
- Nunca la variante `max`; `medium` y `xhigh` no existen para este modelo.
- Un modelo más caro (`deepseek-v4-pro` u otro) solo si el usuario lo pide expresamente en esa corrida, diciendo cuánto más cuesta. «El ticket toca seguridad o pagos» no basta.
- Ningún subagente sube de modelo ni variante por su cuenta: termina con `ESCALACION` y espera; decide el orquestador.
- Plataforma que no puede lanzar DeepSeek (Claude Code): se declara el bloqueo y se ofrece opencode u omp; nunca se sustituye en silencio.

## 2. Detectar la plataforma

Por las herramientas que tienes, nunca por suposición:
- **Claude Code:** tienes `Agent`, «selector» y el tablero `TaskCreate`/`TaskUpdate`.
- **opencode:** lanzas subagentes con `subagent` o Task.
- **omp:** tienes `task` (con `tasks[]`), `ask`, `todo`, `wait` y lees ajustes con `cfg://` (sección 6).
- **Otro TUI o CLI:** sección 7. Si dudas de dónde estás, pregunta al usuario.

## 3. Claude Code

No se usa para corridas: sin suscripción y con `model` limitado a alias de Anthropic, no puede lanzar DeepSeek. Si el usuario lo abre igual, dilo en una línea y ofrece correr desde opencode u omp; no cambies el modelo por tu cuenta.

## 4. opencode (DeepSeek u otra familia)

- **Modelo y variante:** se verifican con `opencode models --standalone` (sin `--standalone` falla en esta máquina con `ServiceUnavailableError: Location plugins did not finish activating`); no se asume ninguno. DeepSeek V4.1 Flash expone `low`, `high` y `max` (no `medium`); `max` está prohibido. IDs reales: `opencode/deepseek-v4.1-flash` y `opencode-go/deepseek-v4.1-flash`; `deepseek-v4-flash-vision-exp` es el modelo viejo.
- **Subagentes:** un agente primario los lanza con `subagent` o Task, en paralelo, y aceptan `model` con la forma `proveedor/modelo#variante`. Pásalo siempre explícito, con el peldaño del ticket.
- **Arranque (BuyBolivia; otro repo usa su propio lanzador):** `cd ~/dev/buybolivia && bin/lupe-start opencode --no-headroom --fresh --auto`.
- **Navegador:** un solo MCP `playwright`, ver `references/navegador.md`.
- **Agentes de cierre:** el bridge NO importa `.claude/agents/*.md` como subagentes. Para `security-auditor` (siempre), `i18n-checker` (solo si el repo usa i18n y el diff toca i18n) y, solo si el usuario los pidió, `reviewer` y `tester`, lanza un subagente con Task con la orden de leer con Read el `.md` real (`.claude/agents/v3/security-auditor.md`, `~/.claude/agents/i18n-checker.md`, `.claude/agents/core/reviewer.md`, `.claude/agents/core/tester.md`) y aplicarlo sobre el diff del ticket. La compuerta de cierre y el `EVIDENCIA_CIERRE` se exigen igual.
- **Preguntas:** `question` (selector nativo). Si no aparece, plantea la duda en el chat con opciones y tradeoffs y espera la respuesta.

## 5. Continuidad de una unidad en opencode

No hay conversación con un subagente: cada uno corre hasta terminar. Para seguir una unidad se lanza un líder de continuación sobre la misma rama, con el archivo de traspaso como entrada (`references/tramos-y-traspaso.md`); nunca se reanuda "por mensaje". Sin verificar en opencode: el efecto real de la variante en el consumo de tokens (con DeepSeek V4.1 Flash la medición es ruidosa) y el uso de los MCP de Ruflo. Si algo falla, detente y dilo con el error real; no improvises.

## 6. omp

- **Subagentes:** `task` con `tasks[]`; cada uno corre hasta terminar y devuelve UN resultado, sin conversación de ida y vuelta. Por eso el líder trabaja todo el flujo en un solo turno hasta `PR_ABIERTO` y lanza sus agentes de cierre con `task`. El tablero es `todo`; las preguntas, `ask`.
- **Modelo por llamada:** depende del ajuste `task.perCallModel` (`cfg://task/perCallModel`: `off`, `eval`, `on`); léelo antes de lanzar. Con `on` pasa `model` como `proveedor/modelo[:nivel]` con el peldaño del ticket, solo con modelos aprobados (rol configurado, frontmatter del agente o modelo del padre); si se rechaza por modelo no aprobado, reintenta UNA vez con el modelo del padre y declara el cambio. Con `off`, omite `model` (se rechaza si lo pasas): el subagente hereda el del agente configurado; declara en el informe qué modelo real usó (sale del transcript del subagente). Detalle en `references/modelo-por-familia.md`. Cambiar el ajuste exige aprobación del usuario; nunca por tu cuenta.
- Las skills viven en `~/.omp/agent/skills/` y los scripts se invocan por su ruta real (`~/.claude/skills/orquestar/scripts/`).

## 7. Otro TUI o CLI no listado

Regla portátil: (1) detecta qué herramienta lanza subagentes y si acepta parámetro de modelo; (2) si lo acepta, pásalo siempre explícito con el peldaño del ticket y la sintaxis documentada; si lo rechaza o no existe, omítelo y declara el modelo real que heredó; (3) usa la herramienta de preguntas nativa si existe, si no, plantea la duda en el chat con opciones; (4) sin tablero nativo, texto plano; (5) un subagente que no puede continuarse se relanza con el contexto mínimo (la rama y el traspaso). Todo lo demás (familia, peldaño, guardarraíles, compuerta) no cambia con la plataforma.

## 8. Matriz de piezas por arnés

| Pieza | omp | opencode TUI | Claude Code CLI |
|---|---|---|---|
| Agentes `orq-leader` y `orq-verifier` | copia generada por `~/.omp/bin/omp-global-sync.mjs` (no editar a mano) | fuente en `~/.config/opencode/agents/` | fuente en `~/.claude/agents/` |
| Permiso del líder para lanzar su ronda | `spawns: "*"`; el parche vive en `~/.omp/bin/omp-global-sync.mjs` y lo escribe al copiar el agente | `permissions: - action: subagent, effect: allow` | herramienta de subagentes del líder |
| Presupuesto de requests | `task.agentSoftRequestBudget` = `{"orq-leader": 1000}` | no existe | no existe |
| Modelo explícito por llamada | `opencode-go/deepseek-v4.1-flash:low|:high` con `task.perCallModel` en `on` | `opencode-go/deepseek-v4.1-flash#low|#high` | no se usa |
| Candado de hooks (`gen-lefthook-lock.py`) | sí | sí | sí |
| Puerta de carga antes de cada lanzamiento (`puerta-carga.sh`) | sí | sí | sí |
| Navegador visible (Playwright MCP) | uno compartido | uno compartido | uno compartido |

Cambiar de arnés no cambia la skill: los agentes de `~/.config/opencode/agents/` y `~/.claude/agents/` son la fuente y el sync de omp regenera su copia; si editas una copia de omp a mano, el siguiente sync la pisa.

## 9. La máquina

Hechos reales de esta máquina: 6 núcleos, ~9 GB de RAM y 4 GB de swap, fijados en el `.wslconfig` del usuario (`[wsl2] memory=9GB, processors=6, swap=4GB`). **La skill NUNCA edita `.wslconfig`**: la Fase 0 mide RAM y swap reales y, si conviene subir memoria o swap, lo dice en una línea con el número sugerido.

Los topes de paralelismo salen de esos valores, no de números fijos: `puerta-carga.sh` abre con `min(3, núcleos/2, RAM_GB/2.5)` líderes a la vez (mínimo 1) y exige 2,5 GB de MemAvailable, swap usada ≤ 50 % y carga ≤ 1,5 × núcleos; `pesado.sh` da `min(núcleos/2, RAM_GB/3)` turnos pesados, mínimo 1.
