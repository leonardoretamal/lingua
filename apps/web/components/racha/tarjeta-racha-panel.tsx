import { Button } from '@lingua/ui/components/button'
import { TarjetaSuperficie } from '@lingua/ui/components/tarjeta-superficie'
import { FlameIcon, ShieldCheckIcon } from 'lucide-react'
import Link from 'next/link'

import type { ResumenProteccionRacha } from '@/lib/proteccion-racha-esquemas'

interface PropsTarjetaRachaPanel {
  resumen: ResumenProteccionRacha
}

function textoPuntos(puntos: number): string {
  return puntos === 1 ? '1 punto' : `${puntos} puntos`
}

export function TarjetaRachaPanel({ resumen }: PropsTarjetaRachaPanel) {
  const proxima = resumen.proximaMision
  const racha = resumen.racha === 1 ? '1 día' : `${resumen.racha} días`

  return (
    <TarjetaSuperficie className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gold/20 text-gold-foreground dark:text-gold">
            <FlameIcon className="size-5" aria-hidden="true" />
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 className="font-display text-lg leading-snug font-semibold tracking-tight">
              Tu racha
            </h2>
            <p className="text-sm text-muted-foreground">
              Racha actual: <span className="font-medium text-foreground">{racha}</span>
            </p>
          </div>
        </div>
      </div>

      <dl className="grid gap-3 border-t border-border pt-3 text-sm sm:grid-cols-2">
        <div className="flex flex-col gap-0.5">
          <dt className="text-xs text-muted-foreground">Saldo de puntos</dt>
          <dd className="font-medium">{textoPuntos(resumen.puntos)} de protección</dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-xs text-muted-foreground">Próxima misión</dt>
          <dd className="font-medium">
            {proxima
              ? `${proxima.nombre} (+${proxima.puntos} puntos)`
              : 'Todas completas por ahora'}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
        <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheckIcon className="size-4 shrink-0" aria-hidden="true" />
          <span>Un fin de semana completo cuesta {textoPuntos(resumen.costoFinDeSemana)}.</span>
        </div>
        <Button
          variant="outline"
          className="min-h-11 rounded-full"
          nativeButton={false}
          render={<Link href="/estadisticas#racha" />}
        >
          Ver racha y misiones
        </Button>
      </div>
    </TarjetaSuperficie>
  )
}
