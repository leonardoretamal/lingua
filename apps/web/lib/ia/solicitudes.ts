import type { ValorEjercicio } from '@lingua/types'

import type { EjercicioReproducible } from '../lecciones'
import type { SolicitudCorreccion } from './esquemas'

export type EjercicioIa = Extract<
  EjercicioReproducible,
  {
    tipo:
      'escribir-coreano' | 'completar-hueco' | 'construir-oracion' | 'detectar-error' | 'test-mixto'
  }
>

export function esEjercicioIa(ejercicio: EjercicioReproducible): ejercicio is EjercicioIa {
  switch (ejercicio.tipo) {
    case 'escribir-coreano':
    case 'completar-hueco':
    case 'construir-oracion':
    case 'detectar-error':
    case 'test-mixto':
      return true
    default:
      return false
  }
}

export function construirSolicitudCorreccion(
  ejercicio: EjercicioIa,
  valor: ValorEjercicio,
): SolicitudCorreccion | null {
  switch (ejercicio.tipo) {
    case 'escribir-coreano': {
      if (valor.tipo !== 'texto') {
        return null
      }

      const payload = ejercicio.payload

      return {
        modo: 'respuesta',
        tipo: 'escribir-coreano',
        consigna: `Traduce al coreano esta frase: ${payload.espanol}`,
        objetivo: payload.coreano,
        respuesta: valor.texto,
      }
    }
    case 'completar-hueco': {
      if (valor.tipo !== 'texto') {
        return null
      }

      const payload = ejercicio.payload

      return {
        modo: 'respuesta',
        tipo: 'completar-hueco',
        consigna: `Completa el hueco de esta oración: ${payload.oracionConHueco} (traducción: ${payload.traduccion})`,
        objetivo: payload.respuesta,
        alternativas: payload.alternativas,
        respuesta: valor.texto,
      }
    }
    case 'construir-oracion': {
      if (valor.tipo !== 'texto') {
        return null
      }

      const payload = ejercicio.payload

      return {
        modo: 'respuesta',
        tipo: 'construir-oracion',
        consigna: `Construye una oración en coreano aplicando la regla. Contexto: ${payload.contexto}. Palabras disponibles: ${payload.palabras.join(', ')}.`,
        objetivo: payload.oracionCorrecta,
        regla: `${payload.reglaNombre}: ${payload.reglaFormula}`,
        respuesta: valor.texto,
      }
    }
    case 'detectar-error': {
      if (valor.tipo !== 'texto') {
        return null
      }

      const payload = ejercicio.payload

      return {
        modo: 'respuesta',
        tipo: 'detectar-error',
        consigna: `Corrige el error de esta oración: ${payload.oracionConError} (traducción: ${payload.traduccion}).`,
        objetivo: payload.correccion,
        regla: `${payload.reglaNombre}: ${payload.reglaFormula}`,
        respuesta: valor.texto,
      }
    }
    case 'test-mixto': {
      if (valor.tipo !== 'test') {
        return null
      }

      const respuestas = new Map(
        valor.respuestas.map((respuesta) => [respuesta.preguntaId, respuesta.respuesta]),
      )
      const preguntas = ejercicio.payload.preguntas.map((pregunta) => ({
        id: pregunta.id,
        enunciado: pregunta.enunciado,
        respuestaEsperada: pregunta.respuesta,
        respuesta: respuestas.get(pregunta.id) ?? '',
      }))

      if (preguntas.some((pregunta) => pregunta.respuesta.trim() === '')) {
        return null
      }

      return { modo: 'test', preguntas }
    }
  }
}

export function puedeComprobarIa(ejercicio: EjercicioIa, valor: ValorEjercicio | null): boolean {
  if (!valor) {
    return false
  }

  switch (ejercicio.tipo) {
    case 'escribir-coreano':
    case 'completar-hueco':
    case 'construir-oracion':
    case 'detectar-error':
      return valor.tipo === 'texto' && valor.texto.trim().length > 0
    case 'test-mixto':
      return (
        valor.tipo === 'test' &&
        valor.respuestas.length === ejercicio.payload.preguntas.length &&
        valor.respuestas.every((respuesta) => respuesta.respuesta.trim().length > 0)
      )
  }
}
