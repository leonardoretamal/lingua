import { CHAT_LIMITES } from '@lingua/config'
import type { EsfuerzoChatLibre, ProveedorChatLibre } from '@lingua/types'

import { ejecutarCascada } from '../ia/cascada'
import { ErrorConfiguracionIa, ErrorProveedoresIa } from '../ia/errores'
import {
  desenvolverGeneracionChatLibre,
  generarChatLibre,
  generarResumenChatLibre,
  generarSugerenciasChatLibre,
} from '../ia/generar'
import {
  CASCADA_CONVERSACION,
  ORDEN_PROVEEDORES_CONVERSACION,
  proveedorConfigurado,
  TIMEOUTS_PROVEEDORES_CONVERSACION,
} from '../ia/proveedores'
import {
  actualizarConversacionChat,
  buscarMensajesPorClaveChat,
  crearConversacionChat,
  eliminarConversacionChat,
  esConflictoUnicoChat,
  guardarMensajesEnviadosChat,
  guardarPreferenciasChat,
  guardarResumenConversacionChat,
  listarConversacionesChat,
  listarMensajesChat,
  obtenerConversacionChatPropia,
  obtenerMensajesActivosChat,
  obtenerPreferenciasChat,
} from './conversaciones'
import {
  PROVEEDORES_CHAT_LIBRE,
  ajustarEsfuerzoChatLibre,
  esfuerzoSoportadoChatLibre,
  esProveedorChatLibre,
  obtenerInfoProveedorChatLibre,
} from './catalogo'
import { obtenerContextoChatLibre, type ContextoChatLibre } from './contexto'
import { calcularUsoContexto, crearContextoVentana, estimarTokensTexto } from './contexto-ventana'
import {
  devolverReservaChat,
  obtenerCuotaChatLibre,
  registrarTokensChat,
  reservarMensajeChat,
} from './cuota'
import {
  esquemaRespuestaChatLibreIa,
  esquemaResumenChatLibreIa,
  esquemaSugerenciasIaRespuestaChatLibre,
  type ContextoAprendizajeChatLibre,
  type ContextoVentanaChatLibre,
  type ConversacionChatLibre,
  type MensajeChatLibre,
  type PreferenciasChatLibre,
  type RespuestaActualizarConversacionChatLibre,
  type RespuestaCompactarChatLibre,
  type RespuestaCrearConversacionChatLibre,
  type RespuestaDetalleConversacionChatLibre,
  type RespuestaEnviarMensajeChatLibre,
  type RespuestaMasSugerenciasChatLibre,
} from './esquemas'
import {
  normalizarRespuestaChatLibre,
  normalizarResumenChatLibre,
  normalizarSugerenciasChatLibre,
} from './normalizacion'
import {
  promptChatLibre,
  type ContextoChatLibrePrompt,
  type MensajeHistorialChatLibre,
} from './prompts'
import { obtenerSugerenciasDeterministas } from './sugerencias'
import { generarTituloConversacion, TITULO_CONVERSACION_POR_DEFECTO } from './titulo'

export type ResultadoServicioChat<T> =
  | { ok: true; data: T }
  | {
      ok: false
      estado: number
      codigo: string
      error: string
      detalles?: Record<string, unknown>
    }

function errorServicio(
  estado: number,
  codigo: string,
  error: string,
  detalles?: Record<string, unknown>,
): {
  ok: false
  estado: number
  codigo: string
  error: string
  detalles?: Record<string, unknown>
} {
  return { ok: false, estado, codigo, error, detalles }
}

export function proveedoresDisponiblesChatLibre(): ProveedorChatLibre[] {
  return ORDEN_PROVEEDORES_CONVERSACION.filter(
    (proveedor): proveedor is ProveedorChatLibre =>
      esProveedorChatLibre(proveedor) && proveedorConfigurado(proveedor),
  )
}

function contextoAprendizaje(contexto: ContextoChatLibre): ContextoAprendizajeChatLibre {
  return {
    nivelCefr: contexto.nivelCefr,
    cursoTitulo: contexto.cursoTitulo,
    unidadTitulo: contexto.unidadTitulo,
    leccionTitulo: contexto.leccionTitulo,
  }
}

function convertirHistorial(mensajes: MensajeChatLibre[]): MensajeHistorialChatLibre[] {
  return mensajes
    .filter((mensaje) => mensaje.rol === 'usuario' || mensaje.rol === 'asistente')
    .map((mensaje) => ({
      rol: mensaje.rol === 'usuario' ? 'usuario' : 'asistente',
      contenido: mensaje.contenido,
      bloques: mensaje.bloques,
    }))
}

