import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

import { z } from 'zod'

import { esquemaLeccionesContenido } from './validacion/contenido'

const RUTA_LECCIONES = fileURLToPath(new URL('../seeds/lecciones', import.meta.url))

const NIVELES_VALIDOS = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const
type Nivel = (typeof NIVELES_VALIDOS)[number]

type LeccionesContenido = z.infer<typeof esquemaLeccionesContenido>
type LeccionContenido = LeccionesContenido['lecciones'][number]
type EjercicioContenido = LeccionContenido['ejercicios'][number]

const CAMPOS_SIN_ESPACIOS = new Set(['coreano', 'oracionCorrecta', 'texto', 'oracionConHueco'])

interface Hallazgo {
  archivo: string
  mensaje: string
}

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

function esTextoNoVacio(valor: unknown): valor is string {
  return typeof valor === 'string' && valor.trim().length > 0
}

function normalizarTexto(valor: string): string {
  return valor.trim().replace(/\s+/g, ' ').toLowerCase()
}

const PALABRAS_VACIAS = new Set([
  'el',
  'la',
  'los',
  'las',
  'un',
  'una',
  'de',
  'del',
  'que',
  'y',
  'o',
  'a',
  'en',
  'es',
  'son',
  'por',
  'para',
  'con',
  'se',
  'lo',
  'al',
  'mi',
  'tu',
  'su',
  'no',
  'si',
  'muy',
  'the',
  'and',
  'you',
  'are',
])

function tokensSignificativos(texto: string): string[] {
  const encontrados = texto.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []

  return encontrados.filter((token) => token.length > 1 && !PALABRAS_VACIAS.has(token))
}

function contieneHangul(texto: string): boolean {
  return /\p{Script=Hangul}/u.test(texto)
}

// Presupuesto de duracion por nivel, en minutos. Es un rango amplio para no
// castigar lecciones legitimamente mas largas, pero detecta un presupuesto
// absurdo o desincronizado con la cantidad de ejercicios.
const DURACION_POR_NIVEL: Record<Nivel, [number, number]> = {
  A0: [2, 6],
  A1: [3, 8],
  A2: [4, 9],
  B1: [4, 10],
  B2: [4, 10],
  C1: [4, 12],
  C2: [4, 12],
}

// En A1 la especificacion pide chunks de 2 a 4 palabras y frases cortas; una
// oracion de mas de 6 palabras ya es contenido de A2.
const MAX_PALABRAS_A1 = 6

// La conversacion libre de las lecciones se limita a 3 respuestas en todos los
// niveles. El tope duro vive en el codigo del cliente; el contenido no debe
// declarar un minimo mayor.
const MAX_INTERCAMBIOS_CONVERSACION = 3

function textosDeEjercicio(tipo: string, payload: unknown): string[] {
  if (tipo === 'lectura') {
    return []
  }

  const encontrados: string[] = []

  const recorrer = (valor: unknown, clave: string | null): void => {
    if (typeof valor === 'string') {
      if (
        clave !== null &&
        ['coreano', 'texto', 'oracionCorrecta', 'oracionConHueco', 'respuesta'].includes(clave) &&
        contieneHangul(valor)
      ) {
        encontrados.push(valor)
      }
      return
    }

    if (Array.isArray(valor)) {
      valor.forEach((elemento) => recorrer(elemento, clave))
      return
    }

    if (!esRegistro(valor)) {
      return
    }

    for (const [subclave, subvalor] of Object.entries(valor)) {
      recorrer(subvalor, subclave)
    }
  }

  recorrer(payload, null)

  return encontrados
}

function esNivel(valor: string): valor is Nivel {
  return (NIVELES_VALIDOS as readonly string[]).includes(valor)
}

function mensajeDeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function nivelesDelFiltro(): Set<Nivel> | null {
  const argumentos = process.argv.slice(2)
  const indice = argumentos.findIndex(
    (argumento) => argumento === '--nivel' || argumento.startsWith('--nivel='),
  )

  let valor = process.env.NIVELES

  if (indice >= 0) {
    const argumento = argumentos[indice]

    if (argumento === undefined) {
      throw new Error('Falta el valor de --nivel')
    }

    if (argumento === '--nivel') {
      valor = argumentos[indice + 1]

      if (!valor || valor.startsWith('--')) {
        throw new Error('Falta el valor de --nivel, por ejemplo --nivel A0,A1')
      }
    } else {
      valor = argumento.slice('--nivel='.length)
    }
  }

  if (!valor || valor.trim().length === 0) {
    return null
  }

  const seleccionados = new Set<Nivel>()
  const invalidos: string[] = []

  for (const parte of valor.split(',')) {
    const nivel = parte.trim().toUpperCase()

    if (nivel.length === 0) {
      continue
    }

    if (esNivel(nivel)) {
      seleccionados.add(nivel)
    } else {
      invalidos.push(parte.trim())
    }
  }

  if (invalidos.length > 0) {
    throw new Error(`Niveles no válidos: ${invalidos.join(', ')}. Usa A0, A1, A2, B1, B2, C1 o C2`)
  }

  if (seleccionados.size === 0) {
    throw new Error('El filtro de niveles quedó vacío')
  }

  return seleccionados
}

function archivosDeNivel(nivel: Nivel): { nivel: Nivel; ruta: string }[] {
  const rutaNivel = join(RUTA_LECCIONES, nivel.toLowerCase())

  if (!existsSync(rutaNivel)) {
    return []
  }

  return readdirSync(rutaNivel)
    .filter((nombre) => nombre.endsWith('.json'))
    .sort()
    .map((nombre) => ({ nivel, ruta: join(rutaNivel, nombre) }))
}

function rutaVisible(ruta: string): string {
  return join('seeds/lecciones', relative(RUTA_LECCIONES, ruta))
}

function leccionesCrudas(contenido: unknown): unknown[] | null {
  if (!esRegistro(contenido) || !Array.isArray(contenido.lecciones)) {
    return null
  }

  return contenido.lecciones
}

function slugDeLeccionCruda(lecciones: unknown[] | null, indice: number): string | null {
  const leccion = lecciones?.[indice]

  if (!esRegistro(leccion) || typeof leccion.slug !== 'string') {
    return null
  }

  return leccion.slug
}

function ejerciciosCrudos(leccion: unknown): unknown[] {
  if (!esRegistro(leccion) || !Array.isArray(leccion.ejercicios)) {
    return []
  }

  return leccion.ejercicios
}

function payloadCrudo(ejercicio: unknown): unknown {
  if (!esRegistro(ejercicio)) {
    return undefined
  }

  return ejercicio.payload
}

function buscarCamposConEspacios(valor: unknown, ruta: string, encontrados: string[]): void {
  if (Array.isArray(valor)) {
    valor.forEach((elemento, indice) => {
      buscarCamposConEspacios(elemento, `${ruta}[${indice}]`, encontrados)
    })
    return
  }

  if (!esRegistro(valor)) {
    return
  }

  for (const [clave, subvalor] of Object.entries(valor)) {
    const rutaCampo = ruta.length > 0 ? `${ruta}.${clave}` : clave

    if (CAMPOS_SIN_ESPACIOS.has(clave) && typeof subvalor === 'string') {
      if (/\s/.test(subvalor)) {
        encontrados.push(rutaCampo)
      }
      continue
    }

    buscarCamposConEspacios(subvalor, rutaCampo, encontrados)
  }
}

function cadenaEstable(valor: unknown): string {
  if (valor === null || typeof valor !== 'object') {
    return JSON.stringify(valor) ?? 'null'
  }

  if (Array.isArray(valor)) {
    return `[${valor.map((elemento) => cadenaEstable(elemento)).join(',')}]`
  }

  const entradas = Object.entries(valor).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))

  return `{${entradas
    .map(([clave, subvalor]) => `${JSON.stringify(clave)}:${cadenaEstable(subvalor)}`)
    .join(',')}}`
}

