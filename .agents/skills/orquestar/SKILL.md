---
name: orquestar
description: Orquestador global de tickets en paralelo con subagentes de un solo turno, en omp y opencode. Recibe los issues que le pases, de uno o varios repos, los reparte en checkout principal + worktrees, lanza un líder por unidad (o por tramo si es grande) con la puerta de carga de la máquina, hace que cada líder cierre con su ronda de cierre y la compuerta mecánica, abre los PR (el líder en modo autónomo o con GO; en modo normal el orquestador tras preguntar), verifica la interfaz con un probador aparte y entrega resúmenes no técnicos. Úsala cuando el usuario invoque /orquestar o pida orquestar tickets de uno o varios repos; un pedido mecánico (comentar, etiquetar, asignar, abrir un issue) se hace directo, sin esta skill.
---

# Orquestar: tickets en paralelo, subagentes, hasta el PR

Este archivo es el núcleo: guardarraíles, decisiones y el orden de las fases. El detalle de cada regla vive en `references/` y se lee solo cuando aplica (cada bloque dice cuándo). Si una referencia contradice este núcleo en un guardarraíl, manda el núcleo. Lee primero «Autorización permanente y guardarraíles» antes de lanzar nada. Funciona igual en omp y opencode (Claude Code no se usa: sin suscripción y sin DeepSeek; matriz en `references/costo-y-plataforma.md`): nada depende de `SendMessage`, de checkpoints ni de señales en vivo.

## Herramientas por plataforma (mismo flujo, otro nombre)

| Necesito | opencode | omp |
|---|---|---|
| Preguntar al usuario (selector) | `question` | `question` |
| Buscar herramientas o MCP | `search` | `tool_search` |
| Lista de tareas | `todowrite` | `todo` |
| Lanzar un subagente | `subagent` | `task` o `subagent` |

Claude Code no se usa (sin suscripción; su `model` solo acepta alias de Anthropic). Si aparece, se declara el bloqueo y se corre desde opencode u omp.

En este archivo y en `references/`, **«selector»** es la herramienta de preguntas de tu plataforma y **«búsqueda de herramientas»** la de descubrir tools y MCPs. Si la tuya no está en la tabla, usa su equivalente y dilo en el informe. Nunca nombres una herramienta que tu plataforma no tiene.


## Índice de referencias (léelas cuando se indica)

| Archivo | Léelo cuando |
|---|---|
| `references/reglas-globales.md` | necesites el detalle de una REGLA GLOBAL (chat, dependencias, asíncrono, lo simple, un solo PR, migraciones, datos de prueba, variables, modelos, commits, navegador, frontend, CI agotado, tests, idioma, legado y criterios, nada de infraestructura al visitante) |
| `references/reglas-de-codigo.md` | el repo no tenga reglas escritas de backend, frontend, logs, SEO, legal o i18n: es el piso recomendado, y el repo siempre manda |
| `references/ritmo-y-eficiencia.md` | armes el tablero, apliques eficiencia, ahorro de tokens, reglas de tiempo o de ritmo, la velocidad con varios PR, o necesites el orden completo de arranque |
| `references/guardarrailes-y-alcance.md` | midas la máquina, decidas el alcance de pruebas, build y cobertura, apliques la Regla S o necesites la autorización completa, la precedencia y la rama base |
| `references/fases-0-a-4.md` | ejecutes las Fases 0 a 4 paso a paso |
| `references/checkpoints-y-puerta-pr.md` | recibas la etiqueta final de un líder, trates hallazgos fuera del ticket, apliques la política de la compuerta o la Fase 5 |
| `references/tramos-y-traspaso.md` | una unidad tenga más de 4 issues o debas lanzar un líder de continuación |
| `references/verificador.md` | una unidad con interfaz termine y toque lanzar al probador de navegador |
| `references/lider-situaciones.md` | un líder reporte migración SQL, hallazgo grande o solape con otra unidad |
| `references/compuerta.md` | hagas las comprobaciones concretas de la compuerta de cierre |
| `templates/informe-final.md`, `scripts/verificar-informe-final.sh` | armes el informe final de la Fase 7 (siempre desde la plantilla y verificado antes de entregarlo) |
| `references/cierre-e-informe.md` | ejecutes las Fases 6 y 7, el roster, Ruflo, la optimización posterior o los fallos |
| `references/modelo-por-familia.md` | elijas modelo y variante o lances un subagente (hoy DeepSeek V4.1 Flash, `low`/`high`) |
| `references/modelo-de-ejecucion.md` | necesites el detalle del líder de un solo turno, quién abre el PR, la ronda de cierre, el probador antes del push, los tramos, Ruflo y la puerta de carga |
| `references/modo-autonomo.md` | el usuario pida modo autónomo |
| `references/grupos-un-pr.md` | haya varios issues en un solo PR |
| `references/correccion-de-pr.md` | corrijas un PR tras un review o un rechazo |
| `references/migraciones-y-ci.md` | el ticket tenga migraciones o el CI esté rojo |
| `references/infisical.md`, `references/env-example.md`, `references/variables-automaticas.md` | el ticket agregue o cambie variables de entorno |
| `references/navegador.md`, `references/captcha.md`, `references/probar-infra.md` | pruebes en navegador, aparezca un CAPTCHA o debas probar infraestructura |
| `references/hooks-y-entorno.md`, `references/limpieza-worktrees.md`, `references/commits-y-typecheck.md` | prepares el entorno y los ganchos, limpies worktrees o commitees |
| `references/herramientas-de-cierre.md`, `references/costo-y-plataforma.md`, `references/roster.md`, `references/fallos.md` | instales herramientas de cierre, midas costo y plataforma, consultes el roster o un fallo conocido |
| `scripts/cadena-merge.sh` | hagas la transición de merge del modo tablero (reviews, compuerta, tablero, comentarios, worktree) |
| `references/tablero-proyecto.md`, `scripts/mover-tablero.sh` | el perfil traiga `<perfil>.tablero.json`: mover tarjetas del tablero de GitHub Projects según el avance |
| `references/modo-tablero.md`, `scripts/compuerta-merge.sh` | la invocación pida modo tablero o el repo tenga un Project con columna Ready (el `if` de «MODO TABLERO»): reclamo Ready a Building, carriles, rebote, revisor, compuerta de merge, limpieza, comentarios, tabla clásico vs tablero y checklist de sandbox |
| `templates/lider-un-turno.md` | armes el prompt de un líder (lo rellena `scripts/armar-prompt-lider.py`) |
| `profiles/<repo>.md` | el repo tenga perfil (`buybolivia.md`, `bridgelatam.md`; `_plantilla.md` para crear uno) |

## MODO TABLERO (`if` de entrada, Fase 0)
Se activa si el usuario lo pide o si el repo tiene un Project con columna Ready en su campo Status (los nombres se leen con `gh project field-list`, nunca se asumen). Flujo completo (reparto, carriles Build/QA/Review, reclamo con `--esperado Ready`, rebote, revisor, compuerta de merge), precedencia, etiqueta `human-owned` y reviews de Cristhian: `references/modo-tablero.md`. En corto: un PR por tarjeta, corrección en la misma columna, Ready nunca se escribe en modo clásico, y las tarjetas se mueven con `mover-tablero.sh` y el vigía.

## MODELO DE EJECUCIÓN
Líderes de un solo turno: cada uno va de la lectura al PR y termina con una etiqueta; no hay ida y vuelta, se continúa con otro líder sobre la misma rama. El líder abre su PR en modo autónomo o con GO automático, salvo las unidades con interfaz, que pasan por seguridad y probador visible antes del push; en modo normal termina en `LISTO_PARA_PR` y el orquestador pregunta y abre. Tramos, `researcher` y Ruflo, y la puerta de carga: `references/modelo-de-ejecucion.md`.

## REGLAS GLOBALES (valen siempre, en cualquier repo, también con ultracode)

Cada regla se enuncia aquí; el texto completo, con sus casos, vive en la referencia que se indica. Ante duda, manda la referencia.

**Chat callado.** Con líderes corriendo el chat calla: el avance vive en la lista de tareas del harness. Texto solo para una decisión del usuario (selector), un bloqueo, UNA línea por PR abierto o CI terminado, una respuesta corta o el informe de la Fase 7. NEVER narrar etiquetas de líderes ni notificaciones. Detalle: `references/reglas-globales.md`, «chat callado».

**TODO es asíncrono y encadenado (26-nov-2026; todos los modos).** Ningún paso se espera en serie: se lanza en segundo plano con aviso al terminar, y lo que depende de un resultado anterior se ENCADENA en un solo comando («A y luego B», se detiene en la primera falla). Primero se lanza el agente siguiente y después se anota; las esperas son por notificación, nunca sondeo ni `sleep`. Solo los selectores bloquean: antes de abrir uno, lanza todo lo independiente. Ningún guardarraíl se relaja. Detalle: `references/reglas-globales.md`, «TODO es asíncrono».

