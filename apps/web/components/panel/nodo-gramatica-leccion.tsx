import type { EstadoLeccion, ReglaNodo } from '@/lib/panel'
import { cn } from '@lingua/ui/lib/utils'
import { BookOpenIcon, CheckIcon, LockIcon, PlayIcon } from 'lucide-react'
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

  const contenido = (
    <>
      <span
        className={cn(
          'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl',
          completada
            ? 'bg-success text-success-foreground'
            : actual
              ? 'bg-primary text-primary-foreground'
              : 'bg-secondary text-secondary-foreground',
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
        <span className="text-[0.7rem] font-medium uppercase tracking-wide text-muted-foreground">
          Gramática
        </span>
        <span className="truncate text-sm font-medium">{regla.nombre}</span>
        <span className="line-clamp-2 text-xs text-muted-foreground">
          {completada && puntaje !== null ? `Completada · ${puntaje} de 100` : regla.formula}
        </span>
      </span>
    </>
  )

  if (bloqueada) {
    return (
      <div
        aria-disabled="true"
        className="flex items-start gap-3 rounded-2xl border border-dashed border-border bg-muted/30 px-3 py-2.5 opacity-70"
      >
        {contenido}
      </div>
    )
  }

  return (
    <Link
      href={`/lecciones/${slug}`}
      className={cn(
        'group flex items-start gap-3 rounded-2xl border px-3 py-2.5 shadow-flotante backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-elevada active:scale-[0.99]',
        actual
          ? 'border-primary/50 bg-primary/5 hover:bg-primary/10'
          : 'border-border/70 bg-card/90 hover:bg-secondary/60',
      )}
    >
      {contenido}
    </Link>
  )
}
