export function calcularPorcentajeAvance(completadas: number, total: number): number {
  if (!Number.isFinite(completadas) || !Number.isFinite(total) || total <= 0) {
    return 0
  }

  const acotadas = Math.min(Math.max(completadas, 0), total)
  const porcentaje = Math.round((acotadas / total) * 100)

  return acotadas < total ? Math.min(99, porcentaje) : 100
}

export function formatearPorcentaje(valor: number): string {
  if (!Number.isFinite(valor)) {
    return '0%'
  }

  const acotado = Math.min(Math.max(Math.round(valor), 0), 100)

  return `${acotado}%`
}

interface NivelConAvance {
  leccionesCompletadas: number
  leccionesTotales: number
  esFuturo?: boolean
}

export function resumirAvanceCurso(niveles: readonly NivelConAvance[]) {
  const conContenido = niveles.filter((nivel) => !nivel.esFuturo)
  const leccionesCompletadas = conContenido.reduce(
    (total, nivel) => total + nivel.leccionesCompletadas,
    0,
  )
  const leccionesTotales = conContenido.reduce((total, nivel) => total + nivel.leccionesTotales, 0)

  return {
    leccionesCompletadas,
    leccionesTotales,
    porcentaje: calcularPorcentajeAvance(leccionesCompletadas, leccionesTotales),
  }
}