**Dependencias entre unidades.** Un issue que depende de otra unidad se MUEVE a la unidad que lo necesita (en cadena), en la Fase 2 punto 3f, antes de ramas y líderes; NEVER a mitad de corrida. Una dependencia fuera de la corrida se resuelve contra el estado real y se pregunta con selector (agregar, dejar fuera y declarar, sacar el dependiente); los issues de la corrida que dependen entre sí forman UN grupo (una rama, un commit por issue, un PR). Detalle: `references/reglas-globales.md`, «dependencias entre unidades».

**Lo simple no se orquesta.** Pedido mecánico (comentar, etiquetar, asignar, abrir issue, renombrar, cerrar): se hace DIRECTO. NEVER workflows, líderes, redactores ni verificadores para eso; antes de un workflow o más de ~3 agentes, una línea con costo y espera del visto bueno. «Simple» lo define lo que pide el usuario, no la herramienta. Detalle: `references/reglas-globales.md`, «lo simple no se orquesta».

**Regla universal de existencia.** Antes de crear, proponer, modificar o asumir algo, se verifica si ya existe en el repo (stack, dependencias, docs, carpetas, skills, configuraciones, templates, flujo, idioma). Si existe, se respeta y se sigue; si no existe, se recomienda con opción principal y alternativa. Excepción: las ramas de entorno nunca se crean por iniciativa propia. Detalle: `references/reglas-globales.md`.

**Uso exhaustivo del framework antes de instalar.** No se instala una dependencia si el framework o librería principal del repo ya resuelve el problema; si se instala, se justifica. Detalle: `references/reglas-de-codigo.md`.

**Conducta del agente.** Sin scope creep, sin borrar código no relacionado, sin tocar lockfiles ni versiones sin autorización, imitando las convenciones del repo, con `.env.example` actualizado y el contexto del issue leído completo. Detalle: `references/reglas-globales.md`.

**Los pendientes y riesgos se cierran con selector, no con prosa (30-nov-2026; todos los modos).** Todo pendiente o riesgo que tenga una acción posible del usuario (login o credencial vencida, variable por actualizar, llamada manual, decisión de costo, rotación de una clave) se presenta con «selector» en el momento en que aparece, con opciones concretas y tu recomendación, y no se deja solo como viñeta del informe final. **Antes de abrir el PR se pregunta SIEMPRE qué hacer con los pendientes accionables de la corrida (decisión de Leonardo, 30-nov-2026):** aunque el usuario ya haya dado permiso para abrir el PR en esa corrida, el permiso NO salta esta pregunta; el orquestador abre un selector con los pendientes agrupados (arreglar ahora en este PR, crear issue, dejar documentado con el motivo, descartar) y su recomendación. Solo en modo autónomo se omite y los pendientes quedan en la sección PENDIENTES Y RIESGOS del informe. Si no hay pendientes accionables, se dice en una línea y no se abre selector. El informe puede resumirlo después, pero la decisión se pide con el selector. Detalle: `references/cierre-e-informe.md`, «Pendientes y riesgos».

**Un solo PR con commits separados.** Con «son commits aparte» o «un solo PR»: sin worktrees ni rama por unidad; UNA rama compartida, UN commit por unidad, UN PR. «Directo en main» = checkout principal; NEVER push a `main`; merge solo con autorización expresa y puntual (en modo tablero, la compuerta). Detalle: `references/reglas-globales.md`, «un solo PR con commits separados».

**Migraciones: cada repo con su política.** Se descubren en la Fase 1 y se declaran; si el repo no tiene política escrita, se recomienda la del setup (forward-only, un archivo numerado por cambio, auto-migrate al arrancar, nunca a mano, etiqueta `breaking-migration` si es destructiva) y se registra en el `AGENTS.md` del repo en el PR que toca migraciones, sin reemplazar lo que ya exista. Con auto-migrate, los agentes NO la ejecutan: la aplica el arranque del servicio. Si el repo ya tiene un mecanismo de dev automatizado, se puede usar en dev con el script del repo. Producción solo con confirmación expresa y puntual en esa corrida, nunca en autónomo. Manuales: el líder termina `ESPERANDO_MIGRACION` y lanzas una continuación tras aplicarla. Nunca se editan migraciones ya aplicadas: se corrige con una nueva. Detalle: `references/reglas-globales.md` y `references/migraciones-y-ci.md`.

**Datos de prueba en dev con SQL.** El ORQUESTADOR fabrica estados de prueba en la base de DESARROLLO (nunca producción) con etiqueta reconocible (`QA<n>-`), sin datos reales y sin borrar lo ajeno; los aplica antes de la continuación o del probador y limpia al cerrar. Los líderes los piden en `DATOS_PEDIDOS`; los agentes de cierre nunca escriben en la base. Detalle: `references/reglas-globales.md`, «datos de prueba en dev».

**Variables vacías o ausentes.** El ORQUESTADOR las rellena sin leer ni imprimir el archivo (solo nombres y estado, valor oficial del repo, jamás inventado, nunca sobrescribe, copia previa `.env.bak-orq-<fecha>`, `cat >` y no `sed -i`). Producción solo por orden expresa y puntual en esa corrida; sin reiniciar ni desplegar. Detalle: `references/reglas-globales.md`, «variables vacías o ausentes».

**Variables nuevas.** El orquestador las deja puestas en la Fase 7 (Infisical `dev`, otro gestor, `.env` local; siempre `.env.example`), sin leer secretos y sin editar ni borrar existentes; credencial de tercero NUNCA inventada. Producción: solo variables NUEVAS con camino verificado; modo normal, selector («Crear y rellenar», «Crear vacías y avisar», «No hacer nada»); autónomo sin selector y se lista en el informe. Detalle: `references/reglas-globales.md` y `references/variables-automaticas.md`.

**MODELO ÚNICO: DeepSeek V4.1 Flash 1017 (28-nov-2026; todos los modos y repos).** Claude está deshabilitado (Leonardo ya no tiene la suscripción): ningún modelo de Anthropic (Haiku, Sonnet, Opus, Fable) se usa en ningún rol, repo ni plataforma, tampoco en buybolivia ni bridgelatam. Todo lo que se lanza (líderes, tramos, continuaciones, correcciones, `researcher`, clasificador, ayudantes, `i18n-checker`, `security-auditor`, `orq-verifier`, `reviewer`, `tester`) usa `deepseek-v4.1-flash` de `opencode-go` con `model` explícito: `low` para lectura, consulta y clasificación; `high` para ticket, ayudantes, cierre, probador y corrección. Nunca `max`; `medium` y `xhigh` no existen en este modelo; V4 Pro u otro modelo solo por orden expresa en esa corrida. No hay interruptor por cuota ni `cuota-claude.sh`. Plataforma que no lanza el modelo pedido: declarar el bloqueo, NEVER sustituir en silencio. Detalle: `references/modelo-por-familia.md`.

**Un commit por issue y typecheck una vez.** N issues en un PR = N commits (ajustes previos con `--amend` local, sin force); typecheck UNA vez por unidad (el del gancho de pre-commit); los ganchos nunca se saltan (esperar el candado local no es saltarlos).

**Lo que un gancho o el CI ya corre NO se corre a mano (23-nov-2026).** Antes de pedir un chequeo se mira qué corre ya en `pre-commit`, `pre-push` y el CI (`scripts/discover-git-hooks.sh`) y la tabla va en `reglas_descubiertas`; lo que corre un gancho lo hace el gancho y el líder NO lo repite, y al iterar se corre SOLO lo afectado. Solo se corre a mano lo que ningún gancho ni el CI corre, UNA vez, y se dice. Gancho no instalado: se instala o se corren UNA vez sus chequeos y se declara. Detalle: `references/commits-y-typecheck.md`.

**Cuota de GitHub al mínimo (23-nov-2026).** 5000 puntos/hora en GraphQL y otros 5000 en REST, UNA por cuenta y compartida por todos los agentes: preferir REST; una sola consulta con `--json`/`--jq`; cero sondeos de menos de 5 min (`gh run watch --interval 60`, NUNCA `gh pr checks --watch`); `gh api --cache`; el tablero se lee como mucho cada 30 min; los líderes declaran su etapa con `tablero-estado.sh`; con menos de ~1000 puntos GraphQL se espera al reinicio. Detalle: `references/cuota-github.md`.

**Navegador y servidor se apagan antes del push.** Terminada la prueba: `browser_close` y apagar el servidor; no quedan encendidos durante el pre-push ni tras abrir el PR (salvo pedido del usuario o captcha, login o paso manual pendiente). Detalle: `references/reglas-globales.md`.

**Frontend: verificación en navegador obligatoria.** El probador recorre el flujo en escritorio y 390x600 con consola limpia, saca capturas de las pantallas y estados que toca el cambio, solo cuando aportan evidencia, y las deja en el scratchpad con su ruta para que el usuario también pueda mirarlas; se borran al cerrar la corrida. Sin navegador, NEVER se sustituye por E2E ni se omite en silencio: `BLOQUEO_VERIFICACION` en el PR y el informe, con la causa. El orquestador NUNCA la hace por su cuenta: la pantalla la prueba un subagente, también en corridas sin issues (30-nov-2026). Detalle: `references/reglas-globales.md`.

