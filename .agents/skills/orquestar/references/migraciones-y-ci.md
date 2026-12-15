# Migraciones (automáticas o manuales) y CI en verde

> **Cuota de GitHub (regla del 2026-11-23, manda sobre lo que sigue):** el vigía de CI usa `gh run watch <id> --interval 60 --exit-status` o `gh run list --branch <rama> --json status,conclusion` cada 5 min (REST), nunca `gh pr checks --watch` ni `gh pr view --json statusCheckRollup` en bucle (GraphQL). Detalle: `references/cuota-github.md`.

No asumas cómo se aplican las migraciones: descúbrelo en el repo. Un PR no está "listo" con el CI en rojo; si está rojo, se intenta arreglar.

## 1. Migraciones: descubrir si son automáticas o manuales

Se resuelve en la Fase 1 (punto 8) con evidencia, se declara en una línea en la Fase 2 (para que el usuario corrija) y se pasa a los líderes en `{{reglas_descubiertas}}`.

```bash
grep -rn -iE "alembic upgrade|prisma migrate (deploy|dev)|flyway|liquibase|knex migrate|typeorm migration:run|drizzle-kit (migrate|push)|sqlx migrate|manage.py migrate|db:migrate|supabase db push|dbmate|goose |run_migrations|RUN_MIGRATIONS|auto-migrat" \
  --include=Dockerfile* --include=*.sh --include=*.yml --include=*.yaml \
  --include=*.md --include=Procfile --include=package.json --include=Makefile . \
  | grep -v node_modules | grep -v "^./.agents\|^./.claude"
```

Cuenta como ejecución automática: `CMD`/`ENTRYPOINT` de un Dockerfile (o su script) que migra antes de levantar el servicio; un job de deploy en `.github/workflows/` (o `release:` de Procfile, hook de Helm/k8s, `postdeploy`/`prestart` de package.json); docs del repo que lo digan explícito. Si doc y código no coinciden, gana el código y lo avisas.

- **Automáticas:** evidencia en el camino de ejecución real (arranque o deploy) del entorno donde vive el dato.
- **Manuales:** hay carpeta de migraciones pero ninguna ruta automática las aplica (p. ej. Supabase con SQL pegado a mano en producción). Un perfil puede fijarlo.
- **Semiautomáticas** (dev la aplica el orquestador, producción es manual): solo si el perfil lo declara y trae `profiles/<perfil>.migraciones.json` (BuyBolivia). Protocolo en 1.2. Si ese JSON trae además el bloque `produccion` y existe el token de producción, el orquestador también aplica en producción con selector y confirmación: 1.3.
- **Mixtas:** trata como manual la parte manual y dilo explícito.
- **No concluyente:** «selector» en la Fase 2 con la evidencia. Nunca adivines.

### 1.0 Política recomendada cuando el repo no tiene una escrita

Si el repo ya documenta su política, se usa esa y no se propone otra. Si no hay ninguna escrita, esta es la recomendación que se registra en el `AGENTS.md` o en el documento de reglas del repo (en el PR que toca migraciones, sin reemplazar lo existente y declarándolo en el informe):

1. **Forward-only:** no se hace rollback a versiones anteriores. Si un cambio salió mal, se crea una migración nueva que lo corrige.
2. **Un archivo numerado por cambio** (`001`, `002`, ...). Ese orden es el historial. Los archivos ya aplicados NO se editan.
3. **Auto-migrate al arrancar:** el servicio compara su estado con los archivos disponibles y aplica los que faltan en orden. No se corre nada a mano.
4. **Idempotencia:** aplicarla dos veces por error no rompe nada ni duplica datos.
5. **Una base por servicio** si hay microservicios, con su propio contador.
6. **Migración destructiva:** el PR lleva la etiqueta `breaking-migration` y el CI falla el merge si falta. El líder avisa de la etiqueta.
7. **Fechas en UTC** y dinero en entero o decimal nativo, nunca `float`.
8. **Prohibido tocar la base a mano o con scripts sueltos** fuera del mecanismo de migraciones.

