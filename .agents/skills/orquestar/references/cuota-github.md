# Cuota de GitHub al mínimo

Regla permanente de Leonardo (23-nov-2026). Ese día una corrida con 3 líderes simultáneos, finalizadores, rondas de seguridad y un vigía de tablero a 60 s agotó la cuota GraphQL de la cuenta: los `gh` de todos fallaron, el vigía registró «no se pudo leer el tablero» y el propio usuario se quedó sin `gh` un rato. La cuota es de la CUENTA, no del agente: todos la comparten.

## Qué cuenta contra qué
- GraphQL (5000 puntos por hora): `gh pr view|list|checks|create|edit|comment`, `gh issue view|list|create|comment`, `gh project *`. Cada consulta cuesta al menos 1 punto y las listas grandes más (el tablero de 229 tarjetas paginado cuesta varios por lectura).
- REST «core» (5000 por hora): `gh api repos/...`, `gh run list|view|watch|rerun`, `gh repo view` parcialmente. Separada de GraphQL.
- Búsqueda: 30 por minuto (`gh issue list --search`, `gh pr list --search`).
- Ver el estado sin gastar GraphQL: `gh api rate_limit --jq '.resources|{graphql,core,search}'` (esta consulta no cuenta).

## Cómo gastar lo mínimo
- REST antes que GraphQL: `gh api repos/<o>/<r>/pulls?head=<o>:<rama>&state=all`, `gh api repos/<o>/<r>/issues/<n>`, `gh api repos/<o>/<r>/issues/<n>/comments`, `gh run list --branch <rama> --json status,conclusion,databaseId`.
- Una consulta, todos los campos: `--json a,b,c` o `--jq`; nada de una llamada por campo.
- CI: `gh run watch <id> --interval 60 --exit-status` (REST). Para varios PR, UN `gh run list --branch <rama> --limit 1 --json ...` por rama cada 5 min como mucho. NUNCA `gh pr checks --watch` (GraphQL cada 15 s).
- Caché de `gh`: `gh api --cache 5m ...` para listas de PR, issues, labels y repos que no cambian en minutos.
- Tablero: `mover-tablero.sh` guarda la lista de tarjetas 30 min (se refresca solo si falta una); el vigía lee el tablero cada 30 min y consulta PR e issues por REST con caché de 4 min; cada movimiento es una mutación. Intervalo del vigía por defecto: 600 s en modo tablero (mueve mucho) y 1800 s en modo clásico; si `gh api rate_limit` baja de ~1000 en GraphQL, sube a 1800 y avisa.
- Lo leído una vez, al scratchpad: expediente de los issues (`exp/issue-N.json`), lista de PR abiertos, labels, plantillas. No se vuelve a pedir.
- Sin bucles de espera de menos de 5 minutos contra la API; sin `gh pr view` repetido del mismo PR dentro del mismo paso.

## Antes de lanzar más trabajo
- `gh api rate_limit --jq '.resources.graphql.remaining'`: si queda menos de ~1000, no lances otro líder ni finalizador; espera al reinicio (`.reset`) con un solo `until` de revisión cada 5 min.
- Ante `API rate limit exceeded`: no se reintenta en bucle; se espera al reinicio y se sigue con lo que no necesite la API.

## Para los líderes (se copia en `reglas_descubiertas`)
Usa REST (`gh api`) o `gh run` para consultar el CI y el estado de PR; una sola consulta por tema; nunca esperes ni sondees el CI (`PR_ABIERTO` con «CI pendiente»); no repitas `gh pr view` ni `gh issue view` de lo que ya leíste; no uses `gh pr checks --watch`.