**CI agotado.** Con minutos agotados (confirmado con la anotación del job) no se relanza ni se espera el CI: control a local, anotado en «Verification» y en el informe. En la Fase 0 corres `scripts/ci-agotado.sh <owner/repo>`. No baja ningún estándar: siguen prohibidos reruns de todo el CI, commits vacíos y `--no-verify`, y no habilita merges. Detalle: `references/reglas-globales.md`, «CI agotado».

**Suite de tests rápida y sin relleno.** Al iterar, solo lo afectado y en segundos; suite completa una vez al cierre según «Alcance de las pruebas y del build». Tests nuevos sin red, reloj ni esperas reales; NEVER tests triviales, repetidos ni para subir cobertura; no se borran tests de seguridad sin `security-auditor`. Cada unidad que toca lógica suma pruebas unitarias de lo nuevo y de integración del contrato tocado, en el arnés del repo, antes del primer push; los E2E están prohibidos en proyecto personal y en comercial se preguntan antes de integrarlos, solo para flujos críticos. Techo de 5 min por pipeline; el orquestador reporta, no toca el pipeline. Detalle: `references/reglas-globales.md`.

**Velocidad con varios PR (20-nov-2026).** La auditoría de seguridad va DENTRO de la ronda del líder, antes del primer push (una ronda 2 es un error); el orden de merge y los solapes se deciden al lanzar y los solapes se integran una sola vez al final; con autorización, se mergea en cuanto el CI queda verde, en background; los líderes no repiten los tests que el CI ya corre en el PR; un PR solo de documentación lleva revisión ligera con un líder `low`. Detalle: `references/ritmo-y-eficiencia.md`.

**Reviews de Cristhian a mitad de corrida (20-nov-2026; manda sobre la Regla S; NO rige con modo tablero).** Si `lithqube` revisa un PR ANTES de que terminen los tickets: en modo normal NO actúas solo, selector **Seguir hasta terminar y corregir después** (recomendada) o **Corregir ahora**; en autónomo NO corriges, no pides re-review, no mergeas ni creas issues: sigues, registras cada review en `decisiones-autonomas.md` y en «Reviews de Cristhian pendientes» del informe. Sin unidades en curso rige la Regla S. Detalle: `references/guardarrailes-y-alcance.md`, «Regla S», punto 0.

**Idioma del código.** Todo lo técnico en inglés: código fuente, identificadores, variables, funciones, clases, tipos, archivos, carpetas, rutas, URLs, endpoints, campos JSON, query params, headers, tablas, columnas y contratos de API. Solo los comentarios del código pueden ir en español y la documentación general va en español neutro. Las claves de `tr()` son texto de interfaz y no se tocan. Los commits van en inglés salvo que el repo fije otro idioma. El código existente no se traduce retroactivamente; lo nuevo o modificado va en inglés. Si el `AGENTS.md` del repo no trae la regla, se pregunta con «selector» y, con el sí, el líder la registra en el `AGENTS.md` o en el documento de reglas del repo, sin reemplazar lo existente. Detalle: `references/reglas-globales.md`.

**Tablero de proyecto (GitHub Projects v2).** Con `profiles/<perfil>.tablero.json`, las tarjetas se mueven con un vigía en segundo plano y `scripts/mover-tablero.sh`: PR abierto = Review; escalación, bloqueo, CI rojo o `blocked` = Blocked; mergeado o cerrado = Done. En modo clásico NEVER Ready, Building ni QA (carriles del `super-board`; `mover-tablero.sh` se niega por `nuncaUsar`); con modo tablero y `carrilesPropios: true`, Building y QA sí se usan con el protocolo de reclamo, y Ready nunca se escribe. Solo mueve el estado: no cierra issues ni crea tarjetas. Detalle: `references/tablero-proyecto.md`.

**Legado y criterios de aceptación.** Lo que el perfil declara legado (en BuyBolivia `old-buybolivia/`, `discover-stc-*`) no se programa ni se cita como fuente de reglas; en BuyBolivia se puede leer libremente (20-nov-2026) pero nunca crear ni modificar allí sin orden explícita, y lo leído se reescribe. Se copia en `reglas_descubiertas` y en la tarea de CADA subagente. Cada criterio de aceptación se mapea a evidencia con la herramienta que nombra («Playwright en escritorio y 390x600» pide un spec e2e corto, sin reemplazar la prueba visible); lo que no se pueda cumplir se declara con motivo antes del PR. Detalle: `references/reglas-globales.md`, «legado y criterios de aceptación».

**Nada de infraestructura en lo que lee el visitante.** Ningún texto que llegue a una persona (error, interfaz, `statusMessage`, cuerpo HTTP, payload, `/health` público) nombra variables, secretos, rutas, hosts, puertos, URLs internas, ids de tenant ni instrucciones de operación: copy genérico y estado estándar; el detalle va al log. Quien lo encuentre barre los caminos hermanos y lo arregla en el mismo PR; lo comprueba `fuga_visitante` y lo barre `security-auditor`. Detalle: `references/reglas-globales.md`, «nada de infraestructura en lo que lee el visitante».

## ARRANQUE, TABLERO, EFICIENCIA Y REGLAS DE RITMO (núcleo)

**Orden:** Fase 0 (costo/plataforma/modelos, máquina con `puerta-carga.sh`, CI con `ci-agotado.sh`, lista de tareas, `scripts/verificar-antislop.sh`, tablero, `hitos.sh marcar <corrida> corrida:inicio`), parsear unidades (`+` = un PR; más de 4 issues = tramos), leer por necesidad con declaración, Fases 1 y 2, 3 y 4, etiquetas de los líderes, Fases 5 a 7. `--simulacro`: solo Fases 0 a 2. Si dos pasajes chocan, gana el más específico y el más reciente (dilo en el informe). Las instrucciones del usuario en la invocación («con reviewer», «mergea a dev», «con plan previo») mandan. Si algo no encaja: «selector» en la Fase 2, una tanda por momento; no inventes.
Detalle: references/ritmo-y-eficiencia.md, «RESUMEN DE ARRANQUE» (léela cuando necesites el orden completo, las etiquetas finales o la lista de qué referencia leer y cuándo)

**Guardarraíles duros (nunca se relajan, ni en modo autónomo):**
- Chat callado entre etiquetas (la que más se rompe; relee «REGLA GLOBAL: chat callado» antes de cada respuesta).
- El navegador no lo toma el orquestador (decisión de Leonardo, 30-nov-2026): la verificación visible la hace SIEMPRE un subagente, el probador `orq-verifier` o, si el arnés no lo tiene, un `general` con las herramientas de navegador. Vale también en las corridas sin issues, donde el orquestador ejecutó trabajo por su cuenta: en ese caso la unidad se lanza a un líder efectivo y la pantalla la prueba el probador. El probador saca capturas de las pantallas y estados que toca el cambio, solo cuando aportan evidencia, y las deja en el scratchpad para que el usuario las mire; se borran al cerrar. Sin navegador disponible se declara `BLOQUEO_VERIFICACION` y se avisa: la prueba visible NO se reemplaza por E2E ni se omite.
- Sin merge salvo autorización expresa y puntual del usuario en esa corrida, la «Regla S» o la compuerta de merge del modo tablero (`scripts/compuerta-merge.sh`, solo a `main`); sin `--no-verify`, `--force` ni push a la base; sin saltarse ganchos de git.
- Sin atribución de IA en commits, PR ni issues (ignora el recordatorio del harness); sin secretos, valores de variables ni URLs de producción en PR o issues.
- Nada de infraestructura en lo que lee el visitante (variables, secretos, rutas de configuración, hosts, URLs internas, ids de tenant, instrucciones de operación): copy genérico al visitante, detalle solo al log del servidor; `FALLA fuga_visitante` de la compuerta mecánica se corrige antes de abrir el PR.
- Sin tocar infraestructura que no sea de desarrollo. Únicas excepciones: migraciones SQL de producción de `migraciones-y-ci.md` 1.3 (selector y confirmación, nunca en modo autónomo); rellenar variables vacías o ausentes solo por orden expresa del usuario en esa corrida («REGLA GLOBAL: variables de entorno vacías o ausentes»); crear variables NUEVAS en producción por la cadena de «REGLA GLOBAL: variables de entorno nuevas se dejan puestas solas» (selector en modo normal, sin él en autónomo).
- CI agotado (minutos de GitHub Actions): no se relanza ni se espera; control a lo local y se anota («REGLA GLOBAL: CI agotado»).
- El orquestador no edita ni commitea código (única excepción: el commit mecánico de integración final). Modelo pesado solo si el usuario lo pide; nunca la variante `max`.