Qué cambia según el modo:
- **Automáticas:** sin acción manual; el bloque "Migraciones" del ticket (en el "Resumen por ticket" del informe final) lleva una o dos líneas informativas (archivo, revisión, operaciones destructivas, guardias del repo como label o aprobación obligatoria). Body del PR con la verdad: "corre solo al arrancar el servicio (`<cómo>`)"; prohibido escribir "aplícala antes de desplegar"; si el repo es forward-only o sin rollback, dilo.
- **Manuales:** el SQL completo se entrega AL INSTANTE, cuando el líder lo deja final; su turno termina con `ESPERANDO_MIGRACION` y la prueba sigue en un líder de continuación cuando esté aplicada (1.1). Después se repite en el bloque "Migraciones" de su ticket (Fase 7), con el orden global de aplicación en las entregas manuales del final. El usuario lo ejecuta y lo pasa a quien administre producción. Body del PR: nota para el reviewer (hay que aplicarla a mano y en qué entorno).
- **Ambos:** revisa qué exige el repo para migraciones destructivas (label, aprobación de una persona, backup) y aplícalo o avísalo.

Siempre, las migraciones se prueban solo contra infraestructura de DESARROLLO: en AUTOMÁTICOS contra la base de dev (método, `alembic current`, respaldo y límites en `references/probar-infra.md`); en MANUALES rige 1.1; los contenedores efímeros (testcontainers y similares) y el modo offline (`alembic upgrade a:b --sql`) sirven para pruebas destructivas o repetibles. Si Docker no responde (comprueba con `docker version`), se declara "NO VERIFICADO contra base real"; nunca se afirma que pasó.

### 1.1 Migración manual: avisar al usuario y probar solo tras aplicarla

El usuario se entera al instante; el líder termina su turno con `ESPERANDO_MIGRACION` y la prueba sigue en un líder de continuación, cuando la migración esté aplicada. Nunca se deja para el informe final ni se decide por el usuario.

**Cuándo aplica** (el modo lo fija la Fase 1, punto 8). Completa en MANUAL; en SEMIAUTOMÁTICO solo como respaldo de 1.2 (el ejecutor no puede aplicar una migración concreta). En AUTOMÁTICO no existe `ESPERANDO_MIGRACION` ni espera: se prueba con contenedor efímero y, si importa la integración real, con la base de dev (`references/probar-infra.md`); el informe lleva las líneas informativas y, si tocó la base de dev, el bloque «Infraestructura tocada». En MIXTO solo se espera si la parte manual es el entorno donde se prueba; si se prueba en el automático no hay espera y la parte manual va como nota en el PR y entrega manual del informe final.

**Líder.** Cuando el SQL esté final (typecheck y tests no dependientes de la base en verde, integración previa hecha y la ronda única del agente de cierre (`security-auditor`, más los que el usuario pidió) ya corrida sobre ese SQL, ver `references/compuerta.md`), con todo lo demás hecho y commiteado, termina su turno con `ESPERANDO_MIGRACION` y este bloque:
- ticket, repo, ruta y número del archivo (revalidado contra `origin/<base>`);
- el SQL COMPLETO, en un bloque de código;
- qué hace (tablas, columnas, políticas), si es destructiva y en qué entornos hay que aplicarla (dev ahora; producción la aplica quien la administre, y va como nota en el PR);
- qué escenarios de la prueba en la app dependen de ella y cuáles no.

No prueba nada que dependa de la migración: el turno TERMINA ahí, sin push (o con `LISTO_PARA_PR` si esa unidad no abre sola) y sin simular datos para rodearla. Lo que no dependa de ella queda hecho y commiteado; el resto sigue en un líder de continuación.

**Orquestador**, apenas llega la etiqueta `ESPERANDO_MIGRACION`:
1. Avisa arriba de todo, en mayúsculas y con `PushNotification` si está disponible: `MIGRACION PENDIENTE: aplicar en dev y pasarle el SQL a <quien administre producción> para producción`, con el SQL completo en bloque de código, el ticket, el archivo y qué queda bloqueado. Sin emojis. Varios tickets a la vez: una sola alerta, en orden numérico de aplicación.
2. «selector»: "¿Ya aplicaste la migración <n> en dev?" con "Sí, ya la apliqué" y "Todavía no". Los demás líderes siguen trabajando. En modo autónomo no hay selector: la unidad queda pendiente de la migración, se registra y el resto sigue; no la aplicas por tu cuenta ni simulas datos.
3. "Sí, ya la apliqué": lanzas un líder de continuación sobre la misma rama con la nota `MIGRACION_APLICADA: <n>` en `respuestas_previas` y el archivo de traspaso. "Todavía no": no lanzas la continuación todavía; el resto de unidades sigue y preguntas de nuevo cuando el usuario avise.
4. No encoles la unidad en el probador hasta tener la migración aplicada. Si el usuario elige probar sin ella, esa parte queda como "pendiente de la migración" (no "bloqueada por entorno") en el informe final.

