// Tono de llamada sintetizado con Web Audio API. Imita un timbre telefonico:
// dos frecuencias simultaneas con una modulacion de amplitud, seguidas de
// silencio, repetido un par de veces. Sin audio pregrabado ni dependencias.

export interface PatronTonoLlamada {
  frecuencias: readonly [number, number]
  duracionTimbreMs: number
  silencioMs: number
  repeticiones: number
  modulacionHz: number
}

const PATRON: PatronTonoLlamada = {
  frecuencias: [440, 480],
  duracionTimbreMs: 1200,
  silencioMs: 2000,
  repeticiones: 2,
  modulacionHz: 20,
}

const VOLUMEN = 0.04
const PROFUNDIDAD_MODULACION = 0.01
const RAMPA_S = 0.02
const RETRASO_INICIAL_S = 0.05

export function patronTonoLlamada(): PatronTonoLlamada {
  return {
    frecuencias: [PATRON.frecuencias[0], PATRON.frecuencias[1]],
    duracionTimbreMs: PATRON.duracionTimbreMs,
    silencioMs: PATRON.silencioMs,
    repeticiones: PATRON.repeticiones,
    modulacionHz: PATRON.modulacionHz,
  }
}

// Devuelve la funcion que detiene el tono. Si el navegador no soporta Web
// Audio, si esta deshabilitado o si falla el contexto, devuelve una funcion
// vacia sin lanzar.
export function reproducirTonoLlamada(habilitado: boolean): () => void {
  if (!habilitado || typeof window === 'undefined' || typeof window.AudioContext !== 'function') {
    return () => {}
  }

  let contexto: AudioContext

  try {
    contexto = new window.AudioContext()
  } catch {
    return () => {}
  }

  const patron = patronTonoLlamada()
  const osciladores: OscillatorNode[] = []
  let detenido = false

  function detener() {
    if (detenido) {
      return
    }

    detenido = true

    for (const oscilador of osciladores) {
      try {
        oscilador.stop()
        oscilador.disconnect()
      } catch {
        // El oscilador ya termino o se desconecto.
      }
    }

    void contexto.close().catch(() => {})
  }

  function programar() {
    const duracion = patron.duracionTimbreMs / 1000
    const silencio = patron.silencioMs / 1000
    const inicio = contexto.currentTime + RETRASO_INICIAL_S

    for (let repeticion = 0; repeticion < patron.repeticiones; repeticion += 1) {
      const comienzo = inicio + repeticion * (duracion + silencio)
      const fin = comienzo + duracion
      const ganancia = contexto.createGain()

      ganancia.gain.setValueAtTime(0, comienzo)
      ganancia.gain.linearRampToValueAtTime(VOLUMEN, comienzo + RAMPA_S)
      ganancia.gain.setValueAtTime(VOLUMEN, fin - RAMPA_S)
      ganancia.gain.linearRampToValueAtTime(0, fin)
      ganancia.connect(contexto.destination)

      // La modulacion de amplitud da el caracter de timbre telefonico.
      const modulador = contexto.createOscillator()
      const profundidad = contexto.createGain()

      modulador.type = 'sine'
      modulador.frequency.setValueAtTime(patron.modulacionHz, comienzo)
      profundidad.gain.setValueAtTime(PROFUNDIDAD_MODULACION, comienzo)
      modulador.connect(profundidad)
      profundidad.connect(ganancia.gain)
      modulador.start(comienzo)
      modulador.stop(fin)
      osciladores.push(modulador)

      for (const frecuencia of patron.frecuencias) {
        const oscilador = contexto.createOscillator()

        oscilador.type = 'sine'
        oscilador.frequency.setValueAtTime(frecuencia, comienzo)
        oscilador.connect(ganancia)
        oscilador.start(comienzo)
        oscilador.stop(fin)
        osciladores.push(oscilador)
      }
    }
  }

  // Programar no depende de que el contexto este activo: si el navegador lo
  // dejo suspendido, el tono suena al reanudarse. El rechazo se maneja para no
  // dejar una promesa sin atrapar.
  if (contexto.state === 'suspended') {
    void contexto.resume().catch(detener)
  }

  programar()

  return detener
}
