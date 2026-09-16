import { z } from 'zod'

const esquemaPublico = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: z.string().min(1),
})

export type EntornoPublico = z.infer<typeof esquemaPublico>

let entornoPublico: EntornoPublico | undefined

export function obtenerEntornoPublico(): EntornoPublico {
  if (entornoPublico) {
    return entornoPublico
  }

  const resultado = esquemaPublico.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
  })

  if (!resultado.success) {
    const variables = resultado.error.issues.map((problema) => problema.path.join('.')).join(', ')
    throw new Error(`Variables de entorno públicas ausentes o inválidas: ${variables}`)
  }

  entornoPublico = resultado.data
  return entornoPublico
}