function describirOpcionesDuplicadas(opciones: string[]): string[] {
  const vistos = new Set<string>()
  const duplicadas = new Set<string>()

  for (const opcion of opciones) {
    const clave = normalizarTexto(opcion)

    if (vistos.has(clave)) {
      duplicadas.add(opcion)
    } else {
      vistos.add(clave)
    }
  }

  return [...duplicadas]
}

function validarEjercicio(
  ejercicio: EjercicioContenido,
  crudo: unknown,
  anotar: (mensaje: string) => void,
  esPruebaNivel = false,
): void {
  switch (ejercicio.tipo) {
    case 'escuchar-elegir':
    case 'leer-elegir': {
      const duplicadas = describirOpcionesDuplicadas(ejercicio.payload.opciones)

      if (duplicadas.length > 0) {
        anotar(
          `ejercicio ${ejercicio.orden} (${ejercicio.tipo}): opciones duplicadas ${duplicadas
            .map((opcion) => `"${opcion}"`)
            .join(', ')}`,
        )
      }

      if (
        ejercicio.payload.indiceCorrecto < 0 ||
        ejercicio.payload.indiceCorrecto >= ejercicio.payload.opciones.length
      ) {
        anotar(`ejercicio ${ejercicio.orden} (${ejercicio.tipo}): indiceCorrecto fuera de rango`)
      }
      break
    }
    case 'test-mixto': {
      const preguntas = ejercicio.payload.preguntas

      if (!esPruebaNivel && (preguntas.length < 4 || preguntas.length > 8)) {
        anotar(
          `ejercicio ${ejercicio.orden} (test-mixto): tiene ${preguntas.length} preguntas; debe tener entre 4 y 8`,
        )
      }

      preguntas.forEach((pregunta) => {
        if (!esTextoNoVacio(pregunta.respuesta)) {
          anotar(
            `ejercicio ${ejercicio.orden} (test-mixto), pregunta "${pregunta.id}": falta respuesta`,
          )
          return
        }

        const respuesta = pregunta.respuesta

        if (pregunta.tipo === 'elegir') {
          if (pregunta.opciones === undefined || pregunta.opciones.length < 2) {
            anotar(
              `ejercicio ${ejercicio.orden} (test-mixto), pregunta "${pregunta.id}": necesita al menos 2 opciones`,
            )
            return
          }

          const duplicadas = describirOpcionesDuplicadas(pregunta.opciones)

          if (duplicadas.length > 0) {
            anotar(
              `ejercicio ${ejercicio.orden} (test-mixto), pregunta "${pregunta.id}": opciones duplicadas ${duplicadas
                .map((opcion) => `"${opcion}"`)
                .join(', ')}`,
            )
          }

          if (
            !pregunta.opciones.some(
              (opcion) => normalizarTexto(opcion) === normalizarTexto(respuesta),
            )
          ) {
            anotar(
              `ejercicio ${ejercicio.orden} (test-mixto), pregunta "${pregunta.id}": la respuesta no está entre las opciones`,
            )
          }
        }
      })
      break
    }
    case 'emparejar': {
      const pares = ejercicio.payload.pares

      if (pares.length < 3) {
        anotar(
          `ejercicio ${ejercicio.orden} (emparejar): tiene ${pares.length} pares; debe tener al menos 3`,
        )
      }

      const identificadores = new Set<string>()
      const paresVistos = new Set<string>()

      for (const par of pares) {
        if (identificadores.has(par.id)) {
          anotar(`ejercicio ${ejercicio.orden} (emparejar): id de par duplicado "${par.id}"`)
        }
        identificadores.add(par.id)

        const clave = `${normalizarTexto(par.coreano)}|${normalizarTexto(par.espanol)}`

        if (paresVistos.has(clave)) {
          anotar(
            `ejercicio ${ejercicio.orden} (emparejar): par duplicado "${par.coreano}" / "${par.espanol}"`,
          )
        }
        paresVistos.add(clave)
      }
      break
    }
    case 'highlighter': {
      const { texto, fragmentos } = ejercicio.payload

      if (fragmentos.length < 2 || fragmentos.length > 6) {
        anotar(
          `ejercicio ${ejercicio.orden} (highlighter): tiene ${fragmentos.length} fragmentos; debe tener entre 2 y 6`,
        )
      }

      const vistos = new Set<string>()
      const rangos: { inicio: number; fin: number; fragmento: string }[] = []

      for (const fragmento of fragmentos) {
        if (!esTextoNoVacio(fragmento)) {
          anotar(`ejercicio ${ejercicio.orden} (highlighter): hay un fragmento vacío`)
          continue
        }

        if (vistos.has(fragmento)) {
          anotar(`ejercicio ${ejercicio.orden} (highlighter): fragmento duplicado "${fragmento}"`)
        }
        vistos.add(fragmento)

        const inicio = texto.indexOf(fragmento)

        if (inicio === -1) {
          anotar(
            `ejercicio ${ejercicio.orden} (highlighter): el fragmento "${fragmento}" no aparece en el texto`,
          )
          continue
        }

        if (texto.indexOf(fragmento, inicio + 1) !== -1) {
          anotar(
            `ejercicio ${ejercicio.orden} (highlighter): el fragmento "${fragmento}" aparece más de una vez`,
          )
          continue
        }

        rangos.push({ inicio, fin: inicio + fragmento.length, fragmento })
      }

      const ordenados = [...rangos].sort((primero, segundo) => primero.inicio - segundo.inicio)

      for (let indice = 1; indice < ordenados.length; indice += 1) {
        const anterior = ordenados[indice - 1]
        const actual = ordenados[indice]

        if (anterior && actual && actual.inicio < anterior.fin) {
          anotar(
            `ejercicio ${ejercicio.orden} (highlighter): los fragmentos "${anterior.fragmento}" y "${actual.fragmento}" se solapan`,
          )
        }
      }
      break
    }
    case 'true-false': {
      const afirmaciones = ejercicio.payload.afirmaciones

      if (afirmaciones.length < 4 || afirmaciones.length > 6) {
        anotar(
          `ejercicio ${ejercicio.orden} (true-false): tiene ${afirmaciones.length} afirmaciones; debe tener entre 4 y 6`,
        )
      }

      const identificadores = new Set<string>()

      for (const afirmacion of afirmaciones) {
        if (identificadores.has(afirmacion.id)) {
          anotar(
            `ejercicio ${ejercicio.orden} (true-false): id de afirmación duplicado "${afirmacion.id}"`,
          )
        }
        identificadores.add(afirmacion.id)

        if (!esTextoNoVacio(afirmacion.enunciado)) {
          anotar(
            `ejercicio ${ejercicio.orden} (true-false), afirmación "${afirmacion.id}": falta el enunciado`,
          )
        }

        if (typeof afirmacion.verdadero !== 'boolean') {
          anotar(
            `ejercicio ${ejercicio.orden} (true-false), afirmación "${afirmacion.id}": la respuesta debe ser verdadera o falsa`,
          )
        }
      }
      break
    }
    case 'conversacion':
    case 'llamada': {
      const { tema, situacion, apertura } = ejercicio.payload

      if (!esTextoNoVacio(tema)) {
        anotar(`ejercicio ${ejercicio.orden} (${ejercicio.tipo}): falta tema`)
      }

      if (!esTextoNoVacio(situacion)) {
        anotar(`ejercicio ${ejercicio.orden} (${ejercicio.tipo}): falta situacion`)
      }

      if (!esTextoNoVacio(apertura.coreano)) {
        anotar(`ejercicio ${ejercicio.orden} (${ejercicio.tipo}): falta apertura.coreano`)
      }

      if (!esTextoNoVacio(apertura.traduccion)) {
        anotar(`ejercicio ${ejercicio.orden} (${ejercicio.tipo}): falta apertura.traduccion`)
      }

      if (
        ejercicio.tipo === 'conversacion' &&
        ejercicio.payload.minimoIntercambios !== undefined &&
        ejercicio.payload.minimoIntercambios > MAX_INTERCAMBIOS_CONVERSACION
      ) {
        anotar(
          `ejercicio ${ejercicio.orden} (conversacion): minimoIntercambios ${ejercicio.payload.minimoIntercambios} supera el máximo de ${MAX_INTERCAMBIOS_CONVERSACION}`,
        )
      }
      break
    }
    default:
      break
  }
}

