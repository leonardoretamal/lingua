// Invariantes de las unidades nuevas de B2 (9 y 10), de sus reglas y de los
// menores de B1 que se integraron en la misma corrida. Cruza los JSON reales de
// packages/db/seeds; no usa base de datos, red ni reloj.

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

const raiz = fileURLToPath(new URL('../../../../../', import.meta.url))
const semillasLecciones = join(raiz, 'packages/db/seeds/lecciones')
const semillasGramatica = join(raiz, 'packages/db/seeds/gramatica')
const semillasCursos = join(raiz, 'packages/db/seeds/cursos')

const curso = JSON.parse(readFileSync(join(semillasCursos, 'coreano-b2.json'), 'utf8'))
const unidadesPorSlug = new Map(curso.unidades.map((unidad) => [unidad.slug, unidad]))
const unidadesPorOrden = new Map(curso.unidades.map((unidad) => [unidad.orden, unidad]))

function leerArchivoDeLecciones(nivel, archivo) {
  return JSON.parse(readFileSync(join(semillasLecciones, nivel, archivo), 'utf8'))
}

function leerArchivoDeGramatica(nivel, archivo) {
  return JSON.parse(readFileSync(join(semillasGramatica, nivel, archivo), 'utf8'))
}

function archivosDeLecciones(nivel) {
  return readdirSync(join(semillasLecciones, nivel))
    .filter((archivo) => archivo.endsWith('.json'))
    .sort()
}

function buscarLeccion(nivel, slug) {
  for (const archivo of archivosDeLecciones(nivel)) {
    const contenido = leerArchivoDeLecciones(nivel, archivo)
    const leccion = contenido.lecciones.find((candidata) => candidata.slug === slug)

    if (leccion) {
      return { archivo, contenido, leccion }
    }
  }

  return null
}

function reglasEnlazadas(nivel) {
  const enlaces = new Map()

  for (const archivo of archivosDeLecciones(nivel)) {
    const contenido = leerArchivoDeLecciones(nivel, archivo)

    for (const leccion of contenido.lecciones) {
      if (!leccion.reglaSlug) {
        continue
      }

      const lista = enlaces.get(leccion.reglaSlug) ?? []
      lista.push({ archivo, unidadSlug: contenido.unidadSlug, leccion })
      enlaces.set(leccion.reglaSlug, lista)
    }
  }

  return enlaces
}

function reglasDeGramatica(nivel) {
  const reglas = new Map()

  for (const archivo of readdirSync(join(semillasGramatica, nivel)).filter((nombre) =>
    nombre.endsWith('.json'),
  )) {
    const regla = leerArchivoDeGramatica(nivel, archivo)

    reglas.set(regla.slug, regla)
  }

  return reglas
}

describir('Unidades nuevas de B2')

for (const [orden, slug, prefijo] of [
  [9, 'consumo-y-compras', 'Unidad 9: Consumo y compras'],
  [10, 'sociedad-y-medio-ambiente', 'Unidad 10: Sociedad y medio ambiente'],
]) {
  const unidad = unidadesPorOrden.get(orden)

  comprobar(Boolean(unidad), `coreano-b2 declara la unidad de orden ${orden}`)
  comprobar(unidad?.slug === slug, `la unidad ${orden} tiene el slug ${slug}`)
  comprobar(unidad?.titulo === prefijo, `la unidad ${orden} conserva el título "${prefijo}"`)
  comprobar(
    unidad?.cefrLevel === 'B2' && unidad?.topikLevel === 4,
    `la unidad ${orden} es de nivel B2 y TOPIK 4`,
  )

  const archivoEstandar = `unidad-${orden}-${slug}.json`
  const contenido = leerArchivoDeLecciones('b2', archivoEstandar)

  comprobar(contenido.unidadSlug === slug, `${archivoEstandar} pertenece a la unidad ${slug}`)
  comprobarIgual(
    contenido.lecciones.filter((leccion) => leccion.tipo === 'estandar').length,
    3,
    `la unidad ${orden} trae tres lecciones estándar`,
  )
  comprobarIgual(
    contenido.lecciones.map((leccion) => leccion.orden),
    [1, 2, 3],
    `las lecciones de la unidad ${orden} van en orden 1, 2 y 3`,
  )
  comprobar(
    contenido.lecciones.every((leccion) => leccion.ejercicios.length === 14),
    `las tres lecciones de la unidad ${orden} tienen 14 ejercicios cada una`,
  )
  comprobar(
    contenido.lecciones.every((leccion) => leccion.reglaSlug?.startsWith('b2-')),
    `las tres lecciones de la unidad ${orden} enlazan una regla de B2`,
  )

  for (const tipo of ['chat', 'llamada']) {
    const archivo = `unidad-${orden}-${slug}-${tipo}.json`

    comprobar(
      archivosDeLecciones('b2').includes(archivo),
      `existe ${archivo} junto a las lecciones estándar`,
    )

    if (archivosDeLecciones('b2').includes(archivo)) {
      const lecciones = leerArchivoDeLecciones('b2', archivo).lecciones

      comprobar(
        lecciones.length > 0 && lecciones.every((leccion) => leccion.tipo === tipo),
        `${archivo} contiene solo lecciones de tipo ${tipo}`,
      )
    }
  }
}

