import { Button } from '@lingua/ui/components/button'
import { Card } from '@lingua/ui/components/card'
import { Revelar } from '@lingua/ui/components/revelar'
import { EncabezadoSeccion } from '@lingua/ui/components/encabezado-seccion'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
import { BarChart3Icon, BookOpenIcon } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { BotonCompartir } from '@/components/estadisticas/boton-compartir'
import { LeccionesCompletadas } from '@/components/estadisticas/lecciones-completadas'
import { ListaLogros } from '@/components/estadisticas/lista-logros'
import { TarjetaCongeladas } from '@/components/estadisticas/tarjeta-congeladas'
import { TarjetasResumen } from '@/components/estadisticas/tarjetas-resumen'
import { GraficaXp } from '@/components/panel/grafica-xp'
import { TarjetaMetaDiaria } from '@/components/panel/tarjeta-meta-diaria'
import { SeccionRacha } from '@/components/racha/seccion-racha'
import { isFeatureEnabled } from '@/lib/feature-flags'
import {
  LECCIONES_COMPLETADAS_POR_PAGINA,
  obtenerLeccionesCompletadas,
} from '@/lib/lecciones-completadas'
import { obtenerResumenProteccionRacha, obtenerUsuarioXp, obtenerXpPorDia } from '@/lib/panel'
import { obtenerEstadisticas } from '@/lib/progreso'
import { obtenerSesion } from '@/lib/sesion'

export const metadata: Metadata = {
  title: 'Estadísticas',
}

interface PropsPaginaEstadisticas {
  searchParams: Promise<{ pagina?: string }>
}

