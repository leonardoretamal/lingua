# Perfil: <nombre del repo> (PLANTILLA para repos nuevos)

Cópiala a `profiles/<repo>.md` cuando un repo no tenga perfil. Primer párrafo: cómo se reconoce (el `origin` o el `pwd`). Si el repo dice algo más reciente, gana el repo y lo avisas. Se crea al terminar la primera corrida (Fase 7), con lo descubierto y verificado, nunca de memoria.

**Peso del prompt de cada líder:** el perfil viaja completo en el prompt de CADA líder (≈4 tokens por 16 caracteres). Lo que solo usa el orquestador (personas y canales, credenciales y protocolos de producción, caché de descubrimiento, tiempos, merges, cierre) va entre líneas `<!-- SOLO-ORQUESTADOR -->` y `<!-- /SOLO-ORQUESTADOR -->`, cada marcador en su propia línea: `armar-prompt-lider.py` quita esos bloques del prompt del líder y avisa de los KB ahorrados. Lo que el líder necesita para trabajar (ramas, commits, idioma, i18n, diseño, servicios locales, prueba en la app, verificación técnica, cierre) va sin marcar.

## Rama base y PR
- Rama base, idioma de commits y PR, asignado, revisores, labels (los reales: `gh label list`), plantilla.

## Personas y canal
- Quién administra producción, por qué canal se le escribe (WhatsApp, Discord...) y nombre para el informe.

## Herramientas y entorno
- Gestor de paquetes, venv o PATH que exigen los ganchos, secretos (Infisical u otro), comando de build y trampas conocidas (variables que cambian un build, directorios que Docker crea si falta un archivo).

## Infraestructura de dev
- Qué corre local, cómo se levanta un solo servicio, qué comando levanta todo y qué hace al terminar.

## Verificación en el navegador (lo que usa el probador, `references/verificador.md`)
- `viewport_movil`: `390x600` por defecto; el del repo si difiere. Es el viewport de la prueba móvil obligatoria y el que recibe el probador.
- `idiomas_largos`: los dos idiomas de texto más largo para las pruebas de layout en móvil (modales, botoneras, formularios). Se descubren del repo; `de` y `fr` donde existan.
- `build_verificacion`: comando y puerto para servir UN build de producción con el motor simulado (stub, fixtures o lo que use el CI), o `none` si el repo no lo tiene; con `none` el probador usa el servidor de desarrollo. El build lo levanta y lo apaga quien prueba, por PID.

## Caché de descubrimiento (reglas de tiempo C y D de `references/ritmo-y-eficiencia.md`)
- Huella: salida de `~/.claude/skills/orquestar/scripts/huella-descubrimiento.sh <checkout>` y fecha.
- `ci_minutos`: mediana de un PR completo en CI (últimos runs de PR). Si pasa de ~3, los líderes no esperan el CI y lo vigila el orquestador.
- `suite_local_s`: segundos de la suite completa en local, sin y con cobertura, y el comando de lo afectado (`vitest related`, `test:changed`, `nx affected`, ...). Si supera ~60 s sin cobertura, o `ci_minutos` pasa de ~5, el orquestador lo propone en «Optimización posterior» (regla global «la suite de tests es rápida y sin relleno»).
- Ganchos de git (pre-commit, pre-push) y si alguno corre el build.
- `propuesta_hooks`: qué se propone al dueño del repo cuando un gancho pesa de más (típico: typecheck solo cuando `staged_files` trae archivos de código, `vue-tsc` incremental, o `nx affected` desde el merge-base en vez de `HEAD~1`). La skill NO edita el `lefthook.yml` ni el `husky` del repo: la propuesta va en el informe final, y solo se abre un issue con orden expresa del usuario en esa corrida.
- `unidad_maxima_issues`: 4 por defecto. Un grupo con más issues se parte en tramos de hasta ese tope, líderes secuenciales sobre la misma rama (`references/tramos-y-traspaso.md`); con más de 6 se avisa al usuario y se sugiere dividir en PR, sin cambiar «un grupo = un PR».
- Modo de migraciones (automáticas, manuales o semiautomáticas) con la evidencia.
- Jobs de CI que corren en cada PR y los que no; si hay checks requeridos.
- Labels, personas, plantillas, documentos (rutas y tamaño; el índice se lee siempre completo, el resto por necesidad con declaración) y herramienta de navegador.

## Rutas críticas (`security-auditor` corre SIEMPRE en toda unidad; `references/checkpoints-y-puerta-pr.md` «Compuerta de cierre»)
- Rutas y temas donde el orquestador revisa el diff a fondo en la compuerta, además de los generales (auth, permisos, tenants, secretos, dinero, borrado/exportación de datos personales, exposición pública, migraciones, contratos externos). No deciden qué agentes corren: un perfil no puede apagar ni reducir la ronda de `security-auditor`, ni volver obligatorios `reviewer` o `tester` (solo el usuario los pide en la invocación). `i18n-checker` corre en esa ronda solo si el repo usa i18n y el diff toca i18n.

## Idiomas
- Los que soporta el repo y dónde viven sus locales (se descubren, no se asumen).
