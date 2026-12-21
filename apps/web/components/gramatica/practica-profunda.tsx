'use client'

import { Button } from '@lingua/ui/components/button'
import { Card } from '@lingua/ui/components/card'
import { AnilloProgreso } from '@lingua/ui/components/anillo-progreso'
import { cn } from '@lingua/ui/lib/utils'
import {
  CheckCircle2Icon,
  CircleXIcon,
  RotateCcwIcon,
  SparklesIcon,
  TriangleAlertIcon,
} from 'lucide-react'
import Link from 'next/link'
import { useCallback, useState } from 'react'

import { useAccionAsincrona } from '@/hooks/use-accion-asincrona'
import { enviarPracticaProfunda } from '@/lib/gramatica-profunda-cliente'
import type { PreguntaPublicaProfunda } from '@/lib/gramatica-profunda-preguntas'
import type { RespuestaPracticaProfunda } from '@/lib/gramatica-profunda-esquemas'

interface PropsPracticaProfunda {
  slug: string
  nombre: string
  formula: string
  preguntas: PreguntaPublicaProfunda[]
}

export function PracticaProfunda({ slug, nombre, formula, preguntas }: PropsPracticaProfunda) {
  const [respuestas, setRespuestas] = useState<Record<string, number>>({})
  const [resultado, setResultado] = useState<RespuestaPracticaProfunda | null>(null)

  const evaluar = useAccionAsincrona(
    useCallback(async () => {
      const lista = preguntas.map((pregunta) => ({
        preguntaId: pregunta.id,
        indice: respuestas[pregunta.id] ?? 0,
      }))
      const respuesta = await enviarPracticaProfunda(slug, lista)
      setResultado(respuesta)
    }, [preguntas, respuestas, slug]),
  )

  const respondidas = preguntas.filter((pregunta) => respuestas[pregunta.id] !== undefined).length
  const completo = respondidas === preguntas.length

  function seleccionar(preguntaId: string, indice: number) {
    setRespuestas((actuales) => ({ ...actuales, [preguntaId]: indice }))
  }

  function reintentar() {
    setRespuestas({})
    setResultado(null)
  }

  function enviar() {
    if (!completo || evaluar.cargando || resultado) {
      return
    }

    void evaluar.ejecutar()
  }

  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        <header className="flex flex-col gap-3">
          <Button
            variant="outline"
            size="sm"
            className="min-h-11 w-fit rounded-full"
            nativeButton={false}
            render={<Link href="/gramatica" />}
          >
            Volver a gramática
          </Button>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold tracking-wide text-primary uppercase">
              Gramática profunda
            </span>
            <h1 className="font-display text-2xl leading-tight font-bold tracking-tight sm:text-3xl">
              Práctica profunda: {nombre}
            </h1>
            <p className="text-sm text-muted-foreground">
              Elige la traducción correcta de cada ejemplo avanzado. Necesitas 60 o más para ganar
              XP la primera vez que practicas esta regla.
            </p>
          </div>
          <p className="w-fit rounded-xl border border-primary/20 bg-primary/5 px-3 py-2 font-mono text-sm text-foreground">
            {formula}
          </p>
        </header>

        {resultado ? (
          <ResultadoPractica resultado={resultado} onReintentar={reintentar} />
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground" aria-live="polite">
                {respondidas} de {preguntas.length} preguntas respondidas
              </span>
              {completo ? (
                <span className="text-xs font-medium text-success">Listo para evaluar</span>
              ) : null}
            </div>

            {evaluar.error ? (
              <div
                role="alert"
                className="flex flex-wrap items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
              >
                <TriangleAlertIcon className="size-4 shrink-0" aria-hidden="true" />
                <span>No se pudo evaluar la práctica. Intenta de nuevo.</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-11 rounded-full"
                  onClick={() => void evaluar.ejecutar()}
                >
                  Reintentar
                </Button>
              </div>
            ) : null}

            <div className="flex flex-col gap-4">
              {preguntas.map((pregunta, indice) => {
                const elegida = respuestas[pregunta.id]
                const idGrupo = `pregunta-profunda-${pregunta.id}`

                return (
                  <Card
                    key={pregunta.id}
                    className="rounded-2xl border-border p-4 shadow-sm ring-0 sm:p-5"
                  >
                    <fieldset className="flex flex-col gap-3" disabled={evaluar.cargando}>
                      <legend className="sr-only">
                        Pregunta {indice + 1} de {preguntas.length}: elige la traducción de{' '}
                        {pregunta.coreano}
                      </legend>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                          Pregunta {indice + 1} de {preguntas.length}
                        </span>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="font-sans text-xl leading-snug font-semibold">
                          {pregunta.coreano}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {pregunta.romanizacion}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">¿Qué significa?</p>
                      <div className="flex flex-col gap-2">
                        {pregunta.opciones.map((opcion, indiceOpcion) => {
                          const marcada = elegida === indiceOpcion
                          const idOpcion = `${idGrupo}-${indiceOpcion}`

                          return (
                            <label
                              key={idOpcion}
                              className="relative flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-border bg-background px-3 py-2.5 text-sm transition-colors has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-70"
                            >
                              <input
                                type="radio"
                                name={idGrupo}
                                value={indiceOpcion}
                                checked={marcada}
                                onChange={() => seleccionar(pregunta.id, indiceOpcion)}
                                disabled={evaluar.cargando}
                                className="peer sr-only"
                              />
                              <span
                                aria-hidden="true"
                                className={cn(
                                  'grid size-5 shrink-0 place-items-center rounded-full border border-input transition-colors peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/45',
                                  marcada
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : '',
                                )}
                              >
                                {marcada ? (
                                  <span className="size-2 rounded-full bg-current" />
                                ) : null}
                              </span>
                              <span className="min-w-0 break-words">{opcion}</span>
                              <span
                                aria-hidden="true"
                                className="absolute inset-0 rounded-xl peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/45 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background"
                              />
                            </label>
                          )
                        })}
                      </div>
                    </fieldset>
                  </Card>
                )
              })}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs text-muted-foreground">
                {completo
                  ? 'Todas las preguntas tienen respuesta.'
                  : 'Responde todas las preguntas para evaluar.'}
              </span>
              <Button
                type="button"
                className="min-h-11 w-full rounded-full sm:w-auto"
                disabled={!completo || evaluar.cargando}
                onClick={enviar}
              >
                <SparklesIcon aria-hidden="true" />
                {evaluar.cargando ? 'Evaluando...' : 'Evaluar práctica'}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function ResultadoPractica({
  resultado,
  onReintentar,
}: {
  resultado: RespuestaPracticaProfunda
  onReintentar: () => void
}) {
  const aprobado = resultado.puntaje >= 60

  return (
    <div className="flex flex-col gap-5">
      <Card className="rounded-2xl border-border p-4 shadow-sm ring-0 sm:p-5">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <AnilloProgreso
              valor={resultado.puntaje}
              tamano={88}
              grosor={8}
              etiqueta="de 100"
              className="shrink-0"
            >
              <span className="font-display text-xl leading-none font-semibold tracking-tight">
                {resultado.puntaje}
              </span>
            </AnilloProgreso>
            <div className="flex min-w-0 flex-col gap-1">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 text-sm font-medium',
                  aprobado ? 'text-success' : 'text-warning',
                )}
              >
                {aprobado ? (
                  <CheckCircle2Icon className="size-4" aria-hidden="true" />
                ) : (
                  <TriangleAlertIcon className="size-4" aria-hidden="true" />
                )}
                {aprobado ? 'Práctica aprobada' : 'Sigue practicando'}
              </span>
              <span className="text-sm text-muted-foreground">
                {resultado.correctas} de {resultado.total} respuestas correctas
              </span>
              <span className="text-sm text-muted-foreground">
                {resultado.xpGanado > 0
                  ? `Ganaste ${resultado.xpGanado} XP.`
                  : resultado.xpYaOtorgado
                    ? 'Ya tenías el XP de esta regla.'
                    : 'Con 60 o más ganas XP la primera vez.'}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <BadgeDato etiqueta="XP total" valor={resultado.xpTotal} />
            <BadgeDato etiqueta="Nivel" valor={resultado.nivel} />
            <BadgeDato etiqueta="Racha" valor={resultado.racha} />
          </div>
          {resultado.logros.length > 0 ? (
            <div className="flex flex-col gap-1.5 rounded-xl border border-gold/30 bg-gold/10 p-3">
              <span className="text-xs font-semibold tracking-wide text-foreground uppercase">
                Logros desbloqueados
              </span>
              <ul className="flex flex-col gap-1 text-sm">
                {resultado.logros.map((logro) => (
                  <li key={logro.slug}>
                    {logro.nombre}
                    {logro.descripcion ? `: ${logro.descripcion}` : ''}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </Card>

      <div className="flex flex-col gap-3">
        <h2 className="font-display text-lg leading-snug font-semibold tracking-tight">
          Detalle de tus respuestas
        </h2>
        <ul className="flex flex-col gap-3">
          {resultado.detalle.map((item, indice) => (
            <li
              key={item.preguntaId}
              className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Pregunta {indice + 1}
                  </span>
                  <span className="font-sans text-lg leading-snug font-semibold">
                    {item.coreano}
                  </span>
                  <span className="text-xs text-muted-foreground">{item.romanizacion}</span>
                </div>
                <span
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1 text-xs font-medium',
                    item.correcta ? 'text-success' : 'text-warning',
                  )}
                >
                  {item.correcta ? (
                    <CheckCircle2Icon className="size-3.5" aria-hidden="true" />
                  ) : (
                    <CircleXIcon className="size-3.5" aria-hidden="true" />
                  )}
                  {item.correcta ? 'Correcta' : 'Revisar'}
                </span>
              </div>
              <p className="text-sm">
                <span className="text-muted-foreground">Tu respuesta: </span>
                {item.elegida ?? 'Sin respuesta'}
              </p>
              {!item.correcta ? (
                <p className="text-sm">
                  <span className="text-muted-foreground">Respuesta correcta: </span>
                  {item.traduccion}
                </p>
              ) : null}
              <p className="text-sm text-muted-foreground">{item.explicacion}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full rounded-full sm:w-auto"
          onClick={onReintentar}
        >
          <RotateCcwIcon aria-hidden="true" />
          Reintentar
        </Button>
        <Button
          className="min-h-11 w-full rounded-full sm:w-auto"
          nativeButton={false}
          render={<Link href="/gramatica" />}
        >
          Volver a gramática
        </Button>
      </div>
    </div>
  )
}

function BadgeDato({ etiqueta, valor }: { etiqueta: string; valor: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1">
      <span>{etiqueta}</span>
      <span className="font-semibold text-foreground tabular-nums">{valor}</span>
    </span>
  )
}
