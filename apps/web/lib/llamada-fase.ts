// Fases visibles de la llamada con micrófono abierto. La llamada funciona en
// bucle: se escucha solo, al detectar silencio se envía, la IA responde por
// voz y se vuelve a escuchar hasta colgar. Sin dependencias nuevas.

export type FaseLlamada = 'escuchando' | 'pensando' | 'hablando'

export function describirFaseLlamada(fase: FaseLlamada): string {
  if (fase === 'pensando') {
    return 'Pensando...'
  }

  if (fase === 'hablando') {
    return 'Hablando...'
  }

  return 'Escuchando...'
}
