// Punto de entrada de las pruebas unitarias. Cada archivo cubre un módulo y
// registra sus casos al importarse.

import { resumir } from '../apoyo.mjs'

import './barajado.test.mjs'
import './chat-libre.test.mjs'
import './correctores.test.mjs'
import './detalle-errores.test.mjs'
import './diario-feedback.test.mjs'
import './dias-estudio.test.mjs'
import './errores-texto.test.mjs'
import './grabacion-voz.test.mjs'
import './gramatica-profunda.test.mjs'
import './ia-audio.test.mjs'
import './ia-errores.test.mjs'
import './ia-normalizacion.test.mjs'
import './ia-presupuesto.test.mjs'
import './ia-proveedores.test.mjs'
import './numeros.test.mjs'
import './numeros-cantidades.test.mjs'
import './numeros-fechas.test.mjs'
import './numeros-sino.test.mjs'
import './pistas.test.mjs'
import './porcentaje-avance.test.mjs'
import './proteccion-racha.test.mjs'
import './repaso-mision.test.mjs'
import './puntaje-formato.test.mjs'
import './reto-normalizacion.test.mjs'
import './voz-comparacion.test.mjs'
import './voz-ritmo.test.mjs'

resumir('Unitarios')
