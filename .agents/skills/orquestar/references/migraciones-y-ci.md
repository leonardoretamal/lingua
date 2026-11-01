# Migraciones (automáticas o manuales) y CI en verde

Reglas del usuario (25-sep-2026): no asumas cómo se aplican las migraciones,
descúbrelo en el repo; un PR no está "listo" con el CI en rojo, y si está
rojo se intenta arreglar en la medida de lo posible.

## 1. Migraciones: descubrir si son automáticas o manuales

Se resuelve en la Fase 1 (punto 8), con evidencia, y se declara en una
línea en la Fase 2 para que el usuario pueda corregirlo. Se pasa a los
líderes dentro de `{{reglas_descubiertas}}`.

Qué buscar (excluye `node_modules`, `.agents`, `.claude` y los propios
archivos de migración):

```bash
grep -rn -iE "alembic upgrade|prisma migrate (deploy|dev)|flyway|liquibase|knex migrate|typeorm migration:run|drizzle-kit (migrate|push)|sqlx migrate|manage.py migrate|db:migrate|supabase db push|dbmate|goose |run_migrations|RUN_MIGRATIONS|auto-migrat" \
  --include=Dockerfile* --include=*.sh --include=*.yml --include=*.yaml \
  --include=*.md --include=Procfile --include=package.json --include=Makefile . \
  | grep -v node_modules | grep -v "^./.agents\|^./.claude"
```

Lugares que cuentan como evidencia de ejecución automática:
- `CMD` o `ENTRYPOINT` de un Dockerfile (o su script de entrypoint) que corre
  la migración antes de levantar el servicio.
- Un job de deploy en `.github/workflows/` (o `release:` de Procfile, hook de
  Helm/k8s, `postdeploy`/`prestart` de package.json) que la ejecuta.
