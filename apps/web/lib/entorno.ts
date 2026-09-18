import { z } from 'zod'

import { ErrorConfiguracionIa } from './ia/errores'

function variableOpcional<T extends z.ZodType>(esquema: T) {
  return z.preprocess(
    (valor) => (typeof valor === 'string' && valor.trim() === '' ? undefined : valor),
    esquema.optional(),
  )
}

const esquemaServidor = z.object({
  DATABASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url(),
  VOICECAFE_TTS_URL: variableOpcional(z.url()),
  SENTRY_DSN: variableOpcional(z.url()),
  VAPID_PRIVATE_KEY: variableOpcional(z.string().min(1)),
})

export type EntornoServidor = z.infer<typeof esquemaServidor>

export const VARIABLES_IA = [
  'NVIDIA_API_KEY',
  'AI_GATEWAY_API_KEY',
  'GOOGLE_AI_API_KEY',
  'GROQ_API_KEY',
  'COHERE_API_KEY',
] as const

export type VariableIa = (typeof VARIABLES_IA)[number]

export function variableIaDisponible(variable: VariableIa): boolean {
  const valor = process.env[variable]
  return typeof valor === 'string' && valor.trim() !== ''
}

export function obtenerVariableIaRequerida(variable: VariableIa): string {
  const valor = process.env[variable]

  if (typeof valor !== 'string' || valor.trim() === '') {
    throw new ErrorConfiguracionIa([variable])
  }

  return valor.trim()
}

let entornoServidor: EntornoServidor | undefined

export function obtenerEntornoServidor(): EntornoServidor {
  if (entornoServidor) {
    return entornoServidor
  }

  const resultado = esquemaServidor.safeParse(process.env)

  if (!resultado.success) {
    const variables = resultado.error.issues.map((problema) => problema.path.join('.')).join(', ')
    throw new Error(`Variables de entorno del servidor ausentes o inválidas: ${variables}`)
  }

  entornoServidor = resultado.data
  return entornoServidor
}
