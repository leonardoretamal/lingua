import { NextResponse } from 'next/server'

import { ejecutarCascada } from '@/lib/ia/cascada'
import { esquemaResultadoCorreccionIa, esquemaSolicitudRefutacion } from '@/lib/ia/esquemas'
import { generarRefutacion } from '@/lib/ia/generar'
import { consumirLimite } from '@/lib/ia/limite'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'

const LIMITE_POR_MINUTO = 20

export const POST = withErrorHandler(async (peticion: Request) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  if (!consumirLimite(`refutar:${sesion.user.id}`, LIMITE_POR_MINUTO)) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes seguidas. Espera un momento.' },
      { status: 429 },
    )
  }

  const solicitud = esquemaSolicitudRefutacion.parse(await peticion.json())

  const { valor, metadata } = await ejecutarCascada({
    endpoint: '/api/refutar',
    userId: sesion.user.id,
    entrada: solicitud,
    resumen: {
      tipo: solicitud.tipo,
      caracteres: solicitud.respuesta.length,
      justificacion: solicitud.justificacion.length,
    },
    validar: (valorBruto) => esquemaResultadoCorreccionIa.parse(valorBruto),
    razonamiento: 'alto',
    timeoutPorProveedor: { nvidia: 25000 },
    ejecutar: (modelo, signal) => generarRefutacion(modelo, solicitud, signal),
  })

  return NextResponse.json({ resultado: valor, metadata })
})
