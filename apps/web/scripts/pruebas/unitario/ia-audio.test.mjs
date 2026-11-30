// Ramas no cubiertas por test:voz del detector de silencio y la transcripción.

import {
  calcularUmbralAdaptativo,
  debeCortarPorSinHabla,
  normalizarTranscripcion,
} from '../../../lib/ia/audio.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

describir('Umbral adaptativo de audio')

comprobarIgual(
  calcularUmbralAdaptativo(0.008, 0),
  0.02,
  'el piso que llega justo al mínimo no baja el umbral de 0.02',
)
comprobarIgual(
  calcularUmbralAdaptativo(0.0079, 0),
  0.02,
  'un piso apenas menor al mínimo se recorta al umbral de 0.02',
)
comprobarIgual(
  calcularUmbralAdaptativo(-5, 0.1),
  0.25,
  'un piso negativo se ignora y manda la base de calibración',
)
comprobarIgual(
  calcularUmbralAdaptativo(Number.POSITIVE_INFINITY, 0),
  0.02,
  'un piso infinito no se toma como referencia y cae al mínimo',
)
comprobarIgual(
  calcularUmbralAdaptativo(0, Number.NaN),
  0.02,
  'una base de calibración no finita cae al mínimo',
)

describir('Normalización de la transcripción')

comprobarIgual(
  normalizarTranscripcion('\u00a0안녕\u3000하세요\u00a0'),
  '안녕 하세요',
  'los espacios duros e ideográficos se normalizan a un espacio simple',
)
comprobarIgual(
  normalizarTranscripcion('안녕하세요'),
  '안녕하세요',
  'una transcripción ya limpia se conserva sin cambios',
)
comprobarIgual(normalizarTranscripcion(''), '', 'una transcripción vacía queda vacía')

describir('Corte por falta de habla')

comprobar(
  debeCortarPorSinHabla(0, false, 0),
  'corta con límite cero sin habla porque el límite se alcanza',
)
comprobar(
  !debeCortarPorSinHabla(-1, false, 0),
  'no corta con tiempo negativo aunque nadie haya hablado',
)
comprobar(debeCortarPorSinHabla(7000, false, 7000), 'corta exactamente en el límite de la espera')
