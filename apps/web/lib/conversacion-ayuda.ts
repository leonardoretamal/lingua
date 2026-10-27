// La pista de conversacion aparece solo cuando la persona ya se trabo varias
// veces: no es una ayuda permanente ni entrega la frase hecha.
export const UMBRAL_CORRECCIONES_PISTA = 2

export function debeMostrarPista(correcciones: number): boolean {
  return correcciones >= UMBRAL_CORRECCIONES_PISTA
}
