import { CHAT_LIMITES } from '@lingua/config'

import type { CuotaChatLibre } from './esquemas'

export const LIMITE_MENSAJES_CHAT_LIBRE = CHAT_LIMITES.mensajesDiariosGratuito

export function construirCuotaChatLibre(entrada: {
  usados: number
  limite: number
  fecha: string
  zonaHoraria: string
  reinicioEn: string
}): CuotaChatLibre {
  const usados = Math.max(0, Math.min(entrada.limite, entrada.usados))

  return {
    limite: entrada.limite,
    usados,
    restantes: Math.max(0, entrada.limite - usados),
    fecha: entrada.fecha,
    zonaHoraria: entrada.zonaHoraria,
    reinicioEn: entrada.reinicioEn,
    tier: 'gratuito',
  }
}

export function puedeReservarMensajeChat(usados: number, limite: number): boolean {
  return usados < limite
}
