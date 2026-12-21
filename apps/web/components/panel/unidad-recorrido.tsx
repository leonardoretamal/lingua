import type { UnidadMapa } from '@/lib/panel'
import { calcularPorcentajeAvance, formatearPorcentaje } from '@/lib/porcentaje-avance'
import { Badge } from '@lingua/ui/components/badge'
import { TarjetaSuperficie } from '@lingua/ui/components/tarjeta-superficie'
import { AnilloProgreso } from '@lingua/ui/components/anillo-progreso'
import { ChevronDownIcon } from 'lucide-react'

import { NodoGramatica } from './nodo-gramatica'
import { NodoGramaticaLeccion } from './nodo-gramatica-leccion'
import { NodoLeccion } from './nodo-leccion'

interface PropsUnidadRecorrido {
  unidad: UnidadMapa
}

export function UnidadRecorrido({ unidad }: PropsUnidadRecorrido) {
  const porcentajeEntero = calcularPorcentajeAvance(unidad.completadas, unidad.total)
  const completa = unidad.total > 0 && unidad.completadas === unidad.total
  const sinLecciones = unidad.total === 0
  const tieneLeccionActual = unidad.lecciones.some((leccion) => leccion.estado === 'actual')

  return (
    <details open={tieneLeccionActual} className="group">
      <summary className="list-none cursor-pointer [&::-webkit-details-marker]:hidden">
        <TarjetaSuperficie className="rounded-3xl p-4">
          <div className="flex items-center gap-3.5">
            {!sinLecciones ? (
              <AnilloProgreso
                valor={porcentajeEntero}
                tamano={56}
                grosor={6}
                etiqueta={`Avance de la unidad ${unidad.titulo}`}
              >
                <span className="font-display text-sm leading-none font-semibold">
                  {formatearPorcentaje(porcentajeEntero)}
                </span>
              </AnilloProgreso>
            ) : null}
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-base leading-snug font-semibold tracking-tight">
                {unidad.titulo}
              </h3>
              {unidad.descripcion ? (
                <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                  {unidad.descripcion}
                </p>
              ) : null}
              {sinLecciones ? (
                <p className="mt-0.5 text-xs text-muted-foreground">Sin lecciones todavía</p>
              ) : null}
            </div>
            {!sinLecciones ? (
              <Badge variant={completa ? 'success' : 'secondary'} className="shrink-0">
                {unidad.completadas} de {unidad.total}
              </Badge>
            ) : null}
            <ChevronDownIcon
              className="size-5 shrink-0 text-muted-foreground transition-transform duration-300 group-open:rotate-180"
              aria-hidden="true"
            />
          </div>
        </TarjetaSuperficie>
      </summary>
      <ol className="mt-3 flex flex-col gap-2.5">
        {unidad.lecciones.map((leccion) =>
          leccion.esGramatica && leccion.regla ? (
            <li key={leccion.id} className="flex flex-col gap-2">
              <NodoGramaticaLeccion
                regla={leccion.regla}
                slug={leccion.slug}
                estado={leccion.estado}
                puntaje={leccion.puntaje}
              />
            </li>
          ) : (
            <li key={leccion.id} className="flex flex-col gap-2">
              <NodoLeccion leccion={leccion} />
              {leccion.regla && !leccion.regla.leccionSlug ? (
                <NodoGramatica regla={leccion.regla} />
              ) : null}
            </li>
          ),
        )}
      </ol>
    </details>
  )
}
