// Detalle de errores al cerrar la lección. Cada error expone ejercicioId,
// tipo, enunciado, respuestaElegida, respuestaCorrecta y explicacion (o null),
// y solo se construye para resultados presentes con correcto === false.

import { construirDetalleErrores } from '../../../lib/detalle-errores.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

function ejercicio(id, tipo, payload) {
  return { id, tipo, orden: 1, payload }
}

describir('Opción múltiple')

const opcion = ejercicio('op-1', 'leer-elegir', {
  coreano: '사과',
  opciones: ['agua', 'manzana'],
  indiceCorrecto: 1,
  explicacion: '사과 es manzana.',
})
const detalleOpcion = construirDetalleErrores(
  [opcion],
  [{ correcto: false, puntaje: 0 }],
  [{ tipo: 'opcion', indice: 0 }],
)

comprobarIgual(
  detalleOpcion,
  [
    {
      ejercicioId: 'op-1',
      tipo: 'leer-elegir',
      enunciado: 'Elige la traducción correcta de: 사과',
      respuestaElegida: 'agua',
      respuestaCorrecta: 'manzana',
      explicacion: '사과 es manzana.',
    },
  ],
  'lee y elige mapea el índice elegido y la opción correcta a texto',
)

const escuchar = ejercicio('op-2', 'escuchar-elegir', {
  coreano: '물',
  opciones: ['agua', 'pan'],
  indiceCorrecto: 0,
  explicacion: 'Explicación del payload.',
})
const detalleEscuchar = construirDetalleErrores(
  [escuchar],
  [{ correcto: false, puntaje: 0, explicacion: 'Explicación del resultado.' }],
  [{ tipo: 'opcion', indice: 1 }],
)

comprobarIgual(
  detalleEscuchar[0]?.respuestaElegida,
  'pan',
  'escuchar y elegir muestra la opción elegida',
)
comprobarIgual(
  detalleEscuchar[0]?.respuestaCorrecta,
  'agua',
  'escuchar y elegir muestra la opción correcta',
)
comprobarIgual(
  detalleEscuchar[0]?.explicacion,
  'Explicación del resultado.',
  'la explicación del resultado tiene prioridad sobre la del payload',
)

describir('Ordenar palabras y emparejar')

const ordenar = ejercicio('ord-1', 'ordenar-palabras', {
  traduccion: 'Yo como arroz',
  palabras: ['저는', '밥을', '먹어요'],
  oracionCorrecta: '저는 밥을 먹어요',
  explicacion: 'El orden correcto lleva el verbo al final.',
})
const detalleOrdenar = construirDetalleErrores(
  [ordenar],
  [{ correcto: false, puntaje: 0 }],
  [{ tipo: 'orden', palabras: ['먹어요', '밥을', '저는'] }],
)

comprobarIgual(
  detalleOrdenar[0]?.respuestaElegida,
  '먹어요 밥을 저는',
  'ordenar palabras une las palabras elegidas en su orden',
)
comprobarIgual(
  detalleOrdenar[0]?.respuestaCorrecta,
  '저는 밥을 먹어요',
  'ordenar palabras muestra la oración correcta',
)
comprobar(
  detalleOrdenar[0]?.enunciado.includes('Yo como arroz'),
  'ordenar palabras incluye la traducción en el enunciado',
)

const pares = ejercicio('par-1', 'emparejar', {
  pares: [
    { id: 'a', coreano: '사과', espanol: 'manzana' },
    { id: 'b', coreano: '물', espanol: 'agua' },
  ],
  explicacion: 'Une cada palabra con su traducción.',
})
const detallePares = construirDetalleErrores(
  [pares],
  [{ correcto: false, puntaje: 0 }],
  [{ tipo: 'pares', coincidencias: ['a'], intentosFallidos: 1 }],
)

comprobarIgual(
  detallePares[0]?.respuestaElegida,
  '사과 = manzana',
  'emparejar mapea los ids coincidentes a coreano y español',
)
comprobarIgual(
  detallePares[0]?.respuestaCorrecta,
  '사과 = manzana, 물 = agua',
  'emparejar muestra todos los pares correctos',
)

const detalleParesVacio = construirDetalleErrores(
  [pares],
  [{ correcto: false, puntaje: 0 }],
  [{ tipo: 'pares', coincidencias: [], intentosFallidos: 3 }],
)

comprobarIgual(
  detalleParesVacio[0]?.respuestaElegida,
  'Sin pares',
  'emparejar sin coincidencias indica Sin pares',
)

describir('Highlighter y verdadero o falso')

const highlighter = ejercicio('hl-1', 'highlighter', {
  texto: '저는 사과를 먹어요.',
  traduccion: 'Yo como manzana.',
  fragmentos: ['사과', '먹어요'],
  explicacion: 'Resalta el sustantivo y el verbo.',
})
const detalleHighlighter = construirDetalleErrores(
  [highlighter],
  [{ correcto: false, puntaje: 0 }],
  [{ tipo: 'highlighter', seleccion: ['사과'] }],
)

