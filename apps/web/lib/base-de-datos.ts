import { crearClienteBaseDeDatos, type BaseDeDatos } from '@lingua/db'

import { obtenerEntornoServidor } from './entorno'

declare global {
  var baseDeDatosGlobal: BaseDeDatos | undefined
}

export function obtenerBaseDeDatos(): BaseDeDatos {
  if (!globalThis.baseDeDatosGlobal) {
    const { DATABASE_URL } = obtenerEntornoServidor()
    globalThis.baseDeDatosGlobal = crearClienteBaseDeDatos(DATABASE_URL)
  }

  return globalThis.baseDeDatosGlobal
}
