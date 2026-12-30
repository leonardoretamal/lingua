// Deteccion de silencio sobre piezas PCM de 16 kHz, con tiempo medido en muestras.

import { calcularUmbral, crearDetectorSilencio } from '../../../lib/voz/deteccion-silencio.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

const PIEZA_MS = 40
const MUESTRAS_PIEZA = 640

function pieza(amplitud) {
  const datos = new Float32Array(MUESTRAS_PIEZA)

  if (amplitud === 0) {
    return datos
  }

  for (let i = 0; i < MUESTRAS_PIEZA; i += 1) {
    datos[i] = Math.sin((2 * Math.PI * 440 * i) / 16000) * amplitud
  }

  return datos
}

const SILENCIO = pieza(0)
const RUIDO = pieza(0.002)
const VOZ = pieza(0.3)

function alimentar(detector, cantidad, muestra) {
  let ultima = null

  for (let i = 0; i < cantidad; i += 1) {
    ultima = detector.procesar(muestra)
  }

  return ultima
}

describir('Umbral adaptativo')

comprobarIgual(calcularUmbral(0, 0), 0.02, 'sin ruido usa el piso minimo')
comprobarIgual(calcularUmbral(0.02, 0.02), 0.05, 'con ruido mas alto lo multiplica por 2.5')
comprobarIgual(calcularUmbral(-1, -1), 0.02, 'valores no positivos caen al minimo')

describir('Sin habla durante el tope de espera')

const detectorSinHabla = crearDetectorSilencio()
let primeraSinHabla = 0

for (let i = 1; i <= 180; i += 1) {
  const lectura = detectorSinHabla.procesar(SILENCIO)

  if (lectura.sinHabla && primeraSinHabla === 0) {
    primeraSinHabla = i
  }
}

comprobarIgual(primeraSinHabla, 175, 'a los 7 s exactos avisa que no hubo habla')
comprobar(!detectorSinHabla.hablo(), 'el detector confirma que nunca hablo')
comprobarIgual(detectorSinHabla.duracionMs(), 7200, 'la duracion acumulada es de 7200 ms')

describir('Silencio despues de hablar')

const detectorSilencio = crearDetectorSilencio({ silencioMs: 500 })
alimentar(detectorSilencio, 10, SILENCIO)
alimentar(detectorSilencio, 25, VOZ)
comprobar(detectorSilencio.hablo(), 'detecta que hubo voz')
comprobar(detectorSilencio.duracionMs() === 1400, 'la voz termina a los 1400 ms')

let lecturaSilencio = null

for (let i = 0; i < 20; i += 1) {
  lecturaSilencio = detectorSilencio.procesar(RUIDO)

  if (lecturaSilencio.silencio) {
    break
  }
}

comprobar(lecturaSilencio?.silencio === true, 'con 500 ms de silencio dispara la autodeteccion')
comprobar(lecturaSilencio?.hablo === true, 'marca que si hubo habla')
comprobar(lecturaSilencio?.sinHabla === false, 'no confunde con falta de habla')
comprobar((lecturaSilencio?.transcurridoMs ?? 0) >= 1900, 'dispara al cumplirse el silencio')

describir('Tope maximo de grabacion')

const detectorMaximo = crearDetectorSilencio()
alimentar(detectorMaximo, 10, SILENCIO)
let lecturaMaximo = null
let piezasHastaMaximo = 0

for (let i = 1; i <= 400; i += 1) {
  lecturaMaximo = detectorMaximo.procesar(VOZ)

  if (lecturaMaximo.maximo) {
    piezasHastaMaximo = i
    break
  }
}

comprobar(lecturaMaximo?.maximo === true, 'el tope de 15 s corta la grabacion')
comprobarIgual(lecturaMaximo?.transcurridoMs, 15000, 'el tope se cumple a los 15000 ms de audio')
comprobar(piezasHastaMaximo > 300, 'el tope ocurre cerca del final de la secuencia')

describir('Habla demasiado corta')

const detectorCorta = crearDetectorSilencio({ silencioMs: 500, maxHablaMs: 60000 })
alimentar(detectorCorta, 10, SILENCIO)
alimentar(detectorCorta, 5, VOZ)
let primeraSilencioCorto = null

for (let i = 0; i < 50; i += 1) {
  const lectura = detectorCorta.procesar(SILENCIO)

  if (lectura.silencio && primeraSilencioCorto === null) {
    primeraSilencioCorto = lectura.transcurridoMs
  }
}

comprobarIgual(
  primeraSilencioCorto,
  1120,
  'el silencio llega 400 ms despues del inicio de la voz y 500 ms despues del ultimo sonido',
)
comprobar(detectorCorta.hablo(), 'aun asi registra que hubo algun sonido de voz')
comprobar(
  detectorCorta.duracionMs() === 400 + 200 + 2000,
  'la duracion suma calibracion, voz y silencio',
)

describir('Piezas vacias y tiempos')

const detectorVacio = crearDetectorSilencio()
const lecturaVacia = detectorVacio.procesar(new Float32Array(0))
comprobarIgual(lecturaVacia.transcurridoMs, 0, 'una pieza vacia no avanza el tiempo')
comprobar(!lecturaVacia.silencio && !lecturaVacia.sinHabla, 'una pieza vacia no dispara nada')
comprobar(PIEZA_MS === 40, 'la pieza de 640 muestras dura 40 ms')
