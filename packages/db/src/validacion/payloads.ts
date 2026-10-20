import type {
  EjemploGramatica,
  EnsenanzaGramatica,
  PayloadCompletarHueco,
  PayloadHighlighter,
  PayloadVerdaderoFalso,
  PayloadConstruirOracion,
  PayloadConversacion,
  PayloadDetectarError,
  PayloadDictado,
  PayloadEmparejar,
  PayloadEscribirCoreano,
  PayloadGramatica,
  PayloadLectura,
  PayloadLlamada,
  PayloadOpcionMultiple,
  PayloadOrdenarPalabras,
  PayloadPresentacion,
  PayloadPronunciar,
  PayloadTestMixto,
  PreguntaGramatica,
  ReglaGramatical,
} from '@lingua/types'
import { z } from 'zod'

export const esquemaPresentacion: z.ZodType<PayloadPresentacion> = z.object({
  coreano: z.string().min(1),
  romanizacion: z.string().min(1),
  traduccion: z.string().min(1),
  nota: z.string().optional(),
  formalidad: z.enum(['formal', 'informal', 'a-un-mayor', 'a-un-amigo']).optional(),
  audioUrl: z.string().optional(),
})

export const esquemaOpcionMultiple: z.ZodType<PayloadOpcionMultiple> = z
  .object({
    coreano: z.string().min(1),
    romanizacion: z.string().optional(),
    espanol: z.string().min(1).optional(),
    direccion: z.enum(['ko-es', 'es-ko']).optional(),
    opciones: z.array(z.string().min(1)).min(2),
    indiceCorrecto: z.number().int().min(0),
    explicacion: z.string().optional(),
    audioUrl: z.string().optional(),
  })
  .refine((datos) => datos.indiceCorrecto < datos.opciones.length, {
    message: 'indiceCorrecto fuera del rango de opciones',
    path: ['indiceCorrecto'],
  })

export const esquemaOrdenarPalabras: z.ZodType<PayloadOrdenarPalabras> = z.object({
  traduccion: z.string().min(1),
  palabras: z.array(z.string().min(1)).min(2),
  oracionCorrecta: z.string().min(1),
  explicacion: z.string().optional(),
  audioUrl: z.string().optional(),
})

export const esquemaEmparejar: z.ZodType<PayloadEmparejar> = z.object({
  pares: z
    .array(
      z.object({
        id: z.string().min(1),
        coreano: z.string().min(1),
        romanizacion: z.string().optional(),
        espanol: z.string().min(1),
        audio: z
          .string()
          .min(1)
          .refine((texto) => !/^https?:\/\//i.test(texto), {
            message: 'El audio de emparejar es texto para leer, no una URL',
          })
          .optional(),
      }),
    )
    .min(2),
  modo: z.enum(['traduccion', 'audio']).optional(),
  explicacion: z.string().optional(),
})

export const esquemaEscribirCoreano: z.ZodType<PayloadEscribirCoreano> = z.object({
  espanol: z.string().min(1),
  coreano: z.string().min(1),
  romanizacion: z.string().optional(),
  pista: z.string().optional(),
  explicacion: z.string().optional(),
})

export const esquemaCompletarHueco: z.ZodType<PayloadCompletarHueco> = z.object({
  oracionConHueco: z.string().min(1),
  traduccion: z.string().min(1),
  respuesta: z.string().min(1),
  alternativas: z.array(z.string().min(1)).optional(),
  explicacion: z.string().optional(),
  audioUrl: z.string().optional(),
})

export const esquemaPronunciar: z.ZodType<PayloadPronunciar> = z.object({
  coreano: z.string().min(1),
  romanizacion: z.string().min(1),
  traduccion: z.string().min(1),
  audioUrl: z.string().optional(),
})

export const esquemaDictado: z.ZodType<PayloadDictado> = z.object({
  coreano: z.string().min(1),
  romanizacion: z.string().min(1),
  traduccion: z.string().min(1),
  audioUrl: z.string().optional(),
})

export const esquemaConversacion: z.ZodType<PayloadConversacion> = z.object({
  tema: z.string().min(1),
  situacion: z.string().optional(),
  apertura: z.object({
    coreano: z.string().min(1),
    romanizacion: z.string().optional(),
    traduccion: z.string().min(1),
  }),
  minimoIntercambios: z.number().int().min(1).max(10).optional(),
})

export const esquemaLlamada: z.ZodType<PayloadLlamada> = z.object({
  tema: z.string().min(1),
  situacion: z.string().optional(),
  apertura: z.object({
    coreano: z.string().min(1),
    romanizacion: z.string().optional(),
    traduccion: z.string().min(1),
  }),
  minimoIntercambios: z.number().int().min(1).max(10).optional(),
})

export const esquemaTestMixto: z.ZodType<PayloadTestMixto> = z.object({
  instrucciones: z.string().optional(),
  preguntas: z
    .array(
      z.object({
        id: z.string().min(1),
        enunciado: z.string().min(1),
        tipo: z.enum(['elegir', 'escribir']),
        opciones: z.array(z.string().min(1)).optional(),
        respuesta: z.string().optional(),
        explicacion: z.string().optional(),
      }),
    )
    .min(1),
})

export const esquemaConstruirOracion: z.ZodType<PayloadConstruirOracion> = z.object({
  reglaNombre: z.string().min(1),
  reglaFormula: z.string().min(1),
  contexto: z.string().min(1),
  palabras: z.array(z.string().min(1)).min(2),
  oracionCorrecta: z.string().min(1),
  explicacion: z.string().optional(),
})

