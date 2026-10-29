import { z } from 'zod'

const esquemaMensajeError = z.object({ error: z.string() })

const TIEMPO_MAXIMO_MS = 45000

function esCancelacion(excepcion: unknown): boolean {
  if (typeof excepcion !== 'object' || excepcion === null || !('name' in excepcion)) {
    return false
  }

  return excepcion.name === 'AbortError' || excepcion.name === 'TimeoutError'
}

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
  let respuesta: Response

  try {
    respuesta = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
      signal: AbortSignal.timeout(TIEMPO_MAXIMO_MS),
    })
  } catch (excepcion) {
    if (esCancelacion(excepcion)) {
      throw new Error('La solicitud tardó demasiado. Intenta de nuevo.')
    }

    throw excepcion
  }

  const datos = await leerCuerpo(respuesta)

  if (!respuesta.ok) {
    throw new Error(mensajeDeError(datos) ?? 'No se pudo completar la solicitud')
  }

  return datos
}
