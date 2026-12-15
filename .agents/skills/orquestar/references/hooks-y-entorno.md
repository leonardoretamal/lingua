# Hooks de git (pre-commit, pre-push) y entorno de los worktrees

Reglas del usuario: (1) descubrir en cada repo qué hooks de git corren y qué exigen, y NUNCA saltárselos; (2) todo worktree debe quedar con lo necesario para trabajar, incluidos los `.env`, que se copian sin leerlos.

## 1. Descubrir los hooks (Fase 1, punto 10)

Corre el descubrimiento (solo lectura) sobre el checkout donde se va a commitear:

```bash
~/.claude/skills/orquestar/scripts/discover-git-hooks.sh <checkout>
```

Informa: `core.hooksPath`, hooks instalados (viven en el git dir común, compartido por todos los worktrees), gestor (lefthook, husky, pre-commit, simple-git-hooks, `.githooks/`), su configuración trackeada, las herramientas que parecen usar y el estado de ESTE checkout (`node_modules`, Docker, venv). Lee además las docs del repo (`CONTRIBUTING.md` o `AGENTS.md`), que suelen decir cómo se prepara el entorno para commitear.

Requisitos típicos a comprobar antes de cada commit o push:

| Hook llama a | Requisito | Quién lo prepara |
|---|---|---|
| `bunx`, `npx`, `pnpm`, `yarn`, `nx` | dependencias instaladas en ESE worktree (`node_modules`) | orquestador, en la Fase 3: `bun install --frozen-lockfile --ignore-scripts` (o el gestor real del repo) |
| `python3 -m ruff`, `pytest` | venv activo con las herramientas (el perfil o las docs dicen cuál: por ejemplo un venv propio, `PATH` y `NX_DAEMON=false`) | el líder, antes de commit/push, en el mismo comando |
| `docker`, testcontainers, scripts de integridad de servicios | Docker nativo de WSL respondiendo (`docker version --format '{{.Server.Version}}'`; el demonio arranca solo, ver «Docker: motor nativo de WSL» abajo) | orquestador y líderes: basta ejecutar `docker`; si no responde, el diagnóstico de esa sección y, si hace falta `sudo`, `ESCALACION` |
| `shellcheck`, `prettier`, otras CLI | instaladas en el PATH | orquestador o líder; si no existe, `BLOQUEO` |
| secretos (`infisical run`, `.env`) | archivos locales copiados al worktree | orquestador (sección 3) |

Pasa estos requisitos a los líderes en `{{reglas_descubiertas}}` como lista corta ("hook X necesita Y, ya preparado / falta Z").

### Docker: motor nativo de WSL con arranque bajo demanda (regla del usuario, 27-oct-2026)

