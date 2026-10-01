import { Revelar } from '@lingua/ui/components/revelar'
import { AwardIcon, FlameIcon, RepeatIcon, SparklesIcon, TargetIcon } from 'lucide-react'

import type { EstadisticasUsuario } from '@/lib/progreso'

interface PropsTarjetasResumen {
  estadisticas: EstadisticasUsuario
}

export function TarjetasResumen({ estadisticas }: PropsTarjetasResumen) {
  const filas = [
    {
      titulo: 'XP total',
      valor: `${estadisticas.totalXp} XP`,
      detalle: `Nivel ${estadisticas.nivel}`,
      icono: SparklesIcon,
    },
    {
      titulo: 'Racha',
      valor: `${estadisticas.racha} ${estadisticas.racha === 1 ? 'día' : 'días'}`,
      detalle: 'Días seguidos practicando',
      icono: FlameIcon,
    },
    {
      titulo: 'Lecciones completadas',
      valor: String(estadisticas.leccionesCompletadas),
      detalle: `Precisión promedio: ${estadisticas.precisionPromedio}`,
      icono: TargetIcon,
    },
    {
      titulo: 'Repasos pendientes',
      valor: String(estadisticas.repasosPendientes),
      detalle: 'Tarjetas para hoy',
      icono: RepeatIcon,
    },
    {
      titulo: 'Logros',
      valor: `${estadisticas.logros.filter((logro) => logro.desbloqueado).length} de ${estadisticas.logros.length}`,
      detalle: 'Desbloqueados',
      icono: AwardIcon,
    },
  ]

  return (
    <section
      aria-label="Resumen de estadísticas"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
    >
      {filas.map((fila, indice) => (
        <Revelar key={fila.titulo} retraso={indice * 0.05} className="h-full">
          <div className="flex h-full flex-col gap-4 rounded-2xl border border-border/70 bg-card/90 p-5 shadow-flotante backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-elevada">
            <div className="flex items-center gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <fila.icono className="size-5" aria-hidden="true" />
              </span>
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className="text-sm font-medium">{fila.titulo}</p>
                <p className="text-xs text-muted-foreground">{fila.detalle}</p>
              </div>
            </div>
            <p className="text-2xl font-semibold tracking-tight">{fila.valor}</p>
          </div>
        </Revelar>
      ))}
    </section>
  )
}
