# Limpieza de worktrees en desuso (Fase 7, punto 3)

Cuando TODOS los PR de la corrida están abiertos (o una unidad terminó sin cambios y ya no hay nada pendiente), el orquestador limpia solo
los worktrees que la corrida creó, sin preguntar, siempre que sean seguros. Nunca `--force`, nunca ramas, nunca el checkout principal.

Esto autoriza al orquestador a ejecutar `git worktree remove` (sin `--force`) y `git worktree prune`, solo sobre los worktrees de esta
corrida. Nada más.

## 1. Inventario

Cuentan solo los worktrees que la corrida creó (la lista anotada en la Fase 3: repo, ruta y rama), confirmados con `git worktree list` en
cada repo tocado. Nunca el checkout principal ni un worktree previo a la corrida.

## 2. Cuándo se borra y cuándo se conserva

(`<repo>` es el checkout principal, `<wt>` la ruta del worktree)

```bash
br=$(git -C <wt> branch --show-current)
git -C <wt> status --porcelain                    # sucio si imprime algo
git -C <wt> fetch origin -q
git -C <wt> rev-list --count origin/$br..$br      # commits sin push (error = rama sin publicar)
gh pr list --head "$br" --state all --json number,state --repo <owner/repo>
ls -l /proc/[0-9]*/cwd 2>/dev/null | grep "<wt>"  # procesos con su cwd dentro (Vite, API, tsx)
```

Los archivos ignorados (`node_modules`, `.env`, `.env.local`, `.claude/`) no cuentan como suciedad: `git worktree remove` los borra y son
reproducibles.

**Se borra solo**, si se cumplen TODAS:
- el ticket terminó (`PR_ABIERTO`, `LISTO_PARA_PR` ya abierto por ti, o cerrado sin cambios);
- `status --porcelain` no imprime nada;
- 0 commits sin push, y la rama tiene su PR (abierto, cerrado o mergeado), o el ticket terminó sin commit propio;
- ningún proceso tiene su cwd dentro;
- ninguna corrección pendiente o anunciada (CI rojo sin arreglar, hallazgo del probador o de la ronda de cierre, `ESCALACION` que el
  usuario va a responder) la va a necesitar.

**Se conserva** (una línea en el informe con el motivo) si:
- está sucio (modificados o sin versionar; un `remove` sin `--force` lo rechaza);
- hay commits sin push, o la rama no está publicada;
- tiene cambios pero no hay PR;
- hay un proceso vivo dentro que no es de la corrida (nunca se apaga para poder borrar);
- una corrección pendiente aún la necesita;
- el usuario dijo antes que lo conservara, o el `git worktree remove` sin `--force` falló por cualquier motivo.

Un worktree conservado para una corrección se borra en la limpieza de esa corrección; si hiciera falta después, se recrea desde la rama
con `git worktree add`.

## 3. Borrado seguro

```bash
git -C <repo> worktree remove <wt>     # sin --force
git -C <repo> worktree prune
```

- La rama se queda (local y remota): el PR depende de ella. Nunca `git branch -D`, nunca `rm -rf` a mano. También en modo tablero: tras cada merge solo se borra el worktree y las ramas no se tocan (decisión de Leonardo, 24-nov-2026).
- Si el `remove` falla, ese worktree se conserva y se reporta.
- Reporta una línea por worktree borrado: ruta, rama, PR, y cómo recrearlo si el reviewer pide cambios: `git worktree add <ruta> <rama>`,
  copiar los `.env*` e instalar dependencias.
- **Modo tablero:** además de la limpieza final, se limpia el worktree de cada PR apenas la compuerta de merge confirma `MERGEADO`, y otra vez al inicio de cada sesión (los worktrees de PR ya mergeados que sigan en `git worktree list`). Mismas condiciones de seguridad de la sección 2: sucio, commits sin empujar o un proceso vivo dentro = se conserva y se reporta.

## 4. Lo que también se limpia

En la misma pasada de cierre, sin preguntar (es material de la corrida, no del usuario):
- **Servidores** que la corrida levantó: se apagan por PID o por puerto, nunca `pkill -f`. Los servicios que ya estaban arriba no se tocan.
- **Navegador visible:** `browser_close` si quedó abierto y `rm -rf` de los candados de recurso (`~/.cache/orquestar/<corrida>/*.lock`).
- **Temporales:** scratchpad de la corrida que no haga falta para el informe, logs propios, respaldos `respaldo-<n>*.patch|tgz`, archivos
  `push-temprano-<n>.ok`, `traspaso-*`, `lefthook-local.yml` escondido por `.git/info/exclude` (el worktree se lo lleva al borrarse).
- **Capturas y logs de Playwright** generados en `~/.cache/playwright-mcp/` con el prefijo de la corrida. **Nunca** borres los perfiles
  `~/.cache/playwright-mcp-profile-*`: son del usuario y sirven para no volver a loguearse.
- **Textos del PR:** no se borran hasta que el informe final los haya citado.

## 5. Reporte

Informe final: qué worktrees borraste solos (una línea cada uno), cuáles quedaron y por qué (corrección pendiente, sucio, proceso vivo,
decisión del usuario), el `git worktree list` final de cada repo y una línea con lo que se apagó y se borró en el punto 4.
