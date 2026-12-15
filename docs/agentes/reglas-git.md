# Reglas de Git y automatización

## Ramas

- La rama principal y única es `main`.
- No existen ramas de entorno (`dev`, `developer`, `staging`, `production`, `release/*`). Si alguna vez aparecen, son zona prohibida.
- **Prohibido crear ramas de entorno por iniciativa propia.** Si no hay rama de desarrollo, se trabaja sobre `main`.
- Para trabajo con issues, la convención es `<tipo>/<slug-corto>-issue-<n>`, con tipos `feat`, `fix`, `docs`, `chore`, `refactor`, `test` o `perf`.
- No se crean ramas sin autorización de la persona responsable.

## Qué puede hacer el agente

- `git add` de archivos específicos, inspección de historial y merges locales.
- **Prohibido commit, push, creación de pull request o merge definitivo en remoto de forma autónoma.**
- Los comandos que tocan producción requieren confirmación explícita y puntual.
- En modo autónomo, si la operación toca producción y no hay respuesta de la persona, no se ejecuta: queda pendiente y se registra en el informe.
- Antes de cualquier comando que toque una rama, un entorno o un despliegue, se confirma el destino. Si el destino es producción, se frena.
- Al concluir una fase, el reporte final incluye la secuencia exacta de comandos para copiar y pegar:

```
cd ~/dev/lingua
git status
git add .
git status
git commit -m "mensaje sugerido"
git status
git push
git status
git pull
git status
```

Si se trabajó en una rama, el cierre es `git checkout main`, `git merge <rama>`, `git push` y `git status`. La persona commitea y mergea manualmente desde VS Code.

## Ganchos de control

Los ganchos del repositorio se cumplen siempre y nunca se saltan: ni `--no-verify`, ni variables para desactivarlos, ni editar su configuración para evitar su ejecución.

### Activación condicional por tipo de archivo (implementada el 15/12/2026)

- `pre-commit`: corre `lint-staged` y, según el tipo de archivo preparado, `prettier --check`, el lint y el typecheck de los paquetes afectados desde `HEAD` (`turbo run <tarea> --filter='...[HEAD]'`), y `shellcheck` solo si hay archivos `.sh` o de `bin/` preparados. No corre tests ni build. Si no hay archivos preparados, termina sin hacer nada. `shellcheck` requiere el binario instalado; si falta, el gancho falla y se instala antes de commitear.
- `pre-push`: determina la rama destino (upstream configurado, si no `main` o `master`), intenta `git fetch --quiet` del remoto y usa el diff contra esa referencia; si no hay referencia remota, valida todo el repositorio. Según los archivos cambiados:
  - Solo documentación o imágenes: `prettier --check` sobre los archivos formateables; no corre typecheck, lint, tests ni build.
  - Código o configuración que afecta el código, o cambios en los propios ganchos (`.husky/`, `lefthook.yml`, `lint-staged.config.*`): `pnpm typecheck`, `pnpm lint`, `pnpm test` y `pnpm build`.
  - Infraestructura (Dockerfile, compose, YAML, Terraform): formato de los YAML y validaciones aplicables, sin tests.
  - Migraciones nuevas en `packages/db/migrations`: verifica que no se editen ni eliminen migraciones `.sql` ya existentes, que el nombre tenga el patrón `NNNN_descripcion.sql` y que el número sea posterior al último de la base. Las migraciones se validan como forward-only en producción o remoto; el rollback o la restauración solo se prueban en local.
  - Archivos `.env.example`: valida el formato `CLAVE=valor` y que las claves sensibles no tengan valores reales.
  - Archivos `.sh` o de `bin/`: `shellcheck`.
- **El `pre-push` borra `.next` y `.turbo` al terminar**, para no dejar la caché del build ocupando espacio. El siguiente build arranca en frío y tarda más, y eso es esperado.

Si un gancho falla:

1. Se lee el error completo.
2. Si es código, se arregla.
3. Si es un requisito de entorno que falta (dependencias, una herramienta en el PATH), se prepara y se reintenta el mismo comando.
4. Si depende de la persona o el gancho está roto, se detiene, se reporta el error completo y se escala.

Nunca se lanza `pnpm build` a mano al terminar una tarea si un gancho ya lo corre. Si se corrió por algún motivo, se borran `.next` y `.turbo` para no dejar caché vieja.

## Integración continua

- En proyectos personales privados no se implementa CI en la nube, porque genera costos. La verificación es local con `pre-commit` y `pre-push`.
- Desde el 01/11/2026 Lingua no tiene workflow de GitHub Actions. La guía externa pedía un pipeline mínimo de build y lint opcional en proyectos personales; el 15/12/2026 la persona responsable ratificó R1 y Lingua sigue sin CI en la nube.
- Si en el futuro se retoma, debe correr solo en `pull_request` y nunca en cada push, y se advierte el costo antes de crearlo.
- Si el proyecto dejara de ser personal o pasara a ser público, el CI completo vuelve a tener sentido.