comprobarIgual(
  detalleHighlighter[0]?.respuestaElegida,
  '사과',
  'highlighter une los fragmentos seleccionados',
)
comprobarIgual(
  detalleHighlighter[0]?.respuestaCorrecta,
  '사과, 먹어요',
  'highlighter muestra todos los fragmentos correctos',
)
comprobar(
  detalleHighlighter[0]?.enunciado.includes('저는 사과를 먹어요.'),
  'highlighter incluye el texto en el enunciado',
)

const verdaderoFalso = ejercicio('vf-1', 'true-false', {
  afirmaciones: [
    {
      id: 'a1',
      enunciado: '사과는 과일이다',
      verdadero: true,
      explicacion: 'La manzana es fruta.',
    },
    { id: 'a2', enunciado: '물은 빵이다', verdadero: false, explicacion: 'El agua no es pan.' },
  ],
})
const detalleVerdaderoFalso = construirDetalleErrores(
  [verdaderoFalso],
  [{ correcto: false, puntaje: 50 }],
  [
    {
      tipo: 'verdadero-falso',
      respuestas: [
        { id: 'a1', valor: false },
        { id: 'a2', valor: false },
      ],
    },
  ],
)

comprobar(
  detalleVerdaderoFalso[0]?.enunciado.includes('Afirmaciones falladas'),
  'verdadero o falso identifica las afirmaciones falladas',
)
comprobar(
  detalleVerdaderoFalso[0]?.enunciado.includes('사과는 과일이다') &&
    !detalleVerdaderoFalso[0]?.enunciado.includes('물은 빵이다'),
  'verdadero o falso incluye solo la afirmación fallada',
)
comprobarIgual(
  detalleVerdaderoFalso[0]?.respuestaElegida,
  '1) Falso',
  'verdadero o falso muestra la respuesta elegida de la afirmación fallada',
)
comprobarIgual(
  detalleVerdaderoFalso[0]?.respuestaCorrecta,
  '1) Verdadero',
  'verdadero o falso muestra la respuesta correcta de la afirmación fallada',
)
comprobarIgual(
  detalleVerdaderoFalso[0]?.explicacion,
  'La manzana es fruta.',
  'verdadero o falso usa la explicación de la afirmación fallada si no hay explicación general',
)

describir('Test mixto, lectura y gramática')

const testMixto = ejercicio('tm-1', 'test-mixto', {
  instrucciones: 'Responde con atención',
  preguntas: [
    {
      id: 'q1',
      enunciado: '¿Qué significa 사과?',
      tipo: 'elegir',
      opciones: ['agua', 'manzana'],
      respuesta: 'manzana',
      explicacion: '사과 significa manzana.',
    },
    {
      id: 'q2',
      enunciado: 'Escribe hola en coreano',
      tipo: 'escribir',
      respuesta: '안녕하세요',
    },
  ],
})
const detalleTestMixto = construirDetalleErrores(
  [testMixto],
  [{ correcto: false, puntaje: 50 }],
  [
    {
      tipo: 'test',
      respuestas: [
        { preguntaId: 'q1', respuesta: 'agua' },
        { preguntaId: 'q2', respuesta: '안녕하세요' },
      ],
    },
  ],
)

comprobar(
  detalleTestMixto[0]?.enunciado.includes('Preguntas falladas') &&
    detalleTestMixto[0]?.enunciado.includes('¿Qué significa 사과?') &&
    !detalleTestMixto[0]?.enunciado.includes('Escribe hola en coreano'),
  'test mixto incluye solo la pregunta fallada',
)
comprobarIgual(
  detalleTestMixto[0]?.respuestaElegida,
  '1) agua',
  'test mixto muestra la respuesta elegida',
)
comprobarIgual(
  detalleTestMixto[0]?.respuestaCorrecta,
  '1) manzana',
  'test mixto muestra la respuesta correcta',
)
comprobarIgual(
  detalleTestMixto[0]?.explicacion,
  '사과 significa manzana.',
  'test mixto usa la explicación de la pregunta fallada',
)

const lectura = ejercicio('lec-1', 'lectura', {
  titulo: 'Mi día',
  texto: '저는 아침에 빵을 먹어요.',
  preguntas: [
    {
      id: 'p1',
      enunciado: '¿Qué come?',
      opciones: ['pan', 'agua'],
      indiceCorrecto: 0,
      explicacion: 'Come pan en la mañana.',
    },
    {
      id: 'p2',
      enunciado: '¿Cuándo come?',
      opciones: ['noche', 'mañana'],
      indiceCorrecto: 1,
    },
  ],
})
const detalleLectura = construirDetalleErrores(
  [lectura],
  [{ correcto: false, puntaje: 50 }],
  [
    {
      tipo: 'test',
      respuestas: [
        { preguntaId: 'p1', respuesta: 'agua' },
        { preguntaId: 'p2', respuesta: 'mañana' },
      ],
    },
  ],
)

