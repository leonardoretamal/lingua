// Contrato del marcador de salto en el progreso y validacion del conjunto con
// ejercicios omitidos.

import {
  esquemaResultadoProgreso,
  esquemaSolicitudProgreso,
} from '../../../lib/progreso-esquemas.ts'
import {
  esEjercicioOmitible,
  permiteOmitidosEnLeccion,
  validarConjuntoConOmitidos,
} from '../../../lib/progreso-integridad.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

const UUID_UNO = '11111111-1111-4111-8111-111111111111'
const UUID_DOS = '22222222-2222-4222-8222-222222222222'

describir('Esquema del marcador de salto')

comprobar(
  esquemaResultadoProgreso.safeParse({ ejercicioId: UUID_UNO, omitido: true }).success,
  'un resultado omitido con ejercicioId pasa el contrato',
)
comprobar(
  !esquemaResultadoProgreso.safeParse({ ejercicioId: UUID_UNO, omitido: false }).success,
  'omitido en false se rechaza',
)
comprobar(
  !esquemaResultadoProgreso.safeParse({ ejercicioId: UUID_UNO, omitido: 'si' }).success,
  'un valor distinto de true en omitido se rechaza',
)
comprobar(
  !esquemaResultadoProgreso.safeParse({ omitido: true }).success,
  'un marcador omitido sin ejercicioId se rechaza',
)
comprobar(
  esquemaResultadoProgreso.safeParse({
    ejercicioId: UUID_UNO,
    valor: { tipo: 'voz', transcripcion: '안녕하세요' },
  }).success,
  'un resultado de voz con valor sigue pasando el contrato',
)
comprobar(
  esquemaResultadoProgreso.safeParse({ ejercicioId: UUID_UNO, puntaje: 80, correcto: true })
    .success,
  'un resultado de IA con puntaje sigue pasando el contrato',
)
comprobar(
  !esquemaSolicitudProgreso.safeParse({
    modo: 'repaso',
    resultados: [{ ejercicioId: UUID_UNO, omitido: true }],
  }).success,
  'el repaso no admite marcadores de salto',
)
comprobar(
  esquemaSolicitudProgreso.safeParse({
    modo: 'leccion',
    leccionSlug: 'saludos-1',
    resultados: [
      { ejercicioId: UUID_UNO, omitido: true },
      { ejercicioId: UUID_DOS, valor: { tipo: 'opcion', indice: 0 } },
    ],
  }).success,
  'una leccion con un salto y un resultado respondido pasa el contrato',
)

describir('Tipo de ejercicio omitible')

comprobarIgual(esEjercicioOmitible('pronunciar'), true, 'pronunciar se puede omitir')
comprobarIgual(esEjercicioOmitible('dictado'), false, 'dictado no se puede omitir')
comprobarIgual(esEjercicioOmitible('conversacion'), false, 'conversacion no se puede omitir')
comprobarIgual(esEjercicioOmitible('llamada'), false, 'llamada no se puede omitir')
comprobarIgual(esEjercicioOmitible(''), false, 'un tipo vacio no se puede omitir')

describir('Lecciones que permiten omitidos')

comprobarIgual(permiteOmitidosEnLeccion('estandar'), true, 'una leccion estandar permite saltar')
comprobarIgual(
  permiteOmitidosEnLeccion('gramatica'),
  true,
  'una leccion de gramatica permite saltar',
)
comprobarIgual(
  permiteOmitidosEnLeccion('prueba-nivel'),
  false,
  'la prueba de nivel exige todos los ejercicios',
)
comprobarIgual(
  permiteOmitidosEnLeccion('prueba-unidad'),
  false,
  'la prueba de unidad exige todos los ejercicios',
)

describir('Conjunto con ejercicios omitidos')

const ejerciciosMixtos = [
  { id: 'leer', tipo: 'leer-elegir' },
  { id: 'decir', tipo: 'pronunciar' },
  { id: 'dictado', tipo: 'dictado' },
]

comprobar(
  validarConjuntoConOmitidos(ejerciciosMixtos, ['leer', 'dictado'], ['decir']),
  'un pronunciar saltado con el resto respondido se acepta',
)
comprobar(
  validarConjuntoConOmitidos(ejerciciosMixtos, ['leer', 'decir', 'dictado'], []),
  'sin omitidos el conjunto completo sigue pasando',
)
comprobar(
  validarConjuntoConOmitidos(ejerciciosMixtos, ['dictado', 'leer'], ['decir']),
  'el orden de los identificadores no importa',
)
comprobar(
  !validarConjuntoConOmitidos(
    [
      { id: 'leer', tipo: 'leer-elegir' },
      { id: 'dictado', tipo: 'dictado' },
    ],
    ['leer'],
    ['dictado'],
  ),
  'saltar un dictado se rechaza',
)
comprobar(
  !validarConjuntoConOmitidos(
    [
      { id: 'leer', tipo: 'leer-elegir' },
      { id: 'charla', tipo: 'conversacion' },
    ],
    ['leer'],
    ['charla'],
  ),
  'saltar una conversacion se rechaza',
)
comprobar(
  !validarConjuntoConOmitidos(ejerciciosMixtos, ['leer', 'leer'], ['decir', 'dictado']),
  'un identificador respondido repetido se rechaza',
)
comprobar(
  !validarConjuntoConOmitidos(
    [
      { id: 'leer', tipo: 'leer-elegir' },
      { id: 'decir', tipo: 'pronunciar' },
    ],
    ['leer'],
    ['decir', 'decir'],
  ),
  'un identificador omitido repetido se rechaza',
)
comprobar(
  !validarConjuntoConOmitidos(ejerciciosMixtos, ['leer', 'fantasma'], ['decir']),
  'un respondido que no existe en la leccion se rechaza',
)
comprobar(
  !validarConjuntoConOmitidos(ejerciciosMixtos, ['leer'], ['decir', 'fantasma', 'dictado']),
  'un omitido que no existe en la leccion se rechaza',
)
comprobar(
  !validarConjuntoConOmitidos(ejerciciosMixtos, ['leer'], ['decir']),
  'un ejercicio faltante se rechaza',
)
comprobar(
  !validarConjuntoConOmitidos(ejerciciosMixtos, ['leer', 'decir', 'dictado', 'extra'], []),
  'un identificador sobrante se rechaza',
)
comprobar(
  !validarConjuntoConOmitidos(ejerciciosMixtos, ['leer', 'decir'], ['decir', 'dictado']),
  'un identificador respondido y omitido a la vez se rechaza',
)
comprobar(
  !validarConjuntoConOmitidos(
    [
      { id: 'decir-uno', tipo: 'pronunciar' },
      { id: 'decir-dos', tipo: 'pronunciar' },
    ],
    [],
    ['decir-uno', 'decir-dos'],
  ),
  'omitir todos los ejercicios sin responder ninguno se rechaza',
)
comprobar(!validarConjuntoConOmitidos([], [], []), 'una lista de ejercicios vacia se rechaza')
comprobar(
  !validarConjuntoConOmitidos(
    [
      { id: 'leer', tipo: 'leer-elegir' },
      { id: 'leer', tipo: 'leer-elegir' },
    ],
    ['leer'],
    [],
  ),
  'un identificador repetido en la lista de ejercicios se rechaza',
)
