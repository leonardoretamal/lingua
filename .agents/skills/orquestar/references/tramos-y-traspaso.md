# Tramos y traspaso (unidades grandes)

Una unidad es UNA rama y UN PR. Cuando es grande se parte en TRAMOS: líderes secuenciales sobre la misma rama, cada uno con su turno completo y su informe. Nadie espera mensajes: cada líder termina con su etiqueta y el orquestador lanza el siguiente tramo o la continuación.

## Cuándo se parte

- Grupo (una rama, un PR) con MÁS de 4 issues: tramos de hasta 4 issues, en el orden de trabajo del grupo (`references/grupos-un-pr.md`). Se parte por issues completos, nunca por archivos ni por capas.
- Grupo con más de 6 issues: además se avisa al usuario en una línea y se le sugiere dividirlo en más de un PR; sin su orden, «un grupo = un PR» no cambia y solo se parte en tramos.
- Un issue suelto y un grupo de 4 o menos NO se parten: cada tramo extra cuesta un líder y una vuelta de lectura.

## Cómo se lanzan

1. El orquestador crea la rama y el worktree UNA vez, para el tramo 1 (Fase 3).
2. Antes de CADA tramo corre `~/.claude/skills/orquestar/scripts/puerta-carga.sh --activos <líderes vivos>`; con `PUERTA_CERRADA` sondea con `--esperar` o espera a que un líder termine. Un tramo NO arranca hasta que el anterior entregó su turno con su etiqueta y su traspaso: son secuenciales sobre la misma rama.
3. El tramo 1 arranca sin traspaso. El tramo k (k > 1) recibe en `--tramo` los issues que le tocan, el número k de n y la ruta del traspaso del tramo anterior.
4. Solo el ÚLTIMO tramo hace la ronda de cierre, la compuerta, el push y el PR; los intermedios terminan con `TRAMO_LISTO`. Un intermedio con sección «Push temprano» en sus reglas empuja la rama SIN PR, escribe `push-temprano-<n>.ok` con el SHA y sigue.
5. El tramo intermedio NO lanza la ronda de cierre (se lanzaría una por tramo): el cierre es uno por unidad, en el último.

## Archivo de traspaso

Nombre `traspaso-<unidad>-<k>.md` en el scratchpad; lo escribe el líder del tramo k al terminar y lo lee ENTERO el del tramo k+1 antes de tocar nada. Máximo ~40 líneas, en español neutro, con estos seis bloques:

1. **Commits:** SHA corto y subject de cada commit ya hecho en la rama, en orden.
2. **Decisiones y por qué:** las que el siguiente no puede deshacer sin costo (contrato, nombres, orden de migraciones, compromisos con el otro repo).
3. **Hallazgos:** lo descubierto y no resuelto, con archivo y línea, y si es `GRANDE`.
4. **Qué falta:** issues del tramo que quedan, con su criterio de aceptación y el paso concreto que sigue.
5. **Puertos, servicios y comandos:** qué está levantado, cómo se verifica con `curl`, cómo se apaga, y los comandos exactos que funcionaron.
6. **Rutas de informes:** informes del tramo, specs, fixtures y anexos del scratchpad.

Hechos verificados, nunca promesas ni resúmenes del ticket. Lo que el traspaso afirme se re-verifica contra el árbol antes de apoyarse en ello.

## Líderes de continuación

Se lanzan sobre la rama ya existente, con la plantilla `templates/lider-un-turno.md` y `armar-prompt-lider.py --tramo "<issues del tramo, número k de n, ruta del traspaso>"` (con `--tramo` se agrega la sección de tramo; sin él, `ninguno`). El turno nuevo recibe el traspaso y, si aplica, la decisión del usuario o el informe que lo motiva.

- `TRAMO_LISTO`: nada que decidir; se lanza el tramo siguiente con el traspaso recién escrito.
- `ESCALACION`: el orquestador pregunta al usuario (selector; en modo autónomo decide y registra) y lanza la continuación con la decisión en `respuestas_previas`.
- `ESPERANDO_MIGRACION`: se aplica o se decide la migración (Fase 1, punto 8) y se lanza la continuación con esa decisión; lo que no depende de la migración ya quedó commiteado.
- `BLOQUEO_DELEGACION`: el orquestador lanza la ronda de cierre UNA vez sobre la rama ya commiteada; con hallazgos, lanza un líder de finalización que los aplica, corre la compuerta y abre el PR.
- `BLOQUEO`: el orquestador resuelve lo que falte (permiso, credencial, servicio, decisión) y lanza la continuación con el resultado; nunca reanuda por mensaje.
- CI rojo o comentarios de review: un líder de corrección con el log real o los comentarios como entrada, UN commit y UN push normal por causa (`references/correccion-de-pr.md` y `references/lider-situaciones.md`, sección 4), sin repetir la ronda de cierre.
- Defectos del probador: un líder de ARREGLO de esa unidad con el informe del probador (`references/verificador.md`) como entrada, un commit y un push; después el probador revisa solo esos defectos.

El traspaso de una continuación que no viene de un tramo planificado se llama `traspaso-<unidad>-correccion-<k>.md` y lleva los mismos seis bloques más el motivo del turno.

## Quién cierra, empuja y abre

El ÚLTIMO tramo (o la última continuación, si la unidad ya estaba completa y solo se corrige) hace la ronda de cierre única, la compuerta mecánica, el push y el PR.
