// Estados visibles de la grabacion de voz en los ejercicios de pronunciar y dictado.

import {
  esCargando,
  esGrabando,
  esProcesando,
  etiquetaGrabacion,
} from '../../../lib/voz/estado-grabacion.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

describir('Etiqueta del estado de grabacion')

comprobarIgual(etiquetaGrabacion('inactivo'), 'Grabar', 'en reposo invita a grabar')
comprobarIgual(etiquetaGrabacion('cargando'), 'Preparando...', 'al preparar el motor lo indica')
comprobarIgual(etiquetaGrabacion('grabando'), 'Escuchando', 'al grabar muestra Escuchando')
comprobarIgual(
  etiquetaGrabacion('transcribiendo'),
  'Transcribiendo...',
  'al procesar muestra Transcribiendo...',
)
comprobarIgual(etiquetaGrabacion('invalido'), 'Grabar', 'un estado invalido cae a inactivo')

describir('Consultas de estado de grabacion')

comprobar(esGrabando('grabando'), 'esGrabando es verdadero solo al grabar')
comprobar(!esGrabando('inactivo'), 'inactivo no esta grabando')
comprobar(!esGrabando('cargando'), 'cargando no esta grabando')
comprobar(!esGrabando('transcribiendo'), 'transcribiendo no esta grabando')
comprobar(!esGrabando('invalido'), 'un estado invalido no esta grabando')

comprobar(esProcesando('transcribiendo'), 'esProcesando es verdadero al transcribir')
comprobar(!esProcesando('cargando'), 'cargando no esta procesando')
comprobar(!esProcesando('inactivo'), 'inactivo no esta procesando')
comprobar(!esProcesando('grabando'), 'grabando no esta procesando')
comprobar(!esProcesando('invalido'), 'un estado invalido no esta procesando')

comprobar(esCargando('cargando'), 'esCargando es verdadero solo al preparar el motor')
comprobar(!esCargando('grabando'), 'grabando no esta cargando')
comprobar(!esCargando('inactivo'), 'inactivo no esta cargando')
