import type { ResultadoEjercicio, ValorEjercicio, ValorVoz } from '@lingua/types'

import type { EjercicioReproducible } from './lecciones'
import { claseEjercicioServidor } from './progreso-integridad'
import { compararPronunciacion } from './voz/comparacion'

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
      | 'highlighter'
      | 'true-false'
      | 'test-mixto'
  }
>

export type EjercicioVoz = Extract<EjercicioReproducible, { tipo: 'pronunciar' | 'dictado' }>

export type EjercicioTextoGuiado = Extract<
  EjercicioReproducible,
  { tipo: 'escribir-coreano' | 'completar-hueco' | 'construir-oracion' | 'detectar-error' }
>

export function esEjercicioLocal(ejercicio: EjercicioReproducible): ejercicio is EjercicioLocal {
  return claseEjercicioServidor(ejercicio.tipo) === 'local'
}

export function esEjercicioVoz(ejercicio: EjercicioReproducible): ejercicio is EjercicioVoz {
  return claseEjercicioServidor(ejercicio.tipo) === 'voz'
}

export function esEjercicioTextoGuiado(
  ejercicio: EjercicioReproducible,
): ejercicio is EjercicioTextoGuiado {
  switch (ejercicio.tipo) {
    case 'escribir-coreano':
    case 'completar-hueco':
    case 'construir-oracion':
    case 'detectar-error':
      return true
    default:
      return false
  }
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

function mismaFrase(propuesta: string, esperada: string): boolean {
  const normalizadaPropuesta = normalizarOracion(propuesta)
  const normalizadaEsperada = normalizarOracion(esperada)

  if (normalizadaPropuesta.length === 0 || normalizadaEsperada.length === 0) {
    return false
  }

  return (
    normalizadaPropuesta === normalizadaEsperada ||
    sinEspacios(normalizadaPropuesta) === sinEspacios(normalizadaEsperada)
  )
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
    case 'highlighter': {
      if (valor.tipo !== 'highlighter') {
        return { correcto: false, puntaje: 0 }
      }

      const correctos = new Set(ejercicio.payload.fragmentos)
      const elegidos = new Set(valor.seleccion)
      const exacto =
        elegidos.size === correctos.size &&
        valor.seleccion.length === elegidos.size &&
        valor.seleccion.every((fragmento) => correctos.has(fragmento))

      return {
        correcto: exacto,
        puntaje: exacto ? 100 : 0,
        explicacion: ejercicio.payload.explicacion,
      }
    }
    case 'true-false': {
      if (valor.tipo !== 'verdadero-falso') {
        return { correcto: false, puntaje: 0 }
      }

      const respuestas = new Map(
        valor.respuestas.map((respuesta) => [respuesta.id, respuesta.valor]),
      )
      const total = ejercicio.payload.afirmaciones.length
      let aciertos = 0
      const falladas: string[] = []

      for (const afirmacion of ejercicio.payload.afirmaciones) {
        if (respuestas.get(afirmacion.id) === afirmacion.verdadero) {
          aciertos += 1
        } else if (afirmacion.explicacion) {
          falladas.push(afirmacion.explicacion)
        }
      }

      const puntaje = total > 0 ? Math.round((aciertos / total) * 100) : 0

      return {
        correcto: puntaje >= 80,
        puntaje,
        explicacion:
          falladas.length > 0
            ? falladas.join(' ')
            : `${aciertos} de ${total} afirmaciones correctas.`,
      }
    }
    case 'test-mixto': {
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
        const dada = respuestas.get(pregunta.id) ?? ''
        const esperada = pregunta.respuesta ?? ''
        const correcta =
          pregunta.tipo === 'elegir'
            ? esperada.trim().length > 0 && dada.trim() === esperada.trim()
            : mismaFrase(dada, esperada)

        if (correcta) {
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

function respuestasEsperadasGuiadas(ejercicio: EjercicioTextoGuiado): {
  principal: string
  aceptadas: string[]
} {
  switch (ejercicio.tipo) {
    case 'escribir-coreano':
      return {
        principal: ejercicio.payload.coreano,
        aceptadas: [ejercicio.payload.coreano],
      }
    case 'completar-hueco':
      return {
        principal: ejercicio.payload.respuesta,
        aceptadas: [ejercicio.payload.respuesta, ...(ejercicio.payload.alternativas ?? [])],
      }
    case 'construir-oracion':
      return {
        principal: ejercicio.payload.oracionCorrecta,
        aceptadas: [ejercicio.payload.oracionCorrecta],
      }
    case 'detectar-error':
      return {
        principal: ejercicio.payload.correccion,
        aceptadas: [ejercicio.payload.correccion],
      }
  }
}

export function corregirTextoGuiado(
  ejercicio: EjercicioTextoGuiado,
  valor: ValorEjercicio,
): ResultadoEjercicio {
  const { principal, aceptadas } = respuestasEsperadasGuiadas(ejercicio)
  const correcto =
    valor.tipo === 'texto' &&
    aceptadas.some((candidata) =>
      mismaFrase(valor.texto.normalize('NFC'), candidata.normalize('NFC')),
    )
  const esperada = /[.!?]$/.test(principal) ? principal : `${principal}.`

  return {
    correcto,
    puntaje: correcto ? 100 : 0,
    explicacion: correcto ? undefined : `La respuesta esperada es: ${esperada}`,
  }
}

export function corregirVoz(ejercicio: EjercicioVoz, valor: ValorVoz): ResultadoEjercicio {
  return compararPronunciacion(ejercicio.payload.coreano, valor.transcripcion)
}
