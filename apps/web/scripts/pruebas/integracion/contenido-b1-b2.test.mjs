// Invariantes de contenido de B1 y B2 sobre los JSON reales de los seeds:
// reglas enlazadas, pruebas de nivel, cobertura de unidades, orden de lecciones
// y presentaciones completas. No usa base de datos, red ni reloj.

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

const raiz = fileURLToPath(new URL('../../../../../', import.meta.url))
const semillasLecciones = join(raiz, 'packages/db/seeds/lecciones')
const semillasGramatica = join(raiz, 'packages/db/seeds/gramatica')
const semillasCursos = join(raiz, 'packages/db/seeds/cursos')

const NIVELES = ['b1', 'b2']

// Reglas del índice que a propósito no tienen lección. Si aparece una huérfana
// fuera de esta lista, la prueba falla: una regla nueva sin lección o una lección
// borrada no pueden pasar inadvertidas.
const REGLAS_SIN_LECCION = new Map([
  [
    'b1-futuro-gess',
    'repite -겠- de a2-suposicion-gess; el índice la muestra como consulta y B1 ya la usa en sus textos',
  ],
  [
    'b1-suposicion-geot-gatda',
    'repite -것 같다 de a2-parece-geot-gata; queda como consulta del índice',
  ],
  ['b1-alternativa-geona', 'repite -거나 de a2-opcion-geona; queda como consulta del índice'],
])

function leerJsonDe(rutaAbsoluta) {
  return JSON.parse(readFileSync(rutaAbsoluta, 'utf8'))
}

function archivosDeLecciones(nivel) {
  return readdirSync(join(semillasLecciones, nivel))
    .filter((archivo) => archivo.endsWith('.json'))
    .sort()
    .map((archivo) => ({
      archivo: `packages/db/seeds/lecciones/${nivel}/${archivo}`,
      contenido: leerJsonDe(join(semillasLecciones, nivel, archivo)),
    }))
}

function archivosDeGramatica(nivel) {
  return readdirSync(join(semillasGramatica, nivel))
    .filter((archivo) => archivo.endsWith('.json'))
    .sort()
    .map((archivo) => ({
      archivo: `packages/db/seeds/gramatica/${nivel}/${archivo}`,
      contenido: leerJsonDe(join(semillasGramatica, nivel, archivo)),
    }))
}

function leerCurso(nivel) {
  return leerJsonDe(join(semillasCursos, `coreano-${nivel}.json`))
}

// Ítems evaluables de una lección: cada pregunta de un test o de una lectura
// cuenta uno, y cada ejercicio de producción cuenta uno. La prueba de nivel usa
// varios test-mixto y una lectura; medir solo la cantidad de ejercicios no
// refleja cuánto se evalúa.
function itemsEvaluables(leccion) {
  return leccion.ejercicios.reduce((total, ejercicio) => {
    const preguntas = ejercicio.payload?.preguntas

    return total + (Array.isArray(preguntas) ? preguntas.length : 1)
  }, 0)
}

