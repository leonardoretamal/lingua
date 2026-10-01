import { Badge } from '@lingua/ui/components/badge'
import { buttonVariants } from '@lingua/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { PatronCoreano } from '@lingua/ui/components/patron-coreano'
import { Revelar } from '@lingua/ui/components/revelar'
import { LockIcon } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Temporal } from 'temporal-polyfill'

import { RetoSemanal } from '@/components/reto/reto-semanal'
import { isFeatureEnabled } from '@/lib/feature-flags'
import { obtenerOCrearReto } from '@/lib/reto'
import { obtenerSesion } from '@/lib/sesion'

export const metadata: Metadata = {
  title: 'Reto semanal',
}

export default async function PaginaReto() {
  const sesion = await obtenerSesion()

  if (!sesion) {
    redirect('/iniciar-sesion')
  }

  if (!(await isFeatureEnabled('reto-semanal'))) {
    redirect('/panel')
  }

  const reto = await obtenerOCrearReto(sesion.user.id)
  const esDomingo = Temporal.Now.instant().toZonedDateTimeISO('UTC').dayOfWeek === 7

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <Revelar>
        <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-linear-to-br from-primary/10 via-card to-accent/10 p-6 shadow-flotante">
          <PatronCoreano className="pointer-events-none absolute -top-8 -right-8 size-44 opacity-[0.08]" />
          <div className="relative flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold uppercase tracking-wide text-primary">
                Práctica semanal
              </span>
              {esDomingo ? <Badge variant="secondary">Hoy es domingo</Badge> : null}
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">Reto semanal</h1>
            <p className="max-w-xl text-sm text-muted-foreground">
              Cada semana practicas una regla nueva con 5 oraciones. La IA evalúa si la aplicaste
              bien.
            </p>
          </div>
        </div>
      </Revelar>
      <Revelar retraso={0.08}>
        {reto ? (
          <RetoSemanal retoInicial={reto} />
        ) : (
          <Card className="rounded-2xl border border-border/70 bg-card/90 shadow-flotante ring-0 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <LockIcon className="size-4 text-muted-foreground" aria-hidden="true" />
                Todavía no se desbloquea
              </CardTitle>
              <CardDescription>
                El reto se abre cuando completas tu primera lección con gramática. Así practicas
                solo reglas que ya aprendiste, paso a paso.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/panel" className={buttonVariants()}>
                Ir a mis lecciones
              </Link>
            </CardContent>
          </Card>
        )}
      </Revelar>
    </div>
  )
}
