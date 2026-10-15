// Regla pura de desbloqueo por nivel, sin base de datos.
//
// Es la misma regla que usa el mapa del panel: un nivel está desbloqueado si
// el anterior está completo o si la persona ya empezó el nivel. Vive aquí,
// sin imports con efectos, para que el arnés `node --experimental-strip-types`
// la cubra sin levantar la base. `panel.ts` la usa con el mapa real.

import type { NivelCEFR } from '@lingua/types'

export interface ProgresoNivel {
  tieneCurso: boolean
  total: number
  completadas: number
}

export function nivelDesbloqueadoEnMapa(
  porNivel: Map<NivelCEFR, ProgresoNivel>,
  orden: readonly NivelCEFR[],
  nivel: NivelCEFR,
): boolean {
  let anteriorCompleto = true

  for (const actual of orden) {
    const datos = porNivel.get(actual)

    if (!datos?.tieneCurso) {
      continue
    }

    const completo = datos.total > 0 && datos.completadas === datos.total
    const iniciado = datos.completadas > 0
    const desbloqueado = anteriorCompleto || iniciado

    if (actual === nivel) {
      return desbloqueado
    }

    anteriorCompleto = anteriorCompleto && completo
  }

  return false
}

// En el nivel A0 Introducción no se ofrecen el chat ni la llamada: aún no se
// forman frases y la conversación no puede continuar de forma coherente.
// Esta regla filtra las lecciones de tipo chat y llamada del nivel A0 aunque
// queden filas viejas en la base (el sembrador no borra lecciones ausentes).
export function esChatOLlamadaDeA0(nivel: NivelCEFR, tipo: string): boolean {
  return nivel === 'A0' && (tipo === 'chat' || tipo === 'llamada')
}
