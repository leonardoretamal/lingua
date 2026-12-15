# Grupos de issues en un solo PR (una rama, un líder, un PR)

Por defecto cada issue tiene rama, líder y PR. Cuando el usuario indica que varios issues van juntos, forman un GRUPO: UNA rama, UN
líder, UN PR. Nunca una rama por issue del grupo.

Una "unidad de trabajo" es un issue suelto o un grupo. Todo lo que la skill llama "ticket" cuenta unidades, no issues: la guardia de más
de 4 por repo, un worktree y un puerto por unidad, un líder por tramo, el candado del PR y la ronda del agente de cierre por unidad.

Un grupo con más de 4 issues se parte en **tramos secuenciales** de hasta 4 issues, en el orden de trabajo: UNA rama y UN PR, con un líder
por tramo, uno después de otro, y un archivo de traspaso entre ellos (`references/tramos-y-traspaso.md`). Con más de 6 issues se avisa al
usuario en una línea y se le sugiere dividir el grupo en más de un PR; sin su orden, «un grupo = un PR» no cambia.

## 1. Cómo se declara un grupo

- Con `+` entre los números, sin espacios: `/orquestar 648+649+652 706+707+708` son DOS unidades. Con espacios, cada número es una
  unidad: `/orquestar 95 96 97` son tres.
- Con repo explícito: `owner/repo#648+#649+#652`. Todos los issues de un grupo son del mismo repo; mezclar repos es `ESCALACION` (haría
  falta un PR por repo). Esto habla de dónde viven los ISSUES, no del código: un grupo con todos sus issues en el backend puede llevar
  también una rama y un PR de frontend (mismo nombre de rama) cuando el backend necesita esa parte (`references/ritmo-y-eficiencia.md`, «Un ticket incluye lo que
  el OTRO repo necesite para funcionar»). El PR del repo de los issues lleva un `Closes #N` por issue; el del otro repo, `Refs
  <owner>/<repo>#N` con la referencia completa.
- **Detección automática (26-nov-2026, ambos modos):** además de `+`, los issues de la corrida que se declaran dependientes entre sí («Depends on» resuelto contra el estado real) forman un grupo por cadena conectada; el orquestador lo propone con selector (autónomo: agrupa y registra). Detalle: `references/reglas-globales.md`, «Los issues de la corrida que dependen entre sí van en UN solo PR».
- En lenguaje natural también vale ("estos tres van en un solo PR", "en la misma rama"). Si hay duda sobre qué issues van juntos,
  pregunta en la Fase 2 con «selector»; no adivines.
- Un issue duplicado de otro del grupo (#644 duplica #652) va en el mismo grupo y el PR lo cierra también.
- El orden en que el usuario escribe los números es el de implementación y de commits, salvo que los issues digan otra secuencia (el
  reviewer suele dejarla en un comentario): entonces mandan los issues y lo avisas en la Fase 2.

## 2. Diferencias por fase

- **Fase 2 (expediente):** verbatim por cada issue (cuerpo, TODOS los comentarios enteros, timeline, PRs vinculados, adjuntos), leído
  completo. El mapa de overlap es entre unidades, no dentro de un grupo. Las dependencias internas del grupo son orden de trabajo, no
  choque. Un criterio de aceptación de cualquier issue es obligatorio para todo el PR.
- **Fase 3 (rama):** UNA rama por grupo, desde la base actualizada. Nombre `<prefijo>/<slug-corto>-issue-<n>` con `<n>` = el PRIMER issue
  escrito. Prefijo: `fix/` si todos son bugs o seguridad, `feat/` si alguno es feature, `chore/` o `docs/` solo si todos lo son. El
  chequeo de rama o PR existente usa el número de CADA issue (`git branch -a | grep -E "issue-(648|649|652)"`, `gh pr list --search <n>`
  por cada uno); si existe alguna, pregunta antes de continuar sobre ella. La primera unidad del repo va en el checkout principal y las
  demás en worktree.
- **Fase 4 (líder):** un líder por tramo, nombre `ticket-<repo-corto>-<n>` con el número del primer issue. En la plantilla `{{n_issue}}`
  lleva los números del tramo ("648, 649 y 652") o todos si el grupo no se parte; `{{issue_verbatim}}` un expediente por issue del tramo,
  cada uno con su título como encabezado y separado; `--tramo` con el texto del tramo (sus issues, número k de n y la ruta del traspaso de
  entrada cuando exista). Los tramos van SECUENCIALES sobre la misma rama: el siguiente no arranca hasta que el anterior termina con
  `TRAMO_LISTO` y su `traspaso-<unidad>-<k>.md`; solo el último tramo hace el cierre, la compuerta, el push y el PR. Orden, evidencia por
  issue, subject del commit y comentario en cada issue ya los dice el preámbulo de la plantilla; solo pásale el orden de implementación.
- **Compuerta de cierre:** la ronda única (`security-auditor` siempre, sin evaluar riesgo; `i18n-checker` en la misma ronda solo si el
  repo usa i18n y el diff del grupo toca i18n; `reviewer` y `tester` solo si el usuario los pidió) se hace UNA vez por grupo, en el último
  tramo, sobre el diff completo de la rama ya integrado. Lo que el usuario diga en la invocación («ninguno», «sin agentes de cierre esta
  vez») manda. La sección «Antislop» del `EVIDENCIA_CIERRE` también es una por grupo. Verifica la evidencia issue por issue: cada criterio
  de aceptación con su prueba.
- **Commits:** UNO por issue, en el orden de trabajo (`references/commits-y-typecheck.md`); el subject lleva `(#<su issue>)`; sin
  trailers ni marcas de IA (preámbulo de la plantilla).
- **Fase 5 (PR):** un PR por grupo. El body sigue el template real del repo y cierra cada issue con su línea: `Closes #648`,
  `Closes #649`, `Closes #652` (`Closes #648, #649` solo cierra el primero). Si la base no es la rama por defecto de GitHub, aplica el
  aviso de autocierre de la sección "Rama base". Título: formato del repo y número del primer issue, o el del perfil. Labels: los
  reales que apliquen a la unión de los issues, sin inventar. El comentario en cada issue lo dice el preámbulo.
- **Fase 6 y 7 (entrega):** UN bloque por grupo, con este encabezado:

  ```
  ## Issues #648 + #649 + #652: <título del PR>  (PR #m, CI: ...)
  ```

  Un solo "Paso a paso para probarlo" que recorre el flujo completo, marcando a qué issue corresponde cada bloque. "Qué se solucionó y
  qué se espera" (única, en lenguaje de negocio) lleva una viñeta por issue con criterios cumplidos y pendientes. Las migraciones son una
  por grupo. Guarda lo que entregó el líder en `resumen-<repo-corto>-<n primero>.md`.

## 3. Reglas de seguridad de la unidad

- Agrupar no relaja nada: guardarraíles, hooks, CI en verde y no mergear.
- Si un issue del grupo se bloquea (por ejemplo una migración manual sin confirmar), los demás avanzan en la misma rama, pero el PR no
  sale hasta que todos estén listos, salvo que el usuario decida partir el grupo, decisión suya con «selector», nunca tuya.
- Si un issue resulta incompatible con los demás (contratos distintos, alcance que crece mucho), el líder escala con `ESCALACION` y tú
  preguntas si se separa; no separes por tu cuenta.
