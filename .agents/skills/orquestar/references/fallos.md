# Fallos conocidos y cómo tratarlos

- Ruflo MCP no responde: continúa con las herramientas nativas del arnés (`subagent` en opencode, `task` en omp) y
  declara "sin candado de Ruflo" en el informe.
- **Un líder terminó sin etiqueta (o con una que no existe):** no adivines. Lee su mensaje final y su rama
  (`git log --oneline`, `git status`, `gh pr list --head <rama>`): si el trabajo está commiteado y el informe trae
  la compuerta, trátalo como el caso más cercano (`PR_ABIERTO` o `LISTO_PARA_PR`) y anótalo; si no se puede
  reconstruir, lanza un líder de continuación con el traspaso y la orden de cerrar y etiquetar, y declara el
  incidente. Nunca reanudas por mensaje.
- **Líder de continuación:** es un turno nuevo sobre la misma rama, con el archivo de traspaso como entrada
  (`references/tramos-y-traspaso.md`); no hereda contexto ni memoria. Si el traspaso falta o está incompleto, se
  lo das tú con lo que la rama y el informe dicen.
- **«Spawns disabled for this agent»** (el líder no pudo lanzar su ronda de cierre): termina con
  `BLOQUEO_DELEGACION` después de dejar todo lo demás hecho; el orquestador lanza la ronda UNA vez sobre la rama
  commiteada y, si hay hallazgos, un líder de finalización que los aplica y abre el PR. Revisa que el agente
  `orq-leader` tenga `spawns` en omp o `permissions: subagent allow` en opencode; la ronda no se salta.
- **El candado de hooks no avanza:** con `gen-lefthook-lock.py` solo un typecheck/lint/test corre a la vez en la
  máquina. Si un worktree espera más de ~10 min, mira el dueño (`lsof /tmp/orq-hooks/*.lock`, `ps`), espera una
  vez más y, si quedó huérfano, borra el archivo de candado exacto de `/tmp/orq-hooks/` y sigue. Nunca
  `--no-verify`: es esperar turno, no un fallo.
- **La máquina está saturada** (carga alta, swap al tope, `ENOMEM`, builds que se cortan): no lances otro líder.
  Corre `~/.claude/skills/orquestar/scripts/puerta-carga.sh --activos <n> --esperar <seg>`; con `PUERTA_CERRADA`, espera o baja el
  paralelismo, y manda lo pesado por `pesado.sh`. `PUERTA_TIMEOUT` se declara al usuario en una línea; el
  lanzamiento no se fuerza.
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
  el hash del último commit del líder.
- **Instrucciones de producción en un PR:** el orden de despliegue o una consulta SQL de verificación no van en el
  body; van al informe final para quien administra producción (el body lleva una frase neutra).
- **Herramientas del entorno:** instalar navegadores o librerías del sistema es decisión del usuario; WebKit de
  Playwright exige librerías de sistema (`sudo ... playwright install-deps webkit`) y sin ellas el proyecto `mobile`
  no corre.
- Un `test.fixme` de un hallazgo ajeno se acota a CI con el número de issue.
