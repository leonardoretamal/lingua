# Perfil: BridgeLATAM

Se aplica cuando el `origin` del repo es `bridge-latam-workspace` o el `pwd` cuelga de
`~/dev/bridge-latam-workspace`. Completa lo que descubras en el repo; si el repo dice algo
más reciente, gana el repo y lo avisas. Este perfil reúne lo que hasta el 7-oct-2026 estaba
escrito suelto en `SKILL.md`, en la plantilla del líder y en `references/`; no agrega
reglas nuevas. Lo que no está aquí se descubre en el repo (`AGENTS.md`, `CLAUDE.md`,
`CONTRIBUTING.md`, `leonardo-flow.md`).

## Rama base y PR

- Rama base: `main`. Abrir un PR hacia `main` es lo normal en este repo (no es un push
  directo); el merge sigue siendo humano.
- Commits y PR en inglés (`CONTRIBUTING.md`), sin `Co-authored-by` ni trailers de
  atribución. Los mensajes directos a personas del equipo van en español neutro.

## Personas y canal

- Usuario de la corrida: Leonardo Retamal (`@leonardoretamal`). Es el nombre de
  "Resuelto por" en la bitácora (`references/bitacora.md`).
- Quien administra producción: Cristhian (`lithqube`). Las variables de entorno y los
  mensajes de producción se le entregan por **WhatsApp, no Discord** (regla del usuario,
  5-oct-2026), en texto plano y en un bloque de código, en español neutro.
- Cristhian también pide grupos de issues en un solo PR y suele dejar la secuencia de
  trabajo en un comentario de los issues (`references/grupos-un-pr.md`): manda lo que
  dicen los issues y se avisa en la Fase 2.
- La regla `deny` de `.claude/settings.json` (`Read(./.env)`) es del equipo (Cristhian):
  no se rodea. El estrechamiento mínimo que libera los `*.example` está en
  `references/env-example.md`, sección 3 (en este repo, hasta el PR #730 del 1-oct-2026,
  `Read(./.env.*)` bloqueaba también los `*.example`).

## Herramientas y entorno

- Gestor de paquetes: bun (`bun install --frozen-lockfile --ignore-scripts` en cada
  worktree; arranque con `infisical run --env=dev -- bun run dev`). Los chequeos de
  formato de archivos sueltos se hacen con `bunx prettier --check <archivo>` (por ejemplo
  `bitacora.md`, que anexa el orquestador; el hook de prettier ignora los archivos sin trackear).
- Build de producción en un worktree: `bun run build` falla al final con `ELOOP ... .output/server/node_modules/.nitro`
  (ciclo de enlaces vue <-> @vue/server-renderer) si la variable `CI` no está definida, y pasa con `CI=true`
  (mismo código, exit 0, ~4 min). Comando probado el 8-oct-2026: `CI=true NX_DAEMON=false
  NUXT_SESSION_PASSWORD=ci-build-dummy-password-32chars-ok NUXT_NATS_SERVERS=nats://localhost:0
  ~/.claude/skills/orquestar/scripts/pesado.sh -t 600 -- bun run build`; luego `rm -rf apps/web/.output`
  (un build fallido también deja esa carpeta). Pásalo a los líderes desde el inicio, no tras el primer fallo.
- `bun run dev` (`scripts/dev.sh`) reconstruye TODOS los servicios backend desde el checkout donde corre,
  sirve el Nuxt en el 4200 y su `trap` ejecuta `docker compose down` al terminar: solo una unidad lo usa
  (la que trae migración), nadie mata su árbol, y se pide temprano y va primera en la fila de infra (ver «La infra
  y el navegador son recursos únicos» en SKILL.md). Con 3 líderes en paralelo tarda ~10 min o más y la máquina
  llega a carga 8; el PC no aguanta otra carga pesada encima, así que los demás esperan su turno.
- Hooks de Python: `source ~/.venvs/bridge-services/bin/activate`,
  `export PATH="$HOME/.local/bin:$PATH"` y `NX_DAEMON=false` en el mismo comando del
  commit o push.
- Build de producción: el de la app `apps/web` (solo si ningún gancho lo corre; regla
  «Alcance de las pruebas y del build» de `SKILL.md`).
