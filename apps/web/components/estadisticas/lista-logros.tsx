import { Badge } from '@lingua/ui/components/badge'
import { GlassCard } from '@lingua/ui/components/glass-card'
import { Revelar } from '@lingua/ui/components/revelar'
import { SectionHeading } from '@lingua/ui/components/section-heading'
import { Estrella } from '@lingua/ui/components/stickers'
import { cn } from '@lingua/ui/lib/utils'
import { LockIcon } from 'lucide-react'

import type { LogroEstadistica } from '@/lib/progreso'

interface PropsListaLogros {
  logros: LogroEstadistica[]
}

export function ListaLogros({ logros }: PropsListaLogros) {
  const desbloqueados = logros.filter((logro) => logro.desbloqueado).length

  return (
    <GlassCard className="flex flex-col gap-5">
      <SectionHeading
        kicker="Progreso"
        titulo="Logros"
        descripcion="Se desbloquean al practicar."
        accion={
          <Badge variant="gold">
            {desbloqueados} de {logros.length}
          </Badge>
        }
      />
      <ul className="grid gap-3 sm:grid-cols-2">
        {logros.map((logro, indice) => (
          <li key={logro.slug}>
            <Revelar retraso={indice * 0.05} className="h-full">
              <div
                className={cn(
                  'flex h-full items-start gap-3 rounded-2xl border p-4 transition-all duration-300',
                  logro.desbloqueado
                    ? 'border-gold/40 bg-gold/10 hover:-translate-y-0.5 hover:shadow-flotante'
                    : 'border-border/60 bg-muted/40',
                )}
              >
                <span
                  className={cn(
                    'flex size-9 shrink-0 items-center justify-center rounded-xl',
                    logro.desbloqueado
                      ? 'bg-gold/20 text-gold-foreground dark:text-gold'
                      : 'bg-muted text-muted-foreground',
                  )}
                >
                  {logro.desbloqueado ? (
                    <Estrella className="size-4" />
                  ) : (
                    <LockIcon className="size-4" aria-hidden="true" />
                  )}
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">{logro.nombre}</span>
                    {logro.desbloqueado ? (
                      <Badge variant="success">Desbloqueado</Badge>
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
    </GlassCard>
  )
}
