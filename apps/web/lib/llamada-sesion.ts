export const RESPALDO_LOCUCION_LLAMADA_MS = 8000
export const MAX_FALLOS_VOZ_LLAMADA = 2
export const AVISO_VOZ_LLAMADA = 'No te escuché bien. Intenta otra vez.'

export function esVozCoreana(lang: string): boolean {
  const base = lang.trim().toLowerCase().split(/[-_]/)[0]

  return base === 'ko'
}

export function elegirVozCoreana<T extends { lang: string }>(voces: readonly T[]): T | null {
  return voces.find((voz) => esVozCoreana(voz.lang)) ?? null
}

// getVoices() puede devolver la lista completa o una vacía según el momento en
// que el navegador la cargue. Se prefiere la consulta actual y se cae a la
// lista guardada para no perder la voz coreana ya detectada.
export function elegirVozCoreanaDe<T extends { lang: string }>(
  vocesActuales: readonly T[],
  vocesCargadas: readonly T[],
): T | null {
  return elegirVozCoreana(vocesActuales.length > 0 ? vocesActuales : vocesCargadas)
}

// El STT puede devolver espacios o una cadena vacía cuando no entendió nada.
// La llamada trata ambos casos como "no te escuché" y pide repetir.
export function normalizarTranscripcionLlamada(texto: string | null): string | null {
  if (typeof texto !== 'string') {
    return null
  }

  const limpio = texto.replace(/\s+/g, ' ').trim()

  return limpio.length > 0 ? limpio : null
}

export interface EstadoMicrofonoLlamada {
  iniciada: boolean
  bloqueada: boolean
  terminada: boolean
  cancelada: boolean
  silenciada: boolean
  errorMicrofono: boolean
  microfonoPausado: boolean
  hablando: boolean
  enviando: boolean
  grabando: boolean
  transcribiendo: boolean
  evaluando?: boolean
}

export function debeAbrirMicrofono(estado: EstadoMicrofonoLlamada): boolean {
  return (
    estado.iniciada &&
    !estado.bloqueada &&
    !estado.terminada &&
    !estado.cancelada &&
    !estado.silenciada &&
    !estado.errorMicrofono &&
    !estado.microfonoPausado &&
    !estado.hablando &&
    !estado.enviando &&
    !estado.grabando &&
    !estado.transcribiendo &&
    !estado.evaluando
  )
}

export interface ResultadoIntentoVoz {
  fallos: number
  destacarTexto: boolean
  pausarMicrofono: boolean
  aviso: string | null
}

export function registrarIntentoVoz(
  fallosActuales: number,
  transcripcion: string | null,
): ResultadoIntentoVoz {
  if (transcripcion && transcripcion.trim().length > 0) {
    return { fallos: 0, destacarTexto: false, pausarMicrofono: false, aviso: null }
  }

  const fallos = fallosActuales + 1
  const alcanzoElLimite = fallos >= MAX_FALLOS_VOZ_LLAMADA

  return {
    fallos,
    destacarTexto: alcanzoElLimite,
    pausarMicrofono: alcanzoElLimite,
    aviso: AVISO_VOZ_LLAMADA,
  }
}
