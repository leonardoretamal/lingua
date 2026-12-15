# Tablero de proyecto (GitHub Projects v2): el vigía mueve las tarjetas según hechos de GitHub

Regla global desde el 2026-11-23 (decisión de Leonardo, a raíz de que Cristhian creó el tablero nuevo «SoulTech board», `soultech-OS/projects/2`). Aplica a cualquier repo cuyo perfil traiga `profiles/<perfil>.tablero.json` (hoy solo BuyBolivia). Sin ese archivo, la regla no hace nada.

## Qué se entendió (confirmado con selector)
- Leonardo SIGUE abriendo los PR como siempre (los líderes hacen add, commit, push y `gh pr create`). Además, las tarjetas de los issues se mueven en el tablero según el avance, en tiempo casi real.
- **Mecanismo elegido por Leonardo el 2026-11-23: «ambos», reportes más vigía lento (cuota mínima).** (1) Fuente principal: el LÍDER reporta su etapa con `scripts/tablero-estado.sh <corrida> <unidad> Review|Blocked|Done` (solo escribe un archivo, no usa `gh` ni cuota) y con la etiqueta final de su informe; el ORQUESTADOR, al recibir la etiqueta (`PR_ABIERTO` = Review; `ESCALACION` o `BLOQUEO` = Blocked; PR mergeado o issues cerrados = Done), mueve las tarjetas con `scripts/mover-tablero.sh` (UNA mutación por tarjeta). (2) Red de seguridad: el vigía (`scripts/tablero-vigia.sh`, intervalo 1800 s) lee los reportes y los hechos de GitHub por REST y corrige lo que se escapó (merges o PR hechos a mano). Los líderes NUNCA llaman a `gh project`. Se mueve solo el campo de estado: no se cierran issues ni se crean o borran tarjetas.

