# Fase 0. Entrada

0. **Modelo** (antes de lanzar CUALQUIER subagente): DeepSeek V4.1 Flash único (`opencode-go/deepseek-v4.1-flash`); declara en una línea el modelo del orquestador y las variantes que usarás (`low` lectura, `high` trabajo). Claude está deshabilitado y no hay cuota que leer: no se corre `cuota-claude.sh` (`references/modelo-por-familia.md`).
0b. **Perfil de la máquina** («Perfil de la máquina y comandos pesados»): mide núcleos, RAM, swap y carga reales (`nproc; free -h; uptime`) y declara una línea antes de lanzar líderes, con el tope de líderes
   simultáneos que fija `scripts/puerta-carga.sh` en esta máquina. En WSL agrega UNA línea de aviso con la RAM y el swap medidos y, si conviene, el valor de `memory`/`swap` que subiría en `.wslconfig` (solo el
   número: nunca editas ese archivo). Si el repo usa Docker, anota `systemctl is-active docker.service` (no despierta el demonio) para decidir si la Fase 7 lo apaga (`references/hooks-y-entorno.md`, «Docker: motor nativo de WSL»).
0c. **Antislop (regla Q de «Reglas de ritmo G a Q»; bloqueante, antes de lanzar CUALQUIER subagente).** Corre `~/.claude/skills/orquestar/scripts/verificar-antislop.sh` (imprime `ANTISLOP_RUTA <nombre> <ruta>` por
   skill y cierra con `RESULTADO: ANTISLOP_OK` o `RESULTADO: ANTISLOP_FALTA <nombres>`).
   - `ANTISLOP_OK`: declara la versión en una línea y pasa las `ANTISLOP_RUTA` a cada líder en `{{reglas_descubiertas}}` (como `AGENTE_RUTA` y `SKILL_RUTA`), con la orden de leer el core y las skills de su área por esa ruta.
   - `ANTISLOP_FALTA`: **BLOQUEO ESTRICTO, sin opción de omitir.** No lances nada. Avisa arriba de todo qué falta y cómo instalar: en terminal real (pide TTY; el `!` del chat no sirve) `cd ~ && npx antislop-ai`,
     marcar las 5 extras (`antislop-ui`, `antislop-copywriting`, `antislop-human`, `antislop-layoutmobile`, `antislop-code`), ubicación «Everywhere», agente Claude Code (más los otros del usuario); o en Claude Code
     `/plugin marketplace add https://github.com/miqdadbadjuber/anti-slop` y `/plugin install antislop@anti-slop`. Luego «selector» con **Ya la instalé** (reejecutas el script; con `ANTISLOP_OK` sigues, si no
     dices qué falta y repites el selector) y **Aún no** (esperas sin lanzar nada; repites el selector cuando el usuario vuelva a escribir). Se leen por ruta con `Read`: sirven sin reiniciar la sesión.
   - **Nunca descargas ni instalas tú** estas skills (ni `npx`, ni `curl`, ni copiando archivos): lo hace el usuario.
   - Modo autónomo: tampoco se omite; sin selector, te detienes con el mismo aviso y reanudas cuando el usuario diga que instaló. `--simulacro`: corre el script y reporta su resultado en el informe, sin selector.
0d. **Preflight de carga y de CI (una vez, antes de la Fase 1).**
   - `~/.claude/skills/orquestar/scripts/puerta-carga.sh` sin `--activos`: imprime `PUERTA_ABIERTA` o `PUERTA_CERRADA <motivos>` con `max=<m>`. Ese `max` es el tope de líderes simultáneos de la corrida
     (el menor de 3, núcleos/2 y RAM_GB/2.5, mínimo 1); el usuario puede fijar otro en la invocación. `PUERTA_CERRADA` ahora no es bloqueo: se resuelve antes de lanzar (contenedores sin uso, Fase 2 punto 8) o se espera.
   - `~/.claude/skills/orquestar/scripts/ci-agotado.sh <owner/repo>`: con `CI_NO_ARRANCA run=<id>` (código 11) los workflows terminan en `startup_failure` y el CI no está disponible (los e2e que el repo ya tenga, de la unidad, en local antes de empujar; en personal no hay, merge sin CI solo con selector; `references/reglas-globales.md`, «REGLA GLOBAL: CI agotado»); con `CI_AGOTADO run=<id>` los minutos o la facturación de Actions están agotados; se avisa al usuario en una línea y TODOS los líderes
     reciben `CI_AGOTADO: sí` en sus reglas (control local, no esperar CI, no relanzar). `CI_OK`, `CI_SIN_CORRIDAS` o `CI_DESCONOCIDO <causa>`: el líder no espera el CI igual (Fase 4, punto 3; regla C3).
0e. **Tipo de proyecto y política de CI (nunca asumir).** Determina con evidencia si el proyecto es personal o comercial/de equipo/cliente (`gh repo view --json isPrivate,owner`, README, licencia, `AGENTS.md`, perfil). **Personal privado:** el CI en la nube no es obligatorio; mandan los ganchos locales y typecheck, tests y build locales, y si el usuario quiere Actions se le advierte del coste y, si insiste, va un pipeline mínimo (build y lint, solo en PR a la base). **Comercial:** CI completo y verde como red de seguridad. Declara `TIPO_PROYECTO` y `CI_POLITICA` en una línea y pásalos a los líderes en `{{reglas_descubiertas}}`.
1. Parsea issues y repo (por defecto el del `pwd`) y arma las unidades: números unidos con `+`, o pedidos en un solo PR, forman un grupo (una rama, un líder, un PR;
   `references/grupos-un-pr.md`); los demás son unidades de un issue. Declara en una línea cómo quedaron. Con las unidades armadas, fija el orden de lanzamiento por camino crítico
   (Fase 2, punto 3d): primero la unidad más larga y de la que otras dependen; los grupos de más de 4 issues van en tramos (Fase 2, punto 3g).