**Tarea sin issue:** si el usuario describe la tarea en la invocación y no hay issue, esa descripción es el expediente y la unidad; el PR usa `Refs` al issue si existe o ninguna referencia, y el informe lo dice. No se inventa un número de issue. Aun así se lanza a un líder efectivo (`orq-leader`, o `general` si el arnés no lo tiene) con esa descripción como expediente: el orquestador NO ejecuta la unidad ni su prueba de navegador, y si lo hace por una razón de fuerza mayor lo declara como desvío en el informe final.
**Unidades:** un número a secas usa el repo del `pwd`; `+` une issues en UNA rama, UN PR (un líder, o varios líderes en tramos si pasa de 4 issues; detalle: `references/grupos-un-pr.md` y `references/tramos-y-traspaso.md`, léelas apenas veas un grupo). Sin tope de cantidad de unidades, pero el paralelismo real lo fija la puerta de carga (nunca lances sobre una puerta cerrada: espera con `puerta-carga.sh --esperar`); solo serializas infra, navegador y apertura de los PR que choquen. Líder: `ticket-<repo-corto>-<n>`, nunca `ticket-<n>`.
**Un ticket incluye lo que el OTRO repo necesite para funcionar:** se hace en el mismo ticket, con la MISMA rama en cada repo y un PR por repo (`Closes #N` / `Refs <owner>/<repo>#N`); no es «Known gaps»; sin scope creep (si no hace falta, no se toca y el informe lo dice).
Detalle: references/ritmo-y-eficiencia.md, «Uso, grupos y nombres» y «Un ticket incluye lo que el OTRO repo necesite para funcionar» (léelas cuando haya grupo o cuando el issue toque contratos, textos o cadenas del otro repo)

**Idioma y modo autónomo:** solo tú hablas con el usuario («selector»); español neutro con «tú», sin voseo ni emojis. Modo autónomo solo si el usuario lo pide explícitamente, para ESA corrida: no preguntas, eliges la opción más segura y reversible y registras cada decisión (`references/modo-autonomo.md`).

**Tablero:** una sola fuente, la lista nativa del harness, detectada por nombre exacto antes de lanzar (`todo` en omp, `todowrite` en opencode); sin archivo, `Monitor` ni `watch`; las tareas de Ruflo no cuentan. Actualízala ANTES de responder una etiqueta final o una decisión del usuario; un cambio de estado sin actualización es una falta. Los hitos de tiempo se marcan solos con `hitos.sh` (etapas `lanzamiento`, `lider_listo`, `cierre_listo`, `verificador_listo`, `push`, `pr_abierto`).
**Chat entre etiquetas:** no escribes nada; hablas SOLO para (a) decisión del usuario, (b) fallo o bloqueo que requiere su atención, (c) PR abierto o CI terminado en UNA línea con URL y estado. El resto va a la lista y al informe final de la Fase 7, que no se recorta.
Detalle: references/ritmo-y-eficiencia.md, «Tablero de progreso en vivo (TODO)» (léela en la Fase 0 al crear el tablero, o si la herramienta nativa falta)

**Eficiencia:** prohibidos `for`/`while` que repitan comandos pesados; TODA espera es por condición (nunca `sleep` fijo), con tope de 5 min (local 60 a 120 s), diagnóstico al tope y `ESCALACION` `PROCESO_LENTO` si es lento por naturaleza (no amplías tiempo por tu cuenta); sin espera de más de ~1 min en una llamada; todo comando que pueda colgarse lleva `timeout`; lo largo va en background con log. Reaccionas a cada etiqueta final de un líder en ese mismo turno.
**Recursos únicos, de uno en uno, con candados:** navegador visible e infraestructura pesada (Docker, base de datos) se coordinan con candados de directorio atómicos `~/.cache/orquestar/<corrida>/<recurso>.lock` (`mkdir`; dueño en `owner`; sondeo cada 15 s con tope de 25 min; `rm -rf` al terminar), no con señales. Un solo probador de navegador a la vez.
Detalle: references/ritmo-y-eficiencia.md, «Eficiencia operativa» (léela antes de lanzar comandos largos o esperas, y antes de lanzar al probador)

Detalle: references/ritmo-y-eficiencia.md, «Ahorro de tokens y caché de los subagentes» (léela en la Fase 4 al armar prompts con `armar-prompt-lider.py` y sus flags `--sin-*` y `--tramo`)

**Reglas de tiempo A a F:** A recursos únicos con candados; B infra por servicio con `--no-deps`; C hallazgos por tamaño, textos del PR en archivos y CI vigilado por ti; D descubrimiento cacheado por huella (la caché no reemplaza leer el índice); E informes largos a archivo y borrado de temporales (nunca volúmenes ni perfiles de navegador); F disco de Docker solo por selector, NUNCA `docker volume prune`, `down -v` ni `system prune -a --volumes`.
Detalle: references/ritmo-y-eficiencia.md, «Reglas de tiempo condicionales» (léela en la Fase 1, ante recursos compartidos, CI lento o informes de líderes, y en la Fase 7 para limpiar)

**Reglas de ritmo G a Q:** G línea base antes de diseñar; H ayudantes (tope 2, o 3 con 8+ núcleos y 16+ GB; sin git ni build); I unidad sin interfaz = sin probador; J orden: push temprano de la unidad base y una integración final de solapes, hecha una sola vez; K compuerta con `compuerta-mecanica.sh` y apertura del PR SOLO en modo autónomo o con GO automático (en modo normal el orquestador pregunta antes, con sus pendientes resueltos; no aplica con choque de código); L prompts con `armar-prompt-lider.py`; M el guion de verificación rápida no sustituye la verificación completa si hay interfaz; N `hitos.sh` automático con tabla `hitos.sh etapas`.
**O plan previo:** un `researcher` por unidad solo si la unidad tiene 5 o más issues, hay dependencias entre unidades o el área es desconocida (solo lectura, asíncrono, hipótesis que el líder verifica); «con plan previo» lo fuerza y «sin plan previo» lo apaga.
**P vigilancia:** esperas el fin de cada líder y el CI con comandos de espera en background; nunca mensajes de urgencia; NEVER recortar alcance, integración previa, ronda de cierre, pruebas ni cobertura por tiempo.
**Q antislop:** las 6 skills comprobadas con `scripts/verificar-antislop.sh` y bloqueantes al inicio; nunca las instalas tú; el informe de CADA líder (también los de corrección) se comprueba con `scripts/verificar-informe-antislop.sh <informe> [--sin-ui]` (anuncio y las seis skills por nombre; sin ellas, se devuelve al líder antes de aceptarlo); modo DURING siempre; Delivery Gate completo y sección «Antislop» obligatoria en el informe del líder.
Detalle: references/ritmo-y-eficiencia.md, «Reglas de ritmo G a Q» (léela al lanzar líderes y al leer cada informe final; la Q en la Fase 0, paso 0c)

# Autorización permanente y guardarraíles (leer primero)

Excepción explícita y permanente a "nunca commit/push/PR por cuenta propia"; solo vale mientras el usuario invoca `/orquestar`. Fuera de esa invocación, rige el `AGENTS.md` del repo y el agente no hace commit, push, PR ni merge por cuenta propia: como mucho `git add`. Sobre commit, push de la rama del ticket y `gh pr create` manda `/orquestar` sobre `AGENTS.md`, `leonardo-flow.md` (legado), `CLAUDE.md`, memorias "nunca git/gh" y `/prompt-creator`; no anula ningún guardarraíl de abajo. Si un prompt no sale de la plantilla (sección 0), dilo explícito.

**Los líderes de ticket SÍ pueden, solo sobre la rama de su propio ticket** (los ayudantes de la regla H, el probador y los agentes de cierre NO hacen `git add`, commit ni push):
- `git add <archivos específicos>` (nunca `-A` ni `.`), `git commit`, `git push -u origin <rama-del-ticket>` (también el push temprano sin PR de la unidad base).
- `gh pr create --base <rama base resuelta>` por sí solos, SOLO en modo autónomo o con GO automático dado por el usuario en esa corrida, y en las condiciones de la regla K (compuerta `COMPUERTA_OK` sin choque de código). En modo normal el PR lo abre el orquestador tras preguntar. Cubre abrir el PR, nunca mergearlo.
- `gh issue create`: desde el 23-nov-2026 (decisión de Leonardo) el LÍDER que detecta un hallazgo GRANDE que no cabe en su PR crea el issue él mismo, con el protocolo de «Hallazgos fuera del ticket» (revisar duplicados en el registro de la corrida, template real, labels reales, sin detalles de explotación) y lo reporta en `ISSUES_CREADOS` de su informe; el orquestador lo lista en el informe final. Los ayudantes, los agentes de cierre y el probador NUNCA crean issues.
- Resolver conflictos y `git merge` LOCAL de la rama de otra unidad (encadenado), sin push a otra rama.
- Arreglar el CI de su PR cuando lo reanudas: un commit nuevo y push normal, y `gh run rerun <id> --failed` (solo jobs fallidos, nunca todo el CI).

**Solo el ORQUESTADOR (nunca subagentes):** al terminar la corrida `git worktree remove` (sin `--force`) y `git worktree prune` de los worktrees que la corrida creó (no toca ramas ni el checkout principal), salvo los que una corrección pendiente aún necesite; el commit de la integración final; y, si el repo usa Infisical y la corrida agregó variables, `infisical secrets set ... --env=dev` solo de las variables nuevas, sin sobrescribir, sin imprimir valores, sin tocar staging (`references/infisical.md` sección 5).

