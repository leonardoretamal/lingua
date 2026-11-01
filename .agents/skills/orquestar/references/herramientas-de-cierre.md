# Herramientas de la compuerta de cierre: comprobar e instalar lo que falte

Regla del usuario (30-sep-2026): si el repo donde se orquesta no trae las skills
y los agentes de la compuerta de cierre, `/orquestar` los consigue por su cuenta
(del workspace de BuyBolivia, del de BridgeLATAM o de la copia que lleva la
propia skill) en vez de omitir el cierre.

Qué herramientas son:

| Pieza | Para qué | Dónde vive normalmente |
|---|---|---|
| skill `clean-user-facing-text` | rayas largas y Unicode raro en texto de cara al usuario | `~/.claude/skills/` (global) |
| skill `remove-ai-marks` | marcas invisibles y metadatos de IA (cliente delgado de un servicio HTTP) | `~/.claude/skills/` (global) |
| servicio de `remove-ai-marks` | hace el trabajo real, en `http://127.0.0.1:8765` | `~/.local/share/watermarks-remover` |
| agentes `reviewer`, `security-auditor`, `tester` | la ronda única de cierre: `security-auditor` siempre; `reviewer` y `tester` solo si el usuario los pide (27-oct-2026) | SOLO dentro de `.claude/agents/` de cada workspace; no son globales |

Los agentes son el hueco real: fuera de BuyBolivia y BridgeLATAM, un repo no los
tiene y `Agent` rechaza el `subagent_type`.

## 1. Cuándo y cómo se comprueba (Fase 1, punto 10c)

Una vez por repo tocado, antes de lanzar a ningún líder:

```bash
~/.claude/skills/orquestar/scripts/ensure-closing-tools.sh <checkout-principal>
```

- Busca en el checkout y en sus carpetas padre (`.claude/skills`, `.claude/agents`)
  y en el usuario (`~/.claude` o `$CLAUDE_CONFIG_DIR`). Lo que ya existe ahí cuenta;
  lo que solo está en otro workspace no, porque el líder no lo vería.
- Lo que falta lo instala a nivel de usuario (`~/.claude`), sin ensuciar el repo.
  Origen, en este orden: la copia curada de esta skill
  (`assets/herramientas-de-cierre/`), el workspace de BuyBolivia y el de BridgeLATAM.
  Nunca pisa un archivo existente.
- Si el servicio de `remove-ai-marks` no está, lo clona (superficial) de
  `https://github.com/guillaumemeyer/watermarks-remover.git` a
  `~/.local/share/watermarks-remover`. No lo levanta: lo levanta quien lo usa,
  sin Docker. Cómo levantarlo, el health check y la inspección con
  `inspect_text.py` (campo `suspicious_total`): `templates/subagente-ticket.md`,
  sección 5, paso 2. Si el servicio no levanta, se declara el bloqueo; nunca se
  limpia a mano.
- Opciones: `--check` (solo informa), `--project` (instala en `<checkout>/.claude`
  en vez de `~/.claude`: deja archivos sin trackear en el repo, que NUNCA van a un
  commit), `--no-service` (no clona el servicio).
- Salida: `[OK]`, `[INSTALADO]`, `[AVISO]`, `[FALTA]`, más las líneas
  `AGENTE_RUTA <nombre> <ruta>` y `SKILL_RUTA <nombre> <ruta>`.

En la Fase 2 declara en una línea qué estaba, qué se instaló y qué faltó. Pasa a
los líderes, dentro de `{{reglas_descubiertas}}`, las líneas `AGENTE_RUTA` y
`SKILL_RUTA` tal cual.

## 2. Si `Agent` no reconoce `security-auditor` (o `reviewer`/`tester`, si el usuario los pidió)

Un agente recién instalado puede no aparecer como `subagent_type` hasta reiniciar
la sesión (se cargan al arrancar). No es una excusa para saltar la ronda. Se lanza
un agente real `general-purpose` (con `model: "sonnet"`, sin `name` si lo lanza un
líder) con esta orden:

```
Eres el <reviewer|security-auditor|tester> de la ronda de cierre. Lee COMPLETO con
Read <AGENTE_RUTA> (si es largo, por tramos consecutivos con offset y limit hasta
su última línea, sin acortarlo ni resumirlo) y aplícalo sobre el diff de esta rama: <ruta del checkout> y
`git diff origin/<base>...HEAD` más lo no commiteado. Solo reportas hallazgos; no
edites nada. Devuelve un veredicto real con hallazgos, archivo y línea.
```

Es el mismo mecanismo que ya usa opencode (`costo-y-plataforma.md`, sección 4).
La compuerta y el `EVIDENCIA_CIERRE` se exigen igual.

## 3. Si una skill no aparece en la lista de skills

Se invoca igual leyendo su `SKILL.md` (`SKILL_RUTA`) con Read y siguiendo sus
instrucciones. Los scripts de `clean-user-facing-text` son Python de la biblioteca
estándar (sin `pip install`). `remove-ai-marks` necesita el servicio arriba; si no
levanta, se declara el bloqueo: nunca se limpia a mano ni se inventa el resultado.

## 4. Mantener la copia curada

`assets/herramientas-de-cierre/` es una foto de las skills globales y de los
agentes de BuyBolivia (30-sep-2026). Las copias de BridgeLATAM de los agentes
traen `hooks:` de Ruflo que llaman a `npx claude-flow` en cada ejecución, y por eso
no se usaron como base. Si el usuario actualiza una de estas piezas, vuelve a
copiarla aquí (sin `__pycache__`) para que los repos nuevos reciban la versión
vigente. El servicio no se copia: se clona del repo público.
