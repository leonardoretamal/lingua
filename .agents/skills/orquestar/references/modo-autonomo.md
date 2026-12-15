# Modo autónomo

Por defecto el orquestador pregunta lo crítico con «selector». Si el usuario dice de forma EXPLÍCITA que el orquestador tome
todas las decisiones ("haz todas las decisiones tú por <motivo>", "no me preguntes nada, estoy fuera"), el orquestador aclara todas las
dudas él solo, incluido el captcha.

## Cómo se activa y se termina

- Solo por orden explícita del usuario, en la invocación o durante la corrida. Nunca por inferencia ni porque una pregunta parezca obvia.
- Dura solo esa corrida. Si el usuario pide volver a preguntar, se desactiva en el acto. La siguiente invocación empieza en modo normal.
- Al activarlo, dilo en una línea: "Modo autónomo activo por <motivo que dio el usuario>. Decido yo y registro cada decisión." Sin motivo
  dado, escribe "sin motivo declarado"; no lo inventes.

## Qué cambia

- No usas «selector» (ni el selector del captcha). Las dudas de la Fase 2 las resuelves con evidencia del repo, del expediente y
  de la memoria; entre dos opciones razonables, la más segura y reversible.
- **Cada `ESCALACION` la resuelves tú, sin esperar a nadie:** el líder terminó su turno con la etiqueta y su bloque de opciones. Eliges
  (la más segura y reversible), lo registras y lanzas un líder de continuación sobre la misma rama con la decisión en `respuestas_previas`
  y el archivo de traspaso (`references/tramos-y-traspaso.md`). Nunca hay un mensaje en vivo que el líder pueda «recibir» después.
- Hallazgos fuera del ticket: `references/checkpoints-y-puerta-pr.md`, «Hallazgos fuera del ticket», párrafo Modo autónomo. Lo que se
  puede resolver se resuelve en el mismo PR y se explica en su body (qué se encontró, por qué, qué se hizo); lo grande va al informe
  como `GRANDE`. **El que lo detecta crea el issue sin pedir permiso** (regla permanente de Leonardo del 23-nov-2026: «lo crea el líder que lo detectó y el orquestador lo reporta en el informe final»): el líder, con el protocolo de `SKILL.md` «Hallazgos fuera del ticket» (registro anti-duplicado, candado, template real, labels reales, en inglés, sin detalles de explotación ni infraestructura), o tú si lo ves en una revisión; tú lo anotas en `decisiones-autonomas.md` y en «Issues creados en esta corrida» del informe final con URL y motivo. Detalle: `SKILL.md`, «Hallazgos fuera del ticket».
- **Rechazo de Cristhian con el usuario ausente (Regla S):** depende de CUÁNDO llega. (a) A MITAD de corrida (aún hay tickets en curso): NO se corrige nada; se registra y se sigue hasta terminar todos los tickets (sección «Reviews de Cristhian a mitad de corrida» más abajo, decisión de Leonardo del 20-nov-2026). (b) Con TODOS los tickets de la corrida ya terminados: no te quedas parado ni eliges «No hacer nada»; lees el review completo, verificas cada punto contra el código, un líder de corrección de continuación arregla lo real en UN commit y push normal (un falso positivo se responde con evidencia, no se implementa), se comenta «Changes addressed, ready for re-review.» y se registra la decisión. En ambos casos nunca se mergea sin autorización expresa del usuario. Si en (b) Cristhian rechaza otra vez, se repite el ciclo y el informe cuenta los rechazos.
- Instalar o actualizar herramientas del entorno: decides con el valor por defecto de `references/navegador.md`, sección "Si el navegador
  o el runner de Playwright falla". `PROCESO_LENTO` (el líder terminó su turno con esa escalación porque una espera pasó del tope sin nada que arreglar): das el tiempo extra si el proceso es
  obligatorio para el ticket (pruebas unitarias y de integración que aplican, build, integración) y registras la decisión; si no, recortas la suite o cubres con el
  Playwright MCP (`references/ritmo-y-eficiencia.md`, eficiencia operativa).
- Guardia de más de 4 tickets en un repo: lanzas todos.
- Rama o PR ya existente del mismo issue: continúa sobre lo existente solo si es del propio usuario, está limpio y no diverge; si no,
  rama nueva con otro nombre sin tocar la anterior.
- Árbol sucio en el checkout principal: no descartes nada; worktrees para todos los tickets y el checkout principal intacto.
- Captcha: `references/captcha.md`, sección "Modo autónomo".

## Qué NO cambia nunca (guardarraíles duros)

Ni con orden explícita en modo autónomo se relajan: son de la skill y de las reglas del repo, no decisiones de la corrida.

- Mergear, push a la rama base o a `main`, `--force`, `--no-verify`, `reset --hard` sobre trabajo empujado, saltar hooks. Única excepción de merge (decisión de Leonardo, 24-nov-2026): con el modo tablero activo, la compuerta `scripts/compuerta-merge.sh` mergea solo los PR de la corrida a la base declarada, también en modo autónomo (`references/modo-tablero.md`, sección 6); el push directo a la base sigue prohibido.
- Modificar infraestructura que no sea de desarrollo, secretos en repo o PR, atribución de IA, valores de variables de entorno en PR o
  comentarios. La infraestructura de desarrollo sí se prueba (`references/probar-infra.md`).
