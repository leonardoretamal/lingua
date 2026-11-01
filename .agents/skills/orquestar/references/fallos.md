# Fallos conocidos y cómo tratarlos

- Ruflo MCP no responde: continúa solo con `Agent` + `SendMessage` y
  declara "sin candado de Ruflo" en el informe.
- Un líder devuelve algo sin etiqueta: pídele con `SendMessage` que
  reenvíe el estado con la etiqueta correcta, sin asumir.
- Hook de pre-commit/pre-push que falla: `references/hooks-y-entorno.md`, sección 2
  (jamás `--no-verify` ni ninguna otra forma de saltarlo).
- Copiar `.env` a un worktree: nunca con `cp`/`ls` a mano ni leyéndolo; solo con
  `scripts/sync-worktree-local-files.sh` (`references/hooks-y-entorno.md`, sección 3;
  la regla `deny` de `Read(./.env)` es del equipo).
- PR atascado en "Checking for ability to merge": espera a que GitHub recalcule
  la fusión (`gh pr view <n> --json mergeStateStatus` hasta que deje de ser
  `UNKNOWN`); si sigue atascado, cierra y reabre el PR. Nunca un commit ni un
  push vacío.
- CI en rojo en un PR: no lo des por listo; `references/migraciones-y-ci.md`, sección 2.
- Relanzar el CI de un PR después de mergear el arreglo de la base: `gh run rerun`
  reutiliza el commit de fusión viejo (`refs/pull/N/merge`) y sigue fallando. Justo
  después del merge el PR está en `mergeStateStatus: UNKNOWN` y `refs/pull/N/merge`
  aún apunta al `main` viejo, así que un run nuevo fallaría igual: espera a que deje
  de ser `UNKNOWN` y comprueba con `git fetch origin refs/pull/N/merge` +
  `git merge-base --is-ancestor <sha-del-arreglo> FETCH_HEAD`; recién ahí genera un
  run nuevo (cerrar y reabrir el PR, si el workflow corre en `pull_request` sin filtro
  de tipos; si no, escalar al usuario). Nunca un commit vacío ni `--force`. Verifica en
  el log (`HEAD is now at ... Merge <pr> into <base>`) que tomó la base correcta.
- Migraciones: nunca asumas "manuales". Antes de decir "aplícala a mano",
  comprueba en el repo si el arranque o el deploy ya las corren solos
  (`references/migraciones-y-ci.md` sección 1).
- Contexto largo: no delegues a un subagente lecturas que producirían
  más de ~100k tokens; léelas directo.

## Relanzar el CI

**Re-ejecutar el CI: solo lo que falló (regla del usuario, 2-oct-2026).** Nunca se relanza todo el CI. Para un flake o fallo de infraestructura: `gh run rerun <run-id> --failed` (equivale al botón "Re-run failed jobs" de la página del run), que relanza solo los jobs rojos y sus dependientes y conserva los verdes. Para un único job: `gh run rerun <run-id> --job <job-id>`. Solo cuando el run terminó por completo (GitHub no deja relanzar un run en curso; espera por condición con `gh pr checks --watch`, sin sleeps fijos). Un solo rerun por causa; si vuelve a fallar igual, se diagnostica con el log real (`gh run view <run-id> --job <job-id> --log-failed`, o `gh api repos/<owner>/<repo>/actions/jobs/<job-id>/logs` si el run sigue en curso). Prohibido `gh run rerun <id>` sin `--failed`, `gh workflow run`, el botón "Re-run all jobs" y los commits o pushes vacíos para forzar el CI.

**Aclaración (7-oct-2026).** Un `git push` de un commit nuevo (el arreglo de un test rojo) siempre inicia una corrida completa del CI con el SHA nuevo: eso NO es un rerun y `--failed` no aplica (solo relanza el mismo commit). Para no gastar corridas, un solo commit con todos los arreglos de la causa, sin pushes extra. Antes de afirmar que un líder relanzó todo el CI, comprueba con `gh run list --branch <rama> --json attempt,event,headSha` (`attempt` mayor que 1 = rerun; SHAs distintos = pushes normales). Un run cancelado porque un push posterior reemplazó al anterior es la concurrencia del repo, no un fallo ni un rerun.

## Lecciones

- **No concluir "trabajo perdido" con una sola lectura.** Antes de alarmar por archivos que parecen revertidos,
  verifica con `git diff HEAD` (no solo `git diff`: lo preparado en el índice no sale en el segundo) y compara con
  el hash o el checkpoint del líder.
- **Instrucciones de producción en un PR:** el orden de despliegue o una consulta SQL de verificación no van en el
  body; van al informe final para quien administra producción (el body lleva una frase neutra).
- **Herramientas del entorno:** instalar navegadores o librerías del sistema es decisión del usuario; WebKit de
  Playwright exige librerías de sistema (`sudo ... playwright install-deps webkit`) y sin ellas el proyecto `mobile`
  no corre.
- Un `test.fixme` de un hallazgo ajeno se acota a CI con el número de issue.
