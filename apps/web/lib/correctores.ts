import type { ResultadoEjercicio, ValorEjercicio, ValorVoz } from '@lingua/types'

import type { EjercicioReproducible } from './lecciones'

export type EjercicioLocal = Extract<
  EjercicioReproducible,
  {
    tipo:
      | 'presentacion'
      | 'escuchar-elegir'
      | 'leer-elegir'
      | 'ordenar-palabras'
      | 'emparejar'
      | 'lectura'
      | 'gramatica'
  }
>

export type EjercicioVoz = Extract<EjercicioReproducible, { tipo: 'pronunciar' | 'dictado' }>

export function esEjercicioLocal(ejercicio: EjercicioReproducible): ejercicio is EjercicioLocal {
  switch (ejercicio.tipo) {
    case 'presentacion':
    case 'escuchar-elegir':
    case 'leer-elegir':
    case 'ordenar-palabras':
    case 'emparejar':
    case 'lectura':
    case 'gramatica':
      return true
    default:
      return false
  }
}

export function esEjercicioVoz(ejercicio: EjercicioReproducible): ejercicio is EjercicioVoz {
  return ejercicio.tipo === 'pronunciar' || ejercicio.tipo === 'dictado'
}

function normalizarOracion(oracion: string): string {
  return oracion
    .toLowerCase()
    .replace(/[.,!?¿¡"'“”‘’]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function sinEspacios(texto: string): string {
  return texto.replace(/\s+/g, '')
}

function normalizarVoz(texto: string): string {
  return texto
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, '')
}

function distanciaLevenshtein(original: string, propuesta: string): number {
  const filas = original.length + 1
  const columnas = propuesta.length + 1
  let anterior = Array.from({ length: columnas }, (_, indice) => indice)

  for (let fila = 1; fila < filas; fila += 1) {
    const actual = new Array<number>(columnas)
    actual[0] = fila

    for (let columna = 1; columna < columnas; columna += 1) {
      const costo = original[fila - 1] === propuesta[columna - 1] ? 0 : 1
      const superior = (anterior[columna] ?? 0) + 1
      const izquierdo = (actual[columna - 1] ?? 0) + 1
      const diagonal = (anterior[columna - 1] ?? 0) + costo
      actual[columna] = Math.min(superior, izquierdo, diagonal)
    }

    anterior = actual
  }

  return anterior[columnas - 1] ?? original.length
}

export function corregirEjercicio(
  ejercicio: EjercicioLocal,
  valor: ValorEjercicio,
): ResultadoEjercicio {
  switch (ejercicio.tipo) {
    case 'presentacion':
      return { correcto: true, puntaje: 100 }
    case 'escuchar-elegir':
    case 'leer-elegir': {
      if (valor.tipo !== 'opcion') {
        return { correcto: false, puntaje: 0 }
      }

      const correcto = valor.indice === ejercicio.payload.indiceCorrecto

      return {
        correcto,
        puntaje: correcto ? 100 : 0,
        explicacion: ejercicio.payload.explicacion,
      }
    }
    case 'ordenar-palabras': {
      if (valor.tipo !== 'orden') {
        return { correcto: false, puntaje: 0 }
      }

      const propuesta = normalizarOracion(valor.palabras.join(' '))
      const correcta = normalizarOracion(ejercicio.payload.oracionCorrecta)
      const correcto = propuesta === correcta || sinEspacios(propuesta) === sinEspacios(correcta)

      return {
        correcto,
        puntaje: correcto ? 100 : 0,
        explicacion: ejercicio.payload.explicacion,
      }
    }
    case 'emparejar': {
      if (valor.tipo !== 'pares') {
        return { correcto: false, puntaje: 0 }
      }

      const idsValidos = new Set(ejercicio.payload.pares.map((par) => par.id))
      const idsUnicos = new Set(valor.coincidencias)
      const completado =
        valor.coincidencias.length === ejercicio.payload.pares.length &&
        idsUnicos.size === valor.coincidencias.length &&
        valor.coincidencias.every((id) => idsValidos.has(id))
      const puntaje = completado ? Math.max(50, 100 - valor.intentosFallidos * 15) : 0

      return {
        correcto: completado,
        puntaje,
        explicacion: ejercicio.payload.explicacion,
      }
    }
    case 'lectura':
    case 'gramatica': {
      if (valor.tipo !== 'test') {
        return { correcto: false, puntaje: 0 }
      }

      const respuestas = new Map(
        valor.respuestas.map((respuesta) => [respuesta.preguntaId, respuesta.respuesta]),
      )
      const total = ejercicio.payload.preguntas.length
      let aciertos = 0
      const falladas: string[] = []

      for (const pregunta of ejercicio.payload.preguntas) {
        // Si el indiceCorrecto quedara fuera de rango, la opcion correcta es
        // undefined y la comparacion nunca da acierto (antes '' coincidia con '').
        const correcta = pregunta.opciones[pregunta.indiceCorrecto]
        const elegida = respuestas.get(pregunta.id) ?? ''

        if (correcta !== undefined && elegida === correcta) {
          aciertos += 1
        } else if (pregunta.explicacion) {
          falladas.push(pregunta.explicacion)
        }
      }

      const puntaje = total > 0 ? Math.round((aciertos / total) * 100) : 0

      return {
        correcto: puntaje >= 80,
        puntaje,
        explicacion:
          falladas.length > 0
            ? falladas.join(' ')
            : `${aciertos} de ${total} respuestas correctas.`,
      }
    }
  }
}

export function corregirVoz(ejercicio: EjercicioVoz, valor: ValorVoz): ResultadoEjercicio {
  const esperado = normalizarVoz(ejercicio.payload.coreano)
  const obtenido = normalizarVoz(valor.transcripcion)

  if (!obtenido) {
    return {
      correcto: false,
      puntaje: 0,
      explicacion: 'No se escuchó ninguna frase. Intenta de nuevo.',
    }
  }

  const distancia = distanciaLevenshtein(esperado, obtenido)
  const similitud = 1 - distancia / Math.max(esperado.length, obtenido.length, 1)
  const puntaje = Math.max(0, Math.round(similitud * 100))
  const correcto = puntaje >= 80

  return {
    correcto,
    puntaje,
    explicacion: correcto
      ? '¡Buena pronunciación!'
      : 'Se entendió, pero puedes acercarte más a la frase objetivo.',
  }
}
