import type { MetadataProveedorIa, ProveedorIA } from '@lingua/types'
import { Badge } from '@lingua/ui/components/badge'
import { cn } from '@lingua/ui/lib/utils'

interface PropsEtiquetaProveedorIa {
  metadata: MetadataProveedorIa
  className?: string
}

const NOMBRES: Record<ProveedorIA, string> = {
  nvidia: 'Nemotron 3 Ultra',
  gemini: 'Gemini',
  groq: 'Groq',
  ling: 'Gateway',
  deepseek: 'DeepSeek',
}

const COLORES_RESPALDO: Record<ProveedorIA, string> = {
  gemini:
    'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400 verde:border-gold/40 verde:bg-gold/10 verde:text-gold',
  groq: 'border-orange-500/40 bg-orange-500/10 text-orange-700 dark:text-orange-400 verde:border-info/40 verde:bg-info/10 verde:text-info',
  ling: 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400 verde:border-periwinkle/40 verde:bg-periwinkle/10 verde:text-periwinkle',
  nvidia: 'border-border bg-secondary text-secondary-foreground',
  deepseek: 'border-border bg-secondary text-secondary-foreground',
}

export function EtiquetaProveedorIa({ metadata, className }: PropsEtiquetaProveedorIa) {
  const nombre = NOMBRES[metadata.provider]

  if (!metadata.isFallback) {
    return (
      <span
        className={cn('inline-flex items-center gap-1.5 text-xs text-muted-foreground', className)}
        title={`Respuesta de ${nombre} en ${metadata.latencyMs} ms`}
      >
        <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
        {nombre}
        {metadata.cacheHit ? <span className="opacity-70">· en caché</span> : null}
      </span>
    )
  }

  return (
    <Badge
      variant="outline"
      className={cn(COLORES_RESPALDO[metadata.provider], className)}
      title={`Respuesta de respaldo en ${metadata.latencyMs} ms`}
    >
      Respaldo: {nombre}
    </Badge>
  )
}
