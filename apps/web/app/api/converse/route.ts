import { NextResponse } from 'next/server'

import { MAX_INTERCAMBIOS_CONVERSACION } from '@/lib/chat-leccion'
import { ejecutarCascada } from '@/lib/ia/cascada'
import { CASCADA_CONVERSACION } from '@/lib/ia/proveedores'
import { esquemaRespuestaConversacionIa, esquemaSolicitudConversacion } from '@/lib/ia/esquemas'
import { generarConversacion } from '@/lib/ia/generar'
import { consumirLimite } from '@/lib/ia/limite'
import { normalizarRespuestaConversacion } from '@/lib/ia/normalizacion'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'

const LIMITE_POR_MINUTO = 30

export const POST = withErrorHandler(async (peticion: Request) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  if (!consumirLimite(`converse:${sesion.user.id}`, LIMITE_POR_MINUTO)) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes seguidas. Espera un momento.' },
      { status: 429 },
    )
  }

  const solicitud = esquemaSolicitudConversacion.parse(await peticion.json())

  if (!solicitud.contexto) {
    const respuestas = solicitud.historial.filter((mensaje) => mensaje.rol === 'usuario').length

    if (respuestas > MAX_INTERCAMBIOS_CONVERSACION) {
      return NextResponse.json(
        {
          error: 'La conversación ya tiene el máximo de 3 respuestas. Termínala para continuar.',
        },
        { status: 400 },
      )
    }
  }

  const { valor, metadata } = await ejecutarCascada({
    ...CASCADA_CONVERSACION,
    endpoint: '/api/converse',
    userId: sesion.user.id,
    entrada: solicitud,
    resumen: {
      nivel: solicitud.nivel,
      mensajes: solicitud.historial.length,
    },
    validar: (valorBruto) => esquemaRespuestaConversacionIa.parse(valorBruto),
    normalizar: normalizarRespuestaConversacion,
    ejecutar: (modelo, signal) => generarConversacion(modelo, solicitud, signal),
  })

  return NextResponse.json({ mensaje: valor, metadata })
})
