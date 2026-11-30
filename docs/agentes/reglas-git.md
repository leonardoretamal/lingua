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

Los ganchos del repositorio se cumplen siempre y nunca se saltan: ni `--no-verify`, ni variables para desactivarlos, ni editar su configuración.

- `pre-commit`: lint-staged (prettier sobre los archivos preparados), el typecheck y el lint de los paquetes afectados desde `HEAD` (`turbo run <tarea> --filter='...[HEAD]'`), el formato de los archivos preparados (`.husky/pre-commit` pasa solo los archivos preparados a `prettier --check`, y salta el paso si no hay) y `shellcheck bin/*`. Debe ser rápido. `shellcheck` requiere el binario instalado en la máquina; si falta, se instala antes de commitear.
- `pre-push`: `pnpm typecheck`, `pnpm lint`, `pnpm build` y `pnpm test`, siempre sobre todo el repositorio. Es el más lento.
- **El `pre-push` borra `.next` y `.turbo` al terminar**, para no dejar la caché del build ocupando espacio. El siguiente build arranca en frío y tarda más, y eso es esperado.

Si un gancho falla:

1. Se lee el error completo.
2. Si es código, se arregla.
3. Si es un requisito de entorno que falta (dependencias, una herramienta en el PATH), se prepara y se reintenta el mismo comando.
4. Si depende de la persona o el gancho está roto, se detiene, se reporta el error completo y se escala.

Nunca se lanza `pnpm build` a mano al terminar una tarea si un gancho ya lo corre. Si se corrió por algún motivo, se borran `.next` y `.turbo` para no dejar caché vieja.

## Integración continua

- En proyectos personales privados no se implementa CI en la nube, porque genera costos. La verificación es local con `pre-commit` y `pre-push`.
- Desde el 01/11/2026 Lingua no tiene workflow de GitHub Actions.
- Si en el futuro se retoma, debe correr solo en `pull_request` y nunca en cada push, y se advierte el costo antes de crearlo.
- Si el proyecto dejara de ser personal o pasara a ser público, el CI completo vuelve a tener sentido.

### Si el proyecto deja de ser personal

- Se implementa el pipeline completo en GitHub Actions o el sistema del repositorio.
- Catálogo de jobs según lo que aplique: lint, formato, build, shellcheck, docker lint, pruebas unitarias, pruebas por microservicio con matriz, integración, cobertura de seguridad, validación de configuración, claves de i18n y E2E.
- Acciones oficiales versionadas: `actions/checkout@v4`, `actions/setup-node@v4`, `actions/setup-python@v5`, `actions/setup-go@v5`, `actions/setup-java@v4`.
- Caché de dependencias, matrices y `continue-on-error` solo donde esté justificado.
- La espera de checks se hace con `gh pr checks --watch` o el equivalente.

## Plantillas

- Viven en `.github/`.
- `pull_request_template.md` con descripción, tipo de cambio, issue relacionada, cambios, cómo probar, checklist, evidencia visual, cobertura de tests, variables de entorno y notas de despliegue.
- `ISSUE_TEMPLATE/` con `bug.yml`, `feature.yml`, `task.yml` y `config.yml`.
- Las palabras clave de GitHub (`Closes`, `Fixes`, `Resolves`) se escriben en inglés.

## Duración de las pruebas

- Máximo aproximado de 5 minutos por suite o corrida de E2E.
- Si dura más, se investiga la causa: pruebas mal diseñadas, configuración ineficiente o un error real. Se resuelve la causa, no se amplía el tiempo.
- Sin esperas fijas. Ver `reglas-esperas.md`.
- Las pruebas de integración usan contenedores o mocks cuando corresponde, y los E2E corren en paralelo cuando el proyecto lo permite.

## Archivos que no se versionan

- `.env` y cualquier archivo con valores reales.
- `node_modules`, `.next`, `.turbo`, `public/sw.js` (lo genera el build) y los artefactos de Playwright.
- Los archivos de cobertura (`coverage/`, `.coverage`, `coverage.xml`).
