import type { NivelMapa } from '@/lib/panel'
import { Badge } from '@lingua/ui/components/badge'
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
    return <CheckIcon className="size-3.5" aria-hidden="true" />
  }

  if (nivel.estado === 'actual') {
    return <PlayIcon className="size-3.5" aria-hidden="true" />
  }

  if (nivel.esFuturo) {
    return <ClockIcon className="size-3.5" aria-hidden="true" />
  }

  return <LockIcon className="size-3.5" aria-hidden="true" />
}

export function SeccionNivel({ nivel }: PropsSeccionNivel) {
  const porcentaje =
    nivel.leccionesTotales > 0 ? nivel.leccionesCompletadas / nivel.leccionesTotales : 0
  const esActual = nivel.estado === 'actual'
  const esCompletado = nivel.estado === 'completado'

  return (
    <details open={esActual} className="group">
      <summary className="list-none cursor-pointer [&::-webkit-details-marker]:hidden">
        <div
          className={cn(
            'rounded-2xl border-2 bg-card/90 p-4 shadow-flotante backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-elevada',
            esActual && 'border-primary',
            esCompletado && 'border-success/50',
            !esActual && !esCompletado && 'border-border',
          )}
        >
          <div className="flex items-center gap-3">
            <span
              className={cn(
                'relative flex size-12 shrink-0 items-center justify-center rounded-2xl text-sm font-bold',
                esActual && 'bg-primary text-primary-foreground',
                esCompletado && 'bg-success text-success-foreground',
                !esActual && !esCompletado && 'bg-muted text-muted-foreground',
              )}
            >
              {esActual ? (
                <span
                  className="animate-latido absolute inset-0 rounded-2xl bg-primary/40"
                  aria-hidden="true"
                />
              ) : null}
              <span className="relative">{nivel.nivelCefr}</span>
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-semibold">{nivel.titulo}</span>
                <Badge
                  variant="outline"
                  className={cn(
                    'shrink-0 gap-1',
                    esActual && 'border-primary/40 text-primary',
                    esCompletado && 'border-success/40 text-success',
                  )}
                >
                  <IconoEstado nivel={nivel} />
                  {nivel.esFuturo ? 'Próximamente' : ETIQUETA_ESTADO[nivel.estado]}
                </Badge>
              </div>
              <div className="mt-1.5 flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all duration-500 ease-out',
                      esCompletado ? 'bg-success' : 'bg-primary',
                    )}
                    style={{ width: `${Math.round(porcentaje * 100)}%` }}
                  />
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {nivel.esFuturo
                    ? 'Sin contenido todavía'
                    : `${nivel.leccionesCompletadas} de ${nivel.leccionesTotales} lecciones`}
                </span>
              </div>
            </div>
            <ChevronDownIcon
              className="size-5 shrink-0 text-muted-foreground transition-transform duration-300 group-open:rotate-180"
              aria-hidden="true"
            />
          </div>
        </div>
      </summary>
      <div className="mt-3 flex flex-col gap-5 pl-1 pr-0.5">
        {nivel.esFuturo ? (
          <p className="rounded-2xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
            Este nivel estará disponible pronto. Vas a poder recorrerlo desde acá.
          </p>
        ) : nivel.unidades.length === 0 ? (
          <p className="rounded-2xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
            Todavía no hay unidades en este nivel.
          </p>
        ) : (
          nivel.unidades.map((unidad) => <UnidadRecorrido key={unidad.id} unidad={unidad} />)
        )}
      </div>
    </details>
  )
}