2. Si el `pwd` es repo git, confirma con `git rev-parse --show-toplevel` y `git remote get-url origin`. Si no (raíz de workspace con repos hermanos), resuelve
   `<raíz-del-workspace>/<repo>` desde el `owner/repo` recibido, verifica que exista y que su `origin` coincida, y usa `cd` a esa ruta en cada comando. Solo si no hay
   repo recibido ni deducible, pregunta con «selector».
3. Crea el tablero TODO ANTES de lanzar líderes y crear ramas (un item por unidad; «Tablero de progreso en vivo») y arranca los hitos (regla N):
   `~/.claude/skills/orquestar/scripts/hitos.sh marcar <corrida> corrida:inicio` (`<corrida>` = repo corto y fecha, p. ej. `bb-2026-10-08`). Después de eso los hitos son AUTOMÁTICOS: tú marcas
   `<unidad>:lanzamiento`, `lider_listo`, `cierre_listo`, `push` y `pr_abierto` al reaccionar a cada etiqueta de fin de turno, y el probador marca `verificador_listo`; los líderes marcan las suyas con la
   línea `HITOS_CMD` de sus reglas. Nadie pide horas a mano.
4. **Modo corrección de PR** (entrada: PRs abiertos con review pendiente, no issues). NO crea ramas ni PRs nuevos: continúa la rama de cada PR, un líder por PR desde el inicio.
   Misma skill (fases, líderes, etiquetas de fin de turno, compuerta, CI), con ronda única de cierre por PR CONDICIONAL: `security-auditor` solo si la corrección toca código que se ejecuta; `i18n-checker`
   en esa ronda solo si el repo usa i18n y las líneas cambiadas tocan i18n. Lee `references/correccion-de-pr.md` antes de la Fase 1. **Regla dura:** el orquestador no edita ni
   commitea código, por chico que sea; solo verificas la review contra el código, coordinas y lanzas el líder de corrección con el log o los comentarios reales.
5. **Modo simulacro (`/orquestar --simulacro <issues>`).** Corre las Fases 0 a 2 COMPLETAS y se DETIENE antes de la Fase 3: sin ramas ni worktrees, instalar dependencias, servicios, líderes, migraciones, commit ni push, y
   sin tocar GitHub (solo lecturas con `gh`). Las dudas de la Fase 2 NO se preguntan: se listan. Termina con un «INFORME DE SIMULACRO» en texto plano con: (1) **prueba de lectura**: por cada documento y referencia
   leídos (índice del repo siempre; incluidos `SKILL.md` y la plantilla del líder): ruta, `wc -l`, primer título, última línea no vacía, y lo omitido con su motivo; (2) máquina medida, plataforma, herramienta de
   tablero, resultado de `verificar-antislop.sh`, `puerta-carga.sh` (con su `max`) y `ci-agotado.sh`; (3) por unidad: issues, repo, rama y checkout, interfaz, tramos previstos, ayudantes, orden de lanzamiento
   por camino crítico, dependencias y solapes; (4) reglas G a Q que aplican y las omitidas; (5) modo de migraciones, ganchos, CI, labels, agentes de cierre y probador (si hay interfaz); (6) preguntas de la
   Fase 2; (7) comando exacto de `armar-prompt-lider.py` por unidad, con `--sin-navegador-propio` y `--tramo` cuando apliquen (solo se ejecuta con `--salida` en el scratchpad para medir tamaño). Si algo no se pudo
   leer, dilo. No crea tareas de usuario ni deja archivos fuera del scratchpad; borra lo que haya dejado.

# Fase 1. Descubrimiento de reglas (nunca asumir)

Primero la caché del perfil (regla D de «Reglas de tiempo condicionales»): si el perfil tiene «Caché de descubrimiento», compara su huella y reutiliza lo que no cambió. Lo demás se
descubre solo sin caché válida; el índice se lee siempre completo. La documentación base del repo (`AGENTS.md` y sus documentos, templates, `.env.example`) solo se VERIFICA: no se crea ni se reemplaza; lo que falte se reporta y se pregunta. Lee, en este orden, lo que exista (no falla si algo no está):

1. `CLAUDE.md` del repo, de la raíz del workspace y el global si aplica.
2. **Documento índice, SIEMPRE completo; el resto, por necesidad con declaración.**
   - El índice del repo, `AGENTS.md`, se lee entero (raíz del repo, raíz del workspace o donde el perfil indique; en BuyBolivia `~/dev/buybolivia/AGENTS.md`, el índice maestro;
     `leonardo-flow.md` es legado). Si el repo aún usa `leonardo-flow.md` como índice, ese entero y `AGENTS.md` después. Si no hay ninguno, decláralo en la Fase 2.
   - Del resto de documentos marcados como obligatorios por el índice o el perfil, lees SOLO lo necesario para los tickets de la corrida, por el área que toca cada expediente y el plan
     previo. Declaras en la Fase 2 (punto 7) qué lees y por qué, y qué omites y por qué (una línea por documento). Si durante la tarea falta una regla que no leíste, te detienes, la lees
     y continúas; `security-auditor` e `i18n-checker` son red de seguridad, no permiso para leer menos.
   - **Método para TODO documento de la corrida:** `Read` (estar en contexto no es leído), `wc -l` y tramos consecutivos de 300-400 líneas sin huecos; no es leído hasta ver su última
     línea; `head`, `sed -n`, `limit` chico o leer solo parte cuenta como no leído; nunca lo reemplaces por un resumen.
   - **No lances ningún subagente sin haber leído tú el índice**; pásales la ruta exacta en `{{doc_indice}}` y la lista de lo leído y omitido.
3. `.github/PULL_REQUEST_TEMPLATE.md`, `.github/ISSUE_TEMPLATE/*`, `CONTRIBUTING.md`/`contribuciones.md`, `gh label list`, `gh repo view --json defaultBranchRef,nameWithOwner`.
4. Índice de memoria del proyecto (`MEMORY.md`) y las memorias relevantes.
5. **Perfil:** lee en `~/.claude/skills/orquestar/profiles/` el del repo (su primer párrafo dice cómo se reconoce, por `origin` o `pwd`); sin perfil, solo lo descubierto. El perfil solo
   completa, nunca contradice: si el repo dice algo distinto y más reciente, gana el repo y lo avisas.
