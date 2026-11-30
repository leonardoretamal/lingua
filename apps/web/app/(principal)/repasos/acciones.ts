'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'

import { marcarErrorTextoResuelto } from '@/lib/errores-texto'
import { obtenerSesion } from '@/lib/sesion'

const esquemaIdError = z.uuid()

export interface ResultadoResolverErrorTexto {
  resuelto: boolean
}

export async function resolverErrorTexto(errorId: string): Promise<ResultadoResolverErrorTexto> {
  const sesion = await obtenerSesion()

  if (!sesion) {
    throw new Error('Necesitas iniciar sesión')
  }

  const id = esquemaIdError.parse(errorId)
  const resuelto = await marcarErrorTextoResuelto(sesion.user.id, id)

  if (!resuelto) {
    throw new Error('Ese error ya no está en tu bandeja')
  }

  revalidatePath('/repasos')

  return { resuelto }
}
