function acotarPuntaje(valor: number): number {
  if (!Number.isFinite(valor)) {
    return 0
  }

  return Math.min(100, Math.max(0, Math.round(valor)))
}

// Conserva la mejor nota: un intento repetido solo sube el puntaje guardado.
export function mejorPuntaje(previo: number | null | undefined, nuevo: number): number {
  const nuevoAcotado = acotarPuntaje(nuevo)

  if (
    previo === null ||
    previo === undefined ||
    !Number.isFinite(previo) ||
    previo < 0 ||
    previo > 100
  ) {
    return nuevoAcotado
  }

  return Math.max(Math.round(previo), nuevoAcotado)
}
