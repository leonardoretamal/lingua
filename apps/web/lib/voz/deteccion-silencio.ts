// Detección de habla y silencio sobre las piezas PCM de 16 kHz del micrófono.
// El tiempo se mide en muestras, no en reloj real, para poder probarlo sin
// temporizadores.

export const SILENCIO_AUTODETENCION_MS = 2500
export const MAX_DURACION_GRABACION_MS = 15000
export const MAX_ESPERA_SIN_HABLA_MS = 7000
export const HABLA_MINIMA_MS = 400
export const CALIBRACION_RUIDO_MS = 400
export const UMBRAL_RUIDO = 0.02
export const FACTOR_UMBRAL_RUIDO = 2.5
export const TASA_DETECCION_HZ = 16000

export interface OpcionesDetectorSilencio {
  silencioMs?: number
  maxHablaMs?: number
  maxEsperaSinHablaMs?: number
  calibracionMs?: number
  hablaMinimaMs?: number
  umbralRuido?: number
  factorUmbral?: number
  tasa?: number
}

export interface LecturaDetector {
  hablo: boolean
  hablando: boolean
  silencio: boolean
  maximo: boolean
  sinHabla: boolean
  transcurridoMs: number
}

export interface DetectorSilencio {
  procesar: (muestras: Float32Array) => LecturaDetector
  hablo: () => boolean
  duracionMs: () => number
}

function raizMediaCuadratica(muestras: Float32Array): number {
  if (muestras.length === 0) {
    return 0
  }

  let suma = 0

  for (let posicion = 0; posicion < muestras.length; posicion += 1) {
    const muestra = muestras[posicion] ?? 0
    suma += muestra * muestra
  }

  return Math.sqrt(suma / muestras.length)
}

export function calcularUmbral(
  pisoRuido: number,
  base: number,
  minimo = UMBRAL_RUIDO,
  factor = FACTOR_UMBRAL_RUIDO,
): number {
  const referencia = Math.max(
    Number.isFinite(pisoRuido) && pisoRuido > 0 ? pisoRuido : 0,
    Number.isFinite(base) && base > 0 ? base : 0,
  )
  return Math.max(minimo, referencia * factor)
}

export function crearDetectorSilencio(opciones: OpcionesDetectorSilencio = {}): DetectorSilencio {
  const tasa = opciones.tasa ?? TASA_DETECCION_HZ
  const silencioMs = opciones.silencioMs ?? SILENCIO_AUTODETENCION_MS
  const maxHablaMs = opciones.maxHablaMs ?? MAX_DURACION_GRABACION_MS
  const maxEsperaSinHablaMs = opciones.maxEsperaSinHablaMs ?? MAX_ESPERA_SIN_HABLA_MS
  const calibracionMs = opciones.calibracionMs ?? CALIBRACION_RUIDO_MS
  const hablaMinimaMs = opciones.hablaMinimaMs ?? HABLA_MINIMA_MS
  const umbralMinimo = opciones.umbralRuido ?? UMBRAL_RUIDO
  const factorUmbral = opciones.factorUmbral ?? FACTOR_UMBRAL_RUIDO

  let transcurridoMs = 0
  let calibrando = calibracionMs > 0
  let sumaCalibracion = 0
  let muestrasCalibracion = 0
  let piso = 0
  let pisoBase = 0
  let inicioHabla: number | null = null
  let ultimoSonido = 0
  let habloAlgunaVez = false
  let silencioDisparado = false
  let maximoDisparado = false
  let sinHablaDisparado = false

  return {
    hablo: () => habloAlgunaVez,
    duracionMs: () => transcurridoMs,
    procesar: (muestras) => {
      const duracionPiezaMs = (muestras.length / tasa) * 1000
      const inicioPieza = transcurridoMs
      const finPieza = inicioPieza + duracionPiezaMs
      const rms = raizMediaCuadratica(muestras)

      if (calibrando) {
        sumaCalibracion += rms
        muestrasCalibracion += 1
        piso = sumaCalibracion / muestrasCalibracion

        if (finPieza < calibracionMs) {
          transcurridoMs = finPieza
          return {
            hablo: false,
            hablando: false,
            silencio: false,
            maximo: false,
            sinHabla: false,
            transcurridoMs,
          }
        }

        calibrando = false
        pisoBase = piso
        transcurridoMs = finPieza
        ultimoSonido = finPieza
      } else {
        const umbral = calcularUmbral(piso, pisoBase, umbralMinimo, factorUmbral)

        if (rms > umbral) {
          if (inicioHabla === null) {
            inicioHabla = inicioPieza
            habloAlgunaVez = true
          }

          ultimoSonido = finPieza
        } else {
          piso = piso * 0.95 + rms * 0.05
        }

        transcurridoMs = finPieza
      }

      const hablando = inicioHabla !== null && transcurridoMs - inicioHabla >= hablaMinimaMs

      if (!silencioDisparado && hablando && transcurridoMs - ultimoSonido >= silencioMs) {
        silencioDisparado = true
      }

      if (!maximoDisparado && transcurridoMs >= maxHablaMs) {
        maximoDisparado = true
      }

      if (!sinHablaDisparado && !habloAlgunaVez && transcurridoMs >= maxEsperaSinHablaMs) {
        sinHablaDisparado = true
      }

      return {
        hablo: habloAlgunaVez,
        hablando,
        silencio: silencioDisparado,
        maximo: maximoDisparado,
        sinHabla: sinHablaDisparado && !habloAlgunaVez,
        transcurridoMs,
      }
    },
  }
}
