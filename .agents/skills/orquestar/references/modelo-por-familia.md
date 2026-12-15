# Modelo y variante de los subagentes: DeepSeek V4.1 Flash únicamente

**Estado desde el 2026-11-28: Claude deshabilitado.** Leonardo ya no tiene la suscripción: ningún modelo de Anthropic (Haiku, Sonnet, Opus, Fable) se usa en ningún rol, repo, modo ni plataforma, tampoco en buybolivia ni bridgelatam. Todo corre con **DeepSeek V4.1 Flash 1017** de `opencode-go`. El modo «Claude primero» y el interruptor por cuota quedaron en el historial de git; no se mantiene código muerto para ellos.

## 1. Modelo único

1. **Orquestador:** el modelo con que el usuario abrió la sesión (hoy `opencode-go/deepseek-v4.1-flash`). No se cambia por su cuenta.
2. **Todo lo que se lanza** (líderes, tramos, continuaciones, correcciones, `researcher`, clasificador de dificultad, ayudantes, `i18n-checker`, `security-auditor`, `orq-verifier`, `reviewer`, `tester`) usa `deepseek-v4.1-flash` de `opencode-go`, con `model` explícito en TODA llamada.
3. **Variantes:** solo `low` y `high`. Nunca `max`; `medium` y `xhigh` no existen para este modelo. `deepseek-v4-pro` u otro modelo solo si el usuario lo pide expresamente en esa corrida, diciendo cuánto más cuesta; «el ticket toca seguridad o pagos» no basta.
4. **Plataforma que no lanza el modelo pedido:** se declara el bloqueo y se ofrece cambiar de plataforma; NEVER se sustituye en silencio por un modelo de otra familia.

## 2. Peldaño por dificultad

| Rol o trabajo | Variante |
|---|---|
| Clasificador de dificultad, lectura, consulta, `researcher` | `low` |
| Líderes, tramos, continuaciones, correcciones, ayudantes, `i18n-checker`, `security-auditor`, `orq-verifier`, `reviewer`, `tester` | `high` |

Un ticket siempre va en `high`, aunque parezca simple: la dificultad cambia el **encargo** (tramos, plan previo, revisión más a fondo), no el modelo. Ante duda, `high` si escribe código y `low` si solo lee.

## 3. Cómo se pasa `model`

- **opencode:** `opencode-go/deepseek-v4.1-flash#high` (o `#low`) en `subagent`/Task, siempre explícito. Verifica el id con `opencode models`.
- **omp:** `opencode-go/deepseek-v4.1-flash:high` (o `:low`) en `task`, solo si `cfg://task/perCallModel` es `on` o `eval` y `task.perCallModelAllow` de `~/.omp/agent/config.yml` lista el id base `opencode-go/deepseek-v4.1-flash` (el preflight compara sin el nivel). Con `off`, se omite `model` y se declara que hereda el del padre.
- **Claude Code:** no se usa para corridas: no puede lanzar DeepSeek en `model` (solo alias de Anthropic) y no hay suscripción. Si el usuario lo abre igual, se declara el bloqueo y se ofrece correr desde opencode u omp.
- **Otro TUI o CLI:** si acepta modelo, se pasa explícito con su sintaxis; si no, se omite y se declara el heredado (`references/costo-y-plataforma.md`).

## 4. Aplicación y registro

- El orquestador escribe en las reglas descubiertas `MODELO_TICKET` y, si un paso usa otro, `MODELO_RESEARCHER`, `MODELO_AYUDANTE`, `MODELO_CIERRE` o `MODELO_CORRECCION`. Todo subagente usa el de su paso, o `MODELO_TICKET` si no tiene; ninguno lo cambia.
- Al leer el ticket: una línea con la dificultad, la variante y el motivo, en el chat y en el informe.
- Tras lanzar cada tanda: una línea por agente con el modelo y la variante PEDIDOS y los REALES; si difieren, el motivo.
- Un `ESCALACION` del líder no cambia el modelo: el orquestador decide si cambia el encargo.
- **Presupuesto de requests (solo omp):** `task.agentSoftRequestBudget` vale `{"orq-leader": 1000}` por líder; no se cambia sin el usuario. En opencode no hay equivalente: la unidad grande se parte en tramos de hasta 4 issues.
- **Ronda de cierre del líder:** el líder la lanza UNA vez antes del primer push con la herramienta de subagentes de su plataforma (`orq-leader` tiene permiso en omp y opencode); si el arnés lo rechaza («spawns disabled»), termina `BLOQUEO_DELEGACION` y la lanza el orquestador con el modelo de cada agente.
