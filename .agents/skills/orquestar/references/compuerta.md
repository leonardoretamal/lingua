# Compuerta de cierre: detalle

Resumen en `SKILL.md` (sección "Compuerta de cierre"). Aquí va
el detalle que el orquestador aplica en cada checkpoint.

## Política: solo `security-auditor` es obligatorio, una sola ronda por unidad (27-oct-2026)

Ver `SKILL.md`, «Compuerta de cierre». `security-auditor` corre SIEMPRE en toda unidad (incluidos docs, CI, copy y tests), sin importar el
riesgo ni el tamaño, y UNA sola vez por unidad; reemplaza la regla del 23-oct-2026 («siempre los 3», que a su vez había reemplazado la
política por riesgo del 8-oct-2026) y vale en cualquier repo y perfil. `reviewer` y `tester` ya NO son obligatorios ni se lanzan por
defecto: solo entran si el usuario los pide en la invocación («con reviewer», «con tester», «los 3»), y entonces van en esa MISMA ronda
única, en el mismo mensaje que el de seguridad. Lo que el usuario diga en la invocación («ninguno», «sin agentes de cierre esta vez»)
manda. Donde este documento o la plantilla digan «los agentes de cierre», es `security-auditor` y, solo si el usuario los pidió,
`reviewer` y `tester`.

## La integración previa va ANTES de la ronda

La ronda se lanza cuando el líder terminó E integró, no antes: así revisa el resultado final y no hace falta repetirla. La integración
la hace el líder (pasos 1 a 3 de la «Compuerta de cierre» de `SKILL.md`); tú verificas:
- La línea «Integración previa» del `EVIDENCIA_CIERRE` dice qué consultó (commits nuevos de la base, PR abiertos de la corrida y de
  terceros, ramas de los demás líderes), si hubo solape (con qué archivos), qué merges hizo y de qué ramas, y que compiló y pasó las
  pruebas del merge. Sin esa línea el checkpoint se devuelve.
- El orden real es el de término (regla J). El primero lanza sin esperar; los demás, solo tras integrar. Un `ESPERANDO_PRIMERO <rama>`
  se contesta con `PRIMERO_LISTO <rama>` en el mismo turno en que esa rama queda empujada, o con `SIN_CADENA` si la unidad esperada se
  bloquea más de ~10 min.
- Si ves un solape que el líder no declaró (cruza `gh pr diff <n> --name-only` con los archivos de su rama), devuélvelo: una ronda sobre
  un diff sin integrar no cuenta como cerrada, y como solo hay una por unidad conviene avisar ANTES de que la lance (si su checkpoint
  aún no llegó, díselo por `SendMessage` apenas lo notes, en un solo mensaje).

## Una sola ronda del agente de cierre, nunca más

Se lanza una vez por unidad, apenas el líder integró (corre antes de la prueba en pantalla, para que la prueba valide el código final),
y sus hallazgos se aplican antes del checkpoint. NO se repite por: un `ADAPTAR` o merge posterior (textual o semántico), el arreglo de
un hallazgo `H#` o de lo que reportó el agente de cierre, un cambio tras la prueba en pantalla, un commit de arreglo del CI, un PR de otro
líder que llega después, ni un reintento del líder. Eso se cubre con typecheck, tests de lo tocado, pasada de skills y relectura del
diff. Si el cambio posterior es grande o semántico, el orquestador revisa ese diff a fondo (`gh pr diff`) y, si duda, se lo dice al
usuario en una línea; no pidas una ronda. Antes de la prueba en pantalla solo se exigen typecheck, lint, tests de lo afectado, pasada
de skills, la integración previa y la ronda (el build de producción no entra aquí: solo si ningún gancho lo corre, una vez, al final).
Tampoco pidas rondas extra al devolver un checkpoint: pide los arreglos concretos.

