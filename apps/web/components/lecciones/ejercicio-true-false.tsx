'use client'

import type { PayloadVerdaderoFalso, ValorVerdaderoFalso } from '@lingua/types'
import { cn } from '@lingua/ui/lib/utils'
import { CheckIcon, ListChecksIcon, XIcon } from 'lucide-react'

interface PropsEjercicioTrueFalse {
  payload: PayloadVerdaderoFalso
  valor: ValorVerdaderoFalso | null
  bloqueado: boolean
  onCambio: (valor: ValorVerdaderoFalso) => void
  /** Se acepta por paridad con los demás ejercicios; este tipo no baraja nada. */
  semilla?: string
}

export function EjercicioTrueFalse({
  payload,
  valor,
  bloqueado,
  onCambio,
}: PropsEjercicioTrueFalse) {
  const respuestas = new Map(
    (valor?.respuestas ?? []).map((respuesta) => [respuesta.id, respuesta.valor]),
  )

  function actualizar(id: string, elegida: boolean) {
    const copia = new Map(respuestas)
    copia.set(id, elegida)

    onCambio({
      tipo: 'verdadero-falso',
      respuestas: payload.afirmaciones.flatMap((afirmacion) => {
        const respuesta = copia.get(afirmacion.id)

        return respuesta === undefined ? [] : [{ id: afirmacion.id, valor: respuesta }]
      }),
    })
  }

  return (
    <div className="mx-auto flex w-full max-w-xl animate-entrada flex-col gap-5">
      <div className="flex flex-col gap-1 text-center">
        <p className="inline-flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <ListChecksIcon className="size-4 text-primary" aria-hidden="true" />
          {payload.instrucciones ?? 'Marca si cada afirmación es verdadera o falsa'}
        </p>
        <p className="text-xs text-muted-foreground">
          Respondidas {respuestas.size} de {payload.afirmaciones.length}
        </p>
      </div>
      {payload.afirmaciones.map((afirmacion, indice) => {
        const elegida = respuestas.get(afirmacion.id)

        return (
          <div
            key={afirmacion.id}
            className="flex flex-col gap-3 rounded-3xl border border-border/60 bg-card/80 p-4 shadow-flotante sm:p-5"
          >
            <p className="text-sm font-medium">
              <span className="mr-2 inline-flex size-6 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                {indice + 1}
              </span>
              {afirmacion.enunciado}
            </p>
            <div
              role="radiogroup"
              aria-label={`Respuesta de la afirmación ${indice + 1}`}
              className="grid grid-cols-2 gap-2.5"
            >
              {[
                { valor: true, etiqueta: 'Verdadero', Icono: CheckIcon },
                { valor: false, etiqueta: 'Falso', Icono: XIcon },
              ].map((opcion) => {
                const seleccionada = elegida === opcion.valor

                return (
                  <button
                    key={opcion.etiqueta}
                    type="button"
                    role="radio"
                    aria-checked={seleccionada}
                    disabled={bloqueado}
                    onClick={() => actualizar(afirmacion.id, opcion.valor)}
                    className={cn(
                      'inline-flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 enabled:hover:-translate-y-0.5 enabled:hover:shadow-flotante enabled:active:scale-[0.98]',
                      seleccionada
                        ? 'border-primary bg-primary/10 text-foreground shadow-flotante ring-2 ring-primary/25'
                        : 'border-border bg-card enabled:hover:border-primary/40',
                      bloqueado && 'opacity-60',
                    )}
                  >
                    <opcion.Icono className="size-4" aria-hidden="true" />
                    <span className="font-medium">{opcion.etiqueta}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}
