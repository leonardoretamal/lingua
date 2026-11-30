import { LIMITE_REPASOS_SESION } from '@lingua/config'
import { Button } from '@lingua/ui/components/button'
import { Card } from '@lingua/ui/components/card'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
import { Revelar } from '@lingua/ui/components/revelar'
import { RepeatIcon } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { ReproductorLeccion } from '@/components/lecciones/reproductor-leccion'
import { obtenerErroresTextoPendientes } from '@/lib/errores-texto'
import type { LeccionCompleta } from '@/lib/lecciones'
import {
  contarErroresPendientes,
  contarPalabrasDebiles,
  obtenerEjerciciosParaErrores,
  obtenerEjerciciosParaSesion,
} from '@/lib/progreso'
import { obtenerSesion } from '@/lib/sesion'

import { SeccionErrores } from './seccion-errores'
import { SeccionErroresTexto } from './seccion-errores-texto'

export const metadata: Metadata = {
  title: 'Repasos',
}

export default async function PaginaRepasos({
  searchParams,
}: {
  searchParams: Promise<{ sesion?: string; filtro?: string }>
}) {
  const sesion = await obtenerSesion()

  if (!sesion) {
    redirect('/iniciar-sesion')
  }

  const { sesion: sesionElegida, filtro } = await searchParams
  const soloDebiles = filtro === 'debiles'

  if (sesionElegida === 'errores') {
    const { ejercicios, nivelCefr } = await obtenerEjerciciosParaErrores(
      sesion.user.id,
      LIMITE_REPASOS_SESION,
    )

    if (ejercicios.length === 0) {
      redirect('/repasos')
    }

    const leccion: LeccionCompleta = {
      id: 'errores',
      titulo: 'Práctica de errores',
      slug: 'errores',
      dificultad: 1,
      tipo: 'estandar',
      intencion: 'fluidez',
      duracionMinutos: 5,
      nivelCefr,
      topikLevel: 1,
      cursoTitulo: 'Errores',
      unidadTitulo: 'Bandeja de errores',
      ejercicios,
      regla: null,
      siguiente: null,
    }

    return <ReproductorLeccion leccion={leccion} modo="repaso" embebido />
  }

  const [{ ejercicios, nivelCefr }, erroresPendientes, palabrasDebiles, erroresTexto] =
    await Promise.all([
      obtenerEjerciciosParaSesion(sesion.user.id, LIMITE_REPASOS_SESION, soloDebiles),
      contarErroresPendientes(sesion.user.id),
      contarPalabrasDebiles(sesion.user.id),
      obtenerErroresTextoPendientes(sesion.user.id),
    ])

  if (ejercicios.length > 0) {
    const leccion: LeccionCompleta = {
      id: 'repaso',
      titulo: 'Repaso del día',
      slug: 'repaso',
      dificultad: 1,
      tipo: 'estandar',
      intencion: 'fluidez',
      duracionMinutos: 5,
      nivelCefr,
      topikLevel: 1,
      cursoTitulo: 'Repaso',
      unidadTitulo: 'Repaso',
      ejercicios,
      regla: null,
      siguiente: null,
    }

    return <ReproductorLeccion leccion={leccion} modo="repaso" embebido />
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <Revelar>
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold tracking-wide text-primary uppercase">
            Repasos
          </span>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Repaso del día
          </h1>
          <p className="text-sm text-muted-foreground">
            Practica las tarjetas que tocan hoy y refuerza los errores pendientes.
          </p>
        </div>
      </Revelar>
      <Revelar retraso={0.06}>
        <div className="flex flex-col gap-4">
          {ejercicios.length === 0 ? (
            <Card className="flex flex-col items-center gap-5 rounded-xl border-border p-6 text-center shadow-sm ring-0">
              <EstadoVacio
                titulo={
                  soloDebiles ? 'No tienes vocabulario débil' : 'No tienes repasos pendientes'
                }
                descripcion={
                  soloDebiles
                    ? 'Las palabras que falles aparecerán aquí para practicarlas aparte.'
                    : 'Cuando toque repasar tus tarjetas, aparecerán aquí.'
                }
                icono={<RepeatIcon aria-hidden="true" />}
              />
              {palabrasDebiles > 0 ? (
                <Button
                  variant="outline"
                  className="min-h-11 w-full rounded-full active:scale-[0.98]"
                  nativeButton={false}
                  render={<Link href="/repasos?filtro=debiles&sesion=repaso" />}
                >
                  Practicar solo vocabulario débil ({palabrasDebiles})
                </Button>
              ) : null}
              <Button
                className="min-h-11 w-full rounded-full active:scale-[0.98]"
                nativeButton={false}
                render={<Link href="/panel" />}
              >
                Volver al panel
              </Button>
            </Card>
          ) : (
            <Card className="flex flex-col items-center gap-5 rounded-xl border-border p-6 text-center shadow-sm ring-0">
              <span className="text-xs font-semibold tracking-wide text-primary uppercase">
                Repasos
              </span>
              <h2 className="font-display text-2xl leading-tight font-semibold tracking-tight">
                ¿Qué quieres practicar?
              </h2>
              <p className="text-sm text-balance text-muted-foreground">
                Tienes {ejercicios.length} tarjetas listas para repasar. También puedes practicar
                tus errores pendientes.
              </p>
              <Button
                className="min-h-11 w-full rounded-full active:scale-[0.98]"
                nativeButton={false}
                render={<Link href="/repasos?sesion=repaso" />}
              >
                Empezar repaso del día
              </Button>
            </Card>
          )}
          {erroresPendientes > 0 ? <SeccionErrores total={erroresPendientes} /> : null}
          <SeccionErroresTexto errores={erroresTexto} />
        </div>
      </Revelar>
    </div>
  )
}