- Docs del repo que lo digan explícito ("auto-migration on startup", "las
  migraciones corren solas al desplegar"). Si la doc y el código no
  coinciden, gana el código y lo avisas.

Clasificación:
- **Automáticas:** hay evidencia en el camino de ejecución real (arranque del
  servicio o deploy) del entorno donde vive el dato.
- **Manuales:** el repo tiene carpeta de migraciones pero ninguna ruta
  automática las aplica (por ejemplo, Supabase con SQL pegado a mano en
  producción). Un perfil puede fijarlo.
- **Semiautomáticas** (dev la aplica el orquestador, producción es manual): solo si el perfil
  del repo lo declara y trae `profiles/<perfil>.migraciones.json` (BuyBolivia, desde el
  6-oct-2026). Protocolo en 1.2. Si ese JSON trae además el bloque `produccion` y existe el token de
  producción (BuyBolivia, desde el 29-oct-2026), el orquestador también aplica en producción con selector
  y confirmación: protocolo en 1.3.
- **Mixtas** (automáticas en dev, manuales en producción, o al revés): trata
  como manual la parte manual y dilo explícito.
- **No concluyente:** pregunta en la Fase 2 con `AskUserQuestion`, mostrando
  la evidencia que encontraste. Nunca adivines.

Qué cambia según el modo:

| | Automáticas | Manuales |
|---|---|---|
| Entrega al usuario | Ninguna acción manual. En el bloque "Migraciones" del ticket, dentro del "Resumen por ticket" del informe final, van una o dos líneas informativas (archivo, revisión, operaciones destructivas, guardias del repo como un label o una aprobación obligatoria). | El SQL completo se entrega AL INSTANTE, en cuanto el líder lo deja final, y el líder ESPERA la confirmación del usuario antes de probar (protocolo de 1.1). Después el SQL se repite en el bloque "Migraciones" de su ticket (Fase 7), con el orden global de aplicación en las entregas manuales del final. El usuario lo ejecuta y lo pasa a quien administre producción. |
| Body del PR | Dice la verdad: "corre solo al arrancar el servicio (`<cómo>`)". Prohibido escribir "aplícala antes de desplegar". Si el repo es forward-only o sin rollback, dilo. | Nota para el reviewer indicando que hay que aplicarla a mano y en qué entorno. |
| Guardias | Revisa qué exige el repo para migraciones destructivas (label, aprobación de una persona, backup) y aplícalo o avísalo. | Igual. |

Siempre, en ambos modos: las migraciones se prueban solo contra infraestructura de
DESARROLLO. En repos AUTOMÁTICOS se prueba contra la base de dev (método,
`alembic current`, respaldo y límites en `references/probar-infra.md`); en MANUALES
rige 1.1; los contenedores efímeros (testcontainers y similares) y el modo offline
(`alembic upgrade a:b --sql`) sirven para pruebas destructivas o repetibles. Si
Docker no responde (comprueba con `docker version`, no asumas que está roto), se
declara "NO VERIFICADO contra base real"; nunca se afirma que pasó.

### 1.1 Migración manual: avisar al usuario y esperar su OK antes de probar

Regla del usuario (25-sep-2026, refuerza la del 22-sep): si un ticket trae una
migración en un repo de modo MANUAL, el usuario se entera al instante y el
líder espera a que la aplique. Sin eso no se puede probar "como corresponde".
Nunca se deja para el informe final ni se decide por el usuario.

**Cuándo aplica y cuándo NO (el modo lo fija la Fase 1, punto 8, con
evidencia; nunca se asume).** 1.1 aplica completa en modo MANUAL; en
SEMIAUTOMÁTICO solo como respaldo de 1.2 (cuando el ejecutor no puede aplicar una
migración concreta). En AUTOMÁTICO no existe `ESPERANDO_MIGRACION` ni espera del
líder: se prueba con contenedor efímero y, cuando importa la integración real, con la
base de dev (`references/probar-infra.md`), y el informe lleva las líneas informativas
de siempre y, si tocó la base de dev, además el bloque «Infraestructura tocada».
En SEMIAUTOMÁTICO rige 1.2. En MIXTO solo se espera si la parte manual es el entorno
donde se prueba; si se prueba en el automático no hay espera y la parte manual va
como nota en el PR y entrega manual en el informe final. No concluyente: se
pregunta en la Fase 2, antes de lanzar a nadie.

**Qué hace el líder.** En cuanto el SQL esté final (escrito, revisado por él,
typecheck y tests de lo que no depende de la base en verde, integración previa hecha y la ronda única del agente de cierre (`security-auditor`, más los que el usuario pidió) ya corrida sobre ese SQL,
ver `references/compuerta.md`) y ANTES de
`LISTO_PARA_PRUEBA`, termina su turno con la etiqueta `ESPERANDO_MIGRACION`
y este bloque:
- ticket, repo, ruta y número del archivo (revalidado contra `origin/<base>`);
- el SQL COMPLETO, en un bloque de código;
- qué hace (tablas, columnas, políticas), si es destructiva, y en qué
  entornos hay que aplicarla (dev ahora; producción la aplica quien
  administre esa base, y va como nota en el PR);
- qué escenarios de la prueba en la app dependen de ella, y cuáles no.
Después no prueba nada que dependa de la migración y no sigue a la prueba en
la app: espera el mensaje `MIGRACION_APLICADA`. Sin plazo, sin reintentos y
sin simular datos para rodearla. Puede terminar de pulir lo que no dependa.

**Qué hace el orquestador**, en el mismo turno en que lee el checkpoint:
1. Avisa arriba de todo, en mayúsculas y con `PushNotification` si está
   disponible: `MIGRACION PENDIENTE: aplicar en dev y pasarle el SQL a <quien
   administre producción> para producción`, con el SQL completo en bloque de
   código, el ticket, el archivo y qué queda bloqueado hasta que esté aplicada.
   Sin emojis. Si varios tickets traen migraciones a la vez, una sola alerta
   con todas, en el orden numérico de aplicación.
2. Pregunta con `AskUserQuestion`: "¿Ya aplicaste la migración <n> en dev?"
   con "Sí, ya la apliqué" y "Todavía no". Los demás líderes siguen
   trabajando mientras tanto.
3. Con "Sí, ya la apliqué", envía `MIGRACION_APLICADA` al líder por
   `SendMessage`. Con "Todavía no", el líder sigue esperando: no lo apures ni
   lo despiertes, pregunta de nuevo cuando el usuario avise.
4. No concedas `GO_PLAYWRIGHT` a un ticket con migración manual sin
   confirmar. Si el usuario elige explícitamente probar sin ella, esa parte
   queda declarada como "pendiente de la migración" (no "bloqueada por
   entorno") en el informe final.

**Qué hace el líder al recibir `MIGRACION_APLICADA`.** Confirma por la
superficie de la app (por ejemplo un `curl` de lectura al endpoint nuevo, o la
pantalla) que la estructura quedó; nunca ejecuta SQL él mismo. Si algo no
coincide, `ESCALACION` con lo observado. Si sí, sigue: `LISTO_PARA_PRUEBA`.

**Si el SQL cambia después de aplicado**, nunca se edita la migración ya
aplicada: se crea una nueva con el siguiente número libre (solo el delta) y se
repite este protocolo. Si cambia antes de que el usuario responda, se avisa
que la versión anterior queda sin efecto y se reenvía la nueva completa.

### 1.2 Modo SEMIAUTOMÁTICO: dev lo aplica el orquestador, producción es manual (BuyBolivia, regla del usuario, 6-oct-2026)

El usuario NO quiere aplicar las migraciones de dev a mano: las aplica el orquestador. Lo fija el perfil del repo
(`profiles/<perfil>.md`) y exige `profiles/<perfil>.migraciones.json` (referencias del proyecto de dev y de producción, ruta del
archivo de credencial y tabla de control; sin secretos). El script `scripts/aplicar-migracion-dev.mjs` es GENÉRICO: nada de un
proyecto va escrito en él y, sin ese JSON, responde `SIN_PERFIL` y rige 1.1. Las migraciones se guardan donde ya viven (en
BuyBolivia, `discover-stc-backend/supabase/migrations/NNN_nombre.sql`, dentro del PR del ticket). Las existentes se aplicaron a mano y NO se reaplican:
el ejecutor solo aplica el archivo que se le pasa, dentro de la carpeta de migraciones.

**Credencial (la deja el usuario UNA sola vez):** archivo fuera del repo, permisos 600, que fija el perfil (driver `management-api` o `pg`); se crea con
`scripts/configurar-credencial-dev.sh` (ver su cabecera y la sección Migraciones del perfil). El token de `management-api` alcanza todos los proyectos de la cuenta;
solo el script lo limita al proyecto de dev. Al pedirle el token, avisa al usuario que alcanza todos los proyectos de su cuenta (incluido producción), que solo el script lo limita a dev y que puede revocarlo cuando quiera; la contraseña de la base de dev es compartida y no se cambia. El orquestador NUNCA lee, imprime ni hace grep del archivo. Si el `--check` de la Fase 1 imprime `AVISO` (vence) o
`VENCIO`, díselo al usuario en la Fase 2 y en el informe final, con el comando para renovar.

**Al empezar la corrida (Fase 1, punto 8):** corre `node scripts/aplicar-migracion-dev.mjs --perfil <perfil> --repo <backend> --check`. Con
`CONEXION_OK`, declara en la Fase 2 «migraciones: SEMIAUTOMÁTICO (dev las aplico yo, producción manual); se aplicará SQL en la base de dev
compartida». Con cualquier otro resultado declara que se cae al modo MANUAL de 1.1 y por qué, para que el usuario lo corrija antes de lanzar.

**Comprobar el estado de dev sin aplicar nada (regla del usuario, 8-oct-2026).** Antes de decir «no pude confirmar que la
migración N esté aplicada en dev», compruébalo tú: `node scripts/aplicar-migracion-dev.mjs --perfil <perfil> --consultar "<SELECT ...>"`
(solo lectura, UNA sentencia SELECT, solo el proyecto de dev, hasta 50 filas; rechaza cualquier cosa que escriba o llame a
funciones de efecto). Ejemplos: una tabla (`select to_regclass('public.<tabla>')::text`), un índice (`select indexname from pg_indexes where schemaname='public' and indexname='<nombre>'`), una columna (`information_schema.columns` filtrando `table_name` y `column_name`) o una propiedad de índice (`select indisunique, indisvalid from pg_index where indexrelid='public.<indice>'::regclass`). Este script NUNCA consulta producción; si el perfil tiene el token de producción, se consulta (solo lectura) con `aplicar-migracion-prod.mjs --consultar` (1.3), y si no lo tiene lo que dependa de ella
queda pendiente de quien administre producción (BuyBolivia: Cristhian y Miro desde el 19-oct-2026; antes Thom). La tabla de control solo lista lo que aplicó el ejecutor, no las migraciones históricas aplicadas a mano.

**Resultados del script y acción (la línea `RESULTADO:` y el código de salida):**
- `CONSULTA_OK` (0): la consulta de solo lectura se ejecutó; `CONSULTA_RECHAZADA` (4): no era un único SELECT de solo lectura.
- `APLICADA`, `YA_APLICADA` (0): sigue al paso 5.
- `DRY_RUN_OK` (0): el análisis no encontró nada que bloquee; no toca la base.
- `DESTRUCTIVA_SIN_PERMISO` (2): hay sentencias BLOQUEANTES (borran o cambian datos: DROP de tablas, columnas o esquemas, TRUNCATE, DELETE, UPDATE sin
  WHERE, ALTER COLUMN TYPE, DROP ... CASCADE, acceso a otra base o a la red). Ver paso 4.
- `TRANSACCION_PROPIA`, `SQL_NO_TRANSACCIONAL` (2) y `SIN_CREDENCIAL`, `PERMISOS_INSEGUROS`, `CREDENCIAL_INVALIDA`, `SIN_CONEXION`, `SIN_PG`, `SIN_PERFIL` (3 o 4):
  esa migración (o toda la corrida, si es de entorno) pasa al modo MANUAL de 1.1 con aviso al usuario; si es de entorno se avisa en el acto con el motivo.
- `ERROR_SQL` (3, se revierte sola; con la API de gestión todo el archivo va en una sola petición, una sola transacción) y `CONTENIDO_CAMBIO` (3): `MIGRACION_NO_APLICADA` al líder con el motivo (paso 5).
- Lo INFORMATIVO (DROP de reemplazo de POLICY, TRIGGER, FUNCTION, VIEW, INDEX o CONSTRAINT; ALTER COLUMN DROP NOT NULL o DEFAULT; RENAME; GRANT y REVOKE) se imprime
  pero no bloquea: va en el informe como detalle de la migración. El detector es una AYUDA; no reemplaza la revisión del SQL.

**Flujo:**
1. **Números:** el orquestador asigna el número de cada migración (el siguiente libre real, contra `origin/<base>` y contra las demás ramas de la
   corrida) y se lo dice al líder al lanzarlo o en un mensaje; si dos líderes eligieron el mismo, manda renombrar al segundo. Las de un mismo
   repo se aplican en orden numérico: si llega la 127 antes que la 126 y dependen entre sí, espera o avisa.
2. El líder deja el SQL final, hace la integración previa y corre la ronda única del agente de cierre (`security-auditor`; más `reviewer` y `tester` solo si el
   usuario los pidió, regla del 27-oct-2026) sobre el diff completo con ese SQL (regla del
   23-oct-2026: ya no hay una revisión de SQL aparte; sin hallazgos de severidad alta o media sin resolver sobre el SQL; si el SQL cambia después
   de la ronda no hay ronda nueva: el delta lo cubre el líder con pruebas y lo revisa el orquestador) y termina con `ESPERANDO_MIGRACION` con el SQL
   completo, su número y el veredicto de `security-auditor` (y los de `reviewer` y `tester` si los pidió el usuario). Si no puede lanzar agentes, `BLOQUEO_DELEGACION` cubre la ronda.
3. El orquestador comprueba el veredicto y corre `--dry-run` con `--file <ruta>` (no consulta la base). Sin bloqueantes, la aplica sin esperar a nadie
   (`--perfil <perfil> --repo <backend> --file <ruta>`): una transacción, candado, `lock_timeout` y `statement_timeout`, fila de control antes del SQL
   (un archivo ya aplicado con el mismo contenido es `YA_APLICADA`; con otro contenido es error: nunca se edita una aplicada).
4. **Con bloqueantes:** modo normal, `AskUserQuestion` mostrando el SQL y lo detectado (**Aplicar en dev**, **No aplicar: la ejecuto yo**, **Otra**);
   solo con el primero se repite con `--allow-destructive`; no hay respaldo automático (el script no hace `pg_dump` y el orquestador no toca la
   credencial): si la migración pierde datos, el selector lo advierte. En modo autónomo NO se aplica, sin juicio: queda registrado y la línea de estado
   del informe dice «NO EJECUTADA: la ejecutas tú».
5. Tras `APLICADA` o `YA_APLICADA`, el orquestador envía `MIGRACION_APLICADA` y el LÍDER confirma por la superficie de la app (un `curl` de lectura al
   endpoint nuevo o la pantalla; si no coincide, `ESCALACION`, como en 1.1). Tras cualquier otro resultado envía `MIGRACION_NO_APLICADA` con el motivo y
   tres desenlaces: (a) el líder corrige el SQL (aún no está aplicado) y vuelve a emitir `ESPERANDO_MIGRACION` con el SQL corregido y el veredicto vigente (sin ronda nueva); (b) el usuario la
   ejecuta y avisa, y entonces el orquestador envía `MIGRACION_APLICADA`; (c) se sigue sin ella: el líder prueba solo lo independiente y declara lo demás
   «pendiente de la migración». Nunca simula datos.
6. **Si el SQL cambia después de aplicado** (ronda de cierre, reviewer humano): nunca se edita la aplicada; se crea otra migración con el siguiente número libre (solo el
   delta) y se repite el flujo. El informe lista ambas y avisa que la primera ya está en dev. Una migración aplicada en dev cuyo PR no se mergea se declara en el informe.
7. **Cuerpo del PR:** una línea neutra: «la migración N se aplicó en dev; la de producción se entrega aparte». Sin SQL ni pasos de producción.
8. **Informe final (Fase 7):** cada migración lleva su línea de estado en dev (`EJECUTADA`, `EJECUTADA por el usuario`, `NO EJECUTADA: la ejecutas tú` o `no aplica`) y
   «Producción: pendiente (para quien administre producción según el perfil del repo)», y un bloque final «Migraciones para producción» con TODAS las migraciones de la corrida (también las ya ejecutadas en dev), en
   orden de aplicación, con su archivo, ticket y SQL completo una sola vez, y un mensaje listo para quien administre producción (BuyBolivia: Cristhian, que lo coordina con Miro; Thom ya no administra producción). No se guarda
   ningún archivo aparte: solo va en el informe.

**Límites que no se relajan:** el ejecutor lo corre solo el orquestador; `aplicar-migracion-dev.mjs` solo toca dev (PARSEA la cadena y rechaza todo lo que no sea exactamente el proyecto de dev, y
sigue rechazando producción por código); producción solo con el script aparte de 1.3, nunca con el de dev, ni por error; ninguna credencial en artefactos, PR, issues, chat ni memoria.

### 1.3 Producción: el orquestador aplica las migraciones, con selector y confirmación (BuyBolivia, regla del usuario, 29-oct-2026)

Solo existe si el perfil trae el bloque `produccion` en `profiles/<perfil>.migraciones.json` Y existe el archivo del token de producción. Sin alguno de los dos, producción sigue 100 % manual
(el bloque «Migraciones para producción» del informe de 1.2, punto 8). Alcance: SOLO migraciones SQL; despliegues, variables, contenedores, datos y los PR de `dev` a `main` siguen siendo de quien
administra producción (BuyBolivia: Cristhian con Miro). Una migración que un issue o Cristhian reserven a una persona (hoy la 147, datos del Sello Discover: «la ejecuta @lithqube») NO se aplica aquí por defecto; solo con orden expresa del usuario en esa corrida (se hizo el 29-oct-2026, con selector).

**Script y credencial.** `scripts/aplicar-migracion-prod.mjs` es APARTE del de dev (reutiliza su analizador de SQL; el de dev no se toca y sigue rechazando producción). Un token personal de Supabase PROPIO de
producción (distinto del de dev, para revocarlos por separado) con los permisos que el script necesita: Project (lectura) y Database (SQL con escritura), y todo lo demás en «No access». Vive en
`~/.config/orquestar/<perfil>-prod.env` (permisos 600) y se crea con `! ~/.claude/skills/orquestar/scripts/configurar-credencial-prod.sh token 90` (portapapeles de Windows, nada pasa por el chat, vencimiento
anotado y avisado 21 días antes). Opcional y más estricto: dos tokens (campos `credFileLectura` y `credVarLectura` en el perfil; `configurar-credencial-prod.sh lectura` y `escritura`, este último de 1 día y solo para la ventana
autorizada). El token alcanza los proyectos que sus permisos y el rol de la cuenta permitan; el script fija el `prodRef` del perfil y rechaza cualquier otro proyecto (si la API devuelve otro, no hace nada).
El orquestador NUNCA lee, imprime ni hace grep del archivo del token.

**Comandos** (todos con `--perfil <perfil>`). Las LECTURAS van SIEMPRE por el endpoint de solo lectura de Supabase (`database/query/read-only`): el servidor impide escribir en ellas y no hay retroceso al endpoint de escritura.
- `--check`: proyecto (nombre, ref abreviado, región, estado) y tabla de control. `CONEXION_OK`.
- `--estado --repo <backend>`: cada archivo de `supabase/migrations` con número > `lineaBaseHasta`: `REGISTRADA`, `PENDIENTE` o `CONTENIDO_DISTINTO`.
- `--consultar "<SELECT ...>"`: una sentencia SELECT, hasta 50 filas, sin esquemas sensibles (`auth`, `vault`, `pgsodium`, tablas de roles) ni funciones con efecto; sirve para las verificaciones del issue de producción.
- `--repo <backend> --file <ruta> --dry-run [--sin-red] [--allow-destructive] [--fuera-de-orden]`: análisis del SQL + lectura de producción (orden, estado en la tabla de control) + comprobación de que el archivo es el de la rama fuente
  del perfil (`ramaFuente`, hoy `origin/dev`; hay que hacer `git fetch` antes). Imprime `CONFIRMACION: <código>`, un código de 16 caracteres derivado del contenido exacto del archivo Y de las banderas de riesgo: cambiar el archivo o agregar una bandera lo invalida.
- `--repo <backend> --file <ruta> --confirmo <código> --respaldo-ok [--allow-destructive] [--fuera-de-orden]`: ESCRIBE en una transacción, con la fila de control antes del SQL. Sin `--confirmo` válido, sin `--respaldo-ok` (el perfil puede apagar la exigencia con
  `exigirRespaldo: false`), con `ORQUESTAR_MODO_AUTONOMO` definida o sin poder dejar el registro de auditoría (`~/.cache/orquestar/prod-migraciones.log`, sin secretos) no escribe nada.
- `--registrar <ruta> --confirmo <código> --verifica "<SELECT ... as ok>"`: inserta SOLO la fila de control, sin ejecutar el SQL, para migraciones ya aplicadas a mano; la verificación de solo lectura debe devolver `true` en su primera columna.
Resultados propios: `SIN_CONFIRMACION`, `SIN_RESPALDO`, `MODO_AUTONOMO`, `SIN_REGISTRO_AUDITORIA` (2 o 3, no se escribió nada), `FUERA_DE_ORDEN` (2, hay migraciones anteriores sin registrar), `ARCHIVO_NO_ES_LA_FUENTE` (2), `EN_LINEA_BASE` (4, número <= `lineaBaseHasta`),
`NO_VERIFICADA` (2), `ENDPOINT_LECTURA_NO_DISPONIBLE` (3), `ESTADO_INCIERTO` (3: la petición de escritura se cortó y no se sabe si quedó aplicada; NO se reintenta, se revisa con `--estado` y `--consultar`), `YA_REGISTRADA`, `REGISTRADA`, `ESTADO_OK`.
Los demás (`APLICADA`, `YA_APLICADA`, `ERROR_SQL`, `CONTENIDO_CAMBIO`, `DESTRUCTIVA_SIN_PERMISO`, `TRANSACCION_PROPIA`, `SQL_NO_TRANSACCIONAL`, credencial y conexión) son los de 1.2. Una salida sin línea `RESULTADO:` cuenta como fallo.

**Comparación de esquema dev contra producción (después de cada tanda).** Sin ella, «identica a dev» no se puede afirmar: se comparan columnas, índices, restricciones, funciones, triggers, políticas y tablas del esquema `public` por huella y por cubetas (`--consultar` en dev y en producción, solo lectura) y se listan las diferencias. Lo que no viene de una migración del repo (herramientas solo de dev como `it_dev_*`, cambios hechos a mano en un solo entorno) se reporta con su dirección sugerida, nunca se «corrige» en producción por iniciativa propia. Una columna que existe en dev por una migración del repo y falta en producción prueba que esa migración nunca se aplicó: va a `fueraDeBase` del perfil y se aplica con selector (caso de la 065, 29-oct-2026).

**Línea base.** `lineaBaseHasta: 136` en BuyBolivia (excepción `fueraDeBase: [65]`): hasta la 125 se aplicaron a mano por historia, y la 126 a la 136 se verificaron en producción con consultas de solo lectura el 29-oct-2026 (la 136 incluida). La 137 en adelante se registran en la tabla de
control de producción al aplicarse (la tabla se crea con la primera). Si algún día una migración ya aplicada a mano no figura en la tabla, se verifica con una consulta y se registra con `--registrar`, nunca a ciegas.

**Flujo de una tanda (el orquestador la hace cuando el usuario lo pide, o la ofrece en la Fase 7 si la corrida dejó migraciones pendientes para producción):**
1. **Solo lectura:** `git fetch origin` en el repo de backend, `--check`, `--estado` y las consultas de verificación que haga falta (las del paso 2 del issue de producción para saber qué hay realmente).
2. **Dry-run en orden numérico** de cada pendiente (también las que traen bloqueantes, para mostrarlas) y se reúnen los `CONFIRMACION`. Las banderas `--allow-destructive` y `--fuera-de-orden` solo se usan si el usuario las autorizó por esa migración en el selector.
3. **UN `AskUserQuestion`** con: la lista exacta (archivo y código de confirmación), lo BLOQUEANTE e INFORMATIVO de cada una, cómo se revierte (sección «Down» del archivo), el aviso de que producción no tiene respaldo verificado y la pregunta de si hay un respaldo
   restaurable. Opciones: **Aplicar las N en producción**, **Aplicar solo hasta la K**, **No aplicar: las ejecuta Cristhian** y **Otra**. `--respaldo-ok` solo se pasa si el usuario lo declaró en esa respuesta. En modo autónomo no hay selector y NO se escribe, sin juicio: queda en el
   informe como «NO EJECUTADA».
4. **Aplicar de a una, en orden**, con `--confirmo <código> --respaldo-ok`. Si una da `ERROR_SQL` (se revierte sola, verificado en dev) o `ESTADO_INCIERTO`, se DETIENE la tanda y se informa; no se sigue con las siguientes.
5. **Verificar** con `--consultar` (las verificaciones del paso 2 del issue de producción) y reportar el resultado real, no el supuesto.
6. **Informe final:** por migración, «Producción: EJECUTADA (la aplicó el orquestador, <fecha UTC>, código de confirmación)» o «NO EJECUTADA: <motivo>». El orden de release no cambia: migraciones, luego backend, luego frontend; el despliegue y el merge a `main` son de Cristhian.

**Límites honestos.** (a) `--respaldo-ok` es una declaración del usuario, no una verificación (los docs de Cristhian dicen «backups de producción: sin verificar»): si el usuario no puede declarar un respaldo, no se aplica. (b) `--confirmo`, `--respaldo-ok`, las banderas y
`ORQUESTAR_MODO_AUTONOMO` son barreras de proceso: un agente que controle el entorno podría darlas. La barrera real es la confirmación del usuario en Claude Code antes de cada comando de escritura (regla `ask` de permisos sobre el script, recomendada), el selector de arriba
y, si se quiere más estricto, el modo de dos tokens con el de escritura de 1 día. (c) El archivo del token es legible por cualquier proceso del mismo usuario: conviene una regla `deny` de lectura sobre `~/.config/orquestar/**` en los permisos de Claude Code. (d) Nunca más de lo que el selector
autorizó; ninguna credencial ni SQL de producción en PR o issues públicos (el SQL ya vive en el issue de producción por pedido expreso, ver el perfil). Auditoría de seguridad del 29-oct-2026: encontró y se corrigieron el analizador de SQL (tags Unicode, `\r`, `;` tras comentario),
la lista negra de `--consultar` (ahora además solo lectura en el servidor), la confirmación (ahora atada a las banderas), el corte de red (`ESTADO_INCIERTO`) y la fuente del archivo; la atomicidad de la API de gestión se comprobó en dev (una migración que falla a medias no deja tabla ni fila de control).

## 2. CI en verde: verificar siempre y arreglar lo que se pueda

Aplica a todo PR de la corrida, después de crearlo y antes de dárselo al
usuario como listo. Lo hace primero el líder de ese ticket (tiene el
contexto) si el CI es rápido; si el CI tarda más de ~3 min, lo vigila el orquestador y reanuda
al líder solo si hay rojo (ver 2.1). En ambos casos el orquestador lo re-verifica con `gh` por su
cuenta. (Con `GO_PR_AUTO`, regla K de `SKILL.md`, el PR puede abrirse sin esperar `GO_PR`; el
CI se trata igual.)

### 2.1 Esperar y leer el estado

- Primero decide quién espera. Si el CI del repo tarda más de ~3 min (el perfil fija
  `ci_minutos`; si no lo fija, mide la mediana de los últimos 5 runs de PR con `gh run list`),
  el líder NO espera los checks: tras crear el PR y publicar los comentarios, termina con `PR_ABIERTO` diciendo "CI pendiente". El orquestador los
  vigila con UN comando en segundo plano para todos los PR (regla C de `SKILL.md`), diagnostica
  con 2.2 si hay rojo y reanuda al líder con `SendMessage` para un único commit de arreglo. Si
  el CI tarda menos de ~3 min, lo espera el líder: `gh pr checks <n> --watch --interval 30` en
  background (o consulta `gh pr view <n> --json statusCheckRollup,mergeStateStatus`). En ambos
  casos, tope de espera: ~20 minutos por PR. Si sigue pendiente, repórtalo como "pendiente",
  nunca como verde.
- El estado final por check va en el reporte: nombre, resultado, enlace.
  Un "todo verde" solo vale si no queda ninguno pendiente ni en rojo.

### 2.2 Diagnosticar antes de tocar nada

Trae el log real: `gh run view <run-id> --log-failed`, o
`gh api repos/<owner>/<repo>/actions/jobs/<job-id>/logs`. Después compara:
- ¿El mismo job pasó en las últimas corridas de la rama base
  (`gh run list --branch <base> --workflow <archivo>`) y en otros PR?
- ¿Cambiaron las versiones de dependencias instaladas entre una corrida
  verde y la roja? (p. ej. una dependencia sin pin que cambió de versión.)
- ¿El job corresponde a un archivo o servicio que el PR modificó?

### 2.3 Clasificar y actuar

- **A. Causado por el PR** (tests, lint, formato, typecheck o build de lo
  que tocó): el líder lo arregla en la misma rama con un commit nuevo
  (Conventional Commits, sin trailers de IA), push normal (nunca `--force`
  ni `--no-verify`) y vuelve a esperar los checks.
- **B. Flake o infraestructura** (error de red, runner, setup sin relación
  con el diff, y que pasó antes): relanza UNA vez solo los jobs caídos con
  `gh run rerun <run-id> --failed` (solo los jobs fallidos, nunca todo el CI; solo cuando el run terminó; para un job, `--job <job-id>`; el log real, ver 2.2). Si vuelve a fallar igual, pasa a C.
- **C. Preexistente o fuera del alcance del ticket** (falla también en la
  base o en otros PR, o arreglarlo exige tocar archivos ajenos al ticket):
  NO lo escondas dentro del PR ni lo parches en silencio. Investiga la causa
  raíz hasta donde se pueda y `ESCALACION` con el diagnóstico, la lista de
  PRs que bloquea y opciones con tu recomendación: PR de arreglo aparte
  (nuevo líder, mismo flujo), issue con el body listo, o un mensaje ya
  redactado para quien mantiene el repo (en español neutro y en bloque de
  código, listo para pegar en WhatsApp o Discord: es un mensaje directo a una
  persona, no un artefacto de GitHub). Un arreglo mínimo dentro del PR
  solo con OK explícito del usuario.

### 2.4 Límites

- Máximo 3 ciclos de arreglo por PR y por causa; después, `ESCALACION`.
- Prohibido "poner en verde" debilitando el CI: no saltar, `xfail`, borrar o
  aflojar tests; no editar workflows para que un check no corra; no marcar
  un check como no requerido; no mergear.
- Un bot informativo (por ejemplo el aviso de `breaking-migration`) no es un
  check en rojo, pero sus exigencias se le transmiten al usuario.
- Cada push de arreglo se anota (qué falló, qué se cambió) para el informe.

### 2.5 Qué recibe el usuario

En la Fase 6 y 7, por PR: estado de CI (verde, pendiente o rojo), y si hay
rojo, la causa con evidencia, si es del PR o preexistente, qué intentaste y
qué decisión se necesita. No declares "listo para review" con CI rojo sin
haberlo dicho arriba de todo.
