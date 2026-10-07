import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

import { FondoMesh } from '@lingua/ui/components/fondo-mesh'

import { ReproductorLeccion } from '@/components/lecciones/reproductor-leccion'
import { obtenerLeccionPorSlug } from '@/lib/lecciones'
import { nivelDesbloqueado, obtenerUsuarioXp } from '@/lib/panel'
import { obtenerSesion } from '@/lib/sesion'

export const metadata: Metadata = {
  title: 'Lección',
}

interface PropsPaginaLeccion {
  params: Promise<{ slug: string }>
}

export default async function PaginaLeccion({ params }: PropsPaginaLeccion) {
  const sesion = await obtenerSesion()

  if (!sesion) {
    redirect('/iniciar-sesion')
  }

  const { slug } = await params
  const leccion = await obtenerLeccionPorSlug(slug)

  if (!leccion) {
    notFound()
  }

  // El bloqueo por nivel tambien se comprueba aqui para que no se pueda abrir
  // por URL una leccion de un nivel lejano (el servidor lo valida al guardar).
  const [preferencias, accesible] = await Promise.all([
    obtenerUsuarioXp(sesion.user.id),
    nivelDesbloqueado(sesion.user.id, leccion.nivelCefr),
  ])

  if (!accesible) {
    redirect('/panel')
  }

  return (
    <div className="relative isolate min-h-dvh bg-background">
      <FondoMesh />
      <ReproductorLeccion
        key={leccion.slug}
        leccion={leccion}
        modoProfundo={preferencias.modoGramaticaProfunda}
      />
    </div>
  )
}
