'use client'

import type { MetadataProveedorIa } from '@lingua/types'
import { Badge } from '@lingua/ui/components/badge'
import { Button } from '@lingua/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { toast } from '@lingua/ui/components/toast'
import { cn } from '@lingua/ui/lib/utils'
import { TrophyIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'

import { EtiquetaProveedorIa } from '@/components/ia/etiqueta-proveedor-ia'
import { useAccionAsincrona } from '@/hooks/use-accion-asincrona'
import { enviarReto } from '@/lib/reto-cliente'
import type { Reto } from '@/lib/reto-esquemas'

const TOTAL_ORACIONES = 5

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
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrophyIcon className="size-4 text-chart-4" aria-hidden="true" />
            Reto completado
          </CardTitle>
          <CardDescription>
            {reto.reglaNombre}: {reto.reglaFormula}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {reto.puntaje !== null ? (
            <Badge variant="secondary">Puntaje: {reto.puntaje} de 100</Badge>
          ) : null}
          <ul className="flex flex-col gap-3">
            {reto.oraciones.map((oracion, posicion) => (
              <li key={posicion} className="flex flex-col gap-1 rounded-lg border p-3">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm">{oracion.texto}</span>
                  <span
                    className={cn(
                      'shrink-0 text-xs font-medium',
                      oracion.correcto ? 'text-success' : 'text-destructive',
                    )}
                  >
                    {oracion.correcto ? 'Correcta' : 'Revisar'} ({oracion.puntaje})
                  </span>
                </div>
                <span className="text-xs text-muted-foreground">{oracion.feedback}</span>
              </li>
            ))}
          </ul>
          {reto.resumen ? <p className="text-sm text-muted-foreground">{reto.resumen}</p> : null}
          {metadata ? <EtiquetaProveedorIa metadata={metadata} className="self-start" /> : null}
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrophyIcon className="size-4 text-chart-4" aria-hidden="true" />
          {reto.reglaNombre}
        </CardTitle>
        <CardDescription>Usa esta regla en 5 oraciones nuevas: {reto.reglaFormula}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {oraciones.map((oracion, indice) => (
          <div key={indice} className="flex items-center gap-2">
            <span className="w-4 shrink-0 text-sm text-muted-foreground">{indice + 1}</span>
            <input
              type="text"
              value={oracion}
              maxLength={200}
              disabled={enviar.cargando}
              onChange={(evento) => actualizar(indice, evento.target.value)}
              placeholder="Escribe una oración en coreano"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>
        ))}
        <Button
          className="self-end"
          disabled={enviar.cargando || !completo}
          onClick={() => void enviar.ejecutar()}
        >
          {enviar.cargando ? 'Evaluando...' : 'Enviar reto'}
        </Button>
      </CardContent>
    </Card>
  )
}
