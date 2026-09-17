import { z } from 'zod'

export const TIPOS_REQUISITO_LOGRO = [
  'lecciones-completadas',
  'racha',
  'xp-total',
  'repasos',
] as const

export const esquemaRequisitoLogro = z.object({
  tipo: z.enum(TIPOS_REQUISITO_LOGRO),
  valor: z.number().int().positive(),
})

export type RequisitoLogro = z.infer<typeof esquemaRequisitoLogro>

export const esquemaLogro = z.object({
  slug: z.string().min(1).max(100),
  name: z.string().min(1).max(200),
  description: z.string().min(1).max(500),
  requirement: esquemaRequisitoLogro,
})

export const esquemaLogros = z.array(esquemaLogro)
