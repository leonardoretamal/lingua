export interface ResultadoRepasoUnico {
  ejercicioId: string
}

export interface PuntajeRepasoParaMision {
  verificado: boolean
  puntaje: number
}

// Un mismo ejercicio cuenta una sola vez aunque el cliente lo repita en el
// arreglo de resultados.
export function filtrarResultadosRepasoUnicos<T extends ResultadoRepasoUnico>(
  resultados: T[],
): T[] {
  const vistos = new Set<string>()

  return resultados.filter((resultado) => {
    if (vistos.has(resultado.ejercicioId)) {
      return false
    }

    vistos.add(resultado.ejercicioId)
    return true
  })
}

// La mision diaria de repaso solo usa respuestas que el servidor pudo
// verificar (ejercicios locales o de voz); los ejercicios de IA no pueden
// inflar el promedio con un puntaje enviado por el cliente.
export function resumenMisionRepaso(puntajes: PuntajeRepasoParaMision[]): {
  respondidos: number
  promedio: number
} {
  const verificados = puntajes.filter((puntaje) => puntaje.verificado)

  if (verificados.length === 0) {
    return { respondidos: 0, promedio: 0 }
  }

  const suma = verificados.reduce((total, puntaje) => total + puntaje.puntaje, 0)

  return {
    respondidos: verificados.length,
    promedio: Math.round(suma / verificados.length),
  }
}
