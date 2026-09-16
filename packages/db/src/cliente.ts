import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'

import * as esquema from './esquema'

export function crearClienteBaseDeDatos(url: string) {
  const cliente = postgres(url, { prepare: false })
  return drizzle(cliente, { schema: esquema })
}

export type BaseDeDatos = ReturnType<typeof crearClienteBaseDeDatos>