function contenidoParaEstimar(mensaje: MensajeChatLibre): string {
  if (mensaje.bloques.length === 0) {
    return mensaje.contenido
  }

  const bloques = mensaje.bloques
    .map((bloque) => `${bloque.coreano} ${bloque.romanizacion} ${bloque.traduccion}`)
    .join(' ')

  return `${mensaje.contenido} ${bloques}`
}

function estimarTokensFijosChat(contexto: ContextoChatLibrePrompt): number {
  const { sistema, usuario } = promptChatLibre({
    contexto,
    resumen: null,
    historial: [],
    mensajeUsuario: '',
  })

  return estimarTokensTexto(sistema) + estimarTokensTexto(usuario)
}

function calcularContextoVentanaChat(entrada: {
  proveedor: ProveedorChatLibre
  esfuerzo: EsfuerzoChatLibre
  contexto: ContextoChatLibrePrompt
  resumen: string | null
  mensajes: MensajeChatLibre[]
  mensajeNuevo?: string
}): { contexto: ContextoVentanaChatLibre; cabeNuevo: boolean } {
  const info = obtenerInfoProveedorChatLibre(entrada.proveedor)
  const reservaSalida = Math.min(CHAT_LIMITES.maxTokensSalida, info.salidaMaxima)
  const calculo = calcularUsoContexto({
    ventana: info.contexto,
    tokensSistema: estimarTokensFijosChat(entrada.contexto),
    resumen: entrada.resumen,
    mensajes: entrada.mensajes.map((mensaje) => ({
      contenido: contenidoParaEstimar(mensaje),
    })),
    reservaSalida,
    mensajeNuevo: entrada.mensajeNuevo,
  })

  return {
    contexto: crearContextoVentana({
      proveedor: entrada.proveedor,
      esfuerzo: entrada.esfuerzo,
      calculo,
    }),
    cabeNuevo: calculo.cabeNuevo,
  }
}

interface SeleccionChat {
  proveedor: ProveedorChatLibre
  esfuerzo: EsfuerzoChatLibre
}

function resolverSeleccionChat(entrada: {
  proveedorSolicitado?: ProveedorChatLibre
  esfuerzoSolicitado?: EsfuerzoChatLibre
  preferencias: PreferenciasChatLibre
  conversacion?: ConversacionChatLibre | null
  disponibles: ProveedorChatLibre[]
  permitirSinDisponibles: boolean
}):
  | { ok: true; seleccion: SeleccionChat }
  | { ok: false; estado: number; codigo: string; error: string } {
  const disponibles =
    entrada.disponibles.length > 0
      ? entrada.disponibles
      : entrada.permitirSinDisponibles
        ? [...PROVEEDORES_CHAT_LIBRE]
        : []

  if (disponibles.length === 0) {
    return {
      ok: false,
      estado: 503,
      codigo: 'IA_NO_DISPONIBLE',
      error: 'El servicio de IA no está disponible. Intenta de nuevo.',
    }
  }

  if (entrada.proveedorSolicitado && !entrada.disponibles.includes(entrada.proveedorSolicitado)) {
    return {
      ok: false,
      estado: 400,
      codigo: 'PROVEEDOR_NO_DISPONIBLE',
      error: 'El proveedor elegido no está configurado. Elige otro disponible.',
    }
  }

  const proveedor =
    entrada.proveedorSolicitado ??
    (entrada.conversacion?.proveedor && disponibles.includes(entrada.conversacion.proveedor)
      ? entrada.conversacion.proveedor
      : undefined) ??
    (entrada.preferencias.proveedor && disponibles.includes(entrada.preferencias.proveedor)
      ? entrada.preferencias.proveedor
      : undefined) ??
    disponibles[0]

  if (!proveedor) {
    return {
      ok: false,
      estado: 503,
      codigo: 'IA_NO_DISPONIBLE',
      error: 'El servicio de IA no está disponible. Intenta de nuevo.',
    }
  }

  if (
    entrada.esfuerzoSolicitado &&
    !esfuerzoSoportadoChatLibre(proveedor, entrada.esfuerzoSolicitado)
  ) {
    return {
      ok: false,
      estado: 400,
      codigo: 'ESFUERZO_NO_SOPORTADO',
      error: 'Ese nivel de esfuerzo no está disponible para el proveedor elegido.',
    }
  }

  const esfuerzoBase =
    entrada.conversacion?.proveedor === proveedor
      ? entrada.conversacion.esfuerzo
      : entrada.preferencias.esfuerzo

  return {
    ok: true,
    seleccion: {
      proveedor,
      esfuerzo: ajustarEsfuerzoChatLibre(proveedor, entrada.esfuerzoSolicitado ?? esfuerzoBase),
    },
  }
}

