'use client'

import type { MetadataProveedorIa } from '@lingua/types'
import { Button } from '@lingua/ui/components/button'
import { PatronCoreano } from '@lingua/ui/components/patron-coreano'
import { Revelar } from '@lingua/ui/components/revelar'
import { toast } from '@lingua/ui/components/toast'
import { cn } from '@lingua/ui/lib/utils'
import { CheckCircle2Icon, TriangleAlertIcon, TrophyIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'

import { EtiquetaProveedorIa } from '@/components/ia/etiqueta-proveedor-ia'
import { useAccionAsincrona } from '@/hooks/use-accion-asincrona'
import { enviarReto } from '@/lib/reto-cliente'
import type { Reto } from '@/lib/reto-esquemas'

const TOTAL_ORACIONES = 5

const TARJETA =
  'rounded-2xl border border-border/70 bg-card/90 shadow-flotante ring-0 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-elevada'

interface PropsRetoSemanal {
  retoInicial: Reto
}

export function RetoSemanal({ retoInicial }: PropsRetoSemanal) {
  const router = useRouter()
  const [reto, setReto] = useState(retoInicial)
  const [oraciones, setOraciones] = useState<string[]>(
    Array.from({ length: TOTAL_ORACIONES }, () => ''),
  )
  const [metadata, setMetadata] = useState<MetadataProveedorIa | null>(null)
  const oracionesRef = useRef<string[]>(oraciones)

  const enviar = useAccionAsincrona(async () => {
    try {
      const respuesta = await enviarReto(oracionesRef.current.map((oracion) => oracion.trim()))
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
    setOraciones((actuales) => {
      const copia = [...actuales]
      copia[indice] = valor
      oracionesRef.current = copia
      return copia
    })
  }

  const completo = oraciones.every((oracion) => oracion.trim().length > 0)

  if (reto.estado === 'completado') {
    return (
      <div className={cn(TARJETA, 'overflow-hidden')}>
        <div className="relative overflow-hidden border-b border-border/70 bg-linear-to-br from-primary/10 via-card to-accent/10 p-6">
          <PatronCoreano className="pointer-events-none absolute -top-6 -right-6 size-32 opacity-[0.08]" />
          <div className="relative flex items-center gap-2">
            <TrophyIcon className="size-4 shrink-0 text-chart-4" aria-hidden="true" />
            <div className="flex flex-col gap-1">
              <p className="font-heading text-base font-medium">Reto completado</p>
              <p className="text-sm text-muted-foreground">
                {reto.reglaNombre}: {reto.reglaFormula}
              </p>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-4 p-6">
          {reto.puntaje !== null ? (
            <div className="flex items-center gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <TrophyIcon className="size-6 text-primary" aria-hidden="true" />
              </span>
              <div className="flex flex-col">
                <span className="text-xs font-medium text-muted-foreground">Puntaje final</span>
                <span className="text-2xl font-semibold tracking-tight">
                  {reto.puntaje}
                  <span className="text-sm font-normal text-muted-foreground"> de 100</span>
                </span>
              </div>
            </div>
          ) : null}
          <ul className="flex flex-col gap-3">
            {reto.oraciones.map((oracion, posicion) => (
              <li key={posicion}>
                <Revelar
                  retraso={Math.min(posicion * 0.05, 0.25)}
                  className="flex flex-col gap-2 rounded-xl border border-border/70 bg-background/60 p-3 transition-all duration-300 hover:border-primary/40 hover:shadow-flotante"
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
    <div className={cn(TARJETA, 'overflow-hidden')}>
      <div className="relative overflow-hidden border-b border-border/70 bg-linear-to-br from-primary/10 via-card to-accent/10 p-6">
        <PatronCoreano className="pointer-events-none absolute -top-6 -right-6 size-32 opacity-[0.08]" />
        <div className="relative flex items-center gap-2">
          <TrophyIcon className="size-4 shrink-0 text-chart-4" aria-hidden="true" />
          <div className="flex flex-col gap-1">
            <p className="font-heading text-base font-medium">{reto.reglaNombre}</p>
            <p className="text-sm text-muted-foreground">
              Usa esta regla en 5 oraciones nuevas: {reto.reglaFormula}
            </p>
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-3 p-6">
        {oraciones.map((oracion, indice) => (
          <Revelar key={indice} retraso={Math.min(indice * 0.05, 0.25)}>
            <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-background/60 p-2.5 transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                {indice + 1}
              </span>
              <input
                type="text"
                value={oracion}
                maxLength={200}
                disabled={enviar.cargando}
                onChange={(evento) => actualizar(indice, evento.target.value)}
                placeholder="Escribe una oración en coreano"
                aria-label={`Oración ${indice + 1}`}
                className="h-8 w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
          </Revelar>
        ))}
        <Button
          className="self-end rounded-xl active:scale-[0.98]"
          disabled={enviar.cargando || !completo}
          onClick={() => void enviar.ejecutar()}
        >
          {enviar.cargando ? 'Evaluando...' : 'Enviar reto'}
        </Button>
      </div>
    </div>
  )
}
