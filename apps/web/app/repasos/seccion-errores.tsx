import { Button } from '@lingua/ui/components/button'
import { Card } from '@lingua/ui/components/card'
import { CircleXIcon } from 'lucide-react'
import Link from 'next/link'

interface PropsSeccionErrores {
  total: number
}

// Bandeja de errores de /repasos. El conteo sale de las entradas sin resolver
// de la bandeja y "Practicar errores" arma la sesion con esos ejercicios: al
// acertar, cada entrada queda resuelta.
export function SeccionErrores({ total }: PropsSeccionErrores) {
  return (
    <Card className="flex flex-col items-center gap-5 rounded-xl border-border p-6 text-center shadow-sm ring-0">
      <span
        className="grid size-14 place-items-center rounded-xl border border-border bg-muted text-muted-foreground [&_svg]:size-6"
        aria-hidden="true"
      >
        <CircleXIcon />
      </span>
      <div className="flex flex-col gap-1.5">
        <p className="text-lg leading-tight font-semibold tracking-tight">Errores pendientes</p>
        <p className="max-w-sm text-sm text-balance text-muted-foreground">
          {total === 1
            ? 'Tienes 1 ejercicio para reforzar. Si lo aciertas, sale de tu bandeja.'
            : `Tienes ${total} ejercicios para reforzar. Si los aciertas, salen de tu bandeja.`}
        </p>
      </div>
      <Button
        className="w-full rounded-full active:scale-[0.98]"
        nativeButton={false}
        render={<Link href="/repasos?sesion=errores" />}
      >
        Practicar errores
      </Button>
    </Card>
  )
}