function esErrorIa(excepcion: unknown): boolean {
  return excepcion instanceof ErrorProveedoresIa || excepcion instanceof ErrorConfiguracionIa
}

function errorIaNoDisponible(): ResultadoServicioChat<never> {
  return errorServicio(
    503,
    'IA_NO_DISPONIBLE',
    'El servicio de IA no está disponible. Intenta de nuevo.',
  )
}

export async function obtenerDetalleConversacionChat(
  usuarioId: string,
  conversacionId: string,
  opciones: { cursor?: string | null; limite?: number } = {},
): Promise<ResultadoServicioChat<RespuestaDetalleConversacionChatLibre>> {
  const conversacion = await obtenerConversacionChatPropia(usuarioId, conversacionId)

  if (!conversacion) {
    return errorServicio(404, 'NO_ENCONTRADA', 'La conversación no existe o ya no está disponible.')
  }

  const [lista, cuota, preferencias, contexto] = await Promise.all([
    listarMensajesChat(usuarioId, conversacionId, opciones),
    obtenerCuotaChatLibre(usuarioId),
    obtenerPreferenciasChat(usuarioId),
    obtenerContextoChatLibre(usuarioId),
  ])
  const disponibles = proveedoresDisponiblesChatLibre()
  const seleccion = resolverSeleccionChat({
    preferencias,
    conversacion,
    disponibles,
    permitirSinDisponibles: true,
  })

  if (!seleccion.ok) {
    return errorServicio(seleccion.estado, seleccion.codigo, seleccion.error)
  }

  const activos = await obtenerMensajesActivosChat(
    usuarioId,
    conversacionId,
    conversacion.resumenHasta ? new Date(conversacion.resumenHasta) : null,
  )
  const { contexto: contextoVentana } = calcularContextoVentanaChat({
    proveedor: seleccion.seleccion.proveedor,
    esfuerzo: seleccion.seleccion.esfuerzo,
    contexto,
    resumen: conversacion.resumen,
    mensajes: activos,
  })

  return {
    ok: true,
    data: {
      conversacion,
      mensajes: lista.mensajes,
      siguienteCursor: lista.siguienteCursor,
      cuota,
      contexto: contextoVentana,
      sugerencias: obtenerSugerenciasDeterministas(contexto),
      preferencias,
      contextoAprendizaje: contextoAprendizaje(contexto),
    },
  }
}

export async function crearNuevaConversacionChat(
  usuarioId: string,
  solicitud: { proveedor?: ProveedorChatLibre; esfuerzo?: EsfuerzoChatLibre },
): Promise<ResultadoServicioChat<RespuestaCrearConversacionChatLibre>> {
  const disponibles = proveedoresDisponiblesChatLibre()

  if (disponibles.length === 0) {
    return errorIaNoDisponible()
  }

  const [preferencias, contexto, cuota] = await Promise.all([
    obtenerPreferenciasChat(usuarioId),
    obtenerContextoChatLibre(usuarioId),
    obtenerCuotaChatLibre(usuarioId),
  ])
  const seleccion = resolverSeleccionChat({
    proveedorSolicitado: solicitud.proveedor,
    esfuerzoSolicitado: solicitud.esfuerzo,
    preferencias,
    disponibles,
    permitirSinDisponibles: false,
  })

  if (!seleccion.ok) {
    return errorServicio(seleccion.estado, seleccion.codigo, seleccion.error)
  }

  const conversacion = await crearConversacionChat(usuarioId, {
    nivelCefr: contexto.nivelCefr,
    proveedor: seleccion.seleccion.proveedor,
    esfuerzo: seleccion.seleccion.esfuerzo,
  })
  await guardarPreferenciasChat(
    usuarioId,
    seleccion.seleccion.proveedor,
    seleccion.seleccion.esfuerzo,
  )
  const { contexto: contextoVentana } = calcularContextoVentanaChat({
    proveedor: seleccion.seleccion.proveedor,
    esfuerzo: seleccion.seleccion.esfuerzo,
    contexto,
    resumen: null,
    mensajes: [],
  })

  return {
    ok: true,
    data: {
      conversacion,
      cuota,
      contexto: contextoVentana,
      sugerencias: obtenerSugerenciasDeterministas(contexto),
      contextoAprendizaje: contextoAprendizaje(contexto),
    },
  }
}