6. **Herramienta de prueba en navegador (la del repo, no una fija):** descúbrela con docs y «búsqueda de herramientas» (Playwright MCP o chrome-devtools MCP); si no hay, pregunta; sin UI, se prueba por su
   superficie real. Pasa servidor y carpeta de salida en `{{herramienta_navegador}}` y declara que es un recurso único que se toma con candado de directorio (regla A; `references/navegador.md`). Con
   interfaz, la prueba visible la hace el probador `orq-verifier` (`references/verificador.md`).
6b. **Correo de prueba (el del repo primero; si no hay, Maildrop a mano o mail.tm automatizado).** Si el ticket envía o recibe correos, descubre con evidencia qué usa el repo en dev (Mailpit,
   Mailhog, MailDev, Inbucket, transporte de consola o log, sandbox del proveedor, direcciones documentadas) en `docker-compose*.yml`, `.env.example`, `README`/`docs`, config de correo y tests
   E2E. Si hay mecanismo, es EL camino: pásalo en `{{reglas_descubiertas}}` (dónde ver correos, remitente o destinatario, cómo leer el enlace). Si no: **Maildrop para pruebas manuales
   rápidas** (un buzón por ticket, p. ej. `<repo-corto>-<n>-<tema>@maildrop.cc`) y **mail.tm (por su API, sin captcha) para flujos automatizados**. **Yopmail NO es el defecto:** último
   recurso y avisando que pide CAPTCHA. Se prueba el flujo entero con el correo real y se detiene y avisa ante un CAPTCHA. Respaldo (hasta NO VERIFICADO) y captcha:
   `references/navegador.md`, «Correo de prueba y CAPTCHA», y `references/captcha.md`.
7. **Secretos con Infisical (solo si el repo lo usa; si no, `dev` normal):** detéctalo con evidencia (`.infisical.json`/`.infisical.example.json` en la raíz, o docs y scripts con
   `infisical run`). Si lo usa, todo arranque o prueba en dev va con `infisical run --env=dev --` y el gestor real del repo. Comprueba la sesión (`infisical run --env=dev -- true`): al final
   el orquestador agrega a `dev` las variables nuevas (`references/infisical.md`, sección 5). Pasa el prefijo en `{{prefijo_secretos}}` («ninguno» si no se usa).
7b. **Fuente de variables y `.env.example` (SIEMPRE, sea Infisical, `.env`, `.env.local`, secretos del compose o de CI):** cada variable que el ticket agrega o empieza a exigir se agrega
   TAMBIÉN al `.env.example` del servicio, solo nombre y descripción, nunca valores; los agentes pueden crearlo y editarlo. Descubre con evidencia dónde lee cada servicio sus variables
   (`process.env.X`, `import.meta.env.X`, `os.environ`, `env_file`, loader de config) y su `.env.example`; pasa la ruta exacta por servicio en `{{reglas_descubiertas}}`. Comprueba que se pueda
   leer y editar (`Read` del archivo y `deny` de `.claude/settings.json`); si un comodín (como `Read(./.env.*)`) lo bloquea, aplica el estrechamiento mínimo de
   `references/env-example.md`, sección 3, dentro del PR del ticket que agrega la variable, y decláralo en la Fase 2. Servicio sin archivo: pregunta con selector el alcance. Detalle:
   `references/env-example.md`, secciones 1 y 3.
8. **Migraciones: la política de cada repo (nunca asumir).** Busca evidencia (`CMD`/`ENTRYPOINT` de Dockerfile o entrypoint, workflows de deploy, scripts, docs; comandos en
   `references/migraciones-y-ci.md`, sección 1). **Automáticas (auto-migrate al arrancar):** la aplica el servicio; los agentes NO la corren a mano ni la piden como paso manual (solo informe final; nada de «aplícala a mano antes del deploy» en el PR). **Sin política escrita:** recomienda la del setup (forward-only, archivo numerado por cambio, auto-migrate al arrancar, nunca a mano, `breaking-migration` si es destructiva) y regístrala en el `AGENTS.md` o en el documento de reglas del repo en el PR que toca migraciones, sin reemplazar lo existente; dilo en el informe. **NO automáticas:** el usuario recibe
   el SQL completo apenas el líder lo deja final (etiqueta `ESPERANDO_MIGRACION`), el líder no prueba lo que depende de ella, se lanza un líder de continuación con la decisión y el SQL se repite en el informe final (Fase 7).
   **Excepción solo si el perfil lo fija: SEMIAUTOMÁTICO** (sección 1.2): corre `--check` de `scripts/aplicar-migracion-dev.mjs`; con `CONEXION_OK` queda SEMIAUTOMÁTICO, si falla cae a MANUAL y
   lo declaras en la Fase 2. **Producción:** solo con confirmación expresa y puntual del usuario en esa corrida y nunca en autónomo (sección 1.3). **Estado de dev:** si el ticket depende de una migración u objeto de la base (índice, tabla, columna), compruébalo en solo lectura con `--consultar "<SELECT ...>"`
   antes de decir «no se puede confirmar»; producción nunca se consulta. Mixto o no concluyente: pregunta en la Fase 2. Pasa modo, política y evidencia en `{{reglas_descubiertas}}`.
9. **CI del repo:** anota qué workflows corren en los PR (`.github/workflows/`, `gh pr checks` de un PR reciente) y cuáles son requeridos, para exigir CI en verde en la Fase 6 (punto 0).
   Pasa también lo del preflight (Fase 0, paso 0d): con `CI_AGOTADO` la regla `CI_AGOTADO: sí` va en las reglas de todos los líderes; sin agotamiento, el líder TAMPOCO espera el CI (termina con `PR_ABIERTO`
   «CI pendiente» y el orquestador lo vigila en background).
