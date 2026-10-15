// Verificación de la integridad del progreso (issue #19) sin dependencias nuevas.
// Se ejecuta con la eliminación de tipos de Node:
//
//   pnpm --filter @lingua/web test:progreso

import {
  UMBRAL_APROBACION_PRUEBA_NIVEL,
  claseEjercicioServidor,
  ordenarParaCandado,
  predecesorasPendientes,
  pruebaNivelAprobada,
  puedeCerrarPorModoLeccion,
  validarConjuntoCompleto,
} from '../lib/progreso-integridad.ts'
import { compararPronunciacion } from '../lib/voz/comparacion.ts'

let fallos = 0

function comprobar(condicion, mensaje) {
  if (!condicion) {
    fallos += 1
    console.log(`FALLA: ${mensaje}`)
  } else {
    console.log(`OK    ${mensaje}`)
  }
}

comprobar(UMBRAL_APROBACION_PRUEBA_NIVEL === 80, 'el umbral de la prueba de nivel es 80')

// 1. La voz se recomputa en el servidor desde la transcripción: la clase es
// "voz" (nunca "ia") y la comparación que usa el servidor puntúa la
// transcripción idéntica con 100 y la vacía como incorrecta.
for (const tipo of ['pronunciar', 'dictado']) {
  comprobar(claseEjercicioServidor(tipo) === 'voz', `${tipo} se recomputa en el servidor`)
}

for (const tipo of [
  'presentacion',
  'escuchar-elegir',
  'leer-elegir',
  'ordenar-palabras',
  'emparejar',
  'lectura',
  'gramatica',
]) {
  comprobar(claseEjercicioServidor(tipo) === 'local', `${tipo} sigue como ejercicio local`)
}

for (const tipo of [
  'escribir-coreano',
  'completar-hueco',
  'conversacion',
  'test-mixto',
  'construir-oracion',
  'detectar-error',
  'llamada',
]) {
  comprobar(claseEjercicioServidor(tipo) === 'ia', `${tipo} conserva el puntaje de la IA`)
}

comprobar(compararPronunciacion('우유', '우유').puntaje === 100, 'la voz idéntica puntúa 100')
comprobar(compararPronunciacion('우유', '').correcto === false, 'la transcripción vacía no aprueba')

// 2. La lección exige todos sus ejercicios, sin faltantes ni sobrantes.
comprobar(validarConjuntoCompleto(['a', 'b'], ['a', 'b']) === true, 'el conjunto exacto pasa')
comprobar(validarConjuntoCompleto(['a', 'b'], ['b', 'a']) === true, 'el orden no importa')
comprobar(validarConjuntoCompleto(['a', 'b'], ['a']) === false, 'un solo ejercicio no completa')
comprobar(validarConjuntoCompleto(['a'], ['a', 'extra']) === false, 'el ejercicio ajeno se rechaza')
comprobar(validarConjuntoCompleto(['a', 'b'], ['a', 'a']) === false, 'el duplicado se rechaza')
comprobar(validarConjuntoCompleto(['a'], []) === false, 'el envío vacío se rechaza')
comprobar(validarConjuntoCompleto([], ['a']) === false, 'la lección sin ejercicios no cierra')
comprobar(
  validarConjuntoCompleto(['unico'], ['unico']) === true,
  'la lección de un ejercicio cuenta bien',
)

// 3. El umbral 80 es solo para la prueba de nivel.
comprobar(pruebaNivelAprobada('prueba-nivel', 80) === true, 'la prueba con 80 aprueba')
comprobar(pruebaNivelAprobada('prueba-nivel', 79) === false, 'la prueba con 79 no aprueba')
comprobar(pruebaNivelAprobada('prueba-nivel', 0) === false, 'la prueba con 0 no aprueba')
comprobar(pruebaNivelAprobada('estandar', 0) === true, 'la lección normal no exige umbral')
comprobar(pruebaNivelAprobada('gramatica', 50) === true, 'la gramática no exige umbral')

// El modo lección no cierra chat ni llamada, que usan su veredicto de 70.
comprobar(puedeCerrarPorModoLeccion('estandar') === true, 'la estándar cierra por modo lección')
comprobar(
  puedeCerrarPorModoLeccion('prueba-nivel') === true,
  'la prueba de nivel cierra por modo lección',
)
comprobar(puedeCerrarPorModoLeccion('chat') === false, 'el chat no cierra por modo lección')
comprobar(puedeCerrarPorModoLeccion('llamada') === false, 'la llamada no cierra por modo lección')

// 4. El candado es intra-nivel: la prueba va al final y cada lección exige sus
// predecesoras, aunque su orden numérico la ponga antes.
const nivel = ordenarParaCandado([
  { id: 'prueba', unidadOrden: 1, leccionOrden: 1, esPrueba: true },
  { id: 'segunda', unidadOrden: 2, leccionOrden: 1, esPrueba: false },
  { id: 'primera', unidadOrden: 1, leccionOrden: 2, esPrueba: false },
])

comprobar(
  nivel[nivel.length - 1]?.id === 'prueba',
  'la prueba queda al final aunque su orden sea anterior',
)
comprobar(
  predecesorasPendientes(nivel, new Set(['primera', 'segunda']), 'prueba').length === 0,
  'la prueba se desbloquea con todas las normales completadas',
)
comprobar(
  predecesorasPendientes(nivel, new Set(['primera']), 'prueba').length === 1,
  'la prueba sigue bloqueada si falta una normal',
)
comprobar(
  predecesorasPendientes(nivel, new Set(), 'primera').length === 0,
  'la primera lección no tiene predecesoras',
)
comprobar(
  predecesorasPendientes(nivel, new Set(), 'segunda').length === 1,
  'la lección posterior exige la anterior',
)
comprobar(
  predecesorasPendientes(nivel, new Set(['primera']), 'segunda').length === 0,
  'la lección posterior se desbloquea al completar la anterior',
)
comprobar(
  predecesorasPendientes(nivel, new Set(), 'inexistente').length === 1,
  'la lección ajena al nivel queda bloqueada',
)

if (fallos > 0) {
  console.log(`${fallos} comprobaciones fallaron`)
  process.exit(1)
}

console.log('Progreso: todas las comprobaciones pasaron')