export async function listarConversacionesServicioChat(
  usuarioId: string,
  opciones: { cursor?: string | null; limite?: number } = {},
) {
  return listarConversacionesChat(usuarioId, opciones)
}

export async function actualizarConversacionServicioChat(
  usuarioId: string,
  conversacionId: string,
  cambios: {
    titulo?: string
    proveedor?: ProveedorChatLibre
    esfuerzo?: EsfuerzoChatLibre
  },
): Promise<ResultadoServicioChat<RespuestaActualizarConversacionChatLibre>> {
  const conversacion = await obtenerConversacionChatPropia(usuarioId, conversacionId)

  if (!conversacion) {
    return errorServicio(404, 'NO_ENCONTRADA', 'La conversación no existe o ya no está disponible.')
  }

  const disponibles = proveedoresDisponiblesChatLibre()
  const preferencias = await obtenerPreferenciasChat(usuarioId)
  const seleccion = resolverSeleccionChat({
    proveedorSolicitado: cambios.proveedor,
    esfuerzoSolicitado: cambios.esfuerzo,
    preferencias,
    conversacion,
    disponibles,
    permitirSinDisponibles: cambios.proveedor === undefined && cambios.esfuerzo === undefined,
  })

  if (!seleccion.ok) {
    return errorServicio(seleccion.estado, seleccion.codigo, seleccion.error)
  }

  const actualizarSeleccion = cambios.proveedor !== undefined || cambios.esfuerzo !== undefined
  const actualizada = await actualizarConversacionChat(usuarioId, conversacionId, {
    titulo: cambios.titulo,
    proveedor: actualizarSeleccion ? seleccion.seleccion.proveedor : undefined,
    esfuerzo: actualizarSeleccion ? seleccion.seleccion.esfuerzo : undefined,
  })

  if (!actualizada) {
    return errorServicio(404, 'NO_ENCONTRADA', 'La conversación no existe o ya no está disponible.')
  }

  if (actualizarSeleccion) {
    await guardarPreferenciasChat(
      usuarioId,
      seleccion.seleccion.proveedor,
      seleccion.seleccion.esfuerzo,
    )
  }

  const [contexto, activos] = await Promise.all([
    obtenerContextoChatLibre(usuarioId),
    obtenerMensajesActivosChat(
      usuarioId,
      conversacionId,
      actualizada.resumenHasta ? new Date(actualizada.resumenHasta) : null,
    ),
  ])
  const { contexto: contextoVentana } = calcularContextoVentanaChat({
    proveedor: seleccion.seleccion.proveedor,
    esfuerzo: seleccion.seleccion.esfuerzo,
    contexto,
    resumen: actualizada.resumen,
    mensajes: activos,
  })

  return { ok: true, data: { conversacion: actualizada, contexto: contextoVentana } }
}

export async function eliminarConversacionServicioChat(
  usuarioId: string,
  conversacionId: string,
): Promise<ResultadoServicioChat<{ eliminada: true }>> {
  const eliminada = await eliminarConversacionChat(usuarioId, conversacionId)

  if (!eliminada) {
    return errorServicio(404, 'NO_ENCONTRADA', 'La conversación no existe o ya no está disponible.')
  }

  return { ok: true, data: { eliminada: true } }
}

