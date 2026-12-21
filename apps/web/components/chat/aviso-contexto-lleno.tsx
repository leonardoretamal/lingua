'use client'

import { Button } from '@lingua/ui/components/button'
import { DialogoConfirmacion } from '@lingua/ui/components/dialogo-confirmacion'
import { TriangleAlertIcon } from 'lucide-react'

import type { ContextoVentanaChatLibre } from '@/lib/chat-libre/esquemas'

interface PropsAvisoContextoLleno {
  contexto: ContextoVentanaChatLibre
  motivo?: string | null
  onCompactar: () => void
  compactando: boolean
  puedeCompactar: boolean
  onIniciarNueva: () => void
  creandoNueva: boolean
}

function formatearNumero(valor: number): string {
  return new Intl.NumberFormat('es').format(valor)
}

export function AvisoContextoLleno({
  contexto,
  motivo,
  onCompactar,
  compactando,
  puedeCompactar,
  onIniciarNueva,
  creandoNueva,
}: PropsAvisoContextoLleno) {
  const bloqueado = compactando || creandoNueva

  return (
    <section
      role="alert"
      className="flex flex-col gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-4 text-foreground"
    >
      <div className="flex items-start gap-2">
        <TriangleAlertIcon className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
        <div className="flex flex-col gap-1 text-sm">
          <p className="font-medium">
            {motivo === 'historial'
              ? 'La conversación llegó al máximo de mensajes que caben en el contexto del modelo.'
              : 'Tu próximo mensaje no cabe en el contexto que queda del modelo.'}
          </p>
          <p className="text-muted-foreground">
            No se envió. Contexto usado: {formatearNumero(contexto.usado)} de{' '}
            {formatearNumero(contexto.ventana)} tokens; quedan {formatearNumero(contexto.restante)}{' '}
            tokens disponibles en {contexto.modelo}. Compacta los mensajes antiguos o inicia una
            conversación nueva.
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <DialogoConfirmacion
          disparador={
            <Button
              type="button"
              variant="outline"
              className="min-h-11 rounded-xl"
              disabled={bloqueado || !puedeCompactar}
            >
              {compactando ? 'Compactando...' : 'Compactar y seguir en este chat'}
            </Button>
          }
          titulo="Compactar conversación"
          descripcion="Se resumirán los mensajes antiguos con la IA y se conservará el historial visible. Esta acción consume 1 mensaje de tu cuota diaria."
          textoConfirmar="Compactar"
          textoCancelar="Cancelar"
          onConfirmar={onCompactar}
          cargando={compactando}
        />
        <Button
          type="button"
          variant="outline"
          className="min-h-11 rounded-xl"
          disabled={bloqueado}
          onClick={onIniciarNueva}
        >
          {creandoNueva ? 'Creando...' : 'Iniciar nueva conversación'}
        </Button>
      </div>
      {!puedeCompactar ? (
        <p className="text-xs text-muted-foreground">
          No te quedan mensajes de cuota hoy para compactar. Puedes iniciar una conversación nueva.
        </p>
      ) : null}
    </section>
  )
}