**Cómo detectar una ronda duplicada:** con `ListAgents` y los transcripts de `~/.claude/projects/<proyecto>/<sesión>/subagents/` debe haber,
por unidad, un `cierre-<repo-corto>-<n>-security` (más un `-reviewer` y un `-tester` solo si el usuario los pidió), no más; el
`EVIDENCIA_CIERRE` trae UNA hora de lanzamiento (`hitos.sh marcar <corrida> <unidad>:ronda_lanzada`, la hora en que el líder lanzó su
agente de cierre). Si aparece una segunda tanda para la misma unidad, detenla con
`TaskStop`, dilo en el informe final y no cuentes sus hallazgos como una ronda nueva. Solo se relanza un agente que no devolvió
veredicto por un fallo de canal; uno que ya devolvió veredicto no se relanza.

Si el usuario dice que se está quedando sin cuota, pregunta si se omiten las rondas que faltan y, si acepta, apaga
`GO_PR_AUTO` para esa corrida (avísalo a cada líder) y revisa tú el diff final de cada ticket antes de `GO_PR`; decláralo
en el informe consolidado. Para detener agentes lanzados con una regla anterior (`ListAgents`/`TaskStop`), ver `SKILL.md`,
«Mensajes a los líderes: entrega diferida y cruces».

## 0. Lo mecánico lo corre el script; tú revisas el resultado y lo que un script no ve (regla K, 8-oct-2026)

El líder corre `~/.claude/skills/orquestar/scripts/compuerta-mecanica.sh` y pega su salida en el informe. Cubre, sobre el
diff real y no sobre el resumen del líder: lista de `git add` contra el árbol, caracteres invisibles, rayas, voseo,
variables de entorno nuevas (y que no aparezcan en los textos del PR), carpetas de build, marcas de IA en textos y commits,
marcadores sin sustituir, entradas de bitácora por issue, marcadores de conflicto, choques con PR abiertos (sin Dependabot)
y avance de la base. Por eso, de la lista de la sección 1, tú NO repites a mano esos puntos: lees `RESULTADO:
COMPUERTA_OK|COMPUERTA_FALLA`, los AVISOS y la explicación del líder de cada uno. Lo que sigue siendo tuyo porque un script
no lo ve: el fondo contra las decisiones de la Fase 2, el diff de lo crítico (autorización, identidad, dinero, esquema), el
riesgo propuesto (confirmar o subir), las pruebas de interfaz (mobile-first, móvil con el idioma largo, loading y cursor),
la veracidad de lo que el body del PR dice haber probado, y que la línea base de la regla G no contradiga lo implementado.
Un `COMPUERTA_FALLA` se devuelve al líder sin más. Con `GO_PR_AUTO` el PR ya está abierto cuando llega el checkpoint: haces esta
misma revisión DESPUÉS, con `gh pr view`/`gh pr diff`, y corriges con un commit del líder o con `gh pr edit`.

## 1. Verifica la evidencia tú mismo, no confíes en el resumen

En cada `LISTO_PARA_PRUEBA` y `LISTO_PARA_PR`, comprueba en
`EVIDENCIA_CIERRE`:

- la línea «Integración previa» (ver arriba) y, en el checkpoint que cierra la ronda (`LISTO_PARA_PRUEBA`, o `LISTO_PARA_PR` en una
  unidad sin interfaz) y de nuevo en `LISTO_PARA_PR`: hay un veredicto real (no un "OK" vacío) de
  `security-auditor` (más el de `reviewer` y `tester` solo si el usuario los pidió), de UNA sola ronda sobre el diff completo ya
  integrado, con su hora de lanzamiento;
- lo que antes verificaba el agente `tester` (que los E2E que cubre el cambio estén corridos o justificados, la cobertura medida y los
  tests nuevos) ahora lo declara el líder en el `EVIDENCIA_CIERRE` y lo compruebas tú aquí contra el diff, sin pedir otra ronda;
