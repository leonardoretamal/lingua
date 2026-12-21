'use client'

import type { EsfuerzoChatLibre, ProveedorChatLibre } from '@lingua/types'
import { useId } from 'react'

import {
  ETIQUETAS_ESFUERZO_CHAT_LIBRE,
  ETIQUETAS_PROVEEDOR_CHAT_LIBRE,
  ajustarEsfuerzoChatLibre,
  esfuerzosDeProveedorChatLibre,
  esEsfuerzoChatLibre,
  esProveedorChatLibre,
  obtenerInfoProveedorChatLibre,
} from '@/lib/chat-libre/catalogo'

interface PropsSelectorProveedorEsfuerzo {
  proveedoresDisponibles: ProveedorChatLibre[]
  proveedor: ProveedorChatLibre
  esfuerzo: EsfuerzoChatLibre
  onCambiar: (proveedor: ProveedorChatLibre, esfuerzo: EsfuerzoChatLibre) => void
  deshabilitado?: boolean
  idPrefijo?: string
}

function formatearNumero(valor: number): string {
  return new Intl.NumberFormat('es').format(valor)
}

export function SelectorProveedorEsfuerzo({
  proveedoresDisponibles,
  proveedor,
  esfuerzo,
  onCambiar,
  deshabilitado = false,
  idPrefijo,
}: PropsSelectorProveedorEsfuerzo) {
  const idGenerado = useId()
  const prefijo = idPrefijo ?? idGenerado
  const idProveedor = `${prefijo}-proveedor`
  const idEsfuerzo = `${prefijo}-esfuerzo`
  const info = obtenerInfoProveedorChatLibre(proveedor)
  const esfuerzos = esfuerzosDeProveedorChatLibre(proveedor)

  if (proveedoresDisponibles.length === 0) {
    return (
      <p className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-foreground">
        No hay proveedores de IA configurados en este momento. Puedes leer el historial, pero no
        enviar mensajes nuevos.
      </p>
    )
  }

  function cambiarProveedor(valor: string) {
    if (!esProveedorChatLibre(valor)) {
      return
    }

    onCambiar(valor, ajustarEsfuerzoChatLibre(valor, esfuerzo))
  }

  function cambiarEsfuerzo(valor: string) {
    if (!esEsfuerzoChatLibre(valor)) {
      return
    }

    onCambiar(proveedor, valor)
  }

  return (
    <section
      aria-label="Proveedor y esfuerzo del chat"
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={idProveedor} className="text-sm font-medium text-foreground">
            Proveedor
          </label>
          <select
            id={idProveedor}
            value={proveedor}
            onChange={(evento) => cambiarProveedor(evento.target.value)}
            disabled={deshabilitado}
            className="min-h-11 w-full rounded-xl border border-input bg-card px-3 py-2 text-base text-foreground shadow-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {proveedoresDisponibles.map((item) => (
              <option key={item} value={item}>
                {ETIQUETAS_PROVEEDOR_CHAT_LIBRE[item]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={idEsfuerzo} className="text-sm font-medium text-foreground">
            Nivel de esfuerzo
          </label>
          <select
            id={idEsfuerzo}
            value={esfuerzo}
            onChange={(evento) => cambiarEsfuerzo(evento.target.value)}
            disabled={deshabilitado}
            className="min-h-11 w-full rounded-xl border border-input bg-card px-3 py-2 text-base text-foreground shadow-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {esfuerzos.map((item) => (
              <option key={item} value={item}>
                {ETIQUETAS_ESFUERZO_CHAT_LIBRE[item]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-1.5 text-xs text-muted-foreground">
        <p>
          Modelo: <span className="font-medium text-foreground">{info.modelo}</span>. Ventana de
          contexto: {formatearNumero(info.contexto)} tokens. Salida máxima:{' '}
          {formatearNumero(info.salidaMaxima)} tokens.
        </p>
        <p>
          Si el proveedor falla, Lingua intenta con los demás configurados y te avisa con la
          etiqueta de respaldo. Los mensajes y el contexto de tu progreso (nivel, unidad, errores
          pendientes y vocabulario débil) se envían al proveedor elegido y quedan guardados en
          Lingua.
        </p>
        {info.limitesReferencia && info.limitesReferencia.length > 0 ? (
          <p>
            Límites del proveedor (referencia informativa):{' '}
            {info.limitesReferencia.map((limite) => limite.texto).join(' ')} Tu contador de Lingua
            es el de arriba.
          </p>
        ) : null}
        {info.notaCuota ? <p>{info.notaCuota}</p> : null}
        <p>
          Catálogo verificado el {info.fechaVerificacion}. Esfuerzos disponibles para este
          proveedor: {esfuerzos.map((item) => ETIQUETAS_ESFUERZO_CHAT_LIBRE[item]).join(', ')}.
        </p>
      </div>
    </section>
  )
}