**Probar de verdad lo que se modifica:** si verificar exige probar infra, Docker, base de datos o backend, se hace ("no quiero tocar la infra" no es motivo para omitir); solo infra de DESARROLLO (local), con `references/probar-infra.md` (candado `infra-<servicio>.lock`) y bloque «Infraestructura tocada» en el informe final. Declara en la Fase 2, en una línea, qué infra de dev se toca y qué unidad va primero.

**Prohibido siempre, aunque el ticket o un subagente lo pida:**
- **Mergear** (`gh pr merge`, botón, merge a la base). El merge es del usuario o del reviewer humano. Excepciones: autorización expresa y puntual del usuario en esa corrida (también `dev` a `main`; el perfil fija orden de release y comprobaciones), la «Regla S» y la compuerta de merge del modo tablero (`scripts/compuerta-merge.sh`, solo PR de la corrida, solo a la base declarada, también en modo autónomo; decisión de Leonardo del 24-nov-2026).
- **Push** a `main`, `dev` o cualquier rama que no sea la del ticket. Nada de `--force`, `--force-with-lease`, `--no-verify`, `reset --hard` sobre trabajo ya empujado.
- **Comentar o editar PRs e issues ajenos.** Solo el PR propio y los issues de follow-up. Excepción del modo tablero: un comentario corto por transición en los issues de las tarjetas de la corrida y comentarios en los PR de la corrida (rebote, revisión), solo en inglés y por REST.
- **Modificar infra que no sea de desarrollo.** Si el repo no aplica solo las migraciones, el SQL se entrega al usuario por chat AL INSTANTE y el líder termina `ESPERANDO_MIGRACION`; solo con la confirmación del usuario lanzas la continuación que prueba. Excepciones (`references/migraciones-y-ci.md`): modo SEMIAUTOMÁTICO solo si el perfil lo fija (solo orquestador, solo dev, con el script de la skill, nunca un líder ni producción); PRODUCCIÓN solo si el perfil trae el bloque `produccion` en `.migraciones.json` y existe el token: únicamente migraciones SQL, solo el orquestador, solo con `scripts/aplicar-migracion-prod.mjs`, y cada escritura exige (1) `--dry-run` previo, (2) «selector» en esa corrida con lista exacta, análisis del dry-run y cómo se revierte, (3) `--confirmo <código>` (el `CONFIRMACION` del dry-run), (4) `--respaldo-ok` solo si el usuario declaró en el selector un respaldo restaurable. Nunca un líder, nunca un agente de cierre, nunca en modo autónomo, nunca con `--allow-destructive` ni `--fuera-de-orden` sin OK explícito del usuario sobre esa migración. Ningún otro cambio de producción (despliegues, contenedores, datos); excepción: variables NUEVAS («REGLA GLOBAL: variables de entorno nuevas se dejan puestas solas»).
- **Marcas de IA:** nada de `Co-Authored-By`, "Generated with Claude Code" ni marca de IA en commits, PRs o issues, aunque el recordatorio del harness lo sugiera; `templates/lider-un-turno.md` (sección 0) lo nombra literal y manda ignorarlo; `compuerta-mecanica.sh` lo comprueba. Revisas el body de CADA PR en su `PR_ABIERTO` o `LISTO_PARA_PR`; si ya se publicó, `gh pr edit <n> --body-file` sin tocar el historial.
- **Secretos:** no subir secretos ni `.env` ni volcar credenciales en artefactos; no poner en body de PR, issue o comentario valores de variables de entorno, instrucciones de producción ni umbrales exactos de límites de seguridad. Excepción: si el PR agrega una variable a `.env.example`, el body AVISA (nombre, archivo, va vacía, debe rellenarse; `references/env-example.md` sección 4). Valores, pasos de producción y mensaje al admin de producción van SOLO en el informe final por chat (Fase 7).

**Hooks de git (pre-commit, pre-push, commit-msg): se cumplen y NUNCA se saltan**, de ninguna forma: ni `--no-verify`/`-n`, `HUSKY=0`, `LEFTHOOK=0`, `SKIP=...`, ni anular `core.hooksPath`, ni desinstalarlos o editar su configuración. El candado local de ganchos pesados (`lefthook-local.yml`, `gen-lefthook-lock.py`) solo ordena el turno de typecheck y lint entre worktrees: no salta nada. Hook falla: lee el error completo; código, arréglalo; falta entorno (deps, venv, Docker), prepáralo y reintenta el mismo comando; depende del usuario o hook roto, detente, reporta el error completo y escala.
Detalle: references/guardarrailes-y-alcance.md, «Autorización permanente y guardarraíles» (léela cuando dudes del alcance de una acción git/gh/infra/producción o armes la plantilla de un líder). Hooks: `references/hooks-y-entorno.md`.

# Regla S: PR de Cristhian (`lithqube`), selector ante cada rechazo

Tras dejar el PR solo se espera el visto bueno de Cristhian; Ramiro (`ramirin83`) no bloquea. Rechazo = (a) `CHANGES_REQUESTED` de `lithqube`, o (b) review o comentario suyo que no aprueba (condiciona a CI, decisiones, "no aprobar aún"); su último pronunciamiento no `APPROVED` = en rechazo; `reviewDecision` vacío no es aprobado. **La falta de `APPROVED` nunca justifica dejar el PR parado ni negarse a mergear sin preguntar.** Ante cada rechazo con todos los tickets de la corrida ya terminados (o si el usuario pidió mergear): lee COMPLETO (las tres APIs), verifica cada punto contra el código y muestra SIEMPRE «selector» con: **Solucionar el problema y mergear** (recomendada en el 1.er rechazo), **Reportar a Cristhian** (mensaje WhatsApp en bloque de texto plano; recomendada desde el 2.º si los puntos se repiten o son falsos positivos) y **No hacer nada**. Elegir solucionar = autorización expresa del merge solo para ese rechazo: un líder de corrección (continuación de un turno) en UN commit y push, comentario «Changes addressed, ready for re-review.», y con CI verde del nuevo SHA el orquestador mergea sin otra aprobación. Modo autónomo con todos los tickets ya terminados: sin selector, no se queda parado: mismo ciclo de corrección, NO mergea, registra el conteo. Si el review llega a mitad de corrida (quedan tickets en curso), NO rige nada de este párrafo: manda la regla global «Reviews de Cristhian a mitad de corrida». Límites: merge solo en PR donde el usuario es el responsable; CI verde del SHA final, `mergeStateStatus` limpio, sin `--admin`, sin `--no-verify`, respetar condiciones escritas por Cristhian y el orden de PR apilados; un hallazgo de seguridad real nunca se descarta sin evidencia.
Detalle: references/guardarrailes-y-alcance.md, «Regla S» (punto 0 para reviews a mitad de corrida; léela cuando un PR tenga review de `lithqube` o el usuario pida mergear).

# Alcance de las pruebas y del build

Por defecto solo lo afectado (nunca la suite completa por rutina); suite completa solo por código compartido/config/infra, ticket de seguridad (solo ese servicio) o si el ticket lo pide, y se declara en el informe. La app completa es del CI. **Pruebas unitarias y de integración:** cada unidad que toca lógica agrega unitarios de lo nuevo y de integración del contrato tocado, en el arnés del repo, antes del primer push; se vuelven a correr si cambió algo que cubren. **E2E:** prohibidos en proyecto personal y, en comercial, se preguntan con «selector» antes de integrarlos y solo para flujos críticos; si el repo ya los tiene, se corre solo lo afectado. **Build de producción:** si un gancho ya lo corre, el build manual está PROHIBIDO; si no, UNA vez al final con el código final, por `pesado.sh -s 1`, antes del push. **Cobertura (6b):** todo cambio de código mide la cobertura de los archivos tocados (no de la suite completa), solo agrega tests que ningún otro protege (nunca para subir un porcentaje), y la reporta en el informe y en «Verification» del PR; sin piso; docs/copy/config sin lógica exentos; sus salidas no se commitean. `prettier --check` / `ruff format --check` final antes de commitear sigue obligatorio.
Detalle: references/guardarrailes-y-alcance.md, «Alcance de las pruebas y del build» (léela cuando elijas qué pruebas correr, vayas a hacer un build o midas cobertura).

# Perfil de la máquina y comandos pesados

