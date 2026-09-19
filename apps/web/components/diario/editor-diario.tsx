'use client'

import type { MetadataProveedorIa } from '@lingua/types'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { Button } from '@lingua/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { DialogoConfirmacion } from '@lingua/ui/components/dialogo-confirmacion'
import { toast } from '@lingua/ui/components/toast'
import { NotebookPenIcon, Trash2Icon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'

import { EtiquetaProveedorIa } from '@/components/ia/etiqueta-proveedor-ia'
import { useAccionAsincrona } from '@/hooks/use-accion-asincrona'
import {
  crearEntradaDiario,
  eliminarEntradaDiario,
  formatearFechaDiario,
} from '@/lib/diario-cliente'
import type { EntradaDiario } from '@/lib/diario-esquemas'
import { sintetizarAudio } from '@/lib/ia/cliente'

interface PropsEditorDiario {
  entradaInicial: EntradaDiario | null
}

export function EditorDiario({ entradaInicial }: PropsEditorDiario) {
  const router = useRouter()
  const [entrada, setEntrada] = useState<EntradaDiario | null>(entradaInicial)
  const [texto, setTexto] = useState('')
  const [metadata, setMetadata] = useState<MetadataProveedorIa | null>(null)
  const textoRef = useRef('')

  const guardar = useAccionAsincrona(async () => {
    try {
      const respuesta = await crearEntradaDiario(textoRef.current.trim())

      if (respuesta.yaExistia) {
        setEntrada(respuesta.entrada)
        toast.add({
          title: 'Ya escribiste tu frase de hoy',
          description: 'Vuelve mañana para seguir con tu diario.',
          type: 'success',
        })
        return
      }

      setEntrada(respuesta.entrada)
      setMetadata(respuesta.metadata)
      toast.add({ title: 'Frase guardada y corregida', type: 'success' })

      if (respuesta.resumen) {
        for (const logro of respuesta.resumen.logros) {
          toast.add({
            title: `Logro desbloqueado: ${logro.nombre}`,
            description: logro.descripcion ?? undefined,
            type: 'success',
          })
        }

        if (respuesta.resumen.congeladaUsada) {
          toast.add({
            title: 'Usaste una racha congelada',
            description: 'Te saltaste un día, pero tu racha sigue viva.',
            type: 'success',
          })
        }
      }

      router.refresh()
    } catch (excepcion) {
      toast.add({
        title: 'No se pudo guardar tu frase',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    }
  })

  const borrar = useAccionAsincrona(async () => {
    if (!entrada) {
      return
    }

    try {
      await eliminarEntradaDiario(entrada.id)
      setEntrada(null)
      setTexto('')
      setMetadata(null)
      toast.add({ title: 'Entrada borrada', type: 'success' })
      router.refresh()
    } catch (excepcion) {
      toast.add({
        title: 'No se pudo borrar la entrada',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    }
  })

  function enviar() {
    if (texto.trim().length === 0) {
      return
    }

    textoRef.current = texto
    void guardar.ejecutar()
  }

  if (entrada) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <NotebookPenIcon className="size-4 text-chart-2" aria-hidden="true" />
            Tu frase de hoy
          </CardTitle>
          <CardDescription>{formatearFechaDiario(entrada.creadoEn)}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">{entrada.contenido}</p>
          {entrada.correccion ? (
            <div className="flex items-start justify-between gap-3 rounded-lg border border-success/40 bg-success/10 p-3">
              <div className="flex flex-col gap-1">
                <span className="text-sm font-medium">{entrada.correccion}</span>
                {entrada.puntaje !== null ? (
                  <span className="text-xs text-muted-foreground">Puntaje: {entrada.puntaje}</span>
                ) : null}
              </div>
              <BotonAudio
                texto={entrada.correccion}
                obtenerAudio={sintetizarAudio}
                etiqueta="Reproducir la corrección"
              />
            </div>
          ) : null}
          {entrada.retroalimentacion ? (
            <p className="text-sm text-muted-foreground">{entrada.retroalimentacion}</p>
          ) : null}
          {metadata ? <EtiquetaProveedorIa metadata={metadata} className="self-start" /> : null}
          <div className="flex justify-end">
            <DialogoConfirmacion
              titulo="Borrar la entrada de hoy"
              descripcion="Se ocultará tu frase y podrás escribir otra. El XP de hoy no se recupera."
              textoConfirmar="Borrar"
              cargando={borrar.cargando}
              onConfirmar={() => void borrar.ejecutar()}
              disparador={
                <Button variant="ghost" size="sm" disabled={borrar.cargando}>
                  <Trash2Icon />
                  Borrar
                </Button>
              }
            />
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <NotebookPenIcon className="size-4 text-chart-2" aria-hidden="true" />
          La frase de hoy
        </CardTitle>
        <CardDescription>Escribe una frase sobre tu día en coreano y la corregimos</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <textarea
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
          rows={3}
          maxLength={500}
          placeholder="오늘은..."
          className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          disabled={guardar.cargando}
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">{texto.length} de 500</span>
          <Button onClick={enviar} disabled={guardar.cargando || texto.trim().length === 0}>
            {guardar.cargando ? 'Corrigiendo...' : 'Corregir mi frase'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
