// Estado visible del motor de transcripcion: TinyASR en el dispositivo o el
// respaldo real en uso (linea o voz del navegador).

import {
  MOTOR_RESPALDO_EN_LINEA,
  MOTOR_TINYASR,
  MOTOR_VOZ_DEL_NAVEGADOR,
  describirMotorTranscripcion,
  esMotorTranscripcion,
  motorInicial,
  motorTrasRespaldo,
  porcentajeProgreso,
} from '../../../lib/voz/motor-transcripcion.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

describir('Motor inicial y transiciones del respaldo')

comprobarIgual(motorInicial(true), 'tinyasr', 'con soporte el motor inicial es TinyASR')
comprobarIgual(
  motorInicial(false),
  'respaldo-en-linea',
  'sin soporte el motor inicial es el respaldo en linea',
)
comprobarIgual(
  motorTrasRespaldo('api'),
  'respaldo-en-linea',
  'si /api/stt responde el respaldo es en linea',
)
comprobarIgual(
  motorTrasRespaldo('navegador'),
  'voz-del-navegador',
  'si falla /api/stt el respaldo es la voz del navegador',
)
comprobar(esMotorTranscripcion('tinyasr'), 'tinyasr es un motor valido')
comprobar(esMotorTranscripcion('respaldo-en-linea'), 'respaldo-en-linea es un motor valido')
comprobar(esMotorTranscripcion('voz-del-navegador'), 'voz-del-navegador es un motor valido')
comprobar(!esMotorTranscripcion('otro'), 'un valor desconocido no es un motor valido')
comprobar(!esMotorTranscripcion(null), 'null no es un motor valido')

describir('Porcentaje de preparacion')

comprobarIgual(porcentajeProgreso(null), null, 'sin progreso no hay porcentaje')
comprobarIgual(porcentajeProgreso(undefined), null, 'progreso indefinido no hay porcentaje')
comprobarIgual(porcentajeProgreso(Number.NaN), null, 'progreso no finito no hay porcentaje')
comprobarIgual(porcentajeProgreso(0), 0, 'cero por ciento')
comprobarIgual(porcentajeProgreso(0.425), 43, 'redondea el progreso')
comprobarIgual(porcentajeProgreso(1), 100, 'uno es cien por ciento')
comprobarIgual(porcentajeProgreso(1.5), 100, 'un progreso mayor que uno se acota a cien')
comprobarIgual(porcentajeProgreso(-0.2), 0, 'un progreso negativo se acota a cero')

describir('Descripcion visible de cada motor')

comprobarIgual(
  describirMotorTranscripcion({ motor: null }),
  null,
  'sin motor no hay etiqueta que mostrar',
)

const tinyAsr = describirMotorTranscripcion({ motor: MOTOR_TINYASR })
comprobarIgual(tinyAsr?.texto, 'TinyASR (en el dispositivo)', 'TinyASR activo se nombra completo')
comprobarIgual(tinyAsr?.clave, 'tinyasr', 'TinyASR activo usa la clave tinyasr')
comprobarIgual(tinyAsr?.cargando, false, 'TinyASR activo no esta cargando')
comprobarIgual(tinyAsr?.porcentaje, null, 'TinyASR activo no muestra porcentaje')
comprobar(
  (tinyAsr?.etiquetaAccesible ?? '').includes('TinyASR'),
  'la etiqueta accesible nombra a TinyASR',
)

const preparandoSinPorcentaje = describirMotorTranscripcion({
  motor: MOTOR_TINYASR,
  cargando: true,
})
comprobarIgual(
  preparandoSinPorcentaje?.texto,
  'Preparando TinyASR...',
  'al preparar sin progreso lo indica',
)
comprobarIgual(preparandoSinPorcentaje?.clave, 'preparando', 'al preparar usa la clave preparando')
comprobarIgual(preparandoSinPorcentaje?.cargando, true, 'al preparar marca cargando')
comprobarIgual(preparandoSinPorcentaje?.porcentaje, null, 'sin progreso el porcentaje es null')

const preparando = describirMotorTranscripcion({
  motor: MOTOR_TINYASR,
  cargando: true,
  progreso: 0.426,
})
comprobarIgual(
  preparando?.texto,
  'Preparando TinyASR... 43%',
  'al preparar con progreso muestra el porcentaje redondeado',
)
comprobarIgual(preparando?.porcentaje, 43, 'el porcentaje queda expuesto')
comprobar(
  (preparando?.etiquetaAccesible ?? '').includes('43%'),
  'la etiqueta accesible incluye el progreso',
)

const respaldo = describirMotorTranscripcion({
  motor: MOTOR_RESPALDO_EN_LINEA,
  cargando: true,
  progreso: 0.5,
})
comprobarIgual(respaldo?.texto, 'Respaldo en línea', 'el respaldo en linea se nombra')
comprobarIgual(respaldo?.clave, 'respaldo-en-linea', 'el respaldo en linea tiene su clave')
comprobarIgual(respaldo?.cargando, false, 'el respaldo no hereda el estado de carga')
comprobarIgual(respaldo?.porcentaje, null, 'el respaldo no muestra porcentaje')
comprobar(
  (respaldo?.etiquetaAccesible ?? '').includes('respaldo en línea'),
  'la etiqueta accesible del respaldo en linea es explicita',
)

const navegador = describirMotorTranscripcion({ motor: MOTOR_VOZ_DEL_NAVEGADOR })
comprobarIgual(navegador?.texto, 'Voz del navegador', 'la voz del navegador se nombra')
comprobarIgual(navegador?.clave, 'voz-del-navegador', 'la voz del navegador tiene su clave')
comprobar(
  (navegador?.etiquetaAccesible ?? '').includes('voz del navegador'),
  'la etiqueta accesible de la voz del navegador es explicita',
)
comprobar(
  new Set([tinyAsr?.texto, respaldo?.texto, navegador?.texto]).size === 3,
  'los tres estados tienen textos visibles distintos',
)
