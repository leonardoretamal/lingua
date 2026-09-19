import { Badge } from '@lingua/ui/components/badge'
import type { Metadata } from 'next'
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
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Reto semanal</h1>
        {esDomingo ? <Badge variant="secondary">Hoy es domingo</Badge> : null}
      </div>
      <p className="text-sm text-muted-foreground">
        Cada semana practicas una regla nueva con 5 oraciones. La IA evalúa si la aplicaste bien.
      </p>
      <RetoSemanal retoInicial={reto} />
    </div>
  )
}