export const esquemaDetectarError: z.ZodType<PayloadDetectarError> = z.object({
  oracionConError: z.string().min(1),
  traduccion: z.string().min(1),
  reglaNombre: z.string().min(1),
  reglaFormula: z.string().min(1),
  correccion: z.string().min(1),
  explicacion: z.string().optional(),
})

export const esquemaLectura: z.ZodType<PayloadLectura> = z.object({
  titulo: z.string().min(1).optional(),
  texto: z.string().min(1),
  traduccion: z.string().min(1).optional(),
  preguntas: z
    .array(
      z
        .object({
          id: z.string().min(1),
          enunciado: z.string().min(1),
          opciones: z.array(z.string().min(1)).min(2),
          indiceCorrecto: z.number().int().min(0),
          explicacion: z.string().optional(),
        })
        .refine((datos) => datos.indiceCorrecto < datos.opciones.length, {
          message: 'indiceCorrecto fuera del rango de opciones',
          path: ['indiceCorrecto'],
        }),
    )
    .min(1),
})

export const esquemaHighlighter: z.ZodType<PayloadHighlighter> = z
  .object({
    texto: z.string().min(1),
    traduccion: z.string().min(1),
    fragmentos: z.array(z.string().min(1)).min(2).max(6),
    explicacion: z.string().optional(),
    audioUrl: z.string().optional(),
  })
  .superRefine((datos, contexto) => {
    const rangos: { inicio: number; fin: number; fragmento: string }[] = []

    datos.fragmentos.forEach((fragmento, indice) => {
      const inicio = datos.texto.indexOf(fragmento)

      if (inicio === -1) {
        contexto.addIssue({
          code: 'custom',
          message: `El fragmento "${fragmento}" no aparece en el texto`,
          path: ['fragmentos', indice],
        })
        return
      }

      if (datos.texto.indexOf(fragmento, inicio + 1) !== -1) {
        contexto.addIssue({
          code: 'custom',
          message: `El fragmento "${fragmento}" aparece más de una vez en el texto`,
          path: ['fragmentos', indice],
        })
        return
      }

      rangos.push({ inicio, fin: inicio + fragmento.length, fragmento })
    })

    const ordenados = [...rangos].sort((primero, segundo) => primero.inicio - segundo.inicio)

    for (let indice = 1; indice < ordenados.length; indice += 1) {
      const anterior = ordenados[indice - 1]
      const actual = ordenados[indice]

      if (anterior && actual && actual.inicio < anterior.fin) {
        contexto.addIssue({
          code: 'custom',
          message: `Los fragmentos "${anterior.fragmento}" y "${actual.fragmento}" se solapan`,
          path: ['fragmentos'],
        })
      }
    }
  })

export const esquemaVerdaderoFalso: z.ZodType<PayloadVerdaderoFalso> = z
  .object({
    instrucciones: z.string().optional(),
    afirmaciones: z
      .array(
        z.object({
          id: z.string().min(1),
          enunciado: z.string().min(1),
          verdadero: z.boolean(),
          explicacion: z.string().optional(),
        }),
      )
      .min(4)
      .max(6),
  })
  .superRefine((datos, contexto) => {
    const identificadores = new Set<string>()

    datos.afirmaciones.forEach((afirmacion, indice) => {
      if (identificadores.has(afirmacion.id)) {
        contexto.addIssue({
          code: 'custom',
          message: `id de afirmación duplicado "${afirmacion.id}"`,
          path: ['afirmaciones', indice, 'id'],
        })
      }

      identificadores.add(afirmacion.id)
    })
  })

export const esquemaEjemploGramatica: z.ZodType<EjemploGramatica> = z.object({
  coreano: z.string().min(1),
  romanizacion: z.string().min(1),
  traduccion: z.string().min(1),
  audioUrl: z.string().optional(),
})

export const esquemaEnsenanzaGramatica: z.ZodType<EnsenanzaGramatica> = z.object({
  explicacion: z.string().min(1),
  ejemplos: z.array(esquemaEjemploGramatica).min(1),
  nota: z.string().optional(),
})

export const esquemaPreguntaGramatica: z.ZodType<PreguntaGramatica> = z
  .object({
    id: z.string().min(1),
    enunciado: z.string().min(1),
    opciones: z.array(z.string().min(1)).min(2),
    indiceCorrecto: z.number().int().min(0),
    explicacion: z.string().optional(),
  })
  .refine((datos) => datos.indiceCorrecto < datos.opciones.length, {
    message: 'indiceCorrecto fuera del rango de opciones',
    path: ['indiceCorrecto'],
  })

export const esquemaGramatica: z.ZodType<PayloadGramatica> = z.object({
  reglaNombre: z.string().min(1),
  reglaFormula: z.string().min(1),
  ensenanza: esquemaEnsenanzaGramatica,
  preguntas: z.array(esquemaPreguntaGramatica).min(1),
})

export const esquemaReglaGramatical: z.ZodType<ReglaGramatical> = z.object({
  nombre: z.string().min(1),
  formula: z.string().min(1),
  ejemplos: z.array(esquemaEjemploGramatica).min(1),
  excepciones: z.array(z.string()),
  comparacionEs: z.string().optional(),
  comparacionEn: z.string().optional(),
  comparacionZh: z.string().optional(),
  ejemplosAvanzados: z.array(esquemaEjemploGramatica).optional(),
  etimologia: z.string().optional(),
})