**En la continuación con `MIGRACION_APLICADA`** el líder confirma por la superficie de la app (un `curl` de lectura al endpoint nuevo, o la pantalla); nunca ejecuta SQL él mismo. Si algo no coincide, `ESCALACION` con lo observado; si coincide, sigue con el cierre, la compuerta, el push y el PR (o termina con `LISTO_PARA_PR`).

**Si el SQL cambia después de aplicado**, nunca se edita la aplicada: se crea una nueva con el siguiente número libre (solo el delta) y se repite el protocolo. Si cambia antes de que el usuario responda o antes de lanzar la continuación, se avisa que la versión anterior queda sin efecto y la continuación entrega la nueva completa.

### 1.2 Modo SEMIAUTOMÁTICO: dev lo aplica el orquestador, producción es manual (BuyBolivia)

El usuario NO quiere aplicar las migraciones de dev a mano. Lo fija el perfil y exige `profiles/<perfil>.migraciones.json` (referencias de los proyectos de dev y producción, ruta del archivo de credencial y tabla de control; sin secretos). `scripts/aplicar-migracion-dev.mjs` es GENÉRICO (nada de un proyecto va en él) y, sin ese JSON, responde `SIN_PERFIL` y rige 1.1. Las migraciones viven donde ya viven (BuyBolivia: `discover-stc-backend/supabase/migrations/NNN_nombre.sql`, dentro del PR del ticket). Las existentes se aplicaron a mano y NO se reaplican: el ejecutor solo aplica el archivo que se le pasa, dentro de la carpeta de migraciones.

**Credencial (la deja el usuario UNA vez):** archivo fuera del repo, permisos 600, que fija el perfil (driver `management-api` o `pg`); se crea con `scripts/configurar-credencial-dev.sh` (ver su cabecera y la sección Migraciones del perfil). El token de `management-api` alcanza todos los proyectos de la cuenta (incluido producción) y solo el script lo limita a dev: al pedirlo díselo al usuario, y que puede revocarlo cuando quiera; la contraseña de la base de dev es compartida y no se cambia. El orquestador NUNCA lee, imprime ni hace grep del archivo. Si el `--check` de la Fase 1 imprime `AVISO` (vence) o `VENCIO`, díselo en la Fase 2 y en el informe final, con el comando para renovar.

**Inicio de corrida (Fase 1, punto 8):** `node scripts/aplicar-migracion-dev.mjs --perfil <perfil> --repo <backend> --check`. Con `CONEXION_OK`, declara en la Fase 2 «migraciones: SEMIAUTOMÁTICO (dev las aplico yo, producción manual); se aplicará SQL en la base de dev compartida». Con cualquier otro resultado, declara que se cae al modo MANUAL de 1.1 y por qué, antes de lanzar.

**Estado de dev sin aplicar nada.** Antes de decir «no pude confirmar que la migración N esté aplicada en dev», compruébalo: `node scripts/aplicar-migracion-dev.mjs --perfil <perfil> --consultar "<SELECT ...>"` (solo lectura, UNA sentencia SELECT, solo el proyecto de dev, hasta 50 filas; rechaza todo lo que escriba o llame a funciones de efecto). Ejemplos: `select to_regclass('public.<tabla>')::text`; `select indexname from pg_indexes where schemaname='public' and indexname='<nombre>'`; `information_schema.columns` filtrando `table_name` y `column_name`; `select indisunique, indisvalid from pg_index where indexrelid='public.<indice>'::regclass`. Este script NUNCA consulta producción: con token de producción se usa `aplicar-migracion-prod.mjs --consultar` (1.3); sin él, lo que dependa queda pendiente de quien administre producción (BuyBolivia: Cristhian y Miro). La tabla de control solo lista lo que aplicó el ejecutor, no las históricas aplicadas a mano.

