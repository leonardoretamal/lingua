'use client'

import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  LinearScale,
  Tooltip,
  type ChartOptions,
} from 'chart.js'
import { useEffect, useState } from 'react'
import { Bar } from 'react-chartjs-2'

import type { XpPorDia } from '@/lib/panel'

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip)

interface PropsGraficaXp {
  datos: XpPorDia[]
}

interface ColoresGrafica {
  barra: string
  barraActiva: string
  grilla: string
  eje: string
  tooltipFondo: string
  tooltipTexto: string
  tooltipBorde: string
}

// Los colores de chart.js no resuelven `var(--token)` porque el lienzo no hace
// sustitucion de variables CSS. Se leen los tokens reales del documento y se
// reacciona al cambio de tema con un MutationObserver sobre la clase de <html>.
function leerColores(): ColoresGrafica {
  const estilos = getComputedStyle(document.documentElement)
  const token = (nombre: string) => estilos.getPropertyValue(`--${nombre}`).trim()

  return {
    barra: `hsl(${token('chart-1')} / 0.72)`,
    barraActiva: `hsl(${token('chart-1')})`,
    grilla: `hsl(${token('border')} / 0.6)`,
    eje: `hsl(${token('muted-foreground')})`,
    tooltipFondo: `hsl(${token('popover')})`,
    tooltipTexto: `hsl(${token('popover-foreground')})`,
    tooltipBorde: `hsl(${token('border')})`,
  }
}

export function GraficaXp({ datos }: PropsGraficaXp) {
  const [colores, setColores] = useState<ColoresGrafica | null>(null)

  useEffect(() => {
    const actualizar = () => setColores(leerColores())

    actualizar()
    const observador = new MutationObserver(actualizar)
    observador.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

    return () => observador.disconnect()
  }, [])

  const etiquetas = datos.map((dia) => {
    const partes = dia.fecha.split('-')
    return partes.length === 3 ? `${partes[2]}/${partes[1]}` : dia.fecha
  })

  if (!colores) {
    return <div className="h-64 animate-shimmer rounded-2xl bg-muted" aria-hidden="true" />
  }

  const opciones: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: colores.tooltipFondo,
        titleColor: colores.tooltipTexto,
        bodyColor: colores.tooltipTexto,
        borderColor: colores.tooltipBorde,
        borderWidth: 1,
        padding: 10,
        displayColors: false,
        callbacks: {
          label: (item) => `${item.parsed.y} XP`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { color: colores.grilla },
        ticks: { color: colores.eje, maxRotation: 0, autoSkipPadding: 12 },
      },
      y: {
        beginAtZero: true,
        grid: { color: colores.grilla },
        border: { display: false },
        ticks: { color: colores.eje, precision: 0 },
      },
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
              backgroundColor: colores.barra,
              hoverBackgroundColor: colores.barraActiva,
              borderColor: colores.barraActiva,
              borderWidth: 0,
              borderRadius: 8,
              maxBarThickness: 22,
            },
          ],
        }}
        options={opciones}
      />
    </div>
  )
}
