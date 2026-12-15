# orquestar

> Skill global para trabajar varios issues a la vez: los reparte en ramas y worktrees, lanza un líder por unidad, cada líder llega hasta su PR y el orquestador verifica, cierra y entrega un informe.

![plataformas](https://img.shields.io/badge/plataformas-omp%20%7C%20opencode-2f6f4e)
![modelo](https://img.shields.io/badge/modelo-DeepSeek%20V4.1%20Flash%201017-1f6feb)
![tests](https://img.shields.io/badge/tests-11%2F11-2f6f4e)
![estado](https://img.shields.io/badge/repo-privado-6e7781)

## Qué hace

Le pasas uno o varios issues, de uno o varios repos, y la skill se encarga del resto:

- Agrupa los issues en unidades. Un `+` entre números los une en una rama y un PR; más de 4 issues se parten en tramos.
- Abre una rama y un worktree por unidad, con la base actualizada.
- Lanza un líder por unidad con un prompt generado por script. El líder lee el ticket, trabaja, se autoaudita, cierra con la compuerta mecánica y, en modo autónomo o con GO, abre el PR (en modo normal lo abre el orquestador tras preguntar).
- Verifica las unidades con interfaz en un navegador visible, en escritorio y 390x600, con un probador aparte.
- Pasa una compuerta mecánica antes de cada PR: sin choques de código, sin marcas de IA, sin fugas de infraestructura.
- Vigila el CI, corrige lo rojo y entrega un informe final con el estado real de cada PR.

## Cómo se usa

Invoca la skill y pásale los issues. Ejemplos de pedido:

```
usa orquestar con los issues 412 y 415 de este repo
usa orquestar con 412+415+418 en un solo PR
usa orquestar con los issues de Ready del tablero
```

Modo simulación, para ver el plan sin tocar nada:

```
usa orquestar con --simulacro y los issues 412 y 415
```

En la invocación puedes ajustar el comportamiento: `con reviewer`, `sin agentes de cierre`, `mergea a dev`, `con plan previo`, `modo tablero`. Lo que digas ahí manda sobre el resto.

## Requisitos

- `git` y `gh` autenticado con permiso de repo. Para mover el tablero, además `project`.
- Un harness que lance subagentes: `omp` u `opencode`. Claude Code no se usa.
- `opencode-go` con DeepSeek V4.1 Flash configurado como modelo.
- Las seis skills de [antislop](https://github.com/miqdadbadjuber/anti-slop) instaladas. La Fase 0 no avanza sin ellas.
- Opcional: Playwright MCP para el probador, Docker para la infraestructura de desarrollo, Ruflo para el registro y el plan previo.

## Cómo funciona

| Fase | Qué pasa |
|---|---|
| 0 | Modelo, máquina, CI, antislop, tablero y unidades |
| 1 | Descubrimiento del repo: reglas, ganchos, migraciones, labels |
| 2 | Preflight: expediente de cada issue, solapes, dependencias y preguntas |
| 3 | Ramas y worktrees, servicios de desarrollo |
| 4 | Lanzamiento de líderes con `orq-leader` |
| 5 | Puerta del PR y compuerta mecánica |
| 6 | CI por ticket y aviso de PR abierto |
| 7 | Informe consolidado, variables, limpieza y memoria |

Cada líder trabaja un solo turno largo y termina con una etiqueta: `PR_ABIERTO`, `LISTO_PARA_PR`, `TRAMO_LISTO`, `ESCALACION`, `BLOQUEO`, `BLOQUEO_DELEGACION` o `ESPERANDO_MIGRACION`. El orquestador reacciona a esa etiqueta con una continuación sobre la misma rama, nunca con una conversación.

## Modelo

Un solo modelo desde el 2026-11-28: `opencode-go/deepseek-v4.1-flash` (DeepSeek V4.1 Flash 1017).

| Trabajo | Variante |
|---|---|
| Lectura, consulta, clasificación, `researcher` | `low` |
| Ticket, ayudantes, cierre, probador, corrección | `high` |

Nunca `max`. `deepseek-v4-pro` u otro modelo solo si se pide de forma expresa en esa corrida.

## Guardarraíles

Estos no se relajan, ni en modo autónomo:

- Sin merge salvo autorización expresa y puntual en esa corrida, la Regla S de Cristhian o la compuerta del modo tablero.
- Sin push a `main`, `dev` ni a una rama que no sea la del ticket. Sin `--force`, sin `--no-verify`.
- Sin cambios en producción, salvo la excepción acotada de migraciones SQL con `--dry-run`, selector y confirmación.
- Sin secretos ni valores de variables en PRs ni issues.
- Sin marcas de IA en commits, PRs ni issues.
- Sin infraestructura en lo que lee el visitante.

## Estructura

```
SKILL.md                  núcleo: guardarraíles, reglas y fases
references/               33 archivos de detalle, se leen solo cuando aplican
  reglas-globales.md      chat, dependencias, migraciones, variables, modelo
  reglas-de-codigo.md     piso recomendado de backend, frontend, logs, SEO y legal
  fases-0-a-4.md          el paso a paso de las fases
  compuerta.md            qué se comprueba antes de abrir un PR
  modo-tablero.md         carriles, reclamo y compuerta de merge
  ...
templates/
  lider-un-turno.md       el prompt del líder
  informe-final.md        la forma exacta del informe
scripts/                  32 scripts: puerta de carga, compuerta, hitos, tablero, pruebas
profiles/                 reglas por repo (buybolivia, bridgelatam y plantilla)
assets/                   agentes y skills de cierre
```

Los tests cubren los scripts que deciden algo: 10 archivos `test-*.sh`, sin red.

```bash
cd scripts && for t in test-*.sh; do bash "$t"; done
```

## Perfiles por repo

Un perfil guarda lo que no se puede deducir del código: rama base, labels, personas, comandos de build, trampas del entorno y caché de descubrimiento. Hay dos perfiles reales (`buybolivia`, `bridgelatam`) y una plantilla para crear uno nuevo al terminar la primera corrida en un repo.

## Fuente única

La skill vive en `~/.claude/skills/orquestar` y este repo es su respaldo. Se edita la copia local, que es la que cargan omp y opencode, y después se empuja aquí. No hay otra copia generada.

## Limitaciones

- Claude Code queda fuera: no hay suscripción y su `model` solo acepta alias de Anthropic.
- El núcleo es largo a propósito. Codifica 23 reglas globales, 8 fases y los guardarraíles; el detalle vive en `references/`.
- Los perfiles se escriben con lo verificado en una corrida real, no de memoria.
