import type { HintEjercicio } from '@lingua/types'

import type { EjercicioReproducible } from './lecciones'

// Deriva una pista del propio contenido del ejercicio. No depende de un campo
// opcional en los seeds: todos los tipos evaluables tienen pista con la misma
// forma y se puede consultar antes de responder.
export function pistaDeEjercicio(ejercicio: EjercicioReproducible): HintEjercicio | null {
  switch (ejercicio.tipo) {
    case 'presentacion':
      return null
    case 'escuchar-elegir':
    case 'leer-elegir': {
      const correcta = ejercicio.payload.opciones[ejercicio.payload.indiceCorrecto]

      if (!correcta) {
        return { tipo: 'pista', texto: 'Descarta una opción y vuelve a intentarlo.' }
      }

      return {
        tipo: 'pista',
        texto: `La opción correcta empieza por "${correcta.slice(0, 1)}" y tiene ${correcta.length} caracteres.`,
      }
    }
    case 'ordenar-palabras':
      return {
        tipo: 'pista',
        texto: `La oración significa "${ejercicio.payload.traduccion}" y empieza por "${ejercicio.payload.oracionCorrecta.split(' ')[0] ?? ''}".`,
      }
    case 'emparejar': {
      const primero = ejercicio.payload.pares[0]

      return primero
        ? {
            tipo: 'pista',
            texto: `Un par seguro es "${primero.coreano}" = "${primero.espanol}".`,
          }
        : null
    }
    case 'escribir-coreano':
      return {
        tipo: 'pista',
        texto:
          ejercicio.payload.pista ??
          `En coreano empieza por "${ejercicio.payload.coreano.slice(0, 1)}" y tiene ${ejercicio.payload.coreano.split(/\s+/).length} palabra(s).`,
      }
    case 'completar-hueco':
      return {
        tipo: 'pista',
        texto: `La palabra del hueco empieza por "${ejercicio.payload.respuesta.slice(0, 1)}" y tiene ${ejercicio.payload.respuesta.length} letras.`,
      }
    case 'pronunciar':
      return {
        tipo: 'pista',
        texto: `Pronuncia "${ejercicio.payload.traduccion}". Guíate por la romanización "${ejercicio.payload.romanizacion}".`,
      }
    case 'dictado':
      return {
        tipo: 'pista',
        texto: `La frase que vas a escuchar significa "${ejercicio.payload.traduccion}".`,
      }
    case 'conversacion':
    case 'llamada':
      return {
        tipo: 'pista',
        texto: ejercicio.payload.situacion
          ? `${ejercicio.payload.situacion} Tema: ${ejercicio.payload.tema}.`
          : `Tema: ${ejercicio.payload.tema}.`,
      }
    case 'construir-oracion':
      return {
        tipo: 'regla',
        texto: `${ejercicio.payload.reglaNombre}: ${ejercicio.payload.reglaFormula}`,
      }
    case 'detectar-error':
      return {
        tipo: 'regla',
        texto: `Busca un error relacionado con "${ejercicio.payload.reglaNombre}": ${ejercicio.payload.reglaFormula}`,
      }
    case 'lectura':
      return {
        tipo: 'pista',
        texto: `Vuelve al texto y busca la respuesta ahí. Empieza así: "${ejercicio.payload.texto.slice(0, 60)}...".`,
      }
    case 'gramatica':
      return {
        tipo: 'regla',
        texto: `${ejercicio.payload.reglaNombre}: ${ejercicio.payload.reglaFormula}`,
      }
    case 'highlighter':
      return {
        tipo: 'pista',
        texto: `Hay ${ejercicio.payload.fragmentos.length} expresiones por resaltar. Una de ellas es "${ejercicio.payload.fragmentos[0] ?? ''}".`,
      }
    case 'true-false':
      return {
        tipo: 'pista',
        texto: `Son ${ejercicio.payload.afirmaciones.length} afirmaciones. Revisa la presentación y el vocabulario de la lección antes de responder.`,
      }
    case 'test-mixto':
      return {
        tipo: 'pista',
        texto: `Tienes ${ejercicio.payload.preguntas.length} preguntas. Revisa la presentación y el vocabulario de la lección antes de responder.`,
      }
  }
}
