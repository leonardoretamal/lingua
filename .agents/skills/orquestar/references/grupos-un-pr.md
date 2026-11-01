# Grupos de issues en un solo PR (una rama, un líder, un PR)

Por defecto cada issue tiene su rama, su líder y su PR. Cuando el usuario
indica que varios issues van juntos, forman un GRUPO: se trabajan en UNA sola
rama, con UN solo líder, y salen en UN solo PR. Nunca se crea una rama por
cada issue del grupo.

Una "unidad de trabajo" es un issue suelto o un grupo. Todo lo que en la skill
dice "ticket" cuenta unidades, no issues: la guardia de más de 4 por repo, un
worktree y un puerto por unidad, un líder por unidad, el candado del PR por
unidad y la ronda del agente de cierre, por unidad.

## 1. Cómo se declara un grupo

- Con `+` entre los números, sin espacios: `/orquestar 648+649+652 706+707+708`
  son DOS unidades (dos grupos). Con espacios, cada número es su propia
  unidad: `/orquestar 95 96 97` son tres.
- Con repo explícito: `owner/repo#648+#649+#652`. Todos los issues de un
  grupo son del mismo repo; si el usuario mezcla repos en un grupo, es un
  `ESCALACION` (se necesitaría un PR por repo). Esto habla de dónde viven los
  ISSUES, no de dónde puede tocar el código: un grupo con todos sus issues en el
  backend puede llevar también una rama y un PR de frontend (mismo nombre de rama)
  cuando el backend necesita esa parte para funcionar (regla del usuario,
  8-oct-2026; ver «Un ticket incluye lo que el OTRO repo necesite para funcionar»
  en `SKILL.md`). El PR del repo de los issues lleva un `Closes #N` por issue; el
  del otro repo lleva `Refs <owner>/<repo>#N` con la referencia completa.
- En lenguaje natural también vale ("estos tres van en un solo PR",
  "juntos en un PR", "en la misma rama"). Si la frase deja duda sobre qué
  issues van juntos, pregunta en la Fase 2 con `AskUserQuestion`; no adivines.
- Un issue duplicado de otro del grupo (por ejemplo, #644 duplica #652) va
  en el mismo grupo y el PR lo cierra también.
- El orden en que el usuario escribe los números es el orden de implementación
  y de los commits, salvo que los issues digan otra secuencia (el reviewer
  suele dejarla en un comentario): en ese caso manda lo que dicen los issues
  y lo avisas en la Fase 2.

## 2. Diferencias por fase

- **Fase 2 (expediente):** el expediente verbatim se arma por cada issue del
  grupo, con todo lo de siempre (cuerpo, TODOS los comentarios enteros,
  timeline, PRs vinculados, adjuntos). Se lee completo, sin recortes. El mapa
  de overlap se hace entre unidades, no entre los issues de un mismo grupo.
  Las dependencias internas del grupo se declaran como orden de trabajo, no
  como choque. Un criterio de aceptación de cualquiera de los issues es
  obligatorio para todo el PR.
- **Fase 3 (rama):** UNA rama por grupo, creada desde la base actualizada.
  Nombre `<prefijo>/<slug-corto>-issue-<n>` con `<n>` = el PRIMER issue del
  grupo (el que el usuario escribió primero). Prefijo: `fix/` si todos son
  bugs o seguridad, `feat/` si alguno es una feature, `chore/` o `docs/` solo
  si todos lo son. El chequeo de rama o PR existente se hace con el número de
  CADA issue del grupo (`git branch -a | grep -E "issue-(648|649|652)"`,
  `gh pr list --search <n>` por cada uno); si existe alguna, pregunta antes
  de continuar sobre ella. La primera unidad del repo va en el checkout
  principal y las demás en worktree, igual que siempre.
- **Fase 4 (líder):** un solo líder por grupo, con nombre
  `ticket-<repo-corto>-<n>` usando el número del primer issue. En la plantilla
  `{{n_issue}}` lleva todos los números ("648, 649 y 652") y `{{issue_verbatim}}`
  lleva un expediente por issue, cada uno con su título como encabezado y
  separado del siguiente. Orden, evidencia por issue, subject del commit y comentario en
  cada issue: ya los dice el preámbulo de la plantilla; solo pásale el orden de
  implementación.
- **Compuerta de cierre:** la ronda única del agente de cierre (`security-auditor`, siempre, sin evaluar riesgo; `reviewer` y
  `tester` solo si el usuario los pidió, regla del 27-oct-2026) se hace una sola vez por grupo, sobre el diff completo de la rama
  ya integrado. Lo que el usuario diga en la invocación («ninguno», «sin agentes de cierre esta vez») manda. La sección «Antislop»
  del `EVIDENCIA_CIERRE` también es una sola por grupo, sobre el diff completo.
  Verifica la evidencia issue por issue: cada criterio de aceptación de cada
  issue con su prueba.
- **Commits:** uno o varios, en orden de trabajo y coherentes cada uno; sin trailers ni
  marcas de IA (subject y cuerpo: preámbulo de la plantilla).
- **Fase 5 (PR):** un solo PR por grupo. El body sigue el template real del
  repo y cierra cada issue con su propia línea: `Closes #648`, `Closes #649`,
  `Closes #652` (GitHub exige la palabra clave por issue; `Closes #648, #649`
  solo cierra el primero). Si la base no es la rama por defecto de GitHub,
  aplica el aviso de autocierre de la sección "Rama base". El título usa el
  formato del repo y el número del primer issue, o el que indique el perfil.
  Labels: los reales que apliquen a la unión de los issues, sin inventar.
  El comentario en cada issue lo dice el preámbulo de la plantilla.
- **Fase 6 y 7 (entrega):** el informe lleva UN bloque por grupo, con este
  encabezado en vez del de un solo issue:

  ```
  ## Issues #648 + #649 + #652: <título del PR>  (PR #m, CI: ...)
  ```

  El "Paso a paso para probarlo" es uno solo y recorre el flujo completo del
  grupo, marcando a qué issue corresponde cada bloque de pasos. "Qué se
  solucionó y qué se espera" (sección única, en lenguaje de negocio) lleva una
  viñeta por issue con sus criterios de aceptación cumplidos y los pendientes.
  Las migraciones son una por grupo. Guarda lo que entregó el líder en
  `resumen-<repo-corto>-<n primero>.md`.

## 3. Reglas de seguridad de la unidad

- Agrupar no relaja nada: se mantienen los guardarraíles, los hooks, el CI en
  verde y la regla de no mergear.
- Si dentro del grupo un issue se bloquea (por ejemplo una migración manual
  sin confirmar), los demás issues pueden avanzar en la misma rama, pero el
  PR no sale hasta que todos estén listos, salvo que el usuario decida partir
  el grupo. Partirlo es una decisión del usuario con `AskUserQuestion`, nunca
  tuya.
- Si un issue del grupo resulta ser incompatible con los demás (contratos
  distintos, alcance que crece mucho), el líder escala con `ESCALACION` y tú
  preguntas si se separa; no separes por tu cuenta.
