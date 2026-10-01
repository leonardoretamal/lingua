import { Badge } from '@lingua/ui/components/badge'
import { Revelar } from '@lingua/ui/components/revelar'
import { cn } from '@lingua/ui/lib/utils'
import { AwardIcon, CheckIcon, LockIcon } from 'lucide-react'

import type { LogroEstadistica } from '@/lib/progreso'

interface PropsListaLogros {
  logros: LogroEstadistica[]
}

export function ListaLogros({ logros }: PropsListaLogros) {
  return (
    <section
      aria-label="Logros"
      className="rounded-2xl border border-border/70 bg-card/90 p-5 shadow-flotante backdrop-blur-sm"
    >
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <AwardIcon className="size-5" aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="font-heading text-base leading-snug font-medium">Logros</h2>
          <p className="text-sm text-muted-foreground">Se desbloquean al practicar</p>
        </div>
      </div>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {logros.map((logro, indice) => (
          <li key={logro.slug}>
            <Revelar retraso={indice * 0.05} className="h-full">
              <div
                className={cn(
                  'flex h-full items-start gap-3 rounded-2xl border p-4 transition-all duration-300',
                  logro.desbloqueado
                    ? 'border-success/40 bg-success/5 hover:-translate-y-0.5 hover:shadow-flotante'
                    : 'border-border/70 bg-muted/40',
                )}
              >
                <span
                  className={cn(
                    'flex size-9 shrink-0 items-center justify-center rounded-lg',
                    logro.desbloqueado
                      ? 'bg-success/10 text-success'
                      : 'bg-muted text-muted-foreground',
                  )}
                >
                  {logro.desbloqueado ? (
                    <CheckIcon className="size-4" aria-hidden="true" />
                  ) : (
                    <LockIcon className="size-4" aria-hidden="true" />
                  )}
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">{logro.nombre}</span>
                    {logro.desbloqueado ? (
                      <Badge variant="secondary">Desbloqueado</Badge>
                    ) : (
                      <Badge variant="outline">Bloqueado</Badge>
                    )}
                  </div>
                  {logro.descripcion ? (
                    <span className="text-sm text-muted-foreground">{logro.descripcion}</span>
                  ) : null}
                </div>
              </div>
            </Revelar>
          </li>
        ))}
      </ul>
    </section>
  )
}
