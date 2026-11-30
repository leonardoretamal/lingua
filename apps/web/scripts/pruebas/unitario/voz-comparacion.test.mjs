// Desglose por sonido de la pronunciación, que ningún script cubría.

import {
  analizarPronunciacion,
  compararPronunciacion,
  fonetizar,
} from '../../../lib/voz/comparacion.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

describir('Forma fonética')

comprobarIgual(fonetizar('  Hola! '), 'hola', 'quita espacios, signos y mayúsculas')
comprobarIgual(fonetizar('학교'), fonetizar('학꾜'), 'agrupa la consonante tensa con la simple')

describir('Veredicto de la pronunciación')

comprobarIgual(
  compararPronunciacion('물', '물물물').puntaje,
  41,
  'la contención suma el ajuste de 8 puntos sobre la similitud',
)
comprobarIgual(
  compararPronunciacion('물', '물').puntaje,
  100,
  'la transcripción idéntica puntúa 100',
)

describir('Desglose por sonido')

const exacto = analizarPronunciacion('밥', '밥')

comprobar(exacto.correcto, 'la sílaba idéntica aprueba')
comprobar(
  exacto.sonidos.every((sonido) => sonido.estado === 'correcto' && sonido.detalle === ''),
  'cada sonido idéntico queda como correcto sin detalle',
)

const tensa = analizarPronunciacion('밥', '팝')

comprobarIgual(tensa.puntaje, 100, 'ㅂ y ㅍ comparten clase y puntúan 100')
comprobarIgual(
  tensa.sonidos[0]?.estado,
  'correcto',
  'la consonante confundible no se marca como error',
)

const vocal = analizarPronunciacion('물', '밀')

comprobarIgual(
  vocal.sonidos[0]?.estado,
  'confundido',
  'una vocal distinta marca el sonido como confundido',
)
comprobarIgual(
  vocal.sonidos[0]?.detalle,
  'Se confundió la vocal ㅜ con ㅣ',
  'el detalle nombra los jamo de la vocal',
)

const inicial = analizarPronunciacion('나', '다')

comprobarIgual(
  inicial.sonidos[0]?.detalle,
  'Se confundió la consonante ㄴ con ㄷ',
  'el detalle nombra la consonante inicial',
)

const coda = analizarPronunciacion('밥', '받')

comprobarIgual(
  coda.sonidos[0]?.detalle,
  'Se confundió la coda ㅂ con ㄷ',
  'el detalle nombra la coda cuando la sílaba trae las dos',
)

const codaAgregada = analizarPronunciacion('가', '강')

comprobarIgual(
  codaAgregada.sonidos[0]?.detalle,
  'Se agregó la coda ㅇ',
  'una coda que el objetivo no tenía se explica como agregada',
)
comprobarIgual(
  codaAgregada.sonidos[0]?.estado,
  'confundido',
  'la sílaba con coda agregada queda como confundida',
)

const inicialAgregada = analizarPronunciacion('아', '자')

comprobarIgual(
  inicialAgregada.sonidos[0]?.detalle,
  'Se agregó la consonante ㅈ al inicio',
  'una consonante inicial agregada se explica con su lugar',
)

const omitida = analizarPronunciacion('물물', '물')

comprobarIgual(
  omitida.sonidos[0]?.estado,
  'omitido',
  'la sílaba que no se escuchó queda como omitida',
)
comprobarIgual(
  omitida.sonidos[0]?.detalle,
  'No se escuchó este sonido',
  'la sílaba omitida trae su propio detalle',
)

const agregada = analizarPronunciacion('물', '물물')

comprobarIgual(agregada.sonidos[0]?.estado, 'agregado', 'la sílaba de más queda como agregada')
comprobarIgual(
  agregada.sonidos[0]?.detalle,
  'Se escuchó un sonido de más',
  'la sílaba agregada trae su propio detalle',
)

comprobarIgual(
  analizarPronunciacion('Hola', 'hola!').puntaje,
  100,
  'el desglose usa la misma normalización tolerante que el veredicto',
)

const sinObtenido = analizarPronunciacion('물', '')

comprobarIgual(sinObtenido.sonidos, [], 'sin transcripción no hay sonidos que explicar')
comprobarIgual(sinObtenido.puntaje, 0, 'sin transcripción el puntaje es 0')

comprobarIgual(
  analizarPronunciacion('', '물').sonidos,
  [],
  'sin frase objetivo no hay sonidos que explicar',
)
