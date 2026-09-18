import type { NodoLeccion } from '@/lib/panel'
import { Badge } from '@lingua/ui/components/badge'
import { cn } from '@lingua/ui/lib/utils'
import { CheckIcon, LockIcon, PlayIcon, TrophyIcon } from 'lucide-react'
import Link from 'next/link'

interface PropsNodoLeccion {
  leccion: NodoLeccion
}

export function NodoLeccion({ leccion }: PropsNodoLeccion) {
  const bloqueada = leccion.estado === 'bloqueada'
  const completada = leccion.estado === 'completada'
  const esPrueba = leccion.esPruebaNivel

  const contenido = (
    <>
      <span
        className={cn(
          'flex size-12 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
          completada
            ? 'border-success bg-success/15 text-success'
            : leccion.estado === 'actual'
              ? 'border-primary bg-primary text-primary-foreground shadow-md'
              : 'border-border bg-muted text-muted-foreground',
          esPrueba &&
            !bloqueada &&
            !completada &&
            'border-amber-500 bg-amber-500/15 text-amber-600',
        )}
        aria-hidden="true"
      >
        {completada ? (
          <CheckIcon className="size-5" />
        ) : bloqueada ? (
          <LockIcon className="size-4" />
        ) : esPrueba ? (
          <TrophyIcon className="size-5" />
        ) : (
          <PlayIcon className="size-4" />
        )}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-medium">{leccion.titulo}</span>
          {esPrueba ? (
            <Badge variant="outline" className="border-amber-500/40 text-amber-600">
              Prueba de nivel
            </Badge>
          ) : null}
        </span>
        <span className="text-xs text-muted-foreground">
          {leccion.estado === 'completada'
            ? `Completada${leccion.puntaje !== null ? ` · ${leccion.puntaje} de 100` : ''}`
            : leccion.estado === 'actual'
              ? 'Continuar aquí'
              : 'Se desbloquea al avanzar'}
        </span>
      </span>
    </>
  )

  if (bloqueada) {
    return (
      <div
        aria-disabled="true"
        className="flex items-center gap-3 rounded-xl border bg-muted/40 px-4 py-3 opacity-70"
      >
        {contenido}
      </div>
    )
  }

  return (
    <Link
      href={`/lecciones/${leccion.slug}`}
      className={cn(
        'flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors',
        leccion.estado === 'actual'
          ? 'border-primary/40 bg-primary/5 hover:bg-primary/10'
          : 'hover:bg-secondary/60',
      )}
    >
      {contenido}
    </Link>
  )
}
