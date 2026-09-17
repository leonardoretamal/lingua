'use client'

import type { PayloadTestMixto, ValorTest } from '@lingua/types'
import { Input } from '@lingua/ui/components/input'
import { cn } from '@lingua/ui/lib/utils'

interface PropsEjercicioTestMixto {
  payload: PayloadTestMixto
  valor: ValorTest | null
  bloqueado: boolean
  onCambio: (valor: ValorTest) => void
}

export function EjercicioTestMixto({
  payload,
  valor,
  bloqueado,
  onCambio,
}: PropsEjercicioTestMixto) {
  const respuestas = new Map(
    (valor?.respuestas ?? []).map((respuesta) => [respuesta.preguntaId, respuesta.respuesta]),
  )

  function actualizar(preguntaId: string, respuesta: string) {
    const copia = new Map(respuestas)
    copia.set(preguntaId, respuesta)

    onCambio({
      tipo: 'test',
      respuestas: payload.preguntas.map((pregunta) => ({
        preguntaId: pregunta.id,
        respuesta: copia.get(pregunta.id) ?? '',
      })),
    })
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <p className="text-center text-sm text-muted-foreground">
        {payload.instrucciones ?? 'Responde todas las preguntas del test'}
      </p>
      {payload.preguntas.map((pregunta, indice) => (
        <div key={pregunta.id} className="flex flex-col gap-3 rounded-lg border p-4">
          <p className="text-sm font-medium">
            {indice + 1}. {pregunta.enunciado}
          </p>
          {pregunta.tipo === 'elegir' ? (
            <div
              role="radiogroup"
              aria-label={`Opciones de la pregunta ${indice + 1}`}
              className="flex flex-col gap-2"
            >
              {(pregunta.opciones ?? []).map((opcion) => {
                const seleccionada = respuestas.get(pregunta.id) === opcion

                return (
                  <button
                    key={opcion}
                    type="button"
                    role="radio"
                    aria-checked={seleccionada}
                    disabled={bloqueado}
                    onClick={() => actualizar(pregunta.id, opcion)}
                    className={cn(
                      'rounded-lg border px-4 py-2 text-left text-sm transition-colors',
                      seleccionada
                        ? 'border-primary bg-primary/10 text-foreground'
                        : 'border-border hover:bg-secondary/60',
                      bloqueado && 'opacity-60',
                    )}
                  >
                    {opcion}
                  </button>
                )
              })}
            </div>
          ) : (
            <Input
              value={respuestas.get(pregunta.id) ?? ''}
              disabled={bloqueado}
              placeholder="Escribe tu respuesta"
              aria-label={`Respuesta de la pregunta ${indice + 1}`}
              onChange={(evento) => actualizar(pregunta.id, evento.target.value)}
            />
          )}
        </div>
      ))}
    </div>
  )
}
