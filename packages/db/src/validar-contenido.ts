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
      break
    }
    default:
      break
  }
}

function validarLeccion(
  nivel: Nivel,
  leccion: LeccionContenido,
  cruda: unknown,
  anotar: (mensaje: string) => void,
): void {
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
    })
  }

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
