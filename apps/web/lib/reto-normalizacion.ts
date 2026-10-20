import type { NivelCEFR, ResultadoRetoIa, ResultadoRetoIaOracion } from '@lingua/types'

export const FORMATOS_RETO = ['palabras', 'frases', 'oraciones'] as const

export type FormatoReto = (typeof FORMATOS_RETO)[number]

export const TOTAL_RESPUESTAS_RETO = 5

export function formatoRetoPorNivel(nivel: NivelCEFR): FormatoReto {
  if (nivel === 'A0') {
    return 'palabras'
  }

  if (nivel === 'A1') {
    return 'frases'
  }

  return 'oraciones'
}

export function consignaRetoPorFormato(formato: FormatoReto): string {
  if (formato === 'palabras') {
    return 'Escribe 5 palabras que usen esta regla'
  }

  if (formato === 'frases') {
    return 'Escribe 5 frases cortas que usen esta regla'
  }

  return 'Escribe 5 oraciones que usen esta regla'
}

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

function leerNumero(valor: unknown): number | null {
  if (typeof valor === 'number' && Number.isFinite(valor)) {
    return valor
  }

  if (typeof valor === 'string' && valor.trim() !== '') {
    const numero = Number(valor)
    return Number.isFinite(numero) ? numero : null
  }

  return null
}

function acotarPuntaje(valor: unknown): number {
  const numero = leerNumero(valor)

  if (numero === null) {
    return 0
  }

  return Math.min(100, Math.max(0, Math.round(numero)))
}

function intentarParsearJson(texto: string): unknown | null {
  try {
    return JSON.parse(texto)
  } catch {
    return null
  }
}

function extraerJson(texto: string): unknown {
  const limpio = texto
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/, '')
    .trim()
  const directo = intentarParsearJson(limpio)

  if (directo !== null) {
    return directo
  }

  const inicio = limpio.indexOf('{')
  const fin = limpio.lastIndexOf('}')

  if (inicio >= 0 && fin > inicio) {
    const recortado = intentarParsearJson(limpio.slice(inicio, fin + 1))

    if (recortado !== null) {
      return recortado
    }
  }

  throw new Error('La respuesta del reto no contiene un objeto JSON')
}

function listaDeResultados(valor: Record<string, unknown>): unknown[] {
  for (const candidato of [valor.oraciones, valor.resultados]) {
    if (Array.isArray(candidato) && candidato.length > 0) {
      return candidato
    }
  }

  throw new Error('La respuesta del reto no incluye las respuestas evaluadas')
}

function indiceDeEntrada(entrada: Record<string, unknown>): number | null {
  return leerNumero(entrada.indice) ?? leerNumero(entrada.oracion)
}

// Normaliza la salida de cualquier proveedor al contrato del reto:
// 5 respuestas ordenadas por indice, puntajes enteros de 0 a 100 y un
// resumen no vacio. Acepta las variantes conocidas de Groq y de otros
// proveedores sin confiar en el esquema estricto de generateObject.
export function normalizarResultadoReto(valorBruto: unknown): ResultadoRetoIa {
  const valor = typeof valorBruto === 'string' ? extraerJson(valorBruto) : valorBruto

  if (!esRegistro(valor)) {
    throw new Error('La respuesta del reto no tiene el formato esperado')
  }

  const lista = listaDeResultados(valor).filter(esRegistro)
  const usaIndiceCero = lista.some((entrada) => indiceDeEntrada(entrada) === 0)
  const oraciones: ResultadoRetoIaOracion[] = Array.from(
    { length: TOTAL_RESPUESTAS_RETO },
    (_, posicion) => ({
      indice: posicion + 1,
      correcto: false,
      puntaje: 0,
      feedback: '',
    }),
  )

  lista.forEach((entrada, posicion) => {
    const indiceCrudo = indiceDeEntrada(entrada)
    const indice =
      indiceCrudo === null ? posicion + 1 : usaIndiceCero ? indiceCrudo + 1 : indiceCrudo

    if (indice < 1 || indice > TOTAL_RESPUESTAS_RETO) {
      return
    }

    const puntaje = acotarPuntaje(entrada.puntaje)
    const correcto =
      typeof entrada.correcto === 'boolean'
        ? entrada.correcto
        : typeof entrada.correct === 'boolean'
          ? entrada.correct
          : puntaje >= 60

    oraciones[indice - 1] = {
      indice,
      correcto,
      puntaje,
      feedback: typeof entrada.feedback === 'string' ? entrada.feedback.trim() : '',
    }
  })

  const puntajeGlobalCrudo = leerNumero(valor.puntaje)
  const puntajeGlobal =
    puntajeGlobalCrudo === null
      ? Math.round(
          oraciones.reduce((suma, oracion) => suma + oracion.puntaje, 0) / oraciones.length,
        )
      : acotarPuntaje(puntajeGlobalCrudo)
  const resumenCrudo = typeof valor.resumen === 'string' ? valor.resumen.trim() : ''
  const resumen = resumenCrudo.length > 0 ? resumenCrudo : `Puntaje total: ${puntajeGlobal} de 100.`

  return { oraciones, resumen, puntaje: puntajeGlobal }
}
