import type { HintEjercicio } from '@lingua/types'
import { LightbulbIcon } from 'lucide-react'
import { cn } from 'cn'

interface HintEjercicioProps {
  hint: HintEjercicio
  className?: string
}

const ESTILOS_TIPO: Record<HintEjercicio['tipo'], string> = {
  pista: 'border-primary/30 bg-primary/5 text-primary',
  explicacion: 'border-border bg-muted/50 text-foreground',
  ejemplo: 'border-success/30 bg-success/5 text-success',
  regla: 'border-warning/30 bg-warning/5 text-foreground',
}

export function HintEjercicio({ hint, className }: HintEjercicioProps) {
  return (
    <div
      className={cn(
        'flex items-start gap-2 rounded-xl border px-3 py-2.5 text-sm',
        ESTILOS_TIPO[hint.tipo],
        className,
      )}
    >
      <LightbulbIcon className="mt-0.5 size-4 shrink-0" />
      <p className="leading-relaxed">{hint.texto}</p>
    </div>
  )
}
