import { CHAT_LIMITES } from '@lingua/config'
import { TriangleAlertIcon } from 'lucide-react'

import type { ContextoVentanaChatLibre } from '@/lib/chat-libre/esquemas'

interface PropsIndicadorContexto {
  contexto: ContextoVentanaChatLibre
}

function formatearNumero(valor: number): string {
  return new Intl.NumberFormat('es').format(valor)
}

export function IndicadorContexto({ contexto }: PropsIndicadorContexto) {
  const umbral = Math.round(CHAT_LIMITES.umbralAvisoContexto * 100)
  const cercaDelLimite = contexto.porcentaje >= umbral

  return (
    <section
      aria-label="Contexto usado del modelo"
      className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="font-medium text-foreground">
          Contexto usado: {formatearNumero(contexto.usado)} / {formatearNumero(contexto.ventana)}{' '}
          tokens (estimado)
        </p>
        <p className="text-muted-foreground">
          Quedan {formatearNumero(contexto.restante)} tokens disponibles
        </p>
      </div>
      <div
        role="progressbar"
        aria-label="Porcentaje de contexto usado"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={contexto.porcentaje}
        className="h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${
            cercaDelLimite ? 'bg-warning' : 'bg-primary'
          }`}
          style={{ width: `${contexto.porcentaje}%` }}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Modelo {contexto.modelo}. El conteo es estimado; si el proveedor devuelve tokens reales, se
        guardan por mensaje.
      </p>
      {cercaDelLimite ? (
        <p className="flex items-center gap-1.5 text-xs font-medium text-foreground">
          <TriangleAlertIcon className="size-3.5 text-warning" aria-hidden="true" />
          Estás cerca del límite de contexto de este modelo.
        </p>
      ) : null}
    </section>
  )
}
