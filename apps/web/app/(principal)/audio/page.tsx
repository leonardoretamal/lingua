import { Button } from '@lingua/ui/components/button'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
import { FondoMesh } from '@lingua/ui/components/fondo-mesh'
import { GlassCard } from '@lingua/ui/components/glass-card'
import { Grano } from '@lingua/ui/components/grano'
import { PatronCoreano } from '@lingua/ui/components/patron-coreano'
import { Revelar } from '@lingua/ui/components/revelar'
import { HeadphonesIcon } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { ReproductorAudio } from '@/components/audio/reproductor-audio'
import { obtenerFrasesDeLeccion } from '@/lib/audio-frases'
import { isFeatureEnabled } from '@/lib/feature-flags'
import { obtenerMapaCurso } from '@/lib/panel'
import { obtenerSesion } from '@/lib/sesion'

export const metadata: Metadata = {
  title: 'Modo audio',
}

interface PropsPaginaAudio {
  searchParams: Promise<{ leccion?: string }>
}

export default async function PaginaAudio({ searchParams }: PropsPaginaAudio) {
  const sesion = await obtenerSesion()

  if (!sesion) {
    redirect('/iniciar-sesion')
  }

  if (!(await isFeatureEnabled('modo-audio'))) {
    redirect('/panel')
  }

  const mapa = await obtenerMapaCurso(sesion.user.id)

  if (!mapa) {
    redirect('/iniciar-sesion')
  }

  const disponibles = mapa.unidades
    .flatMap((unidad) => unidad.lecciones)
    .filter((leccion) => !leccion.esPruebaNivel && leccion.estado !== 'bloqueada')

  const parametros = await searchParams
  const slug =
    disponibles.find((leccion) => leccion.slug === parametros.leccion)?.slug ?? disponibles[0]?.slug

  const leccion = slug ? await obtenerFrasesDeLeccion(slug) : null

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <Revelar>
        <section className="relative overflow-hidden rounded-3xl border border-border/60 bg-linear-to-br from-primary/12 via-card to-accent/40 p-6 shadow-flotante sm:p-7">
          <FondoMesh className="z-0" />
          <Grano />
          <PatronCoreano className="pointer-events-none absolute -top-10 -right-10 z-0 size-48 text-primary opacity-[0.06]" />
          <div className="relative z-10 flex flex-col gap-1.5">
            <span className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
              Modo audio
            </span>
            <h1 className="font-display text-3xl leading-tight font-semibold tracking-tight text-balance">
              Escucha y practica
            </h1>
            <p className="max-w-xl text-sm text-muted-foreground">
              Escucha las frases de una lección en bucle, ideal para practicar sin mirar la
              pantalla.
            </p>
          </div>
        </section>
      </Revelar>
      {disponibles.length > 0 ? (
        <Revelar retraso={0.06}>
          <GlassCard className="p-4">
            <div className="flex flex-wrap gap-2">
              {disponibles.map((opcion) => (
                <Button
                  key={opcion.slug}
                  nativeButton={false}
                  variant={opcion.slug === slug ? 'default' : 'outline'}
                  size="sm"
                  className="rounded-full active:scale-[0.98]"
                  render={<Link href={`/audio?leccion=${opcion.slug}`} />}
                >
                  {opcion.titulo}
                </Button>
              ))}
            </div>
          </GlassCard>
        </Revelar>
      ) : null}
      <Revelar retraso={0.12}>
        {leccion && slug && leccion.frases.length > 0 ? (
          <ReproductorAudio titulo={leccion.titulo} leccionSlug={slug} frases={leccion.frases} />
        ) : (
          <GlassCard className="flex flex-col items-center gap-4 text-center">
            <EstadoVacio
              titulo="Sin frases disponibles"
              descripcion="Completa tus primeras lecciones para escuchar sus frases aquí."
              icono={<HeadphonesIcon aria-hidden="true" />}
              accion={
                <Button
                  className="rounded-full active:scale-[0.98]"
                  nativeButton={false}
                  render={<Link href="/panel" />}
                >
                  Volver al panel
                </Button>
              }
            />
          </GlassCard>
        )}
      </Revelar>
    </div>
  )
}
