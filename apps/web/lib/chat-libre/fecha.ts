import { Temporal } from 'temporal-polyfill'

export const ZONA_HORARIA_CHAT_POR_DEFECTO = 'America/Lima'

export function normalizarZonaHorariaChat(zona: string | null | undefined): string {
  if (!zona) {
    return ZONA_HORARIA_CHAT_POR_DEFECTO
  }

  try {
    Temporal.Now.zonedDateTimeISO(zona)
    return zona
  } catch {
    return ZONA_HORARIA_CHAT_POR_DEFECTO
  }
}

export interface DiaYReinicioChat {
  fecha: string
  zonaHoraria: string
  reinicioEn: string
}

export function calcularDiaYReinicioChat(
  zonaHoraria: string,
  instante: Temporal.Instant = Temporal.Now.instant(),
): DiaYReinicioChat {
  const zona = normalizarZonaHorariaChat(zonaHoraria)
  const ahora = instante.toZonedDateTimeISO(zona)
  const fecha = ahora.toPlainDate().toString()
  const manana = ahora.toPlainDate().add({ days: 1 })
  const reinicio = Temporal.ZonedDateTime.from({
    timeZone: zona,
    year: manana.year,
    month: manana.month,
    day: manana.day,
    hour: 0,
    minute: 0,
    second: 0,
  })

  return {
    fecha,
    zonaHoraria: zona,
    reinicioEn: reinicio.toInstant().toString(),
  }
}
