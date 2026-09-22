import { NextResponse } from 'next/server'

import { registrarEvento } from '@/lib/analytics'
import { crearEntradaDiario, listarEntradasDiario } from '@/lib/diario'
import { esquemaSolicitudDiario } from '@/lib/diario-esquemas'
import { consumirLimite } from '@/lib/ia/limite'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'

const LIMITE_POR_MINUTO = 10

export const GET = withErrorHandler(async (peticion: Request) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  const cursor = new URL(peticion.url).searchParams.get('cursor')
  const lista = await listarEntradasDiario(sesion.user.id, cursor)

  return NextResponse.json(lista)
})

export const POST = withErrorHandler(async (peticion: Request) => {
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

  const solicitud = esquemaSolicitudDiario.parse(await peticion.json())
  const respuesta = await crearEntradaDiario(sesion.user.id, solicitud.texto)

  await registrarEvento({
    userId: sesion.user.id,
    evento: {
      nombre: 'diario_creado',
      propiedades: { puntaje: respuesta.entrada.puntaje ?? 0 },
    },
  })

  return NextResponse.json(respuesta)
})