comprobar(
  detalleLectura[0]?.enunciado.includes('Lectura "Mi día"') &&
    detalleLectura[0]?.enunciado.includes('¿Qué come?'),
  'lectura incluye el título y la pregunta fallada',
)
comprobarIgual(detalleLectura[0]?.respuestaElegida, '1) agua', 'lectura muestra la opción elegida')
comprobarIgual(detalleLectura[0]?.respuestaCorrecta, '1) pan', 'lectura muestra la opción correcta')

const gramatica = ejercicio('gra-1', 'gramatica', {
  reglaNombre: 'Partícula de tema',
  reglaFormula: '은/는',
  ensenanza: { explicacion: 'Marca el tema.', ejemplos: [] },
  preguntas: [
    {
      id: 'g1',
      enunciado: 'Elige la forma correcta',
      opciones: ['저는', '저를'],
      indiceCorrecto: 0,
      explicacion: '저는 marca el tema.',
    },
  ],
})
const detalleGramatica = construirDetalleErrores(
  [gramatica],
  [{ correcto: false, puntaje: 0 }],
  [{ tipo: 'test', respuestas: [{ preguntaId: 'g1', respuesta: '저를' }] }],
)

comprobar(
  detalleGramatica[0]?.enunciado.includes('Gramática (Partícula de tema)') &&
    detalleGramatica[0]?.enunciado.includes('Elige la forma correcta'),
  'gramática incluye la regla y la pregunta fallada',
)
comprobarIgual(
  detalleGramatica[0]?.respuestaCorrecta,
  '1) 저는',
  'gramática muestra la opción correcta',
)
comprobarIgual(
  detalleGramatica[0]?.explicacion,
  '저는 marca el tema.',
  'gramática usa la explicación de la pregunta fallada',
)

describir('Escribir coreano, voz y texto guiado')

const escribir = ejercicio('esc-1', 'escribir-coreano', {
  espanol: 'Yo como arroz',
  coreano: '저는 밥을 먹어요',
  explicacion: 'Recuerda la partícula de objeto.',
})
const detalleEscribir = construirDetalleErrores(
  [escribir],
  [{ correcto: false, puntaje: 0 }],
  [{ tipo: 'texto', texto: '저는 물을 마셔요' }],
)

comprobarIgual(
  detalleEscribir[0]?.respuestaElegida,
  '저는 물을 마셔요',
  'escribir coreano muestra el texto escrito',
)
comprobarIgual(
  detalleEscribir[0]?.respuestaCorrecta,
  '저는 밥을 먹어요',
  'escribir coreano muestra la frase correcta',
)
comprobarIgual(
  detalleEscribir[0]?.explicacion,
  'Recuerda la partícula de objeto.',
  'escribir coreano usa la explicación del payload',
)

const pronunciar = ejercicio('pro-1', 'pronunciar', {
  coreano: '안녕하세요',
  romanizacion: 'annyeonghaseyo',
  traduccion: 'Hola',
})
const detallePronunciar = construirDetalleErrores(
  [pronunciar],
  [{ correcto: false, puntaje: 40 }],
  [{ tipo: 'voz', transcripcion: '안녕하심' }],
)

comprobarIgual(
  detallePronunciar[0]?.respuestaElegida,
  '안녕하심',
  'pronunciar muestra la transcripción escuchada',
)
comprobarIgual(
  detallePronunciar[0]?.respuestaCorrecta,
  '안녕하세요',
  'pronunciar muestra la frase correcta',
)

const dictado = ejercicio('dic-1', 'dictado', {
  coreano: '감사합니다',
  romanizacion: 'gamsahamnida',
  traduccion: 'Gracias',
})
const detalleDictado = construirDetalleErrores(
  [dictado],
  [{ correcto: false, puntaje: 30 }],
  [{ tipo: 'voz', transcripcion: '감사' }],
)

comprobar(
  detalleDictado[0]?.enunciado.includes('Gracias'),
  'dictado incluye la traducción en el enunciado',
)
comprobarIgual(
  detalleDictado[0]?.respuestaCorrecta,
  '감사합니다',
  'dictado muestra la frase correcta',
)

const hueco = ejercicio('hue-1', 'completar-hueco', {
  oracionConHueco: '저는 밥을 ___',
  traduccion: 'Yo como arroz',
  respuesta: '먹어요',
  explicacion: 'Usa el presente informal.',
})
const detalleHueco = construirDetalleErrores(
  [hueco],
  [{ correcto: false, puntaje: 0 }],
  [{ tipo: 'texto', texto: '마셔요' }],
)

