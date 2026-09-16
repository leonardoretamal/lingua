import { obtenerBaseDeDatos } from './base-de-datos'

interface EntradaCache {
  habilitado: boolean
  expiraEn: number
}

const cache = new Map<string, EntradaCache>()
const TTL_MS = 60_000

export async function isFeatureEnabled(nombre: string): Promise<boolean> {
  const ahora = Date.now()
  const enCache = cache.get(nombre)

  if (enCache && enCache.expiraEn > ahora) {
    return enCache.habilitado
  }

  const baseDeDatos = obtenerBaseDeDatos()
  const bandera = await baseDeDatos.query.featureFlags.findFirst({
    where: (campos, operadores) => operadores.eq(campos.nombre, nombre),
  })

  const habilitado = bandera?.habilitado ?? false
  cache.set(nombre, { habilitado, expiraEn: ahora + TTL_MS })

  return habilitado
}
