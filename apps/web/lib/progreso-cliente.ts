import { peticionJson } from './peticion-json'
import {
  esquemaRespuestaPreferencias,
  esquemaRespuestaProgreso,
  type ResultadoEjercicioProgreso,
  type ResumenProgreso,
  type SolicitudPreferencias,
} from './progreso-esquemas'

export async function guardarProgresoLeccion(
  leccionSlug: string,
  resultados: ResultadoEjercicioProgreso[],
): Promise<ResumenProgreso> {
  const datos = await peticionJson('/api/progreso', { modo: 'leccion', leccionSlug, resultados })
  const resultado = esquemaRespuestaProgreso.safeParse(datos)

  if (!resultado.success) {
    throw new Error('El progreso no tuvo el formato esperado')
  }

  return resultado.data.resumen
}

export async function guardarProgresoRepaso(
  resultados: ResultadoEjercicioProgreso[],
): Promise<ResumenProgreso> {
  const datos = await peticionJson('/api/progreso', { modo: 'repaso', resultados })
  const resultado = esquemaRespuestaProgreso.safeParse(datos)

  if (!resultado.success) {
    throw new Error('El progreso no tuvo el formato esperado')
  }

  return resultado.data.resumen
}

export async function guardarProgresoChat(
  leccionSlug: string,
  puntaje: number,
): Promise<ResumenProgreso> {
  const datos = await peticionJson('/api/progreso', { modo: 'chat', leccionSlug, puntaje })
  const resultado = esquemaRespuestaProgreso.safeParse(datos)

  if (!resultado.success) {
    throw new Error('El progreso del chat no tuvo el formato esperado')
  }

  return resultado.data.resumen
}

export async function guardarProgresoLlamada(
  leccionSlug: string,
  puntaje: number,
): Promise<ResumenProgreso> {
  const datos = await peticionJson('/api/progreso', { modo: 'llamada', leccionSlug, puntaje })
  const resultado = esquemaRespuestaProgreso.safeParse(datos)

  if (!resultado.success) {
    throw new Error('El progreso de la llamada no tuvo el formato esperado')
  }

  return resultado.data.resumen
}

export async function guardarPreferencias(
  datos: SolicitudPreferencias,
): Promise<SolicitudPreferencias> {
  const respuesta = await peticionJson('/api/preferencias', datos)
  const resultado = esquemaRespuestaPreferencias.safeParse(respuesta)

  if (!resultado.success) {
    throw new Error('Las preferencias no tuvieron el formato esperado')
  }

  return resultado.data
}

// Reprograma una tarjeta que se respondio como interludio dentro de una
// leccion. No modifica el progreso ni el XP de la leccion.
export async function guardarRespuestaRepaso(
  ejercicioId: string,
  puntaje: number,
): Promise<boolean> {
  const datos = await peticionJson('/api/repaso/responder', { ejercicioId, puntaje })
  return Boolean(datos && typeof datos === 'object' && 'actualizada' in datos && datos.actualizada)
}
