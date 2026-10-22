// Respaldo local de los ejercicios de texto guiado: comparacion tolerante
// contra la respuesta esperada del contenido, sin depender de la IA.
// Se ejecuta con la eliminación de tipos de Node:
//
//   node --experimental-strip-types --no-warnings \
//     --import ./scripts/registrar-resolucion.mjs scripts/verificar-texto-guiado.mjs

import { corregirTextoGuiado, esEjercicioTextoGuiado } from '../lib/correctores.ts'

let fallos = 0

function comprobar(condicion, mensaje) {
  if (!condicion) {
    fallos += 1
    console.log(`FALLA: ${mensaje}`)
  } else {
    console.log(`OK    ${mensaje}`)
  }
}

function escribir(coreano, espanol = 'Estoy comiendo.') {
  return {
    id: 'e-escribir',
    tipo: 'escribir-coreano',
    orden: 1,
    payload: { espanol, coreano },
  }
}

function hueco(respuesta, alternativas) {
  return {
    id: 'e-hueco',
    tipo: 'completar-hueco',
    orden: 1,
    payload: {
      oracionConHueco: '저는 밥을 ___',
      traduccion: 'Yo como arroz.',
      respuesta,
      alternativas,
    },
  }
}

function oracion(oracionCorrecta) {
  return {
    id: 'e-oracion',
    tipo: 'construir-oracion',
    orden: 1,
    payload: {
      reglaNombre: 'Tema y objeto',
      reglaFormula: '은/는 + 을/를 + verbo',
      contexto: 'Hablar de lo que comes.',
      palabras: ['저는', '밥을', '먹어요'],
      oracionCorrecta,
    },
  }
}

function error(correccion) {
  return {
    id: 'e-error',
    tipo: 'detectar-error',
    orden: 1,
    payload: {
      oracionConError: '저는 밥을 먹어요요',
      traduccion: 'Yo como arroz.',
      reglaNombre: 'Terminacion verbal',
      reglaFormula: 'Una sola terminacion por verbo',
      correccion,
    },
  }
}

const texto = (valor) => ({ tipo: 'texto', texto: valor })

comprobar(esEjercicioTextoGuiado(escribir('밥을 먹고 있어요')), 'escribir-coreano es texto guiado')
comprobar(esEjercicioTextoGuiado(hueco('먹어요')), 'completar-hueco es texto guiado')
comprobar(esEjercicioTextoGuiado(oracion('저는 밥을 먹어요')), 'construir-oracion es texto guiado')
comprobar(esEjercicioTextoGuiado(error('저는 밥을 먹어요')), 'detectar-error es texto guiado')
comprobar(
  !esEjercicioTextoGuiado({ id: 'x', tipo: 'presentacion', orden: 1, payload: {} }),
  'presentacion no es texto guiado',
)
comprobar(
  !esEjercicioTextoGuiado({ id: 'x', tipo: 'test-mixto', orden: 1, payload: { preguntas: [] } }),
  'test-mixto no es texto guiado',
)

const incorrecta = corregirTextoGuiado(escribir('밥을 먹고 있어요'), texto('밥고 있어요'))

comprobar(incorrecta.correcto === false, 'la respuesta de la captura no coincide')
comprobar(incorrecta.puntaje === 0, 'la respuesta incorrecta puntua 0')
comprobar(
  incorrecta.explicacion?.includes('밥을 먹고 있어요') === true,
  'la explicacion incorrecta muestra la respuesta esperada',
)

const correcta = corregirTextoGuiado(escribir('밥을 먹고 있어요'), texto('밥을 먹고 있어요'))

comprobar(correcta.correcto === true, 'la respuesta exacta es correcta')
comprobar(correcta.puntaje === 100, 'la respuesta correcta puntua 100')
comprobar(correcta.explicacion === undefined, 'la respuesta correcta no agrega explicacion')

comprobar(
  corregirTextoGuiado(escribir('이거 주세요', 'Deme esto, por favor.'), texto('이거 주세요'))
    .correcto === true,
  'la frase de la captura es correcta',
)
comprobar(
  corregirTextoGuiado(escribir('이거 주세요'), texto('이거주세요')).correcto === true,
  'sin espacio entre palabras tambien es correcta',
)
comprobar(
  corregirTextoGuiado(escribir('이거 주세요'), texto('이거 주세요.')).correcto === true,
  'con puntuacion final tambien es correcta',
)
comprobar(
  corregirTextoGuiado(escribir('이거 주세요'), texto('  이거   주세요  ')).correcto === true,
  'con espacios sobrantes tambien es correcta',
)

comprobar(
  corregirTextoGuiado(hueco('먹어요', ['먹어']), texto('먹어')).correcto === true,
  'completar-hueco acepta una alternativa',
)
comprobar(
  corregirTextoGuiado(hueco('먹어요', ['먹어']), texto('먹어요')).correcto === true,
  'completar-hueco acepta la respuesta principal',
)
const huecoIncorrecto = corregirTextoGuiado(hueco('먹어요', ['먹어']), texto('먹었어요'))

comprobar(huecoIncorrecto.correcto === false, 'completar-hueco rechaza otra forma')
comprobar(
  huecoIncorrecto.explicacion?.includes('먹어요') === true,
  'completar-hueco incorrecto muestra la respuesta principal',
)

comprobar(
  corregirTextoGuiado(oracion('저는 밥을 먹어요'), texto('저는 밥을 먹어요.')).correcto === true,
  'construir-oracion acepta la oracion esperada con puntuacion',
)
comprobar(
  corregirTextoGuiado(oracion('저는 밥을 먹어요'), texto('저는 밥을 먹어요')).correcto === true,
  'construir-oracion acepta la oracion esperada tal cual',
)

comprobar(
  corregirTextoGuiado(error('저는 밥을 먹어요'), texto('저는 밥을 먹어요')).correcto === true,
  'detectar-error acepta la correccion esperada',
)
const errorIncorrecto = corregirTextoGuiado(error('저는 밥을 먹어요'), texto('저는 밥을 먹어요요'))

comprobar(errorIncorrecto.correcto === false, 'detectar-error rechaza la oracion con error')
comprobar(
  errorIncorrecto.explicacion?.includes('저는 밥을 먹어요') === true,
  'detectar-error incorrecto muestra la correccion esperada',
)

comprobar(
  corregirTextoGuiado(escribir('이거 주세요'), texto('')).correcto === false,
  'una respuesta vacia no coincide',
)
comprobar(
  corregirTextoGuiado(escribir('이거 주세요'), { tipo: 'opcion', indice: 0 }).correcto === false,
  'un valor que no es texto no coincide',
)

if (fallos > 0) {
  console.log(`${fallos} comprobaciones fallaron`)
  process.exit(1)
}

console.log('Texto guiado: todas las comprobaciones pasaron')
