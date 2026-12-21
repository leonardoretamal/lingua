import type { RespuestaProfunda } from './gramatica-profunda-preguntas'
import {
  esquemaRespuestaPracticaProfunda,
  type RespuestaPracticaProfunda,
} from './gramatica-profunda-esquemas'
import { peticionJson } from './peticion-json'

export async function enviarPracticaProfunda(
  slug: string,
  respuestas: RespuestaProfunda[],
): Promise<RespuestaPracticaProfunda> {
  const datos = await peticionJson('/api/gramatica/profundizar', { slug, respuestas })
  const resultado = esquemaRespuestaPracticaProfunda.safeParse(datos)

  if (!resultado.success) {
    throw new Error('La práctica profunda no tuvo el formato esperado')
  }

  return resultado.data
}
