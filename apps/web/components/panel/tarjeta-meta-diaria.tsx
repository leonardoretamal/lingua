import { XP_POR_MINUTO_META } from '@lingua/config'
import { EstadoExito } from '@lingua/ui/components/estado-exito'
import { TarjetaSuperficie } from '@lingua/ui/components/tarjeta-superficie'
import { AnilloProgreso } from '@lingua/ui/components/anillo-progreso'
import { TargetIcon } from 'lucide-react'

import { obtenerUsuarioXp, obtenerXpDeHoy } from '@/lib/panel'

interface PropsTarjetaMetaDiaria {
  usuarioId: string
}

export async function TarjetaMetaDiaria({ usuarioId }: PropsTarjetaMetaDiaria) {
  const [{ metaDiariaMinutos }, xpHoy] = await Promise.all([
    obtenerUsuarioXp(usuarioId),
    obtenerXpDeHoy(usuarioId),
  ])

  const metaXp = metaDiariaMinutos * XP_POR_MINUTO_META
  const progreso = metaXp > 0 ? xpHoy / metaXp : 0
  const porcentaje = Math.round(Math.min(Math.max(progreso, 0), 1) * 100)
  const faltante = Math.max(metaXp - xpHoy, 0)

  return (
    <TarjetaSuperficie className="flex h-full flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/12 text-primary">
          <TargetIcon className="size-5" aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="font-display text-lg leading-snug font-semibold tracking-tight">
            Meta diaria
          </h2>
          <p className="text-sm text-muted-foreground">Tu objetivo de hoy</p>
        </div>
      </div>
      {progreso >= 1 ? (
        <EstadoExito titulo="¡Meta diaria cumplida!" descripcion="Buen trabajo hoy. Sigue así." />
      ) : (
        <div className="flex flex-1 items-center gap-5 py-1">
          <AnilloProgreso valor={porcentaje} tamano={104} grosor={9}>
            <span className="font-display text-2xl leading-none font-semibold">{xpHoy}</span>
            <span className="text-[0.65rem] text-muted-foreground">de {metaXp} XP</span>
          </AnilloProgreso>
          <div className="flex min-w-0 flex-col gap-1.5">
            <p className="text-sm text-muted-foreground">
              Meta: {metaDiariaMinutos} minutos al día
            </p>
            <p className="text-xs text-muted-foreground">Te faltan {faltante} XP para cumplirla.</p>
          </div>
        </div>
      )}
    </TarjetaSuperficie>
  )
}