Docker Desktop de Windows está desinstalado: Docker es el motor nativo de Ubuntu en WSL, con `docker.service` deshabilitado y `docker.socket` habilitado (activación por socket). Vale en cualquier repo y PC con esa instalación.
- **No hay nada que encender.** El demonio arranca solo con el primer `docker`, `docker compose` o `bun run dev` (unos segundos: arranque en frío, no fallo). `docker version --format '{{.Server.Version}}'` lo despierta y comprueba. Nadie pide «encender Docker Desktop» ni usa `docker desktop`, `docker.exe`, `cmd.exe` o `powershell.exe` para Docker.
- **Si no responde:** (1) `systemctl is-active docker.socket` debe decir `active`; (2) `journalctl -u docker -n 30 --no-pager` (sin sudo); (3) el demonio y sus unidades se administran con `wsl.exe -u root -- systemctl <start|stop|restart> docker.service containerd.service`; cualquier otro arreglo con `sudo` (los agentes no lo tienen) es `ESCALACION` con el comando exacto.
- **`docker compose` o `docker buildx` con «unknown command» o «Plugin ... bus error»:** enlaces rotos de Docker Desktop en `/usr/local/lib/docker/cli-plugins`; borrarlos pide sudo (`sudo rm -rf /usr/local/lib/docker/cli-plugins`). Sin sudo: `ln -sf /usr/libexec/docker/cli-plugins/docker-compose ~/.docker/cli-plugins/docker-compose` (y lo mismo con `docker-buildx`). Si `~/.docker/config.json` trae `"credsStore": "desktop.exe"`, los `pull` fallan hasta quitarlo.
- **Apagar (autorizado por el usuario):** el demonio no se apaga solo. Sin `sudo` ni contraseña, desde WSL: `wsl.exe -u root -- systemctl stop docker.service containerd.service` (el socket sigue activo y lo vuelve a levantar al siguiente uso; el aviso «triggering units are still active» es normal). Esa vía root se limita a `docker.service`, `docker.socket` y `containerd.service`: para cualquier otra acción como root, nunca `wsl.exe -u root`, sino `ESCALACION`. Prohibido `wsl --shutdown` (mata todas las sesiones). Cuándo apagar:
  1. Al empezar (Fase 0, paso 0b) anota `systemctl is-active docker.service`, que NO despierta el demonio.
  2. Al cerrar (Fase 7) lo apagas SOLO si estaba `inactive` al empezar y, tras detener con `docker stop` lo que levantaste tú, `docker ps -q` está vacío. Si estaba `active`, o quedan contenedores ajenos a la corrida, lo dejas y lo dices en el informe.
  3. Verifica con `systemctl is-active docker.service` y repórtalo en una línea. Si `wsl.exe` no responde (sin interoperabilidad con Windows), cae al paso manual para el usuario.
  Parar contenedores sigue siendo `docker stop`, nunca `down -v`.
- **`host.docker.internal`** no existe por defecto sin Docker Desktop: un compose que lo use necesita `extra_hosts: ["host.docker.internal:host-gateway"]`.

## 2. Nunca saltarse un hook

Prohibido, en cualquier forma, aunque el hook falle por el entorno, tarde mucho o parezca falso positivo:
- `git commit --no-verify` / `-n`, `git push --no-verify`.
- Variables que apagan hooks: `HUSKY=0`, `LEFTHOOK=0`, `LEFTHOOK_EXCLUDE=...`, `SKIP=...` (pre-commit), `HUSKY_SKIP_HOOKS`.
- Anular la ruta de hooks (`git -c core.hooksPath=/dev/null ...`, `git config core.hooksPath ...`), borrar, renombrar o desinstalar hooks (`lefthook uninstall`), o editar `lefthook.yml`/`.husky` para que no corran.
- Commitear o empujar desde otro clon o con otra herramienta para evitarlos.
- `git commit --amend`/reintentos ciegos hasta que "pase" sin leer el error.

Si un hook falla, lee el error COMPLETO y clasifícalo:
- **Código** (test, lint, formato o typecheck real): arréglalo, `git add` de lo corregido y reintenta el commit normal.
- **Requisito de entorno que falta** (`nx: not found`, `python3 -m ruff: No module`, Docker apagado, `node_modules` ausente): prepáralo (instala dependencias, activa el venv, exporta el PATH) y reintenta el mismo comando sin flags nuevos. Si depende del usuario (un comando con `sudo`), `ESCALACION` pidiéndole que lo ejecute y espera; nunca lo rodees.
- **Hook roto o falso positivo demostrable** (por ejemplo el script de integridad de servicios reportaba errores falsos cuando el shim de Docker no respondía): no lo saltes. `BLOQUEO` con la salida completa y la causa, para que decida el usuario o quien mantiene el repo.
- **Lento:** los hooks de push corren tests. Dales tiempo (timeout hasta 10 min por llamada; si hace falta, en background) y no los canceles.

Antes de commitear, corre por tu cuenta los chequeos baratos del hook sobre tus archivos (`ruff format --check`, `prettier --check`, `shellcheck`, y `nx affected -t lint test` cuando el repo lo pida) para que el hook real sea solo confirmación. El typecheck NO: si el hook lo corre, esa es la pasada única de la unidad (1 a 3 minutos por corrida) y no se repite a mano (`references/commits-y-typecheck.md`); solo si el hook no lo corre, se corre una vez a mano. Documenta en el reporte qué hook corrió y su resultado; nunca digas "pasó" sin haberlo visto.

## 3. Archivos locales de los worktrees (`.env` sin leerlos)

