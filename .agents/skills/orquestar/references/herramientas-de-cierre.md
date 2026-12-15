# Herramientas de la compuerta de cierre: comprobar e instalar lo que falte

Si el repo no trae las skills y los agentes de la compuerta de cierre, `/orquestar` los consigue por su cuenta (del workspace de
BuyBolivia, del de BridgeLATAM o de la copia que lleva la skill) en vez de omitir el cierre.

| Pieza | Para qué | Dónde vive normalmente |
|---|---|---|
| skill `clean-user-facing-text` | rayas largas y Unicode raro en texto de cara al usuario | `~/.claude/skills/` (global) |
| skill `remove-ai-marks` | marcas invisibles y metadatos de IA (cliente delgado de un servicio HTTP) | `~/.claude/skills/` (global) |
| servicio de `remove-ai-marks` | hace el trabajo real, en `http://127.0.0.1:8765` | `~/.local/share/watermarks-remover` |
| agentes `reviewer`, `security-auditor`, `tester` | ronda única de cierre, la lanza el LÍDER antes del primer push: `security-auditor` siempre y en `deepseek-v4.1-flash` `high`; `reviewer` y `tester` solo si el usuario los pide | `.claude/agents/` del repo o del usuario; los que falten los deja `ensure-closing-tools.sh` en `~/.claude/agents/` |
| agente `i18n-checker` | en la MISMA ronda, solo si el repo usa i18n y el diff de la unidad toca i18n: paridad de claves en todos los idiomas, claves huérfanas y vacías, interpolación, plurales, fechas, números y monedas, textos hardcodeados y estructura de carpetas; solo reporta; usa el modelo del trabajo | `~/.claude/agents/i18n-checker.md` (nivel de usuario) |
| agentes `orq-leader` y `orq-verifier` | el líder de un turno (lanza su propia ronda) y el probador de navegador (solo lee, reporta defectos; lo lanza el orquestador en cola, en `deepseek-v4.1-flash` `high`) | `~/.config/opencode/agents/` (fuente) y `~/.claude/agents/`; la copia de omp la regenera `~/.omp/bin/omp-global-sync.mjs` |

Los agentes son el hueco real: un repo que no los tiene hace que la herramienta de subagentes rechace el `subagent_type`.

## 1. Cuándo y cómo se comprueba (Fase 1, punto 10c)

Una vez por repo tocado, antes de lanzar a ningún líder:

```bash
~/.claude/skills/orquestar/scripts/ensure-closing-tools.sh <checkout-principal>
```

- Busca en el checkout y sus carpetas padre (`.claude/skills`, `.claude/agents`) y en el usuario (`~/.claude` o `$CLAUDE_CONFIG_DIR`). Lo
  que solo está en otro workspace no cuenta: el líder no lo vería.
- Lo que falta lo instala a nivel de usuario (`~/.claude`), sin ensuciar el repo. Origen, en orden: la copia curada de esta skill
  (`assets/herramientas-de-cierre/`), el workspace de BuyBolivia y el de BridgeLATAM. Nunca pisa un archivo existente.
- Si falta el servicio de `remove-ai-marks`, lo clona (superficial) de `https://github.com/guillaumemeyer/watermarks-remover.git` a
  `~/.local/share/watermarks-remover`. No lo levanta (lo levanta quien lo usa, sin Docker); cómo levantarlo, el health check y la
  inspección con `inspect_text.py` (campo `suspicious_total`): `templates/lider-un-turno.md`, sección 5, paso 4. Si no levanta, se
  declara el bloqueo; nunca se limpia a mano.
- Opciones: `--check` (solo informa), `--project` (instala en `<checkout>/.claude`: deja archivos sin trackear que NUNCA van a un
  commit), `--no-service` (no clona el servicio).
- Salida: `[OK]`, `[INSTALADO]`, `[AVISO]`, `[FALTA]`, más líneas `AGENTE_RUTA <nombre> <ruta>` y `SKILL_RUTA <nombre> <ruta>`.

`i18n-checker` solo se necesita si el repo usa i18n; si la unidad no toca i18n no se lanza. Si no aparece `AGENTE_RUTA i18n-checker`,
confirma con `ls ~/.claude/agents/i18n-checker.md` antes de declarar que falta.

En la Fase 2 declara en una línea qué estaba, qué se instaló y qué faltó. Pasa a los líderes, dentro de `{{reglas_descubiertas}}`, las
líneas `AGENTE_RUTA` y `SKILL_RUTA` tal cual, más el modelo de cada agente de cierre: `security-auditor` en `deepseek-v4.1-flash` `high`
(`opencode-go/deepseek-v4.1-flash:high` en omp; `opencode-go/deepseek-v4.1-flash#high` en opencode) e
`i18n-checker` también `high` (`references/modelo-por-familia.md`). El líder los pasa explícitos.

## 2. Si el arnés no reconoce `security-auditor` (o `i18n-checker`, `reviewer`/`tester`, según corresponda)

Un agente recién instalado puede no aparecer como `subagent_type` hasta reiniciar la sesión. No es excusa para saltar la ronda: se
lanza el agente `general` (opencode) o el genérico equivalente de tu arnés (con el modelo del rol: `deepseek-v4.1-flash` `high` para `security-auditor`, el del trabajo para
`i18n-checker`; sin `name` si lo lanza un líder) con esta orden:

```
Eres el <reviewer|security-auditor|i18n-checker|tester> de la ronda de cierre. Lee COMPLETO con
Read <AGENTE_RUTA> (si es largo, por tramos consecutivos con offset y limit hasta
su última línea, sin acortarlo ni resumirlo) y aplícalo sobre el diff de esta rama: <ruta del checkout> y
`git diff origin/<base>...HEAD` más lo no commiteado. Solo reportas hallazgos; no
edites nada. Devuelve un veredicto real con hallazgos, archivo y línea.
```

Es el mecanismo que ya usa opencode (`costo-y-plataforma.md`, sección 4). La compuerta y el `EVIDENCIA_CIERRE` se exigen igual.

Si la orden es la de `security-auditor`, agrégale: «Barrido de fugas al visitante: revisa todo texto o respuesta que llegue
al cliente en el servicio tocado y reporta, con archivo y línea, lo que nombre una variable de entorno, secreto, ruta de
configuración, host, puerto, URL interna, id de tenant o instrucción de operación.»

## 3. Si una skill no aparece en la lista de skills

Se invoca igual leyendo su `SKILL.md` (`SKILL_RUTA`) con Read y siguiendo sus instrucciones. Los scripts de `clean-user-facing-text` son
Python de la biblioteca estándar (sin `pip install`). `remove-ai-marks` necesita el servicio arriba; si no levanta, se declara el
bloqueo: nunca se limpia a mano ni se inventa el resultado.

## 4. Mantener la copia curada

`assets/herramientas-de-cierre/` es una foto de las skills globales y de los agentes de BuyBolivia. Los agentes de BridgeLATAM traen
`hooks:` de Ruflo que llaman a `npx claude-flow` en cada ejecución, por eso no se usaron de base. Si el usuario actualiza una pieza,
vuelve a copiarla aquí (sin `__pycache__`). El servicio no se copia: se clona del repo público.