- **Antislop (comprobación 2c, regla del 27-oct-2026):** el `EVIDENCIA_CIERRE` trae la sección «Antislop» con las skills leídas (el
  core `antislop` siempre, más `antislop-ui`/`-human`/`-layoutmobile` si hay UI, `antislop-copywriting` si hay copy y `antislop-code`
  si hay comentarios de código), la versión leída del `VERSION` del core, las áreas que aplican y las que no (una línea cada una), el
  anuncio `antislop active: during (session override).` y el informe del Delivery Gate PASS/FAIL con evidencia por línea y sin FAIL.
  Cruza las áreas contra el diff real: si hay UI y faltan `antislop-ui`, `antislop-human` o `antislop-layoutmobile`, o si hay copy o
  comentarios nuevos y falta la skill correspondiente, devuélvelo. Si el líder escaló un choque entre una regla de antislop y el repo o
  su `DESIGN.md`, comprueba que haya `ESCALACION` y que mientras tanto ganó lo del repo. No lo repites a mano más allá de eso. Antislop
  no es un agente de cierre y no abre ronda: es trabajo previo del líder;
- la cobertura medida (regla del 20-oct-2026, `SKILL.md`, «Alcance de las pruebas y del build», punto 6b): una fila por archivo de
  código tocado con su porcentaje y las líneas sin cubrir, el comando usado, lo que no se pudo cubrir y por qué, y que el body del PR
  lo repita en «Verification». Sin piso: no se bloquea por un porcentaje bajo explicado; se devuelve al líder si falta la
  medición, si un cambio de código no trae tests nuevos o si quedaron `coverage.xml`, `.coverage` o `coverage/` en el árbol o en el
  `git add`. Documentación, copy o configuración sin lógica quedan exentos;
- **«Known gaps» (regla del usuario, 30-oct-2026, `SKILL.md`, «Refuerzo: los Known gaps tienen lista cerrada»):** lee la sección
  «Known gaps» del `EVIDENCIA_CIERRE` y la del body del PR (y los comentarios de los issues). Cada ítem debe traer UNO de los
  seis motivos de la lista cerrada (decisión de producto, marca o legal; otro servicio o repo no autorizado; migración o esquema;
  acceso o dato que falta; trabajo grande con conteo exacto; decisión del usuario o del reviewer). Aplica tú la prueba de tres
  preguntas (mismo archivo, función, patrón, texto o caso hermano; unos 15 min o menos sin decisión ajena; lo devolvería el
  reviewer): si un ítem la pasa o no trae motivo, lo devuelves en UN mensaje con el arreglo concreto. «Ajeno», «de otro
  archivo» o «para después» no son motivos. También revisa que NINGÚN archivo de reglas o de respuestas que tú escribiste
  mande al líder a dejar en gaps algo que pase la prueba. Anota en el informe cuántos ítems devolviste;
- la salida del health check de `remove-ai-marks`;
- una fila por archivo modificado. Cruza la lista contra
  `git -C <checkout> diff --name-only origin/<base>...HEAD` más lo no
  commiteado: si falta un archivo, la pasada no está completa;
- `suspicious_total` y `hits[]` por archivo, y los em dashes
  reemplazados con puntuación contextual, nunca guion simple. Revísalo tú
  sobre las líneas agregadas del diff (`git diff -U0 | grep '^+'`): NBSP,
  BOM, rayas, " - " usado como raya dentro de `tr('…')` y regionalismos;
- la bitácora (regla O, 14-oct-2026): NO va en el diff del líder. Confirmas que su `bitacora-<n>.md` del scratchpad (ruta en
  `EVIDENCIA_CIERRE`) tenga una entrada por CADA issue con sus 5 campos y nombre humano (`references/bitacora.md`, secciones
  2 y 3) y que el archivo de bitácora del repo NO esté en su lista de `git add`. El check 9 del script lo corres tú una sola
  vez, al anexar todas las entradas en el PR del último ticket (sección 4 de esa referencia);
- todos los idiomas que el repo soporta, revisados si el diff toca los locales (la lista sale de la
  carpeta de locales, del archivo i18n o del perfil, no de memoria);
