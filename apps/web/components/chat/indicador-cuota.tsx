import { TriangleAlertIcon } from 'lucide-react'

import type { CuotaChatLibre } from '@/lib/chat-libre/esquemas'

interface PropsIndicadorCuota {
  cuota: CuotaChatLibre
}

function formatearReinicio(reinicioEn: string, zonaHoraria: string): string {
  try {
    return new Intl.DateTimeFormat('es', {
      timeZone: zonaHoraria,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(new Date(reinicioEn))
  } catch {
    return new Intl.DateTimeFormat('es', {
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(new Date(reinicioEn))
  }
}

export function IndicadorCuota({ cuota }: PropsIndicadorCuota) {
  const porcentajeUsado =
    cuota.limite > 0 ? Math.min(100, Math.round((cuota.usados / cuota.limite) * 100)) : 100
  const reinicio = formatearReinicio(cuota.reinicioEn, cuota.zonaHoraria)

  return (
    <section
      aria-label="Cuota diaria del chat"
      className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-foreground">
          Te quedan {cuota.restantes} de {cuota.limite} mensajes hoy (plan gratuito)
        </p>
        {cuota.restantes === 0 ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-destructive">
            <TriangleAlertIcon className="size-3.5" aria-hidden="true" />
            Sin cupo por hoy
          </span>
        ) : null}
      </div>
      <div
        role="progressbar"
        aria-label="Mensajes usados hoy"
        aria-valuemin={0}
        aria-valuemax={cuota.limite}
        aria-valuenow={cuota.usados}
        className="h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-300"
          style={{ width: `${porcentajeUsado}%` }}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Se reinicia el {reinicio} (hora local de tu perfil).
      </p>
    </section>
  )
}
