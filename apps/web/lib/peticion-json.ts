import { z } from 'zod'

const esquemaMensajeError = z.object({ error: z.string() })

export async function leerCuerpo(respuesta: Response): Promise<unknown> {
  try {
    return await respuesta.json()
  } catch {
    return null
  }
}

export function mensajeDeError(datos: unknown): string | undefined {
  const resultado = esquemaMensajeError.safeParse(datos)
  return resultado.success ? resultado.data.error : undefined
}

export async function peticionJson(url: string, cuerpo: unknown): Promise<unknown> {
  const respuesta = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  })
  const datos = await leerCuerpo(respuesta)

  if (!respuesta.ok) {
    throw new Error(mensajeDeError(datos) ?? 'No se pudo completar la solicitud')
  }

  return datos
}
