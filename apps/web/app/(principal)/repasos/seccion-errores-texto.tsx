import { Card } from '@lingua/ui/components/card'
import { PenLineIcon } from 'lucide-react'

import type { ErrorTextoPendiente } from '@/lib/errores-texto'

import { ListaErroresTexto } from './lista-errores-texto'

interface PropsSeccionErroresTexto {
  errores: ErrorTextoPendiente[]
}

// Errores de respuestas abiertas, como las del reto. No tienen ejercicio que
// practicar, asi que se cierran a mano desde aqui.
export function SeccionErroresTexto({ errores }: PropsSeccionErroresTexto) {
  if (errores.length === 0) {
    return null
  }

  return (
    <Card className="flex flex-col gap-4 rounded-xl border-border p-6 shadow-sm ring-0">
      <div className="flex items-center gap-3">
        <span
          className="grid size-12 shrink-0 place-items-center rounded-xl border border-border bg-muted text-muted-foreground [&_svg]:size-5"
          aria-hidden="true"
        >
          <PenLineIcon />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="font-display text-lg leading-tight font-semibold tracking-tight">
            Errores del reto
          </h2>
          <p className="text-sm text-muted-foreground">
            {errores.length === 1
              ? 'Tienes 1 respuesta para repasar.'
              : `Tienes ${errores.length} respuestas para repasar.`}
          </p>
        </div>
      </div>
      <ListaErroresTexto errores={errores} />
    </Card>
  )
}