function validarIntencion(leccion: LeccionContenido, anotar: (mensaje: string) => void): void {
  const esperada =
    leccion.tipo === 'prueba-nivel' || leccion.tipo === 'prueba-unidad'
      ? 'prueba'
      : leccion.tipo === 'chat' || leccion.tipo === 'llamada'
        ? 'fluidez'
        : leccion.tipo === 'gramatica'
          ? 'gramatica'
          : null

  if (esperada !== null && leccion.intencion !== esperada) {
    anotar(
      `la intención "${leccion.intencion}" no corresponde a una lección de tipo "${leccion.tipo}" (se espera "${esperada}")`,
    )
  }
}

function validarDuracion(
  nivel: Nivel,
  leccion: LeccionContenido,
  anotar: (mensaje: string) => void,
): void {
  const [minimo, maximo] = DURACION_POR_NIVEL[nivel]

  // Chat, llamada, prueba y gramatica no se miden por la cantidad de
  // ejercicios (una llamada es un solo ejercicio y dura varios minutos).
  const esEstandar = leccion.tipo === 'estandar'

  if (esEstandar && (leccion.duracionMinutos < minimo || leccion.duracionMinutos > maximo)) {
    anotar(
      `la duración de ${leccion.duracionMinutos} min queda fuera del presupuesto de ${nivel} (${minimo} a ${maximo} min)`,
    )
  }

  const esperada = Math.round(leccion.ejercicios.length * 0.5)

  if (esEstandar && Math.abs(leccion.duracionMinutos - esperada) > 3) {
    anotar(
      `la duración de ${leccion.duracionMinutos} min no cuadra con ${leccion.ejercicios.length} ejercicios (se esperaban unos ${esperada} min)`,
    )
  }
}

