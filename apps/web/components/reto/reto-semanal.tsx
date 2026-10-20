'use client'

import type { MetadataProveedorIa } from '@lingua/types'
import { Button } from '@lingua/ui/components/button'
import { AnilloProgreso } from '@lingua/ui/components/anillo-progreso'
import { Revelar } from '@lingua/ui/components/revelar'
import { toast } from '@lingua/ui/components/toast'
import { cn } from '@lingua/ui/lib/utils'
import { CheckCircle2Icon, SendIcon, TriangleAlertIcon, TrophyIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'

import { EtiquetaProveedorIa } from '@/components/ia/etiqueta-proveedor-ia'
import { useAccionAsincrona } from '@/hooks/use-accion-asincrona'
import { enviarReto } from '@/lib/reto-cliente'
import type { Reto } from '@/lib/reto-esquemas'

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

export function RetoSemanal({ retoInicial }: PropsRetoSemanal) {
  const router = useRouter()
  const [reto, setReto] = useState(retoInicial)
  const [respuestas, setRespuestas] = useState<string[]>(
    Array.from({ length: TOTAL_RESPUESTAS }, () => ''),
  )
  const [metadata, setMetadata] = useState<MetadataProveedorIa | null>(null)
  const respuestasRef = useRef<string[]>(respuestas)
  const etiquetaFormato = ETIQUETAS_FORMATO[reto.formato]

  const enviar = useAccionAsincrona(async () => {
    try {
      const respuesta = await enviarReto(respuestasRef.current.map((respuesta) => respuesta.trim()))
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

  const completo = respuestas.every((respuesta) => respuesta.trim().length > 0)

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
      <div className="flex flex-col gap-3 p-6">
        {respuestas.map((respuesta, indice) => (
          <Revelar key={indice} retraso={Math.min(indice * 0.05, 0.25)}>
            <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-background/60 p-2.5 transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                {indice + 1}
              </span>
              <input
                type="text"
                value={respuesta}
                maxLength={etiquetaFormato.maxLength}
                disabled={enviar.cargando}
                onChange={(evento) => actualizar(indice, evento.target.value)}
                placeholder={etiquetaFormato.placeholder}
                aria-label={`${etiquetaFormato.singular} ${indice + 1}`}
                className="h-8 w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
          </Revelar>
        ))}
        <Button
          className="self-end rounded-full"
          disabled={enviar.cargando || !completo}
          onClick={() => void enviar.ejecutar()}
        >
          <SendIcon aria-hidden="true" />
          {enviar.cargando ? 'Evaluando...' : 'Enviar reto'}
        </Button>
      </div>
    </div>
  )
}
