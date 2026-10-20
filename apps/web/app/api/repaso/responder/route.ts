import { NextResponse } from 'next/server'
import { z } from 'zod'

import { consumirLimite } from '@/lib/ia/limite'
import { registrarRespuestaRepaso } from '@/lib/progreso'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'

const LIMITE_POR_MINUTO = 60

const esquemaRespuestaRepaso = z.object({
  ejercicioId: z.string().uuid(),
  puntaje: z.number().int().min(0).max(100),
})

export const POST = withErrorHandler(async (peticion: Request) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  if (!consumirLimite(`repaso-responder:${sesion.user.id}`, LIMITE_POR_MINUTO)) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes seguidas. Espera un momento.' },
      { status: 429 },
    )
  }

  const { ejercicioId, puntaje } = esquemaRespuestaRepaso.parse(await peticion.json())
  const actualizada = await registrarRespuestaRepaso(sesion.user.id, ejercicioId, puntaje)

  return NextResponse.json({ actualizada })
})
