# Secretos con Infisical en pruebas de dev (solo si el repo lo usa)

Cuando la skill prueba o arranca en dev: si el repo usa Infisical se inicia con Infisical; si no, el `dev` normal. Se decide por repo y con evidencia.

## 1. Cómo saber si el repo usa Infisical

Lo usa si existe `.infisical.json` o `.infisical.example.json` en su raíz, o si `leonardo-flow.md`, `AGENTS.md`, `README`, `docs/`, el `Makefile` o los scripts de `package.json` mencionan `infisical run`. No lo asumas por el nombre del repo: comprueba cada vez (el perfil trae el comando dev exacto).

## 2. Cuando el repo lo usa

1. **CLI:** `command -v infisical`. Si falta, `BLOQUEO` con la instalación que documente el repo (no la inventes).
2. **Archivo de enlace:** si falta `.infisical.json` pero existe `.infisical.example.json`: `cp .infisical.example.json .infisical.json` (enlace local, no versionado, sin secretos; también en cada worktree, es parte de lo que `.git/info/exclude` marca como local).
3. **Prefijo de secretos:** `infisical run --env=dev --` delante de TODO comando que el repo documente para arrancar o probar en dev (servidor, tests que necesiten secretos), con el gestor real del repo (`bun`, `pnpm`, `npm`, `uv`...): `infisical run --env=dev -- <comando dev del repo>`. Siempre `--env=dev`, nunca `staging` ni `prod`. Sin `--watch` en corridas automáticas.
4. **Sesión:** comprueba con `infisical run --env=dev -- true` (no imprime nada). Si falla por autenticación no caigas en silencio al `dev` sin secretos (probarías contra otra configuración): «selector» (hacer el login, o continuar con el `dev` normal del repo). Para el login, dile que lo corra él con `! infisical login --domain <dominio de la documentación del repo>` (es interactivo).
5. **Datos sensibles:** nunca imprimas, registres ni copies valores de secretos (chat, archivos, PR, issues, ni `infisical export` o `infisical secrets` hacia la salida). Escribir las variables nuevas de la corrida en `dev` SÍ está permitido, solo al orquestador y con la sección 5.
6. **Subagentes:** reciben el prefijo exacto en `{{prefijo_secretos}}`, o "ninguno" si el repo no lo usa.

## 3. Cuando el repo no lo usa

Comando `dev` normal del repo y sus `.env`/`.env.local`. No instales ni configures Infisical por tu cuenta.

## 4. Aviso final: lo que hay que agregar a mano en Infisical

Si el repo usa Infisical y la corrida agregó o cambió variables, el orquestador primero las agrega a `dev` por CLI (sección 5) y el informe (Fase 7) las reporta en el bloque «Variables de entorno: lo que hizo la skill» de `references/variables-automaticas.md`, sección 8; sus casos Infisical son «Variables en Infisical (dev)» y «Agregar a Infisical (manual)». Este último deja solo lo que el usuario debe hacer a mano (staging siempre; producción lo que la cadena no pudo dejar, sección 7 de esa referencia; dev lo que la skill no pudo o no debió escribir) y avisa, al principio y en mayúsculas, que es a mano. `infisical run --env=dev --` solo inyecta lo que ya existe en Infisical; un `.env.example` actualizado no basta. Una fila por variable: nombre, entornos donde falta, obligatoria u opcional, qué pasa si falta, de dónde sale el valor y la línea de CLI exacta; nunca el valor de una credencial existente. Si el repo no usa Infisical, no se menciona nada de esto.

`.env.example` y mini guía: `references/env-example.md`, secciones 1 a 5.

## 5. Alta de variables nuevas en dev por CLI

Primer eslabón de la cadena de `references/variables-automaticas.md` (quién, cuándo, qué variables y qué valor: sus secciones 1 a 4; producción y staging: su sección 7). Solo el ORQUESTADOR, nunca los líderes.

1. **Cuándo:** al final, antes del informe, con las `VARIABLES_ENTORNO` declaradas y confirmadas por el diff. Solo las que la corrida agregó o cambió.
2. **Requisitos:** CLI instalada, `.infisical.json` en la raíz del checkout y sesión válida (`infisical run --env=dev -- true`, ya comprobada en la Fase 1). Si falla, no lo intentes: queda como paso manual y lo declaras.
3. **Antes de escribir,** comprueba si ya existe sin imprimir su valor: `infisical run --env=dev -- sh -c 'test -n "$NOMBRE" && echo set || echo falta'`. Si existe, NO la pises: repórtalo (cambiarla es decisión del usuario). Mira también si el proyecto usa carpetas (`infisical secrets folders get --env=dev`, solo nombres) y usa la misma ruta (`--path`) que las demás variables del servicio.
4. **Valor** (la skill nunca inventa ni imprime credenciales): opcional con default documentado, ese default; valor público no sensible fijado por el ticket (bandera, puerto, nombre); secreto aleatorio nuevo de un solo servicio, con `openssl rand` sin mostrarlo, solo si el líder lo declaró así en `VARIABLES_ENTORNO`. Credencial de un proveedor o valor que debe coincidir con el de otro servicio: NO se escribe; queda pendiente de valor, con la línea de CLI exacta para el usuario.
5. **Cómo:** `infisical secrets set NOMBRE=<valor> --env=dev >/dev/null` (la salida estándar puede traer una tabla con valores). Revisa solo el código de salida y el stderr (normalmente solo el aviso de versión de la CLI).
6. **Verifica siempre,** sin imprimir el valor: la comprobación `set`/`falta` de arriba con `infisical run`, y en el contenedor del servicio `docker exec <contenedor> sh -c 'test -n "$NOMBRE" && echo set || echo falta'`. `set` en Infisical y `falta` en el contenedor significa que el compose no la reenvía (hay composes que declaran sus variables una por una, como el de `profiles/bridgelatam.md`) o que el contenedor se creó antes. Comprueba con `grep -c NOMBRE <compose>` y repórtalo como paso manual (la línea a agregar bajo `environment:` y recrear el contenedor). No recrees ni reinicies contenedores compartidos ni edites el compose sin que el ticket lo pida.
6b. **Aviso al usuario:** apenas termine la alta y la verificación, la línea suelta en el chat y su repetición arriba del informe final, tal como fija `references/variables-automaticas.md`, sección 8.
7. **Informe (Fase 7):** bloque «Variables en Infisical (dev)» con una fila por variable: si lo hizo, el resultado de las dos comprobaciones y el motivo cuando el contenedor da `falta`. Aparte, en «Agregar a Infisical (manual)», lo pendiente: staging y producción (línea de CLI y ruta de la UI), lo que no se pudo escribir en dev y, si aplica, el reenvío del compose.