- si el ticket toca interfaz (cualquier repo con UI), cuatro comprobaciones sobre el diff y la evidencia:
  1. **Mobile-first:** el código nuevo parte de una base pensada para ~360 a 390 px y escala con
     `min-width`; los menús laterales son un drawer en móvil. Revisa las media queries agregadas
     (`git diff -U0 | grep -n '@media'`): un `max-width` que "arregla" el móvil sobre una base de
     escritorio es una señal para devolver, no una regla absoluta. Aplica en `LISTO_PARA_PRUEBA` y
     en `LISTO_PARA_PR`.
  2. **Prueba móvil, solo en `LISTO_PARA_PR`:** hecha a 390x600 (o el valor que fije el perfil), al
     final de la sesión de navegador y cerrada con `browser_close`, con el resultado del
     `browser_evaluate` de desborde de `references/navegador.md` (sección «Desborde en móvil»):
     `desborde: false` y las dos listas vacías, en cada vista tocada.
  3. **Modales, botoneras y formularios en móvil con el idioma de texto más largo del repo**
     (`references/navegador.md`): sus acciones envuelven o se apilan sin cortarse; si `EVIDENCIA_CIERRE` no dice en
     qué idioma se probó cada modal tocado, devuélvelo.
  4. **Loading y cursor:** cada operación asíncrona o CRUD nueva muestra un estado de carga
     visible (control deshabilitado con spinner o texto de progreso) y el cursor sigue el
     estado real: `pointer` en lo accionable, `not-allowed` en lo deshabilitado, `wait`
     mientras carga. Revisa el CSS y los componentes agregados en el diff y, en la prueba en
     la app, que el estado de carga se vea;
