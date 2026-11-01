# Modo autónomo

Regla del usuario (29-sep-2026): por defecto el orquestador pregunta lo
crítico con `AskUserQuestion`. Pero si el usuario dice de forma EXPLÍCITA que
el orquestador tome todas las decisiones ("haz todas las decisiones tú por
<motivo>", "no me preguntes nada, estoy fuera"), el orquestador toma la
iniciativa y aclara todas las dudas él solo, incluido el captcha.

## Cómo se activa y se termina

- Solo por una orden explícita del usuario, en la invocación de `/orquestar`
  o durante la corrida. Nunca por inferencia, cansancio aparente ni
  porque una pregunta parezca obvia.
- Dura solo esa corrida. Si el usuario pide volver a preguntar, se desactiva
  en el acto. La siguiente invocación empieza en modo normal.
- Al activarlo, dilo en una línea: "Modo autónomo activo por <motivo que dio el
  usuario>. Decido yo y registro cada decisión." Si el usuario no dio motivo, no
  lo inventes: escribe "sin motivo declarado".

## Qué cambia

- No usas `AskUserQuestion` (ni el selector del captcha). Las dudas de la
  Fase 2 las resuelves tú con evidencia del repo, del expediente y de la
  memoria; si dos opciones son razonables, elige la más segura y reversible.
- Las `ESCALACION` de los líderes las respondes tú por `SendMessage` en el
  mismo turno en que llegan (sigue valiendo la reacción inmediata a cada
  checkpoint).
- Hallazgos fuera del ticket: ver `SKILL.md`, «Hallazgos fuera del ticket», párrafo Modo autónomo (`HACER_AHORA` por
  defecto, también para lo muy crítico si cabe en el PR; `ISSUE_APROBADO` solo si es muy crítico y no se puede resolver
  dentro del ticket).
- Instalar o actualizar herramientas del entorno: decides tú con el valor por defecto de `references/navegador.md`,
  sección "Si el navegador o el runner de Playwright falla". `PROCESO_LENTO` (cualquier espera que pasa del tope sin nada
  que arreglar): decides tú; das el tiempo extra si el proceso es obligatorio para el ticket (E2E que aplica, build,
  integración) y registras la decisión; si no es obligatorio, recortas la suite o cubres con el Playwright MCP
  (`SKILL.md`, eficiencia operativa).
- La guardia de más de 4 tickets en un repo: lanzas todos (el usuario ya dijo
  que decides tú).
- Rama o PR ya existente del mismo issue: continúa sobre lo existente solo si
  es del propio usuario, está limpio y no diverge; si no, parte una rama nueva
  con otro nombre y no toques la anterior.
- Árbol sucio en el checkout principal: no descartes nada. Usa worktrees para
  todos los tickets y deja el checkout principal intacto.
- Captcha: ver `references/captcha.md`, sección "Modo autónomo".

## Qué NO cambia nunca (guardarraíles duros)

Ni con orden explícita del usuario en modo autónomo se relajan, porque son de
la skill y de las reglas del repo, no decisiones de la corrida:

- Mergear, push a la rama base o a `main`, `--force`, `--no-verify`,
  `reset --hard` sobre trabajo empujado, saltar hooks.
- Modificar infraestructura que no sea de desarrollo, secretos en repo o PR,
  atribución de IA, valores de variables de entorno en PR o comentarios. La
  infraestructura de desarrollo sí se prueba (`references/probar-infra.md`).
- Vencer o esquivar un captcha (ver `references/captcha.md`).
- Modelo pesado (`opus`, `fable`): requiere aprobación de costo del usuario;
  el modo autónomo no la reemplaza salvo que el usuario haya nombrado ese modelo
  y su costo en su orden.
- Acciones destructivas sobre trabajo sin empujar (borrar un worktree sucio, un
  stash, descartar cambios): en modo autónomo se omiten y se reportan.
- Lo que solo el usuario puede hacer (aplicar una migración manual en un repo sin
  perfil semiautomático, login interactivo, SMS): el orquestador no lo simula. En un repo semiautomático
  (el perfil lo fija) las migraciones de dev las aplica el orquestador (`references/migraciones-y-ci.md` 1.2); en
  modo autónomo NO aplica las que tengan sentencias bloqueantes y las declara «NO EJECUTADA: la ejecutas tú». Lo que dependa de eso
  queda declarado como pendiente y el resto sigue.
- Instalar las 6 skills de antislop (Fase 0, paso 0c, regla del 27-oct-2026): NO se omite en modo autónomo. Es un paso que solo el
  usuario puede hacer (un `SKILL.md` es texto que el agente va a obedecer, así que lo baja el usuario, como el captcha). Si
  `scripts/verificar-antislop.sh` dice `ANTISLOP_FALTA`, el orquestador no usa selector, pero se detiene, avisa qué skills faltan y
  cómo instalarlas (con el mismo texto del modo normal) y reanuda cuando el usuario diga que ya las instaló. Ni él ni un líder las
  descargan ni las instalan por su cuenta.
- Comentar o editar issues y PRs ajenos, salvo lo que el usuario ya haya
  pedido en la invocación.

## "Haz tú todo" es LITERAL (refuerzo del 30-sep-2026)

Refuerzo del 30-sep-2026: el usuario delegó y volvió a encontrar un selector con el trabajo detenido. En modo autónomo:

- No se le devuelve NADA: ni selectores, ni "opción A/B/C, dime cuál", ni
  "pendiente para el usuario" que se pudiera haber decidido o previsto. Se elige
  lo más seguro y reversible, se registra y se sigue.
- Antes de lanzar líderes, revisa que ningún paso dependa del usuario
  (selectores, permisos, `.env`, login, Docker apagado). Si algo depende de él y
  no hay alternativa, decláralo UNA vez al inicio con la solución preparada.
  Cada prompt de líder dice: "el humano no está; nunca esperes ni pidas nada al
  humano; ESCALACION a team-lead, que resuelve".
- Un líder en "running" sin checkpoint por más de ~5 minutos se inspecciona
  (`ListAgents` y su transcript en `~/.claude/projects/<proyecto>/<sesión>/subagents/`)
  en vez de esperar mensajes.
- Si el usuario dice que vio un selector, no lo niegues: revisa transcripts y
  settings y dile qué encontraste y qué no.
- Las reglas `deny` del equipo no se rodean por ningún canal (ni Bash, ni otro
  agente). Límite conocido: `Read(./.env)` y `Read(./.env.*)` bloquean también los
  `.env.example` para los agentes; descúbrelo en la Fase 1 y deja el texto exacto
  listo en el informe final como límite fijo, no como una pregunta.

## Registro obligatorio de decisiones

Guarda cada decisión en un archivo del scratchpad (`decisiones-autonomas.md`)
apenas la tomas y agrégala al informe final (Fase 7) en un bloque propio
"Decisiones tomadas en modo autónomo", una fila por decisión: momento, duda,
opciones consideradas, elegida, motivo y qué evidencia la respalda, más si es
reversible y cómo revertirla. Lo que el usuario habría querido revisar
(alcance de producto, contratos entre servicios, seguridad, datos personales)
va destacado al inicio del bloque. Si el modo autónomo tomó una decisión que
en modo normal habría sido una pregunta con impacto en producto o seguridad, el
PR correspondiente la documenta también en su body (sin datos sensibles), para
que el reviewer humano la vea.
