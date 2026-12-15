# Roster real (lo demás es ruido)

**Agentes del harness, disponibles siempre:** `orq-leader` (líder de ticket, un turno), `orq-verifier` (probador de navegador, solo reporta), `security-auditor` (cierre, SIEMPRE) y `i18n-checker` (cierre, solo si el repo usa i18n y el diff lo toca). `general` es el comodín para cualquier encargo que no tenga agente propio.

**Se instalan desde los assets con `scripts/ensure-closing-tools.sh` cuando falten:** `security-auditor`, `i18n-checker`, `reviewer` y `tester`. `reviewer` y `tester` solo entran, en la misma ronda única, si el usuario los pide en la invocación.

**Agentes de Ruflo (opcionales, nunca se asumen):** `researcher` (plan previo, regla O) y `clasificador` (dificultad, modo tablero). Antes de lanzarlos comprueba que Ruflo responda; si no está instalado, está caído o no contesta, NO improvises ni los sustituyas en silencio: abre el selector (instalarlo o arreglarlo, esperar y reintentar, seguir con `general` y el mismo encargo, cancelar la unidad). En modo autónomo, sigue con `general` y lo registra en `decisiones-autonomas.md`.

Los nombres `cierre-<repo-corto>-<n>-security` y `cierre-<repo-corto>-<n>-i18n` son ETIQUETAS de la tarea que lanzas, no agentes que deban existir con ese nombre.

Cierre: UNA ronda por unidad, lanzada por el propio líder antes del primer push y en paralelo con specs y ganchos; `security-auditor` siempre y sobre el diff propio de la unidad (nunca `code-reviewer`); `i18n-checker` en esa misma ronda solo si aplica. El probador (`orq-verifier`) lo lanza el orquestador, uno a la vez y en cola, en cuanto una unidad con interfaz termina, antes del push. Modelos y variantes: `references/modelo-por-familia.md`.

Siempre agentes reales (`references/checkpoints-y-puerta-pr.md`, «Compuerta de cierre»); el respaldo cuando el arnés no reconoce el nombre, y `BLOQUEO_DELEGACION`, están en `references/compuerta.md`, sección 2, y en `references/herramientas-de-cierre.md`, sección 2.
Ignora los coordinadores de consenso (`raft`, `byzantine`, `gossip`, `crdt`, `quorum`) y los namespaces `sparc:*`/`swarm:*`/`hive-mind:*`: no aportan a este flujo.
