import type { NivelCEFR } from '@lingua/types'

export const UMBRALES_NIVEL = [
  0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200, 4000, 5000, 6200, 7600, 9200, 11000,
]

export const XP_POR_MINUTO_META = 6

export const XP_POR_DIFICULTAD: Record<number, number> = {
  1: 10,
  2: 20,
  3: 30,
  4: 40,
  5: 50,
}

export function calcularXpEjercicio(dificultad: number, puntaje: number): number {
  const xpBase = XP_POR_DIFICULTAD[dificultad] ?? 10
  const factor = Math.max(0, Math.min(100, puntaje)) / 100
  return Math.round(xpBase * factor)
}

export const OPCIONES_META_DIARIA = [5, 10, 15] as const

export const LIMITE_REPASOS_SESION = 20

export const XP_POR_DIARIO = 20

export const XP_POR_RETO = 40

export const NIVELES_CEFR: NivelCEFR[] = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']

export const NIVELES_GRAMATICA_LIBRES: NivelCEFR[] = ['A0', 'A1', 'A2']

export interface NivelXp {
  nivel: number
  xpEnNivel: number
  xpDelNivel: number
  progreso: number
}

export function calcularNivel(totalXp: number): NivelXp {
  let indiceNivel = 0

  for (let indice = 0; indice < UMBRALES_NIVEL.length; indice += 1) {
    const umbral = UMBRALES_NIVEL[indice]

    if (umbral !== undefined && totalXp >= umbral) {
      indiceNivel = indice
    }
  }

  const xpBase = UMBRALES_NIVEL[indiceNivel] ?? 0
  const xpSiguiente = UMBRALES_NIVEL[indiceNivel + 1]

  if (xpSiguiente === undefined) {
    return {
      nivel: indiceNivel + 1,
      xpEnNivel: totalXp - xpBase,
      xpDelNivel: 0,
      progreso: 1,
    }
  }

  const xpDelNivel = xpSiguiente - xpBase
  const xpEnNivel = totalXp - xpBase

  return {
    nivel: indiceNivel + 1,
    xpEnNivel,
    xpDelNivel,
    progreso: xpDelNivel === 0 ? 1 : xpEnNivel / xpDelNivel,
  }
}