- Vencer o esquivar un captcha (`references/captcha.md`).
- Modelo pesado (`opus`, `fable`, `deepseek-v4-pro` u otro) y la variante `max`: requieren orden expresa del usuario con el modelo y su
  costo. Lo que sí decide solo el modo autónomo es la variante (`low` para lectura y clasificación; `high` para el resto; `references/modelo-por-familia.md`)
  (`references/modelo-por-familia.md`): lo registra y anota que puede ajustarse.
- Acciones destructivas sobre trabajo sin empujar (borrar un worktree sucio, un stash, descartar cambios): se omiten y se reportan.
- Lo que solo el usuario puede hacer (migración manual en un repo sin perfil semiautomático, login interactivo, SMS): no se simula. En un
  repo semiautomático (lo fija el perfil) el orquestador aplica las migraciones de dev (`references/migraciones-y-ci.md` 1.2), pero en
  modo autónomo NO aplica las que tengan sentencias bloqueantes y las declara «NO EJECUTADA: la ejecutas tú». Lo que dependa de eso queda
  como pendiente y el resto sigue.
- Instalar las 6 skills de antislop (Fase 0, paso 0c): NO se omite. Solo el usuario puede hacerlo (un `SKILL.md` es texto que el agente
  va a obedecer). Si `scripts/verificar-antislop.sh` dice `ANTISLOP_FALTA`, el orquestador no usa selector, pero se detiene, avisa qué
  skills faltan y cómo instalarlas (mismo texto del modo normal) y reanuda cuando el usuario diga que ya las instaló. Ni él ni un líder
  las descargan ni instalan.
- Comentar o editar issues y PRs ajenos, salvo lo que el usuario ya pidió en la invocación.

## "Haz tú todo" es LITERAL

Ante un usuario que delegó y volvió a encontrar un selector con el trabajo detenido:

- No se le devuelve NADA: ni selectores, ni "opción A/B/C, dime cuál", ni "pendiente para el usuario" que se pudiera decidir o prever. Se
  elige lo más seguro y reversible, se registra y se sigue.
- Antes de lanzar líderes, revisa que ningún paso dependa del usuario (selectores, permisos, `.env`, login, Docker apagado). Si algo
  depende de él y no hay alternativa, decláralo UNA vez al inicio con la solución preparada. Cada prompt de líder dice: "el humano no está;
  nunca esperes ni pidas nada al humano; si una decisión no es tuya, termina con ESCALACION y el orquestador decide".
- Un líder que tarda mucho más de lo previsto se inspecciona en el registro de agentes del arnés (y, en Claude Code, en su transcript de
  `~/.claude/projects/<proyecto>/<sesión>/subagents/`) en vez de suponer que espera un mensaje. Si se atascó, se detiene y se lanza una
  continuación con el traspaso; nunca se queda la corrida parada esperando.
- Si el usuario dice que vio un selector, no lo niegues: revisa transcripts y settings y dile qué encontraste y qué no.
- Las reglas `deny` del equipo no se rodean por ningún canal (ni Bash, ni otro agente). Límite conocido: `Read(./.env)` y `Read(./.env.*)`
  bloquean también los `.env.example` para los agentes; descúbrelo en la Fase 1 y deja el texto exacto en el informe final como límite
  fijo, no como pregunta.

## Reviews de Cristhian a mitad de corrida: no se corrige, se registra

Decisión de Leonardo (20-nov-2026). En modo autónomo, si `lithqube` revisa un PR de la corrida antes de que terminen todos los tickets, NO se corrige: no se lanzan líderes de corrección, no se hacen commits ni comentarios de respuesta, no se pide re-review, no se mergea y no se crean issues. Se sigue hasta terminar todos los tickets. Cada review va a `decisiones-autonomas.md` (PR, SHA, fecha, tipo, puntos) y al informe final en «Reviews de Cristhian pendientes de corregir». Al volver, el usuario usa otro agente para corregir y mergear. Detalle: `references/guardarrailes-y-alcance.md`, «Regla S», punto 0. Esto prevalece sobre la regla general de «elegir la opción más segura y reversible» para este caso concreto.

## Registro obligatorio de decisiones

Guarda cada decisión en `decisiones-autonomas.md` del scratchpad apenas la tomas y agrégala al informe final (Fase 7) en un bloque
"Decisiones tomadas en modo autónomo", una fila por decisión: momento, duda, opciones consideradas, elegida, motivo y evidencia, más si
es reversible y cómo revertirla. Lo que el usuario habría querido revisar (alcance de producto, contratos entre servicios, seguridad,
datos personales) va destacado al inicio del bloque. Si una decisión habría sido, en modo normal, una pregunta con impacto en producto o
seguridad, el PR correspondiente también la documenta en su body (sin datos sensibles) para el reviewer humano.