### Si el proyecto deja de ser personal

- Se implementa el pipeline completo en GitHub Actions o el sistema del repositorio.
- Catálogo de jobs según lo que aplique: lint, formato, build, shellcheck, docker lint, pruebas unitarias, pruebas por microservicio con matriz, integración, cobertura de seguridad, validación de configuración y claves de i18n.
- Buenas prácticas: caché de dependencias en el `setup`, `strategy: matrix` para varios microservicios o versiones de lenguaje, sharding de tests pesados (`--shard=1/4` en Playwright o Jest) sin crear un job por archivo, `concurrency` con `cancel-in-progress: true`, y no crear un job por cada archivo de test (agrupar por tipo unit e integration).
- Migraciones destructivas: el PR que elimina tabla, columna o datos de forma irreversible lleva la etiqueta `breaking-migration`; el CI debe leerla y fallar si detecta un cambio destructivo sin la etiqueta.
- Acciones oficiales versionadas: `actions/checkout@v4`, `actions/setup-node@v4`, `actions/setup-python@v5`, `actions/setup-go@v5`, `actions/setup-java@v4`.
- Caché de dependencias, matrices y `continue-on-error` solo donde esté justificado.
- La espera de checks se hace con `gh pr checks --watch` o el equivalente.
- El CI es la red de seguridad final; no reemplaza los ganchos locales.

## Modo Auditoría de ganchos

Cuando se pide auditar el stack o los ganchos, el agente revisa y reporta sin modificar la configuración: qué ganchos existen, qué herramienta los gestiona, qué chequeos corren en cada uno, si tienen activación condicional por tipo de archivo o corren todo siempre, si el build de producción está en algún gancho y si el filtrado está replicado en CI. Al cerrar la auditoría pregunta con selector interactivo, con recomendación marcada por opción:

1. Si se mantienen los ganchos, se optimizan con activación condicional o se migra a lefthook o lint-staged.
2. Si el filtrado por tipo de archivo se replica también en CI.
3. Si se agregan a los ganchos la validación de migraciones forward-only y la de `.env.example`.
4. Si la validación de enlaces rotos corre en pre-push o se delega a CI.

Si el usuario no responde, se toma la opción recomendada y se registra la decisión con nota de que puede ajustarse.

## Plantillas

- Viven en `.github/`.
- `pull_request_template.md` con descripción, tipo de cambio, issue relacionada, cambios, cómo probar, checklist, evidencia visual, cobertura de tests, variables de entorno y notas de despliegue.
- `ISSUE_TEMPLATE/` con `bug.yml`, `feature.yml`, `task.yml` y `config.yml`.
- Las palabras clave de GitHub (`Closes`, `Fixes`, `Resolves`) se escriben en inglés.

## Duración de las pruebas

- Máximo aproximado de 5 minutos por suite.
- Si dura más, se investiga la causa: pruebas mal diseñadas, configuración ineficiente o un error real. Se resuelve la causa, no se amplía el tiempo.
- Sin esperas fijas. Ver `reglas-esperas.md`.
- Las pruebas de integración usan contenedores o mocks cuando corresponde. Los E2E por CLI se eliminaron el 15/12/2026 por decisión de la persona responsable; no se vuelven a configurar en un proyecto personal.
- Se prohíben los tests inestables (flaky): se corrigen o se eliminan, nunca se ignoran con reintentos. También se eliminan los tests triviales o duplicados que inflen la suite.
- Si el proyecto no tuviera tests unitarios o de integración, en un proyecto local es obligatorio implementarlos para el código nuevo.

## Push directo a la rama principal

- El filtrado por tipo de archivo funciona igual en `main` que en una rama de trabajo. Si se acumulan varios commits locales, el diff contra `origin/main` incluye todos los pendientes y la validación se vuelve más amplia.
- `main` despliega a producción en Vercel en cada push. Ese push cuenta como operación a producción: el agente no lo hace de forma autónoma y, si se pide, confirma la rama y el entorno y pide autorización explícita antes.
- Si `main` es compartido y otra persona pushea entre el último fetch y el push propio, un rechazo non-fast-forward se resuelve con rebase o merge local, sin tocar el gancho.

## Archivos que no se versionan

- `.env` y cualquier archivo con valores reales.
- `node_modules`, `.next`, `.turbo`, `public/sw.js` (lo genera el build) y los artefactos de Playwright.
- Los archivos de cobertura (`coverage/`, `.coverage`, `coverage.xml`).
