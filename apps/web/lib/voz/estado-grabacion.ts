// Separa los estados visibles de la grabación para probarlos sin navegador.

export type EstadoGrabacionVoz = 'inactivo' | 'grabando' | 'transcribiendo'

export function etiquetaGrabacion(estado: EstadoGrabacionVoz) {
  switch (estado) {
    case 'grabando':
      return 'Escuchando'
    case 'transcribiendo':
      return 'Transcribiendo...'
    default:
      return 'Grabar'
  }
}

export function esGrabando(estado: EstadoGrabacionVoz): boolean {
  return estado === 'grabando'
}

export function esProcesando(estado: EstadoGrabacionVoz): boolean {
  return estado === 'transcribiendo'
}
