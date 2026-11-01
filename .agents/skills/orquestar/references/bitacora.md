# Bitácora por issue (`bitacora.md`)

Regla del usuario (30-sep-2026): en cada repo donde `/orquestar` resuelve issues debe
existir una bitácora versionada, y por CADA issue resuelto se escribe una entrada
con: número del issue, qué pedía, qué se hizo, fecha y nombre del usuario que lo
solucionó. Vale también fuera de `/orquestar` (ver `leonardo-flow.md`). Es una
petición explícita del usuario, así que crear el archivo no choca con la regla de
`CLAUDE.md` de "no crear documentación sin que la pidan".

**Cambio del 14-oct-2026 (regla del usuario): la bitácora la anexa el ORQUESTADOR, una sola vez, en el PR del ÚLTIMO
ticket.** Antes cada líder escribía su entrada en su propio PR y cada PR después del primero chocaba en `bitacora.md`
(en la corrida de merges del 12-oct, 7 PR en 50 min, cada uno necesitó merge de `main` y un CI nuevo de ~6 min por ese
único archivo). Ahora los líderes NO tocan el archivo del repo: redactan su entrada en el scratchpad y el orquestador
junta todas en un solo commit. Un solo PR toca la bitácora, así que no hay choque posible.

## 1. Descubrir (Fase 1, punto 10b)

- Busca una bitácora existente, sin distinguir mayúsculas:
  `find . -iname 'bitacora*.md' -not -path '*/node_modules/*' -not -path './.git/*' -not -path './.agents/*'`
  (raíz y `docs/`). Si hay varias, usa la de la raíz o la que citen los docs. No la
  confundas con `CHANGELOG.md`: es otra cosa y no se toca.
- Si NO hay ninguna, la crea el orquestador al anexar (sección 4) como `bitacora.md` en la raíz del repo, con esta
  cabecera y nada más:

  ```
  # Bitácora

  Una entrada por issue resuelto: qué pedía, qué se hizo, cuándo y quién lo
  solucionó. Las entradas nuevas van al final. No escribas aquí nombres de
  variables de entorno, secretos, URLs de producción ni umbrales exactos de
  seguridad.
  ```

  **Idioma:** siempre español: cabecera, etiquetas y entradas en español neutro, sin
  voseo; una bitácora existente en otro idioma no se traduce, solo las entradas nuevas.

- Pasa la ruta resuelta (o "se crea en la raíz") a los líderes en `{{reglas_descubiertas}}`, junto con la frase fija:
  «No edites ni crees el archivo de bitácora del repo: deja tu entrada en `bitacora-<n>.md` del scratchpad».

## 2. Formato de la entrada (una por issue, en español)

```
## #648: <título del issue tal como está en GitHub>

- **Fecha:** 2026-09-30
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:** #716
- **Qué pedía:** <1 a 3 frases: el problema o el pedido del issue>
- **Qué se hizo:** <2 a 5 frases, a nivel de producto y comportamiento: qué cambió y dónde>
```

- **Fecha:** la real del día en que se abre el PR (`date +%F`), nunca inventada.
- **Nombre:** el usuario humano por quien trabaja la corrida: `git config user.name`
  más su login de GitHub (`gh api user --jq .login`); el perfil del repo puede fijar el
  nombre exacto. Nunca "Claude", un agente ni un líder.
- **PR:** el líder escribe `PR: #<pendiente>`; el orquestador lo sustituye por el número real al anexar (ya conoce el
  de cada unidad por su `PR_ABIERTO`). Nunca queda un commit posterior solo para completar el número.