- Navegador de prueba: según su `leonardo-flow.md`, el repo sigue apuntando a
  `chrome-devtools`; confírmalo con `ToolSearch`, no lo asumas (`references/navegador.md`).
- Secretos: usa Infisical (`.infisical.json` en la raíz, instancia propia). En dev el
  compose lee `infrastructure/docker/dev/.env` (se copia de su `.env.example`) y el Nuxt
  de la raíz usa `.env`; el compose declara sus variables una por una, así que una
  variable nueva puede estar en Infisical y faltar en el contenedor hasta que el compose
  la reenvíe (`references/infisical.md`, punto 6). Staging y producción: cada región tiene
  su Infisical autoalojado; el agente renderiza `secrets.env` y los consumidores toman el
  valor al reiniciar. Solo el conjunto mínimo de arranque de Infisical viaja en el entorno
  de despliegue (`/etc/bridge-latam/.env`, desde el secreto del entorno de GitHub); las
  claves raíz de confianza no van a Infisical. Un servicio solo ve una variable si el
  compose la reenvía o si lee un `env_file`. Detalle en `infrastructure/infisical/README.md`
  del repo (verificado el 1-oct-2026).

## Infraestructura de dev

- Disco (regla F de SKILL.md): este stack acumula caché de build rápido (24 GB tras un día de reconstrucciones, por
  `torch` de companion y las instalaciones de bun/pip); desde el 27-oct-2026 Docker es el motor nativo de WSL (sin
  Docker Desktop), así que el espacio liberado queda dentro del disco virtual de la distro (`ext4.vhdx`) y puede no
  encogerse solo tras limpiar. Los volúmenes `bridge-latam-dev_*` (Postgres, NATS, ZITADEL, hf-cache) no se
  tocan nunca en la limpieza.
- Docker: motor nativo de WSL con arranque bajo demanda (`references/hooks-y-entorno.md`, «Docker: motor nativo de
  WSL»); nadie lo enciende, el primer `docker` lo despierta.
- Arranque del stack completo: SIEMPRE `infisical run --env=dev -- bun run dev` (medido el 27-oct-2026: con la sesión de
  Infisical de b0nfire inyecta 56 secretos y los 6 servicios más Postgres, NATS y OPA quedan `healthy` a la primera; un
  `bun run dev` pelado falla porque `assessment_service` exige `INTERNAL_HMAC_SECRET`). No se levanta el Infisical local
  (`secrets:dev:up`): la sesión del CLI ya apunta a la instancia con los secretos. Con la caché de build fría el primer
  arranque tarda unos 4 min (build) más la compilación de Nuxt. `dev.sh` apaga con `docker compose down` y no borra volúmenes.
- El stack de dev es local, de b0nfire, así que se prueba de verdad con el método de `references/probar-infra.md`.
- Para recrear UN solo servicio, usa el mismo entorno que el repo: las semillas de NATS de
  `dev.env` y `infisical run --env=dev --` (`leonardo-flow.md`, sección «Recrear UN solo
  servicio»). El backend se prueba contra NATS, Postgres, OPA e Infisical dev.

## Caché de descubrimiento (reglas de tiempo D y C; verificada el 2026-10-08)

Cómo se usa: antes de la Fase 1 corre `~/.claude/skills/orquestar/scripts/huella-descubrimiento.sh <checkout>`. Si la
huella coincide con la de abajo, reutiliza esta sección y no redescubras; si cambió (por ejemplo, se mergeó un PR que
toca `ci.yml` o `lefthook.yml`), redescubre solo lo afectado y actualiza esta sección al terminar la corrida. La caché
NO reemplaza leer `leonardo-flow.md` ni los documentos obligatorios: se leen completos en cada corrida.

