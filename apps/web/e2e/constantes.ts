import { tmpdir } from 'node:os'
import { join } from 'node:path'

export const CORREO_E2E = process.env.E2E_EMAIL ?? 'usuario-e2e@lingua.test'
export const CLAVE_E2E = process.env.E2E_PASSWORD ?? 'lingua-e2e-1234'
export const DIRECTORIO_E2E = process.env.E2E_DIR ?? join(tmpdir(), 'lingua-e2e')
export const RUTA_ESTADO = join(DIRECTORIO_E2E, 'estado.json')
