// Verificación de la captura de voz y el detector de silencio sin navegador.
// Se ejecuta con la eliminación de tipos de Node:
//
//   pnpm --filter @lingua/web test:voz

import {
  MAX_ESPERA_SIN_HABLA_MS,
  SILENCIO_AUTODETENCION_MS,
  calcularUmbralAdaptativo,
  debeCortarPorSinHabla,
  iniciarGrabacion,
  normalizarTranscripcion,
} from '../lib/ia/audio.ts'

let fallos = 0

function comprobar(condicion, mensaje) {
  if (!condicion) {
    fallos += 1
    console.log(`FALLA: ${mensaje}`)
  } else {
    console.log(`OK    ${mensaje}`)
  }
}

function casiIgual(obtenido, esperado) {
  return Math.abs(obtenido - esperado) < 1e-9
}

comprobar(
  casiIgual(calcularUmbralAdaptativo(0, 0), 0.02),
  'sin ruido de fondo el umbral usa el mínimo de 0.02',
)
comprobar(
  casiIgual(calcularUmbralAdaptativo(0.1, 0), 0.25),
  'un piso alto sube el umbral a 2.5 veces el piso',
)
comprobar(
  casiIgual(calcularUmbralAdaptativo(0.01, 0.08), 0.2),
  'el umbral toma el mayor entre el piso actual y la base de calibración',
)
comprobar(
  casiIgual(calcularUmbralAdaptativo(-1, -1), 0.02),
  'un piso negativo no baja el umbral del mínimo',
)
comprobar(
  casiIgual(calcularUmbralAdaptativo(Number.NaN, 0), 0.02),
  'un piso no finito cae al umbral mínimo',
)
comprobar(
  casiIgual(calcularUmbralAdaptativo(0.001, 0.001), 0.02),
  'un piso muy bajo no baja el umbral del mínimo',
)

comprobar(normalizarTranscripcion(null) === '', 'una transcripción nula queda vacía')
comprobar(normalizarTranscripcion(undefined) === '', 'una transcripción ausente queda vacía')
comprobar(normalizarTranscripcion('   ') === '', 'una transcripción de espacios queda vacía')
comprobar(
  normalizarTranscripcion('  안녕   하세요 ') === '안녕 하세요',
  'la transcripción recorta y une los espacios internos',
)
comprobar(
  normalizarTranscripcion('\n안녕\t하세요\n') === '안녕 하세요',
  'la transcripción normaliza saltos de línea y tabulaciones',
)

comprobar(MAX_ESPERA_SIN_HABLA_MS === 7000, 'la espera sin habla es de 7 segundos')
comprobar(SILENCIO_AUTODETENCION_MS === 2500, 'el silencio por defecto es de 2.5 segundos')

comprobar(
  debeCortarPorSinHabla(MAX_ESPERA_SIN_HABLA_MS, false, MAX_ESPERA_SIN_HABLA_MS),
  'corta a los 7 segundos si nadie habló',
)
comprobar(
  !debeCortarPorSinHabla(MAX_ESPERA_SIN_HABLA_MS - 1, false, MAX_ESPERA_SIN_HABLA_MS),
  'no corta antes de los 7 segundos',
)
comprobar(
  !debeCortarPorSinHabla(MAX_ESPERA_SIN_HABLA_MS + 3000, true, MAX_ESPERA_SIN_HABLA_MS),
  'no corta si ya se detectó habla',
)
comprobar(!debeCortarPorSinHabla(0, true, 0), 'no corta si hubo habla aunque el límite sea cero')

comprobar(typeof iniciarGrabacion === 'function', 'iniciarGrabacion se importa sin navegador')

if (fallos > 0) {
  console.log(`${fallos} comprobaciones fallaron`)
  process.exit(1)
}

console.log('Voz: todas las comprobaciones pasaron')
