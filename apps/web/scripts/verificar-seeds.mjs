// Integridad de los seeds de A0, A1, A2, B1 y B2 sin dependencias nuevas:
// cursos, gramática y lecciones cruzan entre sí (unidades, reglas y slugs).
// Se ejecuta con la eliminación de tipos de Node:
//
//   pnpm --filter @lingua/web test:seeds

import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const SEMILLAS = join(RAIZ, 'packages', 'db', 'seeds')

const TIPOS_LECCION = new Set([
  'estandar',
  'prueba-nivel',
  'prueba-unidad',
  'gramatica',
  'chat',
  'llamada',
])
const TIPOS_EJERCICIO = new Set([
  'presentacion',
  'escuchar-elegir',
  'leer-elegir',
  'ordenar-palabras',
  'emparejar',
  'escribir-coreano',
  'completar-hueco',
  'pronunciar',
  'dictado',
  'conversacion',
  'test-mixto',
  'construir-oracion',
  'detectar-error',
  'lectura',
  'gramatica',
  'llamada',
  'highlighter',
  'true-false',
])

let fallos = 0

function comprobar(condicion, mensaje) {
  if (!condicion) {
    fallos += 1
    console.log(`FALLA: ${mensaje}`)
  } else {
    console.log(`OK    ${mensaje}`)
  }
}

function leerJson(ruta) {
  return JSON.parse(readFileSync(ruta, 'utf8'))
}

for (const nivel of ['a0', 'a1', 'a2', 'b1', 'b2']) {
  const esperado = nivel.toUpperCase()
  const curso = leerJson(join(SEMILLAS, 'cursos', `coreano-${nivel}.json`))
  const etiqueta = `curso coreano-${nivel}`

  comprobar(curso.slug === `coreano-${nivel}`, `${etiqueta}: el slug es coreano-${nivel}`)
  comprobar(curso.targetLevel === esperado, `${etiqueta}: el nivel es ${esperado}`)

  const ordenes = curso.unidades.map((unidad) => unidad.orden)

  comprobar(
    new Set(ordenes).size === ordenes.length,
    `${etiqueta}: el orden de unidades no se repite`,
  )
  comprobar(
    curso.unidades.every(
      (unidad) => unidad.cefrLevel === esperado && typeof unidad.slug === 'string',
    ),
    `${etiqueta}: todas las unidades son ${esperado}`,
  )

  const unidades = new Map(curso.unidades.map((unidad) => [unidad.slug, unidad]))
  const ordenMaximo = Math.max(...ordenes)

  comprobar(
    [...unidades.values()].some((unidad) => unidad.orden === ordenMaximo) && ordenMaximo > 10,
    `${etiqueta}: la unidad de prueba va al final`,
  )

  const reglas = new Map()

  for (const archivo of readdirSync(join(SEMILLAS, 'gramatica', nivel)).filter((nombre) =>
    nombre.endsWith('.json'),
  )) {
    const regla = leerJson(join(SEMILLAS, 'gramatica', nivel, archivo))

    reglas.set(regla.slug, regla)
    comprobar(
      regla.cefrLevel === esperado,
      `gramática ${nivel}/${regla.slug}: el nivel es ${esperado}`,
    )
    comprobar(
      Array.isArray(regla.ejemplos) &&
        regla.ejemplos.length >= 3 &&
        regla.ejemplos.length <= 5 &&
        regla.ejemplos.every((ejemplo) => ejemplo.coreano && ejemplo.traduccion),
      `gramática ${nivel}/${regla.slug}: trae 3 a 5 ejemplos con traducción`,
    )
    comprobar(
      typeof regla.comparacionEs === 'string' && regla.comparacionEs.length > 0,
      `gramática ${nivel}/${regla.slug}: trae comparación con el español`,
    )
  }

  comprobar(reglas.size > 0, `gramática ${nivel}: hay reglas sembradas`)

  const slugs = new Set()
  let total = 0
  let pruebas = 0

  for (const archivo of readdirSync(join(SEMILLAS, 'lecciones', nivel)).filter((nombre) =>
    nombre.endsWith('.json'),
  )) {
    const contenido = leerJson(join(SEMILLAS, 'lecciones', nivel, archivo))

    comprobar(
      contenido.cursoSlug === curso.slug,
      `lección ${nivel}/${archivo}: pertenece a ${curso.slug}`,
    )
    comprobar(
      unidades.has(contenido.unidadSlug),
      `lección ${nivel}/${archivo}: la unidad ${contenido.unidadSlug} existe`,
    )

    for (const leccion of contenido.lecciones) {
      total += 1
      comprobar(!slugs.has(leccion.slug), `lección ${leccion.slug}: el slug no se repite`)
      slugs.add(leccion.slug)
      comprobar(
        TIPOS_LECCION.has(leccion.tipo),
        `lección ${leccion.slug}: tipo ${leccion.tipo} válido`,
      )
      comprobar(
        Number.isInteger(leccion.dificultad) && leccion.dificultad >= 1 && leccion.dificultad <= 5,
        `lección ${leccion.slug}: dificultad entre 1 y 5`,
      )

      if (leccion.tipo === 'prueba-nivel') {
        pruebas += 1
      }

      if (leccion.reglaSlug && leccion.tipo !== 'chat' && leccion.tipo !== 'llamada') {
        comprobar(
          reglas.has(leccion.reglaSlug),
          `lección ${leccion.slug}: la regla ${leccion.reglaSlug} existe`,
        )
      }

      const ordenesEj = leccion.ejercicios.map((ejercicio) => ejercicio.orden)

      comprobar(
        JSON.stringify([...ordenesEj].sort((a, b) => a - b)) ===
          JSON.stringify(Array.from({ length: ordenesEj.length }, (_, i) => i + 1)),
        `lección ${leccion.slug}: el orden de ejercicios es correlativo`,
      )

      for (const ejercicio of leccion.ejercicios) {
        if (!TIPOS_EJERCICIO.has(ejercicio.tipo)) {
          comprobar(false, `lección ${leccion.slug}: tipo de ejercicio ${ejercicio.tipo} válido`)
        }

        if (typeof ejercicio.payload !== 'object' || ejercicio.payload === null) {
          comprobar(false, `lección ${leccion.slug}: el ejercicio ${ejercicio.orden} trae payload`)
        }
      }
    }
  }

  comprobar(total > 0, `lecciones ${nivel}: hay lecciones sembradas`)
  comprobar(pruebas === 1, `lecciones ${nivel}: hay una prueba de nivel`)
  console.log(`OK    nivel ${esperado}: ${total} lecciones y ${reglas.size} reglas cruzadas`)
}

if (fallos > 0) {
  console.log(`${fallos} comprobaciones fallaron`)
  process.exit(1)
}

console.log('Seeds: todas las comprobaciones pasaron')
