// Punto de entrada de las pruebas de integración. Cada archivo cruza contratos
// Zod, normalización y reglas de dominio sin base de datos ni red.

import { resumir } from '../apoyo.mjs'

import './chat-libre.test.mjs'
import './chat-llamada.test.mjs'
import './contenido-a0.test.mjs'
import './contenido-b1-b2.test.mjs'
import './contenido-b2-unidades.test.mjs'
import './contenido-c1-c2.test.mjs'
import './contenido-numeros.test.mjs'
import './correccion.test.mjs'
import './diario.test.mjs'
import './errores-texto.test.mjs'
import './gramatica-referencia.test.mjs'
import './mejor-puntaje.test.mjs'
import './numeros.test.mjs'
import './porcentaje-avance.test.mjs'
import './preferencias-push.test.mjs'
import './progreso-omitidos.test.mjs'
import './progreso.test.mjs'
import './proteccion-racha.test.mjs'
import './reto.test.mjs'
import './tinyasr-voz.test.mjs'

resumir('Integración')
