// Feedback sonoro de la lección con Web Audio API, sin dependencias.
//
// Los tonos son cortos y suaves: acierto ascendente, error descendente y
// cierre en tres notas. Se respetan las preferencias de la persona en dos
// planos: el control de silencio persistido en localStorage y
// prefers-reduced-motion, que desactiva todo sonido.

const CLAVE_SILENCIO = 'lingua:sonidos-silenciados'

interface Nota {
  frecuencia: number
  inicio: number
  duracion: number
  tipo?: OscillatorType
  volumen?: number
}

let contexto: AudioContext | null = null

function obtenerContexto(): AudioContext | null {
  if (typeof window === 'undefined' || typeof window.AudioContext === 'undefined') {
    return null
  }

  if (!contexto || contexto.state === 'closed') {
    contexto = new window.AudioContext()
  }

  if (contexto.state === 'suspended') {
    void contexto.resume()
  }

  return contexto
}

function puedeSonar(): boolean {
  if (typeof window === 'undefined') {
    return false
  }

  if (estaSilencioActivo()) {
    return false
  }

  if (typeof window.matchMedia === 'function') {
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }

  return true
}

function reproducir(notas: Nota[]): void {
  if (!puedeSonar()) {
    return
  }

  const audio = obtenerContexto()

  if (!audio) {
    return
  }

  const ahora = audio.currentTime

  for (const nota of notas) {
    const inicio = ahora + nota.inicio
    const fin = inicio + nota.duracion
    const volumen = nota.volumen ?? 0.06
    const oscilador = audio.createOscillator()
    const ganancia = audio.createGain()

    oscilador.type = nota.tipo ?? 'sine'
    oscilador.frequency.setValueAtTime(nota.frecuencia, inicio)

    ganancia.gain.setValueAtTime(0.0001, inicio)
    ganancia.gain.exponentialRampToValueAtTime(volumen, inicio + 0.012)
    ganancia.gain.exponentialRampToValueAtTime(0.0001, fin)

    oscilador.connect(ganancia)
    ganancia.connect(audio.destination)
    oscilador.start(inicio)
    oscilador.stop(fin + 0.02)
  }
}

export function estaSilencioActivo(): boolean {
  if (typeof window === 'undefined') {
    return false
  }

  try {
    return window.localStorage.getItem(CLAVE_SILENCIO) === '1'
  } catch {
    return false
  }
}

export function establecerSilencioActivo(activo: boolean): void {
  if (typeof window === 'undefined') {
    return
  }

  try {
    window.localStorage.setItem(CLAVE_SILENCIO, activo ? '1' : '0')
  } catch {
    // Si el navegador bloquea localStorage, el control sigue funcionando en
    // esta sesión pero no se recuerda entre visitas.
  }
}

export function alternarSilencioActivo(): boolean {
  const nuevo = !estaSilencioActivo()
  establecerSilencioActivo(nuevo)
  return nuevo
}

export function sonarAcierto(): void {
  reproducir([
    { frecuencia: 659.25, inicio: 0, duracion: 0.09, tipo: 'sine', volumen: 0.05 },
    { frecuencia: 880, inicio: 0.09, duracion: 0.12, tipo: 'sine', volumen: 0.05 },
  ])
}

export function sonarError(): void {
  reproducir([
    { frecuencia: 233.08, inicio: 0, duracion: 0.1, tipo: 'triangle', volumen: 0.04 },
    { frecuencia: 196, inicio: 0.1, duracion: 0.14, tipo: 'triangle', volumen: 0.04 },
  ])
}

export function sonarCierre(): void {
  reproducir([
    { frecuencia: 523.25, inicio: 0, duracion: 0.11, tipo: 'sine', volumen: 0.05 },
    { frecuencia: 659.25, inicio: 0.11, duracion: 0.11, tipo: 'sine', volumen: 0.05 },
    { frecuencia: 783.99, inicio: 0.22, duracion: 0.18, tipo: 'sine', volumen: 0.05 },
  ])
}