export async function enviarMensajeChatServicio(
  usuarioId: string,
  conversacionId: string,
  solicitud: {
    contenido: string
    proveedor?: ProveedorChatLibre
    esfuerzo?: EsfuerzoChatLibre
    claveIdempotencia: string
  },
): Promise<ResultadoServicioChat<RespuestaEnviarMensajeChatLibre>> {
  const conversacion = await obtenerConversacionChatPropia(usuarioId, conversacionId)

  if (!conversacion) {
    return errorServicio(404, 'NO_ENCONTRADA', 'La conversación no existe o ya no está disponible.')
  }

  const existentes = await buscarMensajesPorClaveChat(
    usuarioId,
    conversacionId,
    solicitud.claveIdempotencia,
  )

  if (existentes) {
    const disponibles = proveedoresDisponiblesChatLibre()
    const [cuota, preferencias, contexto] = await Promise.all([
      obtenerCuotaChatLibre(usuarioId),
      obtenerPreferenciasChat(usuarioId),
      obtenerContextoChatLibre(usuarioId),
    ])
    const seleccion = resolverSeleccionChat({
      proveedorSolicitado: solicitud.proveedor,
      esfuerzoSolicitado: solicitud.esfuerzo,
      preferencias,
      conversacion,
      disponibles,
      permitirSinDisponibles: true,
    })

    if (!seleccion.ok) {
      return errorServicio(seleccion.estado, seleccion.codigo, seleccion.error)
    }

    const activos = await obtenerMensajesActivosChat(
      usuarioId,
      conversacionId,
      conversacion.resumenHasta ? new Date(conversacion.resumenHasta) : null,
    )
    const { contexto: contextoVentana } = calcularContextoVentanaChat({
      proveedor: seleccion.seleccion.proveedor,
      esfuerzo: seleccion.seleccion.esfuerzo,
      contexto,
      resumen: conversacion.resumen,
      mensajes: activos,
    })

    return {
      ok: true,
      data: {
        mensajeUsuario: existentes.usuario,
        mensajeAsistente: existentes.asistente,
        conversacion,
        cuota,
        contexto: contextoVentana,
      },
    }
  }

  const disponibles = proveedoresDisponiblesChatLibre()

  if (disponibles.length === 0) {
    return errorIaNoDisponible()
  }

  const [preferencias, contexto] = await Promise.all([
    obtenerPreferenciasChat(usuarioId),
    obtenerContextoChatLibre(usuarioId),
  ])
  const seleccion = resolverSeleccionChat({
    proveedorSolicitado: solicitud.proveedor,
    esfuerzoSolicitado: solicitud.esfuerzo,
    preferencias,
    conversacion,
    disponibles,
    permitirSinDisponibles: false,
  })

  if (!seleccion.ok) {
    return errorServicio(seleccion.estado, seleccion.codigo, seleccion.error)
  }

  const { proveedor, esfuerzo } = seleccion.seleccion
  const activos = await obtenerMensajesActivosChat(
    usuarioId,
    conversacionId,
    conversacion.resumenHasta ? new Date(conversacion.resumenHasta) : null,
  )
  const { contexto: contextoVentanaActual, cabeNuevo } = calcularContextoVentanaChat({
    proveedor,
    esfuerzo,
    contexto,
    resumen: conversacion.resumen,
    mensajes: activos,
    mensajeNuevo: solicitud.contenido,
  })

  if (activos.length >= CHAT_LIMITES.maxMensajesEnviadosAlModelo) {
    return errorServicio(
      409,
      'CONTEXTO_LLENO',
      'La conversación ya tiene el máximo de mensajes que caben en el contexto del modelo. Compacta los mensajes antiguos o inicia una conversación nueva.',
      { contexto: contextoVentanaActual, motivo: 'historial' },
    )
  }

  if (!cabeNuevo) {
    return errorServicio(
      409,
      'CONTEXTO_LLENO',
      'Tu mensaje no cabe en el contexto que queda del modelo. Compacta los mensajes antiguos o inicia una conversación nueva.',
      { contexto: contextoVentanaActual, motivo: 'tokens' },
    )
  }

  const reserva = await reservarMensajeChat(usuarioId)

  if (!reserva.ok) {
    return errorServicio(
      429,
      'CUOTA_AGOTADA',
      'Ya usaste tus mensajes de hoy del plan gratuito. Vuelve después del reinicio o espera a mañana.',
      { cuota: reserva.cuota },
    )
  }

  const info = obtenerInfoProveedorChatLibre(proveedor)
  let resultado

  try {
    resultado = await ejecutarCascada({
      ...CASCADA_CONVERSACION,
      proveedores: disponibles,
      timeoutPorProveedor: TIMEOUTS_PROVEEDORES_CONVERSACION,
      endpoint: '/api/chat-libre/conversaciones/mensajes',
      userId: usuarioId,
      entrada: {
        conversacionId,
        claveIdempotencia: solicitud.claveIdempotencia,
        proveedor,
        esfuerzo,
        mensajes: activos.length,
      },
      resumen: {
        proveedorSolicitado: proveedor,
        esfuerzo,
        modelo: info.modelo,
        mensajes: activos.length,
        longitudMensaje: solicitud.contenido.length,
      },
      proveedorPreferido: proveedor,
      esfuerzo,
      sinCache: true,
      sinContenidoEnLogs: true,
      validar: (valorBruto) => esquemaRespuestaChatLibreIa.parse(valorBruto),
      normalizar: normalizarRespuestaChatLibre,
      desenvolverResultado: desenvolverGeneracionChatLibre,
      ejecutar: (modelo, signal, proveedorIntento) => {
        if (!esProveedorChatLibre(proveedorIntento)) {
          throw new Error('Proveedor no válido para el chat libre')
        }

        return generarChatLibre(
          modelo,
          {
            contexto,
            resumen: conversacion.resumen,
            historial: convertirHistorial(activos),
            mensajeUsuario: solicitud.contenido,
          },
          signal,
          proveedorIntento,
          esfuerzo,
        )
      },
    })
  } catch (excepcion) {
    await devolverReservaChat(usuarioId, reserva.fecha)

    if (esErrorIa(excepcion)) {
      return errorIaNoDisponible()
    }

    throw excepcion
  }

  const nuevoTitulo =
    conversacion.titulo === TITULO_CONVERSACION_POR_DEFECTO
      ? generarTituloConversacion(solicitud.contenido)
      : null
  let guardado

  try {
    guardado = await guardarMensajesEnviadosChat({
      usuarioId,
      conversacionId,
      contenidoUsuario: solicitud.contenido,
      contenidoAsistente: resultado.valor.respuesta,
      bloques: resultado.valor.bloques,
      metadata: resultado.metadata,
      proveedor,
      esfuerzo,
      claveIdempotencia: solicitud.claveIdempotencia,
      nuevoTitulo,
    })
  } catch (excepcion) {
    await devolverReservaChat(usuarioId, reserva.fecha)

    if (esConflictoUnicoChat(excepcion)) {
      const repetidos = await buscarMensajesPorClaveChat(
        usuarioId,
        conversacionId,
        solicitud.claveIdempotencia,
      )

      if (repetidos) {
        const [cuota, actual, contextoActual, activosActuales] = await Promise.all([
          obtenerCuotaChatLibre(usuarioId),
          obtenerConversacionChatPropia(usuarioId, conversacionId),
          obtenerContextoChatLibre(usuarioId),
          obtenerMensajesActivosChat(
            usuarioId,
            conversacionId,
            conversacion.resumenHasta ? new Date(conversacion.resumenHasta) : null,
          ),
        ])
        const { contexto: contextoVentana } = calcularContextoVentanaChat({
          proveedor,
          esfuerzo,
          contexto: contextoActual,
          resumen: actual?.resumen ?? conversacion.resumen,
          mensajes: activosActuales,
        })

        return {
          ok: true,
          data: {
            mensajeUsuario: repetidos.usuario,
            mensajeAsistente: repetidos.asistente,
            conversacion: actual ?? conversacion,
            cuota,
            contexto: contextoVentana,
          },
        }
      }
    }

    throw excepcion
  }

  await registrarTokensChat(usuarioId, reserva.fecha, resultado.uso)
  const [cuota, actual] = await Promise.all([
    obtenerCuotaChatLibre(usuarioId),
    obtenerConversacionChatPropia(usuarioId, conversacionId),
  ])
  const activosDespues = [...activos, guardado.mensajeUsuario, guardado.mensajeAsistente]
  const { contexto: contextoVentana } = calcularContextoVentanaChat({
    proveedor,
    esfuerzo,
    contexto,
    resumen: actual?.resumen ?? conversacion.resumen,
    mensajes: activosDespues,
  })

  return {
    ok: true,
    data: {
      mensajeUsuario: guardado.mensajeUsuario,
      mensajeAsistente: guardado.mensajeAsistente,
      conversacion: actual ?? conversacion,
      cuota,
      contexto: contextoVentana,
    },
  }
}

