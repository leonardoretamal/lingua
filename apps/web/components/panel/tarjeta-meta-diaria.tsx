import { XP_POR_MINUTO_META } from '@lingua/config'
import { EstadoExito } from '@lingua/ui/components/estado-exito'
import { TargetIcon } from 'lucide-react'

import { obtenerUsuarioXp, obtenerXpDeHoy } from '@/lib/panel'

import { BarraProgreso } from './barra-progreso'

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

  return (
    <section className="flex h-full flex-col gap-4 rounded-2xl border border-border/70 bg-card/90 p-5 shadow-flotante backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-elevada">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <TargetIcon className="size-5" aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="font-heading text-base leading-snug font-medium">Meta diaria</h2>
          <p className="text-sm text-muted-foreground">Tu objetivo de hoy</p>
        </div>
      </div>
      {progreso >= 1 ? (
        <EstadoExito titulo="¡Meta diaria cumplida!" descripcion="Buen trabajo hoy. Sigue así." />
      ) : (
        <div className="flex flex-col gap-3 py-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-3xl font-semibold">{xpHoy} XP</span>
            <span className="text-sm text-muted-foreground">de {metaXp} XP</span>
          </div>
          <BarraProgreso progreso={progreso} />
          <p className="text-sm text-muted-foreground">Meta: {metaDiariaMinutos} minutos al día</p>
        </div>
      )}
    </section>
  )
}
