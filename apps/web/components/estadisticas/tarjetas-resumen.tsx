import { Revelar } from '@lingua/ui/components/revelar'
import { TarjetaDato } from '@lingua/ui/components/tarjeta-dato'
import { AwardIcon, FlameIcon, RepeatIcon, SparklesIcon, TargetIcon } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import type { EstadisticasUsuario } from '@/lib/progreso'

interface PropsTarjetasResumen {
  estadisticas: EstadisticasUsuario
}

interface FilaResumen {
  etiqueta: string
  valor: string
  icono: LucideIcon
  tono: 'primary' | 'gold' | 'periwinkle' | 'success'
}

export function TarjetasResumen({ estadisticas }: PropsTarjetasResumen) {
  const logrosDesbloqueados = estadisticas.logros.filter((logro) => logro.desbloqueado).length

  const filas: FilaResumen[] = [
    {
      etiqueta: `XP total, nivel ${estadisticas.nivel}`,
      valor: `${estadisticas.totalXp} XP`,
      icono: SparklesIcon,
      tono: 'primary',
    },
    {
      etiqueta: 'Racha actual',
      valor: `${estadisticas.racha} ${estadisticas.racha === 1 ? 'día' : 'días'}`,
      icono: FlameIcon,
      tono: 'gold',
    },
    {
      etiqueta: `Lecciones, precisión ${estadisticas.precisionPromedio}`,
      valor: String(estadisticas.leccionesCompletadas),
      icono: TargetIcon,
      tono: 'success',
    },
    {
      etiqueta: 'Repasos para hoy',
      valor: String(estadisticas.repasosPendientes),
      icono: RepeatIcon,
      tono: 'periwinkle',
    },
    {
      etiqueta: 'Logros desbloqueados',
      valor: `${logrosDesbloqueados} de ${estadisticas.logros.length}`,
      icono: AwardIcon,
      tono: 'gold',
    },
  ]

  return (
    <section
      aria-label="Resumen de estadísticas"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
    >
      {filas.map((fila, indice) => {
        const Icono = fila.icono

        return (
          <Revelar key={fila.etiqueta} retraso={indice * 0.05} className="h-full">
            <TarjetaDato
              icono={<Icono aria-hidden="true" />}
              valor={fila.valor}
              etiqueta={fila.etiqueta}
              tono={fila.tono}
              className="h-full"
            />
          </Revelar>
        )
      })}
    </section>
  )
}