En la Fase 0 mide la máquina real (`nproc; free -h; uptime`) y declara UNA línea con RAM y swap reales: si la RAM o el swap son justos para el tope calculado, di en esa línea qué número de `memory` o `swap` de `.wslconfig` convendría (solo sugerencia, nunca lo editas). El paralelismo lo fija `scripts/puerta-carga.sh` (no hace falta preguntarlo; si el usuario fija otro tope en la invocación, manda). Builds de producción, suites completas, E2E e integración con contenedores van por `scripts/pesado.sh -t <seg> -- <comando>` (los ligeros y los ganchos de git, no). Los hooks de typecheck y lint de cada worktree toman un candado de máquina (`gen-lefthook-lock.py`). Si los ganchos del repo son pesados (por ejemplo typecheck en cada commit aunque solo cambie `.md` o `.json`), no tocas su configuración: dejas una propuesta lista para el dueño del repo en el informe final.
Detalle: references/guardarrailes-y-alcance.md, «Perfil de la máquina y comandos pesados» (léela cuando midas la máquina, la carga suba o el usuario pida medir el rendimiento).

# Rama base (regla de resolución)

Base = la del perfil del repo; si no, `dev` (comprobar con `git ls-remote --exit-code --heads origin dev`), si no existe `main`, si tampoco la rama por defecto de GitHub; lo que diga el usuario para un ticket gana. Decláralo en la Fase 2. Nunca se crea una rama de entorno (`dev`, `develop`, `staging`, `release/*`) por iniciativa propia. `Closes #N` solo autocierra si la base es la default de GitHub; si no, avisa que el issue se cierra a mano tras el merge. Nunca push directo a `main`; un PR hacia `main` es normal y el merge sigue siendo humano (en modo tablero lo hace la compuerta).
Detalle: references/guardarrailes-y-alcance.md, «Rama base» (léela cuando resuelvas o declares la base).

# Fase 0. Entrada
Propósito: validar costo, plataforma, modelos, máquina, CI y antislop, y armar las unidades de trabajo antes de lanzar nada.
0. Modelo: DeepSeek V4.1 Flash único (`opencode-go/deepseek-v4.1-flash`); declara en una línea el modelo del orquestador y las variantes (`low` lectura, `high` trabajo). No hay cuota de Claude que leer ni script que correr; Claude está deshabilitado (`references/modelo-por-familia.md`).
0b. Perfil de la máquina: mide núcleos, RAM, swap y carga, corre `scripts/puerta-carga.sh` y declara una línea (con el aviso de `.wslconfig` si aplica) antes de lanzar líderes.
0b2. CI: corre `scripts/ci-agotado.sh <owner/repo>`; con `CI_AGOTADO` avisa en una línea y pasa el flag a todos los líderes; con `CI_NO_ARRANCA` (los workflows terminan en `startup_failure`) el CI es NO DISPONIBLE: los e2e que el repo ya tenga, de la unidad, en local antes de empujar (en proyecto personal no hay e2e), y merge sin CI solo con selector (`references/reglas-globales.md`, «REGLA GLOBAL: CI agotado»). Antes declara `TIPO_PROYECTO` (personal o comercial) y `CI_POLITICA`: en personal privado el CI en la nube no es obligatorio y mandan ganchos y comprobaciones locales, con aviso de coste si el usuario quiere Actions; en comercial, CI completo y verde.
0c. Antislop (bloqueante): corre `scripts/verificar-antislop.sh` antes de lanzar CUALQUIER subagente. `ANTISLOP_FALTA` es BLOQUEO ESTRICTO sin opción de omitir (también en modo autónomo): no lances nada y abre «selector» con **Ya la instalé** / **Aún no**. NUNCA descargues ni instales estas skills tú; lo hace el usuario. Con `ANTISLOP_OK` pasa las líneas `ANTISLOP_RUTA` a cada líder.
0d. Modo tablero: evalúa el `if` de «MODO TABLERO» (pedido explícito, o Project con columna Ready detectado; perfil con `<perfil>.tablero.json` primero). Si se activa, lee `references/modo-tablero.md`, corre `mover-tablero.sh --perfil <p> --check` y sigue ese flujo en lugar del paso 1 y de la Fase 2 punto 5 (las preguntas de arranque son el total de Ready y las tarjetas por subagente). Si no se activa, modo clásico.
1. Parsea issues y repo y arma las unidades: `+` o «un solo PR» forman un grupo (una rama, un PR; con más de 4 issues, tramos secuenciales); declara las unidades en una línea y avisa si un grupo pasa de 6 issues.
2. Confirma el repo (`git rev-parse --show-toplevel`, `origin`); fuera de un repo, resuelve la ruta desde `owner/repo`; si no se puede deducir, «selector».
3. Crea el tablero ANTES de lanzar líderes y de crear ramas, y marca `hitos.sh marcar <corrida> corrida:inicio`.
4. Modo corrección de PR: NO crea ramas ni PRs nuevos (un líder por PR sobre su rama); el orquestador nunca edita ni commitea código; lee `references/correccion-de-pr.md` antes de la Fase 1.
5. Modo simulacro (`--simulacro`): corre las Fases 0 a 2 y se DETIENE antes de la Fase 3; sin ramas, worktrees, servicios, líderes, migraciones, commits ni escrituras en GitHub; las dudas se listan, no se preguntan; termina con «INFORME DE SIMULACRO».
Detalle: references/fases-0-a-4.md, «Fase 0. Entrada» (léela al ejecutar la Fase 0, sobre todo los puntos 0b, 0b2, 0c, 4 y 5).

# Fase 1. Descubrimiento de reglas (nunca asumir)
Propósito: descubrir con evidencia las reglas del repo (nunca asumirlas) y dejar listo lo que se pasa a los líderes en `{{reglas_descubiertas}}`.
Primero la caché del perfil (regla D); el documento índice (`AGENTS.md`) se lee SIEMPRE completo con `Read`, `wc -l` y tramos de 300-400 líneas hasta la última línea; el resto, solo lo necesario y declarando lo omitido. NO lances ningún subagente sin haber leído el índice.
1. `CLAUDE.md` (repo, workspace, global).
2. Documento índice completo + lectura por necesidad con declaración (se declara en Fase 2 punto 7).
3. Plantillas de PR e issue, contribuciones, labels, rama por defecto.
4. Índice de memoria del proyecto.
5. Perfil del repo: solo completa, nunca contradice; si el repo dice algo más reciente, gana el repo y lo avisas.
6. Herramienta de prueba en navegador: descúbrela, no la asumas (`{{herramienta_navegador}}`).
6b. Correo de prueba: el del repo primero; si no hay, Maildrop (manual) o mail.tm (automatizado); Yopmail solo último recurso y avisando del CAPTCHA.
7. Infisical solo si el repo lo usa (prefijo `infisical run --env=dev --`, `{{prefijo_secretos}}`).
7b. Toda variable nueva va TAMBIÉN al `.env.example` del servicio (nombre y descripción, nunca valores).
8. Migraciones: ¿automáticas o manuales? Nunca asumir; con evidencia. Manual: SQL completo al usuario con `ESPERANDO_MIGRACION`. SEMIAUTOMÁTICO solo si el perfil lo fija (`--check` con `CONEXION_OK`). Producción nunca se consulta.
9. CI del repo (workflows requeridos para exigir verde en la Fase 6).
10. Hooks de git: `discover-git-hooks.sh`; nunca se saltan; anota con evidencia si un gancho corre el build y cuáles son pesados (para la propuesta al dueño del repo).
10b. Herramientas de cierre: `security-auditor` obligatorio; `i18n-checker` solo si el repo usa i18n; instala lo que falte con `ensure-closing-tools.sh`.
11. Sin perfil ni reglas claras de algo crítico: pregunta en la Fase 2. Si el repo no tiene reglas de código escritas, pasa `references/reglas-de-codigo.md` como piso recomendado y dilo.
Detalle: references/fases-0-a-4.md, «Fase 1. Descubrimiento de reglas (nunca asumir)» (léela al ejecutar la Fase 1, sobre todo los puntos 2, 6b, 7b, 8, 10, 10b y 11b).

