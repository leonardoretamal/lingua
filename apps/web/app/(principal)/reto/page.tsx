import { Badge } from '@lingua/ui/components/badge'
import { Button } from '@lingua/ui/components/button'
import { Card } from '@lingua/ui/components/card'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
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

function nombreRespuestas(formato: 'palabras' | 'frases' | 'oraciones' | undefined): string {
  if (formato === 'palabras') {
    return 'palabras'
  }

  if (formato === 'frases') {
    return 'frases cortas'
  }

  if (formato === 'oraciones') {
    return 'oraciones'
  }

  return 'respuestas'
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
  const respuestas = nombreRespuestas(reto?.formato)

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <Revelar>
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold tracking-wide text-primary uppercase">
              Práctica semanal
            </span>
            {esDomingo ? <Badge variant="gold">Hoy es domingo</Badge> : null}
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Reto semanal
          </h1>
          <p className="text-sm text-muted-foreground">
            Cada semana practicas una regla nueva con 5 {respuestas}. La IA evalúa si la aplicaste
            bien.
          </p>
        </div>
      </Revelar>
      <Revelar retraso={0.08}>
        {reto ? (
          <RetoSemanal retoInicial={reto} />
        ) : (
          <Card className="flex flex-col items-center gap-4 rounded-xl border-border p-5 text-center shadow-sm ring-0">
            <EstadoVacio
              titulo="Todavía no se desbloquea"
              descripcion="El reto se abre cuando completas tu primera lección con gramática. Así practicas solo reglas que ya aprendiste, paso a paso."
              icono={<LockIcon aria-hidden="true" />}
              accion={
                <Button
                  className="min-h-11 rounded-full active:scale-[0.98]"
                  nativeButton={false}
                  render={<Link href="/panel" />}
                >
                  Ir a mis lecciones
                </Button>
              }
            />
          </Card>
        )}
      </Revelar>
    </div>
  )
}
