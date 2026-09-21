import { NextResponse } from 'next/server'
import { z } from 'zod'

import { agregarAclaracionDiario } from '@/lib/diario'
import { esquemaSolicitudAclaracion } from '@/lib/ia/esquemas'
import { consumirLimite } from '@/lib/ia/limite'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'

const LIMITE_POR_MINUTO = 20

const esquemaParametros = z.object({ id: z.uuid() })

interface Contexto {
  params: Promise<{ id: string }>
}

export const POST = withErrorHandler<Contexto>(async (peticion, contexto) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  if (!consumirLimite(`journal:${sesion.user.id}`, LIMITE_POR_MINUTO)) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes seguidas. Espera un momento.' },
      { status: 429 },
    )
  }

  const { id } = esquemaParametros.parse(await contexto.params)
  const { mensaje } = esquemaSolicitudAclaracion.parse(await peticion.json())
  const respuesta = await agregarAclaracionDiario(sesion.user.id, id, mensaje)

  if (!respuesta) {
    return NextResponse.json({ error: 'La entrada no existe' }, { status: 404 })
  }

  return NextResponse.json(respuesta)
})
