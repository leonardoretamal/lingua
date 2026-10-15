// Registra el gancho de resolución del arnés (ver gancho-resolucion.mjs).
// Se carga con --import antes del script de verificación.

import { register } from 'node:module'

register('./gancho-resolucion.mjs', import.meta.url)
