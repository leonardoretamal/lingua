// Formato compartido de los puntajes de lección, siempre enteros de 0 a 100.

export function formatearPuntajePorcentaje(puntaje: number | null | undefined): string | null {
  if (puntaje === null || puntaje === undefined || !Number.isFinite(puntaje)) {
    return null
  }

  const acotado = Math.min(100, Math.max(0, Math.round(puntaje)))
  return `${acotado}%`
}

export function esPuntajePerfecto(puntaje: number | null | undefined): boolean {
  if (puntaje === null || puntaje === undefined || !Number.isFinite(puntaje)) {
    return false
  }

  return puntaje >= 100
}
