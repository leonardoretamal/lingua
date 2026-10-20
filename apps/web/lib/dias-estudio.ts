// Dias de estudio en ISO 8601: 1 es lunes y 7 es domingo.
export const DIAS_ESTUDIO_POR_DEFECTO: number[] = [1, 2, 3, 4, 5, 6, 7]

export function normalizarDiasEstudio(valor: string | null | undefined): number[] {
  if (!valor) {
    return [...DIAS_ESTUDIO_POR_DEFECTO]
  }

  const dias = valor
    .split(',')
    .map((parte) => Number(parte.trim()))
    .filter((dia) => Number.isInteger(dia) && dia >= 1 && dia <= 7)
  const unicos = [...new Set(dias)].sort((a, b) => a - b)

  return unicos.length > 0 ? unicos : [...DIAS_ESTUDIO_POR_DEFECTO]
}

export function serializarDiasEstudio(dias: number[]): string {
  return normalizarDiasEstudio(dias.join(',')).join(',')
}
