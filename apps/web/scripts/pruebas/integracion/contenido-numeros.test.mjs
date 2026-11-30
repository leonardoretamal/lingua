// Integración del contenido de números, hora, precios y fechas en los seeds.
// Cruza los JSON reales de packages/db/seeds para que una limpieza o un
// reordenamiento accidental de lo corregido en esta corrida rompa la suite.

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { comprobar, describir } from '../apoyo.mjs'

const raiz = fileURLToPath(new URL('../../../../../', import.meta.url))
const semillasLecciones = join(raiz, 'packages/db/seeds/lecciones')
const semillasGramatica = join(raiz, 'packages/db/seeds/gramatica')

function leerJsonDe(rutaAbsoluta) {
  return JSON.parse(readFileSync(rutaAbsoluta, 'utf8'))
}

function leerJson(rutaRelativa) {
  return leerJsonDe(join(raiz, rutaRelativa))
}

function leerLecciones(rutaRelativa) {
  return leerJson(rutaRelativa).lecciones
}

function buscarLeccion(rutaRelativa, slug, etiqueta) {
  const leccion = leerLecciones(rutaRelativa).find((candidata) => candidata.slug === slug)

  if (!leccion) {
    throw new Error(`no existe la lección ${slug} en ${etiqueta}`)
  }

  return leccion
}

function archivosDeUnidad(nivel, numeroUnidad) {
  const prefijo = `unidad-${numeroUnidad}-`
  return readdirSync(join(semillasLecciones, nivel))
    .filter((archivo) => archivo.startsWith(prefijo) && archivo.endsWith('.json'))
    .map((archivo) => `packages/db/seeds/lecciones/${nivel}/${archivo}`)
}

describir('Unidad de tiempo de A1')

comprobar(
  (() => {
    const lecciones = leerLecciones('packages/db/seeds/lecciones/a1/unidad-4-tiempo.json')
    const orden = new Map(lecciones.map((leccion) => [leccion.slug, leccion.orden]))
    const numeros = lecciones.find((leccion) => leccion.slug === 'numeros-1')

    if (!numeros) {
      throw new Error('no existe la lección numeros-1 en unidad-4-tiempo.json')
    }

    return (
      orden.get('numeros-1') === 1 &&
      orden.get('tiempo-1') === 2 &&
      orden.get('tiempo-2') === 3 &&
      orden.get('tiempo-y-clima-prueba') === 6 &&
      numeros.ejercicios.length === 14 &&
      numeros.reglaSlug === 'numeros-nativos-sino-coreanos'
    )
  })(),
  'numeros-1 abre la unidad con orden 1, 14 ejercicios y su regla; la prueba de unidad queda en orden 6',
)

comprobar(
  (() => {
    const numeros = buscarLeccion(
      'packages/db/seeds/lecciones/a1/unidad-4-tiempo.json',
      'numeros-1',
      'unidad-4-tiempo.json',
    )
    const tipos = new Set(numeros.ejercicios.map((ejercicio) => ejercicio.tipo))
    const obligatorios = [
      'presentacion',
      'escuchar-elegir',
      'leer-elegir',
      'emparejar',
      'escribir-coreano',
      'completar-hueco',
      'dictado',
      'pronunciar',
      'conversacion',
      'test-mixto',
    ]
    const faltantes = obligatorios.filter((tipo) => !tipos.has(tipo))

    if (faltantes.length > 0) {
      throw new Error(`a numeros-1 le faltan los tipos: ${faltantes.join(', ')}`)
    }

    const test = numeros.ejercicios.find((ejercicio) => ejercicio.tipo === 'test-mixto')

    if (!test) {
      throw new Error('numeros-1 no tiene test-mixto')
    }

    return test.payload.preguntas.length === 6
  })(),
  'numeros-1 cubre los diez tipos esperados y su test-mixto tiene 6 preguntas',
)

comprobar(
  (() => {
    const regla = leerJsonDe(join(semillasGramatica, 'a1/10-numeros-nativos-sino.json'))
    return regla.slug === 'numeros-nativos-sino-coreanos' && regla.cefrLevel === 'A1'
  })(),
  'la regla 10-numeros-nativos-sino.json existe con slug y nivel A1',
)

describir('Precios y compras de A1')

comprobar(
  (() => {
    const compras = buscarLeccion(
      'packages/db/seeds/lecciones/a1/unidad-7-compras.json',
      'compras-1',
      'unidad-7-compras.json',
    )
    const conPrecio = compras.ejercicios.some((ejercicio) => {
      const texto = JSON.stringify(ejercicio.payload)
      return texto.includes('원') && texto.includes('오천')
    })
    const test = compras.ejercicios.find((ejercicio) => ejercicio.tipo === 'test-mixto')

    if (!test) {
      throw new Error('compras-1 no tiene test-mixto')
    }

    const preguntaDePrecio = test.payload.preguntas.some((pregunta) =>
      JSON.stringify(pregunta).includes('원'),
    )

    return conPrecio && preguntaDePrecio
  })(),
  'compras-1 enseña 오천 원 y su test-mixto incluye una pregunta de precio',
)

describir('Lecturas de A1 y A2')

