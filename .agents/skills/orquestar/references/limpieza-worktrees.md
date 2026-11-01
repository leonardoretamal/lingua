# Limpieza de worktrees en desuso (Fase 7, punto 3)

Regla del usuario (25-sep-2026): cuando TODOS los tickets de la corrida
terminaron, los worktrees que la corrida creó y ya no se usan se borran solos
si es seguro; si hay duda, se pregunta con un selector. Nunca antes de que
termine el último ticket: un `ADAPTAR`, un arreglo de CI o el arreglo de un
hallazgo del agente de cierre pueden necesitarlos.

Esto autoriza al orquestador a ejecutar `git worktree remove` (sin `--force`)
y `git worktree prune`, solo sobre los worktrees de esta corrida. Nada más:
no toca ramas, ni el checkout principal, ni servicios sin preguntar.

## 1. Inventario

Solo cuentan los worktrees que la corrida creó (la lista que anotaste en la
Fase 3: repo, ruta y rama), confirmados con `git worktree list` en cada repo
tocado. Nunca el checkout principal ni un worktree que ya existía antes de
la corrida.

## 2. Clasificar cada worktree

Comandos (`<repo>` es el checkout principal del repo, `<wt>` la ruta del
worktree):

```bash
br=$(git -C <wt> branch --show-current)
git -C <wt> status --porcelain                    # sucio si imprime algo
git -C <wt> fetch origin -q
git -C <wt> rev-list --count origin/$br..$br      # commits sin push (error = rama sin publicar)
gh pr list --head "$br" --state all --json number,state --repo <owner/repo>
ls -l /proc/[0-9]*/cwd 2>/dev/null | grep "<wt>"  # procesos con su cwd dentro (Vite, API, tsx)
```

Los archivos ignorados (`node_modules`, `.env`, `.env.local`, `.claude/`) no
cuentan como suciedad: `git worktree remove` los borra con el resto y son
reproducibles.

**Seguro, se borra solo**, si se cumplen TODAS:
- el ticket de ese worktree ya terminó (`PR_ABIERTO`, o cerrado sin cambios);
- `status --porcelain` no imprime nada;
- 0 commits sin push, y la rama tiene su PR (abierto, cerrado o mergeado), o
  el ticket terminó sin ningún commit propio;
- ningún proceso tiene su cwd dentro del worktree.

**Con duda, se pregunta**, si se cumple CUALQUIERA:
- está sucio (archivos modificados o sin versionar, que un `remove` sin
  `--force` rechaza);
- hay commits sin push, o la rama no está publicada;
- tiene cambios pero no hay PR;
- hay un proceso vivo dentro (por ejemplo el Vite de su puerto propio o el
  API que levantaste para ese worktree);
- el usuario dijo antes que lo conservara, o el `git worktree remove` sin
  `--force` falló por cualquier motivo.

## 3. Borrado seguro

```bash
git -C <repo> worktree remove <wt>     # sin --force
git -C <repo> worktree prune
```

- La rama se queda (local y remota): el PR depende de ella. Nunca
  `git branch -D`, nunca `rm -rf` a mano.
- Si el `remove` falla, ese worktree pasa a "con duda".
- Reporta una línea por worktree borrado: ruta, rama, PR. Y cómo recrearlo si
  el reviewer pide cambios: `git worktree add <ruta> <rama>`, copiar los `.env*` e
  instalar dependencias.

## 4. Con duda: UN selector

Un solo `AskUserQuestion` con todos los dudosos juntos y `multiSelect: true`,
donde cada opción es un worktree con su motivo concreto ("sucio: 3 archivos
sin commit", "2 commits sin push", "Vite corriendo en :5175", "sin PR"). Lo
que no se marque se conserva. Dilo en la pregunta y recomienda conservar
cuando hay trabajo sin guardar.
- `AskUserQuestion` admite 4 opciones por pregunta y hasta 4 preguntas por
  llamada: con más de 4 dudosos, agrúpalos por repo o usa varias preguntas.
- Si el motivo es un proceso vivo, marcar la opción significa apagar SOLO
  ese proceso, el que la corrida levantó para ese worktree. Escríbelo en la
  descripción. Nunca apagues el API, los agentes ni el Vite del checkout
  principal por esta vía (regla del usuario: servicios no se apagan sin
  preguntar).
- Si el motivo es trabajo sin guardar (sucio o commits sin push), la opción
  debe decir que se PIERDE; solo esa selección explícita habilita `--force`.
  El orquestador no hace commit ni push por su cuenta para salvarlo: si el
  usuario prefiere guardarlo, se conserva el worktree y se lo dices.

## 5. Restos y reporte

- Los temporales de la corrida, los perfiles de navegador (no borrar `~/.cache/playwright-mcp-profile-*`) y el cierre
  del navegador siguen la regla E y la Fase 7 punto 3 de `SKILL.md`.
- En el informe final: qué worktrees borraste solos (una línea cada uno), cuáles
  quedaron por decisión del usuario y por qué, y el `git worktree list` final
  de cada repo.