function validarLeccion(
  nivel: Nivel,
  leccion: LeccionContenido,
  cruda: unknown,
  anotar: (mensaje: string) => void,
): void {
  validarIntencion(leccion, anotar)
  validarDuracion(nivel, leccion, anotar)

  if (nivel === 'A1') {
    for (const ejercicio of leccion.ejercicios) {
      for (const texto of textosDeEjercicio(ejercicio.tipo, ejercicio.payload)) {
        const palabras = texto
          .trim()
          .split(/\s+/)
          .filter((palabra) => palabra.length > 0)

        if (palabras.length > MAX_PALABRAS_A1) {
          anotar(
            `ejercicio ${ejercicio.orden} (${ejercicio.tipo}): "${texto}" tiene ${palabras.length} palabras y en A1 el máximo es ${MAX_PALABRAS_A1}`,
          )
        }
      }
    }
  }

  if (nivel === 'A0') {
    if (leccion.tipo === 'chat' || leccion.tipo === 'llamada') {
      anotar(`en A0 no se permite una lección de tipo ${leccion.tipo}`)
    }

    const crudos = ejerciciosCrudos(cruda)

    leccion.ejercicios.forEach((ejercicio, indice) => {
      if (ejercicio.tipo === 'conversacion' || ejercicio.tipo === 'llamada') {
        anotar(
          `ejercicio ${ejercicio.orden} (${ejercicio.tipo}): en A0 solo se permiten jamo, sílabas o palabras`,
        )
      }

      const camposConEspacios: string[] = []
      buscarCamposConEspacios(payloadCrudo(crudos[indice]), 'payload', camposConEspacios)

      for (const campo of camposConEspacios) {
        anotar(
          `ejercicio ${ejercicio.orden} (${ejercicio.tipo}): el campo ${campo} tiene espacios y en A0 solo se permiten jamo, sílabas o palabras`,
        )
      }
    })
  }

  if (leccion.tipo === 'estandar') {
    if (leccion.ejercicios.length < 6 || leccion.ejercicios.length > 16) {
      anotar(
        `es una lección estándar con ${leccion.ejercicios.length} ejercicios; debe tener entre 6 y 16`,
      )
    }

    if (!leccion.ejercicios.some((ejercicio) => ejercicio.tipo === 'presentacion')) {
      anotar('es una lección estándar sin presentación')
    }

    if (!leccion.ejercicios.some((ejercicio) => ejercicio.tipo === 'test-mixto')) {
      anotar('es una lección estándar sin test-mixto')
    }
  }

  const crudos = ejerciciosCrudos(cruda)
  const payloadsVistos = new Map<string, number>()

  leccion.ejercicios.forEach((ejercicio, indice) => {
    const crudo = crudos[indice]
    const payload = esRegistro(crudo) ? crudo.payload : ejercicio.payload
    const clave = cadenaEstable(payload)
    const ordenAnterior = payloadsVistos.get(clave)

    if (ordenAnterior !== undefined) {
      anotar(
        `ejercicio ${ejercicio.orden} (${ejercicio.tipo}) repite el payload del ejercicio ${ordenAnterior}`,
      )
    } else {
      payloadsVistos.set(clave, ejercicio.orden)
    }

    validarEjercicio(ejercicio, crudo, anotar, leccion.tipo === 'prueba-nivel')
  })
}