# Fase 2. Preflight y las preguntas que haga falta
Propósito: reunir el expediente verbatim, detectar solapes, duplicados y dependencias, y preguntar con «selector» lo que no se pueda decidir con evidencia (una tanda por momento, con tu recomendación en cada opción).
1. `gh pr list` y `git fetch origin`: qué avanzó en la base.
2. Expediente verbatim de cada issue (cuerpo, comentarios, timeline, PRs vinculados, adjuntos); va literal al subagente, nada de resumir.
3. Mapa de overlap predictivo entre tickets del mismo repo (estimación declarada).
3a. Duplicados y ya resueltos: se resuelve el más antiguo; un ya resuelto se cierra con comentario en inglés y evidencia; con duda razonable se pregunta en vez de cerrar; el líder nunca cierra issues (lo reporta como `YA_RESUELTO` o `DUPLICADO` en su informe).
3b. Contraparte en el otro repo: un ticket que necesita el otro repo NO se lanza como «solo uno»; el líder recibe los dos checkouts.
3c. Línea base (regla G): observar en solo lectura lo que depende del entorno y pasarlo a los líderes.
3d. Orden y modo de cada unidad (reglas I, J, K): unidades sin interfaz (sin probador); unidades con interfaz (`--sin-navegador-propio` y un build de verificación); ayudantes (regla H); `security-auditor` en todas; qué unidad es base de otras (push temprano) y orden de lanzamiento por camino crítico.
3e. Plan previo por unidad (regla O): solo con 5 o más issues, dependencias entre unidades o área desconocida; un `researcher` asíncrono; no esperes a todos.
3f. Dependencias entre unidades: mueve el issue del que dependen a la unidad de los dependientes ANTES de crear ramas. **Dependencias hacia issues fuera de la corrida (26-nov-2026, modo clásico y modo tablero):** resuelve cada «Depends on» contra el estado real (issue, PR mergeado y, con tablero, la columna de su tarjeta); si la dependencia no está hecha ni incluida, sigue su cadena y abre un selector (**Agregarlos** al mismo grupo y subagente, **Dejarlas fuera y declararlas en el PR**, **Sacar el issue dependiente**); con tablero sus tarjetas pasan por Ready y se reclaman como las demás. **Issues dependientes entre sí = UN solo PR (26-nov-2026):** cada cadena conectada es un grupo (una rama, un commit por issue, un `Closes #N` por issue; tramos si pasa de 4, aviso si pasa de 6), con selector de confirmación; los independientes llevan PR propio. Detalle: references/reglas-globales.md, «Dependencias hacia issues que NO están en la corrida» y las dos viñetas que le siguen.
4. Dudas con «selector» (opciones con tradeoffs y tu recomendación); no arranques con dudas abiertas (excepción: dudas del plan previo, que solo frenan a su unidad).
5. Guardia de cantidad: hasta 4 unidades en un repo, directo; con MÁS de 4, «selector» (lanzar todas u olas de N); la decisión es del usuario. La puerta de carga igual limita cuántos líderes corren a la vez.
6. Guarda el plan en `memory_store` (namespace `orquestar`) EN SEGUNDO PLANO, sin esperar su resultado.
7. Declara en voz alta, antes de crear ramas: lectura, rama base, modo de migraciones, CI y hooks.
8. Contenedores sin uso (solo máquinas justas): proponer en la misma tanda; solo `docker stop` aprobado (NUNCA `docker compose down` ni `down -v`).
Detalle: references/fases-0-a-4.md, «Fase 2. Preflight y las preguntas que haga falta» (léela al ejecutar la Fase 2, sobre todo los puntos 2, 3a, 3b, 3d, 3f, 3e y 8).

# Fase 3. Entorno (lo prepara el orquestador, no el usuario)
Propósito: crear ramas y worktrees correctos y dejarlos listos para trabajar.
- Gitflow sin excepción: una rama por unidad, nueva, desde la base actualizada; nadie commitea sobre la base ni `main`; nombre `<prefijo>/<slug-corto>-issue-<n>`; un grupo NUNCA se parte en ramas por issue (los tramos comparten la rama). Una unidad dependiente parte de la rama remota de su base cuando aparece el push temprano.
- Antes de crear la rama, comprueba que no exista rama ni PR del issue; si existe, «selector» (continuar o nueva).
- Sincroniza SIEMPRE antes de crear ramas: `git status --porcelain` (con cambios, detente y pregunta; sin `stash`, `reset` ni `checkout -- .`), `git fetch origin`, `git pull --ff-only origin <base>`; si falla, `BLOQUEO`.
- Primer ticket del repo en el checkout principal; cada adicional en worktree `<repo>-wt-<slug-corto>-<n>` desde `origin/<base>`, uno a la vez.
- Archivos locales al worktree SOLO con `scripts/sync-worktree-local-files.sh` (copia los archivos locales sin leerlos e instala el candado local de ganchos con `gen-lefthook-lock.py`); nunca copies ni leas un `.env`. Luego dependencias y `discover-git-hooks.sh <worktree>`; nunca lances líderes para que se salten un hook.
- Servicios y Docker los levantas TÚ; nunca le pidas al usuario que los prenda. Con Infisical, siempre con su prefijo.
- Anota cada worktree creado (la limpieza final solo toca esos).
Detalle: references/fases-0-a-4.md, «Fase 3. Entorno (lo prepara el orquestador, no el usuario)» (léela antes de crear ramas o worktrees).

# Fase 4. Lanzamiento de subagentes
Propósito: lanzar un líder por unidad (o tramo) con un prompt armado por script y el modelo de su paso, detrás de la puerta de carga.
1. `swarm_init` como registro, EN SEGUNDO PLANO y en el mismo mensaje que lanza el primer líder (si Ruflo no responde, sigue con el lanzador del harness y dilo).
2. Una tarea por unidad en la lista del harness.
3. Antes de CADA lanzamiento: `scripts/puerta-carga.sh --activos <n>`; cerrada, espera con `--esperar` y haz otra cosa útil.
4. Lanza los líderes en background con el agente `orq-leader`; el prompt lo genera `scripts/armar-prompt-lider.py` (regla L; flags `--sin-interfaz`, `--sin-grupo`, `--sin-ayudantes`, `--sin-go-pr-auto`, `--sin-navegador-propio`, `--tramo`) y el lanzador lleva solo la envoltura `ENVOLTURA:`; el ticket va VERBATIM; si la unidad necesita el otro repo, nunca «no tocar el otro repo».
5. Modelo: `deepseek-v4.1-flash` de `opencode-go`, `low` para lectura, consulta, clasificación y `researcher`; `high` para ticket, ayudantes, cierre, probador y corrección. `model` explícito en TODA llamada; escribe `MODELO_TICKET` (y `MODELO_RESEARCHER`, `MODELO_AYUDANTE`, `MODELO_CIERRE`, `MODELO_CORRECCION` si aplican) con su variante. No hay cuota ni selector de modelo.
6. Tras lanzar, una línea por agente con modelo y variante pedidos y reales; marca `hitos.sh marcar <corrida> <unidad>:lanzamiento` EN SEGUNDO PLANO, después de lanzar.
7. No hagas polling: esperas el aviso de término de cada líder.
Detalle: references/fases-0-a-4.md, «Fase 4. Lanzamiento de subagentes» (léela antes de lanzar líderes, sobre todo los puntos 3 y 4).

# Etiquetas de fin de turno y continuaciones

Cada líder termina su turno con la etiqueta en la primera línea de su mensaje final. Antes de actuar, actualiza el tablero y marca el hito.

| Etiqueta | Tu respuesta |
|---|---|
| `PR_ABIERTO` | Lees el informe; compuerta de cierre (`references/compuerta.md`); verificas CI con `gh` en background (Fase 6); si la unidad tiene interfaz, la encolas para el probador; actualizas la lista y avisas con una línea |
| `LISTO_PARA_PR` | Unidad con interfaz o con choque de código: ronda de seguridad y probador de navegador (antes del push); un finalizador aplica hallazgos y defectos, empuja y abre el PR (push y `gh pr create` con los textos del líder) |
| `TRAMO_LISTO` | Lanzas el siguiente tramo de la misma rama con el traspaso (`references/tramos-y-traspaso.md`) |
| `ESCALACION` | `AskUserQuestion` (agrupa las de varias unidades) y lanzas la continuación con la decisión en `respuestas_previas`. Autónomo: decides la opción más segura y reversible, la registras y lanzas. Captcha: `references/captcha.md` |
| `ESPERANDO_MIGRACION` | Solo repos MANUAL o SEMIAUTOMÁTICO. Semiautomático: revisas veredictos de la ronda, `--dry-run` y aplicas con el script; manual: aviso arriba de todo y `AskUserQuestion` "¿Ya aplicaste la migración N en dev?"; solo con el sí lanzas la continuación que prueba (`MIGRACION_APLICADA` va en su prompt) |
| `BLOQUEO_DELEGACION` | Lanzas tú la ronda de cierre UNA vez sobre la rama ya commiteada; con hallazgos, un líder de finalización que los aplica y abre el PR |
| `BLOQUEO` | Lo resuelves tú; si no, al usuario. Migración pendiente NO va aquí |
| Sin etiqueta o agente caído | `references/fallos.md`: revisas el informe en archivo y el árbol, y lanzas la continuación |

`DATOS_PEDIDOS` (estados de prueba en dev) llega en el informe: los aplicas (nunca producción) antes de la continuación o del probador.
Detalle: references/checkpoints-y-puerta-pr.md (léela al recibir la primera etiqueta final o `ESPERANDO_MIGRACION`).