describir('Títulos y archivos de B2')

const titulosDesalineados = curso.unidades.filter((unidad) =>
  unidad.orden === 100
    ? unidad.titulo !== 'Prueba de nivel B2'
    : !unidad.titulo.startsWith(`Unidad ${unidad.orden}: `),
)

for (const unidad of titulosDesalineados) {
  console.log(`       título desalineado: ${unidad.orden} ${unidad.titulo}`)
}

comprobar(
  titulosDesalineados.length === 0,
  'el título de cada unidad de coreano-b2 coincide con su orden',
)

const ordenesTematicos = curso.unidades
  .filter((unidad) => unidad.orden !== 100)
  .map((unidad) => unidad.orden)
  .sort((a, b) => a - b)

comprobarIgual(
  ordenesTematicos,
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
  'las unidades temáticas de B2 van de 1 a 14 sin huecos',
)
comprobar(
  curso.unidades.filter((unidad) => unidad.orden === 100).length === 1,
  'la prueba de nivel conserva el orden 100',
)

const archivosDeB2 = archivosDeLecciones('b2')
const prefijosIncorrectos = []

for (const archivo of archivosDeB2) {
  const numero = archivo.match(/^unidad-(\d+)-/)

  if (!numero) {
    continue
  }

  const contenido = leerArchivoDeLecciones('b2', archivo)
  const unidad = unidadesPorSlug.get(contenido.unidadSlug)

  if (!unidad) {
    prefijosIncorrectos.push(`${archivo} -> unidad inexistente ${contenido.unidadSlug}`)
    continue
  }

  // La prueba de nivel conserva su nombre histórico unidad-13 aunque su unidad
  // tenga orden 100. Es la única excepción al prefijo.
  if (unidad.orden === 100) {
    continue
  }

  if (Number(numero[1]) !== unidad.orden) {
    prefijosIncorrectos.push(`${archivo} -> ${contenido.unidadSlug} (orden ${unidad.orden})`)
  }
}

for (const caso of prefijosIncorrectos) {
  console.log(`       prefijo incorrecto: ${caso}`)
}

comprobar(
  prefijosIncorrectos.length === 0,
  'cada archivo de lección de B2 lleva el prefijo del orden de su unidad',
)

const unidadesSinLecciones = [...unidadesPorSlug.keys()].filter((slug) => {
  return !archivosDeB2.some((archivo) => leerArchivoDeLecciones('b2', archivo).unidadSlug === slug)
})

for (const slug of unidadesSinLecciones) {
  console.log(`       unidad sin lecciones: ${slug}`)
}

comprobar(
  unidadesSinLecciones.length === 0,
  'cada unidad de coreano-b2 tiene al menos un archivo de lecciones',
)

describir('Reglas de gramática de B2')

// Las reglas se leen por slug desde el mapa de gramatica/b2 y no por nombre de
// archivo: cada reorden del nivel renombra los archivos y el test debe seguir
// comprobando lo mismo sin cambiar.
const reglasDeB2 = reglasDeGramatica('b2')
const ordenesDeB2 = [...reglasDeB2.values()].map((regla) => regla.orden).sort((a, b) => a - b)

comprobarIgual(reglasDeB2.size, 33, 'B2 tiene 33 reglas de gramática')
comprobarIgual(
  ordenesDeB2,
  Array.from({ length: 33 }, (_, indice) => indice),
  'las 33 reglas de B2 tienen orden contiguo de 0 a 32',
)
comprobar(
  [...reglasDeB2.values()].every((regla) => regla.cefrLevel === 'B2'),
  'todas las reglas de gramática de B2 declaran cefrLevel B2',
)

const reglaTende = reglasDeB2.get('b2-suposicion-eul-tende')

comprobar(
  reglaTende?.cefrLevel === 'B2' && reglaTende?.orden === 19,
  'la regla b2-suposicion-eul-tende existe, es de B2 y tiene orden 19',
)

const leccionesQueEnsenanTende = reglasEnlazadas('b2').get('b2-suposicion-eul-tende') ?? []

comprobar(
  leccionesQueEnsenanTende.length > 0,
  'b2-suposicion-eul-tende tiene al menos una lección que la enlaza',
)

const leccionTende = buscarLeccion('b2', 'b2-consumo-3-presupuesto')

comprobar(Boolean(leccionTende), 'existe la lección b2-consumo-3-presupuesto')
comprobar(
  leccionTende?.leccion.reglaSlug === 'b2-suposicion-eul-tende',
  'b2-consumo-3-presupuesto es la lección que enseña b2-suposicion-eul-tende',
)
comprobar(
  leccionTende?.contenido.unidadSlug === 'consumo-y-compras',
  'b2-consumo-3-presupuesto vive en la unidad Consumo y compras',
)

