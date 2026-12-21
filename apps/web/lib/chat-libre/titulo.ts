export const TITULO_CONVERSACION_POR_DEFECTO = 'Nueva conversación'

const LARGO_TITULO = 60

export function generarTituloConversacion(texto: string): string {
  const limpio = texto.replace(/\s+/g, ' ').trim()

  if (limpio.length === 0) {
    return TITULO_CONVERSACION_POR_DEFECTO
  }

  if (limpio.length <= LARGO_TITULO) {
    return limpio
  }

  return `${limpio.slice(0, LARGO_TITULO - 3).trimEnd()}...`
}