**Resultados (línea `RESULTADO:` y código de salida):**
- `CONSULTA_OK` (0); `CONSULTA_RECHAZADA` (4): no era un único SELECT de solo lectura.
- `APLICADA`, `YA_APLICADA` (0): paso 5. `DRY_RUN_OK` (0): nada que bloquee; no toca la base.
- `DESTRUCTIVA_SIN_PERMISO` (2): sentencias BLOQUEANTES (borran o cambian datos: DROP de tablas, columnas o esquemas, TRUNCATE, DELETE, UPDATE sin WHERE, ALTER COLUMN TYPE, DROP ... CASCADE, acceso a otra base o a la red). Paso 4.
- `TRANSACCION_PROPIA`, `SQL_NO_TRANSACCIONAL` (2) y `SIN_CREDENCIAL`, `PERMISOS_INSEGUROS`, `CREDENCIAL_INVALIDA`, `SIN_CONEXION`, `SIN_PG`, `SIN_PERFIL` (3 o 4): esa migración (o toda la corrida, si es de entorno) pasa al modo MANUAL de 1.1 con aviso al usuario; si es de entorno, en el acto y con el motivo.
- `ERROR_SQL` (3, se revierte sola; con la API de gestión todo el archivo va en una petición y transacción) y `CONTENIDO_CAMBIO` (3): `MIGRACION_NO_APLICADA` al líder con el motivo (paso 5).
- INFORMATIVO (no bloquea, va en el informe): DROP de reemplazo de POLICY, TRIGGER, FUNCTION, VIEW, INDEX o CONSTRAINT; ALTER COLUMN DROP NOT NULL o DEFAULT; RENAME; GRANT y REVOKE. El detector es una AYUDA; no reemplaza la revisión del SQL. `truncate` dentro de una sentencia que empieza por GRANT o REVOKE se lee como nombre de privilegio y no bloquea; un TRUNCATE real, en su propia sentencia o dentro de un bloque DO, sigue bloqueando.

**Flujo:**
1. **Números:** el orquestador asigna el siguiente número libre real (contra `origin/<base>` y las demás ramas de la corrida) y se lo dice al líder; si dos eligieron el mismo, manda renombrar al segundo. Las de un repo se aplican en orden numérico: si llega la 127 antes que la 126 y dependen entre sí, espera o avisa.
2. El líder deja el SQL final, hace la integración previa y corre la ronda única del agente de cierre (`security-auditor`; más `reviewer` y `tester` solo si el usuario los pidió) sobre el diff completo con ese SQL (no hay revisión de SQL aparte; sin hallazgos de severidad alta o media sin resolver sobre el SQL; si el SQL cambia después no hay ronda nueva: el delta lo cubre el líder con pruebas y lo revisa el orquestador) y termina con `ESPERANDO_MIGRACION` con el SQL completo, su número y los veredictos. Si no puede lanzar agentes, `BLOQUEO_DELEGACION` cubre la ronda.
3. El orquestador comprueba el veredicto y corre `--dry-run` con `--file <ruta>` (no consulta la base). Sin bloqueantes, la aplica sin esperar a nadie (`--perfil <perfil> --repo <backend> --file <ruta>`): una transacción, candado, `lock_timeout` y `statement_timeout`, fila de control antes del SQL (mismo contenido ya aplicado: `YA_APLICADA`; otro contenido: error).
4. **Con bloqueantes:** modo normal, «selector» con el SQL y lo detectado (**Aplicar en dev**, **No aplicar: la ejecuto yo**, **Otra**); solo con el primero se repite con `--allow-destructive`. No hay respaldo automático (el script no hace `pg_dump` y el orquestador no toca la credencial): si la migración pierde datos, el selector lo advierte. Modo autónomo: NO se aplica, sin juicio; queda registrado y el informe dice «NO EJECUTADA: la ejecutas tú».
5. Tras `APLICADA` o `YA_APLICADA` el orquestador lanza un líder de continuación con la nota `MIGRACION_APLICADA: <n>` en `respuestas_previas` y el traspaso; ese líder confirma por la superficie de la app (como en 1.1). Tras cualquier otro resultado lanza la continuación con `MIGRACION_NO_APLICADA` y el motivo, y hay tres desenlaces: (a) el líder de corrección arregla el SQL (aún no aplicado) y termina otra vez con `ESPERANDO_MIGRACION` con el SQL corregido y el veredicto vigente (sin ronda nueva); (b) el usuario la ejecuta y avisa, y el orquestador lanza la continuación con `MIGRACION_APLICADA`; (c) se sigue sin ella: la continuación prueba solo lo independiente, declara lo demás «pendiente de la migración» y cierra. Nunca simula datos.
6. **Si el SQL cambia después de aplicado:** misma regla de 1.1 (otra migración con el siguiente número libre, solo el delta). El informe lista ambas y avisa que la primera ya está en dev. Una aplicada en dev cuyo PR no se mergea se declara en el informe.
7. **Cuerpo del PR:** «la migración N se aplicó en dev; la de producción se entrega aparte». Sin SQL ni pasos de producción.
8. **Informe final (Fase 7):** cada migración con su línea de estado en dev (`EJECUTADA`, `EJECUTADA por el usuario`, `NO EJECUTADA: la ejecutas tú` o `no aplica`) y «Producción: pendiente (para quien administre producción según el perfil del repo)», y un bloque final «Migraciones para producción» con TODAS las de la corrida (también las ya ejecutadas en dev), en orden de aplicación, con archivo, ticket y SQL completo una sola vez, y un mensaje listo para quien administre producción (BuyBolivia: Cristhian, que lo coordina con Miro; Thom ya no). Ningún archivo aparte: solo va en el informe.