10. **Hooks de git (nunca asumir, nunca saltarse):** `~/.claude/skills/orquestar/scripts/discover-git-hooks.sh <checkout>` dice qué hooks corren (pre-commit, pre-push, commit-msg), quién los gestiona
   (lefthook, husky, pre-commit...) y qué exigen (`node_modules` en cada worktree, venv activo, Docker respondiendo, herramientas en el PATH, variables como `NX_DAEMON=false`). Léelo con las docs
   del repo y pasa los requisitos en `{{reglas_descubiertas}}` (`references/hooks-y-entorno.md`). Los hooks pesados quedan serializados por el candado local que instala la Fase 3 (`lefthook-local.yml`
   con `flock`, `scripts/gen-lefthook-lock.py`): esperar turno es normal, saltarse el hook no. Anota con evidencia (`grep -n build lefthook.yml`, `.husky/`, `.pre-commit-config.yaml`; nunca
   de memoria) si el build de producción corre en un gancho y pásalo también; la regla (build manual PROHIBIDO si un gancho lo corre, UNA vez al final si no) está en «Alcance de las pruebas y del build», punto 5.
10b. **Herramientas de cierre:** comprueba las skills `clean-user-facing-text` y `remove-ai-marks` (y el servicio de la segunda) y el agente `security-auditor` (obligatorio). Si el repo usa i18n
   (con evidencia: carpeta o archivos de traducciones, librería en dependencias, `tr()` o equivalente, lo que diga el perfil), comprueba el agente `i18n-checker`
   (`~/.claude/agents/i18n-checker.md`); si no usa i18n, ni se comprueba ni se lanza. Con interfaz, comprueba el probador `orq-verifier` (`~/.config/opencode/agents/orq-verifier.md` y
   `~/.claude/agents/orq-verifier.md`; omp lo hereda del sync); sin interfaz no hay probador. `reviewer` y `tester` solo si el usuario los pidió. Si falta algo, instálalo con
   `~/.claude/skills/orquestar/scripts/ensure-closing-tools.sh <checkout>` (nivel usuario, sin pisar nada) en vez de omitir el cierre. Declara en la Fase 2 qué estaba, qué se instaló y qué faltó;
   pasa `AGENTE_RUTA` y `SKILL_RUTA` en `{{reglas_descubiertas}}`. Detalle y alternativas (`general-purpose`): `references/herramientas-de-cierre.md`.
11. Sin perfil ni reglas claras de algo crítico (rama base, reviewer, labels, cómo se prueba): pregunta en la Fase 2. Si el repo no tiene reglas de código escritas, pasa `references/reglas-de-codigo.md` como piso recomendado (el repo siempre manda) y dilo en `{{reglas_descubiertas}}`.
11b. **Idioma del repo:** el estándar es inglés para todo lo técnico (código fuente, identificadores, variables, funciones, clases, tipos, archivos, carpetas, rutas, URLs, endpoints, campos JSON, query params, headers, tablas, columnas y contratos de API), con dos excepciones: comentarios del código y documentación general en español neutro. Busca la regla en el `AGENTS.md` y en los documentos del repo. Si no está escrita, pregunta con «selector» si se registra; con el sí, el líder la agrega en el `AGENTS.md` o en el documento de reglas del repo en el PR de la unidad, sin reemplazar lo existente, y se pasa en `{{reglas_descubiertas}}` a todos los líderes. El código existente no se traduce retroactivamente; lo nuevo o modificado va en inglés.

# Fase 2. Preflight y las preguntas que haga falta

1. `gh pr list --state open` y los últimos 5 mergeados a la rama base; `git fetch origin` y revisa qué avanzó en la base, incluidos commits directos sin PR.
2. **Expediente verbatim de cada issue** (todo, sin filtrar por relevancia ni autor, incluso lo que parezca ruido). Con `--repo <owner/repo>`:
   - cuerpo y TODOS los comentarios: `gh issue view <n> --comments`, y `--json title,body,author,labels,assignees,state,comments` para verificar `.author.login` y fecha (nunca atribuyas una decisión sin mirarlo);
   - línea de tiempo completa (`--comments` no la trae): `gh api repos/<owner>/<repo>/issues/<n>/timeline --paginate`;
   - cada PR vinculado o mencionado (abierto, cerrado o mergeado): body, `gh pr view <n> --comments`, reviews y comentarios en línea (`gh api repos/<owner>/<repo>/pulls/<n>/reviews` y `.../pulls/<n>/comments`), lista de archivos;
   - adjuntos: cuenta con regex sobre `user-attachments`, guarda URLs (bájalas con `Authorization: token $(gh auth token)`; un `curl` pelado da 404), los `.md` o documentos citados y lo que
     esos citen, hasta agotar la cadena. Nunca asumas el contenido por el nombre;
   - todo va al subagente **literal** (Fase 4): nada de resumir, parafrasear ni recortar.
