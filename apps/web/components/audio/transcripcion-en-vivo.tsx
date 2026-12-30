'use client'

import { cn } from '@lingua/ui/lib/utils'

import { romanizar } from '@/lib/voz/romanizacion'

interface PropsTranscripcionEnVivo {
  texto: string
  etiqueta?: string
  className?: string
}

export function TranscripcionEnVivo({
  texto,
  etiqueta = 'Lo que dices',
  className,
}: PropsTranscripcionEnVivo) {
  const limpio = texto.trim()

  if (limpio.length === 0) {
    return null
  }

  const romanizado = romanizar(limpio)

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={cn(
        'flex w-full flex-col gap-0.5 rounded-2xl border border-border bg-card px-3.5 py-2.5 text-left',
        className,
      )}
    >
      <span className="text-xs font-medium text-muted-foreground">{etiqueta}</span>
      <span className="font-sans text-base font-medium break-words text-foreground">{limpio}</span>
      {romanizado !== limpio ? (
        <span className="text-xs break-words text-muted-foreground">{romanizado}</span>
      ) : null}
    </div>
  )
}

interface PropsPreparacionVoz {
  estado: string
  progreso: number | null
  className?: string
}

export function PreparacionVoz({ estado, progreso, className }: PropsPreparacionVoz) {
  if (estado !== 'cargando') {
    return null
  }

  const porcentaje = Math.round(Math.min(1, Math.max(0, progreso ?? 0)) * 100)

  return (
    <p
      role="status"
      aria-live="polite"
      className={cn('text-center text-xs text-muted-foreground', className)}
    >
      Preparando el reconocimiento en tu dispositivo... {porcentaje}%. La primera vez descarga el
      modelo y queda guardado para la próxima.
    </p>
  )
}
