// Duración esperada y puntaje de ritmo de la pronunciación.

import {
  compararPronunciacion,
  estimarDuracionEsperadaMs,
  puntuarRitmo,
} from '../../../lib/voz/comparacion.ts'
import { comprobarIgual, describir } from '../apoyo.mjs'

describir('Duración esperada')

comprobarIgual(estimarDuracionEsperadaMs('안녕'), 440, 'dos sílabas sin pausas tardan 440 ms')
comprobarIgual(
  estimarDuracionEsperadaMs('안녕하세요, 반갑습니다!'),
  2440,
  'diez sílabas y dos pausas tardan 2440 ms',
)
comprobarIgual(estimarDuracionEsperadaMs('물 물'), 560, 'dos sílabas y un espacio tardan 560 ms')
comprobarIgual(
  estimarDuracionEsperadaMs('물,!물'),
  560,
  'los signos seguidos cuentan como una sola pausa',
)
comprobarIgual(
  estimarDuracionEsperadaMs('Hola'),
  0,
  'un texto sin sílabas Hangul no tiene duración esperada',
)

describir('Puntaje de ritmo')

comprobarIgual(puntuarRitmo('물', 220), 100, 'la duración exacta puntúa 100')
comprobarIgual(puntuarRitmo('물', 264), 100, 'hasta un 20 por ciento de desvío no resta')
comprobarIgual(puntuarRitmo('물물물물', 440), 55, 'hablar al doble de velocidad baja a 55')
comprobarIgual(puntuarRitmo('물', 330), 55, 'hablar una vez y media más lento baja a 55')
comprobarIgual(puntuarRitmo('물물물물', 3520), 0, 'cuadruplicar la duración agota el puntaje')
comprobarIgual(puntuarRitmo('물', 100), null, 'una grabación muy corta no se mide')

describir('Sin duración se conserva el veredicto fonético')

const sinDuracion = compararPronunciacion('물', '물')

comprobarIgual(sinDuracion.puntaje, 100, 'sin duración el puntaje es el fonético')
comprobarIgual(sinDuracion.puntajeFonetico, 100, 'el componente fonético queda separado')
comprobarIgual(sinDuracion.puntajeRitmo, null, 'sin duración no hay componente de ritmo')
comprobarIgual(
  compararPronunciacion('물', '물물물').puntaje,
  41,
  'la firma anterior sigue dando el mismo puntaje',
)

describir('Combinación de sonido y ritmo')

const apurada = compararPronunciacion('물물물물', '물물물물', 440)

comprobarIgual(apurada.puntajeFonetico, 100, 'el sonido perfecto sigue en 100')
comprobarIgual(apurada.puntajeRitmo, 55, 'el ritmo apurado queda en 55')
comprobarIgual(apurada.puntaje, 89, 'el final pondera 75 por ciento fonético y 25 de ritmo')

const redondeo = compararPronunciacion('물', '물물물', 330)

comprobarIgual(redondeo.puntajeFonetico, 41, 'el fonético conserva su valor redondeado')
comprobarIgual(redondeo.puntaje, 45, 'el puntaje final redondea el 44,5 a 45')

const duracionInvalida = compararPronunciacion('물', '물', 0)

comprobarIgual(duracionInvalida.puntajeRitmo, null, 'una duración inválida cae al fonético')
comprobarIgual(
  duracionInvalida.puntaje,
  100,
  'con duración inválida se conserva el puntaje anterior',
)

const sinHabla = compararPronunciacion('물', '', 220)

comprobarIgual(sinHabla.puntaje, 0, 'sin transcripción no hay puntaje aunque haya duración')
comprobarIgual(sinHabla.puntajeRitmo, null, 'sin transcripción tampoco se mide el ritmo')
comprobarIgual(puntuarRitmo('물', Number.NaN), null, 'una duración no numérica no produce ritmo')
