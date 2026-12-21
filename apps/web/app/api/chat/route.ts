import { NextResponse } from 'next/server'

import { UMBRAL_APROBACION_CHAT } from '@/lib/chat-leccion'
import { registrarEvaluacionLeccion } from '@/lib/evaluaciones-leccion'
import { ejecutarCascada } from '@/lib/ia/cascada'
import { CASCADA_CONVERSACION } from '@/lib/ia/proveedores'
import {
  esquemaEvaluacionChatIa,
  esquemaRespuestaConversacionIa,
  esquemaSolicitudChat,
} from '@/lib/ia/esquemas'
import { generarChat, generarEvaluacionChat } from '@/lib/ia/generar'
import { consumirLimite } from '@/lib/ia/limite'
import { normalizarEvaluacion, normalizarRespuestaConversacion } from '@/lib/ia/normalizacion'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'

const LIMITE_POR_MINUTO = 40

export const POST = withErrorHandler(async (peticion: Request) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  if (!consumirLimite(`chat:${sesion.user.id}`, LIMITE_POR_MINUTO)) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes seguidas. Espera un momento.' },
      { status: 429 },
    )
  }

  const solicitud = esquemaSolicitudChat.parse(await peticion.json())

  if (solicitud.accion === 'iniciar') {
    const { valor, metadata } = await ejecutarCascada({
      ...CASCADA_CONVERSACION,
      endpoint: '/api/chat',
      userId: sesion.user.id,
      entrada: solicitud,
      resumen: { accion: 'iniciar', nivel: solicitud.contexto.nivel, mensajes: 0 },
      validar: (valorBruto) => esquemaRespuestaConversacionIa.parse(valorBruto),
      normalizar: normalizarRespuestaConversacion,
      ejecutar: (modelo, signal) =>
        generarChat(modelo, { contexto: solicitud.contexto, historial: [] }, signal),
    })

    return NextResponse.json({ mensaje: valor, metadata })
  }

  if (solicitud.accion === 'responder') {
    const { valor, metadata } = await ejecutarCascada({
      ...CASCADA_CONVERSACION,
      endpoint: '/api/chat',
      userId: sesion.user.id,
      entrada: solicitud,
      resumen: {
        accion: 'responder',
        nivel: solicitud.contexto.nivel,
        mensajes: solicitud.historial.length,
      },
      validar: (valorBruto) => esquemaRespuestaConversacionIa.parse(valorBruto),
      normalizar: normalizarRespuestaConversacion,
      ejecutar: (modelo, signal) =>
        generarChat(
          modelo,
          { contexto: solicitud.contexto, historial: solicitud.historial },
          signal,
        ),
    })

    return NextResponse.json({ mensaje: valor, metadata })
  }

  const { valor, metadata } = await ejecutarCascada({
    ...CASCADA_CONVERSACION,
    endpoint: '/api/chat/evaluar',
    userId: sesion.user.id,
    entrada: solicitud,
    resumen: {
      accion: 'evaluar',
      nivel: solicitud.contexto.nivel,
      mensajes: solicitud.historial.length,
    },
    validar: (valorBruto) => esquemaEvaluacionChatIa.parse(valorBruto),
    normalizar: normalizarEvaluacion,
    ejecutar: (modelo, signal) =>
      generarEvaluacionChat(
        modelo,
        { contexto: solicitud.contexto, historial: solicitud.historial },
        signal,
      ),
  })

  const resultado = {
    aprobado: valor.puntaje >= UMBRAL_APROBACION_CHAT,
    puntaje: valor.puntaje,
    feedback: valor.feedback,
    resumen: valor.resumen,
  }

  const verificacion = await registrarEvaluacionLeccion(
    sesion.user.id,
    solicitud.contexto.leccionSlug,
    'chat',
    valor.puntaje,
  )

  return NextResponse.json({ resultado, metadata, verificacion })
})
