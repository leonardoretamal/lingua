// Pistas derivadas del contenido: cada rama del interruptor de tipos.

import { pistaDeEjercicio } from '../../../lib/pistas.ts'
import { comprobarIgual, describir } from '../apoyo.mjs'

function ejercicio(tipo, payload) {
  return { tipo, payload }
}

describir('Pistas por tipo de ejercicio')

comprobarIgual(
  pistaDeEjercicio(ejercicio('presentacion', { coreano: '안녕' })),
  null,
  'la presentación no tiene pista',
)

comprobarIgual(
  pistaDeEjercicio(ejercicio('leer-elegir', { opciones: ['manzana', 'agua'], indiceCorrecto: 0 }))
    ?.texto,
  'La opción correcta empieza por "m" y tiene 7 caracteres.',
  'la opción múltiple revela la primera letra y el largo',
)

comprobarIgual(
  pistaDeEjercicio(ejercicio('escuchar-elegir', { opciones: ['a'], indiceCorrecto: 9 }))?.texto,
  'Descarta una opción y vuelve a intentarlo.',
  'un índice fuera de rango usa la pista genérica',
)

comprobarIgual(
  pistaDeEjercicio(ejercicio('ordenar-palabras', { traduccion: 'Yo como', oracionCorrecta: '' }))
    ?.texto,
  'La oración significa "Yo como" y empieza por "".',
  'una oración vacía deja la primera palabra vacía sin romper',
)

comprobarIgual(
  pistaDeEjercicio(ejercicio('emparejar', { pares: [] })),
  null,
  'un emparejar sin pares no tiene pista',
)
comprobarIgual(
  pistaDeEjercicio(ejercicio('emparejar', { pares: [{ coreano: '사과', espanol: 'manzana' }] }))
    ?.texto,
  'Un par seguro es "사과" = "manzana".',
  'el emparejar revela el primer par',
)

comprobarIgual(
  pistaDeEjercicio(ejercicio('escribir-coreano', { coreano: '안녕하세요', pista: 'Saludo formal' }))
    ?.texto,
  'Saludo formal',
  'la pista escrita del ejercicio tiene prioridad',
)
comprobarIgual(
  pistaDeEjercicio(ejercicio('escribir-coreano', { coreano: '밥을 먹어요' }))?.texto,
  'En coreano empieza por "밥" y tiene 2 palabra(s).',
  'sin pista escrita se deriva la primera letra y el número de palabras',
)

comprobarIgual(
  pistaDeEjercicio(ejercicio('completar-hueco', { respuesta: '먹어요' }))?.texto,
  'La palabra del hueco empieza por "먹" y tiene 3 letras.',
  'el hueco revela la primera letra y el largo de la palabra',
)

comprobarIgual(
  pistaDeEjercicio(ejercicio('pronunciar', { traduccion: 'agua', romanizacion: 'mul' }))?.texto,
  'Pronuncia "agua". Guíate por la romanización "mul".',
  'pronunciar combina la traducción y la romanización',
)
comprobarIgual(
  pistaDeEjercicio(ejercicio('dictado', { traduccion: 'Hola' }))?.texto,
  'La frase que vas a escuchar significa "Hola".',
  'el dictado revela el significado',
)

comprobarIgual(
  pistaDeEjercicio(
    ejercicio('conversacion', { tema: 'el café', situacion: 'Estás en una cafetería.' }),
  )?.texto,
  'Estás en una cafetería. Tema: el café.',
  'la conversación con situación une situación y tema',
)
comprobarIgual(
  pistaDeEjercicio(ejercicio('llamada', { tema: 'el café' }))?.texto,
  'Tema: el café.',
  'la llamada sin situación muestra solo el tema',
)

comprobarIgual(
  pistaDeEjercicio(
    ejercicio('construir-oracion', { reglaNombre: 'Tema', reglaFormula: '은/는 + verbo' }),
  ),
  { tipo: 'regla', texto: 'Tema: 은/는 + verbo' },
  'construir una oración devuelve una pista de regla',
)
comprobarIgual(
  pistaDeEjercicio(
    ejercicio('detectar-error', { reglaNombre: 'Terminación', reglaFormula: 'una por verbo' }),
  )?.tipo,
  'regla',
  'detectar el error devuelve una pista de regla',
)

const textoLectura = 'a'.repeat(70)

comprobarIgual(
  pistaDeEjercicio(ejercicio('lectura', { texto: textoLectura }))?.texto,
  `Vuelve al texto y busca la respuesta ahí. Empieza así: "${'a'.repeat(60)}...".`,
  'la lectura recorta el texto a 60 caracteres',
)

comprobarIgual(
  pistaDeEjercicio(ejercicio('gramatica', { reglaNombre: 'Partículas', reglaFormula: '은/는' }))
    ?.texto,
  'Partículas: 은/는',
  'la gramática muestra nombre y fórmula de la regla',
)

comprobarIgual(
  pistaDeEjercicio(ejercicio('highlighter', { fragmentos: [] }))?.texto,
  'Hay 0 expresiones por resaltar. Una de ellas es "".',
  'un highlighter sin fragmentos no rompe la pista',
)

comprobarIgual(
  pistaDeEjercicio(ejercicio('true-false', { afirmaciones: [{}, {}] }))?.texto,
  'Son 2 afirmaciones. Revisa la presentación y el vocabulario de la lección antes de responder.',
  'verdadero o falso cuenta sus afirmaciones',
)

comprobarIgual(
  pistaDeEjercicio(ejercicio('test-mixto', { preguntas: [{}] }))?.texto,
  'Tienes 1 preguntas. Revisa la presentación y el vocabulario de la lección antes de responder.',
  'el test mixto cuenta sus preguntas',
)
