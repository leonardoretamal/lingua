import type { EjercicioReproducible } from './lecciones'

// Fuerza de vocabulario por palabra: cada palabra queda ligada a su ejercicio y
// leccion y se clasifica con el historial de aciertos y fallos.
export type FuerzaVocabulario = 'WEAK' | 'MEDIUM' | 'STRONG'

export function fuerzaDesde(aciertos: number, fallos: number): FuerzaVocabulario {
  const total = aciertos + fallos

  if (total === 0) {
    return 'WEAK'
  }

  const ratio = aciertos / total

  if (aciertos >= 3 && ratio >= 0.8) {
    return 'STRONG'
  }

  if (aciertos >= 2 && ratio >= 0.5) {
    return 'MEDIUM'
  }

  return 'WEAK'
}

export function palabrasDeEjercicio(ejercicio: EjercicioReproducible): string[] {
  const textos: string[] = []

  const visitar = (valor: unknown, clave: string): void => {
    if (typeof valor === 'string') {
      if (['coreano', 'respuesta', 'oracionCorrecta', 'texto'].includes(clave)) {
        textos.push(valor)
      }
      return
    }

    if (Array.isArray(valor)) {
      valor.forEach((elemento) => visitar(elemento, clave))
      return
    }

    if (valor !== null && typeof valor === 'object') {
      for (const [subclave, subvalor] of Object.entries(valor)) {
        visitar(subvalor, subclave)
      }
    }
  }

  visitar(ejercicio.payload, '')

  const palabras = new Set<string>()

  for (const texto of textos) {
    for (const token of texto.match(/[\p{Script=Hangul}]+/gu) ?? []) {
      palabras.add(token)
    }
  }

  return [...palabras]
}
