import type { NivelCEFR } from '@lingua/types'

export const UMBRALES_NIVEL = [
  0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200, 4000, 5000, 6200, 7600, 9200, 11000,
]

// El nivel no tiene techo: del nivel 16 en adelante cada tramo pide 200 XP
// mas que el anterior (1800, 2000, 2200, ...), en linea con el final de la
// tabla, donde los saltos ya crecen de a 200 por nivel.
const UMBRAL_BASE_FORMULA = 11000
const SALTO_FINAL_TABLA = 1800
const CRECIMIENTO_POR_NIVEL = 200

export function umbralParaIndice(indice: number): number {
  if (indice < UMBRALES_NIVEL.length) {
    return UMBRALES_NIVEL[indice] ?? 0
  }

  const tramosExtra = indice - (UMBRALES_NIVEL.length - 1)

  return (
    UMBRAL_BASE_FORMULA +
    SALTO_FINAL_TABLA * tramosExtra +
    (CRECIMIENTO_POR_NIVEL / 2) * tramosExtra * (tramosExtra + 1)
  )
}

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

// Puntaje minimo para aprobar la prueba de nivel y cerrar el nivel. Las
// lecciones de chat y de llamada usan su propio umbral de 70.
export const UMBRAL_APROBACION_PRUEBA_NIVEL = 80

// Puntaje minimo para completar una leccion regular. Es el mismo numero que
// usa el servidor al validar el progreso, y la UI lo muestra en el cierre.
export const UMBRAL_APROBACION_LECCION = 60

export const OPCIONES_META_DIARIA = [5, 10, 15] as const

// Duracion de una sesion de estudio del plan semanal. Es independiente de la
// meta diaria: el plan decide en que dias se practica y cuanto dura la sesion.
export const OPCIONES_MINUTOS_SESION = [5, 10, 15, 20] as const

export const LIMITE_REPASOS_SESION = 20

export const XP_POR_DIARIO = 20

export const XP_POR_RETO = 40

export const NIVELES_CEFR: NivelCEFR[] = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']

export interface NivelXp {
  nivel: number
  xpEnNivel: number
  xpDelNivel: number
  progreso: number
}

export function calcularNivel(totalXp: number): NivelXp {
  let indiceNivel = 0

  while (totalXp >= umbralParaIndice(indiceNivel + 1)) {
    indiceNivel += 1
  }

  const xpBase = umbralParaIndice(indiceNivel)
  const xpSiguiente = umbralParaIndice(indiceNivel + 1)
  const xpDelNivel = xpSiguiente - xpBase
  const xpEnNivel = totalXp - xpBase

  return {
    nivel: indiceNivel + 1,
    xpEnNivel,
    xpDelNivel,
    progreso: xpDelNivel === 0 ? 1 : xpEnNivel / xpDelNivel,
  }
}
