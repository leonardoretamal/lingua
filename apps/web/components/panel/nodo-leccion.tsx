import type { NodoLeccion as NodoLeccionDatos } from '@/lib/panel'
import { Badge } from '@lingua/ui/components/badge'
import { cn } from '@lingua/ui/lib/utils'
import { CheckIcon, LockIcon, PlayIcon, TrophyIcon } from 'lucide-react'
import Link from 'next/link'

interface PropsNodoLeccion {
  leccion: NodoLeccionDatos
}

export function NodoLeccion({ leccion }: PropsNodoLeccion) {
  const bloqueada = leccion.estado === 'bloqueada'
  const completada = leccion.estado === 'completada'
  const actual = leccion.estado === 'actual'
  const esPrueba = leccion.esPruebaNivel

  const circulo = (
    <span
      className={cn(
        'relative z-10 flex size-14 shrink-0 items-center justify-center rounded-full border-2 shadow-sm transition-transform duration-300 group-hover:scale-105',
        completada && 'border-success bg-success text-success-foreground',
        actual &&
          !esPrueba &&
          'border-primary bg-primary text-primary-foreground ring-4 ring-primary/20',
        actual &&
          esPrueba &&
          'border-warning bg-warning text-warning-foreground ring-4 ring-warning/20',
        bloqueada && 'border-border bg-muted text-muted-foreground',
      )}
      aria-hidden="true"
    >
      {actual ? (
        <span
          className={cn(
            'animate-latido absolute inset-0 rounded-full',
            esPrueba ? 'bg-warning/40' : 'bg-primary/40',
          )}
        />
      ) : null}
      <span className="relative flex items-center justify-center">
        {completada ? (
          <CheckIcon className="size-6" />
        ) : bloqueada ? (
          <LockIcon className="size-5" />
        ) : esPrueba ? (
          <TrophyIcon className="size-6" />
        ) : (
          <PlayIcon className="size-6" />
        )}
      </span>
    </span>
  )

  const etiqueta = (
    <span className="flex min-w-0 flex-col">
      <span className="flex items-center gap-2">
        <span className={cn('truncate text-sm', actual ? 'font-semibold' : 'font-medium')}>
          {leccion.titulo}
        </span>
        {esPrueba ? (
          <Badge variant="outline" className="shrink-0 border-warning/40 text-warning">
            Prueba
          </Badge>
        ) : null}
      </span>
      <span className="text-xs text-muted-foreground">
        {completada
          ? `Completada${leccion.puntaje !== null ? ` · ${leccion.puntaje} de 100` : ''}`
          : actual
            ? esPrueba
              ? 'Demuestra lo aprendido en el nivel'
              : 'Continuar aquí'
            : 'Se desbloquea al avanzar'}
      </span>
    </span>
  )

  if (bloqueada) {
    return (
      <div
        aria-disabled="true"
        className="flex items-center gap-3 rounded-2xl border border-dashed border-border bg-muted/30 px-3 py-3 opacity-70"
      >
        {circulo}
        {etiqueta}
      </div>
    )
  }

  return (
    <Link
      href={`/lecciones/${leccion.slug}`}
      className={cn(
        'group flex items-center gap-3 rounded-2xl border px-3 py-3 shadow-flotante backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-elevada active:scale-[0.99]',
        actual
          ? esPrueba
            ? 'border-warning/40 bg-warning/10 hover:bg-warning/15'
            : 'border-primary/50 bg-primary/5 hover:bg-primary/10'
          : 'border-border/70 bg-card/90 hover:bg-secondary/60',
      )}
    >
      {circulo}
      {etiqueta}
    </Link>
  )
}