for (const nivel of NIVELES) {
  const lecciones = archivosDeLecciones(nivel)
  const reglas = archivosDeGramatica(nivel)
  const slugsDeReglas = new Set(reglas.map((regla) => regla.contenido.slug))
  const curso = leerCurso(nivel)
  const unidadesDelCurso = new Set(curso.unidades.map((unidad) => unidad.slug))

  describir(`Reglas enlazadas de ${nivel.toUpperCase()}`)

  const reglasInexistentes = []

  for (const { archivo, contenido } of lecciones) {
    for (const leccion of contenido.lecciones) {
      if (leccion.reglaSlug && !slugsDeReglas.has(leccion.reglaSlug)) {
        reglasInexistentes.push(`${archivo} ${leccion.slug} -> ${leccion.reglaSlug}`)
      }
    }
  }

  for (const caso of reglasInexistentes) {
    console.log(`       regla inexistente: ${caso}`)
  }

  comprobar(
    reglasInexistentes.length === 0,
    `toda lección de ${nivel} con reglaSlug apunta a una regla que existe en gramatica/${nivel}`,
  )

  const reglasEnlazadas = new Set()
  let leccionesConRegla = 0
  let leccionesSinRegla = 0

  for (const { contenido } of lecciones) {
    for (const leccion of contenido.lecciones) {
      if (leccion.reglaSlug) {
        reglasEnlazadas.add(leccion.reglaSlug)
        leccionesConRegla += 1
      } else {
        leccionesSinRegla += 1
      }
    }
  }

  comprobar(
    leccionesConRegla > 0 && leccionesSinRegla > 0,
    `${nivel} mezcla lecciones con regla nueva (${leccionesConRegla}) y de práctica sin regla (${leccionesSinRegla})`,
  )

  const huerfanas = [...slugsDeReglas].filter((slug) => !reglasEnlazadas.has(slug))
  const noDocumentadas = huerfanas.filter((slug) => !REGLAS_SIN_LECCION.has(slug))

  for (const slug of huerfanas) {
    const motivo = REGLAS_SIN_LECCION.get(slug) ?? 'sin motivo documentado'
    console.log(`       regla sin lección: ${slug} (${motivo})`)
  }

  comprobar(
    noDocumentadas.length === 0,
    `cada regla de ${nivel} tiene al menos una lección que la enlaza, salvo las ${REGLAS_SIN_LECCION.size} excepciones documentadas`,
  )

  const excepcionesFueraDeLugar = [...REGLAS_SIN_LECCION.keys()].filter(
    (slug) => slug.startsWith(nivel === 'b1' ? 'b1-' : 'b2-') && !slugsDeReglas.has(slug),
  )

  comprobar(
    excepcionesFueraDeLugar.length === 0,
    `las excepciones documentadas de ${nivel} siguen existiendo como regla`,
  )

  const excepcionesYaEnlazadas = huerfanas.filter((slug) => REGLAS_SIN_LECCION.has(slug))

  for (const slug of excepcionesYaEnlazadas) {
    console.log(`       excepción documentada: ${slug}`)
  }

  for (const slug of [...REGLAS_SIN_LECCION.keys()].filter(
    (candidato) => candidato.startsWith(`${nivel}-`) && !huerfanas.includes(candidato),
  )) {
    console.log(`       aviso: la regla ${slug} ya tiene lección; quítala de REGLAS_SIN_LECCION`)
  }

  describir(`Prueba de nivel de ${nivel.toUpperCase()}`)

  const archivoPrueba = lecciones.find(({ archivo }) =>
    archivo.endsWith(`unidad-13-prueba-nivel-${nivel}.json`),
  )

  comprobar(Boolean(archivoPrueba), `existe unidad-13-prueba-nivel-${nivel}.json`)

  if (archivoPrueba) {
    const pruebas = archivoPrueba.contenido.lecciones.filter(
      (leccion) => leccion.tipo === 'prueba-nivel',
    )

    comprobarIgual(pruebas.length, 1, `la prueba de nivel de ${nivel} es una sola lección`)

    const prueba = pruebas[0]
    const items = prueba ? itemsEvaluables(prueba) : 0

    comprobar(
      prueba?.slug === `prueba-nivel-${nivel}` && prueba?.tipo === 'prueba-nivel',
      `la prueba de nivel de ${nivel} se llama prueba-nivel-${nivel} y es de tipo prueba-nivel`,
    )
    comprobar(
      items >= 10,
      `la prueba de nivel de ${nivel} evalúa al menos diez ítems (tiene ${items})`,
    )
    comprobar(
      (prueba?.ejercicios.length ?? 0) >= 5,
      `la prueba de nivel de ${nivel} mantiene al menos cinco ejercicios (tiene ${prueba?.ejercicios.length ?? 0})`,
    )

    const ultimaUnidad = [...curso.unidades].sort((a, b) => a.orden - b.orden).at(-1)

    comprobar(
      archivoPrueba.contenido.unidadSlug === ultimaUnidad?.slug,
      `la prueba de nivel de ${nivel} vive en la última unidad del curso (${ultimaUnidad?.slug})`,
    )

    const ordenesDeLaPrueba = archivoPrueba.contenido.lecciones.map((leccion) => leccion.orden)
    const maximoOrden = Math.max(...ordenesDeLaPrueba)

    comprobar(
      pruebas[0]?.orden === maximoOrden,
      `la prueba de nivel de ${nivel} es la última lección de su archivo (orden ${maximoOrden})`,
    )

    const unidadDeLaPrueba = curso.unidades.find(
      (unidad) => unidad.slug === archivoPrueba.contenido.unidadSlug,
    )

    comprobar(
      unidadDeLaPrueba?.orden === ultimaUnidad?.orden,
      `la unidad de la prueba de nivel de ${nivel} tiene el orden más alto del curso`,
    )
  }

  describir(`Unidades y orden de ${nivel.toUpperCase()}`)

  const unidadesConLecciones = new Set(
    lecciones.map(({ contenido }) => contenido.unidadSlug).filter(Boolean),
  )
  const unidadesSinLecciones = [...unidadesDelCurso].filter(
    (unidad) => !unidadesConLecciones.has(unidad),
  )

  for (const unidad of unidadesSinLecciones) {
    console.log(`       unidad sin lecciones: ${unidad}`)
  }

  comprobar(
    unidadesSinLecciones.length === 0,
    `cada unidad de coreano-${nivel} tiene al menos una lección (${unidadesDelCurso.size} unidades)`,
  )

  const unidadesInventadas = [...unidadesConLecciones].filter(
    (unidad) => !unidadesDelCurso.has(unidad),
  )

  for (const unidad of unidadesInventadas) {
    console.log(`       unidad fuera del curso: ${unidad}`)
  }

  comprobar(
    unidadesInventadas.length === 0,
    `todas las lecciones de ${nivel} usan una unidad declarada en coreano-${nivel}.json`,
  )

  const cursoSlugIncorrecto = lecciones.filter(
    ({ contenido }) => contenido.cursoSlug !== `coreano-${nivel}`,
  )

  comprobar(
    cursoSlugIncorrecto.length === 0,
    `todos los archivos de ${nivel} declaran cursoSlug coreano-${nivel}`,
  )

  const ordenesRepetidos = []

  for (const { archivo, contenido } of lecciones) {
    const ordenes = contenido.lecciones.map((leccion) => leccion.orden)
    const unicos = new Set(ordenes)

    if (unicos.size !== ordenes.length) {
      ordenesRepetidos.push(`${archivo} (${ordenes.join(', ')})`)
    }
  }

  for (const caso of ordenesRepetidos) {
    console.log(`       orden repetido: ${caso}`)
  }

  comprobar(
    ordenesRepetidos.length === 0,
    `los orden de lecciones no se repiten dentro de cada archivo de ${nivel}`,
  )

  describir(`Presentaciones de ${nivel.toUpperCase()}`)

  const presentacionesIncompletas = []
  let presentaciones = 0

  for (const { archivo, contenido } of lecciones) {
    for (const leccion of contenido.lecciones) {
      for (const ejercicio of leccion.ejercicios) {
        if (ejercicio.tipo !== 'presentacion') {
          continue
        }

        presentaciones += 1
        const { coreano, romanizacion, traduccion } = ejercicio.payload ?? {}

        if (!coreano || !romanizacion || !traduccion) {
          presentacionesIncompletas.push(`${archivo} ${leccion.slug} orden ${ejercicio.orden}`)
        }
      }
    }
  }

  for (const caso of presentacionesIncompletas) {
    console.log(`       presentación incompleta: ${caso}`)
  }

  comprobar(
    presentaciones > 0 && presentacionesIncompletas.length === 0,
    `las ${presentaciones} presentaciones de ${nivel} traen coreano, romanización y traducción`,
  )
}
