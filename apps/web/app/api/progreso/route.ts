import { NextResponse } from 'next/server'

import { registrarEvento } from '@/lib/analytics'
import { consumirLimite } from '@/lib/ia/limite'
import { esquemaSolicitudProgreso, type SolicitudProgreso } from '@/lib/progreso-esquemas'
import {
  guardarRespuestaClave,
  leerClaveIdempotencia,
  liberarClave,
  reclamarClave,
} from '@/lib/progreso-idempotencia'
import {
  registrarChatAprobado,
  registrarLlamadaAprobada,
  registrarLeccionCompletada,
  registrarRepaso,
} from '@/lib/progreso'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'

const LIMITE_POR_MINUTO = 30

interface RespuestaProgreso {
  estado: number
  cuerpo: unknown
}

async function procesarProgreso(
  usuarioId: string,
  solicitud: SolicitudProgreso,
): Promise<RespuestaProgreso> {
  if (solicitud.modo === 'leccion') {
    const registro = await registrarLeccionCompletada(
      usuarioId,
      solicitud.leccionSlug,
      solicitud.resultados,
    )

    if (registro.estado === 'no-existe') {
      return { estado: 404, cuerpo: { error: 'La lección no existe' } }
    }

    if (registro.estado === 'bloqueada') {
      return {
        estado: 403,
        cuerpo: {
          error:
            'Esta lección todavía está bloqueada. Avanza en el nivel actual para desbloquearla.',
        },
      }
    }

    if (registro.estado === 'datos-invalidos') {
      return { estado: 400, cuerpo: { error: 'Los datos de la lección no son válidos' } }
    }

    const resumen = registro.resumen

    await registrarEvento({
      userId: usuarioId,
      evento: {
        nombre: 'leccion_completada',
        propiedades: { leccionSlug: solicitud.leccionSlug, xpGanado: resumen.xpGanado },
      },
    })

    return { estado: 200, cuerpo: { resumen } }
  }

  if (solicitud.modo === 'chat') {
    const registro = await registrarChatAprobado(
      usuarioId,
      solicitud.leccionSlug,
      solicitud.verificacionId,
    )

    if (registro.estado === 'no-existe') {
      return { estado: 404, cuerpo: { error: 'La lección no existe' } }
    }

    if (registro.estado === 'bloqueada') {
      return {
        estado: 403,
        cuerpo: {
          error:
            'Esta lección todavía está bloqueada. Avanza en el nivel actual para desbloquearla.',
        },
      }
    }

    if (registro.estado === 'datos-invalidos') {
      return { estado: 400, cuerpo: { error: 'Los datos del chat no son válidos' } }
    }

    const resumen = registro.resumen

    await registrarEvento({
      userId: usuarioId,
      evento: {
        nombre: 'leccion_completada',
        propiedades: { leccionSlug: solicitud.leccionSlug, xpGanado: resumen.xpGanado },
      },
    })

    return { estado: 200, cuerpo: { resumen } }
  }

  if (solicitud.modo === 'llamada') {
    const registro = await registrarLlamadaAprobada(
      usuarioId,
      solicitud.leccionSlug,
      solicitud.verificacionId,
    )

    if (registro.estado === 'no-existe') {
      return { estado: 404, cuerpo: { error: 'La lección no existe' } }
    }

    if (registro.estado === 'bloqueada') {
      return {
        estado: 403,
        cuerpo: {
          error:
            'Esta lección todavía está bloqueada. Avanza en el nivel actual para desbloquearla.',
        },
      }
    }

    if (registro.estado === 'datos-invalidos') {
      return { estado: 400, cuerpo: { error: 'Los datos de la llamada no son válidos' } }
    }

    const resumen = registro.resumen

    await registrarEvento({
      userId: usuarioId,
      evento: {
        nombre: 'leccion_completada',
        propiedades: { leccionSlug: solicitud.leccionSlug, xpGanado: resumen.xpGanado },
      },
    })

    return { estado: 200, cuerpo: { resumen } }
  }

  const resumen = await registrarRepaso(usuarioId, solicitud.resultados)

  await registrarEvento({
    userId: usuarioId,
    evento: {
      nombre: 'repaso_completado',
      propiedades: { tarjetas: resumen.tarjetasActualizadas },
    },
  })

  return { estado: 200, cuerpo: { resumen } }
}

export const POST = withErrorHandler(async (peticion: Request) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  if (!consumirLimite(`progreso:${sesion.user.id}`, LIMITE_POR_MINUTO)) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes seguidas. Espera un momento.' },
      { status: 429 },
    )
  }

  const cuerpoCrudo: unknown = await peticion.json()
  const claveIdempotencia = leerClaveIdempotencia(cuerpoCrudo)
  const solicitud = esquemaSolicitudProgreso.parse(cuerpoCrudo)

  if (!claveIdempotencia) {
    const respuesta = await procesarProgreso(sesion.user.id, solicitud)
    return NextResponse.json(respuesta.cuerpo, { status: respuesta.estado })
  }

  const reclamo = await reclamarClave(sesion.user.id, claveIdempotencia)

  if (reclamo.estado === 'existente') {
    const estado = typeof reclamo.respuesta.estado === 'number' ? reclamo.respuesta.estado : 200

    return NextResponse.json(reclamo.respuesta.cuerpo ?? {}, { status: estado })
  }

  if (reclamo.estado === 'en-proceso') {
    return NextResponse.json(
      { error: 'Tu progreso se está guardando. Espera un momento.' },
      { status: 409 },
    )
  }

  if (reclamo.estado === 'ajena') {
    return NextResponse.json({ error: 'Este progreso pertenece a otra sesión' }, { status: 403 })
  }

  try {
    const respuesta = await procesarProgreso(sesion.user.id, solicitud)
    await guardarRespuestaClave(reclamo.id, respuesta.estado, respuesta.cuerpo)

    return NextResponse.json(respuesta.cuerpo, { status: respuesta.estado })
  } catch (excepcion) {
    await liberarClave(reclamo.id)
    throw excepcion
  }
})