if (leccionTende) {
  const tipos = new Set(leccionTende.leccion.ejercicios.map((ejercicio) => ejercicio.tipo))
  const menciones = JSON.stringify(leccionTende.leccion.ejercicios).split('텐데').length - 1
  const testMixto = leccionTende.leccion.ejercicios.find(
    (ejercicio) => ejercicio.tipo === 'test-mixto',
  )

  comprobar(
    leccionTende.leccion.ejercicios.length === 14,
    'b2-consumo-3-presupuesto mantiene sus 14 ejercicios',
  )
  comprobar(
    ['presentacion', 'completar-hueco', 'construir-oracion', 'detectar-error', 'test-mixto'].every(
      (tipo) => tipos.has(tipo),
    ),
    'b2-consumo-3-presupuesto practica -을 텐데 con presentación, huecos, oración, error y test',
  )
  comprobar(
    menciones >= 10,
    `los ejercicios de b2-consumo-3-presupuesto mencionan 텐데 al menos diez veces (${menciones})`,
  )
  comprobar(
    testMixto?.payload.preguntas.length >= 4,
    'el test-mixto de b2-consumo-3-presupuesto evalúa al menos cuatro preguntas',
  )
}

describir('Reglas nuevas de las unidades 9 y 10')

const REGLAS_NUEVAS = [
  ['b2-comparacion-e-bihaeseo', 17],
  ['b2-concesion-neundedo', 18],
  ['b2-suposicion-eul-tende', 19],
  ['b2-tendencia-pyeonida', 20],
  ['b2-pregunta-indirecta-neunji', 21],
  ['b2-honorifico-kkeseo', 22],
]
const enlacesDeB2 = reglasEnlazadas('b2')

for (const [slug, orden] of REGLAS_NUEVAS) {
  const enlaces = enlacesDeB2.get(slug) ?? []
  const unidad = enlaces[0] ? unidadesPorSlug.get(enlaces[0].unidadSlug) : undefined
  const regla = reglasDeB2.get(slug)

  comprobar(enlaces.length > 0, `la regla ${slug} tiene lección que la enseña`)
  comprobar(
    unidad?.orden === 9 || unidad?.orden === 10,
    `la regla ${slug} se enseña en las unidades 9 o 10`,
  )
  comprobar(
    regla?.orden === orden && regla?.cefrLevel === 'B2',
    `la regla ${slug} conserva el orden ${orden} del reorden de B2`,
  )
}

describir('Menores de B1')

const duracion = buscarLeccion('b1', 'b1-vacaciones-1-durante-cuanto')

comprobar(Boolean(duracion), 'existe b1-vacaciones-1-durante-cuanto')
comprobar(
  duracion ? JSON.stringify(duracion.leccion).includes('두 시간') : false,
  'b1-vacaciones-1-durante-cuanto enseña 두 시간',
)
comprobar(
  duracion ? JSON.stringify(duracion.leccion).includes('삼 개월') : false,
  'b1-vacaciones-1-durante-cuanto contrasta 삼 개월 con el número sino-coreano',
)
comprobar(
  duracion ? JSON.stringify(duracion.leccion).includes('이 년') : false,
  'b1-vacaciones-1-durante-cuanto enseña 이 년 para los años',
)

const arboles = buscarLeccion('b1', 'b1-casa-1-como-quisiera')

comprobar(Boolean(arboles), 'existe b1-casa-1-como-quisiera')
comprobar(
  arboles ? JSON.stringify(arboles.leccion).includes('한 그루') : false,
  'b1-casa-1-como-quisiera enseña el contador 그루 con 한 그루',
)

const ordinales = buscarLeccion('b1', 'b1-habitos-1-todos-los-dias')
const textoOrdinales = ordinales ? JSON.stringify(ordinales.leccion) : ''

comprobar(Boolean(ordinales), 'existe b1-habitos-1-todos-los-dias')
comprobar(
  ['첫째', '둘째', '셋째'].every((forma) => textoOrdinales.includes(forma)),
  'b1-habitos-1-todos-los-dias enseña 첫째, 둘째 y 셋째',
)

const pruebaB1 = leerArchivoDeLecciones('b1', 'unidad-13-prueba-nivel-b1.json')
const textoPruebaB1 = JSON.stringify(pruebaB1)
const bloqueDeMenores = pruebaB1.lecciones
  .flatMap((leccion) => leccion.ejercicios)
  .find((ejercicio) => JSON.stringify(ejercicio.payload?.instrucciones ?? '').includes('Bloque 5'))

comprobar(
  Boolean(bloqueDeMenores),
  'la prueba de nivel de B1 tiene un bloque 5 dedicado a los menores',
)

for (const forma of ['그루', '두 시간', '개월', '첫째', '요리하기는']) {
  comprobar(textoPruebaB1.includes(forma), `la prueba de nivel de B1 evalúa la forma ${forma}`)
}

comprobar(
  textoPruebaB1.includes('-기가 solo marca el sujeto'),
  'la prueba de nivel de B1 contrasta -기는 con -기가',
)
