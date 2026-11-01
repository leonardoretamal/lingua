# Secretos con Infisical en pruebas de dev (solo si el repo lo usa)

Regla del usuario (24-sep-2026): cuando la skill prueba o arranca en dev,
si el repo usa Infisical se inicia como corresponde con Infisical; si no,
se hace el `dev` normal. Se decide por repo y con evidencia.

## 1. Cómo saber si el repo usa Infisical

El repo usa Infisical si se cumple alguna de estas:

- existe `.infisical.json` o `.infisical.example.json` en su raíz;
- `leonardo-flow.md`, `AGENTS.md`, `README`, `docs/`, el `Makefile` o los
  scripts de `package.json` mencionan `infisical run`.

No lo asumas por el nombre del repo: comprueba cada vez (el perfil del repo trae el comando dev exacto).

## 2. Cuando el repo lo usa

1. **CLI:** `command -v infisical`. Si falta, es un `BLOQUEO` con la
   instalación que documente el repo (no la inventes).
2. **Archivo de enlace:** si falta `.infisical.json` pero existe
   `.infisical.example.json`, cópialo: `cp .infisical.example.json
   .infisical.json`. Es un enlace local al proyecto, no versionado y sin
   secretos. En cada worktree también hay que copiarlo (es parte de lo que
   `.git/info/exclude` marca como local).
3. **Prefijo de secretos:** `infisical run --env=dev --` delante de TODO
   comando que el repo documente para arrancar o probar en dev (servidor de
   desarrollo, tests que necesiten secretos), con el gestor real del repo
   (`bun`, `pnpm`, `npm`, `uv`...), tal como lo diga su documentación:
   `infisical run --env=dev -- <comando dev del repo>`. Siempre `--env=dev`,
   nunca `staging` ni `prod`. Sin `--watch` en corridas automáticas.
4. **Sesión:** comprueba con `infisical run --env=dev -- true` (no imprime
   nada). Si falla por autenticación no caigas en silencio al `dev` sin
   secretos, porque probarías contra otra configuración: pregunta al usuario
   con `AskUserQuestion` (hacer el login, o continuar con el `dev` normal
   del repo). Si va a hacer el login, dile que lo corra él mismo con
   `! infisical login --domain <dominio de la documentación del repo>`; es
   interactivo y tú no puedes hacerlo.
5. **Datos sensibles:** nunca imprimas, registres ni copies valores de
   secretos: ni en el chat, ni en archivos, ni en PRs o issues, ni con
   `infisical export` o `infisical secrets` hacia la salida. Escribir las
   variables nuevas de la corrida en `dev` SÍ está permitido, solo al orquestador
   y con los límites de la sección 5.
6. **Subagentes:** se les pasa el prefijo exacto en `{{prefijo_secretos}}`,
   o la palabra "ninguno" si el repo no lo usa.

## 3. Cuando el repo no lo usa

Usa el comando `dev` normal del repo y sus `.env`/`.env.local` como hasta
ahora. No instales ni configures Infisical por tu cuenta.

## 4. Aviso final: lo que hay que agregar a mano en Infisical

Regla del usuario (29-sep-2026, ajustada el 1-oct-2026): si el repo usa Infisical y
la corrida agregó o cambió variables de entorno, el orquestador primero las agrega a
`dev` por CLI (sección 5), y el informe final (Fase 7) lleva el bloque «Variables en
Infisical (dev)» y el bloque «Agregar a Infisical (manual)»: este último deja solo lo
que el usuario debe hacer a mano (staging y producción siempre, y dev para lo que la
skill no pudo o no debió escribir) y avisa, al principio y en mayúsculas, que es a
mano. `infisical run --env=dev --` solo inyecta lo que ya existe en Infisical; un
`.env.example` actualizado no basta. Una fila por variable: nombre, entornos donde
falta, obligatoria u opcional, qué pasa si falta, de dónde sale el valor y la línea de
CLI exacta; nunca el valor de una credencial existente. La skill solo escribe en
`dev` lo que indica la sección 5 y nunca exporta ni lista secretos hacia el chat. Si
el repo no usa Infisical, no se menciona nada de esto.

`.env.example` y mini guía: `references/env-example.md`, secciones 1 a 5.

## 5. Alta de variables nuevas en dev por CLI (regla del usuario, 1-oct-2026)