export default async function PaginaEstadisticas({ searchParams }: PropsPaginaEstadisticas) {
  const sesion = await obtenerSesion()

  if (!sesion) {
    redirect('/iniciar-sesion')
  }

  const parametros = await searchParams
  const paginaCruda = Number.parseInt(parametros.pagina ?? '1', 10)
  const paginaSolicitada = Number.isSafeInteger(paginaCruda)
    ? Math.min(Math.max(1, paginaCruda), 10_000)
    : 1
  const limiteLecciones = LECCIONES_COMPLETADAS_POR_PAGINA

  const [
    estadisticas,
    xpPorDia,
    preferencias,
    resumenProteccion,
    puedeCompartir,
    primeraPaginaLecciones,
  ] = await Promise.all([
    obtenerEstadisticas(sesion.user.id),
    obtenerXpPorDia(sesion.user.id, 30),
    obtenerUsuarioXp(sesion.user.id),
    obtenerResumenProteccionRacha(sesion.user.id),
    isFeatureEnabled('compartir-progreso'),
    obtenerLeccionesCompletadas(sesion.user.id, {
      limite: limiteLecciones,
      desplazamiento: (paginaSolicitada - 1) * limiteLecciones,
    }),
  ])

  const totalPaginasLecciones = Math.max(
    1,
    Math.ceil(primeraPaginaLecciones.total / limiteLecciones),
  )
  const paginaLecciones = Math.min(paginaSolicitada, totalPaginasLecciones)
  const leccionesCompletadas =
    paginaLecciones === paginaSolicitada
      ? primeraPaginaLecciones
      : await obtenerLeccionesCompletadas(sesion.user.id, {
          limite: limiteLecciones,
          desplazamiento: (paginaLecciones - 1) * limiteLecciones,
        })
  const totalLecciones = leccionesCompletadas.total
  const inicioLecciones = totalLecciones === 0 ? 0 : (paginaLecciones - 1) * limiteLecciones + 1
  const finLecciones =
    totalLecciones === 0 ? 0 : Math.min(paginaLecciones * limiteLecciones, totalLecciones)

  const totalXp = xpPorDia.reduce((total, dia) => total + dia.xp, 0)
  const hayActividad = xpPorDia.length > 0 && totalXp > 0

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <Revelar>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold tracking-wide text-primary uppercase">
              Tu progreso
            </span>
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Estadísticas
            </h1>
            <p className="text-sm text-muted-foreground">Tu progreso de los últimos 30 días.</p>
          </div>
          {puedeCompartir ? <BotonCompartir /> : null}
        </div>
      </Revelar>

      <TarjetasResumen estadisticas={estadisticas} />

      <section aria-label="Detalle de progreso" className="grid gap-4 sm:grid-cols-2">
        <Revelar retraso={0.05} className="h-full">
          <TarjetaMetaDiaria usuarioId={sesion.user.id} />
        </Revelar>
        <Revelar retraso={0.1} className="h-full">
          <TarjetaCongeladas congeladas={preferencias.rachasCongeladas} />
        </Revelar>
      </section>

      <Revelar retraso={0.12}>
        <SeccionRacha resumen={resumenProteccion} />
      </Revelar>

      <Revelar retraso={0.15}>
        <Card className="flex flex-col gap-4 rounded-xl border-border p-5 shadow-sm ring-0">
          <EncabezadoSeccion
            kicker="Actividad"
            titulo="XP por día"
            descripcion="Actividad de los últimos 30 días."
          />
          {hayActividad ? (
            <GraficaXp datos={xpPorDia} />
          ) : (
            <EstadoVacio
              titulo="Aún no hay actividad"
              descripcion="Completa una lección para ver tu XP aquí."
              icono={<BarChart3Icon aria-hidden="true" />}
            />
          )}
        </Card>
      </Revelar>

      <Revelar retraso={0.2}>
        <Card className="flex flex-col gap-4 rounded-xl border-border p-5 shadow-sm ring-0">
          <EncabezadoSeccion
            kicker="Historial"
            titulo="Lecciones completadas"
            descripcion="Tu mejor puntaje en cada lección. Puedes repetir cualquiera para mejorarlo."
          />
          {totalLecciones === 0 ? (
            <EstadoVacio
              titulo="Aún no has completado lecciones"
              descripcion="Cuando termines tu primera lección, va a aparecer aquí con su mejor puntaje."
              icono={<BookOpenIcon aria-hidden="true" />}
              accion={
                <Button
                  className="min-h-11 rounded-full px-6"
                  nativeButton={false}
                  render={<Link href="/panel" />}
                >
                  Ir al panel
                </Button>
              }
            />
          ) : (
            <>
              <LeccionesCompletadas
                lecciones={leccionesCompletadas.lecciones}
                total={totalLecciones}
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">
                  Mostrando {inicioLecciones} a {finLecciones} de {totalLecciones}
                </p>
                <nav
                  className="flex flex-wrap items-center gap-2"
                  aria-label="Paginación de lecciones completadas"
                >
                  {paginaLecciones > 1 ? (
                    <Button
                      variant="outline"
                      className="min-h-11 rounded-full"
                      nativeButton={false}
                      render={<Link href={`/estadisticas?pagina=${paginaLecciones - 1}`} />}
                    >
                      Anterior
                    </Button>
                  ) : (
                    <Button variant="outline" className="min-h-11 rounded-full" disabled>
                      Anterior
                    </Button>
                  )}
                  <span className="text-xs font-medium text-muted-foreground" aria-current="page">
                    Página {paginaLecciones} de {totalPaginasLecciones}
                  </span>
                  {paginaLecciones < totalPaginasLecciones ? (
                    <Button
                      variant="outline"
                      className="min-h-11 rounded-full"
                      nativeButton={false}
                      render={<Link href={`/estadisticas?pagina=${paginaLecciones + 1}`} />}
                    >
                      Siguiente
                    </Button>
                  ) : (
                    <Button variant="outline" className="min-h-11 rounded-full" disabled>
                      Siguiente
                    </Button>
                  )}
                </nav>
              </div>
            </>
          )}
        </Card>
      </Revelar>

      <ListaLogros logros={estadisticas.logros} />
    </div>
  )
}
