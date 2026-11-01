import type { ZodError } from 'zod'

export type ErroresCampo = Record<string, string | undefined>

export function erroresPorCampo(error: ZodError, campos: readonly string[]): ErroresCampo {
  const resultado: ErroresCampo = {}

  for (const problema of error.issues) {
    const campo = problema.path[0]

    if (typeof campo === 'string' && campos.includes(campo) && !resultado[campo]) {
      resultado[campo] = problema.message
    }
  }

  return resultado
}

export function limpiarCampo(errores: ErroresCampo, campo: string): ErroresCampo {
  if (!errores[campo]) {
    return errores
  }

  return { ...errores, [campo]: undefined }
}
