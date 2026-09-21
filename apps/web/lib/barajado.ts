function claveNumerica(texto: string): number {
  let suma = 2166136261

  for (let indice = 0; indice < texto.length; indice += 1) {
    suma ^= texto.charCodeAt(indice)
    suma = Math.imul(suma, 16777619)
  }

  return suma >>> 0
}

export function barajar<T>(elementos: readonly T[], semilla: string): T[] {
  const copia = [...elementos]
  let estado = claveNumerica(semilla)

  for (let indice = copia.length - 1; indice > 0; indice -= 1) {
    estado = (Math.imul(estado, 1664525) + 1013904223) >>> 0

    const posicion = estado % (indice + 1)
    const actual = copia[indice]
    const elegido = copia[posicion]

    if (actual === undefined || elegido === undefined) {
      continue
    }

    copia[indice] = elegido
    copia[posicion] = actual
  }

  return copia
}
