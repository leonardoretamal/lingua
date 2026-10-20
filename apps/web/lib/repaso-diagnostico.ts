import type { NivelCEFR, ValorEjercicio } from '@lingua/types'

import type { EjercicioReproducible } from './lecciones'
import type { SolicitudDiagnostico } from './ia/esquemas'

export function construirSolicitudDiagnostico(
  ejercicio: EjercicioReproducible,
  valor: ValorEjercicio,
  nivel: NivelCEFR,
): SolicitudDiagnostico | null {
  switch (ejercicio.tipo) {
    case 'presentacion':
    case 'conversacion':
    case 'llamada':
      return null
    case 'escuchar-elegir': {
      if (valor.tipo !== 'opcion') {
        return null
      }

      const payload = ejercicio.payload

      return {
        tipo: 'escuchar-elegir',
        consigna: 'Escucha el audio y elige la opción correcta',
        objetivo: payload.opciones[payload.indiceCorrecto] ?? '',
        respuesta: payload.opciones[valor.indice] ?? '',
        explicacion: payload.explicacion,
        nivel,
      }
    }
    case 'leer-elegir': {
      if (valor.tipo !== 'opcion') {
        return null
      }

      const payload = ejercicio.payload

      return {
        tipo: 'leer-elegir',
        consigna:
          payload.direccion === 'es-ko'
            ? `Elige la opción en coreano para: ${payload.espanol ?? ''}`
            : 'Lee y elige el significado correcto',
        objetivo: payload.opciones[payload.indiceCorrecto] ?? '',
        respuesta: payload.opciones[valor.indice] ?? '',
        explicacion: payload.explicacion,
        nivel,
      }
    }
    case 'ordenar-palabras': {
      if (valor.tipo !== 'orden') {
        return null
      }

      return {
        tipo: 'ordenar-palabras',
        consigna: `Ordena las palabras para decir: ${ejercicio.payload.traduccion}`,
        objetivo: ejercicio.payload.oracionCorrecta,
        respuesta: valor.palabras.join(' '),
        explicacion: ejercicio.payload.explicacion,
        nivel,
      }
    }
    case 'emparejar': {
      if (valor.tipo !== 'pares') {
        return null
      }

      const modoAudio = ejercicio.payload.modo === 'audio'
      const objetivo = ejercicio.payload.pares
        .map((par) =>
          modoAudio
            ? `${par.coreano} = ${par.audio ?? par.coreano}`
            : `${par.coreano} = ${par.espanol}`,
        )
        .join(' · ')

      return {
        tipo: 'emparejar',
        consigna: modoAudio
          ? 'Une cada letra coreana con su audio'
          : 'Empareja cada palabra coreana con su significado en español',
        objetivo,
        respuesta: `Falló ${valor.intentosFallidos} ${valor.intentosFallidos === 1 ? 'par' : 'pares'}`,
        explicacion: ejercicio.payload.explicacion,
        nivel,
      }
    }
    case 'escribir-coreano': {
      if (valor.tipo !== 'texto') {
        return null
      }

      return {
        tipo: 'escribir-coreano',
        consigna: `Traduce al coreano: ${ejercicio.payload.espanol}`,
        objetivo: ejercicio.payload.coreano,
        respuesta: valor.texto,
        explicacion: ejercicio.payload.explicacion,
        nivel,
      }
    }
    case 'completar-hueco': {
      if (valor.tipo !== 'texto') {
        return null
      }

      return {
        tipo: 'completar-hueco',
        consigna: `Completa el hueco: ${ejercicio.payload.oracionConHueco}`,
        objetivo: ejercicio.payload.respuesta,
        respuesta: valor.texto,
        explicacion: ejercicio.payload.explicacion,
        nivel,
      }
    }
    case 'construir-oracion': {
      if (valor.tipo !== 'texto') {
        return null
      }

      return {
        tipo: 'construir-oracion',
        consigna: `Construye la oración. Contexto: ${ejercicio.payload.contexto}`,
        objetivo: ejercicio.payload.oracionCorrecta,
        respuesta: valor.texto,
        explicacion: ejercicio.payload.explicacion,
        nivel,
      }
    }
    case 'detectar-error': {
      if (valor.tipo !== 'texto') {
        return null
      }

      return {
        tipo: 'detectar-error',
        consigna: `Corrige el error: ${ejercicio.payload.oracionConError}`,
        objetivo: ejercicio.payload.correccion,
        respuesta: valor.texto,
        explicacion: ejercicio.payload.explicacion,
        nivel,
      }
    }
    case 'pronunciar': {
      if (valor.tipo !== 'voz') {
        return null
      }

      return {
        tipo: 'pronunciar',
        consigna: `Pronuncia en coreano: ${ejercicio.payload.traduccion}`,
        objetivo: ejercicio.payload.coreano,
        respuesta: valor.transcripcion,
        nivel,
      }
    }
    case 'dictado': {
      if (valor.tipo !== 'voz') {
        return null
      }

      return {
        tipo: 'dictado',
        consigna: `Escribe lo que escuchas: ${ejercicio.payload.traduccion}`,
        objetivo: ejercicio.payload.coreano,
        respuesta: valor.transcripcion,
        nivel,
      }
    }
    case 'test-mixto': {
      if (valor.tipo !== 'test') {
        return null
      }

      const respuestas = new Map(
        valor.respuestas.map((respuesta) => [respuesta.preguntaId, respuesta.respuesta]),
      )
      const objetivo = ejercicio.payload.preguntas
        .map((pregunta, indice) => `${indice + 1}. ${pregunta.respuesta ?? ''}`)
        .join(' · ')
      const respuesta = ejercicio.payload.preguntas
        .map((pregunta, indice) => `${indice + 1}. ${respuestas.get(pregunta.id) ?? ''}`)
        .join(' · ')

      return {
        tipo: 'test-mixto',
        consigna: 'Test mixto de repaso',
        objetivo,
        respuesta,
        nivel,
      }
    }
    case 'lectura': {
      if (valor.tipo !== 'test') {
        return null
      }

      const respuestas = new Map(
        valor.respuestas.map((respuesta) => [respuesta.preguntaId, respuesta.respuesta]),
      )
      const objetivo = ejercicio.payload.preguntas
        .map(
          (pregunta, indice) =>
            `${indice + 1}. ${pregunta.opciones[pregunta.indiceCorrecto] ?? ''}`,
        )
        .join(' · ')
      const respuesta = ejercicio.payload.preguntas
        .map((pregunta, indice) => `${indice + 1}. ${respuestas.get(pregunta.id) ?? ''}`)
        .join(' · ')

      return {
        tipo: 'lectura',
        consigna: `Comprensión de lectura: ${ejercicio.payload.titulo ?? 'texto'}`,
        objetivo,
        respuesta,
        nivel,
      }
    }
    case 'gramatica': {
      if (valor.tipo !== 'test') {
        return null
      }

      const respuestas = new Map(
        valor.respuestas.map((respuesta) => [respuesta.preguntaId, respuesta.respuesta]),
      )
      const objetivo = ejercicio.payload.preguntas
        .map(
          (pregunta, indice) =>
            `${indice + 1}. ${pregunta.opciones[pregunta.indiceCorrecto] ?? ''}`,
        )
        .join(' · ')
      const respuesta = ejercicio.payload.preguntas
        .map((pregunta, indice) => `${indice + 1}. ${respuestas.get(pregunta.id) ?? ''}`)
        .join(' · ')

      return {
        tipo: 'gramatica',
        consigna: `Gramática: ${ejercicio.payload.reglaNombre}`,
        objetivo,
        respuesta,
        explicacion: ejercicio.payload.ensenanza.explicacion,
        nivel,
      }
    }
    case 'highlighter': {
      if (valor.tipo !== 'highlighter') {
        return null
      }

      return {
        tipo: 'highlighter',
        consigna: 'Vuelve a leer el texto y resalta las expresiones clave',
        objetivo: ejercicio.payload.fragmentos.join(' · '),
        respuesta: valor.seleccion.join(' · '),
        explicacion: ejercicio.payload.explicacion,
        nivel,
      }
    }
    case 'true-false': {
      if (valor.tipo !== 'verdadero-falso') {
        return null
      }

      const respuestas = new Map(
        valor.respuestas.map((respuesta) => [respuesta.id, respuesta.valor]),
      )
      const objetivo = ejercicio.payload.afirmaciones
        .map(
          (afirmacion, indice) => `${indice + 1}. ${afirmacion.verdadero ? 'Verdadero' : 'Falso'}`,
        )
        .join(' · ')
      const respuesta = ejercicio.payload.afirmaciones
        .map((afirmacion, indice) => {
          const elegida = respuestas.get(afirmacion.id)

          return `${indice + 1}. ${elegida === undefined ? 'Sin responder' : elegida ? 'Verdadero' : 'Falso'}`
        })
        .join(' · ')

      return {
        tipo: 'true-false',
        consigna: 'Revisa cada afirmación sobre la lección',
        objetivo,
        respuesta,
        nivel,
      }
    }
  }
}
