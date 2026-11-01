# Perfil: <nombre del repo> (PLANTILLA para repos nuevos)

Cópiala a `profiles/<repo>.md` cuando un repo no tenga perfil. Primer párrafo: cómo se reconoce (el `origin` o el
`pwd`). Completa lo que se descubre en el repo; si el repo dice algo más reciente, gana el repo y lo avisas. Un perfil
nuevo se crea al terminar la primera corrida (Fase 7), con lo descubierto y verificado, nunca de memoria.

## Rama base y PR
- Rama base, idioma de commits y PR, asignado, revisores, labels (siempre los reales: `gh label list`), plantilla.

## Personas y canal
- Quién administra producción y por qué canal se le escribe (WhatsApp, Discord...), nombre para la bitácora.

## Herramientas y entorno
- Gestor de paquetes, venv o PATH que exigen los ganchos, secretos (Infisical u otro), comando de build, y trampas
  conocidas (variables que cambian un build, directorios que Docker crea si falta un archivo).

## Infraestructura de dev
- Qué corre local, cómo se levanta un solo servicio, qué comando levanta todo y qué hace al terminar.

## Caché de descubrimiento (reglas de tiempo C y D de SKILL.md)
- Huella: salida de `~/.claude/skills/orquestar/scripts/huella-descubrimiento.sh <checkout>` y la fecha.
- `ci_minutos`: duración típica de un PR completo en CI (mediana de los últimos runs de PR). Si es mayor que ~3, los
  líderes no esperan el CI y lo vigila el orquestador.
- Ganchos de git (pre-commit, pre-push) y si alguno corre el build.
- Modo de migraciones (automáticas, manuales o semiautomáticas) con la evidencia.
- Jobs de CI que corren en cada PR y los que no; si hay checks requeridos.
- Labels, personas, plantillas, documentos obligatorios (rutas y tamaño) y herramienta de navegador.

## Rutas críticas (`security-auditor` corre SIEMPRE en toda unidad; SKILL.md «Compuerta de cierre»)
- Rutas y temas donde el orquestador revisa el diff a fondo en la compuerta, además de los generales (auth, permisos, tenants,
  secretos, dinero, borrado/exportación de datos personales, exposición pública, migraciones, contratos externos). No deciden
  qué agentes corren; un perfil no puede apagar ni reducir la ronda de `security-auditor`, ni volver obligatorios `reviewer` o
  `tester` (solo el usuario los pide en la invocación; regla del 27-oct-2026).

## Idiomas
- Los que soporta el repo y dónde viven sus locales (se descubren, no se asumen).
