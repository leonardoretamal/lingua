import {
  esquemaRespuestaDiario,
  esquemaRespuestaListaDiario,
  type EntradaDiario,
  type RespuestaDiario,
} from './diario-esquemas'
import { esquemaRespuestaAclaracion, type RespuestaAclaracion } from './ia/esquemas'
import { leerCuerpo, mensajeDeError, peticionJson } from './peticion-json'

export interface ListaDiario {
  entradas: EntradaDiario[]
  siguienteCursor: string | null
}

export async function crearEntradaDiario(texto: string): Promise<RespuestaDiario> {
  const datos = await peticionJson('/api/journal', { texto })
  const resultado = esquemaRespuestaDiario.safeParse(datos)

  if (!resultado.success) {
    throw new Error('La entrada no tuvo el formato esperado')
  }

  return resultado.data
}

export async function listarEntradasDiario(cursor: string | null): Promise<ListaDiario> {
  const url = cursor ? `/api/journal?cursor=${encodeURIComponent(cursor)}` : '/api/journal'
  const respuesta = await fetch(url, { credentials: 'same-origin' })
  const datos = await leerCuerpo(respuesta)

  if (!respuesta.ok) {
    throw new Error(mensajeDeError(datos) ?? 'No se pudo cargar el diario')
  }

  const resultado = esquemaRespuestaListaDiario.safeParse(datos)

  if (!resultado.success) {
    throw new Error('El diario no tuvo el formato esperado')
  }

  return resultado.data
}

export async function aclararEntradaDiario(
  id: string,
  mensaje: string,
): Promise<RespuestaAclaracion> {
  const datos = await peticionJson(`/api/journal/${id}/aclarar`, { mensaje })
  const resultado = esquemaRespuestaAclaracion.safeParse(datos)

  if (!resultado.success) {
    throw new Error('La aclaración no tuvo el formato esperado')
  }

  return resultado.data
}

export async function eliminarEntradaDiario(id: string): Promise<void> {
  const respuesta = await fetch(`/api/journal/${id}`, {
    method: 'DELETE',
    credentials: 'same-origin',
  })
  const datos = await leerCuerpo(respuesta)

  if (!respuesta.ok) {
    throw new Error(mensajeDeError(datos) ?? 'No se pudo borrar la entrada')
  }
}

export function formatearFechaDiario(iso: string): string {
  return new Intl.DateTimeFormat('es', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(iso))
}