**Límites que no se relajan:** el ejecutor lo corre solo el orquestador; `aplicar-migracion-dev.mjs` solo toca dev (PARSEA la cadena, rechaza todo lo que no sea exactamente el proyecto de dev y rechaza producción por código); producción solo con el script aparte de 1.3, nunca con el de dev; ninguna credencial en artefactos, PR, issues, chat ni memoria.

### 1.3 Producción: el orquestador aplica las migraciones, con selector y confirmación (BuyBolivia)

Solo existe si el perfil trae el bloque `produccion` en `profiles/<perfil>.migraciones.json` Y existe el archivo del token de producción. Sin alguno, producción sigue 100 % manual (bloque «Migraciones para producción» de 1.2, punto 8). Alcance: SOLO migraciones SQL; despliegues, variables, contenedores, datos y los PR de `dev` a `main` siguen siendo de quien administra producción (BuyBolivia: Cristhian con Miro). Una migración que un issue o Cristhian reserven a una persona (hoy la 147, datos del Sello Discover: «la ejecuta @lithqube») NO se aplica aquí por defecto; solo con orden expresa del usuario en esa corrida, con selector.

**Script y credencial.** `scripts/aplicar-migracion-prod.mjs` es APARTE del de dev (reutiliza su analizador de SQL). Token personal de Supabase PROPIO de producción (distinto del de dev, para revocarlos por separado) con Project (lectura) y Database (SQL con escritura), todo lo demás en «No access». Vive en `~/.config/orquestar/<perfil>-prod.env` (permisos 600) y se crea con `! ~/.claude/skills/orquestar/scripts/configurar-credencial-prod.sh token 90` (portapapeles de Windows, nada pasa por el chat, vencimiento anotado y avisado 21 días antes). Opcional y más estricto: dos tokens (campos `credFileLectura` y `credVarLectura` en el perfil; `configurar-credencial-prod.sh lectura` y `escritura`, este de 1 día y solo para la ventana autorizada). El script fija el `prodRef` del perfil y rechaza cualquier otro proyecto. El orquestador NUNCA lee, imprime ni hace grep del archivo del token.

**Lecturas delegables a un subagente** (nunca un agente de cierre; ahorra cuota del orquestador): `aplicar-migracion-prod.mjs` SOLO en `--check`, `--estado`, `--consultar` y `--dry-run`, y `aplicar-migracion-dev.mjs --consultar`. Sirve para la comparación de esquema dev contra producción por partes y para reunir los `CONFIRMACION` de los dry-run. No lee ni imprime el archivo del token, no pasa `--confirmo`, `--respaldo-ok`, `--registrar` ni `--allow-destructive` en una llamada de escritura y deja su informe en un archivo del scratchpad. Las ESCRITURAS de producción (aplicar, registrar) son solo del orquestador, con el selector y las condiciones de esta sección.