interface LeccionValidada {
  nivel: Nivel
  unidadSlug: string
  archivo: string
  leccion: LeccionContenido
}

const RUTA_CURSOS = fileURLToPath(new URL('../seeds/cursos', import.meta.url))

function ordenesDeUnidades(nivel: Nivel): Map<string, number> {
  const ruta = join(RUTA_CURSOS, `coreano-${nivel.toLowerCase()}.json`)

  if (!existsSync(ruta)) {
    return new Map()
  }

  const contenido: unknown = JSON.parse(readFileSync(ruta, 'utf8'))

  if (!esRegistro(contenido) || !Array.isArray(contenido.unidades)) {
    return new Map()
  }

  const ordenes = new Map<string, number>()

  for (const unidad of contenido.unidades) {
    if (esRegistro(unidad) && typeof unidad.slug === 'string' && typeof unidad.orden === 'number') {
      ordenes.set(unidad.slug, unidad.orden)
    }
  }

  return ordenes
}

// Texto que ensena una leccion, sin su test final: presentaciones, ejemplos,
// opciones y respuestas de los demas ejercicios.
function textoEnsenado(leccion: LeccionContenido): string {
  return leccion.ejercicios
    .filter((ejercicio) => ejercicio.tipo !== 'test-mixto')
    .map((ejercicio) => JSON.stringify(ejercicio.payload))
    .join(' ')
    .toLowerCase()
}

function validarTestContenidoPrevio(
  leccion: LeccionContenido,
  acumulado: string,
  anotar: (mensaje: string) => void,
): void {
  for (const ejercicio of leccion.ejercicios) {
    if (ejercicio.tipo !== 'test-mixto') {
      continue
    }

    for (const pregunta of ejercicio.payload.preguntas) {
      // En las preguntas de escribir la respuesta puede componer piezas ya
      // enseñadas (conjugaciones, partículas), así que la comprobación
      // textual solo aplica a las de reconocer.
      if (pregunta.tipo !== 'elegir') {
        continue
      }

      const respuesta = normalizarTexto(pregunta.respuesta ?? '')

      if (respuesta.length === 0) {
        continue
      }

      if (acumulado.includes(respuesta)) {
        continue
      }

      const tokens = tokensSignificativos(pregunta.respuesta ?? '')
      const aparece = tokens.some((token) => acumulado.includes(token))

      if (!aparece) {
        anotar(
          `ejercicio ${ejercicio.orden} (test-mixto), pregunta "${pregunta.id}": la respuesta "${pregunta.respuesta ?? ''}" no aparece en el contenido previo`,
        )
      }
    }
  }
}

