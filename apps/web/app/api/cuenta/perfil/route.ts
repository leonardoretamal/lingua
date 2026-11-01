import { NextResponse } from 'next/server'
import { z } from 'zod'

import { auth } from '@/lib/auth'
import { consumirLimite } from '@/lib/ia/limite'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'

const esquemaCuerpo = z.object({
  nombre: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(80),
})

export const PATCH = withErrorHandler(async (peticion) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'La sesión no es válida' }, { status: 401 })
  }

  if (!consumirLimite(`perfil:${sesion.user.id}`, 10)) {
    return NextResponse.json({ error: 'Demasiados intentos. Espera un momento.' }, { status: 429 })
  }

  const cuerpo = esquemaCuerpo.safeParse(await peticion.json().catch(() => null))

  if (!cuerpo.success) {
    return NextResponse.json({ error: 'El nombre no es válido' }, { status: 400 })
  }

  await auth.api.updateUser({
    body: { name: cuerpo.data.nombre },
    headers: peticion.headers,
  })

  return NextResponse.json({ nombre: cuerpo.data.nombre })
})
