// Orden de la cascada de conversacion y margen de tiempo de NVIDIA.
//
// La medicion que fija el margen esta en el informe de la corrida: Nemotron 3
// Ultra tarda 1,6 s con el razonamiento apagado, 2,9 s cuando se le pide JSON y
// 22,7 s con el razonamiento encendido. Con la maquina cargada se vieron picos
// por encima de 8 s, de modo que 8 s cortaba a NVIDIA antes de que respondiera.

import {
  CASCADA_CONVERSACION,
  ORDEN_PROVEEDORES_CONVERSACION,
  TIMEOUTS_PROVEEDORES_CONVERSACION,
} from '../../../lib/ia/proveedores.ts'
import { comprobarIgual, describir } from '../apoyo.mjs'

describir('Cascada de conversación')

comprobarIgual(
  ORDEN_PROVEEDORES_CONVERSACION[0],
  'nvidia',
  'NVIDIA sigue siendo el primer proveedor de la conversación',
)
comprobarIgual(
  ORDEN_PROVEEDORES_CONVERSACION,
  ['nvidia', 'gemini', 'groq', 'ling'],
  'el orden completo es NVIDIA, Gemini, Groq y el gateway',
)
comprobarIgual(
  CASCADA_CONVERSACION.proveedores,
  ORDEN_PROVEEDORES_CONVERSACION,
  'la cascada usa el mismo orden de proveedores',
)

describir('Tiempo por proveedor')

comprobarIgual(
  TIMEOUTS_PROVEEDORES_CONVERSACION.nvidia,
  12000,
  'NVIDIA tiene 12 segundos para no cortar los picos de la máquina cargada',
)
comprobarIgual(
  CASCADA_CONVERSACION.timeoutPorProveedor,
  TIMEOUTS_PROVEEDORES_CONVERSACION,
  'la cascada toma los tiempos de la misma tabla',
)
