import { LIMITE_REPASOS_SESION } from '@lingua/config'
import { Button } from '@lingua/ui/components/button'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
import { PatronCoreano } from '@lingua/ui/components/patron-coreano'
import { Revelar } from '@lingua/ui/components/revelar'
import { RepeatIcon } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { ReproductorLeccion } from '@/components/lecciones/reproductor-leccion'
import type { LeccionCompleta } from '@/lib/lecciones'
import { obtenerEjerciciosParaRepaso } from '@/lib/progreso'
import { obtenerSesion } from '@/lib/sesion'

export const metadata: Metadata = {
  title: 'Repasos',
}

export default async function PaginaRepasos() {
  const sesion = await obtenerSesion()

  if (!sesion) {
    redirect('/iniciar-sesion')
  }

  const { ejercicios, nivelCefr } = await obtenerEjerciciosParaRepaso(
    sesion.user.id,
    LIMITE_REPASOS_SESION,
  )

  if (ejercicios.length === 0) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-6 py-12">
        <Revelar className="w-full max-w-md">
          <div className="overflow-hidden rounded-3xl border border-border/70 bg-card/90 shadow-flotante backdrop-blur-sm">
            <div className="relative overflow-hidden border-b border-border/70 bg-linear-to-br from-primary/10 via-card to-accent/10 p-6 text-center">
              <PatronCoreano className="pointer-events-none absolute -top-8 -right-8 size-40 opacity-[0.08]" />
              <div className="relative flex flex-col items-center gap-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-primary">
                  Repasos
                </span>
                <p className="text-base font-medium">Tu sesión de repaso</p>
              </div>
            </div>
            <div className="flex flex-col items-center gap-5 p-6">
              <EstadoVacio
                titulo="No tienes repasos pendientes"
                descripcion="Cuando toque repasar tus tarjetas, aparecerán aquí."
                icono={<RepeatIcon aria-hidden="true" />}
              />
              <Button
                className="w-full rounded-full active:scale-[0.98]"
                nativeButton={false}
                render={<Link href="/panel" />}
              >
                Volver al panel
              </Button>
            </div>
          </div>
        </Revelar>
      </div>
    )
  }

  const leccion: LeccionCompleta = {
    id: 'repaso',
    titulo: 'Repaso del día',
    slug: 'repaso',
    dificultad: 1,
    nivelCefr,
    topikLevel: 1,
    unidadTitulo: 'Repaso',
    ejercicios,
    regla: null,
    siguiente: null,
  }

  return <ReproductorLeccion leccion={leccion} modo="repaso" />
}
