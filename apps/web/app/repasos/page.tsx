import { LIMITE_REPASOS_SESION } from '@lingua/config'
import { Button } from '@lingua/ui/components/button'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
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
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6">
        <EstadoVacio
          titulo="No tienes repasos pendientes"
          descripcion="Cuando toque repasar tus tarjetas, aparecerán aquí."
          icono={<RepeatIcon aria-hidden="true" />}
        />
        <Button nativeButton={false} render={<Link href="/panel" />}>
          Volver al panel
        </Button>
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
