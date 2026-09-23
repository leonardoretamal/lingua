import { leerCuerpo, mensajeDeError, peticionJson } from './peticion-json'
import {
  esquemaRespuestaEnvioReto,
  esquemaRespuestaReto,
  type Reto,
  type RespuestaEnvioReto,
} from './reto-esquemas'

export async function obtenerReto(): Promise<Reto | null> {
  const respuesta = await fetch('/api/weekly-challenge', { credentials: 'same-origin' })
  const datos = await leerCuerpo(respuesta)

  if (!respuesta.ok) {
    throw new Error(mensajeDeError(datos) ?? 'No se pudo cargar el reto')
  }

  const resultado = esquemaRespuestaReto.safeParse(datos)

  if (!resultado.success) {
    throw new Error('El reto no tuvo el formato esperado')
  }

  return resultado.data.reto
}

export async function enviarReto(oraciones: string[]): Promise<RespuestaEnvioReto> {
  const datos = await peticionJson('/api/weekly-challenge', { oraciones })
  const resultado = esquemaRespuestaEnvioReto.safeParse(datos)

  if (!resultado.success) {
    throw new Error('El resultado del reto no tuvo el formato esperado')
  }

  return resultado.data
}