**Comandos** (todos con `--perfil <perfil>`). Las LECTURAS van SIEMPRE por el endpoint de solo lectura de Supabase (`database/query/read-only`): el servidor impide escribir y no hay retroceso al de escritura.
- `--check`: proyecto (nombre, ref abreviado, región, estado) y tabla de control. `CONEXION_OK`.
- `--estado --repo <backend>`: cada archivo de `supabase/migrations` con número > `lineaBaseHasta`: `REGISTRADA`, `PENDIENTE` o `CONTENIDO_DISTINTO`.
- `--consultar "<SELECT ...>"`: una sentencia SELECT, hasta 50 filas, sin esquemas sensibles (`auth`, `vault`, `pgsodium`, tablas de roles) ni funciones con efecto; para las verificaciones del issue de producción.
- `--repo <backend> --file <ruta> --dry-run [--sin-red] [--allow-destructive] [--fuera-de-orden]`: análisis del SQL + lectura de producción (orden, tabla de control) + comprobación de que el archivo es el de la rama fuente (`ramaFuente`, hoy `origin/dev`; haz `git fetch` antes). Imprime `CONFIRMACION: <código>` (16 caracteres) derivado del contenido exacto del archivo Y de las banderas de riesgo: cambiar el archivo o agregar una bandera lo invalida.
- `--repo <backend> --file <ruta> --confirmo <código> --respaldo-ok [--allow-destructive] [--fuera-de-orden]`: ESCRIBE en una transacción, con la fila de control antes del SQL. No escribe nada sin `--confirmo` válido, sin `--respaldo-ok` (el perfil puede apagar la exigencia con `exigirRespaldo: false`), con `ORQUESTAR_MODO_AUTONOMO` definida o sin poder dejar el registro de auditoría (`~/.cache/orquestar/prod-migraciones.log`, sin secretos).
- `--registrar <ruta> --confirmo <código> --verifica "<SELECT ... as ok>"`: inserta SOLO la fila de control, sin ejecutar el SQL, para migraciones ya aplicadas a mano; la verificación de solo lectura debe devolver `true` en su primera columna.

Resultados propios: `SIN_CONFIRMACION`, `SIN_RESPALDO`, `MODO_AUTONOMO`, `SIN_REGISTRO_AUDITORIA` (2 o 3, no se escribió nada), `FUERA_DE_ORDEN` (2, hay anteriores sin registrar), `ARCHIVO_NO_ES_LA_FUENTE` (2), `EN_LINEA_BASE` (4, número <= `lineaBaseHasta`), `NO_VERIFICADA` (2), `ENDPOINT_LECTURA_NO_DISPONIBLE` (3), `ESTADO_INCIERTO` (3: la petición de escritura se cortó y no se sabe si quedó aplicada; NO se reintenta, se revisa con `--estado` y `--consultar`), `YA_REGISTRADA`, `REGISTRADA`, `ESTADO_OK`. Los demás (`APLICADA`, `YA_APLICADA`, `ERROR_SQL`, `CONTENIDO_CAMBIO`, `DESTRUCTIVA_SIN_PERMISO`, `TRANSACCION_PROPIA`, `SQL_NO_TRANSACCIONAL`, credencial y conexión) son los de 1.2. Una salida sin línea `RESULTADO:` cuenta como fallo.

**Comparación de esquema dev contra producción (después de cada tanda).** Sin ella, «idéntica a dev» no se puede afirmar: se comparan columnas, índices, restricciones, funciones, triggers, políticas y tablas del esquema `public` por huella y cubetas (`--consultar` en ambos) y se listan las diferencias. Lo que no viene de una migración del repo (herramientas solo de dev como `it_dev_*`, cambios a mano en un solo entorno) se reporta con su dirección sugerida, nunca se «corrige» en producción por iniciativa propia. Una columna que existe en dev por una migración del repo y falta en producción prueba que esa migración nunca se aplicó: va a `fueraDeBase` del perfil y se aplica con selector (caso de la 065).

**Línea base** (BuyBolivia): `lineaBaseHasta: 136` (excepción `fueraDeBase: [65]`): hasta la 125 se aplicaron a mano; la 126 a la 136 se verificaron en producción con consultas de solo lectura el 29-oct-2026. La 137 en adelante se registran en la tabla de control al aplicarse (la primera la crea). Si una ya aplicada a mano no figura en la tabla, se verifica con una consulta y se registra con `--registrar`, nunca a ciegas.