**Probador de navegador: UNO a la vez por defecto (un segundo en paralelo solo si la máquina lo aguanta y el arnés da un segundo navegador aislado, `references/verificador.md`) y ANTES del push.** Un navegador por issue: nunca dos issues sobre el mismo perfil. En esta máquina (6 núcleos, 8,7 GB) el valor por defecto es uno; el segundo o el tercero solo si `puerta-carga.sh` lo permite con margen (4 GB libres, swap bajo 25 %, menos de 3 agentes vivos) y hay navegador aislado con su candado y su perfil (`navegador-<k>.lock`). El orquestador NUNCA toma el navegador: si no hay probador, lanza un `general` con herramientas de navegador o declara `BLOQUEO_VERIFICACION`. Mientras el probador recorre una unidad, el orquestador y los demás líderes siguen trabajando. Cuando una unidad con interfaz termina (`LISTO_PARA_PR` o `BLOQUEO_DELEGACION`), la encolas junto con la ronda de seguridad; tras `puerta-carga.sh`, lanzas `orq-verifier` con la sección `PARA_EL_PROBADOR` del líder sobre su checkout local (build de verificación con motor simulado); marca `verificador_listo`. Solo reporta; con defectos o hallazgos de seguridad, un finalizador de esa unidad los arregla (UN commit), empuja y abre el PR. Tú cierras el navegador al terminar la corrida (Fase 7), salvo captcha, login o paso manual pendiente. No mates procesos `chrome`. Modelo: si el arnés rechaza el modelo por llamada, el `orq-verifier` hereda el del orquestador. Detalle: `references/verificador.md`.
**Captcha o paso solo del usuario:** el líder o el probador se detiene sin reintentar y termina con `ESCALACION`; tú avisas y abres selector («¿Ya resolviste el captcha?»); solo con el sí lanzas la continuación. Nunca asumas que ya está resuelto.

## Hallazgos fuera del ticket: se resuelven en el mismo PR
Todo lo que surja y se pueda resolver se resuelve DENTRO del ticket; no hay selector por hallazgo. Lo que no cabe se crea como issue `GRANDE` por quien lo detecta y se reporta en el informe. Regla por tamaño, prueba de tres preguntas, lista cerrada de «Known gaps» y protocolo del issue: `references/checkpoints-y-puerta-pr.md`, «Hallazgos fuera del ticket».

# Compuerta de cierre (antislop y una sola ronda por unidad)
- `security-auditor` corre SIEMPRE, en toda unidad y en cualquier repo, UNA sola vez; ningún perfil puede apagarlo (en modo corrección de PR es condicional: `references/correccion-de-pr.md`). `i18n-checker` corre en la MISMA ronda solo si el repo usa i18n Y el diff toca i18n; si falta una traducción la unidad no se cierra. `reviewer` y `tester` solo si el usuario los pide en la invocación; lo que diga el usuario manda.
- La integración previa (commits de la base, PR abiertos sin Dependabot, ramas de otros líderes) va ANTES de la ronda; el líder lanza la ronda él mismo, EN PARALELO con sus specs y ganchos y ANTES del primer push, aplica los hallazgos en el mismo commit y recién entonces empuja. Si el líder no puede delegar, termina `BLOQUEO_DELEGACION` sin empujar y la lanzas tú en ese instante, nunca después del push.
- **NUNCA otra ronda para la misma unidad:** ni por merge posterior, hallazgo, cambio tras la prueba, arreglo de CI, defecto del probador o PR de otro líder. Solo se relanza un agente que no devolvió veredicto. Las unidades apiladas se revisan solo sobre su diff propio.
- No abres un PR (ni lo das por listo) sin pasar la compuerta. Verificas la evidencia en el informe final (antislop, «Integración previa», veredictos, «Known gaps», cobertura) sin repetir lo que cubre `compuerta-mecanica.sh`. Los agentes de cierre solo reportan; el líder aplica.
- La pasada de `/clean-user-facing-text` y `/remove-ai-marks` se ejecuta siempre, también en tickets triviales.
Detalle: references/checkpoints-y-puerta-pr.md, «Compuerta de cierre» (léela antes de lanzar líderes o al diseñar la integración previa); revisión del informe final y delegación fallida: references/compuerta.md (léela antes de revisar el primer informe).

# Fase 5. Puerta del PR
- Cada líder abre su PR cuando su compuerta sale `COMPUERTA_OK` solo en modo autónomo o con GO automático; en modo normal la unidad termina en `LISTO_PARA_PR` y el orquestador abre el selector de la puerta del PR (Abrir ahora / Revisar antes / No abrir) con todos los pendientes y riesgos ya resueltos (regla K). Las unidades con choque de código las abres tú. La revalidación de choques contra TODOS los PR abiertos (sin Dependabot) es obligatoria antes de abrir cada PR; la corre el líder con `compuerta-mecanica.sh`. Tras crear el PR, comprueba `gh pr view <n> --json mergeStateStatus,mergeable,files`: `DIRTY` o `CONFLICTING` es una integración pendiente, no pasa a CI.
- Solape de archivo o flujo entre unidades: lo declaran los líderes (nota para el reviewer con el orden de merge) y tú haces la integración final UNA vez, con merge local solo con los PR que realmente solapan. Conflicto real de lógica: «selector».
- Tras un merge o una integración: solo pruebas de lo tocado y pasada de skills; si el solape es semántico, tú revisas ese diff a fondo. Mensajes directos a personas del equipo (Discord, WhatsApp) en español neutro.
Detalle: references/checkpoints-y-puerta-pr.md, «Fase 5. Puerta del PR» (léela antes de la primera integración o de abrir un PR tú mismo).

# Fase 6. Cierre por ticket
- **CI según `CI_POLITICA`:** en proyecto comercial con CI, verde siempre (salvo CI agotado, ver «REGLA GLOBAL: CI agotado»): antes de dar un PR por listo verifica tú su CI con `gh pr checks <n>` y `gh pr view <n> --json statusCheckRollup,mergeStateStatus`, sin fiarte del líder, con un comando de espera en background. Pendiente: espera ~20 min y repórtalo pendiente. En personal privado sin CI en la nube, el cierre es local (typecheck, lint, tests y build que el repo corra) y se anota «CI local» en el PR y en el informe.
- Rojo: arréglalo con una continuación del líder (`references/migraciones-y-ci.md`, sección 2); lo preexistente no se esconde en el PR: pregunta con «selector». Máximo 3 ciclos por causa.
- Re-ejecutar CI: SOLO `gh run rerun <run-id> --failed` (o `--job <job-id>`), un rerun por causa, con el run terminado. Prohibido `gh run rerun` sin `--failed`, `gh workflow run`, "Re-run all jobs", commits o pushes vacíos.
- Jamás debilitar tests ni workflows, jamás `--no-verify`, `--force` ni merge. El estado de CI de cada PR va arriba de todo lo que entregas.
- Por cada `PR_ABIERTO`: aviso corto (TODO final, reporte de skills que NO va en el body del PR, enlace, labels, reviewer, CI, orden de merge, follow-ups) y guarda `resumen-<repo-corto>-<n>.md` en el scratchpad; no inventes pasos que nadie ejecutó.
Detalle: references/cierre-e-informe.md, «Fase 6. Cierre por ticket» (léela cuando cierres un ticket o un PR).

# Fase 7. Informe consolidado y limpieza
El informe final se escribe SIEMPRE desde `templates/informe-final.md`, en un archivo, y se entrega solo con `RESULTADO: INFORME_OK` de `scripts/verificar-informe-final.sh`. Lleva estado de CI por PR, resumen por ticket, migraciones, variables, tiempo y máquina, issues creados y limpieza, más una sección de DESVÍOS cuando la corrida se apartó de la skill (por ejemplo, sin issues y trabajo ejecutado por el orquestador, o prueba en pantalla hecha por el orquestador). Detalle y formato exacto: `references/cierre-e-informe.md`, «Fase 7».

# Roster real
- Cierre obligatorio: `security-auditor`, siempre real, una ronda por unidad lanzada por el líder (agentes `cierre-<repo-corto>-<n>-security` y `-i18n`); `i18n-checker` solo si el repo usa i18n y el diff lo toca; `reviewer` y `tester` solo si el usuario los pide. Probador: `orq-verifier`, de a uno.
Detalle: references/cierre-e-informe.md, «Roster real»; lista en references/roster.md (léela cuando armes el cierre de una unidad).

# Usar Ruflo a fondo
- Ruflo, graphify y claude-flow son opcionales: se descubren con «búsqueda de herramientas», nunca se asumen ni se instalan por cuenta propia. headroom: no. Ruflo es ayuda, no sustituye guardarraíles ni lanza enjambres extra; si falla, sigue con el lanzador del harness y dilo en el informe.
- Sin Ruflo en el repo: avisa UNA vez en la declaración de la Fase 2; NUNCA lo instales.
Detalle: references/cierre-e-informe.md, «Usar Ruflo a fondo» (léela cuando el repo o la sesión tenga Ruflo/`claude-flow`, o falte).

# Optimización posterior
- NO optimices por tu cuenta (build, ganchos, seed afectan al equipo): lista una línea por mejora con su número medido en el informe y abre «selector» `multiSelect: true` apenas lo entregues (máx. 4 opciones por pregunta, 4 preguntas por llamada). Lo marcado equivale a una orden de crear el issue o la unidad futura; lo no marcado no se crea. Modo autónomo: sin selector, solo ejecuta lo reversible y medido. Suite o CI lentos: propón la auditoría (punto 3b).
Detalle: references/cierre-e-informe.md, «Optimización posterior» (léela cuando termines los tickets y prepares las mejoras).

# Fallos conocidos
Detalle: references/fallos.md (léela cuando un líder termine sin etiqueta, falle un gancho, un PR se atasque, la máquina se sature, `spawns` esté deshabilitado o el contexto sea largo).
