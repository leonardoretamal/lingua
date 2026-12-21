'use client'

import type { MetadataProveedorIa } from '@lingua/types'
import { Button } from '@lingua/ui/components/button'
import { AnilloProgreso } from '@lingua/ui/components/anillo-progreso'
import { Revelar } from '@lingua/ui/components/revelar'
import { toast } from '@lingua/ui/components/toast'
import { cn } from '@lingua/ui/lib/utils'
import { CheckCircle2Icon, SendIcon, TriangleAlertIcon, TrophyIcon } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'

import { EtiquetaProveedorIa } from '@/components/ia/etiqueta-proveedor-ia'
import { useAccionAsincrona } from '@/hooks/use-accion-asincrona'
import { enviarReto } from '@/lib/reto-cliente'
import {
  normalizarRespuestaReto,
  validarRespuestasReto,
  type DominioReto,
  type Reto,
} from '@/lib/reto-esquemas'

const TOTAL_RESPUESTAS = 5

const ETIQUETAS_FORMATO = {
  palabras: {
    singular: 'Palabra',
    placeholder: 'Escribe una palabra en coreano',
    maxLength: 40,
  },
  frases: {
    singular: 'Frase',
    placeholder: 'Escribe una frase corta en coreano',
    maxLength: 80,
  },
  oraciones: {
    singular: 'Oración',
    placeholder: 'Escribe una oración en coreano',
    maxLength: 200,
  },
} satisfies Record<Reto['formato'], { singular: string; placeholder: string; maxLength: number }>

interface PropsRetoSemanal {
  retoInicial: Reto
}

function textDeConstancia(semanas: number): string {
  if (semanas === 0) {
    return 'Sin racha semanal todavía'
  }

  return semanas === 1
    ? '1 semana seguida completando el reto'
    : `${semanas} semanas seguidas completando el reto`
}