**Flujo de una tanda** (cuando el usuario lo pide, o la ofrece el orquestador en la Fase 7 si la corrida dejó migraciones pendientes para producción):
1. **Solo lectura:** `git fetch origin` en el repo de backend, `--check`, `--estado` y las consultas de verificación (las del paso 2 del issue de producción).
2. **Dry-run en orden numérico** de cada pendiente (también las con bloqueantes, para mostrarlas) y se reúnen los `CONFIRMACION`. `--allow-destructive` y `--fuera-de-orden` solo si el usuario las autorizó por esa migración en el selector.
3. **UN «selector»** con: la lista exacta (archivo y código de confirmación), lo BLOQUEANTE e INFORMATIVO de cada una, cómo se revierte (sección «Down» del archivo), el aviso de que producción no tiene respaldo verificado y si hay un respaldo restaurable. Opciones: **Aplicar las N en producción**, **Aplicar solo hasta la K**, **No aplicar: las ejecuta Cristhian** y **Otra**. `--respaldo-ok` solo si el usuario lo declaró en esa respuesta. Modo autónomo: sin selector y NO se escribe, sin juicio; queda «NO EJECUTADA» en el informe.
4. **Aplicar de a una, en orden**, con `--confirmo <código> --respaldo-ok`. Si una da `ERROR_SQL` o `ESTADO_INCIERTO`, se DETIENE la tanda y se informa; no se sigue.
5. **Verificar** con `--consultar` y reportar el resultado real, no el supuesto.
6. **Informe final:** por migración, «Producción: EJECUTADA (la aplicó el orquestador, <fecha UTC>, código de confirmación)» o «NO EJECUTADA: <motivo>». Orden de release: migraciones, backend, frontend; el despliegue y el merge a `main` son de Cristhian.

**Límites honestos.** (a) `--respaldo-ok` es una declaración del usuario, no una verificación (los docs de Cristhian dicen «backups de producción: sin verificar»): si no puede declarar un respaldo, no se aplica. (b) `--confirmo`, `--respaldo-ok`, las banderas y `ORQUESTAR_MODO_AUTONOMO` son barreras de proceso: un agente que controle el entorno podría darlas. La barrera real es la confirmación del usuario en Claude Code antes de cada comando de escritura (regla `ask` de permisos sobre el script, recomendada), el selector y, si se quiere más estricto, el modo de dos tokens. (c) El archivo del token es legible por cualquier proceso del mismo usuario: conviene una regla `deny` de lectura sobre `~/.config/orquestar/**`. (d) Nunca más de lo que el selector autorizó; ninguna credencial ni SQL de producción en PR o issues públicos (el SQL ya vive en el issue de producción por pedido expreso, ver el perfil).

## 2. CI en verde: verificar siempre y arreglar lo que se pueda

Aplica a todo PR de la corrida, después de crearlo y antes de darlo como listo. **El líder nunca espera el CI:** termina con `PR_ABIERTO` («CI pendiente») y el orquestador lo vigila en segundo plano y lo re-verifica con `gh` (2.1); si hay rojo, lanza un líder de corrección de continuación con el log real. El PR lo abre el líder en cuanto su compuerta mecánica sale en verde (regla K de `references/ritmo-y-eficiencia.md`).

### 2.1 Esperar y leer el estado

- **El líder no espera nunca el CI**, ni con un CI corto: tras crear el PR y publicar los comentarios termina con `PR_ABIERTO` diciendo "CI pendiente". El orquestador vigila todos los PR con UN comando en segundo plano (regla C de `references/ritmo-y-eficiencia.md`): `gh pr checks <n> --watch --interval 30` con `notify`, o `gh pr view <n> --json statusCheckRollup,mergeStateStatus` dentro de un sondeo con condición. Tope de espera: ~20 minutos por PR; si sigue pendiente, lo reporta como "pendiente", nunca como verde. Con rojo, diagnostica con 2.2 y lanza un líder de corrección de continuación con el log real para un único commit de arreglo. No se queda bloqueado esperando: sigue con las demás unidades mientras el comando avisa.
- El reporte lleva el estado final por check: nombre, resultado, enlace. "Todo verde" solo vale si no queda ninguno pendiente ni en rojo.

### 2.2 Diagnosticar antes de tocar nada

Trae el log real: `gh run view <run-id> --log-failed`, o `gh api repos/<owner>/<repo>/actions/jobs/<job-id>/logs`. Compara: ¿el mismo job pasó en la rama base (`gh run list --branch <base> --workflow <archivo>`) y en otros PR?; ¿cambiaron las versiones de dependencias entre la corrida verde y la roja (p. ej. una sin pin)?; ¿el job corresponde a un archivo o servicio que el PR modificó?

