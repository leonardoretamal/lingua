import { NextResponse } from 'next/server'

import { ejecutarCascada } from '@/lib/ia/cascada'
import { esquemaResultadoExplicacionIa, esquemaSolicitudExplicacion } from '@/lib/ia/esquemas'
import { generarExplicacion } from '@/lib/ia/generar'
import { consumirLimite } from '@/lib/ia/limite'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'

const LIMITE_POR_MINUTO = 30

export const POST = withErrorHandler(async (peticion: Request) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  if (!consumirLimite(`explicar:${sesion.user.id}`, LIMITE_POR_MINUTO)) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes seguidas. Espera un momento.' },
      { status: 429 },
    )
  }

  const solicitud = esquemaSolicitudExplicacion.parse(await peticion.json())

  const { valor, metadata } = await ejecutarCascada({
    endpoint: '/api/explicar',
    userId: sesion.user.id,
    entrada: solicitud,
    resumen: {
      tipo: solicitud.tipo,
      pregunta: solicitud.pregunta.length,
      nivel: solicitud.nivel,
    },
    validar: (valorBruto) => esquemaResultadoExplicacionIa.parse(valorBruto),
    razonamiento: 'alto',
    timeoutPorProveedor: { nvidia: 25000 },
    ejecutar: (modelo, signal) => generarExplicacion(modelo, solicitud, signal),
  })

  return NextResponse.json({ resultado: valor, metadata })
})