- el body del PR NO menciona la pasada de skills;
- el body del PR (y el mensaje de commit) NO tiene marcas de atribución de IA (`Co-Authored-By`, "Generated with
  Claude Code", emoji de robot); revísalo en cada `LISTO_PARA_PR` y de nuevo en `PR_ABIERTO`, porque cada líder recibe
  un system-reminder del harness que la sugiere. Si ya se publicó, `gh pr edit <n> --body-file`; si el commit también la
  tiene, avisa antes de reescribir historia;
- el body del PR, sus comentarios y el comentario del issue NO contienen credenciales, umbrales exactos de límites de
  seguridad ni variables de entorno (nombres con instrucciones ni valores). El script solo cubre los nombres de variables
  que aparecen en el código y se pasan en `--textos`; el resto lo compruebas tú a mano. Si ya se publicó, corrígelo con
  `gh pr edit` en los PR propios;
- la carpeta del build de producción: el script (check 6) falla si existe, solo si el líder pasó `--builds`; tras un
  `ADAPTAR` que repite el build, vuelve a comprobarla; si queda, devuélvelo o bórrala con `rm -rf` sobre la ruta exacta
  si el líder ya terminó. Si el script dice OMITE builds, haz `ls` de `dist/`, `api/dist/`, `build/`, `.next/` y `out/`
  en cada checkout tocado y devuélvelo si existe (la caché del build bugea el siguiente servidor de desarrollo). Si un
  gancho corre el build, no pidas uno a mano;

- si el cambio vive en la integración (compose, variables de entorno, NATS, OPA,
  arranque del servicio, migraciones), la prueba REAL en dev (`references/probar-infra.md`)
  con su resultado y qué se tocó (servicio, imagen, revisión de migraciones, cómo se
  revierte). Una prueba omitida por "no quiero tocar la infra" se devuelve al líder; solo
  vale una `ESCALACION` con un motivo concreto (permiso, servicio o credencial que falta);

- el alcance de las pruebas (regla del 6-oct-2026, «Alcance de las pruebas y del
  build» en `SKILL.md`): el `EVIDENCIA_CIERRE` dice qué se corrió y por qué ese
  alcance (afectado por defecto; suite completa solo en los casos de esa sección),
  y el build de producción se hizo solo si ningún gancho lo corre y UNA vez. Una
  suite completa o un build repetido sin motivo se anota en el informe como
  redundancia; no se bloquea el checkpoint por eso.

Además de la evidencia formal, revisa el fondo contra las decisiones del
usuario de la Fase 2 (por ejemplo, que un cambio de permisos no
contradiga la matriz acordada). Si falta algo, devuélvelo con
`SendMessage` diciendo exactamente qué, sin pedir una ronda de agentes.

**Migraciones manuales y semiautomáticas (cambiado el 23-oct-2026; antes había una revisión de SQL aparte):** ya no existe una revisión
del SQL fuera de la ronda. La ronda única corre ANTES de `ESPERANDO_MIGRACION`, sobre el diff con el SQL final y ya integrado
(incluido el número libre de la migración), y el veredicto de `security-auditor` (más los de `reviewer` y `tester` si el usuario los
pidió) se adjunta a ese checkpoint. En modo semiautomático, antes de aplicar
en dev compruebas que no queden hallazgos altos o medios sin resolver sobre el SQL (`references/migraciones-y-ci.md`, 1.2).

## 2. Delegación fallida (`BLOQUEO_DELEGACION`)

Antes de lanzarlo, comprueba que el agente exista en este repo con
`scripts/ensure-closing-tools.sh --check <checkout>` (los instala si corres sin
`--check`; ver `references/herramientas-de-cierre.md`). Si el `subagent_type` no
se reconoce aunque el archivo exista (se carga al iniciar la sesión), lanza un
`general-purpose` con la orden de leer el `AGENTE_RUTA` y aplicarlo sobre el diff.

Comprueba antes con `ListAgents` que el líder no lo lanzó ya (una ronda duplicada es justo lo que esta regla evita). Lanza tú el
agente con `Agent`, UNA vez, en background, con `subagent_type: "security-auditor"`, siempre con `model: "sonnet"`, nombre
`cierre-<repo-corto>-<n>-security`, la ruta del checkout del ticket y el diff de su rama ya integrado. Si el usuario pidió `reviewer`
o `tester`, van en el mismo mensaje, con `subagent_type: "reviewer" | "tester"` y nombres `cierre-<repo-corto>-<n>-reviewer` y
`cierre-<repo-corto>-<n>-tester`. Declara en una línea el modelo (`sonnet`, ver SKILL.md Fase 4 punto 5). Reenvía sus hallazgos al
líder, que los aplica. Si a ti también te falla 2 veces seguidas con respuesta vacía o mal formada, haz la auditoría de seguridad
directamente (y la revisión o los tests si el usuario los pidió) y decláralo en el informe consolidado.

## 3. Tras un merge o `ADAPTAR` posterior a la ronda (reescrito el 23-oct-2026, vigente el 27-oct-2026)

No hay ronda nueva, nunca. La integración previa ya se hizo ANTES de la ronda precisamente para que fuera la única; quien llega después
es quien se adapta. Si aun así llega un merge posterior (una unidad que terminó después, un commit nuevo en la base, un `ADAPTAR`
del orquestador), el líder hace solo lo proporcional: clasifica el solape como textual (docs, bitácora, README o zonas disjuntas,
conservando ambos lados) o semántico (se tocó lógica o ambos cambios interactúan sobre el mismo flujo); compila, formato/lint y corre
solo las pruebas de los archivos que el merge tocó más las de los dos cambios que conviven en ellos; pasada de skills sobre las líneas
modificadas por el merge. Con solape semántico, además declara la interacción en el `EVIDENCIA_CIERRE`, la cubre con pruebas que
ejerzan los dos cambios juntos y tú revisas ese diff a fondo antes del `GO_PR`. Sin ronda de agentes en ningún caso.

## 4. Un solo editor por checkout

El agente de cierre solo reporta. Quien aplica los cambios es el líder
del ticket, para no tener dos editores sobre el mismo checkout.
