import { Temporal } from 'temporal-polyfill'

export interface EstadoSm2 {
  easeFactor: number
  interval: number
  repetitions: number
  failureCount: number
  nextReview: Date
}

export const CALIDAD_MINIMA_APROBADA = 3

export function calidadDesdePuntaje(puntaje: number): number {
  const limitado = Math.max(0, Math.min(100, puntaje))
  return Math.min(5, Math.max(0, Math.round(limitado / 20)))
}

export function calcularSm2(estado: EstadoSm2, calidad: number, ahora: Date): EstadoSm2 {
  const factorAjustado = Math.max(
    1.3,
    estado.easeFactor + (0.1 - (5 - calidad) * (0.08 + (5 - calidad) * 0.02)),
  )

  if (calidad < CALIDAD_MINIMA_APROBADA) {
    return {
      easeFactor: factorAjustado,
      interval: 1,
      repetitions: 0,
      failureCount: estado.failureCount + 1,
      nextReview: sumarDias(ahora, 1),
    }
  }

  const repeticiones = estado.repetitions + 1
  let intervalo = 1

  if (repeticiones === 2) {
    intervalo = 6
  } else if (repeticiones > 2) {
    intervalo = Math.max(1, Math.round(estado.interval * factorAjustado))
  }

  return {
    easeFactor: factorAjustado,
    interval: intervalo,
    repetitions: repeticiones,
    failureCount: estado.failureCount,
    nextReview: sumarDias(ahora, intervalo),
  }
}

function sumarDias(fecha: Date, dias: number): Date {
  const instante = Temporal.Instant.fromEpochMilliseconds(fecha.getTime())
  const enUtc = instante.toZonedDateTimeISO('UTC').add({ days: dias })

  return new Date(enUtc.toInstant().epochMilliseconds)
}