3. Mapa de overlap predictivo por pares entre tickets **de un mismo repo** (áreas, módulos, archivos probables); entre repos no hay choque. Es una estimación y se declara como tal. Dependencia real: dilo ANTES de lanzar.
3a. **Duplicados y tickets ya resueltos (cualquier repo).** Con el expediente y revisión de solo lectura (`git log`, `gh pr list --state merged --search <n>`, grep de lo que pide), clasifica cada issue:
   (1) **Duplicado** (mismo problema o punto, abierto o cerrado): se resuelve el MÁS ANTIGUO; el nuevo no se implementa aparte. Si ambos están en la corrida, van en la misma unidad, el PR lleva
   `Closes` de los dos, el duplicado se comenta en inglés («Duplicate of #N, resolved in PR #M») y se etiqueta `duplicate` si el label existe; si el antiguo no está en la corrida, propón en la Fase 2
   resolver ese y cerrar el nuevo como duplicado. Duplicado PARCIAL (un punto): NO se cierra; se reparte el trabajo en una unidad y se declara en la Fase 2.
   (2) **Ya resuelto** (existe en `main`, con evidencia verificada contra el código real, nunca contra el texto de otro issue): NO se implementa. El orquestador comenta en inglés y sin marcas de IA qué
   PR o commit lo resolvió y lo cierra (`gh issue close <n> --reason completed`, o `--reason "not planned"` si es duplicado), lo anota en «Cerrados sin PR» del informe final y avisa en el chat.
   Resolución parcial: no se cierra; se trabaja lo que falta y el PR lo dice. Duda razonable: se pregunta en el momento (punto 4) en vez de cerrar. El líder nunca cierra issues: lo reporta en su
   informe final con la evidencia (`YA_RESUELTO` o `DUPLICADO`) y el orquestador actúa al terminar ese turno. Un issue cerrado así sale de su unidad.
3b. **Contraparte en el otro repo** («Un ticket incluye lo que el OTRO repo necesite para funcionar»). Por issue, revisa en solo lectura si el repo complementario necesita un cambio (grep de cadenas
   visibles que cambian y si son claves de `tr()`, de contratos y errores nuevos, de qué manda hoy el cliente). Declara por unidad qué PR saldrán (uno por repo tocado), rama y orden de merge. Un
   ticket que parece «solo backend» pero necesita frontend NO se lanza como solo backend: el líder recibe los dos checkouts desde el principio (worktree complementario con `.env*` copiados y dependencias instaladas).
3c. **Línea base (regla G de «Reglas de ritmo G a Q»).** Por issue que cambia algo existente, observa en solo lectura cómo está hoy lo que depende del entorno (`curl` al endpoint, `--consultar` de
   `aplicar-migracion-dev.mjs` en la base de dev, si un texto o valor viene de variable o base) y pásalo a los líderes en `reglas_descubiertas`, una línea por issue. Lo que contradiga una suposición
   del issue es duda de ese momento (punto 4), no sorpresa de la prueba en pantalla.
3d. **Orden de lanzamiento y etiquetas de la corrida (reglas I, J, K).** El orden de lanzamiento va por CAMINO CRÍTICO: primero la unidad más larga y de la que otras dependen, con sección «Push
   temprano» en sus reglas; las independientes, a medida que la puerta de carga se abre (`puerta-carga.sh`, Fase 4, punto 3). El orden real manda (regla J).
   Declara también: unidades con interfaz (las lanza el orquestador con `--sin-navegador-propio` y un `orq-verifier` en cola al terminar) y sin interfaz (sin probador, regla I); ayudantes que permite
   la máquina (regla H); mapa de solapes previsto, que cada líder contrasta en su integración previa; `security-auditor` en TODAS las unidades salvo orden distinta del usuario en la invocación. Si el
   repo usa i18n, declara qué unidades prevés que toquen i18n (traducciones, claves de `tr()` o equivalente, módulo de i18n): ahí el `i18n-checker` corre en la misma ronda; decide el diff real. No hay
   señales que conceder: el PR se abre solo cuando la compuerta sale `COMPUERTA_OK` (regla K).
3f. **Dependencias entre unidades (regla global y push temprano).** Con el expediente leído, busca los «Depends on» de cada issue y lo que la línea base muestre. Si un issue depende de otro en otra
   unidad, mueve el issue del que dependen (y en cadena los que dependan de él en su unidad de origen) a la unidad de los dependientes, decláralo en una línea y recién entonces crea ramas
   («REGLA GLOBAL: dependencias entre unidades se resuelven moviendo issues»). Además, la unidad de la que otras dependen recibe en sus reglas una sección «Push temprano» con una condición concreta
   (p. ej. «cuando el shell base esté commiteado y sus hooks pasen»); al cumplirse empuja la rama SIN PR y escribe `push-temprano-<n>.ok` con el SHA. Las dependientes arrancan desde esa rama remota en
   cuanto aparece (`git ls-remote --exit-code --heads origin <rama>`), no antes, y hacen el último `git merge origin/<rama>` declarando el orden de merge.
   **Dependencias hacia issues fuera de la corrida (26-nov-2026, modo clásico y modo tablero):** además de las unidades entre sí, resuelve cada «Depends on» contra el estado real (issue cerrado, PR mergeado y, con tablero, la columna de su tarjeta) y sigue la cadena completa de lo que no esté hecho. Si la dependencia no está en la corrida, «selector» con **Agregarlos** (recomendada: al mismo grupo, rama y subagente que sus dependientes; con tablero sus tarjetas pasan por Ready con el label de reclamo y se reclaman a Building como las demás; sin tablero solo se suman los issues a la corrida, sin tocar columnas), **Dejarlas fuera y declarar la dependencia pendiente en el PR** o **Sacar el issue dependiente**. Autónomo: las agrega si la cadena trae hasta 4 issues nuevos asignados a quien invoca; si no, los deja fuera y saca el dependiente, y lo registra. **Issues dependientes entre sí = UN solo PR:** con la lista final, cada cadena conectada forma un grupo (una rama, un commit por issue en orden de dependencia, un `Closes #N` por issue, tramos si pasa de 4, aviso si pasa de 6) y se confirma con selector en modo normal (autónomo: agrupa y registra); los independientes llevan PR propio. Detalle: `references/reglas-globales.md`, «Dependencias hacia issues que NO están en la corrida» y las dos viñetas siguientes.
3g. **Tramos de las unidades grandes.** Un grupo (una rama, un PR) con MÁS de 4 issues se parte en tramos de hasta 4 issues, líderes secuenciales sobre la misma rama, con archivo de traspaso
   (`references/tramos-y-traspaso.md`). Con más de 6 issues se avisa además al usuario en una línea y se le sugiere dividirlo en más de un PR; sin su orden, «un grupo = un PR» no cambia. Declara en la
   Fase 2 qué unidades van en tramos y cuántos.
3e. **Plan previo por unidad (regla O de «Reglas de ritmo G a Q»), solo si se cumple una condición.** Lánzalo SOLO cuando la unidad tenga 5 o más issues, haya dependencias reales entre unidades o
   el área sea desconocida (sin código ni precedente claro que leer). En los demás casos NO se lanza: sin plan es el comportamiento por defecto y el líder resuelve con lo que ya trae. «Con plan previo»
   en la invocación lo fuerza. Cuando aplica: UN `researcher` de solo lectura por unidad (`model` de su paso, `MODELO_RESEARCHER` o `MODELO_TICKET`; un solo mensaje, background) que deje
   `plan-<repo-corto>-<n>.md` en el scratchpad; pásale la ruta del expediente, el perfil y el bloque de reglas, con la orden de leerlos completos. **Asíncrono (regla O, punto 3): no esperes a todos.**
   Apenas llega el plan de UNA unidad, léelo completo, contrástalo con el expediente, anéxalo sin resumir al archivo de `--reglas` bajo «PLAN PREVIO DEL ORQUESTADOR (hipótesis, verifícala)» y sigue con
   las Fases 3 y 4 de ESA unidad mientras los demás siguen; sus dudas de producto no frenan a las otras. Declara en una línea cuántos planes se hicieron y qué unidades lo omiten y por qué.
4. **Dudas: UNA tanda por momento, apenas aparecen.** Las dudas reales (alcance, producto, entorno, rama base, reviewer, qué hacer con lo pendiente) se preguntan cuando aparecen y antes de
   lanzar la unidad afectada, con «selector» (opciones con tradeoffs y tu recomendación). No se agrupan en una sola tanda inicial ni se espera a tenerlas todas; cada tanda frena SOLO a la unidad
   que la necesita y el resto sigue. Las del plan previo de una unidad se preguntan igual, cuando llegan. No arranques con dudas abiertas, salvo que el ticket o un precedente del repo ya las responda.
5. **Guardia de cantidad:** hasta 4 tickets en un mismo repo, arrancas directo. Con MÁS de 4, antes de lanzar muestra con «selector» lo que implica (un worktree y un Vite en puerto propio por
   ticket extra, prueba visible en fila, cadena de merge solo entre los que solapan) y ofrece lanzar todos (la puerta de carga igual encola) o pasar a olas de N. La cantidad final es siempre decisión
   del usuario. Un grupo con más de 4 issues no entra aquí: se parte en tramos (3g) y los tramos van de a uno.
6. Guarda el plan de la corrida en `mcp__claude-flow__memory_store` (namespace `orquestar`) EN SEGUNDO PLANO (regla global asíncrona), sin esperar su resultado.
7. Declara, una línea cada una y antes de crear ramas, lo resuelto en la Fase 1: **la lectura (qué lees y por qué, qué omites y por qué, Fase 1 punto 2)**, rama base, **modo de migraciones**
   (automáticas, manuales o SEMIAUTOMÁTICAS con resultado del `--check` y evidencia; en semiautomático: «las aplico yo en la base de dev compartida»), CI de los PR (con `CI_AGOTADO` o `CI_OK` del
   preflight), **qué hooks de git corren y qué exigen** (p. ej. «pre-push necesita Docker respondiendo y `node_modules` en cada worktree»), **el tope de líderes de `puerta-carga.sh`** y el aviso de
   RAM/swap de WSL, para que el usuario corrija o prepare algo (p. ej. un comando con `sudo`) antes de lanzar. Docker (motor nativo de WSL) arranca solo con el primer `docker`: no se le pide al usuario encenderlo.
8. **Contenedores sin uso (por defecto en máquinas justas: paso 0b, menos de 12 GB de RAM, o carga mayor que los núcleos con varios líderes).** Si el stack de dev tiene contenedores que NINGÚN ticket
   usa, propónlo en una tanda propia (punto 4): lista cada uno con su memoria real (`docker stats --no-stream`) y el total liberado; pausa solo los aprobados con `docker stop` (NUNCA `docker compose down`, ni
   `down -v`, ni volúmenes, ni el árbol de `scripts/dev.sh`). Excluye NATS, Postgres, OPA, los servicios y bento que algún ticket toque y lo muy chico (p. ej. jaeger, ~20 MB, al que los servicios
   exportan trazas). Declara en el chat y en «Infraestructura tocada» del informe, avisa a los líderes (no lo cuenten como fallo de salud) y la Fase 7 los reinicia con `docker start` y comprueba su salud.

# Fase 3. Entorno (lo prepara el orquestador, no el usuario)

**Gitflow, sin excepción: una rama por unidad (un issue o un GRUPO en un solo PR), siempre nueva, creada desde la rama base actualizada (normalmente `dev`).** Un grupo NUNCA se parte en una rama por
issue. Nadie trabaja ni commitea directamente sobre la base ni sobre `main`. Prefijo según el tipo real (`feat/`, `fix/`, `docs/`, `chore/`, `refactor/`, `test/`), nombre
`<prefijo>/<slug-corto>-issue-<n>` con `<n>` = el primer issue de la unidad (grupos: `references/grupos-un-pr.md`). Ticket en dos repos: dos ramas con el mismo nombre (también si el segundo solo recibe
el cambio mínimo que el primero necesita; «Un ticket incluye lo que el OTRO repo necesite para funcionar»). Antes de crear la rama, comprueba que no exista rama ni PR de CADA issue de la unidad
(`git branch -a | grep issue-<n>`, `gh pr list --search <n>`); si existe, pregunta con «selector» si continúas sobre ella o parte una nueva; no la pises ni la dupliques en silencio.

Por repo: el PRIMER ticket va en el checkout principal; cada ticket ADICIONAL del mismo repo, en su propio worktree. Repos distintos no comparten checkout. Vale también para el repo complementario: si otra
unidad ocupa su checkout principal, la parte complementaria va en worktree propio con el mismo nombre de rama, `.env*` copiados por el script, dependencias instaladas y, si prueba contra el backend de su
unidad, su propio servidor de desarrollo en otro puerto. Crea los worktrees de un mismo repo de a uno (git bloquea operaciones concurrentes sobre el mismo `.git`).

- **Sincronizar SIEMPRE antes de crear cualquier rama (checkout principal y worktree, cada repo tocado):**
  1. En el checkout principal, `git status --porcelain`. Con cambios sin commitear, detente y pregunta con «selector» (sin `stash`, `reset` ni `checkout -- .` por tu cuenta).
  2. `git fetch origin` (un fetch sirve: `.git` compartido).
  3. `git checkout <base> && git pull --ff-only origin <base>`. Si no es fast-forward (la base local divergió), detente y repórtalo; nunca fuerces ni hagas merge silencioso.
  4. Recién entonces crea las ramas. Si fetch o pull fallan (red, permisos): `BLOQUEO`; no crees ramas sobre una base desactualizada.
- **Primer ticket del repo:** `git checkout -b <prefijo>/<slug>-issue-<n>` desde la base actualizada.
- **Ticket adicional: worktree** `<repo>-wt-<slug-corto>-<n>` (nunca solo `-wt-issueN`), creado desde la referencia remota recién traída, nunca con `git checkout <base>` (git no permite la misma rama en dos
  worktrees): `git worktree add -b <prefijo>/<slug>-issue-<n> <ruta-worktree> origin/<base>`. Verifica que quedó en su rama y que `git log -1` coincide con `origin/<base>`.
  - **Todo worktree queda con lo necesario para trabajar.** Copia los archivos locales ignorados con `~/.claude/skills/orquestar/scripts/sync-worktree-local-files.sh <checkout-principal> <worktree>` (no lee ni
    imprime contenido; cobertura: `references/hooks-y-entorno.md`, sección 3). El script instala además el candado local de hooks con `scripts/gen-lefthook-lock.py <worktree>` (`lefthook-local.yml` que envuelve
    typecheck, lint y test/build con `flock` y se esconde en `.git/info/exclude`): el hook no se salta, solo se ordena; aplica a repos con `lefthook.yml` y los demás gestores quedan sin candado, se anota. Nunca copies un
    `.env` con `cp`/`cat`/`ls` ni lo leas con Read (el `deny` es del equipo y no se rodea; el script es el único camino); única modificación permitida: el estrechamiento mínimo de
    `references/env-example.md`, sección 3. Si el script falla: `BLOQUEO` con su salida (nunca con valores).
  - Luego instala dependencias con el gestor real (`ls package-lock.json pnpm-lock.yaml bun.lock yarn.lock`). Lo que `.git/info/exclude` marque como local y el script no cubra (p. ej. `.agents/`) se verifica
    con `git worktree`: un directorio trackeado ya viene en el checkout. Patrones de exclude siempre recursivos (`**/patrón`).
  - **Hooks listos en cada worktree:** con dependencias instaladas, reejecuta `discover-git-hooks.sh <worktree>` y confirma que no falta `node_modules` y que Docker responde si un hook lo pide
    (`references/hooks-y-entorno.md`, sección 3); el líder recibe el venv y el PATH que los hooks Python necesitan. Lo que no puedas preparar (p. ej. un comando con `sudo`) se lo pides al usuario antes de lanzar,
    con «selector»; nunca lances líderes para que se salten el hook.
- **Tramos:** la rama y el worktree se crean UNA vez, para el tramo 1; los tramos siguientes usan el mismo checkout, en fila (`references/tramos-y-traspaso.md`). Una unidad que depende de otra que hizo push temprano crea su rama y su worktree desde `origin/<rama-empujada>`, no desde `origin/<base>`.
- Repos distintos no necesitan worktree entre sí. Frontend con varios worktrees: cada uno con su propio servidor de desarrollo en puerto distinto y sin repetir (p. ej. 5175, 5176, 5177...), y verifica que el backend
  acepte ese origen (CORS); backend y agentes se comparten.
- Con Infisical (Fase 1, punto 7), servicios y pruebas en dev SIEMPRE con `infisical run --env=dev -- <comando dev del repo>`; si no, el comando `dev` normal.
- Servicios de la app: los levantas TÚ en background, una sola vez y compartidos, según `start-app.md` o el README (el perfil detalla los suyos). Antes de lanzar, verifica con `curl` si ya corren. Nunca le pidas al usuario que los prenda.
- Docker (motor nativo de WSL; `references/hooks-y-entorno.md`, «Docker: motor nativo de WSL»): nada que encender, el primer `docker` o `bun run dev` despierta el demonio. Levantar la infra es trabajo tuyo (repo o perfil dicen cómo; p. ej. BridgeLATAM: `infisical run --env=dev -- bun run dev`); el primer arranque en frío tarda minutos: no es fallo.
- Verifica con `pwd` y `git branch --show-current` que cada checkout quedó en su rama; si no coincide, repórtalo.
- **Anota cada worktree que crees** (repo, ruta, rama, y Vite o API levantados para él) en la lista de tareas y en el `memory_store` del plan (este último en segundo plano): la limpieza final (Fase 7, punto 3) solo toca esos.

# Fase 4. Lanzamiento de subagentes

1. EN SEGUNDO PLANO, en el mismo mensaje que lanza el primer líder: `mcp__claude-flow__swarm_init` (`hierarchical`, `specialized`, `maxAgents` = un líder por ticket más sus agentes de cierre (`security-auditor` y, si aplica, `i18n-checker`) y el probador `orq-verifier` cuando hay interfaz, sin tope fijo) como registro de la corrida. Si Ruflo no responde, sigue solo con `Agent` y dilo en el informe final.
2. Una tarea por ticket con `mcp__claude-flow__task_create` (en segundo plano, sin esperarla) (type `feature` o `bugfix`), actualizada con `task_update`.
3. Lanza los líderes UNO por puerta, con la carga medida. Antes de CADA lanzamiento (líder, tramo, continuación o probador) corre `~/.claude/skills/orquestar/scripts/puerta-carga.sh --activos <líderes
   vivos>`: con `PUERTA_ABIERTA` lanza; con `PUERTA_CERRADA` no lances y espera a que un líder entregue su turno (o `--esperar 900` en background), y vuelve a probar. Orden por camino crítico (3d). Cada
   líder corre en background y trabaja un solo turno: `Agent({ subagent_type: "orq-leader", name: "ticket-<repo-corto>-<n>", model: <MODELO_TICKET>, run_in_background: true, prompt: <envoltura> })`.
   - **Regla L:** el prompt se genera con `~/.claude/skills/orquestar/scripts/armar-prompt-lider.py` (argumentos en su cabecera) a un archivo del scratchpad; el `prompt` del `Agent` es solo la envoltura que
     el script imprime en la línea `ENVOLTURA:` (leer el archivo COMPLETO por tramos, sin atribución de IA, `model` de su paso en todo `Agent` (`MODELO_TICKET` si el paso no tiene otro), esperas por
     condición, informes largos a archivo). Plantilla: `~/.claude/skills/orquestar/templates/lider-un-turno.md`; sus `{{...}}` los completa el script (falla si queda alguno sin sustituir); a mano solo si
     el script no se puede usar, y lo dices en el informe.
   - Las reglas descubiertas y las decisiones de la Fase 2 se escriben una vez en archivos que el script lee. Incluye: `MODELO_TICKET` y, si un paso necesita otro nivel, `MODELO_RESEARCHER`, `MODELO_AYUDANTE`,
     `MODELO_CIERRE`, `MODELO_CORRECCION` (punto 4); modo de migraciones con evidencia; CI de los PR y `CI_AGOTADO: sí` si salió agotado; requisitos de los hooks (con la orden explícita de nunca saltárselos y
     de que esperar el candado es normal); sección «Push temprano» en las unidades de las que otras dependen (3f); línea `HITOS_CMD`; interfaz (regla I);
     tope de ayudantes (regla H); línea base (regla G); idioma del código (todo lo técnico y las URLs en inglés, solo comentarios y documentación en español, «REGLA GLOBAL: idioma del código»); tests rápidos y sin relleno («REGLA GLOBAL: la suite de tests es rápida y sin relleno», con el
     comando de lo afectado de la Fase 1); si el repo usa i18n y dónde viven sus traducciones; lo leído y omitido con motivo y, sobre todo, el bloque LITERAL de reglas aplicables al ticket con la ruta exacta de cada
     documento (el líder lo lee completo y abre el índice entero solo para las áreas que su diff toca; «Ahorro de tokens y caché»).
   - Flags del script, según la unidad: `--sin-interfaz`, `--sin-grupo`, `--sin-ayudantes`, `--sin-navegador-propio` (unidad con interfaz: el líder no abre el navegador, escribe los specs y la sección
     `PARA_EL_PROBADOR`) y `--tramo "<issues del tramo, número k de n, ruta del traspaso>"`; `--sin-go-pr-auto` solo si el usuario pidió «sin GO automático». El ticket va VERBATIM (expediente completo de la
     Fase 2); si pesa más de ~100k tokens, va en un archivo del scratchpad con la orden de leerlo COMPLETO con Read.
   - Grupo: un solo líder recibe TODOS sus issues (un expediente por issue, en orden de trabajo) y abre un solo PR que cierra cada uno (`references/grupos-un-pr.md`). Con más de 4 issues, un tramo por lanzamiento.
   - **Si la unidad necesita código en el otro repo (Fase 2, punto 3b), el prompt trae los DOS checkouts (misma rama), el cambio probable por issue en el complementario y el orden de merge; nunca lo lances con
     «no tocar el otro repo».** Si ya se lanzó sin el segundo checkout y luego hace falta, crea el worktree faltante y, al terminar ese turno, lanza la continuación con el checkout nuevo (nunca un mensaje a mitad de turno).
   - **Probador en cola:** cuando una unidad con interfaz termina (`PR_ABIERTO` o `LISTO_PARA_PR`), lanza UN `orq-verifier` (uno a la vez, con `puerta-carga.sh` antes) con checkout, puerto, páginas y criterios
     de `PARA_EL_PROBADOR`, reglas de la corrida, fixtures, candado del navegador, ruta del informe y el build de producción con motor simulado. Sus defectos los arregla un líder de ARREGLO de esa unidad
     (`references/verificador.md`). Sin interfaz no hay probador.
4. **Modelo:** `deepseek-v4.1-flash` de `opencode-go` con `model` explícito en TODA llamada: `low` para lectura, consulta, clasificación y `researcher`; `high` para ticket, ayudantes, cierre, probador y corrección. Sin cuota, sin selector de modelo y sin modelos de Anthropic (`references/modelo-por-familia.md`).
   - La ronda de cierre la lanza el LÍDER, UNA vez, antes de su primer push, con la herramienta de subagentes de su plataforma (`orq-leader` tiene permiso en omp y opencode); si la plataforma lo rechaza, termina con `BLOQUEO_DELEGACION` y la lanza el orquestador con el modelo de cada agente.
5. **Tras lanzar, informa el modelo y la variante de cada agente** (una vez por tanda): una línea por agente con nombre, `subagent_type` y `model` PEDIDOS y REALES, y el motivo si difieren. Si la plataforma no deja fijarlo o rechazó el modelo y usó el del padre, lo declara.
6. **Nada de polling ni de mensajes a mitad de turno:** cada líder entrega su informe con su etiqueta al terminar, y el orquestador reacciona ahí (lanza la continuación, el probador o el tramo siguiente). El CI de los PR abiertos se vigila con
   UN comando en background con `notify` (`gh pr checks <n> --watch --interval 15`; y `gh pr merge` solo con autorización), nunca consultando a mano. En omp el presupuesto por agente está fijado en `task.agentSoftRequestBudget`
   (`{"orq-leader": 1000}`, persistente): no lo cambies por corrida; en opencode y Claude Code no hay equivalente y una unidad grande se parte en tramos (3g).
