import { Logo } from '@lingua/ui/components/logo'
import { Skeleton } from '@lingua/ui/components/skeleton'

function BloqueTarjeta({ lineas = 3 }: { lineas?: number }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
      <Skeleton className="h-5 w-16 rounded-full" />
      <Skeleton className="h-5 w-3/4" />
      {Array.from({ length: lineas }).map((_, indice) => (
        <Skeleton key={indice} className={indice === lineas - 1 ? 'h-3 w-1/2' : 'h-3 w-full'} />
      ))}
    </div>
  )
}

export function EsqueletoArranque() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6"
    >
      <Logo className="scale-110" />
      <div className="flex w-full max-w-xs flex-col items-center gap-3">
        <Skeleton className="h-3.5 w-3/4 rounded-full" />
        <Skeleton className="h-3.5 w-1/2 rounded-full" />
      </div>
      <p className="text-sm text-muted-foreground">Preparando tu estudio</p>
    </div>
  )
}

export function EsqueletoContenido() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-3.5 w-full max-w-md" />
      </div>
      <Skeleton className="h-14 w-full rounded-2xl" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, indice) => (
          <BloqueTarjeta key={indice} />
        ))}
      </div>
      <span className="sr-only">Cargando contenido</span>
    </div>
  )
}

export function EsqueletoPanel() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-3.5 w-full max-w-lg" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, indice) => (
          <BloqueTarjeta key={indice} lineas={2} />
        ))}
      </div>
      {Array.from({ length: 2 }).map((_, indice) => (
        <div
          key={indice}
          className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4"
        >
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3 w-16" />
          </div>
          <div className="flex flex-wrap gap-3">
            {Array.from({ length: 6 }).map((_, nodo) => (
              <Skeleton key={nodo} className="size-12 rounded-full" />
            ))}
          </div>
        </div>
      ))}
      <span className="sr-only">Cargando el panel</span>
    </div>
  )
}

export function EsqueletoGramatica() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-3.5 w-full max-w-md" />
        <div className="flex gap-2">
          <Skeleton className="h-6 w-32 rounded-full" />
          <Skeleton className="h-6 w-36 rounded-full" />
        </div>
      </div>
      <Skeleton className="h-28 w-full rounded-2xl" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, indice) => (
          <BloqueTarjeta key={indice} />
        ))}
      </div>
      <div className="flex items-center justify-center gap-2">
        <Skeleton className="h-9 w-9 rounded-xl" />
        <Skeleton className="h-9 w-24 rounded-xl" />
        <Skeleton className="h-9 w-9 rounded-xl" />
      </div>
      <span className="sr-only">Cargando la gramática</span>
    </div>
  )
}

export function EsqueletoEstadisticas() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-8 w-56" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, indice) => (
          <BloqueTarjeta key={indice} lineas={2} />
        ))}
      </div>
      <Skeleton className="h-64 w-full rounded-2xl" />
      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, indice) => (
          <BloqueTarjeta key={indice} lineas={2} />
        ))}
      </div>
      <span className="sr-only">Cargando las estadísticas</span>
    </div>
  )
}
