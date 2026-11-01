import { eq } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { z } from 'zod'

import { users } from '@lingua/db'

import { auth } from '@/lib/auth'
import { obtenerBaseDeDatos } from '@/lib/base-de-datos'
import { consumirLimite } from '@/lib/ia/limite'
import { registrar } from '@/lib/registro'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'

const esquemaCuerpo = z.object({
  confirmacion: z.literal('ELIMINAR'),
  contrasena: z.string().min(1, 'Ingresa tu contraseña'),
})

export const DELETE = withErrorHandler(async (peticion) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'La sesión no es válida' }, { status: 401 })
  }

  if (!consumirLimite(`cuenta:${sesion.user.id}`, 5)) {
    return NextResponse.json({ error: 'Demasiados intentos. Espera un momento.' }, { status: 429 })
  }

  const cuerpo = esquemaCuerpo.safeParse(await peticion.json().catch(() => null))

  if (!cuerpo.success) {
    return NextResponse.json({ error: 'Confirmación inválida' }, { status: 400 })
  }

  try {
    await auth.api.verifyPassword({
      body: { password: cuerpo.data.contrasena },
      headers: peticion.headers,
    })
  } catch {
    return NextResponse.json({ error: 'La contraseña no es correcta' }, { status: 400 })
  }

  const traceId = crypto.randomUUID()

  registrar('info', {
    evento: 'cuenta_eliminada',
    traceId,
    datos: { userId: sesion.user.id },
  })

  await obtenerBaseDeDatos().delete(users).where(eq(users.id, sesion.user.id))

  const almacen = await cookies()
  almacen.delete('better-auth.session_token')
  almacen.delete('__Secure-better-auth.session_token')

  return NextResponse.json({ eliminada: true })
})