export async function compactarConversacionChatServicio(
  usuarioId: string,
  conversacionId: string,
  solicitud: { proveedor?: ProveedorChatLibre; esfuerzo?: EsfuerzoChatLibre },
): Promise<ResultadoServicioChat<RespuestaCompactarChatLibre>> {
  const conversacion = await obtenerConversacionChatPropia(usuarioId, conversacionId)

  if (!conversacion) {
    return errorServicio(404, 'NO_ENCONTRADA', 'La conversación no existe o ya no está disponible.')
  }

  const disponibles = proveedoresDisponiblesChatLibre()

  if (disponibles.length === 0) {
    return errorIaNoDisponible()
  }

  const [preferencias, contexto] = await Promise.all([
    obtenerPreferenciasChat(usuarioId),
    obtenerContextoChatLibre(usuarioId),
  ])
  const seleccion = resolverSeleccionChat({
    proveedorSolicitado: solicitud.proveedor,
    esfuerzoSolicitado: solicitud.esfuerzo,
    preferencias,
    conversacion,
    disponibles,
    permitirSinDisponibles: false,
  })

  if (!seleccion.ok) {
    return errorServicio(seleccion.estado, seleccion.codigo, seleccion.error)
  }

  const { proveedor, esfuerzo } = seleccion.seleccion
  const activos = await obtenerMensajesActivosChat(
    usuarioId,
    conversacionId,
    conversacion.resumenHasta ? new Date(conversacion.resumenHasta) : null,
  )

  if (activos.length === 0) {
    return errorServicio(
      409,
      'NADA_QUE_COMPACTAR',
      'No hay mensajes nuevos para compactar en esta conversación.',
    )
  }

  const cantidadParaResumir = activos.length > 4 ? activos.length - 4 : activos.length
  const paraResumir = activos.slice(0, cantidadParaResumir)
  const restantes = activos.slice(cantidadParaResumir)
  const ultimoResumido = paraResumir[paraResumir.length - 1]

  if (!ultimoResumido || paraResumir.length === 0) {
    return errorServicio(
      409,
      'NADA_QUE_COMPACTAR',
      'No hay mensajes antiguos suficientes para compactar.',
    )
  }

  const reserva = await reservarMensajeChat(usuarioId)

  if (!reserva.ok) {
    return errorServicio(
      429,
      'CUOTA_AGOTADA',
      'Ya usaste tus mensajes de hoy del plan gratuito. Vuelve después del reinicio o espera a mañana.',
      { cuota: reserva.cuota },
    )
  }

  const info = obtenerInfoProveedorChatLibre(proveedor)
  let resultado

  try {
    resultado = await ejecutarCascada({
      ...CASCADA_CONVERSACION,
      proveedores: disponibles,
      timeoutPorProveedor: TIMEOUTS_PROVEEDORES_CONVERSACION,
      endpoint: '/api/chat-libre/conversaciones/compactar',
      userId: usuarioId,
      entrada: {
        conversacionId,
        proveedor,
        esfuerzo,
        mensajes: paraResumir.length,
      },
      resumen: {
        proveedorSolicitado: proveedor,
        esfuerzo,
        modelo: info.modelo,
        mensajes: paraResumir.length,
      },
      proveedorPreferido: proveedor,
      esfuerzo,
      sinCache: true,
      sinContenidoEnLogs: true,
      validar: (valorBruto) => esquemaResumenChatLibreIa.parse(valorBruto),
      normalizar: normalizarResumenChatLibre,
      desenvolverResultado: desenvolverGeneracionChatLibre,
      ejecutar: (modelo, signal, proveedorIntento) => {
        if (!esProveedorChatLibre(proveedorIntento)) {
          throw new Error('Proveedor no válido para el chat libre')
        }

        return generarResumenChatLibre(
          modelo,
          {
            contexto,
            resumenAnterior: conversacion.resumen,
            mensajes: convertirHistorial(paraResumir),
          },
          signal,
          proveedorIntento,
          esfuerzo,
        )
      },
    })
  } catch (excepcion) {
    await devolverReservaChat(usuarioId, reserva.fecha)

    if (esErrorIa(excepcion)) {
      return errorIaNoDisponible()
    }

    throw excepcion
  }

  const nuevoResumen = resultado.valor.resumen
  const reservaSalida = Math.min(CHAT_LIMITES.maxTokensSalida, info.salidaMaxima)
  const calculo = calcularUsoContexto({
    ventana: info.contexto,
    tokensSistema: estimarTokensFijosChat(contexto),
    resumen: nuevoResumen,
    mensajes: restantes.map((mensaje) => ({
      contenido: contenidoParaEstimar(mensaje),
    })),
    reservaSalida,
  })

  if (calculo.restante <= 0) {
    await devolverReservaChat(usuarioId, reserva.fecha)

    return errorServicio(
      409,
      'RESUMEN_NO_CABE',
      'El resumen no cabe en la ventana de este modelo. Prueba con otro proveedor o inicia una conversación nueva.',
    )
  }

  const conResumen = await guardarResumenConversacionChat(
    usuarioId,
    conversacionId,
    nuevoResumen,
    new Date(ultimoResumido.creadoEn),
  )

  if (!conResumen) {
    await devolverReservaChat(usuarioId, reserva.fecha)
    return errorServicio(404, 'NO_ENCONTRADA', 'La conversación no existe o ya no está disponible.')
  }

  await registrarTokensChat(usuarioId, reserva.fecha, resultado.uso)
  await guardarPreferenciasChat(usuarioId, proveedor, esfuerzo)

  const actualizada =
    (await actualizarConversacionChat(usuarioId, conversacionId, { proveedor, esfuerzo })) ??
    conResumen
  const cuota = await obtenerCuotaChatLibre(usuarioId)
  const { contexto: contextoVentana } = calcularContextoVentanaChat({
    proveedor,
    esfuerzo,
    contexto,
    resumen: actualizada.resumen,
    mensajes: restantes,
  })

  return {
    ok: true,
    data: {
      conversacion: actualizada,
      cuota,
      contexto: contextoVentana,
    },
  }
}

