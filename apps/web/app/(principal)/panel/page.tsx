import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'

import { obtenerSesion } from '@/lib/sesion'

import { TarjetaCargando } from '@/components/panel/tarjeta-cargando'
import { TarjetaGrafica } from '@/components/panel/tarjeta-grafica'
import { TarjetaMetaDiaria } from '@/components/panel/tarjeta-meta-diaria'
import { TarjetaProximaLeccion } from '@/components/panel/tarjeta-proxima-leccion'
import { TarjetaRacha } from '@/components/panel/tarjeta-racha'
import { TarjetaRepasos } from '@/components/panel/tarjeta-repasos'
import { TarjetaXp } from '@/components/panel/tarjeta-xp'

export const metadata: Metadata = {
  title: 'Panel',
}

interface PropsPaginaPanel {
  searchParams: Promise<{ rango?: string }>
}

export default async function PaginaPanel({ searchParams }: PropsPaginaPanel) {
  const { rango } = await searchParams
  const dias = rango === '30' ? 30 : 7
  const sesion = await obtenerSesion()

  if (!sesion) {
    redirect('/iniciar-sesion')
  }

  const usuarioId = sesion.user.id

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Hola, {sesion.user.name}</h1>
        <p className="text-sm text-muted-foreground">Este es tu resumen de hoy.</p>
      </div>
      <section
        aria-label="Resumen de progreso"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        <Suspense fallback={<TarjetaCargando titulo="Racha" />}>
          <TarjetaRacha usuarioId={usuarioId} />
        </Suspense>
        <Suspense fallback={<TarjetaCargando titulo="Experiencia" />}>
          <TarjetaXp usuarioId={usuarioId} />
        </Suspense>
        <Suspense fallback={<TarjetaCargando titulo="Meta diaria" />}>
          <TarjetaMetaDiaria usuarioId={usuarioId} />
        </Suspense>
        <Suspense fallback={<TarjetaCargando titulo="Próxima lección" />}>
          <TarjetaProximaLeccion usuarioId={usuarioId} />
        </Suspense>
        <Suspense fallback={<TarjetaCargando titulo="Repasos" />}>
          <TarjetaRepasos usuarioId={usuarioId} />
        </Suspense>
      </section>
      <Suspense fallback={<TarjetaCargando titulo="Actividad" />}>
        <TarjetaGrafica usuarioId={usuarioId} dias={dias} />
      </Suspense>
    </div>
  )
}
