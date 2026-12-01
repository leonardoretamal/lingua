// Integridad de los seeds de A0 a C2 sin dependencias nuevas: cursos, gramática
// y lecciones cruzan entre sí (unidades, reglas, slugs, órdenes y pruebas de
// nivel). Se ejecuta con la eliminación de tipos de Node:
//
//   pnpm --filter @lingua/web test:seeds

import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const SEMILLAS = join(RAIZ, 'packages', 'db', 'seeds')

const NIVELES = ['a0', 'a1', 'a2', 'b1', 'b2', 'c1', 'c2']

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

// El alfabeto se enseña en /alfabeto y no dentro de una lección del curso, así
// que esa regla queda sin lección a propósito y no cuenta como huérfana.
const REGLAS_FUERA_DEL_CURSO = new Map([['a0', new Set(['sistema-hangul'])]])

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

// Ítems evaluables: cada pregunta de un test o de una lectura cuenta uno y cada
// ejercicio de producción cuenta uno. Contar solo ejercicios no mide cuánto se
// evalúa en una prueba de nivel.
function itemsEvaluables(leccion) {
  return leccion.ejercicios.reduce((total, ejercicio) => {
    const preguntas = ejercicio.payload?.preguntas

    return total + (Array.isArray(preguntas) ? preguntas.length : 1)
  }, 0)
}

for (const nivel of NIVELES) {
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
  const reglasEnlazadas = new Set()
  const leccionesDelNivel = []
  const ordenesPorUnidad = new Map()
  let total = 0

  for (const archivo of readdirSync(join(SEMILLAS, 'lecciones', nivel)).filter((nombre) =>
    nombre.endsWith('.json'),
  )) {
    const contenido = leerJson(join(SEMILLAS, 'lecciones', nivel, archivo))
    const ordenesDeLaUnidad = ordenesPorUnidad.get(contenido.unidadSlug) ?? []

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

      leccionesDelNivel.push({ archivo, unidadSlug: contenido.unidadSlug, leccion })
      ordenesDeLaUnidad.push(leccion.orden)

      if (leccion.reglaSlug && leccion.tipo !== 'chat' && leccion.tipo !== 'llamada') {
        reglasEnlazadas.add(leccion.reglaSlug)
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

    ordenesPorUnidad.set(contenido.unidadSlug, ordenesDeLaUnidad)
  }

  comprobar(total > 0, `lecciones ${nivel}: hay lecciones sembradas`)

  const huerfanas = [...reglas.keys()].filter(
    (slug) => !reglasEnlazadas.has(slug) && !REGLAS_FUERA_DEL_CURSO.get(nivel)?.has(slug),
  )

  for (const slug of huerfanas) {
    console.log(`       regla sin lección: ${slug}`)
  }

  comprobar(
    huerfanas.length === 0,
    `gramática ${nivel}: cada regla tiene una lección que la enlaza (${reglas.size} reglas)`,
  )

  const unidadesSinLecciones = [...unidades.keys()].filter((slug) => !ordenesPorUnidad.has(slug))

  for (const slug of unidadesSinLecciones) {
    console.log(`       unidad sin lecciones: ${slug}`)
  }

  comprobar(unidadesSinLecciones.length === 0, `${etiqueta}: cada unidad declarada tiene lecciones`)

  const unidadesNoContiguas = []

  for (const [slug, valores] of ordenesPorUnidad) {
    const ordenados = [...valores].sort((a, b) => a - b)
    const esperados = ordenados.map((_, indice) => indice + 1)

    if (JSON.stringify(ordenados) !== JSON.stringify(esperados)) {
      unidadesNoContiguas.push(`${slug} (${ordenados.join(', ')})`)
    }
  }

  for (const caso of unidadesNoContiguas) {
    console.log(`       orden de lecciones no contiguo: ${caso}`)
  }

  comprobar(
    unidadesNoContiguas.length === 0,
    `lecciones ${nivel}: el orden de una unidad es 1..N aunque reparta sus lecciones en varios archivos`,
  )

  const pruebas = leccionesDelNivel.filter(({ leccion }) => leccion.tipo === 'prueba-nivel')

  comprobar(pruebas.length === 1, `lecciones ${nivel}: hay una prueba de nivel`)

  if (pruebas.length === 1) {
    const prueba = pruebas[0].leccion
    const items = itemsEvaluables(prueba)
    const unidadDeLaPrueba = unidades.get(pruebas[0].unidadSlug)

    comprobar(
      prueba.ejercicios.length >= 3,
      `prueba de nivel ${nivel}: trae al menos tres ejercicios (tiene ${prueba.ejercicios.length})`,
    )
    comprobar(items >= 10, `prueba de nivel ${nivel}: evalúa al menos diez ítems (tiene ${items})`)
    comprobar(
      unidadDeLaPrueba?.orden === ordenMaximo,
      `prueba de nivel ${nivel}: vive en la última unidad del curso (${pruebas[0].unidadSlug})`,
    )
  }

  console.log(`OK    nivel ${esperado}: ${total} lecciones y ${reglas.size} reglas cruzadas`)
}

if (fallos > 0) {
  console.log(`${fallos} comprobaciones fallaron`)
  process.exit(1)
}

console.log('Seeds: todas las comprobaciones pasaron')
