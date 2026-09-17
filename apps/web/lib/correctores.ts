import type { ResultadoEjercicio, ValorEjercicio } from '@lingua/types'

import type { EjercicioReproducible } from './lecciones'

function normalizarOracion(oracion: string): string {
  return oracion.replace(/\s+/g, ' ').trim()
}

export function corregirEjercicio(
  ejercicio: EjercicioReproducible,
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
      const correcto = propuesta === correcta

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

      const completado = valor.coincidencias.length === ejercicio.payload.pares.length
      const puntaje = completado ? Math.max(50, 100 - valor.intentosFallidos * 15) : 0

      return {
        correcto: completado,
        puntaje,
        explicacion: ejercicio.payload.explicacion,
      }
    }
  }
}
