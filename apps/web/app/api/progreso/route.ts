import { NextResponse } from 'next/server'

import { registrarEvento } from '@/lib/analytics'
import { consumirLimite } from '@/lib/ia/limite'
import { esquemaSolicitudProgreso } from '@/lib/progreso-esquemas'
import {
  registrarChatAprobado,
  registrarLlamadaAprobada,
  registrarLeccionCompletada,
  registrarRepaso,
} from '@/lib/progreso'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'

const LIMITE_POR_MINUTO = 30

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

  const solicitud = esquemaSolicitudProgreso.parse(await peticion.json())

  if (solicitud.modo === 'leccion') {
    const registro = await registrarLeccionCompletada(
      sesion.user.id,
      solicitud.leccionSlug,
      solicitud.resultados,
    )

    if (registro.estado === 'no-existe') {
      return NextResponse.json({ error: 'La lección no existe' }, { status: 404 })
    }

    if (registro.estado === 'bloqueada') {
      return NextResponse.json(
        {
          error:
            'Esta lección todavía está bloqueada. Avanza en el nivel actual para desbloquearla.',
        },
        { status: 403 },
      )
    }

    if (registro.estado === 'datos-invalidos') {
      return NextResponse.json({ error: 'Los datos de la lección no son válidos' }, { status: 400 })
    }

    const resumen = registro.resumen

    await registrarEvento({
      userId: sesion.user.id,
      evento: {
        nombre: 'leccion_completada',
        propiedades: { leccionSlug: solicitud.leccionSlug, xpGanado: resumen.xpGanado },
      },
    })

    return NextResponse.json({ resumen })
  }

  if (solicitud.modo === 'chat') {
    const registro = await registrarChatAprobado(
      sesion.user.id,
      solicitud.leccionSlug,
      solicitud.puntaje,
    )

    if (registro.estado === 'no-existe') {
      return NextResponse.json({ error: 'La lección no existe' }, { status: 404 })
    }

    if (registro.estado === 'bloqueada') {
      return NextResponse.json(
        {
          error:
            'Esta lección todavía está bloqueada. Avanza en el nivel actual para desbloquearla.',
        },
        { status: 403 },
      )
    }

    if (registro.estado === 'datos-invalidos') {
      return NextResponse.json({ error: 'Los datos del chat no son válidos' }, { status: 400 })
    }

    const resumen = registro.resumen

    await registrarEvento({
      userId: sesion.user.id,
      evento: {
        nombre: 'leccion_completada',
        propiedades: { leccionSlug: solicitud.leccionSlug, xpGanado: resumen.xpGanado },
      },
    })

    return NextResponse.json({ resumen })
  }

  if (solicitud.modo === 'llamada') {
    const registro = await registrarLlamadaAprobada(
      sesion.user.id,
      solicitud.leccionSlug,
      solicitud.puntaje,
    )

    if (registro.estado === 'no-existe') {
      return NextResponse.json({ error: 'La lección no existe' }, { status: 404 })
    }

    if (registro.estado === 'bloqueada') {
      return NextResponse.json(
        {
          error:
            'Esta lección todavía está bloqueada. Avanza en el nivel actual para desbloquearla.',
        },
        { status: 403 },
      )
    }

    if (registro.estado === 'datos-invalidos') {
      return NextResponse.json({ error: 'Los datos de la llamada no son válidos' }, { status: 400 })
    }

    const resumen = registro.resumen

    await registrarEvento({
      userId: sesion.user.id,
      evento: {
        nombre: 'leccion_completada',
        propiedades: { leccionSlug: solicitud.leccionSlug, xpGanado: resumen.xpGanado },
      },
    })

    return NextResponse.json({ resumen })
  }

  const resumen = await registrarRepaso(sesion.user.id, solicitud.resultados)

  await registrarEvento({
    userId: sesion.user.id,
    evento: {
      nombre: 'repaso_completado',
      propiedades: { tarjetas: resumen.tarjetasActualizadas },
    },
  })

  return NextResponse.json({ resumen })
})