- **Grupos (varios issues, un PR):** una entrada por cada issue, cada una con su
  propio título y qué pedía; todas apuntan al mismo PR. Un duplicado (por ejemplo
  #644 de #652) lleva su entrada corta: "Duplicado de #652, se cierra con el mismo PR".
- **Modo corrección de PR:** el líder no abre una entrada nueva: deja en el scratchpad una línea
  `- **Cambios de la revisión (<fecha>):** ...` (archivo `bitacora-<n>-revision.md`) y el orquestador la agrega a la
  entrada del issue (en el archivo del repo si la entrada ya está en `main` o en la rama del último PR; si no existe
  aún, la fusiona en la entrada del scratchpad antes de anexar).
- **Follow-ups creados:** línea opcional `- **Seguimientos:** #713, #714`.
- **Contenido:** mismas restricciones que el body del PR: sin nombres de variables
  de entorno con instrucciones ni valores, sin URLs de producción, sin umbrales
  exactos ni vectores de ataque. Los hallazgos de seguridad se resumen en neutro.
- **Texto:** pasa por `/clean-user-facing-text` y `/remove-ai-marks` como cualquier
  archivo modificado (sin rayas largas: usa punto, coma o dos puntos; en los
  títulos, dos puntos). El `prettier --check bitacora.md` del repo (con su gestor, por ejemplo `bunx`) lo corre el
  orquestador sobre el archivo ya anexado, antes del commit (el hook de prettier ignora los archivos sin trackear).
  Sin marcas de IA.

## 3. Qué hace el líder

- Escribe UNA entrada por CADA issue de su unidad en `bitacora-<n>.md` del scratchpad (mismo formato, en español),
  la pasa por la pasada de skills y la reporta en `LISTO_PARA_PR` (ruta del archivo en su `EVIDENCIA_CIERRE`).
- **No** edita, crea ni agrega a su `git add` el archivo de bitácora del repo (ni un `CHANGELOG`). **No** pasa
  `--bitacora` ni `--issues` a `compuerta-mecanica.sh`: la bitácora no está en su diff y el check saldría omitido.
- No hay `PRIMERO_LISTO`/`SIN_CADENA` por la bitácora, ni commit posterior para completar el número del PR.

## 4. Qué hace el orquestador (quién, cuándo y cómo)

El orquestador es quien anexa. Es documentación, no código: es la única edición de archivos del repo que hace, y
mantiene los guardarraíles (sin `--no-verify`, sin force, sin atribución de IA, ganchos activos).

1. **Cuál es «el último ticket».** El PR que se empuja último de la corrida (en una corrida de merges de PR ya abiertos,
   el que se mergea último). En la Fase 2 declaras cuál esperas que sea (el último de la fila de llegada de la regla J)
   y se lo dices a los líderes en `otros_lideres`. Si otra unidad termina después, el último real manda. Con una sola
   unidad, es el último. Si el último PR se cierra o se aborta, las entradas pasan al siguiente último.
2. **Reúne** los `bitacora-<n>.md` de todas las unidades de la corrida (los que ya reportaron) y, con los
   `PR_ABIERTO`, sustituye `#<pendiente>` por el número real de cada PR. Une todo en orden de issue.
3. **Anexa en una sola operación**, por uno de dos caminos:
   - **Antes del PR (preferido):** si el último ticket aún no abrió su PR, la unidad declarada última NO abre sola
     (`GO_PR_AUTO` no aplica a ella): cuando las demás ya mandaron su entrada, anexas las entradas al archivo del repo en
     SU checkout (árbol de trabajo), corres `prettier --check`, le avisas con `GO_PR` y el líder lo incluye en su
     `git add` y su commit (misma lista de `git add`, sin commit aparte).
   - **Después del PR:** si el último PR ya está abierto (otra unidad terminó más tarde), haces UN commit de solo
     `bitacora.md` en esa rama (`docs: add run entries to the log (#NNN, #MMM)`, sin `Co-Authored-By`), push normal con
     los ganchos, sin `--no-verify`. Es el único push extra que se permite por esta regla.
4. **Verifica una vez**: `compuerta-mecanica.sh --checkout <checkout-del-último> --base <rama> --lista <git-add> --textos <carpeta>
   --issues <todos los issues de la corrida> --bitacora <ruta>` (check 9: una entrada `## #N` agregada por cada issue,
   con sus 5 campos) y lees el `RESULTADO`.
5. **Nota para el reviewer del último PR:** una línea que diga que ese PR lleva la bitácora de toda la corrida
   (issues #a, #b, #c, de los PR #x, #y, #z), para que el reviewer no la busque en cada PR.
6. **Informe final:** una línea: "Bitácora: entradas #a, #b, #c anexadas en `bitacora.md` del PR #m (el último)".

## 5. Casos límite

- **Conflicto con `main`:** como solo un PR toca la bitácora, el único choque posible es con un PR AJENO a la corrida
  que también la edite; se conservan ambos lados (las entradas nuevas van al final, después de las de terceros) y se avisa.
- **PR abiertos con entrada propia (de antes de este cambio, o de otra persona):** no se reescriben. Al mergearlos en
  serie, un conflicto de `bitacora.md` se resuelve conservando ambos lados, en un worktree temporal, y no dispara
  `ADAPTAR`. Dato medido el 14-oct-2026: el conflicto es de solo-agregar y se resuelve en minutos.
- **Corrida con PR de varios repos:** una bitácora por repo, anexada en el último PR de ese repo.
- **Modo corrección de PR:** ver sección 2 (línea de revisión).
- **Un solo issue, una sola unidad:** igual: el líder deja su entrada en el scratchpad y tú la anexas antes de `GO_PR`
  (o la unidad sigue `GO_PR_AUTO` con la entrada ya en su rama si prefieres dársela al líder para ese caso simple).
