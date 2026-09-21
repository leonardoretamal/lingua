import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

import { ReproductorLeccion } from '@/components/lecciones/reproductor-leccion'
import { obtenerLeccionPorSlug } from '@/lib/lecciones'
import { obtenerUsuarioXp } from '@/lib/panel'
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
  const [leccion, preferencias] = await Promise.all([
    obtenerLeccionPorSlug(slug),
    obtenerUsuarioXp(sesion.user.id),
  ])

  if (!leccion) {
    notFound()
  }

  return (
    <ReproductorLeccion
      key={leccion.slug}
      leccion={leccion}
      modoProfundo={preferencias.modoGramaticaProfunda}
    />
  )
}
