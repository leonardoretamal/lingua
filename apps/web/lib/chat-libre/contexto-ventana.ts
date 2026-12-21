import type { EsfuerzoChatLibre, ProveedorChatLibre } from '@lingua/types'

import type { ContextoVentanaChatLibre } from './esquemas'
import { CATALOGO_PROVEEDORES_CHAT_LIBRE, ajustarEsfuerzoChatLibre } from './catalogo'

// Estimador aproximado de tokens. No sustituye al tokenizador de cada
// proveedor: sirve para avisar y bloquear antes de gastar una llamada. Cuando
// el proveedor devuelve usage, esos tokens reales se guardan por mensaje.

export const TOKENS_POR_MENSAJE = 4

function esHangul(codigo: number): boolean {
  return (
    (codigo >= 0xac00 && codigo <= 0xd7a3) ||
    (codigo >= 0x1100 && codigo <= 0x11ff) ||
    (codigo >= 0x3130 && codigo <= 0x318f)
  )
}

function esCjk(codigo: number): boolean {
  return (
    (codigo >= 0x3000 && codigo <= 0x303f) ||
    (codigo >= 0x3400 && codigo <= 0x4dbf) ||
    (codigo >= 0x4e00 && codigo <= 0x9fff)
  )
}

export function estimarTokensTexto(texto: string): number {
  if (texto.length === 0) {
    return 0
  }

  let tokens = 0

  for (const caracter of texto.normalize('NFC')) {
    const codigo = caracter.codePointAt(0) ?? 0

    if (esHangul(codigo)) {
      tokens += 1
    } else if (esCjk(codigo)) {
      tokens += 1.5
    } else {
      tokens += 0.25
    }
  }

  return Math.ceil(tokens)
}

export function estimarTokensMensaje(mensaje: { contenido: string }): number {
  return estimarTokensTexto(mensaje.contenido) + TOKENS_POR_MENSAJE
}

export interface EntradaCalculoContexto {
  ventana: number
  tokensSistema: number
  resumen?: string | null
  mensajes: readonly { contenido: string }[]
  reservaSalida: number
  mensajeNuevo?: string
}

export interface ResultadoCalculoContexto {
  ventana: number
  usado: number
  restante: number
  reservaSalida: number
  porcentaje: number
  cabeNuevo: boolean
}

export function calcularUsoContexto(entrada: EntradaCalculoContexto): ResultadoCalculoContexto {
  const tokensResumen = entrada.resumen
    ? estimarTokensTexto(entrada.resumen) + TOKENS_POR_MENSAJE
    : 0
  const tokensMensajes = entrada.mensajes.reduce(
    (total, mensaje) => total + estimarTokensMensaje(mensaje),
    0,
  )
  const usado = Math.max(0, Math.ceil(entrada.tokensSistema)) + tokensResumen + tokensMensajes
  const restante = Math.max(0, entrada.ventana - usado - entrada.reservaSalida)
  const tokensNuevo =
    entrada.mensajeNuevo !== undefined
      ? estimarTokensTexto(entrada.mensajeNuevo) + TOKENS_POR_MENSAJE
      : 0
  const porcentaje = Math.min(
    100,
    Math.max(0, Math.round((usado / Math.max(1, entrada.ventana)) * 100)),
  )

  return {
    ventana: entrada.ventana,
    usado,
    restante,
    reservaSalida: entrada.reservaSalida,
    porcentaje,
    cabeNuevo: tokensNuevo <= restante,
  }
}

export function crearContextoVentana(entrada: {
  proveedor: ProveedorChatLibre
  esfuerzo: EsfuerzoChatLibre
  calculo: ResultadoCalculoContexto
}): ContextoVentanaChatLibre {
  const info = CATALOGO_PROVEEDORES_CHAT_LIBRE[entrada.proveedor]

  return {
    proveedor: entrada.proveedor,
    modelo: info.modelo,
    esfuerzo: entrada.esfuerzo,
    ventana: entrada.calculo.ventana,
    usado: entrada.calculo.usado,
    restante: entrada.calculo.restante,
    reservaSalida: entrada.calculo.reservaSalida,
    porcentaje: entrada.calculo.porcentaje,
    estimado: true,
  }
}

export function recalcularContextoVentana(
  contexto: ContextoVentanaChatLibre,
  proveedor: ProveedorChatLibre,
  esfuerzo: EsfuerzoChatLibre,
): ContextoVentanaChatLibre {
  const info = CATALOGO_PROVEEDORES_CHAT_LIBRE[proveedor]
  const esfuerzoAjustado = ajustarEsfuerzoChatLibre(proveedor, esfuerzo)
  const ventana = info.contexto
  const usado = contexto.usado
  const restante = Math.max(0, ventana - usado - contexto.reservaSalida)
  const porcentaje = Math.min(100, Math.max(0, Math.round((usado / Math.max(1, ventana)) * 100)))

  return {
    proveedor,
    modelo: info.modelo,
    esfuerzo: esfuerzoAjustado,
    ventana,
    usado,
    restante,
    reservaSalida: contexto.reservaSalida,
    porcentaje,
    estimado: true,
  }
}
