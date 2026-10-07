import { Badge } from '@lingua/ui/components/badge'
import { Button } from '@lingua/ui/components/button'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
import { FondoMesh } from '@lingua/ui/components/fondo-mesh'
import { GlassCard } from '@lingua/ui/components/glass-card'
import { Grano } from '@lingua/ui/components/grano'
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
        <section className="relative overflow-hidden rounded-3xl border border-border/60 bg-linear-to-br from-primary/12 via-card to-accent/40 p-6 shadow-flotante sm:p-7">
          <FondoMesh className="z-0" />
          <Grano />
          <PatronCoreano className="pointer-events-none absolute -top-10 -right-10 z-0 size-48 text-primary opacity-[0.06]" />
          <div className="relative z-10 flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
                Práctica semanal
              </span>
              {esDomingo ? <Badge variant="gold">Hoy es domingo</Badge> : null}
            </div>
            <h1 className="font-display text-3xl leading-tight font-semibold tracking-tight text-balance">
              Reto semanal
            </h1>
            <p className="max-w-xl text-sm text-muted-foreground">
              Cada semana practicas una regla nueva con 5 oraciones. La IA evalúa si la aplicaste
              bien.
            </p>
          </div>
        </section>
      </Revelar>
      <Revelar retraso={0.08}>
        {reto ? (
          <RetoSemanal retoInicial={reto} />
        ) : (
          <GlassCard className="flex flex-col items-center gap-4 text-center">
            <EstadoVacio
              titulo="Todavía no se desbloquea"
              descripcion="El reto se abre cuando completas tu primera lección con gramática. Así practicas solo reglas que ya aprendiste, paso a paso."
              icono={<LockIcon aria-hidden="true" />}
              accion={
                <Button
                  className="rounded-full active:scale-[0.98]"
                  nativeButton={false}
                  render={<Link href="/panel" />}
                >
                  Ir a mis lecciones
                </Button>
              }
            />
          </GlassCard>
        )}
      </Revelar>
    </div>
  )
}