// Cada palabra nueva (presentacion de una sola palabra) debe reciclarse al
// menos una vez mas dentro de la unidad.
function validarReciclajePorUnidad(
  cohorte: LeccionValidada[],
  registrar: (archivo: string, mensaje: string) => void,
): void {
  const unidades = new Map<string, LeccionValidada[]>()

  for (const item of cohorte) {
    const clave = `${item.nivel}|${item.unidadSlug}`
    const lista = unidades.get(clave) ?? []
    lista.push(item)
    unidades.set(clave, lista)
  }

  for (const items of unidades.values()) {
    const texto = items
      .map((item) => JSON.stringify(item.leccion.ejercicios).toLowerCase())
      .join(' ')

    for (const item of items) {
      for (const ejercicio of item.leccion.ejercicios) {
        if (ejercicio.tipo !== 'presentacion') {
          continue
        }

        const palabra = ejercicio.payload.coreano.trim()

        if (palabra.length === 0 || palabra.includes(' ') || /[.!?]/.test(palabra)) {
          continue
        }

        const apariciones = texto.split(palabra.toLowerCase()).length - 1

        if (apariciones < 2) {
          registrar(
            item.archivo,
            `lección "${item.leccion.slug}": la palabra "${palabra}" no se recicla dentro de la unidad`,
          )
        }
      }
    }
  }
}

function validarCohortes(
  cohorte: LeccionValidada[],
  registrar: (archivo: string, mensaje: string) => void,
): void {
  const porNivel = new Map<Nivel, LeccionValidada[]>()

  for (const item of cohorte) {
    const lista = porNivel.get(item.nivel) ?? []
    lista.push(item)
    porNivel.set(item.nivel, lista)
  }

  for (const [nivel, items] of porNivel) {
    const ordenes = ordenesDeUnidades(nivel)
    const ordenadas = [...items].sort((primera, segunda) => {
      const ordenPrimera = ordenes.get(primera.unidadSlug) ?? 0
      const ordenSegunda = ordenes.get(segunda.unidadSlug) ?? 0

      if (ordenPrimera !== ordenSegunda) {
        return ordenPrimera - ordenSegunda
      }

      return primera.leccion.orden - segunda.leccion.orden
    })

    let acumulado = ''

    for (const item of ordenadas) {
      const ensenado = textoEnsenado(item.leccion)
      const esPrueba = item.leccion.tipo === 'prueba-nivel' || item.leccion.tipo === 'prueba-unidad'

      if (!esPrueba) {
        validarTestContenidoPrevio(item.leccion, `${acumulado} ${ensenado}`, (mensaje) => {
          registrar(item.archivo, `lección "${item.leccion.slug}": ${mensaje}`)
        })
      }

      acumulado = `${acumulado} ${ensenado}`
    }
  }

  validarReciclajePorUnidad(cohorte, registrar)
}

