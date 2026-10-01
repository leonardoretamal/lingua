'use client'

import type { MensajeAclaracion, MetadataProveedorIa } from '@lingua/types'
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
import { Input } from '@lingua/ui/components/input'
import { toast } from '@lingua/ui/components/toast'
import { CheckCircle2Icon, InfoIcon, NotebookPenIcon, SendIcon, Trash2Icon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'

import { EtiquetaProveedorIa } from '@/components/ia/etiqueta-proveedor-ia'
import { useAccionAsincrona } from '@/hooks/use-accion-asincrona'
import {
  aclararEntradaDiario,
  crearEntradaDiario,
  eliminarEntradaDiario,
  formatearFechaDiario,
} from '@/lib/diario-cliente'
import type { EntradaDiario } from '@/lib/diario-esquemas'

const TARJETA =
  'rounded-2xl border border-border/70 bg-card/90 shadow-flotante ring-0 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-elevada'

interface PropsEditorDiario {
  entradaInicial: EntradaDiario | null
}

export function EditorDiario({ entradaInicial }: PropsEditorDiario) {
  const router = useRouter()
  const [entrada, setEntrada] = useState<EntradaDiario | null>(entradaInicial)
  const [texto, setTexto] = useState('')
  const [metadata, setMetadata] = useState<MetadataProveedorIa | null>(null)
  const [aclaraciones, setAclaraciones] = useState<MensajeAclaracion[]>(
    entradaInicial?.aclaraciones ?? [],
  )
  const [mensaje, setMensaje] = useState('')
  const textoRef = useRef('')
  const mensajeRef = useRef('')

  const guardar = useAccionAsincrona(async () => {
    try {
      const respuesta = await crearEntradaDiario(textoRef.current.trim())

      if (respuesta.yaExistia) {
        setEntrada(respuesta.entrada)
        setAclaraciones(respuesta.entrada.aclaraciones)
        toast.add({
          title: 'Ya escribiste tu frase de hoy',
          description: 'Vuelve mañana para seguir con tu diario.',
          type: 'success',
        })
        return
      }

      setEntrada(respuesta.entrada)
      setAclaraciones(respuesta.entrada.aclaraciones)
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

  const aclarar = useAccionAsincrona(async () => {
    if (!entrada) {
      return
    }

    const contenido = mensajeRef.current.trim()

    if (contenido.length === 0) {
      return
    }

    try {
      const respuesta = await aclararEntradaDiario(entrada.id, contenido)
      setAclaraciones(respuesta.aclaraciones)
      setMensaje('')
      router.refresh()
    } catch (excepcion) {
      toast.add({
        title: 'No se pudo enviar tu mensaje',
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
      setAclaraciones([])
      setMensaje('')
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

  function enviarMensaje() {
    if (mensaje.trim().length === 0) {
      return
    }

    mensajeRef.current = mensaje
    void aclarar.ejecutar()
  }

  if (entrada) {
    return (
      <Card className={TARJETA}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <NotebookPenIcon className="size-4 text-chart-2" aria-hidden="true" />
            Tu frase de hoy
          </CardTitle>
          <CardDescription>{formatearFechaDiario(entrada.creadoEn)}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-1 rounded-xl border border-border/70 bg-muted/30 p-3">
            <span className="text-xs font-medium text-muted-foreground">Tu frase original</span>
            <p className="text-sm text-foreground">{entrada.contenido}</p>
          </div>
          {entrada.correccion ? (
            <div className="flex flex-col gap-3 rounded-xl border border-success/40 bg-success/10 p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2">
                  <CheckCircle2Icon
                    className="mt-0.5 size-4 shrink-0 text-success"
                    aria-hidden="true"
                  />
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-medium text-success">Corrección</span>
                    <span className="text-sm font-medium">{entrada.correccion}</span>
                    {entrada.puntaje !== null ? (
                      <span className="text-xs text-muted-foreground">
                        Puntaje: {entrada.puntaje}
                      </span>
                    ) : null}
                  </div>
                </div>
                <BotonAudio texto={entrada.correccion} etiqueta="Reproducir la corrección" />
              </div>
              {entrada.traduccion ? (
                <p className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">Lo que quisiste decir: </span>
                  {entrada.traduccion}
                </p>
              ) : null}
            </div>
          ) : null}
          {entrada.retroalimentacion ? (
            <div className="flex items-start gap-2 rounded-xl border border-border/70 bg-muted/30 p-3">
              <InfoIcon className="mt-0.5 size-4 shrink-0 text-info" aria-hidden="true" />
              <p className="text-sm text-muted-foreground">{entrada.retroalimentacion}</p>
            </div>
          ) : null}
          {metadata ? <EtiquetaProveedorIa metadata={metadata} className="self-start" /> : null}

          <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-secondary/40 p-4">
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium">Aclara lo que querías decir</p>
              <p className="text-xs text-muted-foreground">
                Cuéntale a la IA tu intención y te dará la frase correcta. Este chat se borra
                mañana.
              </p>
            </div>
            {aclaraciones.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {aclaraciones.map((item, indice) => (
                  <li
                    key={`${item.creadoEn}-${indice}`}
                    className={
                      item.rol === 'usuario'
                        ? 'ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-sm text-primary-foreground'
                        : 'mr-auto max-w-[85%] whitespace-pre-line rounded-2xl rounded-bl-sm border border-border/70 bg-background px-3 py-2 text-sm'
                    }
                  >
                    {item.texto}
                  </li>
                ))}
              </ul>
            ) : null}
            {aclarar.cargando ? (
              <p className="text-xs text-muted-foreground">Pensando la respuesta...</p>
            ) : null}
            <div className="flex items-center gap-2">
              <Input
                value={mensaje}
                maxLength={200}
                placeholder="Quería decir..."
                aria-label="Aclaración para la IA"
                disabled={aclarar.cargando}
                className="rounded-xl"
                onChange={(evento) => setMensaje(evento.target.value)}
                onKeyDown={(evento) => {
                  if (evento.key === 'Enter') {
                    evento.preventDefault()
                    enviarMensaje()
                  }
                }}
              />
              <Button
                type="button"
                size="icon"
                aria-label="Enviar aclaración"
                className="rounded-xl active:scale-[0.98]"
                disabled={aclarar.cargando || mensaje.trim().length === 0}
                onClick={enviarMensaje}
              >
                <SendIcon />
              </Button>
            </div>
          </div>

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
    <Card className={TARJETA}>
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
          className="w-full resize-none rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          disabled={guardar.cargando}
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">{texto.length} de 500</span>
          <Button
            className="rounded-xl active:scale-[0.98]"
            onClick={enviar}
            disabled={guardar.cargando || texto.trim().length === 0}
          >
            {guardar.cargando ? 'Corrigiendo...' : 'Corregir mi frase'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
