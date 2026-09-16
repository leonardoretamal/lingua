import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'

export function crearClienteBaseDeDatos(url: string) {
  const cliente = postgres(url, { prepare: false })
  return drizzle(cliente)
}

export type BaseDeDatos = ReturnType<typeof crearClienteBaseDeDatos>