- Huella (2026-10-30): `a5ad1ad83a871cef598ab33875566e66` (46 archivos, `main` en f173f12b, cambió porque el PR #878 tocó `ci.yml`; `lefthook.yml` sin cambios, ningún gancho corre el build; tras mergear #882 y #883 hay que recalcularla, ambos tocan `ci.yml`). La anterior:
- Huella anterior (2026-10-28): `2983c178aab22e73429fb9e35568c414` (46 archivos, `main` en cee7e4d6, calculada con el script actual; no coincide con la de abajo porque el conteo pasó de 65 a 46 archivos, pero `lefthook.yml` se verificó igual en contenido: mismos comandos de pre-commit y pre-push, y ningún gancho corre el build). La que sigue es la anterior.
- Huella anterior: `fb18418402d86ca1039543f415653c4b` (65 archivos, recalculada el 2026-10-16 sobre `main` en 7126f592, ya con el PR #792 mergeado: suma `infrastructure/regional/docker-compose.region.yml`; `ci.yml` y `lefthook.yml` sin cambios). La anterior, `eeb5fc737cf86a9f3c41e9203fb1e85a` (64 archivos, recalculada el 2026-10-14 sobre `main` en 5536e92a, ya con el PR #808 de Bifrost
  mergeado: `ci.yml` ahora tiene el job `Bifrost gateway` (runner arm64) y los workflows de despliegue cambiaron; `lefthook.yml` sigue igual). La anterior,
  `8a9fc2db7049579db48982017264399d` (62 archivos, 2026-10-13 sobre `main` en bc01253b). La anterior a esa,
  `2300d240209e888c920cbe9e7d428a9e` (61 archivos, calculada el 2026-10-12 sobre `main` en d3bba22a con el
  script genérico, ya con #776, #777, #778, #779, #780, #781 y #765 mergeados). El CI ahora tiene además el job
  `Python (shared)` (#777). Al mergear algo que toque `ci.yml`, `lefthook.yml` o los Dockerfile, recalcúlala.
- `ci_minutos`: ~5 a 7 (medido el 2026-10-14: un PR de solo documentación tardó 4,6 min; el PR completo tarda entre 6 y 8 min; `Lint, Format & Build` ~4,5 min y `Python (companion-service)`
  ~3 min son los más lentos). Más de 3 → los líderes no esperan el CI, lo vigila el orquestador (regla C).
- Ganchos (lefthook): pre-commit = typecheck y lint con `nx affected --base=HEAD~1`, prettier --check de lo staged,
  shellcheck de `.sh`, `python3 -m ruff format --check` de `services/**/*.py`; pre-push = `nx affected -t test
  --base=origin/main` y `bash scripts/test-services-integrity.sh`. NINGÚN gancho corre el build.
- Migraciones: AUTOMÁTICAS (CMD de cada Dockerfile de servicio: `alembic upgrade head`), solo hacia adelante; PR con
  migración lleva el label `breaking-migration`.
- CI en cada PR: Lint/Format/Build, ShellCheck, OPA, Swarm stack lint, Unit Tests, Python por servicio (assessment,
  pulsiq, scraper, indexiq, companion, network, shared), integración por servicio (assessment, pulsiq, indexiq,
  network), Bento, RLS Coverage Guard, i18n Key Validation, Analyze (python y js), Check for breaking migrations. Los
  dos E2E solo corren en `main`. El ruleset de `main` exige 1 aprobación y ningún check.
- Personas y PR: base `main`, asignado a `leonardoretamal`, revisores `lithqube` y `ramirin83`; labels reales con
  `gh label list` (los de `leonardo-flow.md`, sección «Labels De GitHub»). Plantilla `.github/PULL_REQUEST_TEMPLATE.md`
  con «Affected area» obsoleta (no se marca).
- Documentos obligatorios (lectura completa): `leonardo-flow.md` (~1580 líneas), `AGENTS.md`,
  `docs/AGENT-GUIDELINES.md`, `CONTRIBUTING.md`, `.planning/codebase/CONVENTIONS.md`, `.planning/LESSONS.md`.
- Navegador: Playwright MCP (`mcp__playwright__*`), uno solo en fila. Idiomas del producto: pt, en, es, de.
- Infra de dev: stack Docker local (proyecto compose `bridge-latam-dev`; servicios en 8000 a 8005, postgres, nats,
  opa sin puerto al host). `bun run dev` = `scripts/dev.sh` (reconstruye todo; su trap hace `down`). Probar una
  migración o backend: recrear SOLO el servicio tocado (`up -d --build --no-deps`, regla B), salvo que el usuario pida
  `bun run dev` completo en esa corrida.
- Build en worktree: `CI=true` (ver «Herramientas y entorno»).
- Medido el 2026-10-09 (3 unidades, ~110 min, 6 núcleos y 8,7 GB): el CI de un PR tarda ~5 a 7 min (`Lint, Format & Build` ~4,5 min); el build de la web con el heap por defecto de Node se quedó sin memoria en el paso Nitro cuando #752 sacó el alias de `vue` del servidor, y el target `build` de `@bridge-latam/web` ahora fija `NODE_OPTIONS=--max-old-space-size=4096` (en `apps/web/package.json`; lo usan CI, `bun run build` y el Dockerfile). Dos builds a la vez + pruebas llevaron la carga a 12 y la RAM a 7,2 de 8,9 GB: builds siempre por `pesado.sh -s 1`.
- Trampa de CI que se repite (7.ª y 8.ª vez, 2026-10-09): un spec nuevo en una carpeta sin tsconfig propio (`libs/ui/src/components`, `apps/web/app/pages/auth`) pasa en local y falla en CI con `Tsconfig not found`, y para `.vue` el tsconfig más cercano no debe llegar a `apps/web/.nuxt`. Se verifica con `apps/web/.nuxt` MOVIDO fuera; ver la memoria `new-spec-dir-tsconfig-anchor`. Los líderes lo comprueban ANTES de abrir el PR.
- Estado de dev (2026-10-09): `bento_scraper_dev` montaba `infrastructure/bento/scraper` de un worktree borrado (`...-wt-connector-profile-717`) y por eso reiniciaba en bucle; recreado desde el checkout principal queda estable. Recrear un servicio desde un worktree deja su montaje apuntando a él: restaurar desde el checkout principal antes de borrar el worktree. Tras reiniciar WSL, `nats_dev` y los bento no arrancan (receta liviana en la memoria `docker-dev-stack-after-wsl-restart`).
- Resuelto el 2026-10-12: `httpx` pasó a dependencia de runtime de indexiq con el PR #777 (mergeado), así que `main` vuelve a construir las imágenes de indexiq y companion. Dato de merge medido ese día (7 PR en 50 min, uno por uno): cada PR que sigue al primero quedaba en conflicto de `bitacora.md` y necesitaba su merge de `main` y un CI nuevo (~6 min); GitHub NO corre el CI de un PR en conflicto, así que un PR conflictivo muestra solo 2 checks hasta que se actualiza. Los hooks de pre-push de esos merges tardan ~1 min. Resuelto el 2026-10-14 con la regla O de `SKILL.md`: los líderes ya no tocan `bitacora.md` y el orquestador anexa todas las entradas en el PR del último ticket (los PR abiertos con entrada propia de antes se mergean conservando ambos lados).

- Medido el 2026-10-13 (3 unidades sin agentes de cierre por pedido del usuario, 6 núcleos y 8,7 GB): lanzamiento 14:19:55 UTC, PR de C
  (sin UI) a los ~14 min, PR de B a los ~40 min y PR de A (infra grande con pruebas locales) a los ~40 min; CI de cada PR 5 a 9 min, sin reruns.
  Pico de carga 7,3 (el build de C coincidió con el arranque de B; después B esperó su turno de infra ~4 min), RAM usada máx. 3,6 GB, swap ~0.
  `bun run dev` tardó ~9 min en responder (14:34:12 a 14:43:01). Para detener ese `dev.sh` sin `docker compose down`: SIGKILL a su bash primero
  (su trap y su `teardown` final no corren) y luego el resto del árbol; verificado, los 14 contenedores de dev siguieron arriba.
  `uv lock --check` falla en los 5 servicios con uv.lock (no solo network-service): drift de ruff y de `httpx` (follow-up declarado en #789).

- Medido el 2026-10-14 (corrida de corrección del PR #792 más un PR nuevo, 3 unidades chicas sin interfaz, modo autónomo desde los ~19 min; 38 min en total): unidad A (conflicto de bitácora) 3,8 min, unidad B (enmienda de un ADR, PR abierto) 10,6 min, unidad C (arreglo de migraciones con RLS, pruebas en contenedores efímeros, ronda de reviewer y security-auditor) 22 min hasta el cierre y 25 hasta publicar; CI de cada PR sin reruns. Dos cosas que conviene pasar a los líderes desde el inicio: (1) el gancho de Nx (`lefthook.yml`: `nx affected ... | grep -q "Successfully ran|No tasks were run"`) falla aunque todo pase cuando hay proyectos afectados y la sesión tiene `AI_AGENT` o `CLAUDECODE` (Nx 23 imprime un formato compacto); se corre `env -u AI_AGENT -u CLAUDECODE git commit` y lo mismo con `git push`, sin saltar ningún chequeo; (2) `leonardo-flow.md` prohíbe editar migraciones Alembic existentes, pero una base nueva que falla en una migración vieja solo se arregla editándola con un cambio retrocompatible: es una decisión del usuario por selector en la Fase 2 y se declara en el PR (caso #792: pulsiq 006 y 007).

- Medido el 2026-10-15 (4 unidades sin agentes de cierre por pedido del usuario, 6 núcleos y 8,7 GB, huella sin cambios `eeb5fc73...`): preparación del orquestador 18 min (lectura completa de documentos y expedientes, diagnóstico); lanzamiento 14:38:24 UTC; PR a los 8,0 min (#734, solo tests), 27,8 (#695, backend + proxy), 37,4 (#700, migración 017) y 57,0 (#701, migración 018 encadenada tras #700 y con prueba en navegador); CI de cada PR 3,4 a 5,2 min, 1 solo intento, 4 verdes. Pico de carga 6,9 y RAM libre mínima 3,0 GB. Tres cosas nuevas que pasar a los líderes desde el inicio: (1) con Docker Desktop recién reiniciado hay que comprobar `docker version` y la sesión de Infisical ANTES de lanzar (hoy el SSO de Google de Infisical devolvió 500 y se probó, con permiso del usuario solo esa vez, sin Infisical); (2) el stack de dev se levantó con `infisical run`, no existe `infrastructure/docker/dev/.env` y el compose deja VACÍAS `INTERNAL_HMAC_SECRET`, `INTERNAL_API_KEY` y otras al recrear un servicio sin Infisical: método que funcionó (sin leer ningún .env): copiar las variables del contenedor en marcha a un archivo temporal 0600 fuera del repo, recrear con `--no-deps --build` y comparar el hash de entorno por variable antes y después; (3) con migraciones encadenadas, la base de dev compartida queda por delante de `main` y recrear `assessment-service` desde `main` fallaría con «Can't locate revision»: se recrea desde la rama que contiene las migraciones. Correo en dev: `assessment_service_dev` SÍ tiene transporte real (Resend, sin SMTP) y no tiene la base URL de la app (el correo de aprobación sale sin botón); pruebas solo a buzones de Maildrop de prueba, leídos en la web. Con demo mode `POST /api/org/membership` no guarda nada y `apps/web/.env` trae dominio de cookie de producción y `Secure` (hay que sobrescribir `NUXT_SESSION_COOKIE_DOMAIN=localhost` y `NUXT_SESSION_COOKIE_SECURE=false`). Navegador: las ventanas de WSLg salieron en blanco con `[WARN:COPY MODE]` desde el reinicio de WSL (no es de Playwright ni del repo; memoria `reference_wslg_copy_mode_blank_windows`).

- Medido el 2026-10-16 (2 unidades sin agentes de cierre por pedido del usuario, 6 núcleos y 8,7 GB, ningún ticket usó la infra): preparación del orquestador 14 min (lectura completa de documentos y expedientes, 1 selector); lanzamiento 15:35:31 UTC; PR de #693 (solo docs) a los 6,5 min y CI verde a los 11,1; PR de #467 (script de operaciones, riesgo alto) a los 26,6 min y CI verde a los 34,1 (CI 4,8 min más un `gh run rerun --failed` de 3 min por un fallo de `bun install` al bajar un paquete de npm). Carga máxima ~1,0 y RAM usada 3,1 GB. Cosas nuevas para los líderes: (1) el pre-push falla sin culpa del código cuando el target `test` de network-service imprime más de ~64 KB con `pytest -v` (la tubería `nx | tee | grep -q` pierde la línea «Successfully ran»): se hace el push con `PYTEST_ADDOPTS=-q` delante (misma suite, menos salida); costó 2 pushes fallidos y ~4 min; (2) `docs/adr/0008` no pasaba `prettier --check` en `main`: el pre-commit reformatea tablas y viñetas y mete ruido de formato en el diff, que se declara en el PR; (3) esta máquina no tiene `psql` (las pruebas de scripts usan el del contenedor); (4) tras reiniciar WSL `nats_dev` sigue apagado y varios servicios reinician en bucle (receta en la memoria `docker-dev-stack-after-wsl-restart`).

- Medido el 2026-10-21 (2 unidades sin agentes de cierre por pedido del usuario, 6 núcleos y 8,7 GB, huella sin cambios `fb184184...`): preparación del orquestador 11 min (lectura completa de documentos, expedientes y reglas; 3 selectores) y 3 min más de ramas y worktree; lanzamiento 15:07:48 UTC; PR de B (#359, solo UI, GO_PR_AUTO) a los 27,7 min (15:35:29) y PR de A (#36+#62, backend + UI, riesgo alto, apilado sobre #834) a los 67,3 min (16:15:08); CI de cada PR 3 a 6 min, 1 solo intento, 2 verdes. Pico de carga 7,8 (E2E y build de B coincidiendo con el rebuild de A), RAM usada máx. 5,4 GB, swap ~1 GB. `bun run dev` de A tardó unos 14 min en total (15:37 a 15:51) incluida la prueba en navegador. Tres cosas nuevas para los líderes: (1) la sesión de Infisical caducó (24 h) y el login exige terminal real (memoria `reference_infisical_login_without_tty`); (2) `nx sync` hace falta al agregar una dependencia de workspace a `apps/web` (el pre-commit falla con "workspace out of sync" y agrega una referencia en `apps/web/tsconfig.app.json`); (3) los E2E locales contra un Nuxt propio fallan con `opa_unreachable` porque `opa_dev` no publica puerto: levantar un OPA propio en 127.0.0.1:8181 y pasar `NUXT_OPA_URL` (leonardo-flow 99 a 105). Un PR apilado sobre otro con CHANGES_REQUESTED hace que el diff contra `main` incluya todos sus commits y que la compuerta mecánica deba correr con `--base <merge local>`.

- Medido el 2026-10-28 (3 unidades de 2 issues, un PR cada una, sin interfaz salvo B, `security-auditor` como único agente de cierre, 6 núcleos y 8,7 GB, plan previo por unidad con un `researcher`): preparación del orquestador 10 a 15 min (lectura completa de documentos y de 3 hilos de PR; 2 selectores); lanzamiento A 13:37:55, C 13:39:14 y B 13:42:43 UTC; PR de A a los 16 min (#872, 13:54:12), de B a los 28 (#873, 14:10:31) y de C a los 72 (#874, 14:51:31, la más grande: seguridad con integración y cambio de workflow; esperó mi `GO_PR` por llevar la bitácora); CI de cada PR 5,1 a 6,9 min, 25 checks verdes a la primera, sin reruns. El job `Python (companion-service)` fue el camino crítico (404 s, torch con CUDA; issue #875). Carga máxima 3,2 sobre 6 núcleos, RAM usada máx. 3,9 GB, swap 96 MB. Build de `apps/web` manual: 3 min 6 s a 3 min 19 s (B y C). Pre-push con tests afectados: ~85 s. Tres cosas nuevas para los líderes: (1) el arnés NO deja poner `name` a un subagente lanzado por un líder: el `security-auditor` de cierre sale sin nombre (la regla `cierre-<repo>-<n>-security` no se puede cumplir); (2) un líder que espera un build en segundo plano puede quedar `idle` aunque el proceso ya terminó: el orquestador revisa `ListAgents` en cada latido y lo despierta; (3) dos líderes cometieron errores de shell (un heredoc sin comillas ejecutó `git commit --amend` en el checkout principal; un commit temporal con `core.hooksPath` desactivado en una copia desechable): se recuerda en la plantilla usar heredocs con comillas y `cd` explícito al worktree. Un PR con una rama de otra unidad mergeada muestra su diff completo hasta que el primero se mergea.

- Medido el 2026-10-29 (1 unidad de CI sin interfaz, #875 → PR #878, `security-auditor` como único agente de cierre, 6 núcleos y 8,7 GB, sin plan previo): preparación del orquestador 4 min de lectura de documentos más 5 de línea base y prompt; lanzamiento 14:18:43 UTC; `LISTO_PARA_PR` a los 13,4 min, `GO_PR` a los 14,5 y PR abierto a los 16,8 (14:35:31); CI del PR 319 s en total, 31 checks verdes en el intento 1. Carga máxima 0,6, RAM usada ~1,7 GB, swap 0, sin esperas de `pesado.sh`. Línea base de CI (10 corridas de PR, 29-oct): `Bifrost gateway` mediana 295 s (camino crítico habitual; 175 s en `scripts/tests` + `infrastructure/bifrost/tests` y 133 s en el arnés de regresión), `Lint, Format & Build` 229 s, `Unit Tests` 175 s, `Python (companion-service)` 197 s (bimodal: 176 a 216 s normal y 404 a 416 s cuando `Install dependencies` tarda ~370 s). Con torch CPU en el job de companion bajó a 102 s (instalación 69 s). Tres cosas nuevas para los líderes: (1) el pre-push de `lefthook.yml` ahora usa `grep -cE "[0-9]+ failed"` (ya no el de «Successfully ran»); (2) el servicio de `remove-ai-marks` suele estar apagado y el líder lo levanta (`make serve` en `~/.local/share/watermarks-remover`): el orquestador lo apaga al cerrar con `kill` del `python3 service/scripts/server.py` y su `make serve`; (3) `bitacora.md` del repo termina con salto de línea: al anexar una entrada con `printf` no agregues un `\n` inicial extra o `prettier --check` falla por la línea en blanco doble. Para la bitácora de una unidad única que abre su PR después de anexar, el número de PR se predice como el máximo número de issue o PR + 1 (`gh api "repos/<owner>/<repo>/issues?state=all&per_page=1&sort=created&direction=desc"`) y se verifica contra el `gh pr create` del líder (coincidió: #878).

- Medido el 2026-10-30 (2 unidades de CI de un solo archivo, #879 y #880 → PR #883 y #882, sin interfaz, sin migraciones, sin infra, `security-auditor` como único agente de cierre, sin plan previo, 6 núcleos y 8,7 GB): preparación del orquestador ~4 min de lectura de documentos y ~4 de expedientes, ramas y prompts; lanzamiento 14:02:39 UTC; PR de B (#882, GO_PR_AUTO) a los 5,9 min (14:07:34) y de A (#883, última unidad con la bitácora de la corrida, esperó mi `GO_PR`) a los 11,5 (14:13:22); CI de ambos en 1 intento, 30 y 34 checks verdes, sin reruns. Carga máxima ~0,6, RAM sin presión, nada pesado. Resultado medido de #879: la corrida de PR pasó de 319 s (PR #878) a 224 s; `Bifrost gateway` de 312 a 145 s, el nuevo job `Bifrost config tests` (ubuntu-latest) 193 s; el camino crítico pasa a `Lint, Format & Build` (185 a 220 s). Dos cosas nuevas para los líderes: (1) el prompt generado con la plantilla podada salta de la sección 5 a la 7 (sin «Compuerta mecánica»): el líder usó la ayuda del script; (2) un líder puede dejar encendido el servicio de `remove-ai-marks` (`make serve`): el orquestador lo apaga al cerrar. Los dos E2E solo corren en `main`: un cambio de permisos en `ci.yml` (#882) no se prueba por completo en el PR, su primer run real es el push a `main`.

### Rutas críticas (`security-auditor` corre SIEMPRE en toda unidad; SKILL.md «Compuerta de cierre»)

Desde el 23-oct-2026 el riesgo ya no decide qué agentes corren; desde el 27-oct-2026 el único obligatorio es `security-auditor`
(una sola ronda por unidad; `reviewer` y `tester` solo si el usuario los pide en la invocación). Estas rutas solo le dicen al
orquestador dónde revisar el diff a fondo en la compuerta, además de las generales: `services/network-service/**`,
`services/*/**/auth*.py`, `infrastructure/opa/**`, `services/*/alembic/versions/**`, `libs/shared/auth/**`,
`apps/web/server/utils/*Auth*` y los proxies de `apps/web/server/api/**` que firman identidad, `docs/legal/**`,
facturación (`billing*`), `/c/<handle>` y cualquier ruta pública nueva.

## Idiomas

No fijados en este perfil: se descubren del repo (carpeta de locales o archivo i18n) según
la regla «Idiomas» de la plantilla del líder.