function ResumenDominio({
  dominio,
  reglaSlug,
  reglaNombre,
}: {
  dominio: DominioReto
  reglaSlug: string
  reglaNombre: string
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/40 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-sm font-medium">Dominio de esta regla</span>
        <span className="text-sm text-muted-foreground">
          {dominio.dominadas} de {dominio.meta} dominadas
        </span>
      </div>
      <div className="flex gap-1.5" aria-hidden="true">
        {Array.from({ length: dominio.meta }, (_, posicion) => (
          <span
            key={posicion}
            className={cn(
              'h-2 flex-1 rounded-full',
              posicion < dominio.dominadas ? 'bg-primary' : 'bg-border',
            )}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{textDeConstancia(dominio.constanciaSemanas)}</span>
        {reglaSlug ? (
          <Link
            href={`/gramatica?q=${encodeURIComponent(reglaNombre)}`}
            className="font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Ver la regla: {reglaNombre}
          </Link>
        ) : null}
      </div>
    </div>
  )
}

export function RetoSemanal({ retoInicial }: PropsRetoSemanal) {
  const router = useRouter()
  const [reto, setReto] = useState(retoInicial)
  const [respuestas, setRespuestas] = useState<string[]>(
    Array.from({ length: TOTAL_RESPUESTAS }, () => ''),
  )
  const [tocados, setTocados] = useState<boolean[]>(
    Array.from({ length: TOTAL_RESPUESTAS }, () => false),
  )
  const [intentoEnvio, setIntentoEnvio] = useState(false)
  const [metadata, setMetadata] = useState<MetadataProveedorIa | null>(null)
  const respuestasRef = useRef<string[]>(respuestas)
  const etiquetaFormato = ETIQUETAS_FORMATO[reto.formato]
  const motivos = validarRespuestasReto(respuestas)
  const completo = motivos.every((motivo) => motivo === null)

  const enviar = useAccionAsincrona(async () => {
    try {
      const respuesta = await enviarReto(respuestasRef.current)
      setReto(respuesta.reto)
      setMetadata(respuesta.metadata)
      toast.add({ title: 'Reto enviado y evaluado', type: 'success' })

      for (const logro of respuesta.resumen?.logros ?? []) {
        toast.add({
          title: `Logro desbloqueado: ${logro.nombre}`,
          description: logro.descripcion ?? undefined,
          type: 'success',
        })
      }

      if (respuesta.resumen?.congeladaUsada) {
        toast.add({
          title: 'Usaste una racha congelada',
          description: 'Te saltaste un día, pero tu racha sigue viva.',
          type: 'success',
        })
      }

      router.refresh()
    } catch (excepcion) {
      toast.add({
        title: 'No se pudo enviar el reto',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    }
  })

  function actualizar(indice: number, valor: string) {
    setRespuestas((actuales) => {
      const copia = [...actuales]
      copia[indice] = valor
      respuestasRef.current = copia
      return copia
    })
  }

  function marcarTocado(indice: number) {
    setTocados((actuales) => {
      if (actuales[indice]) {
        return actuales
      }

      const copia = [...actuales]
      copia[indice] = true
      return copia
    })
  }

  function enviarFormulario() {
    setIntentoEnvio(true)

    if (!completo) {
      return
    }

    void enviar.ejecutar()
  }

  if (reto.estado === 'completado') {
    return (
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border bg-muted/40 p-6">
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gold/20 text-gold-foreground dark:text-gold">
              <TrophyIcon className="size-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
                Reto completado
              </span>
              <p className="font-display text-lg leading-snug font-semibold tracking-tight">
                {reto.reglaNombre}
              </p>
              <p className="text-sm text-muted-foreground">{reto.reglaFormula}</p>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-4 p-6">
          <ResumenDominio
            dominio={reto.dominio}
            reglaSlug={reto.reglaSlug}
            reglaNombre={reto.reglaNombre}
          />
          {reto.puntaje !== null ? (
            <div className="flex items-center gap-5 rounded-xl border border-border bg-muted/40 p-4">
              <AnilloProgreso
                valor={reto.puntaje}
                tamano={96}
                grosor={8}
                etiqueta="de 100"
                className="shrink-0"
              >
                <span className="font-display text-2xl leading-none font-semibold tracking-tight">
                  {reto.puntaje}
                </span>
              </AnilloProgreso>
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium text-muted-foreground">Puntaje final</span>
                <span className="font-display text-lg leading-snug font-semibold tracking-tight">
                  Buen trabajo
                </span>
                <span className="text-sm text-muted-foreground">
                  Revisa el detalle de cada respuesta.
                </span>
              </div>
            </div>
          ) : null}
          <ul className="flex flex-col gap-3">
            {reto.oraciones.map((oracion, posicion) => (
              <li key={posicion}>
                <Revelar
                  retraso={Math.min(posicion * 0.05, 0.25)}
                  className="flex flex-col gap-2 rounded-xl border border-border/60 bg-background/60 p-3 transition-colors hover:border-primary/40"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-sm">{oracion.texto}</span>
                    <span
                      className={cn(
                        'inline-flex shrink-0 items-center gap-1 text-xs font-medium',
                        oracion.correcto ? 'text-success' : 'text-warning',
                      )}
                    >
                      {oracion.correcto ? (
                        <CheckCircle2Icon className="size-3.5" aria-hidden="true" />
                      ) : (
                        <TriangleAlertIcon className="size-3.5" aria-hidden="true" />
                      )}
                      {oracion.correcto ? 'Correcta' : 'Revisar'} ({oracion.puntaje})
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">{oracion.feedback}</span>
                  {!oracion.correcto && reto.reglaSlug ? (
                    <Link
                      href={`/gramatica?q=${encodeURIComponent(reto.reglaNombre)}`}
                      className="self-start text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      Repasar la regla: {reto.reglaNombre}
                    </Link>
                  ) : null}
                </Revelar>
              </li>
            ))}
          </ul>
          {reto.resumen ? <p className="text-sm text-muted-foreground">{reto.resumen}</p> : null}
          {metadata ? <EtiquetaProveedorIa metadata={metadata} className="self-start" /> : null}
        </div>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="border-b border-border bg-muted/40 p-6">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gold/20 text-gold-foreground dark:text-gold">
            <TrophyIcon className="size-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
              Reto de la semana
            </span>
            <p className="font-display text-lg leading-snug font-semibold tracking-tight">
              {reto.reglaNombre}
            </p>
            <p className="text-sm text-muted-foreground">
              {reto.consigna} ({reto.reglaFormula})
            </p>
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-4 p-6">
        <ResumenDominio
          dominio={reto.dominio}
          reglaSlug={reto.reglaSlug}
          reglaNombre={reto.reglaNombre}
        />
        <p className="sr-only" aria-live="polite">
          {completo
            ? 'Las 5 respuestas están listas para enviar.'
            : 'Todavía faltan respuestas válidas para enviar el reto.'}
        </p>
        <div className="flex flex-col gap-3">
          {respuestas.map((respuesta, indice) => {
            const motivo = motivos[indice] ?? null
            const mostrarMotivo = motivo !== null && (tocados[indice] || intentoEnvio)
            const idError = `reto-respuesta-${indice}-error`

            return (
              <Revelar key={indice} retraso={Math.min(indice * 0.05, 0.25)}>
                <div className="flex flex-col gap-1.5">
                  <div
                    className={cn(
                      'flex items-center gap-3 rounded-xl border bg-background/60 p-2.5 transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30',
                      mostrarMotivo ? 'border-destructive/60' : 'border-border/60',
                    )}
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                      {indice + 1}
                    </span>
                    <input
                      type="text"
                      value={respuesta}
                      maxLength={etiquetaFormato.maxLength}
                      disabled={enviar.cargando}
                      onChange={(evento) => actualizar(indice, evento.target.value)}
                      onBlur={(evento) => {
                        marcarTocado(indice)
                        actualizar(indice, normalizarRespuestaReto(evento.target.value))
                      }}
                      placeholder={etiquetaFormato.placeholder}
                      aria-label={`${etiquetaFormato.singular} ${indice + 1}`}
                      aria-invalid={mostrarMotivo}
                      aria-describedby={mostrarMotivo ? idError : undefined}
                      className="h-8 w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  </div>
                  {mostrarMotivo ? (
                    <p
                      id={idError}
                      className="flex items-start gap-1.5 text-xs text-destructive"
                      role="status"
                    >
                      <TriangleAlertIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {motivo}
                        {reto.reglaSlug ? (
                          <>
                            {' '}
                            <Link
                              href={`/gramatica?q=${encodeURIComponent(reto.reglaNombre)}`}
                              className="font-medium underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              Ver la regla: {reto.reglaNombre}
                            </Link>
                          </>
                        ) : null}
                      </span>
                    </p>
                  ) : null}
                </div>
              </Revelar>
            )
          })}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">
            {completo
              ? 'Las 5 respuestas están listas.'
              : 'Completa las 5 respuestas para enviarlas.'}
          </span>
          <Button className="rounded-full" disabled={enviar.cargando} onClick={enviarFormulario}>
            <SendIcon aria-hidden="true" />
            {enviar.cargando ? 'Evaluando...' : 'Enviar reto'}
          </Button>
        </div>
      </div>
    </div>
  )
}