export async function generarMasSugerenciasChatServicio(
  usuarioId: string,
  solicitud: {
    proveedor?: ProveedorChatLibre
    esfuerzo?: EsfuerzoChatLibre
    conversacionId?: string
  },
): Promise<ResultadoServicioChat<RespuestaMasSugerenciasChatLibre>> {
  const disponibles = proveedoresDisponiblesChatLibre()

  if (disponibles.length === 0) {
    return errorIaNoDisponible()
  }

  let conversacion: ConversacionChatLibre | null = null

  if (solicitud.conversacionId) {
    conversacion = await obtenerConversacionChatPropia(usuarioId, solicitud.conversacionId)

    if (!conversacion) {
      return errorServicio(
        404,
        'NO_ENCONTRADA',
        'La conversación no existe o ya no está disponible.',
      )
    }
  }

  const [preferencias, contexto] = await Promise.all([
    obtenerPreferenciasChat(usuarioId),
    obtenerContextoChatLibre(usuarioId),
  ])
  const seleccion = resolverSeleccionChat({
    proveedorSolicitado: solicitud.proveedor,
    esfuerzoSolicitado: solicitud.esfuerzo,
    preferencias,
    conversacion,
    disponibles,
    permitirSinDisponibles: false,
  })

  if (!seleccion.ok) {
    return errorServicio(seleccion.estado, seleccion.codigo, seleccion.error)
  }

  const { proveedor, esfuerzo } = seleccion.seleccion
  const mensajesRecientes = conversacion
    ? (await listarMensajesChat(usuarioId, conversacion.id, { limite: 6 })).mensajes
    : []
  const sugerenciasActuales = obtenerSugerenciasDeterministas(contexto).sugerencias
  const reserva = await reservarMensajeChat(usuarioId)

  if (!reserva.ok) {
    return errorServicio(
      429,
      'CUOTA_AGOTADA',
      'Ya usaste tus mensajes de hoy del plan gratuito. Vuelve después del reinicio o espera a mañana.',
      { cuota: reserva.cuota },
    )
  }

  const info = obtenerInfoProveedorChatLibre(proveedor)
  let resultado

  try {
    resultado = await ejecutarCascada({
      ...CASCADA_CONVERSACION,
      proveedores: disponibles,
      timeoutPorProveedor: TIMEOUTS_PROVEEDORES_CONVERSACION,
      endpoint: '/api/chat-libre/sugerencias',
      userId: usuarioId,
      entrada: {
        conversacionId: solicitud.conversacionId ?? null,
        proveedor,
        esfuerzo,
        mensajes: mensajesRecientes.length,
      },
      resumen: {
        proveedorSolicitado: proveedor,
        esfuerzo,
        modelo: info.modelo,
        mensajes: mensajesRecientes.length,
      },
      proveedorPreferido: proveedor,
      esfuerzo,
      sinCache: true,
      sinContenidoEnLogs: true,
      validar: (valorBruto) => esquemaSugerenciasIaRespuestaChatLibre.parse(valorBruto),
      normalizar: normalizarSugerenciasChatLibre,
      desenvolverResultado: desenvolverGeneracionChatLibre,
      ejecutar: (modelo, signal, proveedorIntento) => {
        if (!esProveedorChatLibre(proveedorIntento)) {
          throw new Error('Proveedor no válido para el chat libre')
        }

        return generarSugerenciasChatLibre(
          modelo,
          {
            contexto,
            resumen: conversacion?.resumen ?? null,
            mensajesRecientes: convertirHistorial(mensajesRecientes),
            sugerenciasActuales,
          },
          signal,
          proveedorIntento,
          esfuerzo,
        )
      },
    })
  } catch (excepcion) {
    await devolverReservaChat(usuarioId, reserva.fecha)

    if (esErrorIa(excepcion)) {
      return errorIaNoDisponible()
    }

    throw excepcion
  }

  await registrarTokensChat(usuarioId, reserva.fecha, resultado.uso)
  await guardarPreferenciasChat(usuarioId, proveedor, esfuerzo)

  if (conversacion) {
    await actualizarConversacionChat(usuarioId, conversacion.id, { proveedor, esfuerzo })
  }

  const cuota = await obtenerCuotaChatLibre(usuarioId)

  return {
    ok: true,
    data: {
      sugerencias: resultado.valor.sugerencias,
      cuota,
    },
  }
}
