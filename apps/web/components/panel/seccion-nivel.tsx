import type { NivelMapa } from '@/lib/panel'
import { calcularPorcentajeAvance, formatearPorcentaje } from '@/lib/porcentaje-avance'
import { Badge } from '@lingua/ui/components/badge'
import { TarjetaSuperficie } from '@lingua/ui/components/tarjeta-superficie'
import { AnilloProgreso } from '@lingua/ui/components/anillo-progreso'
import { cn } from '@lingua/ui/lib/utils'
import { CheckIcon, ChevronDownIcon, ClockIcon, LockIcon, PlayIcon } from 'lucide-react'

import { UnidadRecorrido } from './unidad-recorrido'

interface PropsSeccionNivel {
  nivel: NivelMapa
}

const ETIQUETA_ESTADO: Record<NivelMapa['estado'], string> = {
  actual: 'En curso',
  completado: 'Completado',
  disponible: 'Disponible',
  bloqueado: 'Bloqueado',
}

function IconoEstado({ nivel }: { nivel: NivelMapa }) {
  if (nivel.estado === 'completado') {
    return <CheckIcon aria-hidden="true" />
  }

  if (nivel.estado === 'actual') {
    return <PlayIcon aria-hidden="true" />
  }

  if (nivel.esFuturo) {
    return <ClockIcon aria-hidden="true" />
  }

  return <LockIcon aria-hidden="true" />
}

function varianteBadge(nivel: NivelMapa) {
  if (nivel.esFuturo) {
    return 'ghost' as const
  }

  if (nivel.estado === 'completado') {
    return 'success' as const
  }

  if (nivel.estado === 'actual') {
    return 'default' as const
  }

  return 'outline' as const
}

export function SeccionNivel({ nivel }: PropsSeccionNivel) {
  const porcentajeEntero = calcularPorcentajeAvance(
    nivel.leccionesCompletadas,
    nivel.leccionesTotales,
  )
  const esActual = nivel.estado === 'actual'
  const esCompletado = nivel.estado === 'completado'
  const sinContenido = nivel.esFuturo || nivel.unidades.length === 0
  const muestraConteo = !sinContenido && nivel.leccionesTotales > 0

  return (
    <details open={esActual} className="group">
      <summary className="list-none cursor-pointer [&::-webkit-details-marker]:hidden">
        <TarjetaSuperficie
          className={cn(
            'transition-all duration-300 hover:-translate-y-0.5 hover:shadow-elevada',
            esActual && 'border-primary/60 shadow-glow',
            esCompletado && 'border-success/50',
          )}
        >
          <div className="flex items-center gap-4">
            <AnilloProgreso
              valor={porcentajeEntero}
              tamano={64}
              grosor={7}
              etiqueta={`Avance del nivel ${nivel.nivelCefr}`}
            >
              <span
                className={cn(
                  'font-display text-lg leading-none font-semibold',
                  esActual && 'text-primary',
                  !esActual && !esCompletado && 'text-muted-foreground',
                )}
              >
                {nivel.nivelCefr}
              </span>
            </AnilloProgreso>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <h2 className="font-display text-lg leading-tight font-semibold tracking-tight">
                  {nivel.titulo}
                </h2>
                <Badge variant={varianteBadge(nivel)} className="shrink-0 gap-1">
                  <IconoEstado nivel={nivel} />
                  {nivel.esFuturo ? 'Próximamente' : ETIQUETA_ESTADO[nivel.estado]}
                </Badge>
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-1 text-xs text-muted-foreground">
                {muestraConteo ? (
                  <>
                    <span>
                      {nivel.leccionesCompletadas} de {nivel.leccionesTotales} lecciones
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatearPorcentaje(porcentajeEntero)}</span>
                  </>
                ) : (
                  'Sin contenido todavía'
                )}
              </p>
            </div>
            <ChevronDownIcon
              className="size-5 shrink-0 text-muted-foreground transition-transform duration-300 group-open:rotate-180"
              aria-hidden="true"
            />
          </div>
        </TarjetaSuperficie>
      </summary>
      <div className="mt-3 flex flex-col gap-4 pl-0.5">
        {sinContenido ? (
          <p className="rounded-3xl border border-dashed border-border bg-muted/20 px-4 py-6 text-center text-sm text-muted-foreground">
            {nivel.esFuturo
              ? 'Este nivel estará disponible pronto. Vas a poder recorrerlo desde acá.'
              : 'Todavía no hay unidades en este nivel.'}
          </p>
        ) : (
          nivel.unidades.map((unidad) => <UnidadRecorrido key={unidad.id} unidad={unidad} />)
        )}
      </div>
    </details>
  )
}
