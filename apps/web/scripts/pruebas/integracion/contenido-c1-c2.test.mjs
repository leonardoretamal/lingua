// Invariantes de contenido de C1 y C2 sobre los JSON reales de los seeds:
// reglas enlazadas sin huérfanas, orden de reglas contiguo, prueba de nivel,
// unidades con su orden y gramática de un nivel superior adelantada. No usa
// base de datos, red ni reloj.

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

const raiz = fileURLToPath(new URL('../../../../../', import.meta.url))
const semillasLecciones = join(raiz, 'packages/db/seeds/lecciones')
const semillasGramatica = join(raiz, 'packages/db/seeds/gramatica')
const semillasCursos = join(raiz, 'packages/db/seeds/cursos')

const NIVELES = ['c1', 'c2']

// Formas que solo se enseñan en C2. Se buscan dentro del JSON de cada lección
// de C1 para que un uso adelantado rompa la suite.
const FORMAS_SOLO_C2 = [
  '척하',
  '마련',
  '십상',
  '나름',
  '지경',
  '따름이',
  '고 말았',
  '더니',
  '리라',
  '노라',
  '도다',
  '야말로',
  '이라야',
  '셈이',
  '여겨지',
  '간주되',
  '평가되',
  '알려져',
  '조차',
  '마저',
  '뿐이',
  '는 데가',
  '둥 마는',
]

// Una lección puede citar una forma de C2 para contrastarla, pero solo si se
// declara en EXCEPCIONES_POR_NIVEL con su slug. Hoy no hay ninguna: la auditoría
// de C1 sustituyó todas las formas de C2 por formas ya enseñadas.

function leerJsonDe(rutaAbsoluta) {
  return JSON.parse(readFileSync(rutaAbsoluta, 'utf8'))
}

function archivosDeLecciones(nivel) {
  return readdirSync(join(semillasLecciones, nivel))
    .filter((archivo) => archivo.endsWith('.json'))
    .sort()
    .map((archivo) => ({
      archivo,
      contenido: leerJsonDe(join(semillasLecciones, nivel, archivo)),
    }))
}

function archivosDeGramatica(nivel) {
  return readdirSync(join(semillasGramatica, nivel))
    .filter((archivo) => archivo.endsWith('.json'))
    .sort()
    .map((archivo) => ({
      archivo,
      contenido: leerJsonDe(join(semillasGramatica, nivel, archivo)),
    }))
}

function leerCurso(nivel) {
  return leerJsonDe(join(semillasCursos, `coreano-${nivel}.json`))
}

// Cada pregunta de un test o de una lectura cuenta uno; cada ejercicio de
// producción cuenta uno. Contar solo ejercicios subestima la prueba de nivel.
function itemsEvaluables(leccion) {
  return leccion.ejercicios.reduce((total, ejercicio) => {
    const preguntas = ejercicio.payload?.preguntas

    return total + (Array.isArray(preguntas) ? preguntas.length : 1)
  }, 0)
}

