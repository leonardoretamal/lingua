import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

import { request, type FullConfig } from '@playwright/test'

import { CLAVE_E2E, CORREO_E2E, RUTA_ESTADO } from './constantes'

export default async function configuracionGlobal(config: FullConfig) {
  const baseURL = config.projects[0]?.use.baseURL ?? 'http://localhost:3000'
  const contexto = await request.newContext({ baseURL, timeout: 120_000 })

  const registro = await contexto.post('/api/auth/sign-up/email', {
    data: { email: CORREO_E2E, password: CLAVE_E2E, name: 'Usuario E2E' },
  })

  if (!registro.ok()) {
    const sesion = await contexto.post('/api/auth/sign-in/email', {
      data: { email: CORREO_E2E, password: CLAVE_E2E },
    })

    if (!sesion.ok()) {
      throw new Error('No se pudo crear ni iniciar la sesión del usuario E2E')
    }
  }

  const estado = await contexto.storageState()
  mkdirSync(dirname(RUTA_ESTADO), { recursive: true })
  writeFileSync(RUTA_ESTADO, JSON.stringify(estado, null, 2))

  for (const ruta of [
    '/panel',
    '/gramatica',
    '/estadisticas',
    '/ajustes',
    '/repasos',
    '/diario',
    '/lecciones/alfabeto-1-vocales',
  ]) {
    await contexto.get(ruta)
  }

  const anonimo = await request.newContext({ baseURL, timeout: 120_000 })

  for (const ruta of ['/', '/iniciar-sesion', '/registro']) {
    await anonimo.get(ruta)
  }

  await anonimo.dispose()
  await contexto.dispose()
}
