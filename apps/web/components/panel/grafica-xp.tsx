'use client'

import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  LinearScale,
  Tooltip,
  type ChartOptions,
} from 'chart.js'
import { Bar } from 'react-chartjs-2'

import type { XpPorDia } from '@/lib/panel'

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip)

interface PropsGraficaXp {
  datos: XpPorDia[]
}

export function GraficaXp({ datos }: PropsGraficaXp) {
  const etiquetas = datos.map((dia) => {
    const partes = dia.fecha.split('-')
    return partes.length === 3 ? `${partes[2]}/${partes[1]}` : dia.fecha
  })

  const opciones: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      x: { grid: { display: false } },
      y: { beginAtZero: true, ticks: { precision: 0 } },
    },
  }

  return (
    <div className="h-64">
      <Bar
        data={{
          labels: etiquetas,
          datasets: [
            {
              label: 'XP',
              data: datos.map((dia) => dia.xp),
              backgroundColor: 'rgba(59, 130, 246, 0.7)',
              borderRadius: 6,
            },
          ],
        }}
        options={opciones}
      />
    </div>
  )
}