for (const nivel of NIVELES) {
  const etiqueta = nivel.toUpperCase()
  const lecciones = archivosDeLecciones(nivel)
  const reglas = archivosDeGramatica(nivel)
  const slugsDeReglas = new Set(reglas.map((regla) => regla.contenido.slug))
  const curso = leerCurso(nivel)
  const unidadesDelCurso = new Map(curso.unidades.map((unidad) => [unidad.slug, unidad]))
  const ultimaUnidad = [...curso.unidades].sort((a, b) => b.orden - a.orden)[0]
  let totalEjercicios = 0

  for (const { contenido } of lecciones) {
    for (const leccion of contenido.lecciones) {
      totalEjercicios += leccion.ejercicios.length
    }
  }

  console.log(
    `       ${etiqueta}: ${lecciones.length} archivos, ${lecciones.reduce(
      (total, { contenido }) => total + contenido.lecciones.length,
      0,
    )} lecciones, ${totalEjercicios} ejercicios y ${reglas.length} reglas`,
  )

  describir(`Reglas enlazadas de ${etiqueta}`)

  const reglasInexistentes = []
  const reglasDeOtroNivel = []

  for (const { archivo, contenido } of lecciones) {
    for (const leccion of contenido.lecciones) {
      if (!leccion.reglaSlug) {
        continue
      }

      if (!slugsDeReglas.has(leccion.reglaSlug)) {
        reglasInexistentes.push(`${archivo} ${leccion.slug} -> ${leccion.reglaSlug}`)
      }

      if (!leccion.reglaSlug.startsWith(`${nivel}-`)) {
        reglasDeOtroNivel.push(`${archivo} ${leccion.slug} -> ${leccion.reglaSlug}`)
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

  for (const caso of reglasDeOtroNivel) {
    console.log(`       regla de otro nivel: ${caso}`)
  }

  comprobar(
    reglasDeOtroNivel.length === 0,
    `ninguna lección de ${nivel} enlaza una regla de otro nivel`,
  )

  const reglasEnlazadas = new Set()
  const reglasEnLaPrueba = new Set()
  const reglasEnTematicas = new Set()
  let leccionesConRegla = 0
  let leccionesSinRegla = 0

  for (const { contenido } of lecciones) {
    const esUnidadDePrueba = contenido.unidadSlug === ultimaUnidad.slug

    for (const leccion of contenido.lecciones) {
      if (!leccion.reglaSlug) {
        leccionesSinRegla += 1
        continue
      }

      leccionesConRegla += 1
      reglasEnlazadas.add(leccion.reglaSlug)

      if (esUnidadDePrueba) {
        reglasEnLaPrueba.add(leccion.reglaSlug)
      } else {
        reglasEnTematicas.add(leccion.reglaSlug)
      }
    }
  }

  comprobar(
    leccionesConRegla > 0 && leccionesSinRegla > 0,
    `${nivel} mezcla lecciones con regla nueva (${leccionesConRegla}) y de práctica sin regla (${leccionesSinRegla})`,
  )

  const huerfanas = [...slugsDeReglas].filter((slug) => !reglasEnlazadas.has(slug))

  for (const slug of huerfanas) {
    console.log(`       regla sin lección: ${slug}`)
  }

  comprobar(
    huerfanas.length === 0,
    `cada regla de ${nivel} tiene al menos una lección que la enlaza, sin excepciones`,
  )

  const soloEnLaPrueba = [...reglasEnLaPrueba].filter((slug) => !reglasEnTematicas.has(slug))

  for (const slug of soloEnLaPrueba) {
    console.log(`       regla solo en la prueba de nivel: ${slug}`)
  }

  comprobar(
    soloEnLaPrueba.length === 0,
    `toda regla de ${nivel} se enseña en una unidad temática y no solo en la prueba de nivel`,
  )

  describir(`Orden de las reglas de ${etiqueta}`)

  const ordenes = reglas.map((regla) => regla.contenido.orden).sort((a, b) => a - b)
  const esperados = ordenes.map((_, indice) => indice)

  comprobarIgual(
    ordenes,
    esperados,
    `las ${reglas.length} reglas de ${nivel} tienen orden contiguo de 0 a ${reglas.length - 1}`,
  )
  comprobar(
    new Set(ordenes).size === ordenes.length,
    `el orden de las reglas de ${nivel} no se repite`,
  )
  comprobar(reglas.length >= 25, `el nivel ${nivel} conserva al menos 25 reglas (${reglas.length})`)

  describir(`Prueba de nivel de ${etiqueta}`)

  const archivoPrueba = lecciones.find(
    (candidato) => candidato.contenido.unidadSlug === ultimaUnidad.slug,
  )

  comprobar(Boolean(archivoPrueba), `existe un archivo con las lecciones de ${ultimaUnidad.slug}`)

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
      (prueba?.ejercicios.length ?? 0) >= 5,
      `la prueba de nivel de ${nivel} mantiene al menos cinco ejercicios (tiene ${prueba?.ejercicios.length ?? 0})`,
    )
    comprobar(
      items >= 30,
      `la prueba de nivel de ${nivel} evalúa al menos treinta ítems (tiene ${items})`,
    )
    comprobar(
      (prueba?.ejercicios ?? []).some((ejercicio) => ejercicio.tipo === 'lectura') ||
        (prueba?.ejercicios ?? []).some((ejercicio) => ejercicio.payload?.texto),
      `la prueba de nivel de ${nivel} incluye una lectura`,
    )
    comprobar(
      (prueba?.ejercicios ?? []).some((ejercicio) => ejercicio.tipo === 'test-mixto'),
      `la prueba de nivel de ${nivel} incluye preguntas de test-mixto`,
    )

    if (prueba?.reglaSlug) {
      comprobar(
        slugsDeReglas.has(prueba.reglaSlug),
        `la regla ${prueba.reglaSlug} de la prueba de nivel de ${nivel} existe`,
      )
    }

    comprobar(
      archivoPrueba.contenido.unidadSlug === ultimaUnidad.slug,
      `la prueba de nivel de ${nivel} vive en la última unidad del curso (${ultimaUnidad.slug})`,
    )

    const ordenesDeLaPrueba = archivoPrueba.contenido.lecciones.map((leccion) => leccion.orden)
    const maximoOrden = Math.max(...ordenesDeLaPrueba)

    comprobar(
      prueba?.orden === maximoOrden,
      `la prueba de nivel de ${nivel} es la última lección de su archivo (orden ${maximoOrden})`,
    )
  }

  describir(`Unidades y archivos de ${etiqueta}`)

  const ordenesPorUnidad = new Map()

  for (const { archivo, contenido } of lecciones) {
    const numeroDeArchivo = archivo.match(/^unidad-(\d+)-/)
    const unidad = unidadesDelCurso.get(contenido.unidadSlug)
    const esPrueba = contenido.unidadSlug === ultimaUnidad.slug

    comprobar(Boolean(unidad), `${archivo} declara una unidad que existe en coreano-${nivel}.json`)

    if (unidad && numeroDeArchivo && !esPrueba) {
      comprobar(
        unidad.orden === Number(numeroDeArchivo[1]),
        `${archivo} lleva el prefijo de su unidad (orden ${unidad.orden})`,
      )
    }

    comprobar(
      contenido.cursoSlug === `coreano-${nivel}`,
      `${archivo} declara cursoSlug coreano-${nivel}`,
    )

    const acumulado = ordenesPorUnidad.get(contenido.unidadSlug) ?? []

    for (const leccion of contenido.lecciones) {
      acumulado.push(leccion.orden)
    }

    ordenesPorUnidad.set(contenido.unidadSlug, acumulado)
  }

  const unidadesSinLecciones = [...unidadesDelCurso.keys()].filter(
    (slug) => !ordenesPorUnidad.has(slug),
  )

  for (const slug of unidadesSinLecciones) {
    console.log(`       unidad sin lecciones: ${slug}`)
  }

  comprobar(
    unidadesSinLecciones.length === 0,
    `cada unidad de coreano-${nivel} tiene al menos una lección`,
  )

  const unidadesNoContiguas = []

  for (const [slug, valores] of ordenesPorUnidad) {
    const ordenados = [...valores].sort((a, b) => a - b)
    const correlativos = ordenados.map((_, indice) => indice + 1)

    if (JSON.stringify(ordenados) !== JSON.stringify(correlativos)) {
      unidadesNoContiguas.push(`${slug} (${ordenados.join(', ')})`)
    }
  }

  for (const caso of unidadesNoContiguas) {
    console.log(`       orden no contiguo: ${caso}`)
  }

  comprobar(
    unidadesNoContiguas.length === 0,
    `en ${nivel} el orden de las lecciones de cada unidad es 1..N aunque se reparta en varios archivos`,
  )

  const titulosDesalineados = curso.unidades.filter((unidad) => {
    if (unidad.orden === 100) {
      return unidad.titulo !== `Prueba de nivel ${etiqueta}`
    }

    return !unidad.titulo.startsWith(`Unidad ${unidad.orden}: `)
  })

  for (const unidad of titulosDesalineados) {
    console.log(`       título desalineado: ${unidad.orden} ${unidad.titulo}`)
  }

  comprobar(
    titulosDesalineados.length === 0,
    `los títulos de las unidades de coreano-${nivel} coinciden con su orden`,
  )

  describir(`Presentaciones de ${etiqueta}`)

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

describir('Gramática de un nivel superior')

// C1 no puede adelantar formas de C2. C2 es el último nivel del curso, así que
// su lista queda vacía a propósito y la comprobación lo deja dicho.
const FORMAS_PROHIBIDAS = new Map([['c1', FORMAS_SOLO_C2]])
const NIVEL_SUPERIOR = new Map([['c1', 'C2']])

// Una lección puede citar una forma de C2 para contrastarla, pero solo si se
// declara aquí con su slug. Hoy no hay ninguna: la auditoría de C1 sustituyó
// todas las formas de C2 por formas ya enseñadas.
const EXCEPCIONES_POR_NIVEL = new Map([
  ['c1', new Map()],
  ['c2', new Map()],
])

for (const nivel of NIVELES) {
  const etiqueta = nivel.toUpperCase()
  const prohibidas = FORMAS_PROHIBIDAS.get(nivel) ?? []
  const excepciones = EXCEPCIONES_POR_NIVEL.get(nivel) ?? new Map()
  const lecciones = archivosDeLecciones(nivel)
  const usos = []
  let escaneadas = 0

  for (const { archivo, contenido } of lecciones) {
    for (const leccion of contenido.lecciones) {
      escaneadas += 1
      const texto = JSON.stringify(leccion)
      const permitidas = excepciones.get(leccion.slug) ?? new Set()

      for (const forma of prohibidas) {
        if (texto.includes(forma) && !permitidas.has(forma)) {
          usos.push(`${archivo} ${leccion.slug}: ${forma}`)
        }
      }
    }
  }

  for (const caso of usos) {
    console.log(`       forma de ${etiqueta} adelantada: ${caso}`)
  }

  comprobar(
    escaneadas > 0 && usos.length === 0,
    prohibidas.length > 0
      ? `ninguna de las ${escaneadas} lecciones de ${nivel} usa una forma que solo se enseña en ${NIVEL_SUPERIOR.get(nivel)}`
      : `${etiqueta} es el último nivel y no tiene formas superiores que comprobar (${escaneadas} lecciones)`,
  )

  const slugsDelNivel = new Set(
    lecciones.flatMap(({ contenido }) => contenido.lecciones.map((leccion) => leccion.slug)),
  )
  const excepcionesInexistentes = [...excepciones.keys()].filter((slug) => !slugsDelNivel.has(slug))

  for (const slug of excepcionesInexistentes) {
    console.log(`       excepción sin lección: ${slug}`)
  }

  comprobar(
    excepcionesInexistentes.length === 0,
    `cada excepción declarada para ${nivel} apunta a una lección que existe`,
  )
}

const formasPresentesEnC2 = new Set()
const leccionesDeC2 = archivosDeLecciones('c2')

for (const { contenido } of leccionesDeC2) {
  for (const leccion of contenido.lecciones) {
    const texto = JSON.stringify(leccion)

    for (const forma of FORMAS_SOLO_C2) {
      if (texto.includes(forma)) {
        formasPresentesEnC2.add(forma)
      }
    }
  }
}

comprobar(
  formasPresentesEnC2.size >= 3,
  `la lista de formas de C2 no está vacía en el contenido real (C2 usa ${formasPresentesEnC2.size} de ${FORMAS_SOLO_C2.length})`,
)

comprobar(
  leccionesDeC2.every(({ contenido }) =>
    contenido.lecciones.every(
      (leccion) => !leccion.reglaSlug || leccion.reglaSlug.startsWith('c2-'),
    ),
  ),
  'C2 es el último nivel y sus lecciones no enlazan reglas de otro nivel (no hay nivel superior)',
)
