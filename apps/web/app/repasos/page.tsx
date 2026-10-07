import { LIMITE_REPASOS_SESION } from '@lingua/config'
import { Button } from '@lingua/ui/components/button'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
import { FondoMesh } from '@lingua/ui/components/fondo-mesh'
import { GlassCard } from '@lingua/ui/components/glass-card'
import { Grano } from '@lingua/ui/components/grano'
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
      <div className="relative flex min-h-dvh items-center justify-center overflow-hidden px-6 py-12">
        <FondoMesh />
        <Grano />
        <Revelar className="relative w-full max-w-md">
          <GlassCard className="flex flex-col items-center gap-5 p-6 text-center">
            <span className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
              Repasos
            </span>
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
          </GlassCard>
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