### 2.3 Clasificar y actuar

- **A. Causado por el PR** (tests, lint, formato, typecheck o build de lo que tocó): un líder de corrección de continuación lo arregla en la misma rama con un commit nuevo (Conventional Commits, sin trailers de IA) y push normal (nunca `--force` ni `--no-verify`); no espera el CI, vuelve a terminar con `PR_ABIERTO` y el orquestador vigila el run nuevo.
- **B. Flake o infraestructura** (red, runner, setup sin relación con el diff, y que pasó antes): relanza UNA vez solo los jobs caídos con `gh run rerun <run-id> --failed` (nunca todo el CI; solo cuando el run terminó; un job: `--job <job-id>`). Si falla igual, pasa a C.
- **C. Preexistente o fuera del alcance del ticket** (falla también en la base o en otros PR, o arreglarlo exige tocar archivos ajenos): NO lo escondas en el PR ni lo parches en silencio. Se investiga la causa raíz hasta donde se pueda y se escala con `ESCALACION` (el líder termina su turno) con el diagnóstico, los PR que bloquea y opciones con recomendación: PR de arreglo aparte (nuevo líder, mismo flujo), issue con el body listo (lo crea el orquestador solo con orden expresa del usuario), o un mensaje redactado para quien mantiene el repo (español neutro, en bloque de código, listo para pegar en WhatsApp o Discord: es un mensaje directo a una persona, no un artefacto de GitHub). Un arreglo mínimo dentro del PR solo con OK explícito del usuario.

### 2.4 Límites

- Máximo 3 ciclos de arreglo por PR y por causa; después, `ESCALACION`.
- Prohibido "poner en verde" debilitando el CI: no saltar, `xfail`, borrar o aflojar tests; no editar workflows para que un check no corra; no marcar un check como no requerido; no mergear.
- Un bot informativo (p. ej. el aviso de `breaking-migration`) no es un check en rojo, pero sus exigencias se le transmiten al usuario.
- Cada push de arreglo se anota (qué falló, qué se cambió) para el informe.

### 2.5 CI agotado: se acabaron los minutos de GitHub Actions

**Preflight (Fase 0):** `scripts/ci-agotado.sh <owner/repo>` (solo lectura con `gh api`, nunca dispara nada; con `--rama <rama>` si interesa). Sale `CI_AGOTADO run=<id>` (código 10), `CI_OK`, `CI_SIN_CORRIDAS` o `CI_DESCONOCIDO <causa>`. Con `CI_AGOTADO`, cada líder recibe en sus reglas `CI_AGOTADO: sí`, se avisa al usuario en una línea y rige esta sección desde el inicio, sin esperar a que un run falle. `CI_DESCONOCIDO` no bloquea: se sigue con el CI normal.

Si el CI no corre porque se agotaron los minutos (los jobs ni arrancan y el aviso del run o de las anotaciones habla de minutos, facturación o límite de gasto; confírmalo con `gh run view <run-id>`, no lo supongas), el CI se deja de usar hasta que vuelva:
- No se relanza ni se espera: no es un flake y esperar solo gasta tiempo. El tope de 2.1 no aplica.
- Control local: typecheck, lint, tests y build, con el alcance de siempre (`references/guardarrailes-y-alcance.md`, «Alcance de las pruebas y del build»; lo que el CI habría corrido y ningún gancho cubre se corre a mano, una vez, antes de abrir el PR; si un gancho corre el build de producción, se confía en él).
- Se anota en el body del PR («CI no disponible: minutos de GitHub Actions agotados; verificación local: <comandos y resultado>») y en el informe final, con fecha y hora. El PR se reporta como «CI no disponible», nunca como verde.
- Cuando el CI vuelva, el orquestador lo dice; un `git push` de commit nuevo inicia el run completo y vale 2.3 (un solo rerun por causa, solo los jobs fallidos).
- Siguen vigentes 2.4 y el resto de las compuertas.

### 2.6 Qué recibe el usuario

En la Fase 6 y 7, por PR: estado de CI (verde, pendiente, rojo o no disponible por 2.5) y, si hay rojo, la causa con evidencia, si es del PR o preexistente, qué intentaste y qué decisión se necesita. No declares "listo para review" con CI rojo sin haberlo dicho arriba de todo.