Si el repo usa Infisical (sección 1) y la corrida agregó variables de entorno, el
ORQUESTADOR (nunca los líderes) las agrega a Infisical, y SOLO al entorno `dev`.
Nunca a staging ni a producción: eso queda como paso manual en el informe.

1. **Cuándo:** al final, antes del informe, cuando los líderes ya declararon sus
   `VARIABLES_ENTORNO` y el diff confirma los nombres. Solo las variables que la
   corrida agregó o cambió; no toques ninguna otra.
2. **Requisitos:** CLI instalada, `.infisical.json` en la raíz del checkout y sesión
   válida (`infisical run --env=dev -- true`, que se comprueba ya en la Fase 1). Si
   falla, no lo intentes: queda como paso manual y lo declaras.
3. **Antes de escribir,** comprueba si ya existe sin imprimir su valor:
   `infisical run --env=dev -- sh -c 'test -n "$NOMBRE" && echo set || echo falta'`.
   Si ya existe, NO la pises: repórtalo, porque cambiarla es decisión del usuario.
   Mira también si el proyecto usa carpetas (`infisical secrets folders get --env=dev`,
   solo nombres) y usa la misma ruta (`--path`) que las demás variables del servicio.
4. **Qué valor se escribe** (la skill nunca inventa ni imprime credenciales):
   - variable opcional con valor por defecto documentado: ese mismo valor, que no
     cambia ningún comportamiento;
   - valor público y no sensible que el ticket fije (una bandera, un puerto, un nombre);
   - un secreto aleatorio nuevo que lee un solo servicio puede generarse con
     `openssl rand` sin mostrarlo, solo si el líder lo declaró así en
     `VARIABLES_ENTORNO`;
   - credencial o llave de un proveedor, o valor que debe coincidir con el de otro
     servicio: NO se escribe. Queda pendiente de valor, con la línea de CLI exacta para
     el usuario.
5. **Cómo:** `infisical secrets set NOMBRE=<valor> --env=dev >/dev/null` (descarta la
   salida estándar: puede traer una tabla con valores). Revisa solo el código de salida y
   el stderr, que normalmente solo trae el aviso de versión de la CLI. Nunca
   `infisical secrets` ni `infisical export` hacia el chat.
6. **Verifica siempre,** sin imprimir el valor:
   - `infisical run --env=dev -- sh -c 'test -n "$NOMBRE" && echo set || echo falta'`;
   - contenedor del servicio:
     `docker exec <contenedor> sh -c 'test -n "$NOMBRE" && echo set || echo falta'`.
   `set` en Infisical y `falta` en el contenedor significa que el compose no la reenvía
   (hay composes que declaran sus variables una por una, como el de `profiles/bridgelatam.md`) o que el contenedor se
   creó antes. Comprueba con `grep -c NOMBRE <compose>` y repórtalo como paso manual
   (la línea a agregar bajo `environment:` y recrear el contenedor). No recrees ni
   reinicies contenedores compartidos por tu cuenta, ni edites el compose sin que el
   ticket lo pida.
6b. **Avisa al usuario EN EL MOMENTO y arriba del informe (regla del usuario, 5-oct-2026):**
   apenas termines la alta y la verificación, escribe en el chat una línea corta y suelta,
   sin esperar al informe final: «YA AGREGUÉ a Infisical dev con la CLI: NOMBRE1, NOMBRE2
   (valor por defecto, sin tocar staging ni producción). No las agregues tú.» Y repite esa
   misma línea en la PRIMERA parte del informe final (justo después de «PRs de esta
   corrida»), en mayúsculas al principio, para que el usuario sepa qué se hizo y no
   duplique el alta. Si no se pudo escribir alguna, dilo igual en esa línea («NO agregué
   X: falta ...»). Un bloque largo al final del informe no basta: el usuario no lo vio.
7. **Informe (Fase 7):** bloque «Variables en Infisical (dev)» con una fila por variable:
   si lo hizo, el resultado de las dos comprobaciones y el motivo cuando el contenedor
   da `falta`. Aparte, en «Agregar a Infisical (manual)», lo pendiente: staging y
   producción (línea de CLI y ruta de la UI), lo que no se pudo escribir en dev y, si
   aplica, el reenvío del compose.
