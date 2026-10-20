import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

import { ReproductorLeccion } from '@/components/lecciones/reproductor-leccion'
import { obtenerLeccionPorSlug } from '@/lib/lecciones'
import { nivelDesbloqueado, obtenerUsuarioXp } from '@/lib/panel'
import {
  leccionCompletada,
  obtenerEjerciciosParaRevision,
  obtenerRepasoIntercalado,
} from '@/lib/progreso'
import { obtenerSesion } from '@/lib/sesion'

export const metadata: Metadata = {
  title: 'Lección',
}

interface PropsPaginaLeccion {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ revisar?: string }>
}

export default async function PaginaLeccion({ params, searchParams }: PropsPaginaLeccion) {
  const sesion = await obtenerSesion()

  if (!sesion) {
    redirect('/iniciar-sesion')
  }

  const { slug } = await params
  const { revisar } = await searchParams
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

  const completada = await leccionCompletada(sesion.user.id, leccion.id)
  const modoRevision = revisar === '1' && completada
  const ejerciciosRevision = modoRevision
    ? await obtenerEjerciciosParaRevision(sesion.user.id, leccion.id)
    : []
  const leccionParaReproducir =
    modoRevision && ejerciciosRevision.length > 0
      ? { ...leccion, ejercicios: ejerciciosRevision }
      : leccion

  // En las lecciones de practica se intercalan un par de tarjetas vencidas
  // para no dejar el repaso solo en /repasos. El cierre y el XP no cambian.
  const repasoIntercalado =
    !modoRevision && (leccion.tipo === 'estandar' || leccion.tipo === 'gramatica')
      ? await obtenerRepasoIntercalado(
          sesion.user.id,
          leccion.ejercicios.map((ejercicio) => ejercicio.id),
          2,
        )
      : []

  return (
    <div className="min-h-dvh bg-background">
      <ReproductorLeccion
        key={`${leccion.slug}-${modoRevision ? 'revision' : 'leccion'}`}
        leccion={leccionParaReproducir}
        modo={modoRevision ? 'revision' : 'leccion'}
        modoProfundo={preferencias.modoGramaticaProfunda}
        repasoIntercalado={repasoIntercalado}
      />
    </div>
  )
}
