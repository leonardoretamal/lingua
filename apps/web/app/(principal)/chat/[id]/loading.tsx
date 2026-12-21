import { Skeleton } from '@lingua/ui/components/skeleton'

export default function CargandoHiloChat() {
  return (
    <div role="status" aria-live="polite" className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-3 w-64" />
      </div>
      <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4">
        <Skeleton className="h-4 w-60" />
        <Skeleton className="h-2 w-full rounded-full" />
      </div>
      <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4">
        <Skeleton className="h-4 w-52" />
        <Skeleton className="h-2 w-full rounded-full" />
      </div>
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-background p-4">
        <Skeleton className="h-16 w-3/4 self-end rounded-2xl" />
        <Skeleton className="h-24 w-4/5 rounded-2xl" />
        <Skeleton className="h-16 w-2/3 self-end rounded-2xl" />
      </div>
      <Skeleton className="h-32 w-full rounded-2xl" />
      <span className="sr-only">Cargando la conversación</span>
    </div>
  )
}
