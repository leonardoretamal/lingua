# Probar de verdad la infraestructura, Docker, la base de datos y el backend

Regla del usuario (1-oct-2026): si para verificar lo que se está modificando hay que
probar infraestructura, Docker, la base de datos, el backend o lo que sea, SE HACE. No hay
problema en que los agentes lo hagan: la idea es que lo que se cambia se pruebe de
verdad para que no queden bugs a futuro. "Lo probó un test con mocks" no reemplaza una
prueba real cuando el cambio vive en la integración (compose, variables de entorno,
NATS, OPA, el arranque del servicio, una migración sobre datos reales de dev).

## 1. Dónde y qué se hace

Solo se modifica infraestructura de DESARROLLO. Toda la del usuario es de desarrollo y
corre local (Docker en su máquina, la base de dev y el Infisical dev), así que no hay otro
entorno que tocar; si algo viviera en otro lado, no se modifica desde aquí y su paso va
manual en el informe.

- Levantar, reiniciar, recrear y reconstruir servicios sueltos del stack de dev con el
  mismo entorno que usa el repo (por ejemplo, las semillas del bus de mensajes y `infisical run --env=dev --`, según el perfil
  o `leonardo-flow.md`, sección "Recrear UN solo servicio").
- Correr el backend contra la infraestructura de dev (NATS, Postgres, OPA, Infisical dev) y
  llamarlo de verdad con `curl`, tests de integración o scripts, con identidades firmadas
  sin imprimir secretos.
- Aplicar a la base de dev las migraciones que el ticket trae, cuando la prueba lo requiere
  (en repos con migraciones automáticas, al recrear o reconstruir el servicio). Ojo:
  reconstruir una imagen vieja aplica TODAS las migraciones nuevas del repo, no solo la del
  ticket: mira antes `alembic current` contra la última del repo y decláralo.
- Crear datos de prueba en dev con identificadores claramente de prueba, y limpiarlos al
  terminar si el repo no los usa.
- Preferir contenedores efímeros (testcontainers, `docker run` con puerto aleatorio) cuando
  la prueba es destructiva o no necesita la integración real; usar la infra real de dev
  cuando el cambio toca la integración o el contenedor efímero no puede reproducirla.

## 2. Límites que siguen en pie

- **Nada destructivo sobre la infra compartida:** `docker compose down`, `down -v`, borrar
  volúmenes, `docker system prune`, eliminar o vaciar una base o un esquema, matar el árbol
  de `scripts/dev.sh` (su `trap` ejecuta `down`), borrar datos que la corrida no creó.
- **Migraciones destructivas** (`DROP`, `ALTER` con pérdida de datos): antes de aplicarlas
  a la base de dev, un respaldo (`pg_dump` a la carpeta temporal de la sesión) y decláralo.
  El respaldo se BORRA apenas compruebas que todo funciona; si la comprobación falla, se
  conserva hasta resolverlo y el informe dice cuál queda y dónde. Las migraciones son hacia
  adelante y no se deshacen: declara la revisión previa. Un repo SEMIAUTOMÁTICO no tiene
  `pg_dump` (lo sustituye el selector, `references/migraciones-y-ci.md`, sección 1.2) y uno
  MANUAL usa `ESPERANDO_MIGRACION` (sección 1.1).
- **Entorno de dev compartido con otras personas:** si la evidencia del repo (docs, perfil)
  indica que el dev lo usan otros, no recrees ni migres sin avisar: declara en la Fase 2
  qué infra vas a tocar y deja que el usuario lo corrija. El perfil dice de quién es el
  stack de dev de cada repo.
- Sin `--force`, sin `--no-verify`, sin imprimir ni exportar secretos. Los demás
  guardarraíles de la skill no cambian.

## 3. Método (siempre el mismo)

1. **Antes:** foto de lo que vas a tocar: estado y salud del contenedor, la imagen que usa,
   la revisión de migraciones (`alembic current`), el entorno del contenedor con un hash por
   variable (sin valores) y la hora de inicio de los demás contenedores.
2. **Avisa:** una línea al usuario de qué infra vas a tocar y por qué (en la Fase 2 si ya se
   sabe, o en el checkpoint si aparece después). No espera respuesta.
3. **Recurso compartido, de a uno:** pide turno con `INFRA_PEDIDA <servicio>` por `SendMessage`
   apenas el código compile o el SQL esté final, espera `GO_INFRA <servicio>` y avisa
   `INFRA_LIBRE <servicio>` al terminar. El orquestador concede `GO_INFRA` a un solo líder a la
   vez y nunca encima de otro, ni con aviso. Si otro líder usa la infra o el navegador, esperas tu
   turno; nunca dos a la vez. Reglas de fila: SKILL.md, Eficiencia operativa y regla A.
4. **Hazlo lo menos invasivo posible:** un solo servicio, `--no-deps`, sin `--build` si la
   imagen actual basta (con `--build` solo si pruebas el código nuevo). Precalentado y stack
   completo: regla B de SKILL.md. Antes de cualquier `up`, el worktree debe tener los archivos
   locales del compose (el script de sync); si no, Docker crea directorios vacíos de root en su lugar.
5. **Después:** salud, las comprobaciones propias del cambio (por ejemplo `set`/`falta` de una
   variable, el `curl` esperado, un 429), el mismo hash de entorno (solo debe cambiar lo
   esperado) y que los demás contenedores no se hayan reiniciado.
6. **Si algo falla:** revierte lo que tocaste (el cambio del compose y vuelve a recrear),
   captura el log real y repórtalo; una migración aplicada no se revierte: se dice.
7. **Limpia:** apaga lo que levantaste tú (un Nuxt propio, un OPA local, stubs), no lo que
   ya corría; borra los datos de prueba que creaste y, una vez comprobado que todo
   funciona, cualquier archivo grande que hayas generado.

## 4. Qué entra en el informe y en el PR

- Informe final (Fase 7): bloque «Infraestructura tocada» con una fila por acción:
  qué servicio, qué se hizo (recreado, reconstruido, migrado), revisión antes y después si
  hubo migración, qué se comprobó y el resultado, cómo se revierte y si se borró el
  respaldo. Si no se tocó nada, no hay bloque.
- Body del PR (sección Verification): la prueba real con su resultado, sin umbrales ni
  secretos; y lo que NO se pudo probar y por qué.
- Si falta un permiso, un servicio o credenciales: `ESCALACION` con el motivo concreto.
