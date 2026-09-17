import { Badge } from '@lingua/ui/components/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { AwardIcon, LockIcon } from 'lucide-react'

import type { LogroEstadistica } from '@/lib/progreso'

interface PropsListaLogros {
  logros: LogroEstadistica[]
}

export function ListaLogros({ logros }: PropsListaLogros) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AwardIcon className="size-4 text-chart-1" aria-hidden="true" />
          Logros
        </CardTitle>
        <CardDescription>Se desbloquean al practicar</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-3 sm:grid-cols-2">
          {logros.map((logro) => (
            <li
              key={logro.slug}
              className={`flex items-start gap-3 rounded-lg border p-3 ${
                logro.desbloqueado ? '' : 'opacity-60'
              }`}
            >
              {logro.desbloqueado ? (
                <AwardIcon className="mt-0.5 size-4 shrink-0 text-chart-1" aria-hidden="true" />
              ) : (
                <LockIcon
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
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
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
