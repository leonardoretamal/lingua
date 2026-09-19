import { existsSync, readFileSync } from 'node:fs'

import { sql } from 'drizzle-orm'
import { z } from 'zod'

import { crearClienteBaseDeDatos } from './cliente'
import { achievements } from './esquema/progreso'
import { featureFlags } from './esquema/sistema'
import { sembrarContenido } from './seed-contenido'
import { esquemaLogros } from './validacion/logros'

const rutaEnv = new URL('../../../.env', import.meta.url)

if (existsSync(rutaEnv)) {
  process.loadEnvFile(rutaEnv)
}

const url = process.env.DATABASE_URL

if (!url) {
  throw new Error('DATABASE_URL ausente: no se puede ejecutar el seed')
}

const esquemaBandera = z.object({
  nombre: z.string().min(1),
  descripcion: z.string().min(1),
  habilitado: z.boolean(),
  metadatos: z.record(z.string(), z.unknown()).default({}),
})

const esquemaBanderas = z.array(esquemaBandera)

const baseDeDatos = crearClienteBaseDeDatos(url)

async function sembrarBanderas() {
  const ruta = new URL('../seeds/banderas.json', import.meta.url)
  const contenido: unknown = JSON.parse(readFileSync(ruta, 'utf8'))
  const banderas = esquemaBanderas.parse(contenido)

  await baseDeDatos
    .insert(featureFlags)
    .values(banderas)
    .onConflictDoUpdate({
      target: featureFlags.nombre,
      set: {
        descripcion: sql`excluded.descripcion`,
        habilitado: sql`excluded.habilitado`,
        metadatos: sql`excluded.metadatos`,
      },
    })

  console.log(`Banderas sembradas: ${banderas.length}`)
}

async function sembrarLogros() {
  const ruta = new URL('../seeds/logros.json', import.meta.url)
  const contenido: unknown = JSON.parse(readFileSync(ruta, 'utf8'))
  const logros = esquemaLogros.parse(contenido)

  await baseDeDatos.insert(achievements).values(logros).onConflictDoNothing({
    target: achievements.slug,
  })

  console.log(`Logros sembrados: ${logros.length}`)
}

try {
  await sembrarBanderas()
  await sembrarLogros()
  await sembrarContenido(baseDeDatos)
} finally {
  await baseDeDatos.$client.end()
}
