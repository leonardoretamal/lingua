import { Skeleton } from '@lingua/ui/components/skeleton'

export default function CargandoChat() {
  return (
    <div role="status" aria-live="polite" className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-3.5 w-full max-w-lg" />
      </div>
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
        <Skeleton className="h-4 w-64" />
        <Skeleton className="h-2 w-full rounded-full" />
        <Skeleton className="h-3 w-52" />
      </div>
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
        <Skeleton className="h-5 w-44" />
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-11 w-full rounded-xl" />
        <Skeleton className="h-11 w-40 rounded-xl" />
      </div>
      <span className="sr-only">Cargando el chat</span>
    </div>
  )
}
