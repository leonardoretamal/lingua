const VENTANA_MS = 60_000
const MAXIMO_CLAVES = 5000
const historial = new Map<string, number[]>()

export function consumirLimite(clave: string, maximo: number): boolean {
  const ahora = Date.now()

  if (historial.size > MAXIMO_CLAVES) {
    for (const [candidata, marcas] of historial) {
      if (marcas.every((marca) => ahora - marca >= VENTANA_MS)) {
        historial.delete(candidata)
      }
    }
  }

  const marcas = (historial.get(clave) ?? []).filter((marca) => ahora - marca < VENTANA_MS)

  if (marcas.length >= maximo) {
    historial.set(clave, marcas)
    return false
  }

  marcas.push(ahora)
  historial.set(clave, marcas)
  return true
}

// Reglas puras de la cascada. Viven aquí, sin dependencias, para poder probarlas
// sin red ni base de datos.
export const PRESUPUESTO_TOTAL_MS = 30_000
export const MINIMO_CORTE_MS = 500

// Devuelve cuánto puede durar el intento o null si ya no queda presupuesto
// suficiente para intentar otro proveedor.
export function calcularCorteIntento(
  tiempoRestanteMs: number,
  corteProveedorMs: number,
  minimoMs: number = MINIMO_CORTE_MS,
): number | null {
  if (!Number.isFinite(tiempoRestanteMs) || tiempoRestanteMs < minimoMs) {
    return null
  }

  return Math.min(corteProveedorMs, tiempoRestanteMs)
}

export function debeDescansarProveedor(conteo: number, tope: number): boolean {
  return conteo >= tope
}