Todo worktree nuevo debe quedar con lo necesario para trabajar. Los archivos locales ignorados por git (`.env*` de la raíz y subcarpetas, `.infisical.json`, `CLAUDE.local.md`, `skills-lock.json`, `.claude/settings.local.json`) se copian con:

```bash
~/.claude/skills/orquestar/scripts/sync-worktree-local-files.sh <checkout-principal> <worktree>
```

Copia con `cp -p`, verifica con `cmp`, no pisa lo existente (salvo `--force`) y solo imprime nombres y conteos, nunca contenido. Es el único camino: la regla `deny` de `Read(./.env)` de `.claude/settings.json` es del equipo y bloquea leer, listar o hacer `cp`/`cat`/`ls` de esas rutas desde Bash. El usuario aclaró que copiar sin leer no viola su propósito (que Claude no vea secretos). No modifiques esa regla, no leas `.env` con Read ni con `cat`/`head`/`grep`, y si el script falla, `BLOQUEO` con su salida.

Después, en cada worktree, instala las dependencias con el gestor real del repo y vuelve a correr `discover-git-hooks.sh` para confirmar que los hooks pueden ejecutarse allí (sin `node_modules` ausente ni Docker apagado).

## 4. Candado local de hooks pesados (ordenar, no saltar)

Con tres o cuatro worktrees, un typecheck en cada commit satura la máquina. El candado local NO salta ningún hook: los ordena para que solo uno de cada tipo corra a la vez en toda la máquina.

- **Qué hace `gen-lefthook-lock.py <worktree>`:** lee el `lefthook.yml` del repo (nunca lo modifica) y escribe `<worktree>/lefthook-local.yml` repitiendo solo el `run` de los comandos cuyo nombre contiene `typecheck`, `lint`, `test`, `build`, `tsc` o `vue-tsc`, envueltos con `flock` sobre `/tmp/orq-hooks/<nombre>.lock` (se puede cambiar con `--lock-dir`). El comando original corre igual; solo espera turno. `parallel:` y el resto de claves no se tocan.
- **Quién lo genera:** `sync-worktree-local-files.sh` lo llama en cada worktree nuevo cuando hay `lefthook.yml`; si lo corres a mano, es el mismo comando. Salidas: `LOCK_OK <n> comandos envueltos`, `SIN_LEFTHOOK`, `SIN_COMANDOS`, `LOCK_QUITADO` (`--quitar` borra el archivo local), `FALLA git: <detalle>`. Un fallo aquí no bloquea el commit: se avisa y el hook corre sin candado.
- **Dónde vive:** `lefthook-local.yml` es local del worktree; el script agrega su nombre a `<git-common-dir>/info/exclude`, así que `git status` sigue limpio y nunca entra a un commit. No se edita a mano para "arreglar" un hook: si el candado estorba, se quita con `--quitar` y se declara.
- **Esperar turno es normal, no un fallo:** un hook puede tardar varios minutos esperando el candado de otro líder. No lo canceles, no lo rodees y no lo interpretes como error; si el proceso no avanza ni después del tiempo que la sección 2 da a los hooks (hasta 10 min por llamada), diagnostica: `lsof /tmp/orq-hooks/*.lock` o el proceso dueño, y si quedó un candado huérfano, se escala. El líder sabe que esto es normal (lo dice la plantilla).
- **Repos sin lefthook:** husky, pre-commit, simple-git-hooks o `.githooks/` no tienen este candado; los hooks se corren igual, sin saltarlos, y lo pesado se serializa con `~/.claude/skills/orquestar/scripts/pesado.sh`. Se anota en el informe que ese repo quedó sin candado de hooks.
- **Hooks pesados del repo** (typecheck en cada commit, también de `.md` y `.json`): la skill NO toca el `lefthook.yml` del repo. Deja escrita, en el informe final, una propuesta lista para el dueño del repo: correr el typecheck solo cuando `{staged_files}` incluya archivos de código, `vue-tsc` incremental, y test o build solo cuando cambie lo que cubren. Si el usuario da orden expresa en esa corrida, se abre issue (solo entonces).
