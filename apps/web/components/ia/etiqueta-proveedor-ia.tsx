import type { MetadataProveedorIa } from '@lingua/types'
import { Badge } from '@lingua/ui/components/badge'
import { cn } from '@lingua/ui/lib/utils'

interface PropsEtiquetaProveedorIa {
  metadata: MetadataProveedorIa
  className?: string
}

export function EtiquetaProveedorIa({ metadata, className }: PropsEtiquetaProveedorIa) {
  if (!metadata.isFallback) {
    return (
      <span
        className={cn('inline-flex items-center gap-1.5 text-xs text-muted-foreground', className)}
        title={`Respuesta de DeepSeek en ${metadata.latencyMs} ms`}
      >
        <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
        DeepSeek
        {metadata.cacheHit ? <span className="opacity-70">· en caché</span> : null}
      </span>
    )
  }

  const esGemini = metadata.provider === 'gemini'

  return (
    <Badge
      variant="outline"
      className={cn(
        esGemini
          ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
          : 'border-orange-500/40 bg-orange-500/10 text-orange-700 dark:text-orange-400',
        className,
      )}
      title={`Respuesta de respaldo en ${metadata.latencyMs} ms`}
    >
      Respaldo: {esGemini ? 'Gemini' : 'Groq'}
    </Badge>
  )
}
