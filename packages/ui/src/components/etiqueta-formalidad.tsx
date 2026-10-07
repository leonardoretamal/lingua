'use client'

import type { TagFormalidad } from '@lingua/types'
import { Badge } from '@lingua/ui/components/badge'
import { Tooltip, TooltipContent, TooltipTrigger } from '@lingua/ui/components/tooltip'
import { cn } from 'cn'

interface DatosFormalidad {
  texto: string
  hangul: string
  descripcion: string
}

const ETIQUETAS: Record<TagFormalidad, DatosFormalidad> = {
  formal: {
    texto: 'Formal',
    hangul: '존댓말',
    descripcion:
      'Lenguaje formal. Úsalo con personas mayores, desconocidos o en contextos de trabajo.',
  },
  informal: {
    texto: 'Informal',
    hangul: '반말',
    descripcion: 'Lenguaje informal. Solo con personas muy cercanas o de menor edad.',
  },
  'a-un-mayor': {
    texto: 'A un mayor',
    hangul: '높임말',
    descripcion: 'Dirigido a alguien mayor: habla con respeto y sube el nivel de cortesía.',
  },
  'a-un-amigo': {
    texto: 'A un amigo',
    hangul: '친구에게',
    descripcion: 'Dirigido a un amigo de edad similar, con confianza.',
  },
}

interface PropsEtiquetaFormalidad {
  formalidad: TagFormalidad
  className?: string
}

export function EtiquetaFormalidad({ formalidad, className }: PropsEtiquetaFormalidad) {
  const datos = ETIQUETAS[formalidad]

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label={`Formalidad: ${datos.texto}`}
            className={cn('cursor-help', className)}
          />
        }
      >
        <Badge variant="outline">{datos.texto}</Badge>
      </TooltipTrigger>
      <TooltipContent className="flex-col items-start gap-1">
        <span className="font-semibold">{datos.hangul}</span>
        <span>{datos.descripcion}</span>
      </TooltipContent>
    </Tooltip>
  )
}
