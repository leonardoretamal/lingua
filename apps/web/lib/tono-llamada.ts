// Tono de llamada sintetizado con Web Audio API: dos timbres cortos y suaves
// mientras se establece la conexion. No usa audio pregrabado ni dependencias.

export interface PatronTonoLlamada {
  frecuencias: readonly [number, number]
  duracionMs: number
  pausaMs: number
}

const PATRON: PatronTonoLlamada = {
  frecuencias: [440, 480],
  duracionMs: 350,
  pausaMs: 200,
}

const VOLUMEN = 0.04
const RAMPA_S = 0.02
const RETRASO_INICIAL_S = 0.05

export function patronTonoLlamada(): PatronTonoLlamada {
  return {
    frecuencias: [PATRON.frecuencias[0], PATRON.frecuencias[1]],
    duracionMs: PATRON.duracionMs,
    pausaMs: PATRON.pausaMs,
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
    const inicio = contexto.currentTime + RETRASO_INICIAL_S
    const duracion = patron.duracionMs / 1000
    const pausa = patron.pausaMs / 1000

    patron.frecuencias.forEach((frecuencia, indice) => {
      const comienzo = inicio + indice * (duracion + pausa)
      const fin = comienzo + duracion
      const oscilador = contexto.createOscillator()
      const ganancia = contexto.createGain()

      oscilador.type = 'sine'
      oscilador.frequency.setValueAtTime(frecuencia, comienzo)
      ganancia.gain.setValueAtTime(0, comienzo)
      ganancia.gain.linearRampToValueAtTime(VOLUMEN, comienzo + RAMPA_S)
      ganancia.gain.setValueAtTime(VOLUMEN, fin - RAMPA_S)
      ganancia.gain.linearRampToValueAtTime(0, fin)
      oscilador.connect(ganancia)
      ganancia.connect(contexto.destination)
      oscilador.start(comienzo)
      oscilador.stop(fin)
      osciladores.push(oscilador)
    })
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