comprobar(
  (() => {
    const origen = buscarLeccion(
      'packages/db/seeds/lecciones/a1/unidad-5-finde.json',
      'finde-1',
      'unidad-5-finde.json',
    )
    const viaje = buscarLeccion(
      'packages/db/seeds/lecciones/a1/unidad-9-viajes.json',
      'viajes-1',
      'unidad-9-viajes.json',
    )

    const cuenta = (leccion) =>
      leccion.ejercicios
        .filter((ejercicio) => ejercicio.tipo === 'lectura')
        .map((ejercicio) => ejercicio.payload.preguntas.length)

    const enOrigen = cuenta(origen)
    const enViaje = cuenta(viaje)

    if (enOrigen.length === 0 || enViaje.length === 0) {
      throw new Error('falta el ejercicio lectura en finde-1 o en viajes-1')
    }

    return [...enOrigen, ...enViaje].every((total) => total === 2)
  })(),
  'finde-1 y viajes-1 traen lectura con 2 preguntas cada una',
)

comprobar(
  (() => {
    const sinLectura = []

    for (let unidad = 0; unidad <= 11; unidad += 1) {
      const archivos = archivosDeUnidad('a2', unidad)
      const lecturas = archivos.reduce((total, archivo) => {
        const lecciones = leerLecciones(archivo)
        return (
          total +
          lecciones.reduce(
            (suma, leccion) =>
              suma + leccion.ejercicios.filter((ejercicio) => ejercicio.tipo === 'lectura').length,
            0,
          )
        )
      }, 0)

      if (lecturas === 0) {
        sinLectura.push(unidad)
      }
    }

    if (sinLectura.length > 0) {
      throw new Error(`las unidades A2 sin lectura son: ${sinLectura.join(', ')}`)
    }

    return true
  })(),
  'las doce unidades temáticas de A2 tienen al menos una lectura',
)

describir('Escucha y habla de A0')

comprobar(
  (() => {
    const archivos = [
      'packages/db/seeds/lecciones/a0/unidad-7-reglas-pronunciacion.json',
      'packages/db/seeds/lecciones/a0/unidad-8-primeras-palabras.json',
    ]
    const conteo = { pronunciar: 0, dictado: 0 }

    for (const archivo of archivos) {
      for (const leccion of leerLecciones(archivo)) {
        for (const ejercicio of leccion.ejercicios) {
          if (ejercicio.tipo === 'pronunciar' || ejercicio.tipo === 'dictado') {
            conteo[ejercicio.tipo] += 1
          }
        }
      }
    }

    if (conteo.pronunciar < 2 || conteo.dictado < 1) {
      throw new Error(
        `A0 trae ${conteo.pronunciar} pronunciar y ${conteo.dictado} dictado en las unidades 7 y 8`,
      )
    }

    return true
  })(),
  'A0 suma al menos 2 pronunciar y 1 dictado entre las unidades 7 y 8',
)

describir('Prueba de nivel y contenido de A2')

comprobar(
  (() => {
    const prueba = leerLecciones('packages/db/seeds/lecciones/a1/unidad-99-prueba-nivel.json')
    const pruebas = prueba.flatMap((leccion) =>
      leccion.ejercicios.filter((ejercicio) => ejercicio.tipo === 'test-mixto'),
    )

    if (pruebas.length < 2) {
      throw new Error('la prueba de nivel A1 no tiene dos test-mixto')
    }

    const ids = (test) => test.payload.preguntas.map((pregunta) => pregunta.id)

    if (ids(pruebas[0]).includes('u24')) {
      throw new Error('u24 sigue en el primer test-mixto de la prueba de nivel')
    }

    return ids(pruebas[1]).includes('u24')
  })(),
  'la pregunta u24 de precio vive en el segundo test-mixto y no en el primero',
)

comprobar(
  (() => {
    const archivos = readdirSync(join(semillasLecciones, 'a2'))
      .filter((archivo) => archivo.endsWith('.json'))
      .map((archivo) => `packages/db/seeds/lecciones/a2/${archivo}`)

    const buscarPorSlug = (slug) => {
      for (const archivo of archivos) {
        const leccion = leerLecciones(archivo).find((candidata) => candidata.slug === slug)

        if (leccion) {
          return leccion
        }
      }

      throw new Error(`no existe la lección ${slug} en los seeds de A2`)
    }

    const aniversario = JSON.stringify(buscarPorSlug('a2-aniversario-2'))
    const casa = JSON.stringify(buscarPorSlug('a2-casa-1'))

    if (!aniversario.includes('시월 십일')) {
      throw new Error('a2-aniversario-2 no contiene la fecha 시월 십일')
    }

    return casa.includes('오십만 원')
  })(),
  'a2-aniversario-2 trae 시월 십일 y a2-casa-1 trae 오십만 원',
)

comprobar(
  (() => {
    const sugerencia = leerLecciones(
      'packages/db/seeds/lecciones/a1/unidad-5-sugerencia.json',
    ).find((leccion) => leccion.slug === 'a1-gramatica-sugerencia-eulkkayo')

    if (!sugerencia) {
      throw new Error('no existe a1-gramatica-sugerencia-eulkkayo en unidad-5-sugerencia.json')
    }

    return sugerencia.tipo === 'gramatica' && sugerencia.reglaSlug === 'sugerencia-eulkkayo'
  })(),
  'la lección a1-gramatica-sugerencia-eulkkayo es de tipo gramatica y enlaza su regla',
)
