// Errores de IA: el mensaje seguro no filtra el detalle del proveedor.

import {
  ErrorConfiguracionIa,
  ErrorProveedoresIa,
  MENSAJE_PROVEEDORES_IA,
} from '../../../lib/ia/errores.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

describir('Error de proveedores de IA')

const errorProveedor = new ErrorProveedoresIa('groq devolvió 429 en /api/chat')

comprobar(errorProveedor instanceof Error, 'hereda de Error para el manejo genérico')
comprobarIgual(errorProveedor.name, 'ErrorProveedoresIa', 'conserva su nombre de clase')
comprobarIgual(
  errorProveedor.message,
  'groq devolvió 429 en /api/chat',
  'el mensaje interno conserva el detalle para los logs',
)
comprobarIgual(errorProveedor.mensajeSeguro, MENSAJE_PROVEEDORES_IA, 'expone el mensaje seguro')
comprobar(
  !errorProveedor.mensajeSeguro.includes('groq'),
  'el mensaje seguro no filtra el nombre del proveedor',
)
comprobar(
  !errorProveedor.mensajeSeguro.includes('429'),
  'el mensaje seguro no filtra el código de error',
)

describir('Error de configuración de IA')

const errorConfiguracion = new ErrorConfiguracionIa(['NVIDIA_API_KEY', 'GOOGLE_AI_API_KEY'])

comprobar(errorConfiguracion instanceof Error, 'hereda de Error')
comprobarIgual(errorConfiguracion.name, 'ErrorConfiguracionIa', 'conserva su nombre de clase')
comprobarIgual(
  errorConfiguracion.message,
  'Faltan variables de entorno de IA: NVIDIA_API_KEY, GOOGLE_AI_API_KEY',
  'enumera las variables faltantes en orden',
)
comprobarIgual(
  errorConfiguracion.variables,
  ['NVIDIA_API_KEY', 'GOOGLE_AI_API_KEY'],
  'conserva las variables faltantes para el diagnóstico',
)