function principal(): void {
  const filtro = nivelesDelFiltro()
  const niveles = filtro
    ? NIVELES_VALIDOS.filter((nivel) => filtro.has(nivel))
    : NIVELES_VALIDOS.filter((nivel) => existsSync(join(RUTA_LECCIONES, nivel.toLowerCase())))

  const hallazgos: Hallazgo[] = []
  const registrar = (archivo: string, mensaje: string) => {
    hallazgos.push({ archivo, mensaje })
  }

  const archivos: { nivel: Nivel; ruta: string }[] = []

  for (const nivel of niveles) {
    const encontrados = archivosDeNivel(nivel)

    if (encontrados.length === 0) {
      registrar(
        join('seeds/lecciones', nivel.toLowerCase()),
        `no existe el directorio del nivel ${nivel} o no contiene archivos JSON`,
      )
      continue
    }

    archivos.push(...encontrados)
  }

  const titulos = new Map<string, string>()
  const slugs = new Map<string, string>()
  const cohorte: LeccionValidada[] = []
  let leccionesValidadas = 0
  let ejerciciosValidados = 0

  for (const { nivel, ruta } of archivos) {
    const visible = rutaVisible(ruta)
    let contenido: unknown

    try {
      contenido = JSON.parse(readFileSync(ruta, 'utf8'))
    } catch (error) {
      registrar(visible, `JSON inválido: ${mensajeDeError(error)}`)
      continue
    }

    const resultado = esquemaLeccionesContenido.safeParse(contenido)

    if (!resultado.success) {
      const crudas = leccionesCrudas(contenido)

      for (const problema of resultado.error.issues) {
        const segmentos = problema.path.map((segmento) => String(segmento))
        const indiceLeccion =
          problema.path[0] === 'lecciones' && typeof problema.path[1] === 'number'
            ? problema.path[1]
            : null
        const slug = indiceLeccion === null ? null : slugDeLeccionCruda(crudas, indiceLeccion)
        const detalle = segmentos.length > 0 ? segmentos.join('.') : 'archivo'
        const mensaje = slug
          ? `lección "${slug}": ${detalle}: ${problema.message}`
          : `${detalle}: ${problema.message}`

        registrar(visible, mensaje)
      }

      continue
    }

    const datos = resultado.data
    const crudas = leccionesCrudas(contenido)

    datos.lecciones.forEach((leccion, indice) => {
      const cruda = crudas?.[indice]
      const anotar = (mensaje: string) => {
        registrar(visible, `lección "${leccion.slug}": ${mensaje}`)
      }

      leccionesValidadas += 1
      ejerciciosValidados += leccion.ejercicios.length

      const claveTitulo = normalizarTexto(leccion.titulo)
      const tituloAnterior = titulos.get(claveTitulo)

      if (tituloAnterior !== undefined) {
        anotar(`título duplicado "${leccion.titulo}" (ya usado en ${tituloAnterior})`)
      } else {
        titulos.set(claveTitulo, visible)
      }

      const claveSlug = normalizarTexto(leccion.slug)
      const slugAnterior = slugs.get(claveSlug)

      if (slugAnterior !== undefined) {
        anotar(`slug duplicado "${leccion.slug}" (ya usado en ${slugAnterior})`)
      } else {
        slugs.set(claveSlug, visible)
      }

      validarLeccion(nivel, leccion, cruda, anotar)
      cohorte.push({ nivel, unidadSlug: datos.unidadSlug, archivo: visible, leccion })
    })
  }

  validarCohortes(cohorte, registrar)

  let archivoActual = ''

  for (const hallazgo of hallazgos) {
    if (hallazgo.archivo !== archivoActual) {
      archivoActual = hallazgo.archivo
      console.error(`\n${hallazgo.archivo}`)
    }

    console.error(`  - ${hallazgo.mensaje}`)
  }

  const archivosConHallazgos = new Set(hallazgos.map((hallazgo) => hallazgo.archivo)).size
  const resumen = `${niveles.length} nivel(es), ${archivos.length} archivo(s), ${leccionesValidadas} lección(es) y ${ejerciciosValidados} ejercicio(s) revisados`

  if (hallazgos.length > 0) {
    console.error(
      `\nValidación fallida: ${hallazgos.length} hallazgo(s) en ${archivosConHallazgos} de ${archivos.length} archivo(s).`,
    )
    console.error(`Resumen: ${resumen}.`)
    process.exitCode = 1
    return
  }

  console.log(`Validación correcta: ${resumen}.`)
}

try {
  principal()
} catch (error) {
  console.error(mensajeDeError(error))
  process.exitCode = 1
}
