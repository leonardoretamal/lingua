import type { EstadoLeccion, ReglaNodo } from '@/lib/panel'
import { esPuntajePerfecto, formatearPuntajePorcentaje } from '@/lib/puntaje-formato'
import { Badge } from '@lingua/ui/components/badge'
import { cn } from '@lingua/ui/lib/utils'
import { BookOpenIcon, CheckIcon, LockIcon, PlayIcon, RotateCcwIcon } from 'lucide-react'
import Link from 'next/link'

interface PropsNodoGramaticaLeccion {
  regla: ReglaNodo
  slug: string
  estado: EstadoLeccion
  puntaje: number | null
}

export function NodoGramaticaLeccion({ regla, slug, estado, puntaje }: PropsNodoGramaticaLeccion) {
  const bloqueada = estado === 'bloqueada'
  const completada = estado === 'completada'
  const actual = estado === 'actual'
  const porcentaje = formatearPuntajePorcentaje(puntaje)
  const esPerfecto = esPuntajePerfecto(puntaje)

  const contenido = (
    <>
      <span
        className={cn(
          'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl',
          completada && 'bg-success text-success-foreground',
          actual && 'bg-primary text-primary-foreground',
          bloqueada && 'bg-muted text-muted-foreground',
          !completada && !actual && !bloqueada && 'bg-periwinkle/12 text-periwinkle',
        )}
        aria-hidden="true"
      >
        {completada ? (
          <CheckIcon className="size-4" />
        ) : bloqueada ? (
          <LockIcon className="size-4" />
        ) : actual ? (
          <PlayIcon className="size-4" />
        ) : (
          <BookOpenIcon className="size-4" />
        )}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-[0.7rem] font-semibold uppercase tracking-wide text-periwinkle">
          Gramática
        </span>
        <span className="truncate text-sm font-medium">{regla.nombre}</span>
        {completada && porcentaje ? (
          <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
            <span>{esPerfecto ? 'Completada' : `Completada · ${porcentaje}`}</span>
            {esPerfecto ? (
              <Badge variant="outline" className="gap-1">
                <CheckIcon className="text-success" aria-hidden="true" />
                {porcentaje}
              </Badge>
            ) : (
              <Badge variant="outline" className="gap-1">
                <RotateCcwIcon aria-hidden="true" />
                Mejorar
              </Badge>
            )}
          </span>
        ) : (
          <span className="line-clamp-2 text-xs text-muted-foreground">{regla.formula}</span>
        )}
      </span>
    </>
  )

  if (bloqueada) {
    return (
      <div
        aria-disabled="true"
        className="flex items-start gap-3 rounded-2xl border border-dashed border-border bg-muted/30 px-3.5 py-2.5 opacity-70"
      >
        {contenido}
      </div>
    )
  }

  return (
    <Link
      href={`/lecciones/${slug}`}
      className={cn(
        'group flex items-start gap-3 rounded-2xl border px-3.5 py-2.5 shadow-flotante transition-all duration-300 hover:-translate-y-0.5 hover:shadow-elevada active:scale-[0.99]',
        actual
          ? 'border-primary/50 bg-primary/5 hover:bg-primary/10'
          : 'border-border/60 bg-card hover:bg-secondary/50',
      )}
    >
      {contenido}
    </Link>
  )
}
