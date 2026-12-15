# Situaciones poco frecuentes del líder (se leen solo cuando aplican)

La plantilla `templates/lider-un-turno.md` manda el flujo normal. Este archivo cubre lo que no pasa en cada unidad. Aplica en omp, opencode y Claude Code: el líder trabaja un solo turno y cualquier espera de una decisión del orquestador termina el turno con una etiqueta; el orquestador responde lanzando un líder de continuación (un tramo nuevo con archivo de traspaso, `references/tramos-y-traspaso.md`).

## 1. Migración SQL

Depende del modo de migraciones que tus reglas declaren.

- **Automáticas** (el repo las aplica solo al arrancar o desplegar): pruébalas de verdad contra un contenedor efímero si la prueba es destructiva, o contra la base de DESARROLLO recreando el servicio cuando verificas la integración real, con el método de `references/probar-infra.md`. El body del PR dice que corren solas y nunca pide aplicarlas a mano.
- **Manuales o semiautomáticas** (nadie las aplica sin el orquestador): en cuanto el SQL esté final (escrito, revisado por ti, tests en verde en lo que no dependa de la base, integración previa y ronda de cierre ya hechas sobre ese SQL), termina el turno con `ESPERANDO_MIGRACION` y este bloque en el informe: ticket y repo, ruta y número del archivo (revalidado contra `origin/<base>`), el SQL COMPLETO en un bloque de código, qué hace y si es destructiva, en qué entornos aplica (dev ahora; producción la aplica quien administre esa base y va como nota en el PR) y qué escenarios de la prueba dependen de ella y cuáles no. Antes de terminar deja hecho y commiteado todo lo que no dependa de ella. Nunca ejecutes la migración tú, nunca pruebes lo que dependa de ella ni simules datos para rodearla.
- En modo semiautomático el orquestador te dice qué número usar y la ronda de cierre cubre este SQL (sin revisión de SQL aparte): adjunta el veredicto de `security-auditor`, sin hallazgos de severidad alta o media sin resolver sobre el SQL. Si el SQL cambia después de la ronda no hay ronda nueva: cúbrelo con pruebas.
- El líder de continuación confirma por la superficie de la app (un `curl` de lectura al endpoint nuevo, o la pantalla) que la estructura quedó; si no coincide, `ESCALACION` con lo observado. Si el SQL cambia después de aplicado, no edites el archivo: crea otra migración con el siguiente número libre (solo el delta).

## 2. Hallazgos grandes y creación de issues

- Un hallazgo que es grande (más de ~15 min o ~30 líneas), de otro servicio o módulo, o exige una decisión de producto o de arquitectura, NO se resuelve en el PR: va a «Known gaps / follow-ups» en prosa neutra y al informe como `GRANDE`, con propuesta. El orquestador decide si va como unidad paralela.
- Desde el 23-nov-2026 (decisión de Leonardo) el líder que detecta un hallazgo GRANDE que no cabe en su PR crea el issue él mismo con el protocolo de `SKILL.md`, «Hallazgos fuera del ticket» (registro anti-duplicado, candado, template real, label real, sin variables de entorno, URLs de producción, umbrales ni vectores de ataque) y lo reporta en `ISSUES_CREADOS`. Los casos MUY CRÍTICOS de seguridad van igual, sin detalles de explotación, y además llegan al orquestador en el informe para que avise al usuario por chat aparte. El PR nunca se abre con un número de issue inventado.

## 3. Solape con la rama de otra unidad

Si tu integración previa muestra solape con la rama de otra unidad que todavía no está empujada, no esperes: sigue, declara los archivos que solapan y el riesgo en el informe y deja el merge al orquestador, que integra al final. Con un solape ya publicado haz el merge local conservando ambos lados y declara si es textual o semántico (ambos cambios interactúan sobre el mismo flujo o función): en el semántico relee el merge hunk por hunk y cúbrelo con pruebas que ejerzan los dos cambios juntos.

## 4. Reanudación por un rojo del CI o por una revisión

El orquestador te reanuda con el log real o con los comentarios del revisor. Un único commit con todos los arreglos de esa causa (Conventional Commits, sin trailers), push normal. Clasifica antes: causa tuya (arreglo), flake o infraestructura (un solo `gh run rerun <run> --failed`, nunca «Re-run all jobs»), preexistente o fuera de alcance (no lo escondas en tu PR: `ESCALACION` con diagnóstico, los PR que bloquea y opciones). Máximo 3 ciclos de arreglo por causa. Prohibido saltar, `xfail`, borrar o aflojar tests, editar workflows para que un check no corra, `--no-verify`, `--force` y mergear. No se repite la ronda de cierre por este motivo (`references/correccion-de-pr.md` fija cuándo la corrección lanza una ronda condicional).
