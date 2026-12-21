import type { LeccionCompletadaResumen } from '@/lib/lecciones-completadas'
import { esPuntajePerfecto, formatearPuntajePorcentaje } from '@/lib/puntaje-formato'
import { Badge } from '@lingua/ui/components/badge'
import { Button } from '@lingua/ui/components/button'
import { CheckIcon, RotateCcwIcon, TrophyIcon } from 'lucide-react'
import Link from 'next/link'

interface PropsLeccionesCompletadas {
  lecciones: LeccionCompletadaResumen[]
  total: number
}

const FORMATO_FECHA = new Intl.DateTimeFormat('es', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

function formatearFecha(fecha: Date): string {
  return Number.isNaN(fecha.getTime()) ? '' : FORMATO_FECHA.format(fecha)
}

export function LeccionesCompletadas({ lecciones, total }: PropsLeccionesCompletadas) {
  if (lecciones.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border bg-muted/30 px-4 py-6 text-center text-sm text-muted-foreground">
        No hay lecciones completadas en esta página.
      </p>
    )
  }

  return (
    <ul className="flex flex-col gap-3" aria-label={`Lecciones completadas, ${total} en total`}>
      {lecciones.map((leccion) => {
        const porcentaje = formatearPuntajePorcentaje(leccion.puntaje)
        const perfecto = esPuntajePerfecto(leccion.puntaje)
        const esPruebaNivel = leccion.tipo === 'prueba-nivel'
        const esPruebaUnidad = leccion.tipo === 'prueba-unidad'

        return (
          <li
            key={leccion.id}
            className="flex min-w-0 flex-col gap-3 rounded-xl border border-border/70 bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="min-w-0 text-sm font-medium break-words">{leccion.titulo}</h3>
                {esPruebaNivel ? (
                  <Badge variant="gold" className="gap-1">
                    <TrophyIcon aria-hidden="true" />
                    Prueba
                  </Badge>
                ) : null}
                {esPruebaUnidad ? (
                  <Badge variant="periwinkle" className="gap-1">
                    <TrophyIcon aria-hidden="true" />
                    Prueba de unidad
                  </Badge>
                ) : null}
              </div>
              <p className="text-xs break-words text-muted-foreground">
                {`${leccion.unidadTitulo} · Nivel ${leccion.nivelCefr} · ${formatearFecha(leccion.actualizadoEn)}`}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground">Mejor puntaje</span>
                {porcentaje ? (
                  <Badge variant="outline" className="gap-1">
                    {perfecto ? (
                      <CheckIcon className="text-success" aria-hidden="true" />
                    ) : (
                      <RotateCcwIcon aria-hidden="true" />
                    )}
                    {porcentaje}
                    {perfecto ? ' · Perfecto' : ' · Por mejorar'}
                  </Badge>
                ) : (
                  <span className="text-xs text-muted-foreground">Sin puntaje</span>
                )}
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button
                className="min-h-11 rounded-full px-5"
                nativeButton={false}
                render={<Link href={`/lecciones/${leccion.slug}`} />}
              >
                Repetir
              </Button>
              <Button
                variant="outline"
                className="min-h-11 rounded-full"
                nativeButton={false}
                render={<Link href={`/lecciones/${leccion.slug}?revisar=1`} />}
              >
                <RotateCcwIcon aria-hidden="true" />
                Revisar
              </Button>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