## LECCIÓN DEL 2026-11-23: Ready, Building y QA NO se usan
El `super-board` de Cristhian (agente «[orchestrator]» que corre en su máquina) trata Ready, Building, QA y Review como carriles de SUS agentes. Una tarjeta en Building sin un worker suyo vivo la devuelve a Ready («stranded in Building», con comentario en el issue) y su builder la toma: habría duplicado el trabajo de la corrida (le pasó a #237 a #240). Por eso el perfil trae `nuncaUsar: [Ready, Building, QA]` y `mover-tablero.sh` se niega a moverlas ahí (salvo Backlog).
Columnas que SÍ usa la skill: **Review** (PR abierto, que es lo que Cristhian espera), **Blocked** (escalación, bloqueo, CI rojo sin resolver o label `blocked`) y **Done** (PR mergeado o issues cerrados). Mientras la unidad trabaja, la tarjeta se queda donde está (normalmente Backlog). Aviso al usuario: en Review el reviewer automático de Cristhian puede revisar y, según su `merge_policy`, mergear; eso es decisión suya.

## EXCEPCIÓN DEL 2026-11-24 (modo tablero, decisión de Leonardo): Building y QA SÍ se usan con `carrilesPropios`
Con el modo tablero activo y `"carrilesPropios": true` en `profiles/<perfil>.tablero.json` (BuyBolivia lo trae desde esa fecha), `mover-tablero.sh` deja de aplicar `nuncaUsar` y la skill usa Building, QA, Review, Blocked y Done. Ready nunca se escribe. Motivo (Leonardo): mover la tarjeta de Ready a Building apenas se empieza es la señal para el agente de Cristhian de que la tarjeta ya tiene dueño; y una tarjeta que ya salió de Ready sin que la skill la moviera la está haciendo otra persona, así que se salta. Para no repetir el duplicado del 23-nov el reclamo usa `--esperado Ready` y, después, `--ver` detecta las tarjetas que el agente de Cristhian devolvió a Ready (el vigía las anota en `rebotadas.txt` como `REBOTADA_A_READY`): esas salen de la corrida. Detalle del flujo: `references/modo-tablero.md`. Sin la bandera, o en modo clásico, rige todo lo de la sección anterior.

**Etiqueta `human-owned` (24-nov-2026; ACTIVA):** el reclamo pone el label `human-owned` en cada issue antes de pasar la tarjeta a Building y lo quita en Done, Blocked o al salir de la corrida (`scripts/etiqueta-reclamo.sh`; nombre en `etiquetaReclamo` del perfil). El agente de Cristhian lo respeta desde soultech-OS/soultech-marketplace-web#484 (issue #483): ignora Building, QA y Review con ese label. Detalle en `references/modo-tablero.md` punto 3.

## Reglas del vigía (en este orden, por unidad)
| Condición | Columna |
|---|---|
| PR de la rama MERGEADO, o todos los issues de la unidad CERRADOS | Done |
| issue con label `blocked`, o etapa `Blocked` declarada | Blocked |
| PR de la rama ABIERTO | Review |
| otra cosa | no se toca |
Nunca pone Ready. En modo clásico tampoco Building ni QA (en modo tablero con `carrilesPropios` honra los marcadores Building y QA y registra `REBOTADA_A_READY` sin mover esa tarjeta). No pelea con una persona: si la columna actual no es la que el vigía puso la última vez (alguien la movió a mano o el super-board), suelta esa tarjeta y lo anota en `~/.cache/orquestar/<corrida>/tablero-vigia.log`. Una tarjeta que no existe en el tablero se anota y no se crea.

## Cómo
- Fase 0 (perfil con tablero): `mover-tablero.sh --perfil <p> --check`. `PERMISO_OK`: arma `~/.cache/orquestar/<corrida>/unidades.json` (`[{"unidad","repo","repoCorto","issues":[...],"rama"}]`) y arranca `tablero-vigia.sh --perfil <p> --corrida <c> --unidades <archivo> start --intervalo 300`. **Intervalo 300 s, no 60:** el 2026-11-23 el vigía a 60 s, más seis líderes y finalizadores que llaman a `gh`, agotaron la cuota GraphQL de la cuenta (el vigía registró «no se pudo leer el tablero» y el propio usuario quedó sin `gh`); cada ciclo gasta varias consultas de proyecto y de PR. Con rate limit el vigía solo reintenta en el ciclo siguiente: no insistas a mano. `once --dry-run` muestra qué movería. `status`/`stop` administran el proceso.
- Fase 7: `tablero-vigia.sh ... stop` y la línea del informe con la columna de cada issue. El vigía también termina solo cuando todas las unidades están en Done.
- Mover a mano (orquestador): `mover-tablero.sh --perfil buybolivia --estado Review --repo web 204 229` (caché de 5 min de las tarjetas: 1 a 2 s por movimiento). Resultado: `MOVIDO n/m`, `SIN_TARJETA`, `SIN_PERMISO`, `ERROR_USO`.

## Sin el permiso del tablero
Falta el scope `project` del token de `gh`. Comando para el usuario (abre el navegador; el agente no puede): `gh auth refresh -s project,read:project`.
- Usuario presente: avisa en una línea y abre selector «¿Ya diste el permiso del tablero?» con **Ya lo hice** (reejecutas `--check`; con `PERMISO_OK` arrancas el vigía) y **Aún no** (sigues sin mover y repites el selector cuando el usuario vuelva a escribir).
- Modo autónomo: sigue sin mover, registra en `decisiones-autonomas.md` qué tarjetas quedaron sin mover, y al volver el usuario abre ese mismo selector. Nunca pares la corrida por esto.

## Tarjetas ya terminadas antes de la corrida
Si el usuario lo pide, se pasan a Done los issues cerrados (o mergeados por PR con `Closes`) que sigan en Backlog. Los issues cerrados suelen archivarse solos del tablero y ya no aparecen. Un issue abierto cuyo PR ya se mergeó se mueve solo con orden del usuario y se avisa que sigue abierto.

## Qué NO hace
No escribe nada en Ready. En modo clásico tampoco en Building ni QA. No cambia prioridad, etapa de roadmap ni asignados. No crea tarjetas. En modo clásico no comenta issues del tablero (en modo tablero deja un comentario corto por transición, por REST). No mueve tarjetas de otro repo que la corrida no tocó.
