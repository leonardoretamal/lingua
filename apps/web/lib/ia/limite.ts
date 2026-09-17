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
