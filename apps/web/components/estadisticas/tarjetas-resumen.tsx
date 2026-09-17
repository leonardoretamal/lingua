import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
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
      color: 'text-chart-3',
    },
    {
      titulo: 'Racha',
      valor: `${estadisticas.racha} ${estadisticas.racha === 1 ? 'día' : 'días'}`,
      detalle: 'Días seguidos practicando',
      icono: FlameIcon,
      color: 'text-chart-4',
    },
    {
      titulo: 'Lecciones completadas',
      valor: String(estadisticas.leccionesCompletadas),
      detalle: `Precisión promedio: ${estadisticas.precisionPromedio}`,
      icono: TargetIcon,
      color: 'text-chart-2',
    },
    {
      titulo: 'Repasos pendientes',
      valor: String(estadisticas.repasosPendientes),
      detalle: 'Tarjetas para hoy',
      icono: RepeatIcon,
      color: 'text-chart-5',
    },
    {
      titulo: 'Logros',
      valor: `${estadisticas.logros.filter((logro) => logro.desbloqueado).length} de ${estadisticas.logros.length}`,
      detalle: 'Desbloqueados',
      icono: AwardIcon,
      color: 'text-chart-1',
    },
  ]

  return (
    <section
      aria-label="Resumen de estadísticas"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
    >
      {filas.map((fila) => (
        <Card key={fila.titulo}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <fila.icono className={`size-4 ${fila.color}`} aria-hidden="true" />
              {fila.titulo}
            </CardTitle>
            <CardDescription>{fila.detalle}</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{fila.valor}</p>
          </CardContent>
        </Card>
      ))}
    </section>
  )
}