comprobarIgual(
  detalleHueco[0]?.respuestaElegida,
  '마셔요',
  'completar hueco muestra el texto escrito',
)
comprobarIgual(
  detalleHueco[0]?.respuestaCorrecta,
  '먹어요',
  'completar hueco muestra la respuesta esperada',
)

const construir = ejercicio('con-1', 'construir-oracion', {
  reglaNombre: 'Presente informal',
  reglaFormula: '-아요/-어요',
  contexto: 'Decir que comes arroz',
  palabras: ['저는', '밥을', '먹어요'],
  oracionCorrecta: '저는 밥을 먹어요',
})
const detalleConstruir = construirDetalleErrores(
  [construir],
  [{ correcto: false, puntaje: 0 }],
  [{ tipo: 'texto', texto: '저는 밥을 마셔요' }],
)

comprobarIgual(
  detalleConstruir[0]?.respuestaCorrecta,
  '저는 밥을 먹어요',
  'construir oración muestra la oración correcta',
)
comprobar(
  detalleConstruir[0]?.enunciado.includes('Presente informal'),
  'construir oración incluye la regla en el enunciado',
)

const detectar = ejercicio('det-1', 'detectar-error', {
  oracionConError: '저는 밥을 마셔요',
  traduccion: 'Yo como arroz',
  reglaNombre: 'Verbo comer',
  reglaFormula: '먹다',
  correccion: '저는 밥을 먹어요',
})
const detalleDetectar = construirDetalleErrores(
  [detectar],
  [{ correcto: false, puntaje: 0 }],
  [{ tipo: 'texto', texto: '저는 밥을 먹어요' }],
)

comprobarIgual(
  detalleDetectar[0]?.respuestaCorrecta,
  '저는 밥을 먹어요',
  'detectar error muestra la corrección',
)
comprobar(
  detalleDetectar[0]?.enunciado.includes('저는 밥을 마셔요'),
  'detectar error incluye la oración con error',
)

describir('Conversación y llamada')

const conversacion = ejercicio('conv-1', 'conversacion', {
  tema: 'En el café',
  situacion: 'Pedir un café',
  apertura: { coreano: '어서 오세요', traduccion: 'Bienvenido' },
})
const detalleConversacion = construirDetalleErrores(
  [conversacion],
  [{ correcto: false, puntaje: 60, explicacion: 'Faltó pedir la bebida.' }],
  [undefined],
)

comprobarIgual(
  detalleConversacion[0]?.enunciado,
  'Conversación: En el café (Pedir un café)',
  'conversación describe el tema y la situación',
)
comprobarIgual(
  detalleConversacion[0]?.explicacion,
  'Faltó pedir la bebida.',
  'conversación conserva la explicación del resultado',
)

const llamada = ejercicio('lla-1', 'llamada', {
  tema: 'Reservar una mesa',
  apertura: { coreano: '여보세요', traduccion: 'Hola' },
})
const detalleLlamada = construirDetalleErrores(
  [llamada],
  [{ correcto: false, puntaje: 55 }],
  [undefined],
)

comprobarIgual(
  detalleLlamada[0]?.enunciado,
  'Llamada: Reservar una mesa',
  'llamada describe el tema',
)
comprobarIgual(detalleLlamada[0]?.explicacion, null, 'sin explicación el detalle queda en null')

describir('Filtrado de correctos y omitidos')

const correcto = ejercicio('ok-1', 'leer-elegir', {
  coreano: '물',
  opciones: ['agua', 'pan'],
  indiceCorrecto: 0,
})
const omitido = ejercicio('om-1', 'ordenar-palabras', {
  traduccion: 'Hola',
  palabras: ['안녕'],
  oracionCorrecta: '안녕',
})
const fallado = ejercicio('fall-1', 'escribir-coreano', {
  espanol: 'Gracias',
  coreano: '감사합니다',
})
const filtrados = construirDetalleErrores(
  [correcto, omitido, fallado],
  [{ correcto: true, puntaje: 100 }, undefined, { correcto: false, puntaje: 0 }],
  [{ tipo: 'opcion', indice: 0 }, { tipo: 'orden', palabras: ['안녕'] }, undefined],
)

comprobarIgual(
  filtrados.length,
  1,
  'solo los resultados presentes con correcto === false generan detalle',
)
comprobarIgual(filtrados[0]?.ejercicioId, 'fall-1', 'el error conserva el id del ejercicio fallado')
comprobarIgual(
  filtrados[0]?.respuestaElegida,
  'Sin respuesta',
  'un ejercicio fallado sin valor muestra Sin respuesta',
)
comprobar(
  construirDetalleErrores([correcto], [{ correcto: true, puntaje: 100 }], []).length === 0,
  'sin errores devuelve un arreglo vacío',
)
